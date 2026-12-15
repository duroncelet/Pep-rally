import { tripEventNotice } from "./trip-events";
export default function TripDateNotice({city,start,end}:{city:string;start:string;end:string}) {
  const event=tripEventNotice(city,start,end);
  if (!event) return null;
  return <aside className="trip-notice" aria-label="Event affecting your dates">
    <b>{event.title}.</b> {event.dates}. {event.advice} <a href={event.source} target="_blank" rel="noreferrer">Official dates ↗</a>
  </aside>;
}
