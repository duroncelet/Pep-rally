import assert from "node:assert/strict";
import test from "node:test";
import {uploadedVersion,promoteVerifiedVersion} from "../scripts/deploy-public-version.mjs";
const version="aa64e315-17be-4af7-9043-924d04777332";
const prior="ef380b9f-17be-4af7-9043-924d04777332";
test("accept only exact uploaded Worker version despite the specific post-upload account preview lookup failure",()=>{
 const record=JSON.stringify({type:"version-upload",worker_name:"pep-rally",version_id:version});
 assert.equal(uploadedVersion({status:0,records:record}),version);
 const stdout="Uploaded pep-rally (3.73 sec)\nWorker Version ID: "+version;
 const stderr="A request to the Cloudflare API (/accounts/092de6d273ad0a3e49c6c0eda221958f/workers/subdomain) failed.\nAuthentication error [code: 10000]";
 assert.equal(uploadedVersion({status:1,stdout,stderr}),version);
 assert.throws(()=>uploadedVersion({status:1,stdout:stdout.replace("pep-rally","pep-rally-staging"),stderr}));
 assert.throws(()=>uploadedVersion({status:1,stdout,stderr:"bundle failed"}));
 assert.throws(()=>uploadedVersion({status:1,stdout,stderr,records:JSON.stringify({type:"version-upload",worker_name:"pep-rally",version_id:prior})}));
 assert.throws(()=>uploadedVersion({status:0,records:""}));
});
test("scope version verification, promotion, and live check to one Worker; do not force or modify domain routes",async()=>{
 const calls=[];
 const fetcher=async(url,init)=>{
   calls.push({url,init});
   const result=url.includes("/versions/")?{id:version}:init.method==="POST"?{id:"deployment"}:{deployments:[{id:"deployment",versions:[{version_id:version,percentage:100}]},{versions:[{version_id:prior,percentage:100}]}]};
   return Response.json({success:true,result});
 };
 const got=await promoteVerifiedVersion(version,"fake-owned-token",fetcher);
 assert.equal(got.version,version);assert.equal(got.previousVersion,prior);assert.equal(calls.length,3);
 assert.ok(calls.every(c=>c.url.startsWith("https://api.cloudflare.com/client/v4/accounts/092de6d273ad0a3e49c6c0eda221958f/workers/scripts/pep-rally/")));
 assert.deepEqual(JSON.parse(calls[1].init.body),{strategy:"percentage",versions:[{version_id:version,percentage:100}]});
 const blocked=async()=>Response.json({success:true,result:{id:prior}});
 await assert.rejects(promoteVerifiedVersion(version,"fake",blocked),/exact public Worker version/);
});
