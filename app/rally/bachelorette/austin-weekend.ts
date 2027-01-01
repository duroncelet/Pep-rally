export const austinClimateSource = "https://www.ncei.noaa.gov/access/services/data/v1?dataTypes=MLY-TMAX-NORMAL%2CMLY-TMIN-NORMAL&dataset=normals-monthly-1991-2020&format=pdf&stations=USW00013958";
export const austinMonthlyNormals = [[62.5,41.8],[66.5,45.8],[73.3,52.2],[80.3,58.9],[86.9,66.8],[93.2,72.9],[96.6,75],[97.8,75.1],[91.4,70.1],[82.5,60.8],[71.5,50.5],[63.9,43.4]];

export function isAustinTexas(city: string) {
  const [name, region, country] = city.trim().toLowerCase().split(",").map(part=>part.trim());
  return (name==="austin" || name==="austin-bergstrom international airport (aus)")
    && (!region || ["tx","texas"].includes(region)) && (!country || ["united states","us","usa"].includes(country));
}

type Pick = { phase:string; title:string; explanation:string; action:string; url:string; kind:"stay"|"food"|"activity"|"nightlife" };
const hotel:Pick = {phase:"Home base",title:"Holiday Inn Express & Suites Austin Downtown – University",explanation:"First hotel to price if you want to walk to East Sixth. Check room occupancy, parking, and the full nightly total.",action:"Check rooms on IHG",url:"https://www.ihg.com/holidayinnexpress/hotels/us/en/austin/ausns/hoteldetail",kind:"stay"};
const burger:Pick = {phase:"Dinner",title:"Casino El Camino on East Sixth",explanation:"A casual burger stop rather than a formal group dinner. Check current hours and whether your group can sit together.",action:"See the menu and contact info",url:"https://www.casinoelcamino.net/",kind:"food"};
const veggie:Pick = {phase:"Dinner",title:"Bouldin Creek Cafe",explanation:"A vegetarian and vegan South Austin option. Check group seating and holiday hours before heading over.",action:"See the menu and contact info",url:"https://bouldincreekcafe.com/",kind:"food"};
const museum:Pick = {phase:"Daytime or rain backup",title:"Blanton Museum of Art",explanation:"An indoor art outing near UT. Check date-specific hours and group tickets.",action:"Plan a museum visit",url:"https://blantonmuseum.org/visit/",kind:"activity"};
const hill:Pick = {phase:"Hill Country day trip",title:"Pedernales Falls State Park",explanation:"A Dripping Springs-area outing if you have a car. Check the park alerts and reserve a day pass, especially over the holidays.",action:"Check day-pass availability",url:"https://tpwd.texas.gov/state-parks/pedernales-falls/fees-facilities/entrance-fees",kind:"activity"};
const lights:Pick = {phase:"A holiday evening",title:"Austin Trail of Lights at Zilker Park",explanation:"The 2026 public run is Dec 10–23, not Christmas Eve or Christmas Day. Pick an operating night inside your trip and check that night’s entry and parking rules.",action:"Check the official dates and entry",url:"https://austintrailoflights.org/event-faqs/-2026-dates-time-gate-ticket-information-and-location",kind:"activity"};

