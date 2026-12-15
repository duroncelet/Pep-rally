import { destinations } from "./destinations.ts";
import { mapsSearchUrl, webSearchUrl, type ResolvedPlace } from "./planner.ts";

export const presetVibes = ["Poolside & playful", "Foodie & fabulous", "Wellness & slow", "Big night out", "Crafty & cozy"] as const;
export const customVibe = "Other";

const regions: Record<string, string> = { CA: "California", TN: "Tennessee", LA: "Louisiana", TX: "Texas", IL: "Illinois" };
export function destinationMatches(input: string): ResolvedPlace[] {
  const [name, region] = input.toLowerCase().trim().split(",").map(part => part.trim());
  if (!name || name.length < 2) return [];
  return [...destinations, { name: "Los Angeles", state: "CA", lat: 34.05, lon: -118.24, aliases: ["los angeles"] }].flatMap((d,i) => {
    if (!d.aliases.some(alias => alias.startsWith(name)) || (region && !d.state.toLowerCase().startsWith(region) && !regions[d.state].toLowerCase().startsWith(region))) return [];
    return [{ id: -1-i, name: d.name, region: regions[d.state], country: "United States", latitude: d.lat, longitude: d.lon, label: d.name + ", " + regions[d.state] + ", United States" }];
  });
}

const activityThemes = [
  { terms: /pottery|ceramic|craft|paint|jewelry|flower|floral|art class/i, title: "Hands-on creative workshop", q: "group pottery art or craft workshop" },
  { terms: /hike|hiking|nature|outdoor|garden|trail/i, title: "Nature outing", q: "botanical garden easy nature walks" },
  { terms: /spa|wellness|yoga|massage|quiet|relax|slow/i, title: "Spa or restorative afternoon", q: "day spa group spa treatments" },
  { terms: /cook|foodie|tasting menu|baking/i, title: "Group cooking class", q: "group cooking class" },
  { terms: /danc|music|karaoke|night out|nightlife|club/i, title: "Music or dancing", q: "live music dancing group venues" },
  { terms: /pool|swim|cabana/i, title: "Pool afternoon", q: "hotel pool day pass cabana" },
  { terms: /museum|gallery|exhibit/i, title: "Museum or gallery visit", q: "art museum galleries" },
  { terms: /comedy|stand.up|improv/i, title: "Comedy show", q: "comedy club improv shows" },
];
function positiveNotes(notes: string) {
  return notes.replace(/\b(?:no|skip|avoid|without|not into)\s+[^,.!;]*(?=[,.!;]|$)/gi,"");
}
export function preferenceActivity(vibe: string, notes = "") {
  const combined = positiveNotes(notes);
  const found = activityThemes.find(x => x.terms.test(combined)) ?? activityThemes.find(x => x.terms.test(vibe));
  return found || { title: "Local experience for the group", q: "group activities local experiences" };
}

type Pick = { title:string; url:string; note:string; named?:boolean; stayKind?:"Hotel"|"Airbnb"|"VRBO" };
const curated: Record<string, { stay:Pick; food:Pick; activity:Pick; region:RegExp }> = {
  "palm springs": {region:/^(ca|california)$/i,
    stay:{title:"The Saguaro Palm Springs",url:"https://thesaguaro.com/",note:"Pool-centered hotel; compare rooms and the full nightly total.",named:true,stayKind:"Hotel"},
    food:{title:"Workshop Kitchen + Bar",url:"https://www.workshopkitchenbar.com/",note:"Dinner option; ask about group seating and dietary needs.",named:true},
    activity:{title:"Palm Springs Aerial Tramway",url:"https://pstramway.com/",note:"A change of scene from the pool; check hours, tickets and weather.",named:true}},
  "nashville": {region:/^(tn|tennessee)$/i,
    stay:{title:"Urban Cowboy East Nashville",url:"https://www.urbancowboy.com/east-nashville",note:"Boutique hotel; compare rooms and travel time to your plans.",named:true,stayKind:"Hotel"},
    food:{title:"City House",url:"https://cityhousenashville.com/",note:"Dinner in Germantown; confirm seating and cancellation terms.",named:true},
    activity:{title:"Ryman Auditorium tour",url:"https://www.ryman.com/visit/tours",note:"Daytime music history; check tour availability.",named:true}},
  "los angeles": {region:/^(ca|california)$/i,
    stay:{title:"Hotel Figueroa",url:"https://www.hotelfigueroa.com/our-hotel/",note:"Downtown hotel; compare the full cost and travel times.",named:true,stayKind:"Hotel"},
    food:{title:"Guelaguetza",url:"https://www.ilovemole.com/pages/restaurant",note:"Oaxacan food in Koreatown; confirm seating for the group.",named:true},
    activity:{title:"The Broad",url:"https://www.thebroad.org/visit",note:"Contemporary art downtown; check admission and group ticket rules.",named:true}},
};

