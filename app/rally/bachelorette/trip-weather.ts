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

export function tripNormals(city:string,arrive:string,depart:string) {
  if(!isoDate.test(arrive) || !isoDate.test(depart) || depart < arrive) return [];
  const [place,region,country]=city.toLowerCase().trim().split(",").map(x=>x.trim());
  const palm = place==="palm springs" && (!region || ["ca","california","united states"].includes(region));
  const lou = place==="louisville" && (!region || ["ky","kentucky","united states"].includes(region));
  const austin=isAustinTexas(city);
  if (!austin && ((!palm&&!lou) || (country && country!=="united states"))) return [];
  const from=new Date(arrive+"T12:00:00Z"), end=new Date(depart+"T12:00:00Z");
  if (!Number.isFinite(+from)||!Number.isFinite(+end)||+end-+from>31*dayMs) return [];
  const months = Array.from(new Set([from.getUTCMonth(),end.getUTCMonth()]));
  if(lou && months.some(m=>m!==3)) return [];
  return months.map(m=>{
    const [hi,lo]=austin ? austinMonthlyNormals[m] : lou ? [70,49] : monthlyNormals[m];
    return {
      month:new Intl.DateTimeFormat("en",{month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(2020,m,1))),
      source:austin ? austinClimateSource : lou ? "https://www.weather.gov/lmk/clisdf" : palmSpringsClimateSource,
      high:Math.round(hi),
      low:Math.round(lo),
      tip:lou ? "Plan for cool mornings and evenings and a chance of rain. Bring a layer and keep an indoor backup." : hi>=84 && lo<65 ? "Plan outdoor time early, bring sun protection, and pack a light layer for dinner. Higher elevations can be much cooler." : hi>=95 ? "Choose indoor or shaded plans in peak heat and schedule outdoor activities early." : lo<60 ? "Bring layers for mornings and evenings and keep an indoor backup." : "Pack for sun during the day, and check conditions again before outdoor bookings.",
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
