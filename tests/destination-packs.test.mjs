import test from "node:test";
import assert from "node:assert/strict";
import {destinationPacks,matchDestinationPack,packPicks,hotelFirstDestination} from "../app/rally/bachelorette/destination-packs.ts";
import {featuredWeekend} from "../app/rally/bachelorette/featured-weekend.ts";
import {destinationMatches,shortlistIdeas} from "../app/rally/bachelorette/recommendations.ts";
import {tripEventNotices} from "../app/rally/bachelorette/trip-events.ts";

test("researched destinations produce real named venue ideas and prefilled rental alternatives",()=>{
 for(const pack of destinationPacks){
   const label=pack.city+", "+pack.region+", "+(pack.country||"United States");
   const suggestion=destinationMatches(pack.city.slice(0,4)).find(p=>p.label===label);
   assert.ok(suggestion,label);
   const plan=featuredWeekend(label,"2027-05-07","2027-05-09",5,"classy chic","Other",280);
   assert.ok(plan.picks.some(p=>p.title===pack.stay.title));
   assert.ok(plan.picks.some(p=>p.title===pack.dinner.title));
   assert.ok(plan.picks.some(p=>p.kind==="activity"));
   assert.match(plan.target,/\$280 (?:a|per) night/);
   assert.match(plan.target,/current prices and availability before booking/i);
   const rental=new URL(plan.alternatives[0].url);
   assert.equal(rental.hostname,pack.hotelFirst?"www.expedia.com":"www.airbnb.com");
   assert.equal(rental.searchParams.get("adults"),"5");
   assert.equal(rental.searchParams.get(pack.hotelFirst?"startDate":"checkin"),"2027-05-07");
   assert.equal(rental.searchParams.get(pack.hotelFirst?"endDate":"checkout"),"2027-05-09");
   assert.ok(shortlistIdeas(label,"Other","classy chic",5,"2027-05-07","2027-05-09").some(g=>g.items.some(p=>p.named&&p.title===pack.stay.title)));
 }
 assert.equal(matchDestinationPack("Charleston, West Virginia, United States"),null);
 assert.equal(matchDestinationPack("New Orleans, Louisiana, France"),null);
 assert.equal(matchDestinationPack("Scottsdale, Australia"),null);
});

test("constraints, dietary preferences, seasons and group size change the consumer recommendations",()=>{
 const pack=matchDestinationPack("Chicago, Illinois, United States");
 const winter=featuredWeekend("Chicago, Illinois, United States","2027-01-20","2027-01-22",5,"vegan, magic show, no clubs","Other",150);
 assert.ok(winter.picks.some(p=>p.title==="The Chicago Diner"));
 assert.ok(winter.picks.some(p=>p.title==="Chicago Magic Lounge"));
 assert.ok(winter.picks.every(p=>!p.title.includes("River Cruise")));
 assert.ok(packPicks(pack,"2027-06-01","2027-06-03","vegan, no bars, no boats","Other").activities.every(p=>!p.title.includes("Magic Lounge")&&!p.title.includes("River Cruise")));
 const hot=featuredWeekend("Scottsdale, AZ, United States","2027-07-09","2027-07-11",10,"no outdoor activities, vegan","Other",250);
 assert.match(hot.picks[0].title,/Whole-group rental/);
 assert.ok(hot.picks.some(p=>p.title.includes("True Food Kitchen")));
 assert.ok(hot.picks.some(p=>p.title.includes("Museum")));
 assert.ok(hot.picks.every(p=>!p.title.includes("OH Pool")&&!p.title.includes("Botanical Garden")));
});
test("2027 event warnings are date-specific and never reused in other years or same-name locations",()=>{
 assert.equal(tripEventNotices("New Orleans, Louisiana","2027-04-08","2027-04-10").length,1);
 assert.match(tripEventNotices("New Orleans, Louisiana","2027-04-29","2027-05-02")[0].title,/Jazz Fest/);
 assert.match(tripEventNotices("New Orleans, Louisiana","2027-02-06","2027-02-09")[0].title,/Mardi Gras/);
 assert.equal(tripEventNotices("New Orleans, Louisiana","2027-04-12","2027-04-14").length,0);
 assert.equal(tripEventNotices("New Orleans, Louisiana","2028-04-08","2028-04-10").length,0);
 assert.equal(tripEventNotices("New Orleans, France","2027-04-08","2027-04-10").length,0);
 assert.match(tripEventNotices("Scottsdale, Arizona","2027-02-08","2027-02-11")[0].title,/WM Phoenix Open/);
 assert.match(tripEventNotices("Las Vegas, NV","2027-01-06","2027-01-09")[0].title,/CES/);
 assert.match(tripEventNotices("Savannah, Georgia","2027-03-17","2027-03-19")[0].title,/St. Patrick/);
 assert.match(tripEventNotices("San Diego, CA","2027-07-21","2027-07-24")[0].title,/Comic-Con/);
 assert.match(tripEventNotices("Miami Beach, FL","2027-12-03","2027-12-05")[0].title,/Art Basel/);
});

test("international suggestions never borrow a different country's city, and NYC avoids whole-home short stays",()=>{
 const mexico=featuredWeekend("Mexico City, Mexico City, Mexico","2027-05-07","2027-05-09",5,"vegan and cooking","Other",250);
 assert.ok(mexico.picks.some(p=>p.title==="Casa Decu"));
 assert.ok(mexico.picks.some(p=>p.title==="La Pitahaya Vegana"));
 assert.ok(mexico.picks.some(p=>p.title.includes("Casa Jacaranda")));
 assert.match(new URL(mexico.alternatives[0].url).searchParams.get("query"),/Mexico City, Mexico/);
 assert.equal(matchDestinationPack("London, Ontario, Canada"),null);
 assert.equal(matchDestinationPack("London, England, United Kingdom").city,"London");
 assert.equal(matchDestinationPack("London"),null);
 assert.equal(matchDestinationPack("Mexico City, New York, United States"),null);
 assert.equal(hotelFirstDestination("Brooklyn, New York, United States"),true);
 assert.equal(hotelFirstDestination("Brooklyn, Iowa, United States"),false);
 const nyc=featuredWeekend("New York City, New York, United States","2027-11-06","2027-11-08",12,"vegan, pottery","Other",400);
 assert.match(nyc.picks[0].title,/Hotel rooms/);
 assert.match(nyc.target,/whole-home rentals/);
 assert.ok(nyc.picks.every(p=>!p.url.includes("airbnb.com")));
 assert.ok(nyc.alternatives.every(p=>!p.url.includes("airbnb.com")));
 assert.ok(shortlistIdeas("New York City, New York, United States","Other","vegan",12,"2027-11-06","2027-11-08")[0].items.every(p=>!p.url.includes("airbnb.com")&&!p.url.includes("Vrbo")));
 assert.match(tripEventNotices("New York City, New York, United States","2027-11-06","2027-11-08")[0].title,/Marathon/);
});
