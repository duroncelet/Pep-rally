type Scalar = string | number | null;
type Statement = {
  bind(...values: Scalar[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
};
type ChatStore = { prepare(sql: string): Statement };
type Options = { db: () => ChatStore; userId: () => Promise<string | null>; signIn: string; now?: () => number };
type Room = { id: string; owner_id: string; title: string; invite_expires: number | null };
type Member = { id: string; name: string; status: "pending" | "approved" | "removed" };
type Message = { id: number; sender: string; body: string; created: number; mine: number; fromOrganizer: number };
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const secretPattern = /^[0-9a-f]{64}$/;
const json = (payload: unknown, status = 200) => Response.json(payload, {
  status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
});
const fail = (error: string, status = 400) => json({ error }, status);
const hex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
const hash = async (value: string) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));

export function chatTitle(data: string | undefined) {
  try {
    const saved = JSON.parse(data ?? "null");
    if (typeof saved?.brideName !== "string" || !Array.isArray(saved.guests)) return null;
    const bride = saved.brideName.trim().slice(0, 80);
    const guests = saved.guests.some((g: { id?: string; rsvp?: string } | null) => g?.id && g.id !== "organizer" && g.rsvp === "Yes");
    return bride && bride.toLowerCase() !== "the bride" && guests ? `${bride}’s Bachelorette` : null;
  } catch { return null; }
}

async function readBody(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0, raw = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 8192) { await reader.cancel(); return null; }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    const body: unknown = JSON.parse(raw + decoder.decode());
    return body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : null;
  } catch { return null; }
}

