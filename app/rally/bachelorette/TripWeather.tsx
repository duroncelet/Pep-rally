"use client";
import { useEffect,useState } from "react";
import { canCheckForecast, forecastForTrip, localIsoDate, tripNormals, type ForecastPeriod } from "./trip-weather";
import type { ResolvedPlace } from "./planner";

export default function TripWeather({city,start,end,place}:{city:string;start:string;end:string;place:ResolvedPlace|null}) {
  const today=localIsoDate();
  const normals=tripNormals(city,start,end,place);
  const aligned=place && (place.label===city || place.tripCity===city);
  const regionalOnly=Boolean((aligned&&place?.country&&place.country!=="United States")||normals[0]?.regional);
  const near=Boolean(!regionalOnly&&city.trim()&&canCheckForecast(start,end,today));
  const [result,setResult]=useState<{key:string;periods:ForecastPeriod[];error:boolean;updated?:string}|null>(null);
  const lat=aligned ? place.latitude : undefined;
  const lon=aligned ? place.longitude : undefined;
  const params=new URLSearchParams({city});
  if(lat!==undefined&&lon!==undefined){params.set("lat",String(lat));params.set("lon",String(lon));}
  const key=params.toString();
  useEffect(()=>{
    if(!near)return;
    const ctl=new AbortController();
    fetch("/api/party-weather?"+key,{signal:ctl.signal}).then(async r=>{
      if(!r.ok)throw new Error("Forecast unavailable");
      const d=await r.json();
      if(!ctl.signal.aborted) setResult({key,periods:Array.isArray(d.periods)?d.periods:[],error:false,updated:d.updated});
    }).catch(()=>{if(!ctl.signal.aborted)setResult({key,periods:[],error:true});});
    return ()=>ctl.abort();
  },[key,near]);
  if(!city.trim()||!start||!end||end<today)return null;
  const current=near&&result?.key===key ? result:null;
  const periods=forecastForTrip(current?.periods||[],start,end,today);
  const last=periods.at(-1)?.date;
  return <section className="rally-content" aria-label="Trip weather"><article className="trip-card">
    <small>{periods.length ? "NATIONAL WEATHER SERVICE FORECAST" : "WEATHER PLANNING"}</small>
    <h2>Weather for the weekend</h2>
    {periods.length>0 ? <>
      {last && last < end && <p>Forecast coverage ends {last}. Check back for the rest of the trip.</p>}
      <div className="forecast-grid">{periods.map((p,i)=><article key={p.date+p.name+i}><b>{p.name} · {p.date}</b><strong>{p.temperature}°{p.unit}</strong><p>{p.forecast}</p><small>{p.rain!==null ? `Rain chance ${p.rain}%` : ""}</small></article>)}</div>
    </> : <>
      {regionalOnly ? <p>Live local forecasts are not connected for this destination. Check the local official weather forecast during the week before departure.</p> : near&&!current ? <p role="status">Checking for a forecast for your dates…</p> : near ? <p>{current?.error ? "The forecast isn’t available right now." : "A forecast for these dates isn’t available yet."}</p> : <p>Too early for a day-by-day forecast. Reopen your plan during the week before departure.</p>}
      {normals.length ? <><p><b>Historical averages, not a forecast.</b> {normals[0].dataset}.</p>{normals.map(n=><div key={n.month}><p><b>{n.month}: {n.high}°F typical high · {n.low}°F typical low.</b></p><p>{n.tip}</p>{n.regional&&<small>Rough regional guidance from NASA Langley Research Center POWER (MERRA-2), not a local weather station. Coastal areas, cities and elevations may differ considerably.</small>}{n.station&&<small>Nearest available station: {n.station} (about {n.miles} mi away). Local conditions and elevations vary.</small>}</div>)}<a href={normals[0].source} target="_blank" rel="noreferrer">See source data ↗</a></> : <p>No verified seasonal averages are shown for this city. Leave room for layers and a backup until the forecast is available.</p>}
    </>}
  </article></section>;
}
