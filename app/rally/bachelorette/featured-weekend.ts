import { matchDestinationPack,packPicks,packCountry,nycStayAdvice,nycShortStayGuide } from "./destination-packs.ts";
import { austinWeekend } from "./austin-weekend.ts";
import { tripEventNotices } from "./trip-events.ts";
import { shortlistIdeas } from "./recommendations.ts";

type Pick = {phase:string;title:string;explanation:string;action:string;url:string;kind:"stay"|"food"|"activity"|"nightlife"};
type Brief = {picks:Pick[];target:string;alternatives:{label:string;url:string}[]};

function localCity(city:string, name:string, region:string, fullRegion:string) {
  const [place,state,country,...extra]=city.toLowerCase().trim().split(",").map(x=>x.trim());
  return place===name && !extra.length && (!state || [region,fullRegion,"united states"].includes(state)) && (!country || country==="united states");
}

export function featuredWeekend(city:string,start:string,end:string,count:number,notes:string,vibe:string,nightly:number):Brief|null {
  const austin=austinWeekend(city,start,end,count,notes,vibe,nightly);
  if(austin) return austin;
  const pack=matchDestinationPack(city);
  if(pack) {
    const group=Number.isFinite(count)?Math.max(1,Math.min(100,Math.floor(count))):1;
    const location=pack.country?[pack.neighborhood,pack.city,packCountry(pack)]:[pack.neighborhood,pack.state];
    const rental=new URL("https://www.airbnb.com/s/"+location.map(x=>encodeURIComponent(x.replace(/\s+/g,"-"))).join("--")+"/homes");
    rental.searchParams.set("query",pack.country?location.join(", "):pack.neighborhood+", "+pack.region);
    const hotelSearch=new URL("https://www.expedia.com/Hotel-Search");hotelSearch.searchParams.set("destination",[pack.city,pack.region,packCountry(pack)].join(", "));hotelSearch.searchParams.set("adults",String(group));
    if(/^\d{4}-\d{2}-\d{2}$/.test(start)&&/^\d{4}-\d{2}-\d{2}$/.test(end)&&end>start){hotelSearch.searchParams.set("startDate",start);hotelSearch.searchParams.set("endDate",end);}
    rental.searchParams.set("adults",String(group));
    if(/^\d{4}-\d{2}-\d{2}$/.test(start)&&/^\d{4}-\d{2}-\d{2}$/.test(end)&&end>start){rental.searchParams.set("checkin",start);rental.searchParams.set("checkout",end);}
    const budget=nightly>0&&Number.isFinite(nightly)?"Aim for $"+Math.round(nightly).toLocaleString("en-US")+" a night for the whole group"+(pack.country?" (USD)":"")+". ":"";
    const event=tripEventNotices(city,start,end)[0];
    const target=budget+(pack.hotelFirst?nycStayAdvice+" ":"")+(event?"Start with rooms: "+event.title.replace("Your trip overlaps ","")+" is happening then. ":"Check the full price, including fees. ")+"Check current prices and availability before booking.";
    const {dinner,activities}=packPicks(pack,start,end,notes,vibe);
    const stay:Pick=group<=8?pack.stay:pack.hotelFirst?{phase:"Where to stay",title:"Hotel rooms near "+pack.neighborhood,explanation:"Ask a few hotels about a group rate and enough rooms on the same floor.",action:"Compare hotel rooms",url:hotelSearch.href,kind:"stay"}:{phase:"Home base",title:"Whole-group rental near "+pack.neighborhood,explanation:"Look for enough actual beds for everyone, and check the house rules and distance from your plans.",action:"Search rentals for your dates",url:rental.href,kind:"stay"};
    return {target,picks:[stay,dinner,...activities],alternatives:[...(pack.hotelFirst?[{label:"Compare hotel rooms",url:hotelSearch.href},{label:"NYC rules for short stays",url:nycShortStayGuide}]:[{label:"Compare group rentals on Airbnb",url:rental.href}]),{label:"See more local favorites",url:pack.guide}]};
  }

  const palm=localCity(city,"palm springs","ca","california");
  const louisville=localCity(city,"louisville","ky","kentucky");
  // Reuse the vetted, named venue catalog rather than inventing places or rates.
  const groups=shortlistIdeas(city,vibe,notes,count,start,end);
  const get=(kind:Pick["kind"])=>groups.find(g=>g.kind===kind)?.items||[];
  const firstNamed=(kind:Pick["kind"])=>get(kind).find(p=>p.named);
  if(!firstNamed("stay") || !firstNamed("activity")) return null;

  const group=Number.isFinite(count)?Math.max(1,Math.min(100,Math.floor(count))):1;
  const airbnb=get("stay").find(p=>p.url.startsWith("https://www.airbnb.com/"))!;
  const budget=Number.isFinite(nightly)&&nightly>0?Math.round(nightly):null;
  const event=tripEventNotices(city,start,end)[0];
  const target=(budget?"Aim for $"+budget.toLocaleString("en-US")+" a night for the whole group. ":"")+
    (event?"Start with a place to stay. Your dates overlap "+(palm?"a major desert festival":"Derby Week")+". ":"Check the full price for the group, including fees. ")+"Check current prices and availability before booking.";
  const vegan=/\b(?:vegan|vegetarian|plant.based)\b/i.test(notes);
  const indoor=/\b(?:no|skip|avoid|without)\s+(?:outdoor\w*|hiking|hikes|walking|trails?)\b|\bindoors? only\b/i.test(notes);
  const noCar=/\b(?:no|without|skip)\s+(?:(?:a|the)\s+)?(?:car|driving|rental car)\b/i.test(notes);
  const sober=/\b(?:no|skip|avoid|without)\s+(?:alcohol|clubs|nightlife|bars|drinking|bourbon)\b|\b(?:sober|alcohol.free)\b/i.test(notes);
  const arts=/goth|moody|cozy|cosy|art|gallery|museum|classy|chic/i.test(notes+" "+vibe);
  const stay=firstNamed("stay")!;
  const dinner=firstNamed("food");
  const activity=firstNamed("activity")!;
  const picks:Pick[]=[group>8?{
    phase:"Home base",title:"A whole-group rental in "+(palm?"Palm Springs":louisville?"Louisville":city.split(",")[0]),
    explanation:"Look for enough beds and check whether the host allows your group size.",
    action:"Search rentals for your group",url:airbnb.url,kind:"stay"
  }:{phase:"Home base",title:stay.title,explanation:stay.note+" See how many rooms your group would need.",action:"Check rooms directly",url:stay.url,kind:"stay"}];
  if(palm) {
    if(!vegan && dinner) picks.push({phase:"Dress-up dinner",title:dinner.title,explanation:"A fun excuse to dress up. Ask about a table for the whole group.",action:"See menu and reserve",url:dinner.url,kind:"food"});
    else { const plant=get("food")[0]; if(plant) picks.push({phase:"Dinner",title:plant.title,explanation:plant.note,action:"Compare local options",url:plant.url,kind:"food"}); }
    const museum:Pick={phase:"Art & design",title:"Palm Springs Art Museum",explanation:"A lovely afternoon indoors with art and architecture. Check opening days if you’re there midweek.",action:"Plan a museum visit",url:"https://www.psmuseum.org/visit",kind:"activity"};
    const tram:Pick={phase:"Mountain escape",title:"Palm Springs Aerial Tramway",explanation:"The mountain station is typically 30–40°F cooler than the desert floor. Bring a warm layer and check conditions and tickets.",action:"Check tram tickets and weather",url:"https://pstramway.com/",kind:"activity"};
    if(arts||indoor) picks.push(museum);
    if(!indoor&&!noCar) picks.push(tram);
    if(!picks.includes(museum)) picks.push(museum);
  } else if(louisville) {
    if(dinner&&!vegan) picks.push({phase:"Dinner in NuLu",title:dinner.title,explanation:dinner.note,action:"Check menu and group reservations",url:dinner.url,kind:"food"});
    else {const plant=get("food")[0];if(plant)picks.push({phase:"Dinner",title:plant.title,explanation:plant.note,action:"Compare local options",url:plant.url,kind:"food"});}
    if(!sober) {
      const tour=get("activity").find(p=>p.title.includes("Old Forester"));
      if(tour) picks.push({phase:"Bourbon experience",title:tour.title,explanation:tour.note,action:"Check tour dates",url:tour.url,kind:"activity"});
    }
    picks.push({phase:"Art & culture",title:activity.title,explanation:activity.note,action:"Plan a visit",url:activity.url,kind:"activity"});
  } else {
    if(dinner&&!vegan) picks.push({phase:"Dinner",title:dinner.title,explanation:dinner.note,action:"Check the menu and reservations",url:dinner.url,kind:"food"});
    else {const plant=get("food")[0];if(plant)picks.push({phase:"Dinner",title:plant.title,explanation:plant.note,action:"Compare local options",url:plant.url,kind:"food"});}
    picks.push({phase:"Daytime activity",title:activity.title,explanation:activity.note,action:"Check hours and tickets",url:activity.url,kind:"activity"});
  }
  const night=firstNamed("nightlife");
  if(night&&!sober) picks.push({phase:"After dinner",title:night.title,explanation:night.note,action:"Check hours and seating",url:night.url,kind:"nightlife"});
  const alternatives=[{label:"Find a house on Airbnb",url:airbnb.url}];
  const expedia=get("stay").find(p=>p.url.startsWith("https://www.expedia.com/"));
  if(expedia) alternatives.push({label:"Compare hotels on Expedia",url:expedia.url});
  // The curated plans are ideas, not an automatically booked schedule.
  return {picks,target,alternatives};
}
