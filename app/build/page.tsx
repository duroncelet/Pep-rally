"use client";

import { useEffect, useMemo, useState } from "react";
import { rallyConcepts } from "../catalog";
import { formatPrice } from "../format-price";
import { creatorUrl, validateLiveListing } from "../creator-listing";

type MakerApp = { id: string; name: string; problem: string; outcome: string; proof: string; stage: string; sourceType: string; sourceUrl: string | null; accessModel: string; priceCents: number; analytics?: { sales: number; earningsCents: number } };

const addOns = [
  { id: "payments", name: "Take payments", examples: "Stripe or PayPal checkout, receipts, and access after purchase", status: "Requires separate setup", group: "Sell it" },
  { id: "group-money", name: "Collect group money", examples: "Payment-request links, balances, reminders, and reconciliation", status: "Requested capability", group: "Sell it" },
  { id: "email", name: "Send email", examples: "Invites, reminders, results, receipts, and updates", status: "Requires separate setup", group: "Communicate" },
  { id: "sms", name: "Send text messages", examples: "Time-sensitive reminders and group updates", status: "Requires separate setup", group: "Communicate" },
  { id: "chat", name: "Add a shared chat", examples: "A conversation that stays beside the plan", status: "Requested capability", group: "Communicate" },
  { id: "calendar", name: "Use calendars", examples: "Deadlines, schedules, reminders, and calendar exports", status: "Requested capability", group: "Communicate" },
  { id: "weather", name: "Use live weather", examples: "Forecast-aware recommendations and changing plans", status: "Requested capability", group: "Live information" },
  { id: "maps", name: "Use maps and places", examples: "Location search, directions, venue lists, and booking handoffs", status: "Requested capability", group: "Live information" },
  { id: "reservations", name: "Book reservations", examples: "Live availability and booking inside the experience", status: "Available by request", group: "Live information" },
  { id: "files", name: "Accept files", examples: "Guides, spreadsheets, photos, PDFs, and source material", status: "Requested capability", group: "Build the result" },
  { id: "ai", name: "Add AI", examples: "Personalized plans, summaries, practice, and recommendations", status: "Not connected by this form", group: "Build the result" },
  { id: "exports", name: "Create takeaways", examples: "PDFs, printables, calendars, CSVs, and share links", status: "Requested capability", group: "Build the result" },
];

