"use client";

import { shortlistIdeas } from "./recommendations";
import MapPlaces from "./MapPlaces";
import type { ResolvedPlace } from "./planner";

export default function TripIdeas({ city, vibe, notes, count, start, end, place = null, onSave, isSaved }: {
  city: string; vibe: string; notes: string; count: number; start: string; end: string; place?: ResolvedPlace | null;
  onSave: (kind: "stay" | "food" | "activity" | "nightlife", title: string, url: string) => void;
  isSaved: (kind: "stay" | "food" | "activity" | "nightlife", url: string) => boolean;
}) {
  if (!city.trim()) return null;
  return <section className="rally-content" aria-label="Trip suggestions">
    <div className="workspace-intro"><div><small>TRIP SUGGESTIONS</small><h2>Make it a weekend in {city.split(",")[0]}.</h2><p>Start with an idea or open a search. Prices, hours and availability aren’t checked here.</p></div></div>
    <div className="category-grid">{shortlistIdeas(city,vibe,notes,count,start,end).map(group=><article key={group.kind} className="trip-card">
      <h3>{group.heading}</h3>
      <ul>{group.items.map(item=><li key={item.url}><div><a href={item.url} target="_blank" rel="noreferrer">{item.title} ↗</a><p><small>{item.named ? "Venue website" : "Provider search"} · {item.note}</small></p></div>{(group.kind !== "stay" || item.stayKind) && <button type="button" aria-label={`Save ${item.title}`} disabled={isSaved(group.kind,item.url)} onClick={()=>onSave(group.kind,item.title,item.url)}>{isSaved(group.kind,item.url) ? "Saved" : "Save idea"}</button>}</li>)}</ul>
    </article>)}</div>
    <MapPlaces key={city} place={place} capitalCity={city.split(",")[0]}/>
  </section>;
}
