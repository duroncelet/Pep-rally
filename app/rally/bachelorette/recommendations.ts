import { destinationPacks, matchDestinationPack, packPicks, packCountry, hotelFirstDestination, nycStayAdvice, nycShortStayGuide } from "./destination-packs.ts";
import { destinations } from "./destinations.ts";
import { mapsSearchUrl, webSearchUrl, type ResolvedPlace } from "./planner.ts";

export const presetVibes = ["Poolside & playful", "Foodie & fabulous", "Wellness & slow", "Big night out", "Crafty & cozy"] as const;
export const customVibe = "Other";

const regions: Record<string, string> = { CA: "California", TN: "Tennessee", LA: "Louisiana", TX: "Texas", IL: "Illinois", MN: "Minnesota", KY:"Kentucky", AZ:"Arizona", SC:"South Carolina", GA:"Georgia", FL:"Florida", NV:"Nevada" };
export function destinationMatches(input: string): ResolvedPlace[] {
  const [name, region] = input.toLowerCase().trim().split(",").map(part => part.trim());
  if (!name || name.length < 2) return [];
  const extra: Array<{name:string;state:string;lat:number;lon:number;aliases:string[];tripCity?:string}> = [
    {name:"Los Angeles",state:"CA",lat:34.05,lon:-118.24,aliases:["los angeles"]},
    {name:"Austin",state:"MN",lat:43.66663,lon:-92.97464,aliases:["austin"]},
    {name:"Austin-Bergstrom International Airport (AUS)",state:"TX",lat:30.2672,lon:-97.7431,aliases:["aus","austin","austin airport","austin bergstrom","austin-bergstrom"],tripCity:"Austin, Texas, United States"},
    {name:"Louisville",state:"KY",lat:38.2527,lon:-85.7585,aliases:["louisville"]},
  ];
  const raw=[...destinations,...extra].flatMap((d,i) => {
    if (!d.aliases.some(alias => alias.startsWith(name)) || (region && !d.state.toLowerCase().startsWith(region) && !regions[d.state].toLowerCase().startsWith(region))) return [];
    return [{ id: -1-i, name: d.name, region: regions[d.state], country: "United States", latitude: d.lat, longitude: d.lon, ...("tripCity" in d && typeof d.tripCity === "string" && d.tripCity ? {tripCity:d.tripCity} : {}), label: d.name + ", " + regions[d.state] + ", United States" }];
  });
  const norm=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const more=destinationPacks.filter(p=>!destinations.some(d=>d.name===p.city)).flatMap((p,i)=>{
    const country=packCountry(p);
    if(!p.aliases.some(alias=>norm(alias).startsWith(norm(name)))||(region&&![p.state,p.region,country].some(r=>norm(r).startsWith(norm(region)))))return [];
    return [{id:-1000-i,name:p.city,region:p.region,country,latitude:p.latitude,longitude:p.longitude,label:[p.city,p.region,country].join(", ")}];
  });
  return [...raw,...more].filter((p,i,all)=>all.findIndex(other=>other.label===p.label)===i);
}

