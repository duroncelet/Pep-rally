// Approximate regional outdoor planting windows from UC Master Gardener guidance.
// These are not a user's exact USDA zone, frost dates, local soil, or live forecast.
export const californiaPlantingSource="https://www.ucanr.edu/program/uc-master-gardener-program/time-planting";
export type CaliforniaRegion="South Coast"|"North & North Coast"|"Interior Valleys"|"Desert Valleys";
type Window={months:number[];label:string;method:string};
const range=(a:number,b:number)=>Array.from({length:b-a+1},(_,i)=>a+i);
const wrap=(a:number,b:number)=>[...range(a,12),...range(1,b)];
const w=(months:number[],label:string,method="Sow outside"):Window=>({months,label,method});
const transplant="Plant young transplants outside";
const calendar:Record<CaliforniaRegion,Record<string,Window>>={
 "South Coast":{
  Tomatoes:w(range(4,7),"April to mid-July",transplant),Peppers:w([4,5],"April–May",transplant),Lettuce:w(wrap(8,4),"August–April"),Carrots:w(range(1,9),"January–September"),Beans:w(range(3,8),"March–August"),Cucumbers:w(range(4,6),"April–June"),
 },
 "North & North Coast":{
  Tomatoes:w([5],"May",transplant),Peppers:w([5],"May",transplant),Lettuce:w(range(2,8),"February–August"),Carrots:w([...range(1,5),7,8],"January–May and July–August"),Beans:w(range(5,7),"May–July"),Cucumbers:w(range(4,6),"April–June"),
 },
 "Interior Valleys":{
  Tomatoes:w([4,5],"April–May",transplant),Peppers:w([5],"May",transplant),Lettuce:w([8,...wrap(11,3)],"August and November–March"),Carrots:w([8,9,...range(2,4)],"February–April and August–September"),Beans:w([4,5,7,8],"April–May and July–August"),Cucumbers:w(range(4,7),"April–July"),
 },
 "Desert Valleys":{
  Tomatoes:w(wrap(12,3),"December–March",transplant),Peppers:w([3],"March",transplant),Lettuce:w(range(9,12),"September–December"),Carrots:w(range(9,12),"September–December"),Beans:w([1,2,3,8],"January–March and August"),Cucumbers:w([...range(2,5),8],"February–May and August"),
 },
};
const norm=(s:string)=>s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
export function suggestedCaliforniaRegion(location:string):CaliforniaRegion|null {
 const [city,region,country]=location.split(",").map(norm);
 if(!city||!["ca","california"].includes(region)||country&&!["united states","us","usa"].includes(country))return null;
 // Offer only broad, recognizable coastal/valley examples. The gardener can change
 // the region; these names do not establish a precise microclimate.
 if(["los angeles","culver city","santa monica","long beach","torrance","san diego","ventura","santa barbara","san luis obispo","redondo beach"].includes(city))return "South Coast";
 if(["san francisco","oakland","berkeley","santa cruz","monterey"].includes(city))return "North & North Coast";
 if(["sacramento","fresno","modesto","stockton","bakersfield"].includes(city))return "Interior Valleys";
 if(["palm springs","indio","coachella","el centro","palm desert"].includes(city))return "Desert Valleys";
 return null;
}
export const californiaRegions=Object.keys(calendar) as CaliforniaRegion[];
export function regionalWindow(region:CaliforniaRegion,crop:string){return Object.hasOwn(calendar,region)&&Object.hasOwn(calendar[region],crop)?calendar[region][crop]:null;}
export function regionalPlanting(region:CaliforniaRegion,crop:string,date:string) {
 const window=regionalWindow(region,crop);const month=Number(date.slice(5,7));const day=Number(date.slice(8,10));
 if(!window||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return null;
 const inSeason=window.months.includes(month)&&!(region==="South Coast"&&crop==="Tomatoes"&&month===7&&day>15);
 return {...window,inSeason,source:californiaPlantingSource};
}
