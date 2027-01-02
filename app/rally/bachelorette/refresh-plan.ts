import { generateBacheloretteArtifact, type ItineraryArtifact } from "../../agentic/rally-runtime.ts";
import { validTripDates } from "./destinations.ts";
import { customVibe, presetVibes } from "./recommendations.ts";

export type TripBasis = { city: string; startDate: string; endDate: string; vibe: string; brideTraits?: string; mustAvoid?: string; perPerson: number; count: number };
export type RefreshEvent = { id: string; day: number; time: string; title: string; owner: string; bookingUrl?: string; note?: string; estimatedCost?: number; status: "Idea" | "Shortlisted" | "Booked"; required?: "required" | "optional" };

export function tripBasis(input: TripBasis) {
  return JSON.stringify([input.city.trim().toLowerCase(), input.startDate, input.endDate, input.vibe, (input.brideTraits || "").trim(), (input.mustAvoid || "").trim(), input.perPerson, input.count]);
}

export function lodgingNights(start:string,end:string):number|null {
  return validTripDates(start,end)?Math.max(1,Math.round((Date.parse(end)-Date.parse(start))/86400000)):null;
}

export function itineraryEvents(artifact: ItineraryArtifact, start: string, end: string, owner:string, id:()=>string):RefreshEvent[] {
  const dayCount=Math.max(1,Math.min(32,1+Math.round((Date.parse(end)-Date.parse(start))/86400000)||1));
  const days=dayCount===1?[artifact.days[1]]:dayCount===2?[artifact.days[0],{...artifact.days[1],items:[...artifact.days[1].items,{time:"Time TBD",title:"Departures",note:"",estimatedCost:0,required:"optional" as const}]}]:[artifact.days[0],artifact.days[1],...Array.from({length:dayCount-3},()=>({label:"Open day",items:[{time:"Flexible",title:"Free time — add an activity if you like",note:"",estimatedCost:0,required:"optional" as const}]})),artifact.days[2]];
  return days.flatMap((day,index)=>day.items.map(item=>({...item,id:id(),day:index+1,owner,status:"Idea" as const})));
}

export function refreshPreview(input:TripBasis,owner:string,id:()=>string):RefreshEvent[] {
  if(!input.city.trim() || !validTripDates(input.startDate,input.endDate)) throw new Error("Choose a destination and valid dates (up to 31 nights) in Edit trip details.");
  if(!Number.isInteger(input.count)||input.count<1||input.count>100||!Number.isFinite(input.perPerson)||input.perPerson<=0||input.perPerson>100000) throw new Error("Choose 1–100 guests and a positive budget of at most $100,000 per person.");
  if(![...presetVibes,customVibe].some(v=>v===input.vibe)) throw new Error("Choose a weekend vibe in Edit trip details.");
  // Use only local recommendation logic; free-text preferences do not leave the browser.
  const avoid=(input.mustAvoid||"").trim();
  const notes=[input.brideTraits,avoid && (/^(no|skip|avoid|without|not into)\s/i.test(avoid)?avoid:"Avoid "+avoid)].filter(Boolean).join(". ").slice(0,1000);
  const artifact=generateBacheloretteArtifact({city:input.city,startDate:input.startDate,endDate:input.endDate,dates:input.startDate+" to "+input.endDate,headcount:String(input.count),budget:String(input.perPerson),vibe:input.vibe,vibeDetails:notes});
  return itineraryEvents(artifact,input.startDate,input.endDate,owner,id);
}

export function mergeItinerary(current:RefreshEvent[],proposed:RefreshEvent[],replaceIdeas:boolean):RefreshEvent[] {
  const preserved=replaceIdeas?current.filter(e=>e.status!=="Idea"):[...current];
  const key=(e:RefreshEvent)=>e.bookingUrl||e.day+":"+e.title.trim().toLowerCase();
  const seen=new Set(preserved.map(key));
  for(const e of proposed) {const k=key(e);if(!seen.has(k)){preserved.push(e);seen.add(k);}}
  return preserved.sort((a,b)=>a.day-b.day);
}
