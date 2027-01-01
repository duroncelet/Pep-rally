"use client";
import { useEffect, useState } from "react";
import type { OutcomeDocument } from "./outcome-document";
import { latestOutcome, OutcomeSignInRequired, revokeOutcome, saveOutcome, type SavedOutcomeMeta } from "./save-outcome";
import { downloadOutcomePdf } from "./download-pdf";
import { packetEmailDraft } from "./email-packet";

// Part 1B, B2–B4 + D1: the workspace share block for a saved outcome. One
// link for the group: the organizer creates it (sign-in required), copies
// it, updates the same link as plans change, revokes it, or emails the PDF
// packet. The workspace itself stays private; only the saved snapshot
// renders at the link.
export default function ShareOutcome({ rallySlug, document, input, label, hint, onSignInRequired, blockedReason }: { rallySlug: string; document: OutcomeDocument; input?: unknown; label: string; hint: string; onSignInRequired?: () => void; blockedReason?:string }) {
  const [meta, setMeta] = useState<SavedOutcomeMeta | null>(null);
  const [checked, setChecked] = useState(false);
  const [origin, setOrigin] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [savedSnapshot, setSavedSnapshot] = useState("");
  // The page title is the shared page's heading. It defaults to the outcome
  // title; the owner can rename it — for a travel adviser, this is what
  // brands the proposal link as theirs.
  const [pageTitle, setPageTitle] = useState(document.title);
  const [titleTouched, setTitleTouched] = useState(false);
  const [confirmingRevoke, setConfirmingRevoke] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);

  useEffect(() => { setOrigin(location.origin); latestOutcome(rallySlug).then(setMeta).catch(() => setMeta(null)).finally(() => setChecked(true)); }, [rallySlug]);
  useEffect(() => { if (!titleTouched) setPageTitle(document.title); }, [document.title, titleTouched]);

  const isBachelorette = rallySlug === "bachelorette-blueprint";
  const sharedDocument = { ...document, title: pageTitle.trim() || document.title };
  const stale = Boolean(meta?.isPublic && savedSnapshot && savedSnapshot !== JSON.stringify(sharedDocument));

  async function share() {
    if(blockedReason)return;
    setBusy(true); setStatus("");
    try {
      const result = await saveOutcome({ id: meta?.id, rallySlug, title: sharedDocument.title, document: sharedDocument, input, isPublic: true });
      setMeta({ id: result.id, slug: result.slug, title: sharedDocument.title, isPublic: true, updatedAt: new Date().toISOString() });
      setSavedSnapshot(JSON.stringify(sharedDocument));
      setStatus(meta?.isPublic ? "Shared page updated. Anyone with the link sees the latest plan." : "Shareable link created. Anyone with the link can read the page.");
    } catch (error) {
      if (error instanceof OutcomeSignInRequired) {
        if (onSignInRequired) onSignInRequired();
        else window.location.assign(`/sign-in?redirect_url=${encodeURIComponent(location.pathname + location.search)}`);
      } else setStatus((error as Error).message);
    }
    finally { setBusy(false); }
  }

  async function copy() {
    if (!meta) return;
    const value = `${origin}/s/${meta.slug}`;
    try { await navigator.clipboard.writeText(value); setStatus("Link copied. Paste it into the group chat."); }
    catch { setStatus(`Copy the link above: ${value}`); }
  }

  async function revoke() {
    if (!meta) return;
    setBusy(true); setStatus("");
    try {
      await revokeOutcome(meta.id);
      setMeta(null); setSavedSnapshot(""); setConfirmingRevoke(false);
      setStatus("Link revoked. It no longer opens the page. Create a new link anytime.");
    } catch (error) { setStatus((error as Error).message); }
    finally { setBusy(false); }
  }

  async function emailPacket() {
    setEmailBusy(true); setStatus("");
    try {
      const draft = packetEmailDraft({ to: emailTo, title: document.title, shareUrl: meta?.isPublic ? `${origin}/s/${meta.slug}` : undefined });
      await downloadOutcomePdf(document, rallySlug, input);
      window.location.href = draft.mailto;
      setStatus(`Packet downloaded — attach ${draft.fileName} to the email draft.`);
    } catch (error) { setStatus((error as Error).message); }
    finally { setEmailBusy(false); }
  }

  const shareFields = <>
    <label>Page title<input value={pageTitle} maxLength={160} onChange={(event) => { setPageTitle(event.target.value); setTitleTouched(true); }} /></label>
      {meta?.isPublic && origin && <label>Your shared link<input readOnly value={`${origin}/s/${meta.slug}`} onFocus={(event) => event.target.select()} /></label>}
  </>;
  const pdfControls = <>
    <label>Email the PDF<input type="email" value={emailTo} placeholder="name@example.com" onChange={(event) => setEmailTo(event.target.value)} /></label>
    <div className="rally-actions"><button onClick={emailPacket} disabled={emailBusy}>{emailBusy ? "Preparing…" : "Download + email PDF"}</button></div>
    <p>The packet downloads first. Attach it to the email draft that opens.</p>
  </>;
  return <section className={`rally-content outcome-preview${isBachelorette ? " bach-share-hq" : ""}`}><div className="workspace-intro"><div><h2>{label}</h2><p>{hint}</p></div></div>
    {!checked ? <p>Checking for a shared page…</p> : <>
      {isBachelorette ? <div className="share-outcome-fields">{shareFields}</div> : shareFields}
      <div className="rally-actions">
        {meta?.isPublic && <button onClick={copy}>Copy link</button>}
        {isBachelorette && meta?.isPublic && origin && <a href={"https://wa.me/?text="+encodeURIComponent(meta.title+" · Here is our itinerary: "+origin+"/s/"+meta.slug)} target="_blank" rel="noreferrer">Share Trip HQ in WhatsApp ↗</a>}
        <button className="primary" onClick={share} disabled={busy||Boolean(blockedReason)}>{busy ? "Saving…" : meta?.isPublic ? "Update shared page" : "Create shareable link"}</button>
        {meta?.isPublic && <button onClick={() => setConfirmingRevoke(true)} disabled={busy}>Revoke link</button>}
      </div>
      {confirmingRevoke && <p>Revoke this link? It will stop working immediately. <button onClick={revoke} disabled={busy}>Yes, revoke it</button> <button onClick={() => setConfirmingRevoke(false)} disabled={busy}>Keep it</button></p>}
      {blockedReason&&<p role="status">{blockedReason}</p>}
      {stale && <p>Plans changed since the last share — update the link to refresh the page.</p>}
      <p>Anyone with the link can read the page. Your workspace stays private. Sign-in is required to create the link.</p>
      {isBachelorette ? <details className="bach-share-pdf"><summary>Prefer to email a PDF?</summary>{pdfControls}</details> : pdfControls}
    </>}
    {status && <p role="status">{status}</p>}
  </section>;
}
