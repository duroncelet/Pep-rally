import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
test("signed-in customers can sign out without calling Clerk hooks outside its provider",()=>{
 const layout=source("../app/layout.tsx");
 const nav=source("../app/AccountNavigation.tsx");
 assert.match(layout,/<ClerkProvider><AccountNavigationProvider configured>/);
 assert.match(layout,/<AccountNavigationProvider configured=\{false\}>/);
 assert.match(nav,/configured\?<ConnectedAccountAction/);
 assert.match(nav,/if\(isSignedIn\)return <SignOutButton redirectUrl="\/"/);
 assert.match(source("../app/page.tsx"),/<AccountAction showSignup\/>/);
 assert.match(source("../app/library/page.tsx"),/<AccountAction\/>/);
});
