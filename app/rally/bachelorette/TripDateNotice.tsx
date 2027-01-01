import { tripEventNotices } from "./trip-events";
export default function TripDateNotice({city,start,end}:{city:string;start:string;end:string}) {
  const events=tripEventNotices(city,start,end);
  if (!events.length) return null;
  return <>{events.map(event=><aside key={event.start} className="trip-notice" aria-label="Event affecting your dates">
    <b>{event.title}.</b> {event.dates}. {event.advice} <a href={event.source} target="_blank" rel="noreferrer">Official dates ↗</a>
  </aside>)}</>;
}
