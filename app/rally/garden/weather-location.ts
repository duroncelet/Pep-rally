type Candidate={admin1?:string;country?:string};
const US:Record<string,string>={al:"alabama",ak:"alaska",az:"arizona",ar:"arkansas",ca:"california",co:"colorado",ct:"connecticut",de:"delaware",fl:"florida",ga:"georgia",hi:"hawaii",id:"idaho",il:"illinois",in:"indiana",ia:"iowa",ks:"kansas",ky:"kentucky",la:"louisiana",me:"maine",md:"maryland",ma:"massachusetts",mi:"michigan",mn:"minnesota",ms:"mississippi",mo:"missouri",mt:"montana",ne:"nebraska",nv:"nevada",nh:"new hampshire",nj:"new jersey",nm:"new mexico",ny:"new york",nc:"north carolina",nd:"north dakota",oh:"ohio",ok:"oklahoma",or:"oregon",pa:"pennsylvania",ri:"rhode island",sc:"south carolina",sd:"south dakota",tn:"tennessee",tx:"texas",ut:"utah",vt:"vermont",va:"virginia",wa:"washington",wv:"west virginia",wi:"wisconsin",wy:"wyoming",dc:"district of columbia"};
const norm=(value:string="")=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
// Don't discard a location qualifier when a visitor has already supplied it.
export function qualifiedWeatherCandidates<T extends Candidate>(location:string,candidates:T[]):T[] {
 const qualifiers=location.split(",").slice(1).map(norm).filter(Boolean);
 if(!qualifiers.length)return candidates;
 return candidates.filter(p=>qualifiers.every(q=>{
   const region=norm(p.admin1),country=norm(p.country);
   if(q===region||q===country)return true;
   if(country==="united states"&&(q==="us"||q==="usa"||US[q]===region))return true;
   return country==="united kingdom"&&["uk","great britain"].includes(q);
 }));
}
