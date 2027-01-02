"use client";
import {useState} from "react";
import {groupKickoff, whatsappDraftUrl, groupInviteUrl} from "./group-chat-links";

export default function GroupChatSetup({partyName,city,start,end,confirmed,invite,onInvite,openNative,signedIn}:{partyName:string;city:string;start:string;end:string;confirmed:number;invite:string;onInvite:(value:string)=>void;openNative:()=>void;signedIn:boolean}) {
  const [platform,setPlatform]=useState<"whatsapp"|"discord">("whatsapp");
  const [draft,setDraft]=useState(invite);
  const [notice,setNotice]=useState("");
  const kickoff=groupKickoff(partyName,city,start,end);
  async function copy(value:string){try{await navigator.clipboard.writeText(value);setNotice("Copied. Paste it in your group chat.");}catch{setNotice("Select and copy the text manually.");}}
  return <section className="rally-content"><header><small>GROUP CHAT</small><h2>Get everyone in the chat.</h2><p>Start a private chat here, or use WhatsApp or Discord if your group already has one.</p></header>
    <div className="trip-card"><h3>Start a private chat</h3><p>Invite your friends. Only people you approve can read the messages, and the itinerary link can't open the chat. {confirmed<2?"Confirm at least one other guest first.":""}</p><button type="button" className="primary" disabled={confirmed<2} onClick={openNative}>{signedIn?"Save & open private chat":"Sign in first to use private chat"}</button></div>
    <div className="trip-card"><h3>Already have a group chat?</h3><div className="rally-actions"><button type="button" aria-pressed={platform==="whatsapp"} onClick={()=>setPlatform("whatsapp")}>WhatsApp</button><button type="button" aria-pressed={platform==="discord"} onClick={()=>setPlatform("discord")}>Discord</button></div>
      <p>{platform==="whatsapp"?"Create a WhatsApp group and use the name below. Paste your invite link here so you can find it later.":"Create a Discord server for friends, then use the name below and copy the invite link."} You'll need to create the group in the other app yourself.</p>
      <label>Suggested group name<input readOnly value={partyName} onFocus={e=>e.target.select()}/></label><button type="button" onClick={()=>copy(partyName)}>Copy group name</button>
      <div className="rally-actions">{platform==="whatsapp"?<><a href="https://web.whatsapp.com/" target="_blank" rel="noreferrer">Open WhatsApp ↗</a><a href="https://faq.whatsapp.com/3242937609289432/" target="_blank" rel="noreferrer">Group setup help ↗</a></>:<><a href="https://discord.com/app" target="_blank" rel="noreferrer">Open Discord ↗</a><a href="https://support.discord.com/hc/en-us/articles/204849977-How-do-I-create-a-server" target="_blank" rel="noreferrer">Server setup help ↗</a></>}</div>
      <label>Message to get the chat started<textarea readOnly rows={4} value={kickoff}/></label>
      <div className="rally-actions"><button type="button" onClick={()=>copy(kickoff)}>Copy message</button>{platform==="whatsapp"&&<a href={whatsappDraftUrl(kickoff)} target="_blank" rel="noreferrer">Choose a WhatsApp chat ↗</a>}</div>
      <label>Private group invite link (optional)<input type="url" placeholder={platform==="whatsapp"?"https://chat.whatsapp.com/…":"https://discord.gg/…"} value={draft} onChange={e=>setDraft(e.target.value)}/></label>
      <div className="rally-actions"><button type="button" onClick={()=>{const url=groupInviteUrl(draft); if(!url){setNotice("Paste a valid WhatsApp or Discord invite link.");return;}onInvite(url);setNotice("Invite saved privately. It is not included in the Trip HQ or PDF.");}}>Save private invite</button>{invite&&<><a href={invite} target="_blank" rel="noreferrer">Open saved chat ↗</a><button type="button" onClick={()=>copy(invite)}>Copy invite</button><button type="button" onClick={()=>{onInvite("");setDraft("");setNotice("Invite removed from Pep Rally. Revoke it in the chat app if needed.");}}>Remove</button></>}</div>
      <p>Only share invitation links with trusted guests. They can be forwarded; revoke them in the messaging app if necessary.</p>{notice&&<p role="status">{notice}</p>}
    </div>
  </section>;
}
