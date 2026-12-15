"use client";

import { useEffect, useState, type FormEvent } from "react";

const PATH = "/rally/bachelorette/chat";
const API = "/api/party-chat";
const INVITE_STORAGE = "pep-rally-trip-chat-invite";
const INVITE = /^[a-f0-9]{64}$/;
const ROOM = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
type ChatState =
  | { state: "not-created"; ready: boolean }
  | { state: "pending" }
  | { state: "active"; room: { id: string; title: string; organizer: boolean }; inviteExpires?: number | null;
      messages: { id: number; sender: string; body: string; created: number; mine: number; fromOrganizer: number }[];
      members?: { id: string; name: string; status: "pending" | "approved" }[] };
type Result = { status: number; data: ChatState | { error?: string; roomId?: string; invite?: string } };

async function request(query = "", body?: Record<string, unknown>): Promise<Result> {
  const res = await fetch(API + query, body ? {
    method: "POST", cache: "no-store", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  } : { cache: "no-store" });
  return { status: res.status, data: await res.json() };
}

export default function TripChat() {
  const [initialized, setInitialized] = useState(false);
  const [room, setRoom] = useState("");
  const [invite, setInvite] = useState("");
  const [chat, setChat] = useState<ChatState | null>(null);
  const [newLink, setNewLink] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [remove, setRemove] = useState("");
  const [latestFirst, setLatestFirst] = useState(true);

  useEffect(() => {
    const url = new URL(window.location.href);
    const id = url.searchParams.get("room") ?? "";
    const token = new URLSearchParams(url.hash.slice(1)).get("invite");
    let pending = token ?? "";
    try {
      if (token !== null) {
        sessionStorage.removeItem(INVITE_STORAGE);
        if (INVITE.test(token)) sessionStorage.setItem(INVITE_STORAGE, token);
      } else if (!id) pending = sessionStorage.getItem(INVITE_STORAGE) ?? "";
    } catch { /* Join still works while signed in and the page is open. */ }
    if (token !== null) history.replaceState(null, "", url.pathname + url.search);
    setRoom(ROOM.test(id) ? id : "");
    setInvite(INVITE.test(pending) ? pending : "");
    if (token !== null && !INVITE.test(token)) setError("This chat invitation is invalid. Ask the organizer for a fresh link.");
    setInitialized(true);
  }, []);

  useEffect(() => {
    if (!initialized) return;
    let stopped = false, loading = false;
    const load = async () => {
      if (stopped || loading) return;
      loading = true;
      try {
        const result = await request(room ? "?room=" + encodeURIComponent(room) : "");
        if (stopped) return;
        if (result.status === 401) { setSignedIn(false); setChat(null); setProblem(""); return; }
        if (result.status === 404) { setSignedIn(true); setChat(null); setProblem("This chat isn’t available to your account. Ask the organizer for an invite."); return; }
        if (result.status !== 200 || !("state" in result.data)) {
          setProblem("Trip Chat couldn’t refresh. It’ll try again while this page is open."); return;
        }
        setSignedIn(true);
        setChat(result.data);
        setProblem("");
      } catch { if (!stopped) setProblem("Connection interrupted. Trip Chat will try again while this page is open."); }
      finally { loading = false; }
    };
    void load();
    const interval = window.setInterval(() => { if (!document.hidden) void load(); }, 6000);
    const visible = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", visible);
    return () => { stopped = true; clearInterval(interval); document.removeEventListener("visibilitychange", visible); };
  }, [initialized, room, refresh]);

  function forgetInvite() {
    setInvite("");
    try { sessionStorage.removeItem(INVITE_STORAGE); } catch { /* No persistent invite to clear. */ }
  }

  async function update(action: string, fields: Record<string, unknown> = {}) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await request("", { action, roomId: chat?.state === "active" ? chat.room.id : room, ...fields });
      if (result.status === 401) { setSignedIn(false); setChat(null); return; }
      if (result.status !== 200 || "state" in result.data) {
        setError("error" in result.data && result.data.error ? result.data.error : "Couldn’t update Trip Chat.");
        return;
      }
      if (result.data.roomId) {
        const path = PATH + "?room=" + encodeURIComponent(result.data.roomId);
        history.replaceState(null, "", path);
        setRoom(result.data.roomId);
        setChat(null);
        forgetInvite();
      }
      if (result.data.invite) {
        setNewLink(window.location.origin + PATH + "#invite=" + result.data.invite);
        setNotice("Invite ready. Share it privately with your confirmed guests.");
      }
      if (action === "disable") { setNewLink(""); setNotice("Invite disabled. Approved guests still have access."); }
      if (action === "send") { setMessage(""); setLatestFirst(true); }
      if (action === "approve") setNotice("Guest approved.");
      if (action === "remove") { setRemove(""); setNotice("Guest access removed."); }
      setRefresh(i => i + 1);
    } catch { setError("Connection interrupted. Try again."); }
    finally { setBusy(false); }
  }

  async function copyInvite() {
    try { await navigator.clipboard.writeText(newLink); setNotice("Private invite link copied."); }
    catch { setNotice("Select and copy the link in the field below."); }
  }

  const signIn = "/sign-in?redirect_url=" + encodeURIComponent(PATH + (room ? "?room=" + room : ""));
  const requireAccount = signedIn === false;
  const active = !invite && chat?.state === "active" ? chat : null;
  const inviteActive = !!(active?.inviteExpires && active.inviteExpires > Date.now());
  const sortedMessages = active ? (latestFirst ? [...active.messages].reverse() : active.messages) : [];
  return <main className="trip-chat">
    <a href="/rally/bachelorette">← Back to Bachelorette planner</a>
    <header>
      <small>PEP RALLY · PRIVATE TRIP CHAT</small>
      <h1>{active?.room.title || "Get the group together."}</h1>
      <p>Chat access is separate from the itinerary link. Only the organizer and approved, signed-in guests can read or post here.</p>
    </header>

    {problem && !invite && <p role="status">{problem}</p>}
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!chat && !requireAccount && !problem && !invite && <p>Loading Trip Chat…</p>}
    {requireAccount && <section>
      <h2>{invite ? "You’ve been invited" : "Sign in to use Trip Chat"}</h2>
      <p>{invite ? "Use a free Pep Rally account in this browser to request access. If you switch devices or browsers, reopen the original invite." : "You’ll need a free Pep Rally account."}</p>
      <a className="trip-chat-primary" href={signIn}>Sign in or create an account</a>
    </section>}
    {invite && signedIn === null && !problem && <p>Checking your account…</p>}
    {invite && problem && signedIn === null && <p role="status">{problem}</p>}
    {invite && signedIn && <section>
      <h2>Request to join</h2>
      <p>The organizer checks who’s joining before granting access. Your display name is shared with the organizer and appears next to messages you send.</p>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void update("join", { invite, name }); }}>
        <label>Display name<input value={name} onChange={e => setName(e.target.value)} autoComplete="nickname" maxLength={60} required /></label>
        <button className="trip-chat-primary" disabled={busy || !name.trim()}>Request to join</button>
      </form>
      <button onClick={forgetInvite}>Dismiss invite</button>
    </section>}
    {!invite && chat?.state === "not-created" && <section>
      <h2>Start a private group chat</h2>
      {chat.ready ? <><p>Create a chat and get a private invite link to send to your confirmed guests. They’ll request to join and you decide who gets in.</p>
        <button className="trip-chat-primary" disabled={busy} onClick={() => update("create")}>Create group chat</button></>
        : <p>In your planner, name the trip, mark at least one guest <strong>Yes</strong>, then select <strong>Save Rally</strong>.</p>}
    </section>}
    {!invite && chat?.state === "pending" && <section>
      <h2>Waiting for the organizer</h2>
      <p>Bookmark this page to come back later. The chat opens here once the organizer approves your request.</p>
    </section>}
    {active && <>
      <section>
        <h2>Messages</h2>
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); void update("send", { message }); }}>
          <label>Your message<textarea value={message} onChange={e => setMessage(e.target.value)} required maxLength={1000} rows={3} /></label>
          <button className="trip-chat-primary" disabled={busy || !message.trim()}>Send message</button>
        </form>
        <p><small>Showing up to 100 recent messages. Avoid posting door codes, card details, or other sensitive info.</small></p>
        {sortedMessages.length === 0 ? <p>No messages yet. Say hi!</p> : <>
          <button onClick={() => setLatestFirst(v => !v)}>Show {latestFirst ? "oldest" : "latest"} first</button>
          <ol aria-label="Recent messages" className="trip-chat-messages">
            {sortedMessages.map(item => <li key={item.id}><div><strong>{item.fromOrganizer ? "Trip organizer" : `${item.sender} · Guest`}{item.mine ? " (you)" : ""}</strong><time dateTime={new Date(item.created).toISOString()}>{new Date(item.created).toLocaleString()}</time></div><p>{item.body}</p></li>)}
          </ol>
        </>}
      </section>
      {active.room.organizer && <section>
        <h2>Invite and manage guests</h2>
        <p>Share the invite privately, not in a public Trip HQ link. Invites expire after seven days. Generating a new one cancels the old one without removing existing members.</p>
        <div className="trip-chat-actions">
          <button disabled={busy} onClick={() => update("invite")}>{inviteActive ? "Replace invite link" : "Create invite link"}</button>
          {inviteActive && <button disabled={busy} onClick={() => update("disable")}>Disable invite link</button>}
        </div>
        {!!newLink && <div className="trip-chat-actions">
          <label>Private invite link<input readOnly value={newLink} onFocus={e => e.target.select()} /></label>
          <button onClick={copyInvite}>Copy invite</button>
        </div>}
        <h3>Guest access</h3>
        <p>Approve only confirmed guests you recognize. Removing a guest ends their access and blocks that account from rejoining; messages they already sent stay in the chat.</p>
        {active.members?.length ? <ul className="trip-chat-members">{active.members.map(member => <li key={member.id}>
          <span><strong>{member.name}</strong> · {member.status === "pending" ? "Requested access" : "Approved"}</span>
          <div className="trip-chat-actions">
            {remove === member.id ? <>
              <button disabled={busy} onClick={() => update("remove", { memberId: member.id })}>Confirm remove</button>
              <button disabled={busy} onClick={() => setRemove("")}>Cancel</button>
            </> : <>
              {member.status === "pending" && <button disabled={busy} onClick={() => update("approve", { memberId: member.id })}>Approve</button>}
              <button disabled={busy} onClick={() => setRemove(member.id)}>{member.status === "pending" ? "Decline" : "Remove"}</button>
            </>}
          </div>
        </li>)}</ul> : <p>No guests have requested access yet.</p>}
      </section>}
    </>}
  </main>;
}
