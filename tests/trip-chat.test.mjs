import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createTripChat, chatTitle } from '../app/api/party-chat/handler.ts';

const base = 'https://pep.chat.test/api/party-chat';
const origin = new URL(base).origin;
const ready = { brideName: 'Morgan', guests: [{ id: 'organizer', rsvp: 'Yes' }, { id: 'alex', rsvp: 'Yes' }] };

function setup() {
  let user = 'organizer-account';
  let time = Date.UTC(2027, 3, 1);
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON; CREATE TABLE party_plans (owner_user_id TEXT PRIMARY KEY, data TEXT);');
  db.exec(readFileSync(new URL('../drizzle/0016_trip_chat.sql', import.meta.url), 'utf8'));
  const d1 = {
    prepare(sql) {
      const statement = db.prepare(sql);
      return { bind(...args) {
        return {
          first: async () => statement.get(...args) ?? null,
          all: async () => ({ results: statement.all(...args) }),
          run: async () => ({ meta: { changes: statement.run(...args).changes } }),
        };
      } };
    },
  };
  const handlers = createTripChat({ db: () => d1, userId: async () => user, signIn: '/sign-in', now: () => time });
  async function read(res) { return [res.status, await res.json(), res.headers.get('cache-control')]; }
  return {
    db,
    as(id) { user = id; },
    advance(ms) { time += ms; },
    save(data = ready) { db.prepare('INSERT OR REPLACE INTO party_plans (owner_user_id,data) VALUES (?,?)').run(user, JSON.stringify(data)); },
    get(id) { return handlers.GET(new Request(base + (id ? '?room=' + id : ''))).then(read); },
    post(action, fields, site = origin) {
      return handlers.POST(new Request(base, { method: 'POST', headers: { origin: site, 'content-type': 'application/json' }, body: JSON.stringify({ action, ...fields }) })).then(read);
    },
  };
}

test('organizer must first save a named trip with a confirmed non-organizer guest', async () => {
  assert.equal(chatTitle(JSON.stringify({ brideName: 'The bride', guests: ready.guests })), null);
  assert.equal(chatTitle(JSON.stringify({ brideName: 'Morgan', guests: ready.guests.slice(0, 1) })), null);
  assert.equal(chatTitle(JSON.stringify({ brideName: 'Morgan', guests: [null, {}] })), null);
  const s = setup();
  assert.deepEqual((await s.get())[1], { state: 'not-created', ready: false });
  assert.equal((await s.post('create'))[0], 409);
  s.save({ ...ready, guests: [{ id: 'guest', rsvp: 'Maybe' }] });
  assert.equal((await s.post('create'))[0], 409);
  s.save();
  assert.equal((await s.post('create', {}, 'https://other.test'))[0], 403);
  const [status, created, cache] = await s.post('create');
  assert.equal(status, 200);
  assert.equal(cache, 'private, no-store');
  assert.match(created.invite, /^[a-f0-9]{64}$/);
  assert.notEqual(s.db.prepare('SELECT invite_hash FROM trip_chat_rooms').get().invite_hash, created.invite);
  const [againStatus, again] = await s.post('create');
  assert.equal(againStatus, 200);
  assert.equal(again.roomId, created.roomId);
  assert.equal(again.invite, undefined);
  s.as(null);
  assert.equal((await s.get(created.roomId))[0], 401);
});

test('two authenticated accounts join, get approved, exchange messages and lose access on removal', async () => {
  const s = setup();
  s.save();
  const [, { roomId, invite }] = await s.post('create');
  assert.equal((await s.post('send', { roomId, message: 'Plan <b>brunch</b>?' }))[0], 200);
  s.as('guest-account');
  assert.equal((await s.get(roomId))[0], 404);
  assert.equal((await s.post('send', { roomId, message: 'Hello' }))[0], 409);
  assert.deepEqual((await s.post('join', { invite, name: 'Alex' }))[1], { roomId });
  assert.deepEqual((await s.get(roomId))[1], { state: 'pending' });
  assert.equal((await s.post('send', { roomId, message: 'Not yet' }))[0], 409);
  assert.equal((await s.post('invite', { roomId }))[0], 404);
  assert.equal((await s.post('remove', { roomId, memberId: crypto.randomUUID() }))[0], 404);
  s.as('organizer-account');
  const [, view] = await s.get();
  assert.deepEqual(view.members.map(({ name, status }) => ({ name, status })), [{ name: 'Alex', status: 'pending' }]);
  assert.equal(JSON.stringify(view).includes('guest-account'), false);
  const memberId = view.members[0].id;
  assert.equal((await s.post('approve', { roomId, memberId }))[0], 200);
  s.as('guest-account');
  const [, approved] = await s.get(roomId);
  assert.equal(approved.messages[0].body, 'Plan <b>brunch</b>?');
  assert.equal(approved.messages[0].mine, 0);
  assert.equal(approved.members, undefined);
  assert.equal((await s.post('send', { roomId, message: 'Yes!', sender: 'Organizer' }))[0], 200);
  s.as('organizer-account');
  assert.equal((await s.get(roomId))[1].messages[1].sender, 'Alex');
  assert.equal((await s.post('remove', { roomId, memberId }))[0], 200);
  s.as('guest-account');
  assert.equal((await s.get(roomId))[0], 404);
  assert.equal((await s.post('send', { roomId, message: 'Deleted guest' }))[0], 409);
  assert.equal((await s.post('join', { invite, name: 'Alex' }))[0], 404);
});

test('link rotation, disabling, and expiry block new joins but preserve approved access', async () => {
  const s = setup();
  s.save();
  const [, first] = await s.post('create');
  const [, second] = await s.post('invite', first);
  s.as('someone');
  assert.equal((await s.post('join', { invite: first.invite, name: 'Alex' }))[0], 404);
  assert.equal((await s.post('join', { invite: second.invite, name: 'Alex' }))[0], 200);
  s.as('organizer-account');
  const [, view] = await s.get();
  await s.post('approve', { roomId: first.roomId, memberId: view.members[0].id });
  await s.post('disable', first);
  s.as('someone');
  assert.equal((await s.get(first.roomId))[1].state, 'active');
  s.as('another');
  assert.equal((await s.post('join', { invite: second.invite, name: 'Other' }))[0], 404);
  s.as('organizer-account');
  const [, third] = await s.post('invite', first);
  s.advance(7 * 86400000);
  s.as('another');
  assert.equal((await s.post('join', { invite: third.invite, name: 'Other' }))[0], 404);
});

test('message bounds and burst limit protect the private room', async () => {
  const s = setup();
  s.save();
  const [, { roomId }] = await s.post('create');
  assert.equal((await s.post('send', { roomId, message: 'a'.repeat(1001) }))[0], 400);
  assert.equal((await s.post('send', { roomId, message: ' ' }))[0], 400);
  assert.equal((await s.post('send', { roomId, message: 'a'.repeat(9000) }))[0], 400);
  for (let i = 0; i < 12; i++) assert.equal((await s.post('send', { roomId, message: 'Test' }))[0], 200);
  assert.equal((await s.post('send', { roomId, message: '13th' }))[0], 409);
  s.advance(60_001);
  assert.equal((await s.post('send', { roomId, message: 'Allowed' }))[0], 200);
});
