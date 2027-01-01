// Version upload/deploy uses only the existing Worker Editor scope and never
// changes the account's workers.dev subdomain, routes, or custom domains.
import {spawnSync} from "node:child_process";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
const temp=mkdtempSync(join(tmpdir(),"pep-public-"));
const records=join(temp,"wrangler.ndjson");
const binary="./node_modules/.bin/wrangler";
function wrangler(args,env=process.env) {
 const result=spawnSync(binary,args,{stdio:"inherit",env});
 if(result.error||result.status!==0)throw Error("Production version command did not complete successfully.");
}
try {
 wrangler(["versions","upload","--name","pep-rally"],{...process.env,WRANGLER_OUTPUT_FILE_PATH:records});
 const result=readFileSync(records,"utf8").trim().split("\n").map(line=>JSON.parse(line)).findLast(row=>row.type==="version-upload");
 if(!result||result.worker_name!=="pep-rally"||!(/^[a-f0-9-]{36}$/i.test(result.version_id||"")))throw Error("No verified production version ID; do not deploy.");
 wrangler(["versions","deploy",result.version_id+"@100%","--name","pep-rally","--yes"]);
 console.log("Deployed verified production version "+result.version_id);
} finally {rmSync(temp,{recursive:true,force:true});}