const springs:Pick={phase:"Cool down early",title:"Barton Springs Pool",explanation:"A spring-fed swim in Zilker Park is a good escape from Austin summer heat. Check city pool hours, admission and closures before going; groups of six or more need the city one-day visit form.",action:"Check city pool details",url:"https://www.austintexas.gov/services/visit-barton-springs-pool",kind:"activity"};
const vintage:Pick={phase:"Vintage finds",title:"Charm School Vintage",explanation:"East 11th Street vintage shop with pieces from several eras. Good for a low-key browse; check hours and keep shopping optional.",action:"See the shop",url:"https://charmschoolvintage.com/",kind:"activity"};
const magic:Pick={phase:"An evening show",title:"Esther’s Follies",explanation:"Comedy and magic on East Sixth, without making the evening a club crawl. Check the actual show calendar and buy seats together.",action:"Check official show tickets",url:"https://www.esthersfollies.com/tickets",kind:"nightlife"};
export function austinWeekend(city:string, start:string, end:string, count:number, notes:string, vibe:string, nightly:number): {picks:Pick[];target:string;alternatives:{label:string;url:string}[]} | null {
  if(!isAustinTexas(city)) return null;
  const validDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s+"T12:00:00Z").toISOString().slice(0,10)===s;
  const dates=validDate(start)&&validDate(end)&&end>=start;
  const group=Number.isFinite(count)?Math.max(1,Math.min(100,Math.floor(count))):1;
  const airbnb=new URL("https://www.airbnb.com/s/East-Cesar-Chavez--Austin--TX/homes");
  airbnb.searchParams.set("query","East Cesar Chavez, Austin, TX");
  airbnb.searchParams.set("adults",String(group));
  if(dates&&end>start){airbnb.searchParams.set("checkin",start);airbnb.searchParams.set("checkout",end);}
  const budget=Number.isFinite(nightly)&&nightly>0?Math.round(nightly):null;
  const target=budget ? "Your target: $"+budget.toLocaleString("en-US")+" per night for the group. Compare the all-in total, not the headline rate. Prices and availability aren’t verified." : "Compare the all-in lodging total for the group. Prices and availability aren’t verified.";
  const avoidOutdoors=/\b(?:no|skip|avoid|without)\s+(?:outdoor\w*|hiking|hikes|walking|trails?)\b|\bindoors? only\b/i.test(notes);
  const noCar=/\b(?:no|without|skip)\s+(?:(?:a|the)\s+)?(?:car|driving|rental car)\b/i.test(notes);
  const dinner=/\b(?:vegan|vegetarian|plant.based|sober|dry trip|no bars|no alcohol)\b/i.test(notes) ? veggie : burger;
  const winterEvent=dates&&start<="2026-12-23"&&end>="2026-12-10"&&!avoidOutdoors;
  const quiet=/slow|cozy|goth|art|gallery|museum/i.test(notes+" "+vibe);
  const preferences=(notes+" "+vibe).replace(/\b(?:no|skip|avoid|without|not into)\s+[^,.!;]*(?=[,.!;]|$)/gi,"");
  const hot=dates && [new Date(start+"T12:00:00Z").getUTCMonth(),new Date(end+"T12:00:00Z").getUTCMonth()].some(m=>austinMonthlyNormals[m][0]>=90);
  const swimming=/\b(?:pool|swim\w*|water|springs)\b/i.test(preferences);
  const noSwim=/\b(?:no|skip|avoid|without)\s+(?:swim\w*|pool\w*|water)\b/i.test(notes);
  const wantsMagic=/\b(?:magic|magician\w*|comedy|improv)\b/i.test(preferences);
  const wantsVintage=/\b(?:vintage|thrift\w*|antique\w*|goth)\b/i.test(preferences);
  return {
    target, picks:[...(group<=8 ? [hotel] : [{phase:"Home base",title:"Entire home in East Cesar Chavez",explanation:"Compare enough real beds for the whole group. Confirm host rules and the all-in total before paying.",action:"Search rentals for your dates",url:airbnb.href,kind:"stay" as const}]),dinner,...(winterEvent?[lights]:[]),...(!avoidOutdoors&&!noSwim&&(hot||swimming)?[springs]:[]),...(wantsVintage?[vintage]:[]),...(!hot&&!noCar&&!avoidOutdoors&&!quiet?[hill]:[]),museum,...(wantsMagic?[magic]:[])],
    alternatives:[{label:"Compare East Cesar Chavez rentals on Airbnb",url:airbnb.href},{label:"Explore the neighborhoods with Visit Austin",url:"https://www.austintexas.org/places-to-stay/hotels/east/"}],
  };
}
