// Small, source-checked city packs. Inclusion is not evidence of availability or price.
// Review each direct link before booking; do not treat these as live inventory.
export type LocalPick = {
  phase:string; title:string; explanation:string; action:string; url:string;
  kind:"stay"|"food"|"activity"|"nightlife";
  tags?:string[]; outdoor?:boolean; seasonalMonths?:number[]; outsideCenter?:boolean;
};
type Pack = {
  city:string; state:string; region:string; country?:string; aliases:string[]; hotelFirst?:boolean; latitude:number; longitude:number;
  neighborhood:string; guide:string; stay:LocalPick; dinner:LocalPick; plantDinner:LocalPick; activities:LocalPick[]; night?:LocalPick;
};
const pick=(phase:string,title:string,explanation:string,action:string,url:string,kind:LocalPick["kind"],tags:string[]=[],extra:Partial<LocalPick>={}):LocalPick=>({phase,title,explanation,action,url,kind,tags,...extra});
export const destinationPacks:Pack[]=[
  {
    city:"New Orleans",state:"LA",region:"Louisiana",aliases:["new orleans","nola"],latitude:29.9511,longitude:-90.0715,neighborhood:"Marigny",
    guide:"https://www.neworleans.com/weddings/blog/post/the-perfect-itinerary-for-your-new-orleans-bachelorette-party/",
    stay:pick("Home base","Hotel Peter & Paul","Stay in a beautifully converted historic building in the Marigny, a short trip from the music on Frenchmen Street. See which rooms fit the group.","Check rooms directly","https://ash.world/hotels/peter-and-paul/rooms","stay"),
    dinner:pick("Celebration dinner","Jack Rose","Dress up for dinner in the Garden District. Ask about a table for the whole crew.","Check reservations","https://www.jackroserestaurant.com/reservations","food"),
    plantDinner:pick("Plant-friendly dinner","Bar Brine","Head to the Bywater for a dinner with plenty of vegan and vegetarian choices. Check the menu and book a table together.","Check menu and reservations","https://www.yousneakypickle.com/contact-us-reservations/","food"),
    activities:[
      pick("Art & culture","New Orleans Museum of Art","Spend an afternoon at the art museum in City Park. If you want some fresh air, add the sculpture garden.","Plan your visit","https://noma.org/visit/visitor-information/","activity",["art","museum","goth","cozy","classy","indoor"],{outsideCenter:true}),
      pick("Hands-on experience","The Mardi Gras School of Cooking","Make Louisiana classics together in a cooking class. Ask about a private group class and vegetarian or vegan substitutions.","Check group class options","https://www.neworleans.com/listing/the-mardi-gras-school-of-cooking/32836/","activity",["foodie","cook","craft","indoor"]),
      pick("Live jazz","Snug Harbor Jazz Bistro","Skip the clubs and catch a proper jazz show on Frenchmen Street. Book seats together.","Check the show calendar","https://snugjazz.com/","nightlife",["music","jazz","show","indoor"]),
      pick("Historic neighborhood","French Quarter architecture and history","Walk through the French Quarter’s historic streets at your own pace. Save the route and duck indoors if it rains.","Open the route guide","https://www.neworleans.com/plan/neighborhoods/self-guided-new-orleans-neighborhood-walking-tours/self-guided-french-quarter-walking-tours/","activity",["goth","history","architecture","walking"],{outdoor:true}),
    ],
  },
  {
    city:"Chicago",state:"IL",region:"Illinois",aliases:["chicago"],latitude:41.8781,longitude:-87.6298,neighborhood:"River North",
    guide:"https://www.choosechicago.com/travel-trade/chicago-group-itineraries/72-hours-in-chicago/",
    stay:pick("Home base","The Hoxton, Chicago","Stay in the West Loop, close to plenty of great restaurants. See which rooms fit your group.","Check room options","https://thehoxton.com/chicago/rooms/","stay"),
    dinner:pick("Shared plates","The Purple Pig","Share Mediterranean small plates near Michigan Avenue. Ask for a table big enough for everyone.","See menu and reserve","https://thepurplepigrestaurantgroup.com/locations/chicago/","food"),
    plantDinner:pick("Plant-based dinner","The Chicago Diner","A Chicago classic for vegetarian comfort food. Check which location works best for your group.","Check the current menu","https://veggiediner.com/menus/","food"),
    activities:[
      pick("Skyline & architecture","Chicago Architecture Center River Cruise","See the city from the river on an architecture cruise. Check if boats are running on your dates.","Check cruise dates","https://www.architecture.org/city-tours/river-cruise","activity",["architecture","outdoor","water","classy"],{outdoor:true,seasonalMonths:[4,5,6,7,8,9,10]}),
      pick("Indoor art","Art Institute of Chicago","Spend an afternoon exploring one of Chicago's great art museums.","Check museum admission","https://sales.artic.edu/Admissions","activity",["art","museum","goth","cozy","classy","indoor"]),
      pick("Creative workshop","Creative workshop at Lillstreet Art Center","Ask for a ceramics, jewelry or painting celebration workshop. The studio asks for at least three weeks of lead time and schedules private workshops no more than three months ahead; groups over twelve may be split.","Check private celebration workshops","https://lillstreet.com/private-events/celebrating","activity",["pottery","ceramic","craft","jewelry","paint","workshop","indoor"]),
      pick("Comedy show","The Second City","Get the group together for a night of comedy. Choose a show and seats.","Browse Chicago shows","https://www.secondcity.com/shows/chicago","nightlife",["comedy","show","indoor"]),
      pick("Magic show","Chicago Magic Lounge","Intimate close-up magic in Andersonville. The venue is 21+ and includes a performance bar; check showtimes and choose seats together.","Check ticketed performances","https://www.chicagomagiclounge.com/purchase-tickets","nightlife",["magic","show","indoor","bar"]),
    ],
  },
  {
    city:"Scottsdale",state:"AZ",region:"Arizona",aliases:["scottsdale"],latitude:33.4942,longitude:-111.9261,neighborhood:"Old Town Scottsdale",
    guide:"https://www.experiencescottsdale.com/itineraries/girls-getaway-itinerary/",
    stay:pick("Home base","Hotel Valley Ho","Base yourselves in Old Town with a pool to come back to. Check room costs and resort fees.","Check room options","https://hotelvalleyho.com/rooms-suites/","stay"),
    dinner:pick("Group dinner","FnB","Make dinner at FnB your big night out. Ask about seating for your group.","Check the menu and group booking","https://www.fnbrestaurant.com/","food"),
    plantDinner:pick("Plant-friendly dinner","True Food Kitchen Scottsdale Quarter","A good choice for mixed diets, with vegan and vegetarian options. It's in North Scottsdale, so plan a ride.","Check menu and reservations","https://www.truefoodkitchen.com/locations/scottsdale/","food"),
    activities:[
      pick("Pool time","OH Pool at Hotel Valley Ho","Compare cabana and daybed options; confirm pool access, shade and fees for the whole group. In hot months plan an early or late, shaded block.","Check cabanas and daybeds","https://hotelvalleyho.com/pools/cabanas/","activity",["pool","swim","wellness","outdoor"],{outdoor:true}),
      pick("Desert scenery","Desert Botanical Garden","A nearby Phoenix garden with desert plants. Book an early visit in warm weather and check admission, hours and transport.","Check garden admission","https://dbg.org/visit/","activity",["nature","garden","hike","outdoor","art"],{outdoor:true,outsideCenter:true}),
      pick("Indoor contemporary art","Scottsdale Museum of Contemporary Art","A downtown indoor art stop, useful when desert temperatures make outdoor plans uncomfortable. Check the exhibition calendar and opening dates.","Plan a museum visit","https://scottsdalearts.org/explore-scottsdale-arts/smoca/plan-your-visit-to-smoca/","activity",["art","museum","goth","cozy","classy","indoor"]),
    ],
  },
  {
    city:"Charleston",state:"SC",region:"South Carolina",aliases:["charleston"],latitude:32.7765,longitude:-79.9311,neighborhood:"Historic Downtown Charleston",
    guide:"https://www.charlestoncvb.com/",
    stay:pick("Home base","The Ryder Hotel","Stay downtown and see whether the queen rooms work for your group.","Check room options","https://www.theryderhotel.com/stay/","stay"),
    dinner:pick("Celebration dinner","The Ordinary","An Upper King Street seafood restaurant. The venue lists online reservations for up to eight; larger groups should contact it directly.","Check reservation instructions","https://eattheordinary.com/reservations/","food"),
    plantDinner:pick("Plant-forward dinner","Basic Kitchen","A relaxed downtown spot with a seasonal, vegetable-heavy menu. Check the vegan choices before booking.","Check the current menu and booking","https://www.basickitchen.com/","food"),
    activities:[
      pick("Harbor experience","Charleston Harbor Tours","A narrated harbor cruise; check weather, departure point, accessibility and the actual sailing calendar.","Check daily harbor tours","https://charlestonharbortours.com/tours-cruises/daily-harbor-tours/","activity",["outdoor","water","architecture","history"],{outdoor:true}),
      pick("Indoor art","Gibbes Museum of Art","Explore American art in the historic downtown area. Check exhibitions, admission and hours before scheduling.","Plan a museum visit","https://www.gibbesmuseum.org/visit/","activity",["art","museum","history","classy","goth","cozy","indoor"]),
    ],
  },
  {
    city:"Savannah",state:"GA",region:"Georgia",aliases:["savannah"],latitude:32.0809,longitude:-81.0912,neighborhood:"Savannah Historic District",
    guide:"https://visitsavannah.com/article/savannah-bachelorette-party-ideas",
    stay:pick("Home base","Perry Lane Hotel","Stay near Savannah's historic squares and downtown restaurants. See if the rooms work within your budget.","Check rooms directly","https://www.perrylanehotel.com/stay/","stay"),
    dinner:pick("Celebration dinner","The Grey","A converted depot dining room with a seasonal menu. Check the reservation calendar and contact the restaurant about group seating.","Check dining details","https://thegreyrestaurant.com/contact/","food"),
    plantDinner:pick("Plant-friendly dinner","Kayak Kafé","Keep dinner easy at Kayak Kafé downtown, with plenty of vegetarian and vegan choices.","Check menu and locations","https://www.eatkayak.com/","food"),
    activities:[
      pick("Art & design","Telfair Museums’ Jepson Center","Contemporary art and architecture in the historic district. Check admission and opening days.","Plan a museum visit","https://www.telfair.org/hours-admission/","activity",["art","museum","classy","cozy","indoor"]),
      pick("Historic ghost tour","Ghosts & Gravestones Savannah","An evening trolley and historic-site tour built around spooky local stories. It includes stairs and uneven terrain; check access, age guidance, seating and refund policy.","Check tour tickets","https://www.ghostsandgravestones.com/savannah/ghosts-tour-tickets","nightlife",["goth","ghost","spooky","history","show"],{outdoor:true}),
    ],
  },
  {
    city:"Miami Beach",state:"FL",region:"Florida",aliases:["miami beach","miami"],latitude:25.7907,longitude:-80.1300,neighborhood:"South Beach",
    guide:"https://www.miamiandbeaches.com/",
    stay:pick("Home base","The Goodtime Hotel","A South Beach hotel with queen-room choices. If your group plans to stay on the mainland, compare the drive across the causeway and total parking or rideshare costs.","Check rooms directly","https://www.thegoodtimehotel.com/stay/","stay"),
    dinner:pick("Celebration dinner","Byblos Miami","A South Beach Eastern Mediterranean restaurant with a sharing-oriented menu. Request group seating and confirm menu terms.","Check dinner details","https://byblosmiami.com/","food"),
    plantDinner:pick("Plant-based dinner","Love Life Cafe","A vegan restaurant in Wynwood on the mainland, with pizza, bowls and sushi. Allow transport from the beach and check seating.","Check the menu and hours","https://lovelifecafe.com/visit","food"),
    activities:[
      pick("Indoor art","Pérez Art Museum Miami","A waterfront contemporary art museum on the mainland, with indoor exhibitions. Check opening days, tickets and travel time from the beach.","Plan a museum visit","https://www.pamm.org/en/visit/","activity",["art","museum","classy","goth","cozy","indoor"],{outsideCenter:true}),
      pick("Indoor design museum","The Wolfsonian–FIU","A South Beach museum focused on design, objects and visual culture. Check its opening days, exhibitions and admission.","Plan a museum visit","https://wolfsonian.org/visit/","activity",["art","museum","design","goth","cozy","classy","indoor"]),
      pick("Art Deco neighborhood","South Beach Art Deco streets","An outdoor architecture walk around Ocean Drive and the historic district. Schedule early in hot weather and verify any guided tour details.","Explore Miami Beach’s visitor guide","https://www.miamiandbeaches.com/","activity",["architecture","history","outdoor","walking","goth"],{outdoor:true}),
    ],
  },
  {
    city:"Las Vegas",state:"NV",region:"Nevada",aliases:["las vegas","vegas"],latitude:36.1699,longitude:-115.1398,neighborhood:"Las Vegas Strip",
    guide:"https://www.visitlasvegas.com/",
    stay:pick("Home base","Park MGM","Stay on the Strip and check the total with resort fees. The headline room rate won't tell you the whole story.","Compare hotel rooms","https://parkmgm.mgmresorts.com/en/hotel.html","stay"),
    dinner:pick("Group dinner","Best Friend at Park MGM","A Korean-LA-inspired restaurant. Check the booking calendar and group dining terms.","See menu and reservations","https://parkmgm.mgmresorts.com/en/restaurants/best-friend.html","food"),
    plantDinner:pick("Plant-based dinner","Crossroads Kitchen Las Vegas","Dress up for a fully plant-based dinner at Resorts World.","Check reservations","https://www.crossroadslasvegas.com/","food"),
    activities:[
      pick("Immersive indoor art","Meow Wolf Omega Mart","Spend a few hours getting lost in Meow Wolf's surreal indoor art world. Check the sensory and accessibility details before booking.","Check ticket options","https://meowwolf.com/visit/las-vegas/tickets","activity",["art","goth","cozy","indoor","creative"]),
      pick("Evening magic show","Penn & Teller at Rio","Catch Penn & Teller's magic and comedy at the Rio. Plan a ride there from the Strip.","Check show tickets","https://www.riolasvegas.com/shows/penn-teller","nightlife",["magic","show","comedy","indoor"]),
      pick("Vintage neon","The Neon Museum","An outdoor collection of historic signs. Visit during a cooler block in summer, and check the actual ticket calendar and cancellation terms.","Check visit and ticket information","https://neonmuseum.org/your-visit/","activity",["history","vintage","art","goth","outdoor"],{outdoor:true}),
    ],
  },
  {
    city:"San Diego",state:"CA",region:"California",aliases:["san diego"],latitude:32.7157,longitude:-117.1611,neighborhood:"Little Italy",
    guide:"https://www.sandiego.org/",
    stay:pick("Home base","The Lafayette Hotel","Stay at the historic Lafayette in North Park, and plan rides to Little Italy or Balboa Park.","Check room options","https://lafayettehotelsd.com/rooms/","stay"),
    dinner:pick("Celebration dinner","Juniper & Ivy","A restaurant in Little Italy with private-dining inquiries. Check menu, table availability and the group total.","Check restaurant contact and reservations","https://www.juniperandivy.com/contact/","food"),
    plantDinner:pick("Plant-based dinner","Donna Jean","Gather at Donna Jean for plant-based comfort food. Ask if they can seat everyone together.","Check dinner menu","https://donnajeanrestaurant.com/sd-dinner-menu","food"),
    activities:[
      pick("Indoor art","San Diego Museum of Art","An art museum in Balboa Park. Check opening days, ticketing and exhibitions; the outdoor park can be optional.","Plan a museum visit","https://www.sdmart.org/visit-sdma/","activity",["art","museum","classy","cozy","goth","indoor"]),
      pick("Hotel pool or games","The Lafayette Hotel pool and games","Spend a lazy afternoon by the retro pool or go bowling. If you're staying elsewhere, check whether you can get a pool pass.","Check amenities and pool access","https://lafayettehotelsd.com/amenities","activity",["pool","swim","vintage","cozy","outdoor"],{outdoor:true}),
      pick("On the water","Flagship San Diego Harbor Tour","A narrated harbor cruise. Check weather, departing times, accessible seating and actual tickets.","Check harbor tour options","https://www.flagshipsd.com/cruises/san-diego-harbor-tour","activity",["water","outdoor","boat","history"],{outdoor:true}),
    ],
  },
  {
    city:"New York City",state:"NY",region:"New York",aliases:["new york city","new york","nyc"],latitude:40.7128,longitude:-74.006,neighborhood:"Lower East Side",hotelFirst:true,
    guide:"https://www.nyctourism.com/",
    stay:pick("Where to stay","The Ludlow Hotel","Stay downtown on the Lower East Side, close to restaurants and late-night spots. The rooms vary in size, so check how many you need.","Compare rooms","https://www.designhotels.com/hotels/usa/new-york/new-york-city/the-ludlow-hotel/rooms-rates/","stay"),
    dinner:pick("Dress-up dinner","L’Artusi","Order pasta to share in the West Village. For six to eight guests, call about a table; bigger groups can ask about private dining.","Check reservations","https://resy.com/cities/new-york-ny/venues/lartusi-ny","food"),
    plantDinner:pick("Plant-based dinner","Avant Garden","An intimate vegan dinner in the East Village. Ask about a table for everyone and check the allergy information on the menu.","See menu and book","https://www.avantgardennyc.com/","food"),
    activities:[
      pick("Art and an afternoon out","Whitney Museum of American Art","Spend an afternoon with American art, then take a walk along the High Line if the weather is good.","Plan your visit","https://whitney.org/visit/","activity",["art","museum","classy","goth","cozy","indoor"]),
      pick("Make something together","Private pottery at Choplet","Take a wheel-throwing or handbuilding class in Williamsburg. Pieces need time to be fired, so ask about pickup or shipping if you're traveling.","Check private classes","https://choplet.com/custom_classes/private-class-party/","activity",["pottery","ceramic","craft","creative","workshop","indoor"],{outsideCenter:true}),
      pick("Comedy night","Comedy Cellar","Skip the club crawl and catch stand-up in the Village. Check the show calendar, ticket terms, party limit and seating before booking.","See show dates","https://www.comedycellar.com/reservations-newyork/","nightlife",["comedy","show","indoor"]),
    ],
  },
  {
    city:"Mexico City",state:"CDMX",region:"Mexico City",country:"Mexico",aliases:["mexico city","ciudad de méxico","ciudad de mexico","cdmx"],latitude:19.4326,longitude:-99.1332,neighborhood:"La Condesa",
    guide:"https://mexicocity.cdmx.gob.mx/?lang=en",
    stay:pick("Where to stay","Casa Decu","A small Art Deco hotel in La Condesa, a neighborhood full of cafés and restaurants. Rooms are up stairs; there's no elevator.","Compare rooms","https://decuhotels.com/casa-decu","stay"),
    dinner:pick("Celebration dinner","Rosetta","Dress up for dinner in Roma Norte. The restaurant has special reservation and deposit rules for groups of five or more.","Check reservations","https://rosetta.com.mx/en/rsvp","food"),
    plantDinner:pick("Plant-based dinner","La Pitahaya Vegana","Get colorful vegan tacos in Roma Norte. Check the hours and whether the whole group can sit together.","See menu","https://lapitahayavegana.mx/en/","food"),
    activities:[
      pick("Art in Coyoacán","Frida Kahlo Museum","Visit the Casa Azul where Frida lived and worked. Book timed tickets early, and leave enough time to get to Coyoacán.","Plan your visit","https://www.museofridakahlo.org.mx/visit/?lang=en","activity",["art","museum","history","goth","classy","cozy","indoor"],{outsideCenter:true}),
      pick("Cook together","Casa Jacaranda cooking class","Make a Mexican meal together in the Juárez neighborhood. Ask about a private class and plant-based options.","Explore cooking classes","https://www.casajacaranda.mx/home","activity",["foodie","cook","craft","creative","workshop","indoor"]),
      pick("Roam the neighborhood","Roma and Condesa architecture","Take it easy with cafés, design shops and Art Deco streets. The city's visitor guide has routes for both neighborhoods.","See walking routes","https://mexicocity.cdmx.gob.mx/e/guias-completas-de-rutas-de-la-ciudad-de-mexico/?lang=en","activity",["architecture","vintage","cozy","history","outdoor","walking"],{outdoor:true}),
    ],
  },
  {
    city:"London",state:"ENG",region:"England",country:"United Kingdom",aliases:["london"],latitude:51.5072,longitude:-0.1276,neighborhood:"Southwark",
    guide:"https://www.visitlondon.com/things-to-do/london-areas/south-bank",
    stay:pick("Where to stay","The Hoxton, Southwark","Stay near the Thames and Borough Market, with galleries and the South Bank within reach. Compare room sizes and the full cost.","Compare rooms","https://thehoxton.com/london/southwark/","stay"),
    dinner:pick("Dinner together","Dishoom Shoreditch","Share Bombay-inspired dishes in Shoreditch. Dinner booking rules vary by group size and time, so choose a reservation that works for everyone.","Check tables","https://www.dishoom.com/shoreditch/","food"),
    plantDinner:pick("Plant-friendly dinner","Dishoom Shoreditch","Dishoom has a separate vegan menu, so mixed diets can eat together. Check evening booking rules for your party size.","See vegan menu and tables","https://www.dishoom.com/shoreditch/","food"),
    activities:[
      pick("Art without the splurge","National Gallery","See the paintings at Trafalgar Square. General admission is free; groups of more than seven should book their visit.","Plan your visit","https://www.nationalgallery.org.uk/visiting/plan-your-visit/","activity",["art","museum","classy","goth","cozy","indoor"]),
      pick("Market lunch","Borough Market","Pick up lunch from the food stalls, then see where the day takes you. Go earlier or split into smaller groups if it's busy.","Check market hours","https://boroughmarket.org.uk/visit-us/","activity",["foodie","market","walking"],{outdoor:true}),
      pick("West End night","West End theatre","Get dressed up for a musical or a play. Use the official theatre listing to choose a show, date and seats together.","Browse shows","https://officiallondontheatre.com/theatre-tickets/","nightlife",["show","music","theatre","classy","indoor"]),
    ],
  },
];
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
export function packCountry(pack:Pack) { return pack.country||"United States"; }
export const nycShortStayGuide="https://www.nyc.gov/site/specialenforcement/hosting-STRs/what-is-local-law-18.page";
export const nycStayAdvice="For visits under 30 days, NYC generally doesn't allow whole-home rentals in residential buildings. Plan on hotel rooms for your group.";
export function matchDestinationPack(city:string):Pack|null {
  const [name,region,country,...rest]=city.split(",").map(norm);
  if(!name||rest.length)return null;
  return destinationPacks.find(p=>{
    if(!p.aliases.some(a=>norm(a)===name))return false;
    const foreign=Boolean(p.country);
    const nations=p.country==="United Kingdom"?["united kingdom","uk","great britain"]:p.country?[norm(p.country)]:["united states","us","usa"];
    const states=[norm(p.state),norm(p.region),...nations];
    // International same-name places must have an explicit matching region or country.
    return (!foreign||Boolean(region||country))&&(!region||states.includes(region))&&(!country||nations.includes(country));
  })??null;
}
export function hotelFirstDestination(city:string){
  if(matchDestinationPack(city)?.hotelFirst)return true;
  const [name,region,country]=city.split(",").map(norm);
  return ["manhattan","brooklyn","queens","bronx","the bronx","staten island"].includes(name)
    &&["ny","new york","new york city"].includes(region)&&(!country||["united states","us","usa"].includes(country));
}

