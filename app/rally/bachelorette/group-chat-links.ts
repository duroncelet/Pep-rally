// Open provider-owned chat flows; never claim these URLs create a group or send a message.
export function groupKickoff(name:string,city:string,start:string,end:string) {
  return "Hey everyone! Welcome to "+name+". We’re planning "+city+(start&&end?" for "+start+" to "+end:"")+". Please confirm whether you can make it, what you’re comfortable spending, and any dietary or accessibility needs privately. We’ll share the itinerary here and decide together before anyone books.";
}
export function whatsappDraftUrl(text:string) { return "https://wa.me/?text="+encodeURIComponent(text); }
export function groupInviteUrl(value:string) {
  try {
    const url=new URL(value.trim());
    if(url.protocol!=="https:"||url.username||url.password||url.port||url.search||url.hash)return "";
    if(url.hostname==="chat.whatsapp.com"&&/^\/[A-Za-z0-9_-]{8,100}\/?$/.test(url.pathname))return url.href;
    if(url.hostname==="discord.gg"&&/^\/[A-Za-z0-9_-]{2,100}\/?$/.test(url.pathname))return url.href;
    if(url.hostname==="discord.com"&&/^\/invite\/[A-Za-z0-9_-]{2,100}\/?$/.test(url.pathname))return url.href;
  } catch {}
  return "";
}
