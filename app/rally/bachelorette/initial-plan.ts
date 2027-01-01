import type { ItineraryArtifact } from "../../agentic/rally-runtime.ts";
import { featuredWeekend } from "./featured-weekend.ts";
import { budgetEnvelope } from "./budget.ts";
import { preferenceActivities, shortlistIdeas } from "./recommendations.ts";

export function localizeItinerary(artifact:ItineraryArtifact,answers:Record<string,string>):ItineraryArtifact {
  const plan=structuredClone(artifact);
  const {city="",startDate="",endDate="",vibe="",vibeDetails=""}=answers;
  const count=Math.max(1,Number(answers.headcount)||1);
  const nights=Math.max(1,Math.round((Date.parse(endDate)-Date.parse(startDate))/86400000)||1);
  const budget=budgetEnvelope(plan.totalPerPerson,count);
  const featured=featuredWeekend(city,startDate,endDate,count,vibeDetails,vibe,budget.lodging/nights);
  const first=plan.days[0].items;
  const main=plan.days[1].items;
  const final=plan.days[2].items;
  first[0].estimatedCost=Math.round(budget.lodging/count*100)/100;
  const food=budget.food/count;
  first[1].estimatedCost=Math.round(food*.35*100)/100;
  main[0].estimatedCost=Math.round(food*.2*100)/100;
  main[2].estimatedCost=Math.round(food*.35*100)/100;
  final[0].estimatedCost=Math.round((food-first[1].estimatedCost-main[0].estimatedCost-main[2].estimatedCost)*100)/100;
  main[1].estimatedCost=Math.round(budget.activities/count*100)/100;
  final[0].note=`Keep about $${(budget.buffer/count).toFixed(2)} per person uncommitted and $${(budget.transport/count).toFixed(2)} for local rides. Planning allowances only; verify all costs.`;
  first[0].required="optional";
  main[0].required="optional";
  final[0].required="optional";

  // Named providers are curated suggestions, never claims of a confirmed reservation.
  const use=(item:typeof main[number],pick:NonNullable<typeof featured>["picks"][number],prefix="")=>{
    item.title=prefix+pick.title;
    item.note=pick.explanation+" Check dates, total cost and availability directly.";
    item.bookingUrl=pick.url;
  };
  if(featured) {
    const stay=featured.picks.find(p=>p.kind==="stay");
    const dinner=featured.picks.find(p=>p.kind==="food");
    const activity=featured.picks.find(p=>p.kind==="activity");
    if(stay)use(first[0],stay,"Price a stay: ");
    if(dinner)use(main[2],dinner);
    if(activity) {
      use(main[1],activity);
      if(/Barton Springs/.test(activity.title)) main[1].time="11:30 AM";
    }
    const extras=featured.picks.filter(p=>(p.kind==="activity"||p.kind==="nightlife")&&p.url!==activity?.url);
    // A second named option is a genuine optional alternative, not a stacked schedule.
    const evening=extras.find(p=>/magic|follies|show|second city|snug harbor|ghosts & gravestones|penn & teller/i.test(p.title));
    if(evening) {
      const allowance=Math.round(main[1].estimatedCost*.5*100)/100;
      main[1].estimatedCost-=allowance;
      main.push({time:"Evening · check showtime",title:evening.title,note:evening.explanation,estimatedCost:allowance,bookingUrl:evening.url,required:"optional"});
    }
    for(const option of extras.filter(p=>p!==evening).slice(0,3)) {
      main.push({time:"Flexible · alternative",title:option.title,note:option.explanation+" Swap this for the main activity if the group prefers; check actual cost.",estimatedCost:0,bookingUrl:option.url,required:"optional"});
    }
  } else {
    // Unsupported cities get a transparent, actionable local search instead of invented venues.
    const groups=shortlistIdeas(city,vibe,vibeDetails,count,startDate,endDate);
    const activity=groups.find(g=>g.kind==="activity")?.items[0];
    const foodPick=groups.find(g=>g.kind==="food")?.items[0];
    const stay=groups.find(g=>g.kind==="stay")?.items.find(p=>p.url.startsWith("https://www.airbnb.com/"));
    if(activity)main[1].bookingUrl=activity.url;
    if(foodPick)main[2].bookingUrl=foodPick.url;
    if(stay)first[0].bookingUrl=stay.url;
    for(const choice of preferenceActivities(vibe,vibeDetails).slice(1,4)) {
      const pick=groups.find(g=>g.kind==="activity")?.items.find(p=>p.title===choice.title);
      if(pick)main.push({time:"Flexible · alternative",title:pick.title,note:pick.note,estimatedCost:0,bookingUrl:pick.url,required:"optional"});
    }
  }
  return plan;
}
