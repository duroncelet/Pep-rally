export const derby2027 = {
  title: "Your trip overlaps Louisville’s Derby Week",
  start: "2027-04-24",
  end: "2027-05-01",
  dates: "Thurby Apr 29 · Kentucky Oaks Apr 30 · Kentucky Derby May 1",
  advice: "Check hotel minimum stays, group dinner availability, race tickets and transport before booking. If the track isn’t the point, compare other dates.",
  source: "https://www.kentuckyderby.com/tickets/2027/",
};
export function tripEventNotice(city:string, start:string, end:string) {
  const [name,region,country]=city.toLowerCase().trim().split(",").map(x=>x.trim());
  if(name!=="louisville" || (region && !["ky","kentucky","united states"].includes(region)) || (country && country!=="united states"))return null;
  if (![start,end].every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d))||start>end)return null;
  return start<=derby2027.end && end>=derby2027.start ? derby2027:null;
}
