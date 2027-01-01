// Small, source-checked city packs. Inclusion is not evidence of availability or price.
// Review each direct link before booking; do not treat these as live inventory.
export type LocalPick = {
  phase:string; title:string; explanation:string; action:string; url:string;
  kind:"stay"|"food"|"activity"|"nightlife";
  tags?:string[]; outdoor?:boolean; seasonalMonths?:number[]; outsideCenter?:boolean;
};
type Pack = {
  city:string; state:string; region:string; aliases:string[]; latitude:number; longitude:number;
  neighborhood:string; guide:string; stay:LocalPick; dinner:LocalPick; plantDinner:LocalPick; activities:LocalPick[]; night?:LocalPick;
};
const pick=(phase:string,title:string,explanation:string,action:string,url:string,kind:LocalPick["kind"],tags:string[]=[],extra:Partial<LocalPick>={}):LocalPick=>({phase,title,explanation,action,url,kind,tags,...extra});
export const destinationPacks:Pack[]=[
  {
    city:"New Orleans",state:"LA",region:"Louisiana",aliases:["new orleans","nola"],latitude:29.9511,longitude:-90.0715,neighborhood:"Marigny",
    guide:"https://www.neworleans.com/weddings/blog/post/the-perfect-itinerary-for-your-new-orleans-bachelorette-party/",
    stay:pick("Home base","Hotel Peter & Paul","A converted historic Marigny property near Frenchmen Street. Compare room configurations and the final total.","Check rooms directly","https://ash.world/hotels/peter-and-paul/rooms","stay"),
    dinner:pick("Celebration dinner","Jack Rose","A dressed-up dining option in the Garden District. Request a group reservation and confirm the menu and final price.","Check reservations","https://www.jackroserestaurant.com/reservations","food"),
    plantDinner:pick("Plant-friendly dinner","Bar Brine","A vegetable-forward Bywater dinner choice with vegan and vegetarian options. Review the current menu and ask about group seating before committing.","Check menu and reservations","https://www.yousneakypickle.com/contact-us-reservations/","food"),
    activities:[
      pick("Art & culture","New Orleans Museum of Art","Explore art indoors in City Park; check museum opening days, admission and any special exhibitions. The sculpture garden is an optional outdoor add-on.","Plan your visit","https://noma.org/visit/visitor-information/","activity",["art","museum","goth","cozy","classy","indoor"],{outsideCenter:true}),
      pick("Hands-on experience","The Mardi Gras School of Cooking","Cook Louisiana dishes together in a hands-on class. Ask about private group sessions, dietary substitutions and deposits.","Check group class options","https://www.neworleans.com/listing/the-mardi-gras-school-of-cooking/32836/","activity",["foodie","cook","craft","indoor"]),
      pick("Live jazz","Snug Harbor Jazz Bistro","A seated Frenchmen Street jazz show rather than a club crawl. Confirm showtime, age requirements and seats together.","Check the show calendar","https://snugjazz.com/","nightlife",["music","jazz","show","indoor"]),
      pick("Historic neighborhood","French Quarter architecture and history","Explore the historic streets on a self-guided walking tour, with indoor breaks in hot or rainy weather. Use the official route guide to plan stops.","Open the route guide","https://www.neworleans.com/plan/neighborhoods/self-guided-new-orleans-neighborhood-walking-tours/self-guided-french-quarter-walking-tours/","activity",["goth","history","architecture","walking"],{outdoor:true}),
    ],
  },
  {
    city:"Chicago",state:"IL",region:"Illinois",aliases:["chicago"],latitude:41.8781,longitude:-87.6298,neighborhood:"River North",
    guide:"https://www.choosechicago.com/travel-trade/chicago-group-itineraries/72-hours-in-chicago/",
    stay:pick("Home base","The Hoxton, Chicago","A West Loop base near restaurants; compare room layouts and transport to planned activities.","Check room options","https://thehoxton.com/chicago/rooms/","stay"),
    dinner:pick("Shared plates","The Purple Pig","Mediterranean small plates near Michigan Avenue. Confirm a table for the full group and dietary substitutions.","See menu and reserve","https://thepurplepigrestaurantgroup.com/locations/chicago/","food"),
    plantDinner:pick("Plant-based dinner","The Chicago Diner","A casual Chicago vegetarian institution with vegan options. Check locations, waitlist and seating before heading out.","Check the current menu","https://veggiediner.com/menus/","food"),
    activities:[
      pick("Skyline & architecture","Chicago Architecture Center River Cruise","A narrated architecture cruise when the seasonal sailing calendar permits. Check actual sailing times, weather and group tickets.","Check cruise dates","https://www.architecture.org/city-tours/river-cruise","activity",["architecture","outdoor","water","classy"],{outdoor:true,seasonalMonths:[4,5,6,7,8,9,10]}),
      pick("Indoor art","Art Institute of Chicago","An indoor art stop with a collection spanning many styles. Check admission, opening days and group rules.","Check museum admission","https://sales.artic.edu/Admissions","activity",["art","museum","goth","cozy","classy","indoor"]),
      pick("Creative workshop","Creative workshop at Lillstreet Art Center","Ask for a ceramics, jewelry or painting celebration workshop. The studio asks for at least three weeks of lead time and schedules private workshops no more than three months ahead; groups over twelve may be split.","Check private celebration workshops","https://lillstreet.com/private-events/celebrating","activity",["pottery","ceramic","craft","jewelry","paint","workshop","indoor"]),
      pick("Comedy show","The Second City","A theater-based comedy evening for the group. Check the show description, age guidance and seat availability.","Browse Chicago shows","https://www.secondcity.com/shows/chicago","nightlife",["comedy","show","indoor"]),
      pick("Magic show","Chicago Magic Lounge","Intimate close-up magic in Andersonville. The venue is 21+ and includes a performance bar; check showtimes and choose seats together.","Check ticketed performances","https://www.chicagomagiclounge.com/purchase-tickets","nightlife",["magic","show","indoor","bar"]),
    ],
  },
  {
    city:"Scottsdale",state:"AZ",region:"Arizona",aliases:["scottsdale"],latitude:33.4942,longitude:-111.9261,neighborhood:"Old Town Scottsdale",
    guide:"https://www.experiencescottsdale.com/itineraries/girls-getaway-itinerary/",
    stay:pick("Home base","Hotel Valley Ho","A hotel in Old Town with a pool. Compare room configurations, resort fees and hotel guest pool policies.","Check room options","https://hotelvalleyho.com/rooms-suites/","stay"),
    dinner:pick("Group dinner","FnB","A Scottsdale restaurant with a seasonal menu. Check the site’s reservation and large-party inquiry options.","Check the menu and group booking","https://www.fnbrestaurant.com/","food"),
    plantDinner:pick("Plant-friendly dinner","True Food Kitchen Scottsdale Quarter","A menu with vegan and vegetarian labels and group dining options. Allow transport to North Scottsdale and confirm availability.","Check menu and reservations","https://www.truefoodkitchen.com/locations/scottsdale/","food"),
    activities:[
      pick("Pool time","OH Pool at Hotel Valley Ho","Compare cabana and daybed options; confirm pool access, shade and fees for the whole group. In hot months plan an early or late, shaded block.","Check cabanas and daybeds","https://hotelvalleyho.com/pools/cabanas/","activity",["pool","swim","wellness","outdoor"],{outdoor:true}),
      pick("Desert scenery","Desert Botanical Garden","A nearby Phoenix garden with desert plants. Book an early visit in warm weather and check admission, hours and transport.","Check garden admission","https://dbg.org/visit/","activity",["nature","garden","hike","outdoor","art"],{outdoor:true,outsideCenter:true}),
      pick("Indoor contemporary art","Scottsdale Museum of Contemporary Art","A downtown indoor art stop, useful when desert temperatures make outdoor plans uncomfortable. Check the exhibition calendar and opening dates.","Plan a museum visit","https://scottsdalearts.org/explore-scottsdale-arts/smoca/plan-your-visit-to-smoca/","activity",["art","museum","goth","cozy","classy","indoor"]),
    ],
  },
  {
    city:"Charleston",state:"SC",region:"South Carolina",aliases:["charleston"],latitude:32.7765,longitude:-79.9311,neighborhood:"Historic Downtown Charleston",
    guide:"https://www.charlestoncvb.com/",
    stay:pick("Home base","The Ryder Hotel","A downtown hotel with queen-room options. Check how many rooms are needed and the full total before booking.","Check room options","https://www.theryderhotel.com/stay/","stay"),
    dinner:pick("Celebration dinner","The Ordinary","An Upper King Street seafood restaurant. The venue lists online reservations for up to eight; larger groups should contact it directly.","Check reservation instructions","https://eattheordinary.com/reservations/","food"),
    plantDinner:pick("Plant-forward dinner","Basic Kitchen","A relaxed downtown restaurant with a seasonal produce-forward menu. Confirm specific vegan options and group seating before booking.","Check the current menu and booking","https://www.basickitchen.com/","food"),
    activities:[
      pick("Harbor experience","Charleston Harbor Tours","A narrated harbor cruise; check weather, departure point, accessibility and the actual sailing calendar.","Check daily harbor tours","https://charlestonharbortours.com/tours-cruises/daily-harbor-tours/","activity",["outdoor","water","architecture","history"],{outdoor:true}),
      pick("Indoor art","Gibbes Museum of Art","Explore American art in the historic downtown area. Check exhibitions, admission and hours before scheduling.","Plan a museum visit","https://www.gibbesmuseum.org/visit/","activity",["art","museum","history","classy","goth","cozy","indoor"]),
    ],
  },
  {
    city:"Savannah",state:"GA",region:"Georgia",aliases:["savannah"],latitude:32.0809,longitude:-81.0912,neighborhood:"Savannah Historic District",
    guide:"https://visitsavannah.com/article/savannah-bachelorette-party-ideas",
    stay:pick("Home base","Perry Lane Hotel","A historic-district hotel near squares and downtown restaurants. Price rooms against your actual group lodging ceiling.","Check rooms directly","https://www.perrylanehotel.com/stay/","stay"),
    dinner:pick("Celebration dinner","The Grey","A converted depot dining room with a seasonal menu. Check the reservation calendar and contact the restaurant about group seating.","Check dining details","https://thegreyrestaurant.com/contact/","food"),
    plantDinner:pick("Plant-friendly dinner","Kayak Kafé","A casual Savannah restaurant with vegetarian and vegan choices. Check the downtown location’s current hours, group seating and menu.","Check menu and locations","https://www.eatkayak.com/","food"),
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
    stay:pick("Home base","Park MGM","A Strip hotel with multiple room types. Price rooms and resort fees together, not just the advertised nightly rate.","Compare hotel rooms","https://parkmgm.mgmresorts.com/en/hotel.html","stay"),
    dinner:pick("Group dinner","Best Friend at Park MGM","A Korean-LA-inspired restaurant. Check the booking calendar and group dining terms.","See menu and reservations","https://parkmgm.mgmresorts.com/en/restaurants/best-friend.html","food"),
    plantDinner:pick("Plant-based dinner","Crossroads Kitchen Las Vegas","A plant-based restaurant at Resorts World. Check menu, seating and current reservations.","Check reservations","https://www.crossroadslasvegas.com/","food"),
    activities:[
      pick("Immersive indoor art","Meow Wolf Omega Mart","An unusual indoor, immersive art attraction at AREA15. Review admission, group ticket rules, sensory/accessibility information and time needed.","Check ticket options","https://meowwolf.com/visit/las-vegas/tickets","activity",["art","goth","cozy","indoor","creative"]),
      pick("Evening magic show","Penn & Teller at Rio","A theater-based magic and comedy show away from the Strip. Check exact show dates and group seats; the venue is at Rio rather than Park MGM.","Check show tickets","https://www.riolasvegas.com/shows/penn-teller","nightlife",["magic","show","comedy","indoor"]),
      pick("Vintage neon","The Neon Museum","An outdoor collection of historic signs. Visit during a cooler block in summer, and check the actual ticket calendar and cancellation terms.","Check visit and ticket information","https://neonmuseum.org/your-visit/","activity",["history","vintage","art","goth","outdoor"],{outdoor:true}),
    ],
  },
  {
    city:"San Diego",state:"CA",region:"California",aliases:["san diego"],latitude:32.7157,longitude:-117.1611,neighborhood:"Little Italy",
    guide:"https://www.sandiego.org/",
    stay:pick("Home base","The Lafayette Hotel","A historic hotel in North Park. Price its room types and compare rides to Little Italy or Balboa Park.","Check room options","https://lafayettehotelsd.com/rooms/","stay"),
    dinner:pick("Celebration dinner","Juniper & Ivy","A restaurant in Little Italy with private-dining inquiries. Check menu, table availability and the group total.","Check restaurant contact and reservations","https://www.juniperandivy.com/contact/","food"),
    plantDinner:pick("Plant-based dinner","Donna Jean","Plant-based comfort food in San Diego. Review the current dinner menu and confirm group seating.","Check dinner menu","https://donnajeanrestaurant.com/sd-dinner-menu","food"),
    activities:[
      pick("Indoor art","San Diego Museum of Art","An art museum in Balboa Park. Check opening days, ticketing and exhibitions; the outdoor park can be optional.","Plan a museum visit","https://www.sdmart.org/visit-sdma/","activity",["art","museum","classy","cozy","goth","indoor"]),
      pick("Hotel pool or games","The Lafayette Hotel pool and games","A retro hotel pool or bowling plan. Hotel lounge chairs are for guests; check pool pass and game availability if staying elsewhere.","Check amenities and pool access","https://lafayettehotelsd.com/amenities","activity",["pool","swim","vintage","cozy","outdoor"],{outdoor:true}),
      pick("On the water","Flagship San Diego Harbor Tour","A narrated harbor cruise. Check weather, departing times, accessible seating and actual tickets.","Check harbor tour options","https://www.flagshipsd.com/cruises/san-diego-harbor-tour","activity",["water","outdoor","boat","history"],{outdoor:true}),
    ],
  },
];
export function matchDestinationPack(city:string):Pack|null {
  const [name,region,country,...rest]=city.trim().toLowerCase().split(",").map(s=>s.trim());
  if(rest.length || (country&&!["united states","us","usa"].includes(country)))return null;
  return destinationPacks.find(p=>p.aliases.includes(name)&&(!region||[p.state.toLowerCase(),p.region.toLowerCase(),"united states"].includes(region)))??null;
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
