// Only used on the isolated cloud-staging branch. Do not merge into main.
// The existing Cloudflare runtime secret is never included in a build or URL.
type StageEnv={PEP_RALLY_STAGING_ACCESS_KEY_V2?:string;PEP_RALLY_STAGING_LOCKED?:string;PEP_RALLY_COMMERCE_MODE?:string;NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?:string;CLERK_SECRET_KEY?:string};
const hostname="pep-rally-staging.pep-rally-kelly.workers.dev";
const cookieName="pep_rally_stage_session_v2";
const encoder=new TextEncoder();
const lifetime=6*60*60;
function constantEqual(a:string,b:string) {
  if(a.length!==b.length)return false;
  let different=0;
  for(let i=0;i<a.length;i++)different|=a.charCodeAt(i)^b.charCodeAt(i);
  return different===0;
}
async function signature(key:string,value:string) {
  const secret=await crypto.subtle.importKey("raw",encoder.encode(key),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",secret,encoder.encode(value)))).map(x=>x.toString(16).padStart(2,"0")).join("");
}
const securityHeaders={"cache-control":"no-store, private","x-robots-tag":"noindex, nofollow","referrer-policy":"no-referrer","x-content-type-options":"nosniff"};
function error(message:string,status:number) {return new Response(message,{status,headers:{...securityHeaders,"content-type":"text/plain; charset=utf-8"}});}
function page(status=401) {
  // A no-referrer policy on the HTML login page can make a same-origin form POST
  // carry Origin: null. Keep same-origin referrers on this form only so the
  // unlock endpoint can continue to require the exact HTTPS origin.
  return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pep Rally private preview</title><style>body{background:#fbf7ee;color:#22243b;font:17px system-ui;padding:24px}main{max-width:420px;margin:10vh auto;background:white;border:2px solid #22243b;border-radius:18px;padding:24px}input,button{font:inherit;width:100%;box-sizing:border-box;padding:12px;margin:10px 0}button{background:#ffc9bb;border:2px solid #22243b;border-radius:10px}</style></head><body><main><small>PEP RALLY · PRIVATE STAGING</small><h1>Preview access</h1><p>Enter the existing staging access key. This is separate from your Pep Rally account.</p><form method="post" action="/_staging/unlock"><label>Staging access key<input name="key" type="password" required autocomplete="off" maxlength="64"></label><button type="submit">Open private preview</button></form></main></body></html>',{status,headers:{...securityHeaders,"content-type":"text/html; charset=utf-8","referrer-policy":"same-origin","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}});
}
export async function stagingGate(request:Request,env:StageEnv,now=Date.now()):Promise<Response|null> {
  const url=new URL(request.url);
  if(url.protocol!=="https:"||url.hostname!==hostname)return error("Private staging host required.",404);
  const key=env.PEP_RALLY_STAGING_ACCESS_KEY_V2||"";
  if(env.PEP_RALLY_STAGING_LOCKED!=="false"||!/^[a-f0-9]{64}$/.test(key)||env.PEP_RALLY_COMMERCE_MODE!=="off")return error("Pep Rally staging is locked while access is being configured.",503);
  // Ensure no production Clerk credentials are accidentally attached to staging.
  if(env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY&&!env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.startsWith("pk_test_")||env.CLERK_SECRET_KEY&&!env.CLERK_SECRET_KEY.startsWith("sk_test_"))return error("Staging must use development account keys.",503);
  const time=Math.floor(now/1000);
  if(url.pathname==="/_staging/unlock") {
    if(request.method!=="POST"||request.headers.get("origin")!==url.origin)return error("Open the private preview to unlock.",403);
    if(!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||Number(request.headers.get("content-length")||0)>512)return error("Invalid access request.",400);
    const reader=request.body?.getReader();if(!reader)return error("Missing access key.",400);
    let text="",length=0;const decoder=new TextDecoder();
    while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>512){await reader.cancel();return error("Invalid access request.",400);}text+=decoder.decode(value,{stream:true});}
    text+=decoder.decode();
    const candidate=new URLSearchParams(text).get("key")||"";
    if(!constantEqual(candidate,key))return page();
    const expiry=String(time+lifetime);
    const value=expiry+"."+await signature(key,expiry);
    return new Response(null,{status:303,headers:{...securityHeaders,location:"/rally/bachelorette","set-cookie":cookieName+"="+value+"; Max-Age="+lifetime+"; Path=/; Secure; HttpOnly; SameSite=Lax"}});
  }
  const token=(request.headers.get("cookie")||"").split(";").map(s=>s.trim()).find(s=>s.startsWith(cookieName+"="))?.slice(cookieName.length+1)||"";
  const [expires,mac,extra]=token.split(".");
  if(!extra&&/^\d{10}$/.test(expires||"")&&/^[a-f0-9]{64}$/.test(mac||"")&&Number(expires)>time&&Number(expires)<=time+lifetime&&constantEqual(mac,await signature(key,expires)))return null;
  if(request.method==="GET"&&request.headers.get("accept")?.includes("text/html"))return page();
  return error("Private staging access required.",401);
}
export function privateResponse(response:Response) {
  const headers=new Headers(response.headers);for(const [name,value] of Object.entries(securityHeaders))headers.set(name,value);
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