const cleanPositive=(s:string)=>s.replace(/\b(?:no|skip|avoid|without|not into)\s+[^,.!;]*(?=[,.!;]|$)/gi,"").toLowerCase();
export function packPicks(pack:Pack,start:string,end:string,notes:string,vibe:string) {
  const positive=cleanPositive(notes+" "+vibe);
  const plant=/\b(?:vegan|vegetarian|plant.based)\b/i.test(positive);
  const noOut=/\b(?:no|skip|avoid|without)\s+(?:outdoor\w*|hiking|hikes|walking|trails?)\b|\bindoors? only\b/i.test(notes);
  const noWater=/\b(?:no|skip|avoid|without)\s+(?:swim\w*|pool\w*|water|boats?|cruises?)\b/i.test(notes);
  const noBars=/\b(?:no|skip|avoid|without)\s+(?:alcohol|bars|drinking|nightlife)\b|\b(?:sober|alcohol.free)\b/i.test(notes);
  const noCar=/\b(?:no|without|skip)\s+(?:(?:a|the)\s+)?(?:car|driving|rental car)\b/i.test(notes);
  const months=[start,end].map(v=>/^\d{4}-\d{2}-\d{2}$/.test(v)?Number(v.slice(5,7)):0);
  const hot=months.some(m=>m>=6&&m<=9)&&["Scottsdale","New Orleans","Charleston","Savannah","Miami Beach","Las Vegas"].includes(pack.city);
  const wantsWater=/pool|swim|water|boat|cruise/.test(positive);
  const activity=pack.activities.filter(p=>(!noOut||!p.outdoor)&&(!noBars||!p.tags?.includes("bar"))&&(!noWater||!p.tags?.some(t=>["water","pool","swim"].includes(t)))&&(!noCar||!p.outsideCenter)&&(!p.seasonalMonths||months.every(m=>p.seasonalMonths!.includes(m))));
  // Explicit preferences beat general seasonal weighting, but extreme heat never makes
  // an exposed outdoor stop the default unless the group explicitly requests pool time.
  const score=(p:LocalPick)=>((p.tags??[]).filter(tag=>positive.includes(tag)).length*3)
    +(hot&&p.outdoor? -8:0)+(wantsWater&&p.tags?.includes("pool")?9:0);
  return {dinner:plant?pack.plantDinner:pack.dinner, activities:activity.sort((a,b)=>score(b)-score(a))};
}
