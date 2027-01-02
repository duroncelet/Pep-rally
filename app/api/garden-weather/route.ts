import {searchGeoCatalog} from "../../rally/bachelorette/geo-catalog.ts";
import {qualifiedWeatherCandidates} from "../../rally/garden/weather-location.ts";
import {gardenGridForecast} from "../../rally/garden/nws-garden.ts";

export const dynamic="force-dynamic";
type Place={id:number;name:string;region?:string;country?:string;latitude:number;longitude:number};
const headers={"User-Agent":"PepRally/1.0 (https://peprally.fun/support)","Accept":"application/geo+json"};
const zipEndpoint="https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/PUMA_TAD_TAZ_UGA_ZCTA/MapServer/4/query";
const error=(message:string,status:number)=>Response.json({error:message},{status});
async function zipPlace(zip:string):Promise<Place|null>{
 // ZCTAs are approximate Census postal areas, not a home address.
 const url=new URL(zipEndpoint);
 url.searchParams.set("where","ZCTA5='"+zip+"'");
 url.searchParams.set("outFields","ZCTA5,CENTLAT,CENTLON");
 url.searchParams.set("returnGeometry","false");url.searchParams.set("f","json");
 const response=await fetch(url,{signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw new Error("Postal lookup unavailable");
 const data=await response.json() as {features?:Array<{attributes?:{ZCTA5?:string;CENTLAT?:string;CENTLON?:string}}>};
 const row=data.features?.find(f=>f.attributes?.ZCTA5===zip)?.attributes;
 if(!row||typeof row.CENTLAT!=="string"||typeof row.CENTLON!=="string"||!row.CENTLAT.trim()||!row.CENTLON.trim())return null;
 const latitude=Number(row.CENTLAT),longitude=Number(row.CENTLON);
 if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)return null;
 return {id:-(Number(zip)+2000000000),name:"ZIP "+zip+" area",country:"United States",latitude,longitude};
}
export async function GET(request:Request){
 try{
  const params=new URL(request.url).searchParams,location=params.get("location")?.trim(),selected=params.get("place");
  if(!location||location.length<2||location.length>160)return error("Add a city or a five-digit U.S. ZIP code.",400);
  let candidates:Place[]=[];
  if(/^\d{5}$/.test(location)){
   const place=await zipPlace(location);if(place)candidates=[place];
  }else{
   candidates=qualifiedWeatherCandidates(location,searchGeoCatalog(location,10).filter(p=>p.id>0).map(p=>({...p,admin1:p.region})));
   // If a person gives the complete city name, leave out fuzzy prefixes.
   const exact=candidates.filter(p=>p.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()===location.split(",")[0].trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase());
   if(exact.length)candidates=exact;
  }
  if(!candidates.length)return error("We don't have that location in our catalog. Try the nearest city or a U.S. ZIP code.",404);
  if(!selected&&candidates.length>1)return Response.json({choices:candidates.map(p=>({id:p.id,name:p.name,region:p.region,country:p.country}))},{headers:{"Cache-Control":"public, max-age=300"}});
  const place=selected?candidates.find(p=>String(p.id)===selected):candidates[0];
  if(!place)return error("Choose a location from the current results.",400);
  if(place.country!=="United States")return error("Live forecasts are available for U.S. gardens. Your garden plan, calendar and journal still work; check your local forecast before watering or planting.",422);
  const point=await fetch("https://api.weather.gov/points/"+place.latitude.toFixed(4)+","+place.longitude.toFixed(4),{headers,signal:AbortSignal.timeout(9000)});
  if(!point.ok)return error("The National Weather Service forecast is unavailable for this location right now.",502);
  const pointData=await point.json() as {properties?:{forecastGridData?:string;timeZone?:string}};
  const gridUrl=pointData.properties?.forecastGridData,timezone=pointData.properties?.timeZone;
  if(!gridUrl||!timezone)return error("The forecast is incomplete. Please try again later.",502);
  const url=new URL(gridUrl);
  if(url.protocol!=="https:"||url.host!=="api.weather.gov"||url.username||url.password||!/^\/gridpoints\/[A-Z]{3}\/\d+,\d+$/.test(url.pathname))return error("The forecast link was invalid.",502);
  const response=await fetch(url,{headers,signal:AbortSignal.timeout(10000)});
  if(!response.ok)return error("The National Weather Service forecast is unavailable right now.",502);
  const data=await response.json() as {properties?:Parameters<typeof gardenGridForecast>[0]};
  if(!data.properties)return error("The forecast is incomplete. Please try again later.",502);
  let result;
  try{result=gardenGridForecast(data.properties,timezone,Date.now());}catch{return error("The forecast is incomplete. Please try again later.",502);}
  return Response.json({...result,fetchedAt:new Date().toISOString(),place:{name:place.name,region:place.region,country:place.country,latitude:place.latitude,longitude:place.longitude},locationSource:/^\d{5}$/.test(location)?"U.S. Census ZIP-area coordinates":"GeoNames city coordinates",locationSourceUrl:/^\d{5}$/.test(location)?"https://www.census.gov/programs-surveys/geography/guidance/geo-areas/zctas.html":"https://www.geonames.org/export/",source:"National Weather Service",sourceUrl:"https://forecast.weather.gov/MapClick.php?lat="+place.latitude+"&lon="+place.longitude},{headers:{"Cache-Control":"public, max-age=900"}});
 }catch{return error("Weather is temporarily unavailable. Your garden and journal still work; please retry.",503);}
}
