import {searchGeoCatalog} from "../../rally/bachelorette/geo-catalog.ts";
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
    type Place = {latitude:number;longitude:number;name:string;admin1?:string;country?:string};
    let place: Place | undefined;
    if (lat !== null && lon !== null) place={latitude:Number(lat),longitude:Number(lon),name,admin1:region,country};
    else {
      const matches=searchGeoCatalog(city,10).filter(p=>p.id>0);
      const exact=matches.filter(p=>p.name.toLowerCase()===name.toLowerCase());
      const candidates=exact.length?exact:matches;
      if(candidates.length>1)return Response.json({error:"Choose your city and state from the destination suggestions before checking the forecast."},{status:400});
      const p=candidates[0];if(p)place={latitude:p.latitude,longitude:p.longitude,name:p.name,admin1:p.region,country:p.country};
    }
    if (!place) return Response.json({ error: `We could not find “${city}”. Try adding a state or country.` }, { status: 404 });
    const point = await fetch(`https://api.weather.gov/points/${place.latitude},${place.longitude}`, { headers, signal: AbortSignal.timeout(10000) });
    if (!point.ok) return Response.json({ error: "National Weather Service forecasts are only available for U.S. locations. Use the official forecast for this destination." }, { status: 422 });
    const location = await point.json() as { properties?: { forecast?: string } };
    const url = location.properties?.forecast;
    if (!url)throw new Error("forecast URL");const target=new URL(url);
    if(target.protocol!=="https:"||target.host!=="api.weather.gov"||target.username||target.password||!/^\/gridpoints\/[A-Z]{3}\/\d+,\d+\/forecast$/.test(target.pathname))throw new Error("forecast URL");
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("forecast");
    const data = await response.json() as { properties: { updateTime: string; periods: Array<{ name: string; startTime: string; temperature: number; temperatureUnit: string; shortForecast: string; windSpeed: string; probabilityOfPrecipitation?: { value: number | null } }> } };
    return Response.json({ place: { name: place.name, region: place.admin1, country: place.country }, updated: data.properties.updateTime, periods: data.properties.periods.map(p => ({ name: p.name, date: p.startTime.slice(0, 10), temperature: p.temperature, unit: p.temperatureUnit, forecast: p.shortForecast, wind: p.windSpeed, rain: p.probabilityOfPrecipitation?.value ?? null })), source: "National Weather Service" }, { headers: { "Cache-Control": "public, max-age=900" } });
  } catch {
    return Response.json({ error: "The weather service is unavailable right now. Check the official forecast below and try again later." }, { status: 502 });
  }
}
