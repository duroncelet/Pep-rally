import globalData from "./international-climate.json" with {type:"json"};
import stationsData from "./noaa-normals.json" with {type:"json"};
import type { ResolvedPlace } from "./planner.ts";
import { austinClimateSource, austinMonthlyNormals, isAustinTexas } from "./austin-weekend.ts";
export const palmSpringsClimateSource = "https://www.ncei.noaa.gov/access/services/data/v1?dataTypes=MLY-TMAX-NORMAL%2CMLY-TMIN-NORMAL&dataset=normals-monthly-1991-2020&format=pdf&stations=USW00093138";
const monthlyNormals = [[70.5,47.6],[73.7,49.7],[80.6,54.4],[86.7,59.1],[94.7,65.9],[103.6,72.7],[108.6,79.4],[108.1,79.8],[101.8,74.4],[91.1,64.5],[78.7,53.4],[69.2,46.2]];
const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const dayMs = 86_400_000;
export function canCheckForecast(arrive:string, depart:string, today:string) {
  if (![arrive,depart,today].every(x=>isoDate.test(x)) || depart < arrive || depart < today) return false;
  const days = (Date.parse(arrive)-Date.parse(today))/dayMs;
  return Number.isFinite(days) && days <= 7;
}

type Station=[string,string,number,number,number[]];
const stations=stationsData as Station[];
export function nearestClimateStation(city:string,place?:ResolvedPlace|null) {
  if(!place || (place.label!==city&&place.tripCity!==city) || place.country!=="United States" || !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude) || Math.abs(place.latitude)>90 || Math.abs(place.longitude)>180)return null;
  const rad=Math.PI/180;
  let nearest:Station|null=null, distance=Infinity;
  for(const station of stations){
    const lat=(station[2]-place.latitude)*rad,lon=(station[3]-place.longitude)*rad;
    const a=Math.sin(lat/2)**2+Math.cos(place.latitude*rad)*Math.cos(station[2]*rad)*Math.sin(lon/2)**2;
    const km=6371*2*Math.asin(Math.min(1,Math.sqrt(a)));
    if(km<distance){nearest=station;distance=km;}
  }
  return nearest&&distance<=55?{station:nearest,miles:Math.round(distance/1.609344)}:null;
}
type GlobalCity={city:string;country:string;latitude:number;longitude:number;source:string;period:string;values:number[][]};
const normalizePlace=(value:string="")=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
function internationalClimate(city:string,selectedPlace?:ResolvedPlace|null):GlobalCity|undefined {
  const parts=city.split(",").map(normalizePlace);
  // A bare city name can refer to several countries. Require either an explicit
  // country qualifier or a matching selected geolocation, never infer Paris, TX.
  if(selectedPlace) {
    if(selectedPlace.label!==city&&selectedPlace.tripCity!==city)return;
    if(!Number.isFinite(selectedPlace.latitude)||!Number.isFinite(selectedPlace.longitude))return;
    return (globalData as GlobalCity[]).find(row=>normalizePlace(row.city)===parts[0]&&normalizePlace(row.country)===normalizePlace(selectedPlace.country)&&Math.abs(row.latitude-selectedPlace.latitude)<.35&&Math.abs(row.longitude-selectedPlace.longitude)<.35);
  }
  if(parts.length<2)return;
  return (globalData as GlobalCity[]).find(row=>normalizePlace(row.city)===parts[0]&&normalizePlace(row.country)===parts.at(-1));
}
export function tripNormals(city:string,arrive:string,depart:string,selectedPlace?:ResolvedPlace|null) {
  if(!isoDate.test(arrive) || !isoDate.test(depart) || depart < arrive || !Number.isFinite(Date.parse(arrive)) || !Number.isFinite(Date.parse(depart)) || new Date(arrive).toISOString().slice(0,10)!==arrive || new Date(depart).toISOString().slice(0,10)!==depart) return [];
  const [place,region,country]=city.toLowerCase().trim().split(",").map(x=>x.trim());
  const palm = place==="palm springs" && (!region || ["ca","california","united states"].includes(region));
  const lou = place==="louisville" && (!region || ["ky","kentucky","united states"].includes(region));
  const austin=isAustinTexas(city);

  const from=new Date(arrive+"T12:00:00Z"), end=new Date(depart+"T12:00:00Z");
  if (!Number.isFinite(+from)||!Number.isFinite(+end)||+end-+from>31*dayMs) return [];
  const months = Array.from(new Set(Array.from({length:Math.round((+end-+from)/dayMs)+1},(_,i)=>new Date(+from+i*dayMs).getUTCMonth())));
  const supported=(austin||palm||(lou&&months.every(m=>m===3)))&&(!country||["united states","usa","us"].includes(country));
  const nearby=supported?null:nearestClimateStation(city,selectedPlace);
  const global=!supported&&!nearby?internationalClimate(city,selectedPlace):undefined;
  if(!supported&&!nearby&&!global)return [];
  return months.map(m=>{
    const [hi,lo]=global ? global.values[m] : nearby ? nearby.station[4].slice(m*2,m*2+2) : austin ? austinMonthlyNormals[m] : lou ? [70,49] : monthlyNormals[m];
    return {
      month:new Intl.DateTimeFormat("en",{month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(2020,m,1))),
      dataset:global?"NASA POWER/MERRA-2 regional estimates, 1991–2020":"NOAA normals, 1991–2020",
      source:global?global.source:nearby? "https://www.ncei.noaa.gov/access/services/data/v1?dataTypes=MLY-TMAX-NORMAL%2CMLY-TMIN-NORMAL&dataset=normals-monthly-1991-2020&format=pdf&stations="+nearby.station[0] : austin ? austinClimateSource : lou ? "https://www.weather.gov/lmk/clisdf" : palmSpringsClimateSource,
      ...(global?{regional:true}:{}),
      ...(nearby?{station:nearby.station[1],miles:nearby.miles}:{}),
      high:Math.round(hi),
      low:Math.round(lo),
      tip:lou&&!nearby ? "Plan for cool mornings and evenings and a chance of rain. Bring a layer and keep an indoor backup." : hi>=84 && lo<65 ? "Plan outdoor time early, bring sun protection, and pack a light layer for dinner. Higher elevations can be much cooler." : hi>=95 ? "Choose indoor or shaded plans in peak heat and schedule outdoor activities early." : lo<60 ? "Bring layers for mornings and evenings and keep an indoor backup." : "Pack for sun during the day, and check conditions again before outdoor bookings.",
    };
  });
}

export type ForecastPeriod = {name:string;date:string;temperature:number;unit:string;forecast:string;rain:number|null};
export function forecastForTrip(periods:ForecastPeriod[],arrive:string,depart:string,today:string) {
  return periods.filter(p=>p.date>=arrive && p.date<=depart && p.date>=today);
}
export function localIsoDate(today = new Date()) {
  return [today.getFullYear(),String(today.getMonth()+1).padStart(2,"0"),String(today.getDate()).padStart(2,"0")].join("-");
}
