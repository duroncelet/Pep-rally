"use client";
import { useRef, useState } from "react";
import { type ItineraryArtifact } from "../../agentic/rally-runtime";
import { createDraft } from "../../agentic/session";
import { validTripDates } from "./destinations";
import GeoInput from "./GeoInput";
import TripDateNotice from "./TripDateNotice";
import { customVibe, presetVibes } from "./recommendations";
import type { ResolvedPlace } from "./planner";

type Props = { isSignedIn: boolean; onApply: (artifact: ItineraryArtifact, answers: Record<string, string>, place?: ResolvedPlace | null) => void };
const questions = [
  { id: "bride", label: "Who are we celebrating?", placeholder: "Her name" },
  { id: "city", label: "Where are you going?", placeholder: "Any city, with state or country" },
  { id: "dates", label: "When is the trip?", placeholder: "" },
  { id: "headcount", label: "How many people, including the bride?", placeholder: "" },
  { id: "budget", label: "What is the comfortable budget per person?", placeholder: "450" },
  { id: "vibe", label: "What feels most like her?", placeholder: "" },
];
const vibes = [...presetVibes, customVibe];

export default function AgenticPlanner({ onApply, isSignedIn }: Props) {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [place, setPlace] = useState<ResolvedPlace | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef<{body:string;key:string} | null>(null);
  const question = questions[index];
  function answer(id: string, value: string) { setAnswers(current => ({ ...current, [id]: value })); setError(""); }
  async function next() {
    if(busy) return;
    if (question.id === "dates") {
      if (!validTripDates(answers.startDate || "", answers.endDate || "")) { setError("Choose valid dates, with departure on or after arrival and no more than 31 days apart."); return; }
    } else if (!answers[question.id]?.trim()) { setError("Add an answer to continue."); return; }
    if (question.id === "vibe" && answers.vibe === customVibe && !answers.vibeDetails?.trim()) { setError("Describe what feels like her."); return; }
    if (question.id === "headcount" && (!Number.isInteger(Number(answers.headcount)) || Number(answers.headcount) < 1 || Number(answers.headcount) > 100)) { setError("Enter a whole number from 1 to 100."); return; }
    if (question.id === "budget" && (!Number.isFinite(Number(answers.budget)) || Number(answers.budget) <= 0 || Number(answers.budget) > 100000)) { setError("Enter a budget greater than $0 and up to $100,000."); return; }
    if (index < questions.length - 1) { setIndex(index + 1); return; }
    const complete = { ...answers, city:place?.tripCity || answers.city, dates: `${answers.startDate} to ${answers.endDate}` };
    setBusy(true);
    try {
      const draft=createDraft(complete);
      if(!isSignedIn) { onApply(draft.artifact,draft.answers,place); return; }
      const body=JSON.stringify({action:'create',answers:draft.answers});
      if(pending.current?.body!==body) pending.current={body,key:crypto.randomUUID()};
      const response=await fetch('/api/runs',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':pending.current.key},body});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error || 'Your plan could not be saved. Please retry.');
      onApply(data.artifact,data.answers,place);
    } catch(e) { setError(e instanceof Error?e.message:'Your answers are still here. Please retry.'); }
    finally { setBusy(false); }
  }
  return <section className="agentic-shell">
    {!started && <header><div><h2>A weekend that feels like her.</h2><p>Six quick questions. One plan you can make your own.</p></div></header>}
    {!started ? <div className="agent-start"><button className="primary" onClick={() => setStarted(true)}>Plan your weekend →</button></div> : <form className="agent-question" onSubmit={e => { e.preventDefault(); next(); }}>
      <small>QUESTION {index + 1} OF {questions.length}</small><h3 id="planner-question">{question.label}</h3>
      {question.id === "city" ? <GeoInput value={answers.city || ""} place={place} onCity={city=>answer("city",city)} onPlace={setPlace} label={question.label} autoFocus required/> : question.id === "dates" ? <div className="trip-fields"><label>Arrival date<input type="date" required value={answers.startDate || ""} onChange={e => answer("startDate", e.target.value)}/></label><label>Departure date<input type="date" min={answers.startDate} required value={answers.endDate || ""} onChange={e => answer("endDate", e.target.value)}/></label></div> : question.id === "vibe" ? <div className="agent-choices">{vibes.map(v => <button key={v} type="button" className={answers.vibe === v ? "selected" : ""} aria-pressed={answers.vibe === v} onClick={() => answer("vibe", v)}>{v}</button>)}</div> : <input key={question.id} aria-labelledby="planner-question" autoFocus required type={["budget", "headcount"].includes(question.id) ? "number" : "text"} min="1" step={question.id === "budget" ? "0.01" : "1"} value={answers[question.id] || ""} onChange={e => answer(question.id, e.target.value)} placeholder={question.placeholder}/>}
      {question.id === "dates" && <TripDateNotice city={place?.tripCity || answers.city || ""} start={answers.startDate || ""} end={answers.endDate || ""}/>}
      {question.id === "vibe" && answers.vibe === customVibe && <label>What feels like her? <textarea autoFocus required maxLength={200} placeholder="She loves pottery and vegetarian food. No clubs." value={answers.vibeDetails || ""} onChange={e=>answer("vibeDetails",e.target.value)} /></label>}
      {question.id === "headcount" && <p>Count everyone who’s going, including the bride and organizer.</p>}
      {question.id === "budget" && <p>In USD, excluding travel to the destination. This is a planning limit; you’ll add actual costs later.</p>}
      {error && <p role="alert">{error}</p>}
      <div className="rally-actions">{index > 0 && <button disabled={busy} type="button" onClick={() => { setIndex(index - 1); setError(""); }}>Back</button>}<button disabled={busy} className="primary" type="submit">{busy ? 'Saving your draft…' : index === questions.length - 1 ? "Create my weekend →" : "Continue →"}</button></div>
    </form>}
  </section>;
}
