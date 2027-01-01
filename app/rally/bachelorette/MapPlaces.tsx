"use client";
import { useEffect,useRef,useState } from "react";
import type { ResolvedPlace } from "./planner";
import { osmAttributionUrl, osmProviderPolicy, type MappedPlace, type PlaceKind } from "./place-discovery";

const labels: Array<[PlaceKind,string]>=[["stay","Stays"],["food","Restaurants"],["nightlife","Bars"],["activity","Things to do"]];

export default function MapPlaces({place,capitalCity,onSave,isSaved,onAddToItinerary,isInItinerary}:{place:ResolvedPlace|null;capitalCity:string;onSave:(kind:PlaceKind,title:string,url:string)=>void;isSaved:(kind:PlaceKind,url:string)=>boolean;onAddToItinerary:(title:string,url:string,note:string)=>void;isInItinerary:(url:string)=>boolean}) {
  const [kind,setKind]=useState<PlaceKind>("stay");
  const [busy,setBusy]=useState(false);
  const [items,setItems]=useState<MappedPlace[]|null>(null);
  const [error,setError]=useState("");
  const controller=useRef<AbortController|null>(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  // The runtime feature flag is fail-closed. Checking it never calls the map provider.
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{
    const ctl=new AbortController();
    fetch("/api/party-places",{signal:ctl.signal}).then(r=>r.ok?r.json():null).then(data=>{if(!ctl.signal.aborted)setEnabled(data?.enabled===true)}).catch(()=>{});
    return()=>ctl.abort();
  },[]);
  if(!enabled)return null;
  async function find() {
    if(!place||busy)return;
    controller.current?.abort();const ctl=new AbortController();controller.current=ctl;
    setBusy(true);setError("");setItems(null);
    try {
      const r=await fetch("/api/party-places",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({lat:place.latitude,lon:place.longitude,kind}),signal:ctl.signal});
      const data=await r.json();if(!r.ok)throw Error(data.error||"Map lookup could not finish.");
      if(!ctl.signal.aborted)setItems(Array.isArray(data.places)?data.places:[]);
    } catch(err) {if(!ctl.signal.aborted)setError(err instanceof Error?err.message:"Map lookup could not finish.");}
    finally{if(!ctl.signal.aborted)setBusy(false);}
  }
  return <article className="trip-card" aria-label="Local place lookup"><h3>More near {capitalCity}</h3>
    <p>Find named places on the map. These are not ratings, recommendations from locals, live reservations or rates. The lookup sends only a rounded destination point and a category, never trip details, names or contacts. <a href={osmProviderPolicy} target="_blank" rel="noreferrer">Map provider privacy policy ↗</a></p>
    {!place ? <p>Choose a city match under Trip details to search near it.</p> : <div className="rally-actions"><label>Find nearby<select value={kind} disabled={busy} onChange={e=>{setKind(e.target.value as PlaceKind);setItems(null);setError("");}}>{labels.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><button className="primary" disabled={busy} onClick={find}>{busy?"Looking up places…":"Find on the map"}</button></div>}
    <p role="status">{error||(!busy&&items&&!items.length?"No named places came back for this map area. Try a booking link above.":"")}</p>
    {!!items?.length&&<><ul>{items.map(x=><li key={x.url}><b>{x.title}</b> · {x.kind}, about {x.distanceMiles} mi from the map center · <a href={x.mapSearch} target="_blank" rel="noreferrer">Look it up ↗</a> · <a href={x.url} target="_blank" rel="noreferrer">Map source ↗</a><div className="rally-actions"><button type="button" aria-label={`Save ${x.title}`} disabled={isSaved(kind,x.url)} onClick={()=>onSave(kind,x.title,x.url)}>{isSaved(kind,x.url)?"Saved":"Save idea"}</button>{kind!=="stay"&&<button type="button" disabled={isInItinerary(x.url)} onClick={()=>onAddToItinerary(x.title,x.url,"Map-sourced idea: © OpenStreetMap contributors (https://www.openstreetmap.org/copyright). Confirm the venue’s own website, hours, group capacity, current price and availability before booking.")}>{isInItinerary(x.url)?"In your itinerary":"Add to itinerary"}</button>}</div></li>)}</ul><p><a href={osmAttributionUrl} target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></p></>}
  </article>;
}
