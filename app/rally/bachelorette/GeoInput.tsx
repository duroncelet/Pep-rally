"use client";
import { useEffect, useId, useState } from "react";
import type { ResolvedPlace } from "./planner";
import { destinationMatches } from "./recommendations";

export default function GeoInput({ value, place, onCity, onPlace, label = "Destination", autoFocus, required }: {
  value: string; place: ResolvedPlace | null; onCity: (city: string) => void;
  onPlace: (place: ResolvedPlace | null) => void; label?: string; autoFocus?: boolean; required?: boolean;
}) {
  const listId = useId();
  const [lookup,setLookup] = useState<{query:string; options:ResolvedPlace[]; unavailable:boolean} | null>(null);
  const [focused,setFocused] = useState(false);
  const [hidden,setHidden] = useState(false);
  const [active,setActive] = useState(-1);
  const query = value.trim();
  const searching = query.length >= 2 && place?.label !== query && place?.tripCity !== query;
  const result = lookup?.query === query ? lookup : null;
  const localOptions=destinationMatches(query);
  const knownLabels=new Set(localOptions.map(o=>o.label.toLowerCase()));
  const options=[...localOptions,...(result?.options??[]).filter(o=>!knownLabels.has(o.label.toLowerCase()))].slice(0,10);
  const open = focused && !hidden && searching && options.length > 0;

  useEffect(() => {
    if (!searching) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/party-geo?q=${encodeURIComponent(query)}`, {signal:controller.signal});
        const data = await response.json();
        if (!controller.signal.aborted) setLookup({query,options:response.ok && Array.isArray(data.places) ? data.places : [],unavailable:!response.ok});
      } catch {
        if (!controller.signal.aborted) setLookup({query,options:[],unavailable:true});
      }
    },300);
    return () => { clearTimeout(timer); controller.abort(); };
  },[query,searching]);

  function pick(option: ResolvedPlace) {
    onCity(option.tripCity || option.label); onPlace(option); setHidden(true); setActive(-1);
  }

  return <div className="geo-input">
    <input aria-label={label} value={value} placeholder="City, destination, or airport code"
      autoComplete="off" autoFocus={autoFocus} required={required} maxLength={160} role="combobox" aria-autocomplete="list"
      aria-expanded={open} aria-controls={open ? listId : undefined}
      aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
      onChange={e=>{onCity(e.target.value); if(place) onPlace(null); setHidden(false); setActive(-1);}}
      onFocus={()=>{setFocused(true);setHidden(false);}} onBlur={()=>setFocused(false)}
      onKeyDown={e=>{
        if(e.key==="Escape"){setHidden(true);setActive(-1);return;}
        if(!searching||!options.length)return;
        if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();setHidden(false);setActive(i=>e.key==="ArrowDown"?(i+1)%options.length:i<=0 ? options.length-1 : i-1);}
        if(e.key==="Enter"&&open&&options[active]){e.preventDefault();pick(options[active]);}
      }} />
    {focused && searching && !result && <small role="status">Finding places…</small>}
    {place && <small className="geo-resolved">{place.label}{place.tripCity ? " · planning around "+place.tripCity : ""}</small>}
    {(focused || place) && <small className="geo-source">Location data: <a href="https://www.geonames.org/export/" target="_blank" rel="noreferrer">GeoNames</a> · <a href="https://ourairports.com/data/" target="_blank" rel="noreferrer">OurAirports</a>. Smaller destinations can be entered manually.</small>}
    {focused && searching && result && !options.length && !hidden && <small>{result.unavailable ? "Lookup is unavailable. You can still use what you typed." : "No match. Try a nearby city, or use what you typed."}</small>}
    {open && <ul id={listId} aria-label="Matching destinations" className="geo-options" role="listbox">
      {options.map((option,i)=><li key={option.id} role="presentation"><button type="button" id={`${listId}-${i}`} role="option" aria-selected={active===i} tabIndex={-1} onPointerDown={e=>e.preventDefault()} onClick={()=>pick(option)}>{option.label}</button></li>)}
    </ul>}
  </div>;
}
