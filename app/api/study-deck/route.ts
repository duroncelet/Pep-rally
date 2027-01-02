import { portableStudyHtml, validateStudyDeck } from '../../study-sprint.ts';
type CheckAccess = (slug: string) => Promise<{signedIn:boolean;unlocked:boolean}>;
async function checkPurchase(slug:string){return (await import('../../pdf-access.ts')).purchasedRallyAccess(slug)}
export function createStudyDeckPost(checkAccess:CheckAccess=checkPurchase){
  return async function POST(request:Request){
    if(request.headers.get("origin")!==new URL(request.url).origin)return Response.json({error:"Open Study Sprint first."},{status:403});
    try{
      const access=await checkAccess('study-sprint');
      if(!access.signedIn||!access.unlocked)return Response.json({error:access.signedIn?'Unlock Study Sprint to download your game.':'Sign in to download your game.'},{status:access.signedIn?403:401});
    }catch{return Response.json({error:'We could not check your access. Please retry.'},{status:503})}
    const limit=120000;
    if(Number(request.headers.get('content-length'))>limit)return Response.json({error:'Deck too large.'},{status:413});
    try{
      const reader=request.body?.getReader();if(!reader)throw Error('No deck');
      const decoder=new TextDecoder();let raw='',size=0;
      while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>limit){await reader.cancel();return Response.json({error:'Deck too large.'},{status:413})}raw+=decoder.decode(part.value,{stream:true});}
      raw+=decoder.decode();const deck=validateStudyDeck(JSON.parse(raw));
      if(!deck)return Response.json({error:'Check your card questions and answers.'},{status:422});
      return new Response(portableStudyHtml(deck),{headers:{'Content-Type':'text/html; charset=utf-8','Content-Disposition':'attachment; filename="study-sprint.html"','Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
    }catch{return Response.json({error:'Could not read this deck.'},{status:400});}
  }
}
export const POST=createStudyDeckPost();
