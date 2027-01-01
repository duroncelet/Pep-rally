"use client";

import { useState } from "react";
import { featuredWeekend } from "./featured-weekend";
import { shortlistIdeas } from "./recommendations";
import MapPlaces from "./MapPlaces";
import type { ResolvedPlace } from "./planner";

export default function TripIdeas({ city, vibe, notes, count, start, end, lodgingPerNight, onLodgingPerNight, place = null, onSave, isSaved, onAddToItinerary, isInItinerary }: {
  city: string; vibe: string; notes: string; count: number; start: string; end: string; lodgingPerNight: number; onLodgingPerNight: (nightly: number) => void; place?: ResolvedPlace | null;
  onSave: (kind: "stay" | "food" | "activity" | "nightlife", title: string, url: string) => void;
  onAddToItinerary: (title:string,url:string,note:string)=>void; isInItinerary:(url:string)=>boolean;
  isSaved: (kind: "stay" | "food" | "activity" | "nightlife", url: string) => boolean;
}) {
  const [savedIdea, setSavedIdea]=useState("");
  function saveIdea(kind: "stay"|"food"|"activity"|"nightlife", title: string, url: string) {
    onSave(kind,title,url);
    setSavedIdea(url);
  }
  function shortDate(value: string) {
    const d=new Date(value+"T12:00:00Z");
    return Number.isFinite(+d)?new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",timeZone:"UTC"}).format(d):"";
  }
  const dates=start&&end&&shortDate(start)&&shortDate(end)?(start===end?shortDate(start):shortDate(start)+" to "+shortDate(end)):"";
  if (!city.trim()) return null;
  const featured=featuredWeekend(city,start,end,count,notes,vibe,lodgingPerNight);
  return <section className="rally-content" aria-label="Trip suggestions">
    <header className="bach-plan-brief"><small>YOUR TRIP, AT A GLANCE</small>
      <h2>{dates ? <>For <strong>{dates}</strong> in </> : "A weekend in "}<strong>{city.split(",")[0]}</strong>.</h2>
      <p>{featured ? "Here’s where I’d start, and how to book each stop." : "Explore places to stay, eat and go out. Check dates and availability with the venue."}</p>
    </header>
    {featured && <div className="trip-card bach-plan-picks" aria-label="Suggested trip plan">
      <h3>Here’s what I’d do</h3><p>{featured.target}</p>
      <label className="bach-nightly-target">Lodging target per night for the whole group (USD)
        <input type="number" min="0" max="100000" inputMode="numeric" value={lodgingPerNight || ""} onChange={e=>onLodgingPerNight(Math.max(0,Math.min(100000,Number(e.target.value)||0)))}/>
      </label>
      <ol>{featured.picks.map(p=><li key={p.url}><div><small>{p.phase}</small><h4>{p.title}</h4><p>{p.explanation}</p><a href={p.url} target="_blank" rel="noreferrer">{p.action} ↗</a></div><button type="button" disabled={isSaved(p.kind,p.url)} aria-label={`Save ${p.title}`} onClick={()=>saveIdea(p.kind,p.title,p.url)}>{isSaved(p.kind,p.url) ? "Saved" : "Save idea"}</button>{p.kind!=="stay" && <button type="button" disabled={isInItinerary(p.url)} onClick={()=>onAddToItinerary(p.title,p.url,p.explanation)}>{isInItinerary(p.url)?"In your itinerary":"Add to itinerary"}</button>}{savedIdea===p.url && <small role="status">Added to your shortlist.</small>}</li>)}</ol>
      <p>{featured.alternatives.map(a=><span key={a.url}><a href={a.url} target="_blank" rel="noreferrer">{a.label} ↗</a><br/></span>)}</p>
    </div>}
    <details className="trip-card" open={!featured}><summary>More places and activities to compare</summary>
    <div className="category-grid">{shortlistIdeas(city,vibe,notes,count,start,end).map(group=><article key={group.kind} className="trip-card">
      <h3>{group.heading}</h3>
      <ul>{group.items.map(item=><li key={item.url}><div><a href={item.url} target="_blank" rel="noreferrer">{item.title} ↗</a><p><small>{item.named ? "Venue website" : "Provider search"} · {item.note}</small></p></div>{(group.kind !== "stay" || item.stayKind) && <button type="button" aria-label={`Save ${item.title}`} disabled={isSaved(group.kind,item.url)} onClick={()=>saveIdea(group.kind,item.title,item.url)}>{isSaved(group.kind,item.url) ? "Saved" : "Save idea"}</button>}{group.kind!=="stay" && <button type="button" disabled={isInItinerary(item.url)} onClick={()=>onAddToItinerary(item.title,item.url,item.note)}>{isInItinerary(item.url)?"In your itinerary":"Add to itinerary"}</button>}{savedIdea===item.url && <small role="status">Added to your shortlist.</small>}</li>)}</ul>
    </article>)}</div>
    <MapPlaces key={city} place={place} capitalCity={city.split(",")[0]} onSave={saveIdea} isSaved={isSaved} onAddToItinerary={onAddToItinerary} isInItinerary={isInItinerary}/></details>
  </section>;
}