export function shortlistIdeas(city: string, vibe: string, notes: string, count: number, start: string, end: string) {
  const where = city.trim();
  const [name, region, country] = where.toLowerCase().split(",").map(v=>v.trim());
  const candidate = Object.hasOwn(curated,name) ? curated[name] : null;
  const local = candidate && (!region || candidate.region.test(region)) && (!country || country === "united states") ? candidate : null;
  const activity = preferenceActivity(vibe, notes);
  const search = (title: string, query: string, note: string):Pick=>({title,url:mapsSearchUrl(query+" in "+where),note});
  const airbnb = new URL("https://www.airbnb.com/s/homes");
  airbnb.searchParams.set("query",where);
  airbnb.searchParams.set("adults",String(Math.max(1,Math.min(100,count||1))));
  if(start && end && end > start) { airbnb.searchParams.set("checkin",start); airbnb.searchParams.set("checkout",end); }
  const vegan = /\b(?:vegan|vegetarian|plant.based)\b/i.test(positiveNotes(notes));
  const quietNight = /\b(?:no|skip|avoid|without)\s+(?:alcohol|clubs|nightlife|bars|drinking)\b|\b(?:sober|alcohol.free)\b/i.test(notes);
  const palmSprings = local && name === "palm springs";
  const dinnerSearch = new URL("https://www.opentable.com/s");
  dinnerSearch.searchParams.set("term",where);
  dinnerSearch.searchParams.set("covers",String(Math.max(1,Math.min(100,count||1))));
  if(start) dinnerSearch.searchParams.set("dateTime",start+"T19:00");
  return [
    { heading:"Where to stay", kind:"stay" as const, items:[
      ...(local ? [local.stay] : []), search(count > 8 ? "Hotels with group room blocks" : "Hotels close to your plans",count > 8 ? "hotels group room blocks":"hotels","Compare room setup, travel time and the full price."),
      {title:"Search group stays on Airbnb",url:airbnb.href,note:"Confirm location, dates, occupancy and any rules on the listing."},
      {title:"Search group stays on Vrbo",url:webSearchUrl("Vrbo vacation rentals "+where),note:"Compare all-in totals and cancellation terms on the listing."}
    ] as Pick[] },
    { heading:"Where to eat", kind:"food" as const, items:[
      search(vegan ? "Plant-based group dinner" : "Group-friendly dinner",vegan ? "vegan vegetarian group dinner restaurants":"group-friendly dinner restaurants","Ask about seating, deposits and dietary needs."),
      ...(!vegan && local ? [local.food] : []),
      ...(!vegan && palmSprings ? [{title:"Bar Cecil",url:"https://barcecil.com/",note:"Bistro and cocktails; check reservations and group size.",named:true}] : []),
      {title:"Look for a table on OpenTable",url:dinnerSearch.href,note:"Confirm the number of guests, date and time on OpenTable."},
      search("Brunch near your stay","brunch group reservations","Try a reservation or an easy walk-in backup.")
    ] as Pick[] },
    ...(!quietNight ? [{ heading:"Where to go out", kind:"nightlife" as const, items:[
      ...(palmSprings ? [{title:"Bootlegger Tiki",url:"https://www.bootleggertiki.com/",note:"Small cocktail bar; verify seating for your group.",named:true}] : []),
      search("Cocktail bars for groups","cocktail bars group seating","Confirm reservations, age rules and any minimum."),
      search("Live music for the group","live music venues","Check the venue calendar for your dates.")
    ] as Pick[] }] : []),
    { heading:"What to do", kind:"activity" as const, items:[
      search(activity.title,activity.q,"Check dates, capacity and refund terms before paying."),
      ...(local ? [local.activity] : []),
      search("Indoor backup","indoor group activities museums","Keep a backup for weather or a schedule change.")
    ] as Pick[] },
  ];
}
