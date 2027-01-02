import { readPlan, reviewSeating } from "../../rally/wedding-seating/seating.ts";
import { cateringCsv, guestLookupHtml, placeCardsHtml } from "../../rally/wedding-seating/export-files.ts";

type Access={signedIn:boolean;unlocked:boolean};
type CheckAccess=(slug:string)=>Promise<Access>;
const MAX_BODY=600_000;
export const dynamic="force-dynamic";
async function checkPurchase(slug:string):Promise<Access>{
  const {purchasedRallyAccess}=await import("../../pdf-access.ts");
  return purchasedRallyAccess(slug);
}
const jsonError=(message:string,status:number)=>Response.json({error:message},{status,headers:{"Cache-Control":"private, no-store"}});
export function createWeddingExportPost(checkAccess:CheckAccess=checkPurchase){
  return async function POST(request:Request){
    if(request.headers.get("origin")!==new URL(request.url).origin)return jsonError("Open your Wedding Seating Rally first.",403);
    try{
      const access=await checkAccess("wedding-seating");
      if(!access.signedIn)return jsonError("Sign in to download this Rally.",401);
      if(!access.unlocked)return jsonError("Purchase Wedding Seating for $10 to download your files.",403);
    }catch{return jsonError("We couldn't verify your access. Try again.",503);}
    if(Number(request.headers.get("content-length")||0)>MAX_BODY)return jsonError("This working plan is too large.",413);
    let body:unknown;
    try{
      const reader=request.body?.getReader();if(!reader)throw new Error("empty");
      const chunks:Uint8Array[]=[];let length=0;
      for(;;){const next=await reader.read();if(next.done)break;length+=next.value.byteLength;if(length>MAX_BODY){await reader.cancel();return jsonError("This working plan is too large.",413);}chunks.push(next.value);}
      const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
      body=JSON.parse(new TextDecoder().decode(bytes));
    }catch{return jsonError("Your seating plan couldn't be read.",400);}
    if(!body||typeof body!=="object"||Array.isArray(body))return jsonError("Send your seating plan and file type.",422);
    const input=body as Record<string,unknown>,format=input.format;
    if(format!=="cards"&&format!=="csv"&&format!=="guest"&&format!=="backup")return jsonError("Choose one of the available wedding files.",422);
    try{
      const plan=readPlan(input.plan);
      const review=reviewSeating(plan);
      if((format==="cards"||format==="guest")&&!review.canFinalize)return jsonError("Resolve seating issues before printing or sharing.",422);
      if(format==="csv"&&!plan.guests.length)return jsonError("Add at least one guest first.",422);
      const artifacts={
        cards:()=>({content:placeCardsHtml(plan),filename:"wedding-place-cards.html",type:"text/html;charset=utf-8"}),
        guest:()=>({content:guestLookupHtml(plan),filename:"wedding-find-your-seat.html",type:"text/html;charset=utf-8"}),
        csv:()=>({content:cateringCsv(plan),filename:"wedding-private-venue-list.csv",type:"text/csv;charset=utf-8"}),
        backup:()=>({content:JSON.stringify(plan,null,2),filename:"wedding-private-working-file.json",type:"application/json;charset=utf-8"})
      };
      const artifact=artifacts[format]();
      return new Response(artifact.content,{headers:{"Content-Type":artifact.type,"Content-Disposition":`attachment; filename="${artifact.filename}"`,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'"}});
    }catch(e){return jsonError(e instanceof Error?e.message:"Check your seating plan and try again.",422);}
  };
}
export const POST=createWeddingExportPost();
