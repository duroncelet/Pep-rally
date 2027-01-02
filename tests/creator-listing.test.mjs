import test from 'node:test';
import assert from 'node:assert/strict';
import {creatorUrl,validateLiveListing,canPublishListing} from '../app/creator-listing.ts';
const valid={name:'Dinner planner',problem:'Busy families',outcome:'A menu and a shared shopping list everyone can review.',proof:'I tested the lists with three dinners.',sourceUrl:'https://dinner.example.com/'};
test('free creator links accept public HTTPS and reject secret and unsafe URLs',()=>{
 assert.equal(creatorUrl('https://example.com/test'),'https://example.com/test');
 for(const x of ['http://example.com','javascript:alert(1)','https://user:pass@example.com','https://localhost','https://127.0.0.1','https://a.local','https://example.com/?access_token=abc','https://[::1]','https://site.net:8080'])assert.equal(creatorUrl(x),null,x);
});
test('listing validation preserves accurate user copy and blocks incomplete or oversized forms',()=>{
 assert.deepEqual(validateLiveListing(valid),{ok:true,listing:valid});
 for(const update of [{name:''},{name:'x'.repeat(101)},{problem:123},{sourceUrl:'https://localhost'}])assert.equal(validateLiveListing({...valid,...update}).ok,false);
 assert.equal(canPublishListing(valid),true);assert.equal(canPublishListing({...valid,outcome:'Short'}),false);
});