export function createTripChat({ db, userId, signIn, now = Date.now }: Options) {
  async function handle(request: Request) {
    const url = new URL(request.url);
    const write = request.method === "POST";
    if (write && request.headers.get("origin") !== url.origin) return fail("Open Pep Rally to update Trip Chat.", 403);
    const viewer = await userId();
    if (!viewer) return json({ error: "Sign in to use Trip Chat.", signIn }, 401);
    const store = db();
    const query = (sql: string, ...values: Scalar[]) => store.prepare(sql).bind(...values);
    const ownerRoom = () => query("SELECT * FROM trip_chat_rooms WHERE owner_id = ?", viewer).first<Room>();
    const savedTitle = async () => chatTitle((await query("SELECT data FROM party_plans WHERE owner_user_id = ?", viewer).first<{ data: string }>())?.data);

    if (!write) {
      const id = url.searchParams.get("room");
      if (id !== null && !idPattern.test(id)) return fail("Chat not found.", 404);
      const room = id ? await query("SELECT * FROM trip_chat_rooms WHERE id = ?", id).first<Room>() : await ownerRoom();
      if (!room) return id ? fail("Chat not found.", 404) : json({ state: "not-created", ready: !!await savedTitle() });
      const organizer = room.owner_id === viewer;
      const membership = organizer ? null : await query("SELECT status FROM trip_chat_members WHERE room_id = ? AND user_id = ?", room.id, viewer).first<Member>();
      if (!organizer && membership?.status !== "approved") return membership?.status === "pending"
        ? json({ state: "pending" })
        : fail("Chat not found.", 404);
      const messages = await query(`SELECT id, sender, body, created, user_id = ? AS mine, user_id = ? AS fromOrganizer
        FROM trip_chat_messages WHERE room_id = ? AND (? = 1 OR EXISTS (
          SELECT 1 FROM trip_chat_members WHERE room_id = ? AND user_id = ? AND status = 'approved'
        )) ORDER BY id DESC LIMIT 100`, viewer, room.owner_id, room.id, Number(organizer), room.id, viewer).all<Message>();
      const members = organizer ? await query(`SELECT id, name, status FROM trip_chat_members
        WHERE room_id = ? AND status != 'removed' ORDER BY status DESC, name LIMIT 100`, room.id).all<Member>() : null;
      return json({ state: "active", room: { id: room.id, title: room.title, organizer },
        messages: messages.results.reverse(),
        ...(organizer ? { members: members?.results, inviteExpires: room.invite_expires } : {}) });
    }

    const body = await readBody(request);
    if (!body) return fail("Send a valid chat request.");
    if (body.action === "create") {
      const existing = await ownerRoom();
      if (existing) return json({ roomId: existing.id });
      const title = await savedTitle();
      if (!title) return fail("Name the trip, mark at least one guest Yes, then save your Rally.", 409);
      const roomId = crypto.randomUUID();
      const invite = hex(crypto.getRandomValues(new Uint8Array(32)));
      const expires = now() + 7 * 24 * 60 * 60 * 1000;
      const inserted = await query(`INSERT INTO trip_chat_rooms (id, owner_id, title, invite_hash, invite_expires)
        VALUES (?, ?, ?, ?, ?) ON CONFLICT(owner_id) DO NOTHING`, roomId, viewer, title, await hash(invite), expires).run();
      return inserted.meta.changes ? json({ roomId, invite, expires }) : json({ roomId: (await ownerRoom())?.id });
    }

    if (body.action === "join") {
      if (typeof body.invite !== "string" || !secretPattern.test(body.invite)) return fail("This invite is invalid or expired.", 404);
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (name.length < 1 || name.length > 60 || /[\x00-\x1f\x7f]/.test(name)) return fail("Enter a display name of up to 60 characters.");
      const digest = await hash(body.invite);
      const timestamp = now();
      const room = await query("SELECT * FROM trip_chat_rooms WHERE invite_hash = ? AND invite_expires > ?", digest, timestamp).first<Room>();
      if (!room) return fail("This invite is invalid or expired.", 404);
      if (room.owner_id === viewer) return json({ roomId: room.id });
      const existing = await query("SELECT status FROM trip_chat_members WHERE room_id = ? AND user_id = ?", room.id, viewer).first<Member>();
      if (existing?.status === "removed") return fail("This invite is not available to this account.", 404);
      if (existing) return json({ roomId: room.id });
      const result = await query(`INSERT INTO trip_chat_members(id, room_id, user_id, name, status)
        SELECT ?, r.id, ?, ?, 'pending' FROM trip_chat_rooms r
        WHERE r.id = ? AND r.invite_hash = ? AND r.invite_expires > ?
          AND (SELECT COUNT(*) FROM trip_chat_members m WHERE m.room_id = r.id AND m.status != 'removed') < 100
        ON CONFLICT(room_id, user_id) DO NOTHING`, crypto.randomUUID(), viewer, name, room.id, digest, timestamp).run();
      if (result.meta.changes || (await query("SELECT status FROM trip_chat_members WHERE room_id = ? AND user_id = ? AND status != 'removed'", room.id, viewer).first<Member>())) return json({ roomId: room.id });
      return fail("The invite has expired or the chat is full.", 409);
    }

    const id = body.roomId;
    if (typeof id !== "string" || !idPattern.test(id)) return fail("Chat not found.", 404);
    if (body.action === "send") {
      const content = typeof body.message === "string" ? body.message.trim() : "";
      if (!content || content.length > 1000 || /[\x00-\x08\x0b-\x1f\x7f]/.test(content)) return fail("Type a message of up to 1,000 characters.");
      const timestamp = now();
      const result = await query(`INSERT INTO trip_chat_messages(room_id, user_id, sender, body, created)
        SELECT r.id, ?, CASE WHEN r.owner_id = ? THEN 'Trip organizer' ELSE m.name END, ?, ?
        FROM trip_chat_rooms r
        LEFT JOIN trip_chat_members m ON m.room_id = r.id AND m.user_id = ? AND m.status = 'approved'
        WHERE r.id = ? AND (r.owner_id = ? OR m.id IS NOT NULL)
          AND (SELECT COUNT(*) FROM trip_chat_messages WHERE room_id = r.id AND user_id = ? AND created > ?) < 12`,
        viewer, viewer, content, timestamp, viewer, id, viewer, viewer, timestamp - 60_000).run();
      return result.meta.changes ? json({ ok: true }) : fail("You can’t post right now. Check access or wait a minute and try again.", 409);
    }

    const room = await ownerRoom();
    if (!room || room.id !== id) return fail("Chat not found.", 404);
    if (body.action === "invite") {
      const invite = hex(crypto.getRandomValues(new Uint8Array(32)));
      const expires = now() + 7 * 24 * 60 * 60 * 1000;
      await query("UPDATE trip_chat_rooms SET invite_hash = ?, invite_expires = ? WHERE id = ? AND owner_id = ?", await hash(invite), expires, id, viewer).run();
      return json({ invite, expires });
    }
    if (body.action === "disable") {
      await query("UPDATE trip_chat_rooms SET invite_hash = NULL, invite_expires = NULL WHERE id = ? AND owner_id = ?", id, viewer).run();
      return json({ ok: true });
    }
    if ((body.action === "approve" || body.action === "remove") && typeof body.memberId === "string" && idPattern.test(body.memberId)) {
      const result = await query(`UPDATE trip_chat_members SET status = ? WHERE id = ? AND room_id = ?
        AND status != 'removed' AND (? = 'removed' OR status = 'pending')
        AND EXISTS (SELECT 1 FROM trip_chat_rooms WHERE id = ? AND owner_id = ?)`,
        body.action === "approve" ? "approved" : "removed", body.memberId, id,
        body.action === "approve" ? "approved" : "removed", id, viewer).run();
      return result.meta.changes ? json({ ok: true }) : fail("That chat request is no longer available.", 404);
    }
    return fail("Unknown chat action.");
  }

  async function respond(request: Request) {
    try { return await handle(request); }
    catch { return fail("Trip Chat is temporarily unavailable.", 503); }
  }
  return { GET: respond, POST: respond };
}
