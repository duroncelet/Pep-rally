import { sql } from "drizzle-orm";
import { getDb } from "../../../db";
import { cacheLifetimeMs, discoveryLimit, discoveryMinuteLimit, mapDiscoveryEnabled, discoveryPoint, keyForPoint, normalizeMapPlaces, osmAttributionUrl, placeQuery, type MappedPlace } from "../../rally/bachelorette/place-discovery";

export const dynamic = "force-dynamic";
const response = (body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const fallback = "Map lookup isn’t available right now. The local picks and booking links still work.";

export async function GET(request:Request) {
  return response({enabled:mapDiscoveryEnabled(new URL(request.url),process.env.PEP_RALLY_PLACES_MODE)});
}

export async function POST(request:Request) {
  const url=new URL(request.url);
  if (request.headers.get("origin") !== url.origin || !request.headers.get("content-type")?.startsWith("application/json")) return response({error:"Open place discovery from Pep Rally."},403);
  // No public feature unless explicitly enabled after staging validation.
  if(!mapDiscoveryEnabled(url,process.env.PEP_RALLY_PLACES_MODE)) return response({error:"Map discovery is not enabled on this site."},503);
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
    // Bound both per-minute bursts and daily use across Worker isolates.
    const minute=new Date(now).toISOString().slice(0,16);
    const slot=await db.get<{day:string}>(sql`INSERT INTO pep_place_quota(day,requests) VALUES(${minute},1)
      ON CONFLICT(day) DO UPDATE SET requests=requests+1 WHERE requests<${discoveryMinuteLimit} RETURNING day`);
    if(!slot)return response({error:"Map lookup is busy. Wait a minute or use the direct search links."},429);
    // Atomic across Worker isolates, including concurrent cache misses.
    const consumed=await db.get<{day:string}>(sql`INSERT INTO pep_place_quota(day,requests) VALUES(${day},1)
      ON CONFLICT(day) DO UPDATE SET requests=requests+1 WHERE requests<${discoveryLimit} RETURNING day`);
    if(!consumed)return response({error:"Today’s map lookup limit has been reached. You can still open the booking links."},429);
    const provider=new URL("https://overpass.private.coffee/api/interpreter");
    const result=await fetch(provider,{
      method:"POST",body:new URLSearchParams({data:placeQuery(point)}),
      headers:{"Accept":"application/json","Content-Type":"application/x-www-form-urlencoded","User-Agent":"Pep Rally local planning (https://peprally.fun/support)"},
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
