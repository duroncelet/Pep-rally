import test from "node:test";
import assert from "node:assert/strict";
import {stagingGate} from "../worker/staging-gate.ts";
const base="https://pep-rally-staging.pep-rally-kelly.workers.dev";
const key="a".repeat(64);const env={PEP_RALLY_STAGING_ACCESS_KEY_V2:key,PEP_RALLY_STAGING_LOCKED:"false",PEP_RALLY_COMMERCE_MODE:"off",NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_test_fake",CLERK_SECRET_KEY:"sk_test_fake"};
const now=1800000000000;
const request=(path,init={})=>new Request(base+path,init);
test("staging gates HTML, API and assets, fails closed with its secret missing, production credentials or wrong host",async()=>{
 for(const path of ["/","/api/party-hub","/_next/static/anything.js","/downloads/Pep-Rally-Source.zip"]){const res=await stagingGate(request(path,{headers:{accept:"text/html"}}),env,now);assert.equal(res.status,401);assert.equal(res.headers.get("cache-control"),"no-store, private");}
 assert.equal((await stagingGate(request("/"),{},now)).status,503);
 assert.equal((await stagingGate(request("/"),{...env,CLERK_SECRET_KEY:"sk_live_bad"},now)).status,503);
 assert.equal((await stagingGate(new Request("https://peprally.fun/"),env,now)).status,404);
 assert.equal((await stagingGate(request("/"),{...env,PEP_RALLY_STAGING_LOCKED:"true"},now)).status,503);
});
test("only the existing secret unlocks a short-lived HttpOnly cookie; expired and tampered tokens fail",async()=>{
 const unlock=(provided,origin=base)=>request("/_staging/unlock",{method:"POST",headers:{origin,"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({key:provided})});
 assert.equal((await stagingGate(unlock("b".repeat(64)),env,now)).status,401);
 assert.equal((await stagingGate(unlock(key,"https://evil.example"),env,now)).status,403);
 assert.equal((await stagingGate(unlock(key,"null"),env,now)).status,403);
 const login=await stagingGate(request("/rally/bachelorette",{headers:{accept:"text/html"}}),env,now);
 assert.equal(login.headers.get("referrer-policy"),"same-origin");
 assert.match(await login.text(),/method="post" action="\/_staging\/unlock"/);
 const r=await stagingGate(unlock(key),env,now);assert.equal(r.status,303);
 const cookie=r.headers.get("set-cookie");assert.match(cookie,/Secure; HttpOnly; SameSite=Lax/);assert.ok(!cookie.includes(key));
 const session=cookie.split(";")[0];assert.equal(await stagingGate(request("/api/party-hub",{headers:{cookie:session}}),env,now),null);
 assert.equal((await stagingGate(request("/api/party-hub",{headers:{cookie:session+"x"}}),env,now)).status,401);
 assert.equal((await stagingGate(request("/api/party-hub",{headers:{cookie:session}}),env,now+7*60*60*1000)).status,401);
});
