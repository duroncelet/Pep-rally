import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPartyPlanPut } from '../app/rally/bachelorette/party-plan-save.ts';

const completePlan = {
  version: 7, brideName: 'Example Bride', city: 'Palm Springs',
  guests: [], events: [], tasks: [], expenses: [], packing: [],
  place: { name: 'Palm Springs' }, deposits: [{ label: 'House' }],
  datePoll: { options: ['2027-05-01'], votes: {} },
  rooms: [{ id: 'room-1', name: 'Twin room' }],
};
const endpoint = 'https://pep-rally.test/api/party-hub';
function request(body, origin = 'https://pep-rally.test') {
  return new Request(endpoint, { method: 'PUT', headers: { origin }, body: JSON.stringify(body) });
}
const signInPath = () => '/sign-in?redirect_url=%2Frally%2Fbachelorette';

test('the workspace snapshot version is accepted and all fields reach storage intact', async () => {
  const source = readFileSync(new URL('../app/rally/bachelorette/page.tsx', import.meta.url), 'utf8');
  assert.match(source, /function snapshot\(\) \{ return \{ version: 7,/);
  const wiring = readFileSync(new URL('../app/api/party-hub/route.ts', import.meta.url), 'utf8');
  assert.match(wiring, /export const PUT = createPartyPlanPut/);
  const storage = new Map();
  const put = createPartyPlanPut({
    ownerId: async () => 'authenticated-owner',
    signInPath,
    writePlan: async (id, plan) => storage.set(id, JSON.stringify(plan)),
  });
  assert.equal((await put(request({ ...completePlan, ownerId: 'ignored-client-owner' }))).status, 200);
  assert.deepEqual(JSON.parse(storage.get('authenticated-owner')), { ...completePlan, ownerId: 'ignored-client-owner' });
  assert.equal(storage.has('ignored-client-owner'), false);
});

test('older snapshots still work and invalid requests never write', async () => {
  let writes = 0;
  const writePlan = async () => { writes++; };
  const put = createPartyPlanPut({ ownerId: async () => 'owner', signInPath, writePlan });
  assert.equal((await put(request({ ...completePlan, version: 6 }))).status, 200);
  assert.equal((await put(request({ ...completePlan, version: 8 }))).status, 422);
  assert.equal((await put(request({ ...completePlan, packing: null }))).status, 422);
  assert.equal((await put(request(completePlan, 'https://elsewhere.test'))).status, 403);
  const guest = createPartyPlanPut({ ownerId: async () => null, signInPath, writePlan });
  const response = await guest(request(completePlan));
  assert.equal(response.status, 401);
  assert.equal((await response.json()).signIn, signInPath());
  assert.equal(writes, 1);
});
