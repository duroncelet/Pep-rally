export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const city = params.get("city")?.trim() || "";
  if (city.length < 2 || city.length > 100) return Response.json({ error: "Enter a city and state or country." }, { status: 400 });
  const headers = { "User-Agent": "PepRally (https://peprally.fun)", Accept: "application/geo+json" };
  try {
    const lat = params.get("lat"), lon = params.get("lon");
    if ((lat !== null || lon !== null) && (!lat?.trim() || !lon?.trim() || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon)) || Math.abs(Number(lat)) > 90 || Math.abs(Number(lon)) > 180)) return Response.json({error:"Choose a valid destination."},{status:400});
    const [name,region,country] = city.split(",").map(x=>x.trim());
    const normalizeRegion=(s:string)=>s.trim().toLowerCase();
    const regionNames: Record<string,string> = {ca:"california",tn:"tennessee",ky:"kentucky",la:"louisiana",ny:"new york",tx:"texas",il:"illinois",nv:"nevada",fl:"florida",az:"arizona",co:"colorado",or:"oregon",wa:"washington",nc:"north carolina",ga:"georgia",mn:"minnesota",in:"indiana",oh:"ohio",sc:"south carolina",ma:"massachusetts",nj:"new jersey",ut:"utah",pa:"pennsylvania",mi:"michigan",wi:"wisconsin",va:"virginia",md:"maryland",mo:"missouri",nm:"new mexico"};
    type Place = {latitude:number;longitude:number;name:string;admin1?:string;country?:string};
    let place: Place | undefined;
    if (lat !== null && lon !== null) place={latitude:Number(lat),longitude:Number(lon),name,admin1:region,country};
    else {
      const geo=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=8&language=en&format=json`,{signal:AbortSignal.timeout(10000)});
      if(!geo.ok)throw new Error("geocoding");
      const {results=[]}=await geo.json() as {results?:Place[]};
      const expanded=region ? (Object.hasOwn(regionNames,normalizeRegion(region)) ? regionNames[normalizeRegion(region)] : normalizeRegion(region)) : "";
      place=results.find(x=>(!region || normalizeRegion(x.admin1||"")===expanded || (!country && normalizeRegion(x.country||"")===expanded)) && (!country || normalizeRegion(x.country||"")===normalizeRegion(country)));
    }
    if (!place) return Response.json({ error: `We could not find “${city}”. Try adding a state or country.` }, { status: 404 });
    const point = await fetch(`https://api.weather.gov/points/${place.latitude},${place.longitude}`, { headers, signal: AbortSignal.timeout(10000) });
    if (!point.ok) return Response.json({ error: "National Weather Service forecasts are only available for U.S. locations. Use the official forecast for this destination." }, { status: 422 });
    const location = await point.json() as { properties?: { forecast?: string } };
    const url = location.properties?.forecast;
    if (!url || new URL(url).hostname !== "api.weather.gov") throw new Error("forecast URL");
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("forecast");
    const data = await response.json() as { properties: { updateTime: string; periods: Array<{ name: string; startTime: string; temperature: number; temperatureUnit: string; shortForecast: string; windSpeed: string; probabilityOfPrecipitation?: { value: number | null } }> } };
    return Response.json({ place: { name: place.name, region: place.admin1, country: place.country }, updated: data.properties.updateTime, periods: data.properties.periods.map(p => ({ name: p.name, date: p.startTime.slice(0, 10), temperature: p.temperature, unit: p.temperatureUnit, forecast: p.shortForecast, wind: p.windSpeed, rain: p.probabilityOfPrecipitation?.value ?? null })), source: "National Weather Service" }, { headers: { "Cache-Control": "public, max-age=900" } });
  } catch {
    return Response.json({ error: "The weather service is unavailable right now. Check the official forecast below and try again later." }, { status: 502 });
  }
}
