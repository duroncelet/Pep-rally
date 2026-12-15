import { sql } from "drizzle-orm";
import { getDb } from "../../../db";
import { cacheLifetimeMs, discoveryLimit, discoveryPoint, keyForPoint, normalizeMapPlaces, osmAttributionUrl, placeQuery, type MappedPlace } from "../../rally/bachelorette/place-discovery";

export const dynamic = "force-dynamic";
const response = (body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const fallback = "Map lookup isn’t available right now. The local picks and booking links still work.";

export async function POST(request:Request) {
  const url=new URL(request.url);
  if (request.headers.get("origin") !== url.origin || !request.headers.get("content-type")?.startsWith("application/json")) return response({error:"Open place discovery from Pep Rally."},403);
  // Public Overpass is for this bounded private beta only, not a production SLA.
  if(process.env.PEP_RALLY_PLACES_MODE!=="preview" || url.hostname!=="pep-rally-staging.pep-rally-kelly.workers.dev") return response({error:"Map discovery is only available in the private preview."},503);
  try {
    const declaredLength=Number(request.headers.get("content-length")||0);
    if (declaredLength>500) return response({error:"Choose a destination."},413);
    if (!request.body) return response({error:"Choose a destination."},400);
    const reader=request.body.getReader(), decoder=new TextDecoder();
    let raw="",bytes=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>500){await reader.cancel();return response({error:"Choose a destination."},413);}
      raw+=decoder.decode(value,{stream:true});
    }
    raw+=decoder.decode();
    let body:unknown;
    try{body=JSON.parse(raw)}catch{return response({error:"Choose a destination."},400)}
    const point=discoveryPoint(body);
    if(!point)return response({error:"Choose a valid map location."},400);
    const db=getDb(), key=keyForPoint(point), now=Date.now();
    const read=await db.get<{results:string}>(sql`SELECT results FROM pep_place_cache WHERE query_key=${key} AND fetched_at>${now-cacheLifetimeMs}`);
    if(read)return response({places:JSON.parse(read.results) as MappedPlace[],source:osmAttributionUrl});
    const day=new Date(now).toISOString().slice(0,10);
    // Atomic across Worker isolates, including concurrent cache misses.
    const consumed=await db.get<{day:string}>(sql`INSERT INTO pep_place_quota(day,requests) VALUES(${day},1)
      ON CONFLICT(day) DO UPDATE SET requests=requests+1 WHERE requests<${discoveryLimit} RETURNING day`);
    if(!consumed)return response({error:"The preview’s map lookup limit has been reached today. You can still open the booking links."},429);
    const provider=new URL("https://overpass.private.coffee/api/interpreter");
    provider.searchParams.set("data",placeQuery(point));
    const result=await fetch(provider,{
      headers:{"Accept":"application/json","User-Agent":"Pep Rally private planning preview (https://peprally.fun/support)"},
      redirect:"error",signal:AbortSignal.timeout(10500)
    });
    if(!result.ok)return response({error:fallback},502);
    const places=normalizeMapPlaces(await result.json(),point);
    await db.run(sql`INSERT INTO pep_place_cache(query_key,fetched_at,results) VALUES(${key},${now},${JSON.stringify(places)})
      ON CONFLICT(query_key) DO UPDATE SET fetched_at=excluded.fetched_at, results=excluded.results`);
    await db.run(sql`DELETE FROM pep_place_cache WHERE fetched_at<${now-3*cacheLifetimeMs}`);
    await db.run(sql`DELETE FROM pep_place_quota WHERE day<${new Date(now-14*86400000).toISOString().slice(0,10)}`);
    return response({places,source:osmAttributionUrl});
  } catch { return response({error:fallback},502); }
}