export default function BuildPage() {
  const [entryMode, setEntryMode] = useState<"build" | "bring">("bring");
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [buyer, setBuyer] = useState("");
  const [problem, setProblem] = useState("");
  const [outcome, setOutcome] = useState("");
  const [proof, setProof] = useState("");
  const [questions, setQuestions] = useState("");
  const [steps, setSteps] = useState("");
  const [result, setResult] = useState("");
  const [selected, setSelected] = useState<string[]>(["files", "exports"]);
  const [price, setPrice] = useState(0);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [sourceType, setSourceType] = useState<"live" | "code">("live");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceFileKey, setSourceFileKey] = useState("");
  const [uploading, setUploading] = useState(false);
  const [sourceStatus, setSourceStatus] = useState("");
  const [apps, setApps] = useState<MakerApp[]>([]);
  const [startingIdeaTitle, setStartingIdeaTitle] = useState("");
  const [editingId,setEditingId] = useState("");
  const [studioLoaded,setStudioLoaded] = useState(false);
  const [signedIn,setSignedIn] = useState(false);
  const [publishBusy,setPublishBusy] = useState("");
  const quick = entryMode === "bring" && sourceType === "live";
  const quickFields = {name,problem,outcome,proof,sourceUrl};
  const quickValid = validateLiveListing(quickFields).ok;

  const chosen = addOns.filter((item) => selected.includes(item.id));
  const groups = useMemo(() => [...new Set(addOns.map((item) => item.group))], []);
  const sourceReady = entryMode === "build" || sourceType === "live" ? entryMode === "build" || /^https:\/\//i.test(sourceUrl.trim()) : Boolean(sourceFileKey);
  const canContinue = step === 1 ? name.trim() && buyer.trim() && problem.trim() && outcome.trim() && proof.trim() && sourceReady : step === 2 ? questions.trim() && steps.trim() && result.trim() : true;

  useEffect(() => {
    refreshApps();
    try { const raw=sessionStorage.getItem("pep-rally-listing-return"); if(raw){sessionStorage.removeItem("pep-rally-listing-return"); const saved=JSON.parse(raw); if(Date.now()-saved.time<30*60*1000 && validateLiveListing(saved.fields).ok){setName(saved.fields.name);setProblem(saved.fields.problem);setOutcome(saved.fields.outcome);setProof(saved.fields.proof);setSourceUrl(saved.fields.sourceUrl);setStatus("Your draft is here. Save it when you are ready.");return;}} }catch{}
    const idea = new URLSearchParams(window.location.search).get("idea");
    if (!idea) return;
    const concept = rallyConcepts.find((item) => item.slug === idea);
    if (concept) {
      setEntryMode("build");setStartingIdeaTitle(concept.title); setName(concept.title); setBuyer(concept.forWhom); setProblem(`The current workaround is scattered, time-consuming, or too generic for ${concept.forWhom.toLowerCase()}.`); setOutcome(concept.promise); setQuestions(concept.inputs.join("\n")); setResult(concept.outcome.join("\n"));
    }
  }, []);

  async function refreshApps() {
    try {const response = await fetch("/api/creator-apps");
    const data = await response.json();
    if (response.ok) {setApps(data.apps ?? []);setSignedIn(true);} else if(response.status===401){setSignedIn(false);setApps([]);} else setStatus("Could not load your studio. Refresh to try again.");}
    catch{setStatus("Could not load your studio. Refresh to try again.");}finally{setStudioLoaded(true);}
  }

  async function uploadSource(file: File | null) {
    if (!file) return;
    setUploading(true); setSourceStatus("");
    const form = new FormData(); form.set("source", file);
    const response = await fetch("/api/creator-source", { method: "POST", body: form });
    const data = await response.json();
    setUploading(false);
    if (response.ok) { setSourceFileKey(data.key); setSourceStatus(`${data.name} uploaded securely ✓`); }
    else setSourceStatus(data.error ?? "The upload could not be saved.");
  }

  async function changeListing(id: string, action: "publish" | "unpublish") {
    if(publishBusy)return;setPublishBusy(id);try {
    const response = await fetch("/api/creator-apps", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, action }) });
    const data = await response.json();
    setStatus(response.ok ? action === "publish" ? "Your Rally is live in the marketplace ✓" : "Your Rally is off the marketplace." : data.error ?? "The listing could not be updated.");
    if (response.ok) await refreshApps();
    }catch{setStatus("Could not update your listing. Please try again.");}finally{setPublishBusy("");}
  }

  function editListing(app:MakerApp){setEntryMode("bring");setSourceType("live");setEditingId(app.id);setName(app.name);setProblem(app.problem);setOutcome(app.outcome);setProof(app.proof);setSourceUrl(app.sourceUrl??"");setStatus("");document.getElementById("quick-listing")?.scrollIntoView({behavior:"smooth"});}
  function clearQuick(){setEditingId("");setName("");setProblem("");setOutcome("");setProof("");setSourceUrl("");}
  async function saveQuick(){
    if(saving||!quickValid)return;setSaving(true);setStatus("");
    try{const response=await fetch("/api/creator-apps",{method:editingId?"PATCH":"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...quickFields,sourceType:"live",accessModel:"free",...(editingId?{id:editingId,action:"edit"}:{})})});
      const data=await response.json();
      if(response.status===401&&data.signIn){try{sessionStorage.setItem("pep-rally-listing-return",JSON.stringify({time:Date.now(),fields:quickFields}))}catch{}location.href=data.signIn;return;}
      if(!response.ok){setStatus(data.error||"Could not save your listing. Please try again.");return;}
      clearQuick();setStatus("Your listing is saved as a draft. Publish it from My studio when you are ready.");await refreshApps();document.getElementById("my-rallies")?.scrollIntoView({behavior:"smooth"});
    }catch{setStatus("Could not save your listing. Your draft is still here.");}finally{setSaving(false);}
  }

  async function deleteListing(id: string) {
    const response = await fetch("/api/creator-apps", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
    const data = await response.json();
    setStatus(response.ok ? "Draft deleted." : data.error ?? "The draft could not be deleted.");
    if (response.ok) await refreshApps();
  }

  async function saveBuild() {
    setSaving(true); setStatus("");
    const builderSpec = [`Buyer: ${buyer}`, `Questions: ${questions}`, `Steps: ${steps}`, `Finished result: ${result}`, `Launch pieces: ${chosen.map((item) => item.name).join(", ")}`].join("\n\n");
    const finalSourceType = entryMode === "build" ? "guided" : sourceType;
    const response = await fetch("/api/creator-apps", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, problem, outcome, proof, accessModel: price > 0 ? "paid" : "free", price, sourceType: finalSourceType, sourceUrl: finalSourceType === "live" ? sourceUrl : undefined, sourceFileKey: finalSourceType === "code" ? sourceFileKey : undefined, builderSpec: finalSourceType === "guided" ? builderSpec : undefined }) });
    const data = await response.json();
    if (response.status === 401 && data.signIn) { window.location.href = data.signIn; return; }
    setSaving(false);
    if (response.ok) { setStatus(entryMode === "bring" && sourceType === "live" ? "Your Rally is saved. Publish it below when the listing looks right." : "Your build is saved in your studio. The next step is a private working version."); setStep(4); await refreshApps(); }
    else setStatus(data.error ?? "Your build could not be saved.");
  }

  return <main className="build-page">
    <nav><a href="/" className="brand"><span className="brand-mark">P</span>Pep Rally</a><div className="build-progress">{quick ? <><span className="active">Your app</span><i>→</i><span>Preview</span><i>→</i><span>Publish</span></> : <><span className={step >= 1 ? "active" : ""}>Idea</span><i>→</i><span className={step >= 2 ? "active" : ""}>Experience</span><i>→</i><span className={step >= 3 ? "active" : ""}>Launch pieces</span><i>→</i><span className={step >= 4 ? "active" : ""}>List it</span></>}</div><div className="build-nav-actions"><a href="#my-rallies">My studio</a><a href="/">Back to shop</a></div></nav>
    <header className="build-header"><div><small>MAKE A RALLY</small><h1>Made something useful?<br/><em>Share it.</em></h1><p>Turn the mini-app you made in ChatGPT, Replit, Lovable or elsewhere into a free marketplace listing. Just bring a link.</p>{startingIdeaTitle && <div className="idea-notice"><b>Starting with the {startingIdeaTitle} brief</b><span>We filled in a starting point. Change whatever you want.</span></div>}</div><div className="included-card"><small>EVERY PUBLISHED RALLY GETS</small><span>✓ A marketplace listing</span><span>✓ A link to your free app</span><span>✓ Your outcome and maker story</span><span>✓ Control over publication</span></div></header>

    <section className="build-entry-choice"><button className={entryMode === "build" ? "active" : ""} onClick={() => { setEntryMode("build"); setStep(1);setStatus(""); }}><small>START WITH AN IDEA</small><b>Plan a Rally</b><span>Write down what your app should do. You can build it wherever you like.</span></button><button className={entryMode === "bring" ? "active" : ""} onClick={() => { setEntryMode("bring"); setSourceType("live"); setStep(1);setStatus(""); }}><small>ALREADY MADE SOMETHING?</small><b>Upload or link your mini-app</b><span>Link your working app, or share a project for review.</span></button></section>

    {quick ? <section className="build-workbench" id="quick-listing"><div className="build-form"><div className="build-step"><small>{editingId?"EDIT YOUR DRAFT":"LIST YOUR WORKING APP"}</small><h2>Let’s tell people what you made.</h2><p>Four short answers and a link. You’ll see the listing as you type.</p><label>Rally name<input maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="The Sunday Dinner Planner"/></label><label>Who needs it, and why?<textarea maxLength={300} value={problem} onChange={e=>setProblem(e.target.value)} placeholder="For families who want dinner together without ten group texts."/></label><label>What can someone do with it?<textarea maxLength={500} value={outcome} onChange={e=>setOutcome(e.target.value)} placeholder="Pick a menu, split the shopping, and leave with a plan everyone can follow."/></label><label>How did you test it?<textarea maxLength={500} value={proof} onChange={e=>setProof(e.target.value)} placeholder="I tried it with three dinners and checked that each list matched the recipes."/></label><label>Public app link<input type="url" maxLength={1500} value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="https://your-app.com"/></label><p>Use a link anyone can open. Don’t include private data, passwords or access tokens.</p>{creatorUrl(sourceUrl)&&<a href={creatorUrl(sourceUrl)!} target="_blank" rel="noreferrer">Open and test your app ↗</a>}<p><b>Free listing.</b> You keep hosting your own app. Selling creator apps is not available yet.</p><button className="primary" disabled={!quickValid||saving} onClick={saveQuick}>{saving?"Saving…":editingId?"Save changes":"Save my listing"} →</button>{editingId&&<button type="button" onClick={clearQuick}>Start a new listing</button>}<p role="status">{status}</p><button type="button" onClick={()=>{setSourceType("code");setStep(1);setStatus("");}}>Have files instead? Upload a project</button></div></div><aside className="live-build-preview"><small>MARKETPLACE PREVIEW</small><article className="community-card tone-0"><div className="community-card-top"><span>Made by you</span><b>Free</b></div><div className="community-icon">{name.trim().slice(0,1).toUpperCase()||"R"}</div><h3>{name.trim()||"Your Rally name"}</h3><p>{outcome.trim()||"What someone will get from your app."}</p><small>{proof.trim()||"How you know it works."}</small>{creatorUrl(sourceUrl)?<a className="primary center-link" href={creatorUrl(sourceUrl)!} target="_blank" rel="noreferrer">Open free Rally →</a>:<span>Add a public app link to finish your preview.</span>}<p>Hosted and supported by the creator.</p></article><p>This is a preview. Saving keeps it private until you publish.</p></aside></section> : <section className="build-workbench">
      <div className="build-form">
        {step === 1 && <div className="build-step"><small>STEP 1 OF 4 · {entryMode === "build" ? "BUILD HERE" : "BRING YOUR APP"}</small><h2>What should someone be able to do?</h2><p>Describe the result in everyday language. This becomes the promise on your listing.</p><label>Name your Rally<input value={name} onChange={(event) => setName(event.target.value)} placeholder="The Sunday Dinner Planner"/></label><label>Who is it for?<input value={buyer} onChange={(event) => setBuyer(event.target.value)} placeholder="Busy families who still want to cook together"/></label><label>What is frustrating today?<textarea value={problem} onChange={(event) => setProblem(event.target.value)} placeholder="They have recipes and group texts, but no shared plan…"/></label><label>What should they have when they’re done?<textarea value={outcome} onChange={(event) => setOutcome(event.target.value)} placeholder="A chosen menu, shopping list, assignments, timing, and reminders"/></label><label>Why are you the person who made this?<textarea value={proof} onChange={(event) => setProof(event.target.value)} placeholder="I use this process every week with…"/></label>{entryMode === "bring" && <div className="source-picker"><small>BRING THE WORKING VERSION</small><div><button type="button" className={sourceType === "live" ? "selected" : ""} onClick={() => setSourceType("live")}><b>Link a live mini-app</b><span>Use a secure public preview or production URL.</span></button><button type="button" className={sourceType === "code" ? "selected" : ""} onClick={() => setSourceType("code")}><b>Upload the project</b><span>Send the files for a private hosting review.</span></button></div>{sourceType === "live" ? <label>Working https:// link<input type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://my-useful-app.com"/></label> : <label className="source-upload">{uploading ? "Uploading…" : sourceFileKey ? "Project uploaded ✓" : "Choose a ZIP project file"}<input type="file" accept=".zip,.txt,.md,.json,.csv" onChange={(event) => uploadSource(event.target.files?.[0] || null)}/></label>}</div>}</div>}
        {step === 2 && <div className="build-step"><small>STEP 2 OF 4</small><h2>How should it work?</h2><p>Think about the conversation you would have with a real person.</p><label>What does it need to ask?<textarea value={questions} onChange={(event) => setQuestions(event.target.value)} placeholder="How many people? Dietary needs? Budget? Date? What’s already in the pantry?"/></label><label>What should happen next?<textarea value={steps} onChange={(event) => setSteps(event.target.value)} placeholder="Suggest three menus, let the family vote, assign dishes, build the shopping list…"/></label><label>What should the finished result include?<textarea value={result} onChange={(event) => setResult(event.target.value)} placeholder="A shared dinner page, menu, list, assignments, calendar, and printable"/></label></div>}
        {step === 3 && <div className="build-step"><small>STEP 3 OF 4</small><h2>Add only what the idea needs.</h2><p>These selections describe your build brief. They do not install plugins or activate services.</p>{groups.map((group) => <div className="add-on-group" key={group}><h3>{group}</h3><div>{addOns.filter((item) => item.group === group).map((item) => <button type="button" className={selected.includes(item.id) ? "selected" : ""} key={item.id} onClick={() => setSelected(selected.includes(item.id) ? selected.filter((id) => id !== item.id) : [...selected, item.id])}><span>{selected.includes(item.id) ? "✓" : "+"}</span><b>{item.name}</b><p>{item.examples}</p><small>{item.status}</small></button>)}</div></div>)}</div>}
        {step === 4 && <div className="build-step final-step"><small>STEP 4 OF 4</small><h2>Your Rally listing is ready.</h2><p>Save your draft to the studio. Only free apps with a working URL can publish today.</p><div className="launch-summary"><span><b>{name || "Your Rally"}</b>{buyer || "Your customer"}</span><span><b>{chosen.length}</b>requested capabilities</span><span><b>{price ? formatPrice(Math.round(price*100)) : "Free"}</b>customer price</span></div><div className="quality-check"><small>LISTING QUALITY CHECK</small><span className={outcome.trim().length >= 40 ? "ready" : ""}>✓ Clear customer outcome</span><span className={proof.trim().length >= 20 ? "ready" : ""}>✓ Credible maker story</span><span className={questions.trim() && result.trim() ? "ready" : ""}>✓ Inputs and finished result</span><span className={entryMode === "bring" && sourceType === "live" && /^https:\/\//i.test(sourceUrl) ? "ready" : ""}>Working URL supplied (creator must test it)</span></div>{!status && <><label>Free launch · paid selling opens later<input type="number" min="0" disabled value={price} onChange={(event) => setPrice(Number(event.target.value))}/></label><button className="dark" onClick={saveBuild} disabled={saving}>{saving ? "Saving…" : "Save to my studio"}</button></>}{status && <div className="build-saved"><b>Studio update</b><p>{status}</p><a href="#my-rallies">Manage my Rallies ↓</a></div>}</div>}
        <div className="build-controls">{step > 1 && step < 4 && <button onClick={() => setStep(step - 1)}>← Back</button>}{step < 4 && <button className="primary" disabled={!canContinue} onClick={() => setStep(step + 1)}>Continue →</button>}</div>
      </div>
      <aside className="live-build-preview"><small>YOUR WORKING IDEA</small><h2>{name || "Untitled planner"}</h2><p>{outcome || "The finished outcome will appear here as you describe it."}</p><div><span><b>FOR</b>{buyer || "Your future customer"}</span><span><b>ASKS</b>{questions || "The minimum useful questions"}</span><span><b>CREATES</b>{result || "A practical finished result"}</span></div><h3>What it can use</h3>{chosen.length ? <ul>{chosen.map((item) => <li key={item.id}>{item.name}<small>{item.status}</small></li>)}</ul> : <p>No extras selected yet.</p>}<em>Drafting is free. Before publication, Pep Rally shows which connections work now and which require setup.</em></aside>
    </section>}
    <section className="maker-studio" id="my-rallies"><header><small>MY RALLY STUDIO</small><h2>Your listings</h2><p>Keep drafts here. Publish when you’re happy with the listing, or take it down to make changes.</p></header><div className="creator-loop"><span><b>1 · Make</b>Describe the outcome or bring a working app.</span><span><b>2 · Check</b>Open the app and check your listing.</span><span><b>3 · Publish</b>Your working listing enters the marketplace.</span><span><b>4 · Learn</b>Ask people to try it and tell you what worked.</span></div>{apps.length ? <div className="studio-grid">{apps.map((app) => { const quality = [app.outcome.trim().length >= 40, app.proof.trim().length >= 20, app.sourceType === "live" && Boolean(app.sourceUrl)].filter(Boolean).length; return <article key={app.id}><div><small>{app.stage.toUpperCase()}</small><span>{app.accessModel === "free" ? "Free" : formatPrice(app.priceCents)}</span></div><h3>{app.name}</h3><p>{app.outcome}</p><div className="studio-metrics"><span><b>{quality}/3</b>launch checks</span><span><b>{app.analytics?.sales ?? 0}</b>sales</span><span><b>{formatPrice(app.analytics?.earningsCents ?? 0)}</b>earned</span></div><em>{app.sourceType === "live" ? "Live app linked" : app.sourceType === "code" ? "Project uploaded" : "Build brief saved"}</em><div className="studio-actions">{app.stage === "published" ? <button onClick={() => changeListing(app.id, "unpublish")}>Remove from marketplace</button> : app.sourceType === "live" && app.sourceUrl ? <button className="primary" disabled={Boolean(publishBusy)||!creatorUrl(app.sourceUrl)} onClick={() => changeListing(app.id, "publish")}>Publish to marketplace →</button> : <b>Next: prepare the hosted working version</b>}{app.stage !== "published" && app.sourceType === "live" && <button onClick={()=>editListing(app)}>Edit draft</button>}{app.stage !== "published" && <button className="danger-link" onClick={() => deleteListing(app.id)}>Delete draft</button>}</div></article>; })}</div> : <div className="studio-empty"><b>{studioLoaded && !signedIn?"Sign in to keep your listings.":"Your first Rally will appear here."}</b><p>Start with an idea or bring something you already made.</p>{studioLoaded&&!signedIn&&<a href="/sign-in?redirect_url=%2Fbuild">Sign in →</a>}</div>}{status && <p className="studio-status">{status}</p>}</section>

    <section className="connection-model"><header><small>BUILT FOR LAUNCH</small><h2>What Pep Rally does for you</h2><p>People can find your app and open it from the marketplace. You control the listing.</p></header><div><article><b>1</b><h3>Working now</h3><p>Free listings, live app links, private drafts, and the ability to take your listing down.</p></article><article><b>2</b><h3>Creator launch check</h3><p>Open the link as a new visitor. Make sure it works and tell people what they can expect.</p></article><article><b>3</b><h3>Before real payouts</h3><p>We’re building paid creator listings. For now, you can share your app for free.</p></article></div></section>
  </main>;
}
