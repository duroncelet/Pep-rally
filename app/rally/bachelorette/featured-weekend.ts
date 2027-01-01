import { matchDestinationPack,packPicks } from "./destination-packs.ts";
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
    const rental=new URL("https://www.airbnb.com/s/"+encodeURIComponent(pack.neighborhood.replace(/\s+/g,"-"))+"--"+encodeURIComponent(pack.state)+"/homes");
    rental.searchParams.set("query",pack.neighborhood+", "+pack.region);
    rental.searchParams.set("adults",String(group));
    if(/^\d{4}-\d{2}-\d{2}$/.test(start)&&/^\d{4}-\d{2}-\d{2}$/.test(end)&&end>start){rental.searchParams.set("checkin",start);rental.searchParams.set("checkout",end);}
    const budget=nightly>0&&Number.isFinite(nightly)?"Your target: $"+Math.round(nightly).toLocaleString("en-US")+" per night for the group. ":"";
    const event=tripEventNotices(city,start,end)[0];
    const target=budget+(event?"Check lodging before committing: "+event.title.replace("Your trip overlaps ","")+". ":"Compare all-in room or rental totals. ")+"Prices and availability aren’t verified.";
    const {dinner,activities}=packPicks(pack,start,end,notes,vibe);
    const stay:Pick=group<=8?pack.stay:{phase:"Home base",title:"Whole-group rental near "+pack.neighborhood,explanation:"Compare real beds, permitted occupancy, house rules, travel time and the full total.",action:"Search rentals for your dates",url:rental.href,kind:"stay"};
    return {target,picks:[stay,dinner,...activities],alternatives:[{label:"Compare group rentals on Airbnb",url:rental.href},{label:"Explore local ideas from the destination guide",url:pack.guide}]};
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
  const target=(budget?"Your target: $"+budget.toLocaleString("en-US")+" per night for the group. ":"")+
    (event?"Price the stay before committing to anything else; your dates overlap "+(palm?"a major desert festival":"Derby Week")+". ":"Compare the all-in lodging total for the group. ")+"Prices and availability aren’t verified.";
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
    explanation:"Compare actual beds, group occupancy, host rules and the final total before paying.",
    action:"Search rentals for your group",url:airbnb.url,kind:"stay"
  }:{phase:"Home base",title:stay.title,explanation:stay.note+" Check how many rooms your group needs.",action:"Check rooms directly",url:stay.url,kind:"stay"}];
  if(palm) {
    if(!vegan && dinner) picks.push({phase:"Dress-up dinner",title:dinner.title,explanation:"A stylish dinner in the city; check menus, group seating and reservation terms.",action:"See menu and reserve",url:dinner.url,kind:"food"});
    else { const plant=get("food")[0]; if(plant) picks.push({phase:"Dinner",title:plant.title,explanation:plant.note,action:"Compare local options",url:plant.url,kind:"food"}); }
    const museum:Pick={phase:"Art & design",title:"Palm Springs Art Museum",explanation:"An indoor art or architecture visit. Check the museum’s opening days, especially for a Tuesday or Wednesday trip.",action:"Plan a museum visit",url:"https://www.psmuseum.org/visit",kind:"activity"};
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
  const alternatives=[{label:"Compare your group’s Airbnb search",url:airbnb.url}];
  const expedia=get("stay").find(p=>p.url.startsWith("https://www.expedia.com/"));
  if(expedia) alternatives.push({label:"Compare hotels on Expedia",url:expedia.url});
  // The curated plans are ideas, not an automatically booked schedule.
  return {picks,target,alternatives};
}
