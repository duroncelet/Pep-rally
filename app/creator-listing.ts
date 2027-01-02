export function creatorUrl(value:unknown):string|null {
  if(typeof value!=="string"||value.length>1500)return null;
  try{
    const u=new URL(value.trim());
    if(u.protocol!=="https:"||u.username||u.password||(u.port&&u.port!=="443"))return null;
    const host=u.hostname.toLowerCase().replace(/\.$/,"");
    if(!host.includes(".")||host.endsWith(".local")||host.endsWith(".localhost")||host.endsWith(".internal")||host.includes(":")||/^\d+\.\d+\.\d+\.\d+$/.test(host))return null;
    // Do not publish URLs that appear to contain login credentials or signed access.
    for(const k of u.searchParams.keys())if(/^(token|key|api[_-]?key|password|secret|signature|auth|access[_-]?token|code|x-amz-signature)$/i.test(k))return null;
    return u.href;
  }catch{return null}
}
export type ListingFields={name:string;problem:string;outcome:string;proof:string;sourceUrl:string};
export function validateLiveListing(value:unknown):{ok:true;listing:ListingFields}|{ok:false;error:string}{
  if(!value||typeof value!=="object")return {ok:false,error:"Add the details for your Rally."};
  const raw=value as Partial<ListingFields>;
  const limits={name:100,problem:300,outcome:500,proof:500} as const;
  const result:Record<string,string>={};
  for(const field of Object.keys(limits) as (keyof typeof limits)[]){
    const text=typeof raw[field]==="string"?raw[field]!.trim():"";
    if(!text||text.length>limits[field])return {ok:false,error:`Fill in the ${field==="proof"?"maker story":field} (up to ${limits[field]} characters).`};
    result[field]=text;
  }
  const sourceUrl=creatorUrl(raw.sourceUrl);
  if(!sourceUrl)return {ok:false,error:"Add a public HTTPS app link without a password, private key, or access token."};
  return {ok:true,listing:{name:result.name,problem:result.problem,outcome:result.outcome,proof:result.proof,sourceUrl}};
}
export function canPublishListing(listing:ListingFields):boolean{
  return validateLiveListing(listing).ok&&listing.outcome.trim().length>=40&&listing.proof.trim().length>=20;
}
