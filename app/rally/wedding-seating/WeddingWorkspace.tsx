"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  assignGuest, emptyPlan, examplePlan,
  MAX_GUESTS, MAX_PREFERENCES, MAX_TABLES, readPlan, removeGuest, removeTable, reviewSeating, suggestSeating,
  type Guest, type Preference, type SeatingPlan, type Table,
} from "./seating";
import "./wedding.css";

function fileName(title:string,suffix:string) {
  const base=title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60)||"wedding";
  return base+"-"+suffix;
}
function download(filename:string,body:Blob) {
  const url=URL.createObjectURL(body);
  const a=document.createElement("a");a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const id=()=>crypto.randomUUID();
const CHECKOUT_DRAFT="pep-rally-wedding-checkout";
type ExportFormat="cards"|"csv"|"guest"|"backup";

export default function WeddingWorkspace() {
  const [plan,setPlan]=useState<SeatingPlan>(emptyPlan);
  const [lastPlan,setLastPlan]=useState<SeatingPlan|null>(null);
  const [newName,setNewName]=useState("");
  const [bulk,setBulk]=useState("");
  const [tableName,setTableName]=useState("");
  const [tableCapacity,setTableCapacity]=useState("8");
  const [a,setA]=useState(""),[b,setB]=useState("");
  const [kind,setKind]=useState<Preference["kind"]>("together");
  const [status,setStatus]=useState("");
  const [error,setError]=useState("");
  const [query,setQuery]=useState("");
  const [access,setAccess]=useState<"checking"|"preview"|"unlocked">("checking");
  const [exporting,setExporting]=useState<ExportFormat|null>(null);
  useEffect(()=>{
    // Only a user who explicitly chooses purchase options can leave a temporary
    // working draft in this tab. Remove it on restore, with a one-hour expiry.
    try {
      const raw=sessionStorage.getItem(CHECKOUT_DRAFT);sessionStorage.removeItem(CHECKOUT_DRAFT);
      if(raw){const pending=JSON.parse(raw);if(typeof pending.expires==="number"&&Date.now()<pending.expires){setPlan(readPlan(pending.plan));setStatus("Your seating plan is back. Review it before downloading.");}}
    }catch{/* Invalid or blocked temporary storage does not affect the preview. */}
    fetch("/api/rally-access?slug=wedding-seating",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(data=>setAccess(data?.unlocked?"unlocked":"preview")).catch(()=>setAccess("preview"));
  },[]);
  function purchaseOptions() {
    if(plan.guests.length||plan.tables.length){
      try {sessionStorage.setItem(CHECKOUT_DRAFT,JSON.stringify({plan,expires:Date.now()+3600000}));}
      catch {setError("Your browser can't keep a temporary plan for checkout. This page is still open. Open the listing separately to avoid losing your work.");return;}
    }
    window.location.assign("/discover/wedding-seating");
  }
  async function exportFile(format:ExportFormat) {
    if(exporting)return;
    setExporting(format);setError("");setStatus("");
    try {
      const response=await fetch("/api/wedding-seating",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({format,plan})});
      if(!response.ok){
        if(response.status===401||response.status===403)setAccess("preview");
        throw new Error((await response.json().catch(()=>null))?.error||"The file couldn't be downloaded. Try again.");
      }
      const suffix={cards:"place-cards.html",csv:"private-venue-list.csv",guest:"find-your-seat.html",backup:"private-working-file.json"}[format];
      download(fileName(plan.title,suffix),await response.blob());
      setStatus("Your file is ready. Keep private files somewhere safe.");
    }catch(e){setError((e as Error).message);}finally{setExporting(null);}
  }
  const upload=useRef<HTMLInputElement>(null);
  const result=useMemo(()=>reviewSeating(plan),[plan]);
  const byGuest=new Map(plan.guests.map(g=>[g.id,g]));
  const visibleGuests=plan.guests.filter(g=>g.name.toLowerCase().includes(query.trim().toLowerCase()));
  const finalize=result.canFinalize;

  function change(next:SeatingPlan) {setPlan(next);setLastPlan(null);setError("");setStatus("");}
  function addNames(names:string[]) {
    const trimmed=names.map(s=>s.trim()).filter(Boolean);
    if(!trimmed.length)return;
    if(trimmed.some(s=>s.length>120)){setError("Keep names to 120 characters or fewer.");return;}
    if(plan.guests.length+trimmed.length>MAX_GUESTS){setError(`This preview supports up to ${MAX_GUESTS} guests.`);return;}
    change({...plan,guests:[...plan.guests,...trimmed.map(name=>({id:id(),name,diet:"",tableId:null}))]});
    setNewName("");setBulk("");setStatus(`Added ${trimmed.length} guest${trimmed.length===1?"":"s"}.`);
  }
  function addTable() {
    const name=tableName.trim();
    const capacity=Number(tableCapacity);
    if(!name||!Number.isInteger(capacity)||capacity<1||capacity>100){setError("Enter a table name and a whole-number capacity from 1 to 100.");return;}
    if(plan.tables.length>=MAX_TABLES){setError(`This preview supports up to ${MAX_TABLES} tables.`);return;}
    change({...plan,tables:[...plan.tables,{id:id(),name,capacity}]});setTableName("");setStatus("Added a table.");
  }
  function editGuest(guestId:string,patch:Partial<Guest>) {
    change({...plan,guests:plan.guests.map(g=>g.id===guestId?{...g,...patch}:g)});
  }
  function editTable(tableId:string,patch:Partial<Table>) {
    change({...plan,tables:plan.tables.map(t=>t.id===tableId?{...t,...patch}:t)});
  }
  function addPreference() {
    if(!a||!b||a===b||!byGuest.has(a)||!byGuest.has(b)){setError("Choose two different guests.");return;}
    if(plan.preferences.length>=MAX_PREFERENCES){setError("This preview supports up to 1,000 seating preferences.");return;}
    if(plan.preferences.some(p=>p.kind===kind&&((p.a===a&&p.b===b)||(p.a===b&&p.b===a)))){setError("That preference is already on your list.");return;}
    change({...plan,preferences:[...plan.preferences,{id:id(),a,b,kind}]});
    setA("");setB("");setStatus("Added a seating preference.");
  }
  function seat(guestId:string,tableId:string) {
    try {change(assignGuest(plan,guestId,tableId||null));}catch(e){setError((e as Error).message);}
  }
  function suggest() {
    if(!plan.guests.length||!plan.tables.length){setError("Add guests and tables first.");return;}
    const suggestion=suggestSeating(plan);
    const review=reviewSeating(suggestion.plan);
    setLastPlan(plan);setPlan(suggestion.plan);setError("");
    const impossible=suggestion.impossibleGuests.map(g=>byGuest.get(g)?.name).filter(Boolean);
    setStatus(`Suggested tables for ${review.seated} of ${plan.guests.length} guests. ${impossible.length?"Conflicting together/apart preferences leave "+impossible.join(", ")+" unseated. ":""}${suggestion.searchLimited?"This search reached its time limit; try changing tables or moving remaining guests manually. ":""}${review.unseated.length?"Review the remaining guests and adjust as needed.":"Check everyone’s table before printing."}`);
  }
  function restore() {
    if(lastPlan){setPlan(lastPlan);setLastPlan(null);setStatus("Restored your previous seating plan.");setError("");}
  }
  async function loadFile(file:File|undefined) {
    if(!file)return;
    try {
      if(file.size>600_000)throw new Error("That file is too large for a seating plan.");
      const next=readPlan(JSON.parse(await file.text()));
      if((plan.guests.length||plan.tables.length)&&!window.confirm("Replace your open plan with this working file?"))return;
      change(next);setA("");setB("");setStatus("Working file opened. Your data stayed in this browser.");
    }catch(e){setError(e instanceof SyntaxError?"This is not a valid JSON working file.":(e as Error).message);}
    finally{if(upload.current)upload.current.value="";}
  }
  function replace(next:SeatingPlan,message:string) {
    if((plan.guests.length||plan.tables.length)&&!window.confirm("Replace your current plan? Download a working file first if you want to keep it."))return;
    change(next);setA("");setB("");setStatus(message);
  }

  return <main className="wedding-shell">
    <div className="wedding-screen">
      <nav className="ws-nav"><a href="/" className="brand"><span className="brand-mark">P</span>Pep Rally</a><a href="/discover/wedding-seating">About this Rally</a><a href="/#marketplace">Explore Rallies</a></nav>
      <header className="ws-hero">
        <div><span className="ws-tag">{access==="unlocked"?"PURCHASED · YOUR SEATING WORKSPACE":"FREE PREVIEW · $10 ONE-TIME FOR FILES"}</span><h1>Take the stress out of seating.</h1><p>Put everyone at a table, catch the awkward combinations, and give your venue and guests the lists they need.</p>
          <div className="ws-actions"><button className="ws-primary" onClick={()=>replace(examplePlan(),"Sample guests and tables loaded. Try suggesting a seating plan.")}>Try with sample guests</button><button onClick={()=>replace(emptyPlan(),"Started a blank wedding plan.")}>Start a blank plan</button></div>
          <small>Try the planner without an account. Buy once to download your files when checkout is available. Your edits stay in this browser until you request a paid export. Refreshing loses unsaved work. Keep a temporary copy in this tab when going to checkout using See purchase options.</small>
        </div>
        <aside aria-label="What you'll make"><span className="ws-stamp">WS</span><h2>From guest list<br/>to place cards.</h2><ol><li>Enter guests and table sizes.</li><li>Note who should sit together or apart.</li><li>Review the suggested plan, print cards and share a guest list.</li></ol></aside>
      </header>

      <section className="ws-plan-head" aria-label="Wedding details"><label>Wedding name<input value={plan.title} maxLength={120} onChange={e=>change({...plan,title:e.target.value})}/></label><div className="ws-actions"><button disabled={access!=="unlocked"||Boolean(exporting)} onClick={()=>void exportFile("backup")}>{exporting==="backup"?"Preparing…":"Download private working file"}</button><button onClick={()=>upload.current?.click()}>Open working file</button><input ref={upload} type="file" accept=".json,application/json" onChange={e=>void loadFile(e.target.files?.[0])} hidden aria-label="Open private working file"/></div><p>Keep the working file somewhere private: it includes names, meal notes and seating preferences. It is not uploaded or published until you request an export.</p></section>

      <section className="ws-stats" aria-label="Seating summary"><div><b>{plan.guests.length}</b>Guests</div><div><b>{plan.tables.length}</b>Tables</div><div><b>{result.seats}</b>Seats</div><div><b>{result.seated}</b>Seated</div><div className={result.unseated.length?"ws-alert-stat":""}><b>{result.unseated.length}</b>Unseated</div></section>

      <div className="ws-panels">
        <section className="ws-card"><span className="ws-step">01 · Everyone invited</span><h2>Add your guests</h2><p>Include everyone who needs a seat. Keep any meal or allergy notes private for the venue.</p>
          <form onSubmit={e=>{e.preventDefault();addNames([newName]);}} className="ws-form-row"><label>Guest name<input value={newName} maxLength={120} onChange={e=>setNewName(e.target.value)} placeholder="First and last name"/></label><button className="ws-primary" disabled={!newName.trim()}>Add guest</button></form>
          <details className="ws-bulk"><summary>Paste your guest list</summary><label>One full name per line<textarea rows={4} value={bulk} onChange={e=>setBulk(e.target.value)} placeholder={"Avery Brooks\nJordan Brooks"}/></label><button disabled={!bulk.trim()} onClick={()=>addNames(bulk.split(/\r?\n/))}>Add names</button></details>
          {plan.guests.length>0&&<div className="ws-guest-list"><label>Find a guest<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search names"/></label>
            {visibleGuests.map(g=><article key={g.id} className="ws-guest-row"><label>Name<input aria-label={`Name for ${g.name||"unnamed guest"}`} maxLength={120} value={g.name} onChange={e=>editGuest(g.id,{name:e.target.value})}/></label><label>Meal / dietary notes <small>Private</small><input value={g.diet} maxLength={500} onChange={e=>editGuest(g.id,{diet:e.target.value})} placeholder="Optional"/></label><label>Table<select aria-label={`Table for ${g.name||"unnamed guest"}`} value={g.tableId||""} onChange={e=>seat(g.id,e.target.value)}><option value="">Not seated</option>{plan.tables.map(t=><option key={t.id} value={t.id} disabled={t.id!==g.tableId&&(result.count.get(t.id)||0)>=t.capacity}>{t.name||"Unnamed table"} ({result.count.get(t.id)||0}/{t.capacity})</option>)}</select></label><button className="ws-remove" aria-label={`Remove ${g.name||"unnamed guest"}`} onClick={()=>change(removeGuest(plan,g.id))}>Remove</button></article>)}
            {!visibleGuests.length&&<p>No guest matches that search.</p>}
          </div>}
        </section>

        <section className="ws-card"><span className="ws-step">02 · Room layout</span><h2>Set up your tables</h2><p>Use the actual capacities confirmed by your venue. You can rename or resize any table.</p>
          <form className="ws-form-row ws-table-form" onSubmit={e=>{e.preventDefault();addTable();}}><label>Table name<input maxLength={80} value={tableName} onChange={e=>setTableName(e.target.value)} placeholder="Table 1"/></label><label>Seats<input type="number" min="1" max="100" value={tableCapacity} onChange={e=>setTableCapacity(e.target.value)}/></label><button className="ws-primary" disabled={!tableName.trim()}>Add table</button></form>
          <div className="ws-table-list">{plan.tables.map(t=><article className="ws-table-edit" key={t.id}><label>Table name<input aria-label={`Name for table ${t.name}`} value={t.name} maxLength={80} onChange={e=>editTable(t.id,{name:e.target.value})}/></label><label>Seats<input aria-label={`Capacity for ${t.name}`} type="number" min="1" max="100" value={t.capacity} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1&&n<=100)editTable(t.id,{capacity:n});}}/></label><small>{result.count.get(t.id)||0} of {t.capacity} seats assigned</small><button className="ws-remove" aria-label={`Remove table ${t.name}`} onClick={()=>change(removeTable(plan,t.id))}>Remove</button></article>)}</div>
          {!plan.tables.length&&<p className="ws-empty">Add the tables on your venue floor plan, or start with a few simple table names.</p>}
          <h3>Who should sit together or apart?</h3><p>Set only the important preferences. A suggestion will keep linked groups together and separate conflicting pairs where possible.</p>
          <form onSubmit={e=>{e.preventDefault();addPreference();}} className="ws-preferences"><label>Guest one<select value={a} onChange={e=>setA(e.target.value)}><option value="">Select a guest</option>{plan.guests.map(g=><option key={g.id} value={g.id}>{g.name||"Unnamed guest"}</option>)}</select></label><label>Preference<select value={kind} onChange={e=>setKind(e.target.value as Preference["kind"])}><option value="together">Sit together</option><option value="apart">Sit apart</option></select></label><label>Guest two<select value={b} onChange={e=>setB(e.target.value)}><option value="">Select a guest</option>{plan.guests.filter(g=>g.id!==a).map(g=><option key={g.id} value={g.id}>{g.name||"Unnamed guest"}</option>)}</select></label><button disabled={!a||!b||a===b}>Add preference</button></form>
          <ul className="ws-preference-list">{plan.preferences.map(p=><li key={p.id}><span><b>{byGuest.get(p.a)?.name}</b> + <b>{byGuest.get(p.b)?.name}</b> · {p.kind==="together"?"Together":"Apart"}</span><button className="ws-remove" onClick={()=>change({...plan,preferences:plan.preferences.filter(pref=>pref.id!==p.id)})}>Remove</button></li>)}</ul>
        </section>
      </div>

      <section className="ws-card ws-chart">
        <span className="ws-step">03 · The seating chart</span><h2>See who sits where.</h2>
        <p>Ask for a suggested plan or move guests using the table menus above. A new suggestion replaces current assignments; you can undo it until you edit again.</p>
        <div className="ws-actions"><button className="ws-primary" onClick={suggest} disabled={!plan.guests.length||!plan.tables.length}>Suggest a seating plan</button>{lastPlan&&<button onClick={restore}>Undo suggestion</button>}</div>
        {error&&<p className="ws-message ws-error" role="alert">{error}</p>}
        {status&&<p className="ws-message" role="status" aria-live="polite">{status}</p>}
        {result.issues.length>0&&<div className="ws-review" role="region" aria-label="Seating review"><h3>Review before sharing</h3><ul>{result.issues.map((issue,i)=><li key={i}>{issue.text}</li>)}</ul></div>}
        {finalize&&<div className="ws-success" role="status">Everyone is seated. No capacity or preference conflicts found.</div>}
        <div className="ws-seating-grid">{plan.tables.map(t=><article className="ws-seating-table" key={t.id}><header><h3>{t.name||"Unnamed table"}</h3><small>{result.count.get(t.id)||0} / {t.capacity} seats</small></header><ul>{plan.guests.filter(g=>g.tableId===t.id).map(g=><li key={g.id}><span>{g.name||"Unnamed guest"}</span><button aria-label={`Unseat ${g.name||"guest"}`} onClick={()=>seat(g.id,"")}>×</button></li>)}</ul>{!(result.count.get(t.id)||0)&&<p>Open seats</p>}</article>)}</div>
        {result.unseated.length>0&&<div className="ws-unseated"><h3>Still needs a seat</h3><p>{result.unseated.map(g=>g.name||"Unnamed guest").join(", ")}</p></div>}
      </section>

      <section className="ws-card ws-export"><span className="ws-step">04 · Ready for the big day</span><h2>Take your seating plan with you.</h2><p>Check table capacities, meal notes and names first. Once everyone has a seat and the warnings are resolved, a one-time $10 purchase unlocks all four files.</p>
        {access!=="unlocked"&&<aside className="ws-review"><h3>Keep the results for $10.</h3><p>Try your whole seating plan for free. Paid downloads require a verified purchase. If you choose purchase options, this tab keeps a temporary copy of your plan for up to one hour, including private meal notes. Checkout opens only when available.</p><button className="ws-primary" disabled={access==="checking"} onClick={purchaseOptions}>See purchase options</button></aside>}
        <div className="ws-export-grid">
          <article><h3>Print place cards</h3><p>Flat cards with each guest’s name and table, no meal notes. Open the downloaded HTML in a browser to print or save as PDF. Cut along the borders.</p><button className="ws-primary" disabled={!finalize||access!=="unlocked"||Boolean(exporting)} onClick={()=>void exportFile("cards")}>{exporting==="cards"?"Preparing…":"Download printable cards"}</button></article>
          <article><h3>Venue and catering CSV</h3><p>Guest names, table assignments and private dietary or meal notes. The venue can open it in a spreadsheet. Unseated guests are clearly marked.</p><button disabled={!plan.guests.length||access!=="unlocked"||Boolean(exporting)} onClick={()=>void exportFile("csv")}>{exporting==="csv"?"Preparing…":"Download private CSV"}</button></article>
          <article><h3>Find your seat mini-app</h3><p>Download an offline HTML page guests can open in a browser to search for their name. Only names and table assignments are included, never meal notes or preferences. Send the file only to intended guests.</p><button className="ws-primary" disabled={!finalize||access!=="unlocked"||Boolean(exporting)} onClick={()=>void exportFile("guest")}>{exporting==="guest"?"Preparing…":"Download guest mini-app"}</button></article>
        </div>{error&&<p className="ws-message ws-error" role="alert">{error}</p>}{status&&<p className="ws-message" role="status">{status}</p>}<small>Nothing is shared automatically. Confirm capacities and dietary requirements with your venue. The guest mini-app is an offline file, not a hosted website or QR code.</small></section>
      <footer className="ws-footer"><a href="/" className="brand"><span className="brand-mark">P</span>Pep Rally</a><p>Real tools for the little jobs that make life easier.</p><a href="/support">Support</a></footer>
    </div>

  </main>;
}
