import { validTripDates } from "./destinations.ts";
export const derby2027 = {
  title: "Your trip overlaps Louisville’s Derby Week",
  start: "2027-04-24",
  end: "2027-05-01",
  dates: "Thurby Apr 29 · Kentucky Oaks Apr 30 · Kentucky Derby May 1",
  advice: "Check hotel minimum stays, group dinner availability, race tickets and transport before booking. If the track isn’t the point, compare other dates.",
  source: "https://www.kentuckyderby.com/tickets/2027/",
};
const palmFestivals2027 = [
  {title:"Your trip overlaps Coachella Weekend 1",start:"2027-04-09",end:"2027-04-11",dates:"April 9–11, 2027",source:"https://www.coachella.com/"},
  {title:"Your trip overlaps Coachella Weekend 2",start:"2027-04-16",end:"2027-04-18",dates:"April 16–18, 2027",source:"https://www.coachella.com/"},
  {title:"Your trip overlaps Stagecoach",start:"2027-04-23",end:"2027-04-25",dates:"April 23–25, 2027",source:"https://www.stagecoachfestival.com/buy-now/"},
].map(event=>({...event,advice:"The festival is in nearby Indio. Compare lodging totals and minimum stays, book group dining early and allow extra travel time. If you're not attending, compare dates before paying deposits."}));

const newOrleans2027 = [
  {title:"Your trip overlaps the final week of Mardi Gras",start:"2027-02-03",end:"2027-02-09",dates:"February 3–9, 2027 · Fat Tuesday February 9",source:"https://www.neworleans.com/events/holidays-seasonal/mardi-gras/the-ultimate-mardi-gras-guide/"},
  {title:"Your trip overlaps French Quarter Festival",start:"2027-04-08",end:"2027-04-11",dates:"April 8–11, 2027",source:"https://www.neworleans.com/event/french-quarter-festival/3268/"},
  {title:"Your trip overlaps Jazz Fest Weekend 1",start:"2027-04-22",end:"2027-04-25",dates:"April 22–25, 2027",source:"https://www.nojazzfest.com/faq/"},
  {title:"Your trip overlaps Jazz Fest Weekend 2",start:"2027-04-29",end:"2027-05-02",dates:"April 29–May 2, 2027",source:"https://www.nojazzfest.com/faq/"},
].map(event=>({...event,advice:"Price rooms before booking the trip. Check street closures, transport and group dining; compare earlier or later dates if you prefer a calmer weekend."}));
const scottsdale2027=[{title:"Your trip overlaps the WM Phoenix Open",start:"2027-02-08",end:"2027-02-14",dates:"February 8–14, 2027 · TPC Scottsdale",source:"https://wmphoenixopen.com/event-schedule/",advice:"Check hotel rates and minimum stays, traffic near the tournament, and restaurant availability before committing."}];

export function tripEventNotices(city:string,start:string,end:string) {
  if(!validTripDates(start,end)) return [];
  const [name,region,country,...extra]=city.toLowerCase().trim().split(",").map(x=>x.trim());
  if(extra.length || (country && country!=="united states")) return [];
  const events=name==="louisville"&&(!region||["ky","kentucky","united states"].includes(region))?[derby2027]:
    name==="palm springs"&&(!region||["ca","california","united states"].includes(region))?palmFestivals2027:
    ["new orleans","nola"].includes(name)&&(!region||["la","louisiana","united states"].includes(region))?newOrleans2027:
    name==="scottsdale"&&(!region||["az","arizona","united states"].includes(region))?scottsdale2027:[];
  return events.filter(event=>start<=event.end&&end>=event.start);
}
export function tripEventNotice(city:string,start:string,end:string) {
  return tripEventNotices(city,start,end)[0]||null;
}