const activityThemes = [
  { terms: /goth|moody|dark.romantic/i, title: "Moody art or historic architecture outing", q: "historic architecture art galleries museum" },
  { terms: /classy|chic|elegant|dress.up/i, title: "Gallery visit and a dressed-up evening", q: "art galleries contemporary museum historic architecture" },
  { terms: /pottery|ceramic|craft|paint|jewelry|flower|floral|art class/i, title: "Hands-on creative workshop", q: "group pottery art or craft workshop" },
  { terms: /hike|hiking|nature|outdoor|garden|trail/i, title: "Nature outing", q: "botanical garden easy nature walks" },
  { terms: /spa|wellness|yoga|massage|quiet|relax|slow/i, title: "Spa or restorative afternoon", q: "day spa group spa treatments" },
  { terms: /cook|foodie|tasting menu|baking/i, title: "Group cooking class", q: "group cooking class" },
  { terms: /danc|music|karaoke|night out|nightlife|club/i, title: "Music or dancing", q: "live music dancing group venues" },
  { terms: /pool|swim|cabana/i, title: "Pool afternoon", q: "hotel pool day pass cabana" },
  { terms: /cozy|cosy|low.key/i, title: "Low-key café and neighborhood afternoon", q: "cozy cafes independent bookstores" },
  { terms: /museum|gallery|exhibit/i, title: "Museum or gallery visit", q: "art museum galleries" },
  { terms: /comedy|stand.up|improv/i, title: "Comedy show", q: "comedy club improv shows" },
  { terms: /magic|magician|illusion/i, title: "Magic or comedy show", q: "magic theatre comedy show group tickets" },
  { terms: /vintage|thrift|antique/i, title: "Vintage shops and antique browsing", q: "vintage clothing stores antique shops" },
  { terms: /stripper|male revue|burlesque|adult entertainment/i, title: "Optional adult revue or entertainer", q: "licensed adult revue show group reservations" },
];
function positiveNotes(notes: string) {
  return notes.replace(/\b(?:no|skip|avoid|without|not into)\s+[^,.!;]*(?=[,.!;]|$)/gi,"");
}
export function preferenceActivities(vibe:string,notes="") {
  const matched=activityThemes.filter(x=>x.terms.test(positiveNotes(notes)));
  return matched.length ? matched : activityThemes.filter(x=>x.terms.test(vibe));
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
  "louisville": {region:/^(ky|kentucky)$/i,
    stay:{title:"Hotel Genevieve",url:"https://www.hyatt.com/jdv-by-hyatt/en-US/sdfkk-hotel-genevieve",note:"Boutique NuLu hotel with a rooftop; compare rates and minimum stays.",named:true,stayKind:"Hotel"},
    food:{title:"Mayan Café",url:"https://themayancafe.com/restaurant/",note:"NuLu dinner option; confirm seating for five and any event menu.",named:true},
    activity:{title:"21c Louisville galleries",url:"https://21cmuseumhotels.com/louisville/museum/",note:"An indoor contemporary art stop; check access for your dates.",named:true}},
  "los angeles": {region:/^(ca|california)$/i,
    stay:{title:"Hotel Figueroa",url:"https://www.hotelfigueroa.com/our-hotel/",note:"Downtown hotel; compare the full cost and travel times.",named:true,stayKind:"Hotel"},
    food:{title:"Guelaguetza",url:"https://www.ilovemole.com/pages/restaurant",note:"Oaxacan food in Koreatown; confirm seating for the group.",named:true},
    activity:{title:"The Broad",url:"https://www.thebroad.org/visit",note:"Contemporary art downtown; check admission and group ticket rules.",named:true}},
};

