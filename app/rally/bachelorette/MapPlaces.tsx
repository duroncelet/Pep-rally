"use client";
import { useEffect,useRef,useState } from "react";
import type { ResolvedPlace } from "./planner";
import { osmAttributionUrl, type MappedPlace, type PlaceKind } from "./place-discovery";

const labels: Array<[PlaceKind,string]>=[["stay","Stays"],["food","Restaurants"],["nightlife","Bars"],["activity","Things to do"]];

export default function MapPlaces({place,capitalCity}:{place:ResolvedPlace|null;capitalCity:string}) {
  const [kind,setKind]=useState<PlaceKind>("stay");
  const [busy,setBusy]=useState(false);
  const [items,setItems]=useState<MappedPlace[]|null>(null);
  const [error,setError]=useState("");
  const controller=useRef<AbortController|null>(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  // Display the demo only on the private test host. Public build uses the fallback links.
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>setEnabled(location.hostname==="pep-rally-staging.pep-rally-kelly.workers.dev"),[]);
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
    <p>Find named places from the map. These are not live reservations, rates, or availability.</p>
    {!place ? <p>Choose a city match under Trip details to search near it.</p> : <div className="rally-actions"><label>Find nearby<select value={kind} disabled={busy} onChange={e=>{setKind(e.target.value as PlaceKind);setItems(null);setError("");}}>{labels.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><button className="primary" disabled={busy} onClick={find}>{busy?"Looking up places…":"Find on the map"}</button></div>}
    <p role="status">{error||(!busy&&items&&!items.length?"No named places came back for this map area. Try a booking link above.":"")}</p>
    {!!items?.length&&<><ul>{items.map(x=><li key={x.url}><b>{x.title}</b> · {x.kind}, about {x.distanceMiles} mi from the map center · <a href={x.mapSearch} target="_blank" rel="noreferrer">Look it up ↗</a> · <a href={x.url} target="_blank" rel="noreferrer">Map source ↗</a></li>)}</ul><p><a href={osmAttributionUrl} target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></p></>}
  </article>;
}
