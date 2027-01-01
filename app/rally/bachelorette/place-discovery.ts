export const osmAttributionUrl = "https://www.openstreetmap.org/copyright";
export const discoveryLimit = 18;
export const discoveryMinuteLimit = 2;
export const osmProviderPolicy = "https://overpass.private.coffee/#privacy-policy";
export function mapDiscoveryEnabled(url:URL,mode:string|undefined){
  return url.protocol==="https:"&&((mode==="preview"&&url.hostname==="pep-rally-staging.pep-rally-kelly.workers.dev")||(mode==="beta"&&["peprally.fun","www.peprally.fun"].includes(url.hostname)));
}
export const cacheLifetimeMs = 72 * 60 * 60 * 1000;
export const placeKinds = ["stay", "food", "nightlife", "activity"] as const;
export type PlaceKind = typeof placeKinds[number];
export type MappedPlace = {title: string; url: string; mapSearch: string; kind: string; distanceMiles: number};
export type DiscoveryPoint = {lat:number;lon:number;kind:PlaceKind};
const allowedKinds:Record<PlaceKind,string[]>={stay:["hotel","motel","guest_house","hostel","apartment"],food:["restaurant","cafe"],nightlife:["bar","pub"],activity:["museum","gallery","attraction"]};
const tag = {
  stay:'["tourism"~"^(hotel|motel|guest_house|hostel|apartment)$"]',
  food:'["amenity"~"^(restaurant|cafe)$"]',
  nightlife:'["amenity"~"^(bar|pub)$"]',
  activity:'["tourism"~"^(museum|gallery|attraction)$"]',
} as const;

export function discoveryPoint(body:unknown):DiscoveryPoint|null {
  if (!body || typeof body!=="object") return null;
  const {lat,lon,kind}=body as Record<string,unknown>;
  if(typeof lat!=="number" || !Number.isFinite(lat) || Math.abs(lat)>90 || typeof lon!=="number" || !Number.isFinite(lon) || Math.abs(lon)>180 || !placeKinds.includes(kind as PlaceKind))return null;
  // Keep location coarse before it is shared with the data provider.
  return {lat:Number(lat.toFixed(2)),lon:Number(lon.toFixed(2)),kind:kind as PlaceKind};
}
export function placeQuery(point:DiscoveryPoint) {
  return `[out:json][timeout:10];nwr${tag[point.kind]}["name"](around:2200,${point.lat},${point.lon});out center 40;`;
}
export function keyForPoint(point:DiscoveryPoint) {
  return `${point.kind}:${point.lat.toFixed(2)}:${point.lon.toFixed(2)}`;
}
export function normalizeMapPlaces(raw:unknown, point:DiscoveryPoint):MappedPlace[] {
  if(!raw || typeof raw!=="object")return [];
  const elements=(raw as {elements?:unknown}).elements;
  if(!Array.isArray(elements))return [];
  const list:MappedPlace[]=[];
  const seen=new Set<string>();
  const rad=Math.PI/180;
  for (const item of elements.slice(0,40)) {
    const type=item?.type, id=item?.id, title=typeof item?.tags?.name==="string"?item.tags.name.trim():"";
    const la=item?.lat??item?.center?.lat, lo=item?.lon??item?.center?.lon;
    if(!["node","way","relation"].includes(type) || !Number.isSafeInteger(id) || id<=0 || !title || title.length>100 || !Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la)>90 || Math.abs(lo)>180)continue;
    const clean=title.toLocaleLowerCase();
    if(seen.has(clean))continue;
    const a=Math.sin((la-point.lat)*rad/2)**2+Math.cos(point.lat*rad)*Math.cos(la*rad)*Math.sin((lo-point.lon)*rad/2)**2;
    const miles=3958.8*2*Math.asin(Math.min(1,Math.sqrt(a)));
    if(miles>1.6)continue;
    const url="https://www.openstreetmap.org/"+type+"/"+id;
    const maps=new URL("https://www.google.com/maps/search/");
    maps.searchParams.set("api","1"); maps.searchParams.set("query",title+" "+la.toFixed(4)+","+lo.toFixed(4));
    const label=item.tags.amenity??item.tags.tourism??"place";
    if(typeof label!=="string"||!allowedKinds[point.kind].includes(label))continue;
    seen.add(clean);
    list.push({title,url,mapSearch:maps.href,kind:typeof label==="string"&&/^[a-z_]{2,20}$/.test(label)?label.replaceAll("_"," "):"place",distanceMiles:Math.round(miles*10)/10});
  }
  return list.sort((a,b)=>a.distanceMiles-b.distanceMiles||a.title.localeCompare(b.title)).slice(0,6);
}