export function shortlistIdeas(city: string, vibe: string, notes: string, count: number, start: string, end: string) {
  const where = city.trim();
  const [name, region, country] = where.toLowerCase().split(",").map(v=>v.trim());
  const candidate = Object.hasOwn(curated,name) ? curated[name] : null;
  const pack=matchDestinationPack(where);
  const hotelFirst=hotelFirstDestination(where);
  const packOptions=pack?packPicks(pack,start,end,notes,vibe):null;
  const packPick=(p:NonNullable<typeof pack>["stay"]):Pick=>({title:p.title,url:p.url,note:p.explanation,named:true,...(p.kind==="stay"?{stayKind:"Hotel" as const}:{})});
  const local = candidate && (!region || candidate.region.test(region)) && (!country || country === "united states") ? candidate : null;
  const activity = preferenceActivity(vibe, notes);
  const search = (title: string, query: string, note: string):Pick=>({title,url:mapsSearchUrl(query+" in "+where),note});
  const airbnbPlace = where.split(",").map(part=>part.trim().replace(/\s+/g,"-")).join("--");
  const airbnb = new URL("https://www.airbnb.com/s/"+encodeURIComponent(airbnbPlace)+"/homes");
  const hotels = new URL("https://www.expedia.com/Hotel-Search");
  hotels.searchParams.set("destination",where);
  hotels.searchParams.set("adults",String(Math.max(1,Math.min(100,count||1))));
  airbnb.searchParams.set("query",where);
  airbnb.searchParams.set("adults",String(Math.max(1,Math.min(100,count||1))));
  if(start && end && end > start) { airbnb.searchParams.set("checkin",start); airbnb.searchParams.set("checkout",end); hotels.searchParams.set("startDate",start); hotels.searchParams.set("endDate",end); }
  const vegan = /\b(?:vegan|vegetarian|plant.based)\b/i.test(positiveNotes(notes));
  const quietNight = /\b(?:no|skip|avoid|without)\s+(?:alcohol|clubs|nightlife|bars|drinking)\b|\b(?:sober|alcohol.free)\b/i.test(notes);
  const palmSprings = local && name === "palm springs";
  const louisville = local && name === "louisville";
  const moody = /goth|moody|dark.romantic/i.test(positiveNotes(notes));
  const classy = /classy|chic|elegant/i.test(positiveNotes(notes));
  const dinnerSearch = new URL("https://www.opentable.com/s");
  dinnerSearch.searchParams.set("term",where);
  dinnerSearch.searchParams.set("covers",String(Math.max(1,Math.min(100,count||1))));
  if(start) dinnerSearch.searchParams.set("dateTime",start+"T19:00");
  return [
    { heading:"Where to stay", kind:"stay" as const, items:[
      ...(pack ? [packPick(pack.stay)] : []), ...(local ? [local.stay] : []), ...(louisville ? [{title:"21c Museum Hotel Louisville",url:"https://21cmuseumhotels.com/louisville/",note:"Downtown museum hotel; compare all-in price and Derby Week minimums.",named:true,stayKind:"Hotel" as const}] : []), search(count > 8 ? "Hotels with group room blocks" : "Hotels close to your plans",count > 8 ? "hotels group room blocks":"hotels","Compare room setup, travel time and the full price."),
      {title:"Compare hotels on Expedia",url:hotels.href,note:"Check the number of rooms and the full price for your dates."},
      ...(hotelFirst?[{title:"NYC rules for short stays",url:nycShortStayGuide,note:nycStayAdvice}]:[
      {title:"Search group stays on Airbnb",url:airbnb.href,note:"Check dates, guest count, fees and house rules."},
      {title:"Search group stays on Vrbo",url:webSearchUrl("Vrbo vacation rentals "+where),note:"Compare the full price and cancellation rules."}])
    ] as Pick[] },
    { heading:"Where to eat", kind:"food" as const, items:[
      ...(packOptions ? [packPick(packOptions.dinner)] : []),
      search(vegan ? "Plant-based group dinner" : classy || moody ? "Intimate dinner for the group" : "Group-friendly dinner",vegan ? "vegan vegetarian group dinner restaurants":moody ? "candlelit intimate dinner restaurants" : classy ? "upscale intimate group dinner restaurants" : "group-friendly dinner restaurants","Ask about seating, deposits and dietary needs."),
      ...(!vegan && local ? [local.food] : []),
      ...(!vegan && palmSprings ? [{title:"Bar Cecil",url:"https://barcecil.com/",note:"Bistro and cocktails; check reservations and group size.",named:true}] : []),
      {title:"Look for a table on OpenTable",url:dinnerSearch.href,note:"Confirm the number of guests, date and time on OpenTable."},
      search("Brunch near your stay","brunch group reservations","Try a reservation or an easy walk-in backup.")
    ] as Pick[] },
    ...(!quietNight ? [{ heading:"Where to go out", kind:"nightlife" as const, items:[
      ...(packOptions ? packOptions.activities.filter(p=>p.kind==="nightlife").map(packPick) : []),
      ...(louisville ? [{title:"SEVEN Cocktails + Bourbon",url:"https://sevenlouisville.com/",note:"Steps from Mayan Café; serves nonalcoholic cocktails too.",named:true}] : []),
      ...(palmSprings ? [{title:"Bootlegger Tiki",url:"https://www.bootleggertiki.com/",note:"Small cocktail bar; verify seating for your group.",named:true}] : []),
      search(moody ? "Low-lit cocktail lounges" : "Cocktail bars for groups",moody ? "candlelit cocktail lounge speakeasy" : "cocktail bars group seating","Confirm reservations, age rules and any minimum."),
      search("Live music for the group","live music venues","Check the venue calendar for your dates.")
    ] as Pick[] }] : []),
    { heading:"What to do", kind:"activity" as const, items:[
      ...(packOptions ? packOptions.activities.filter(p=>p.kind==="activity").map(packPick) : []),
      search(activity.title,activity.q,"Check dates, capacity and refund terms before paying."),
      ...preferenceActivities(vibe,notes).filter(item=>item.title!==activity.title).slice(0,4).map(item=>search(item.title,item.q,item.title.includes("adult")?"Only if all attendees consent and meet age rules; verify venue terms and group seating.":"Compare actual operators, availability and total group cost.")),
      {title:"Hire a private chef, game host or magician",url:webSearchUrl("private party chef game host magician in "+where),note:"Optional at-home alternative. Ask for a group quote, venue rules and cancellation policy."},
      ...(local ? [local.activity] : []),
      ...(louisville && !quietNight ? [
        {title:"Old Forester distillery tour",url:"https://www.oldforester.com/book-a-tour/",note:"One distillery on Whiskey Row. Book tour spots together; check age and cancellation rules.",named:true},
        {title:"Private Bourbon Trail day with Mint Julep",url:"https://mintjuleptours.com/louisville/custom-tours",note:"A longer option with a driver. Ask for a quote for the whole group before choosing.",named:true}
      ] : []),
      search("Indoor backup","indoor group activities museums","Keep a backup for weather or a schedule change.")
    ] as Pick[] },
  ];
}
