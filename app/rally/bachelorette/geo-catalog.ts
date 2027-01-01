import catalog from "./geo-catalog.json" with {type:"json"};
import {placeLabel,type ResolvedPlace} from "./planner.ts";
type City=[number,string,string,string,string,number,number,number,string,string];
type Airport=[number,string,string,string,string,string,number,number,string,string,boolean];
// This catalog is server-only. No external geocoding queries or user data sent to providers.
const normalize=(value:string)=>value.normalize("NFKD").replace(/\p{Diacritic}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const aliasNames:Record<string,string>={"new york city":"new york city","nyc":"new york city","nola":"new orleans","la":"los angeles","vegas":"las vegas","munich":"munchen","cologne":"koln","rome":"roma","florence":"firenze","prague":"praha"};
const countryMatches=(value:string, name:string, code:string)=>normalize(name).startsWith(value)||code.toLowerCase()===value||((value==="usa"||value==="us")&&code==="US")||((value==="uk"||value==="gb")&&code==="GB");
const fitsRegion=(value:string,region:string,code:string,country:string,cc:string)=>!value||normalize(region).startsWith(value)||normalize(code)===value||countryMatches(value,country,cc);
const cities=(catalog.cities as City[]).map(row=>({row,names:[normalize(row[1]),normalize(row[2])]}));
const primaryCities=new Map<string,City>();
for(const {row,names} of cities) for(const name of names){const key=row[8]+":"+row[9]+":"+name;if(!primaryCities.has(key))primaryCities.set(key,row);}
const airports=(catalog.airports as Airport[]).map(row=>({row,names:[normalize(row[1]),normalize(row[2]),normalize(row[3]),normalize(row[3]+" airport")]}));
function airportCity(row:Airport) {
  const c=primaryCities.get(row[8]+":"+row[9]+":"+normalize(row[3]));
  if(c) return placeLabel({name:c[1],region:c[3],country:c[4]});
  return placeLabel({name:row[3],region:row[4],country:row[5]});
}
export const geoCatalogStats={cities:cities.length,airports:airports.length,asOf:catalog.generated};
export function searchGeoCatalog(input:string,limit=8):ResolvedPlace[] {
 const [name,region="",country="",...rest]=input.trim().split(",").map(normalize);
 if(!name||name.length<2||rest.length||name.length>100)return [];
 const term=aliasNames[name]||name;
 const results:{place:ResolvedPlace;rank:number;population:number}[]=[];
 for(const {row:r,names} of cities){
   if(!fitsRegion(region,r[3],r[9],r[4],r[8])||(country&&!countryMatches(country,r[4],r[8])))continue;
   const exact=names.includes(term);
   if(!exact&&!names.some(n=>n.startsWith(term)))continue;
   const p={id:r[0],name:r[1],region:r[3],country:r[4],latitude:r[5],longitude:r[6]};
   results.push({place:{...p,label:placeLabel(p)},rank:exact?0:2,population:r[7]});
 }
 for(const {row:r,names} of airports){
   if(!fitsRegion(region,r[4],r[9],r[5],r[8])||(country&&!countryMatches(country,r[5],r[8])))continue;
   const codeExact=normalize(r[2])===term;
   const explicitAirport=term.includes("airport");
   if(!codeExact&&!names.some(n=>n.startsWith(term)))continue;
   // An exact city selection or airport code wins over fuzzy airport matches.
   const p={id:-1000000000-r[0],name:r[1]+" ("+r[2]+")",region:r[4],country:r[5],latitude:r[6],longitude:r[7],tripCity:airportCity(r)};
   results.push({place:{...p,label:placeLabel(p)},rank:codeExact?0:explicitAirport?1:3,population:r[10]?10000000:0});
 }
 const seen=new Set<string>();return results.sort((a,b)=>a.rank-b.rank||b.population-a.population||a.place.label.localeCompare(b.place.label)).flatMap(r=>{
   const key=normalize(r.place.label);
   if(seen.has(key))return [];seen.add(key);return [r.place];
 }).slice(0,Math.max(1,Math.min(10,limit)));
}
