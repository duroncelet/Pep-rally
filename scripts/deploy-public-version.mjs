// Manual-only release workflow on the approved main SHA. No account-wide routing access.
// Cloudflare may upload successfully then fail to print the optional workers.dev preview
// URL with a single-Worker credential (observed Jan 1, 2027). Verify the exact uploaded
// version through the single Worker API before moving any public traffic.
import {spawnSync} from "node:child_process";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
const worker="pep-rally";
const account="092de6d273ad0a3e49c6c0eda221958f";
const workerApi=`https://api.cloudflare.com/client/v4/accounts/${account}/workers/scripts/${worker}`;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export function uploadedVersion({status,records="",stdout="",stderr=""}) {
 let jsonVersion;
 if(records.trim()) {
   const row=records.trim().split("\n").filter(Boolean).map(line=>JSON.parse(line)).findLast(row=>row.type==="version-upload");
   if(row&&(row.worker_name!==worker||!uuid.test(row.version_id||"")))throw Error("Unexpected machine-readable upload target.");
   if(row)jsonVersion=row.version_id;
 }
 if(status===0){if(!jsonVersion)throw Error("No machine-readable production upload version.");return jsonVersion;}
 // Allow only the known optional post-upload preview-URL permission failure,
 // not bundle, upload, validation, other authentication, or arbitrary errors.
 const output=stdout+"\n"+stderr;
 if(!/Uploaded pep-rally\s+\(/.test(output)||!output.includes(`/accounts/${account}/workers/subdomain)`)||!output.includes("Authentication error [code: 10000]"))throw Error("Production upload did not complete successfully.");
 const matches=Array.from(output.matchAll(/Worker Version ID:\s*([a-f0-9-]{36})/gi),m=>m[1]);
 if(matches.length!==1||!uuid.test(matches[0])||(jsonVersion&&jsonVersion!==matches[0]))throw Error("No exact uploaded version to verify.");
 return matches[0];
}
export async function promoteVerifiedVersion(version,token,fetcher=fetch) {
 if(!uuid.test(version)||!token)throw Error("Missing approved deployment credential or exact version ID.");
 const request=async(path,init={})=>{
   const response=await fetcher(workerApi+path,{...init,headers:{"Authorization":"Bearer "+token,"Accept":"application/json",...(init.body?{"Content-Type":"application/json"}:{})},redirect:"error",signal:AbortSignal.timeout(15000)});
   const data=await response.json();
   if(!response.ok||data.success!==true)throw Error("Scoped Cloudflare version request failed ("+response.status+").");
   return data.result;
 };
 const uploaded=await request("/versions/"+version);
 if(uploaded?.id!==version)throw Error("Cloudflare did not verify the exact public Worker version.");
 const body={strategy:"percentage",versions:[{version_id:version,percentage:100}]};
 let deployment;
 // Do not retry a possibly accepted write. The exact Worker status check is
 // authoritative if the response is lost; otherwise stop for manual review.
 try{deployment=await request("/deployments",{method:"POST",body:JSON.stringify(body)});}catch{}
 const status=await request("/deployments");
 const deployments=status?.deployments??[];
 const latest=deployments[0];
 const isLive=latest?.versions?.length===1&&latest.versions[0].version_id===version&&latest.versions[0].percentage===100;
 if(!isLive||deployment?.id&&latest.id!==deployment.id)throw Error("Public rollout not verified; inspect the Worker deployment history before retrying.");
 return {version,previousVersion:deployments[1]?.versions?.[0]?.version_id??null};
}
async function main(){
 const temp=mkdtempSync(join(tmpdir(),"pep-public-"));
 const records=join(temp,"wrangler.ndjson");
 try {
   const result=spawnSync("./node_modules/.bin/wrangler",["versions","upload","--name",worker],{encoding:"utf8",env:{...process.env,WRANGLER_OUTPUT_FILE_PATH:records},maxBuffer:20*1024*1024});
   if(result.error)throw Error("Production upload process failed.");
   process.stdout.write(result.stdout||"");process.stderr.write(result.stderr||"");
   let machine="";try{machine=readFileSync(records,"utf8");}catch{}
   const version=uploadedVersion({status:result.status,stdout:result.stdout,stderr:result.stderr,records:machine});
   const verified=await promoteVerifiedVersion(version,process.env.CLOUDFLARE_API_TOKEN||"");
   console.log("Deployed verified production version "+verified.version);
   if(verified.previousVersion)console.log("Previous production version "+verified.previousVersion);
 } finally {rmSync(temp,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
