"use client";
import {useState} from "react";
import {groupKickoff, whatsappDraftUrl, groupInviteUrl} from "./group-chat-links";

export default function GroupChatSetup({partyName,city,start,end,confirmed,invite,onInvite,openNative,signedIn}:{partyName:string;city:string;start:string;end:string;confirmed:number;invite:string;onInvite:(value:string)=>void;openNative:()=>void;signedIn:boolean}) {
  const [platform,setPlatform]=useState<"whatsapp"|"discord">("whatsapp");
  const [draft,setDraft]=useState(invite);
  const [notice,setNotice]=useState("");
  const kickoff=groupKickoff(partyName,city,start,end);
  async function copy(value:string){try{await navigator.clipboard.writeText(value);setNotice("Copied. Paste it in your group chat.");}catch{setNotice("Select and copy the text manually.");}}
  return <section className="rally-content"><header><small>GET THE GROUP TOGETHER</small><h2>One chat for {partyName}.</h2><p>Use the chat your friends already love, or start a private Pep Rally room.</p></header>
    <div className="trip-card"><h3>Use Pep Rally chat</h3><p>Invite confirmed guests, approve members, and keep messages separate from the public itinerary. {confirmed<2?"Confirm at least one other guest first.":""}</p><button type="button" className="primary" disabled={confirmed<2} onClick={openNative}>{signedIn?"Save & open private chat":"Sign in first to use private chat"}</button></div>
    <div className="trip-card"><h3>Use an existing messaging app</h3><div className="rally-actions"><button type="button" aria-pressed={platform==="whatsapp"} onClick={()=>setPlatform("whatsapp")}>WhatsApp</button><button type="button" aria-pressed={platform==="discord"} onClick={()=>setPlatform("discord")}>Discord</button></div>
      <p>{platform==="whatsapp"?"Open WhatsApp, create a new group, select your friends and paste the group name below. Then copy the group invite link if you want it saved here.":"Open Discord, choose Add a Server, Create My Own, and Friends. Name it below, then create an invitation."} Pep Rally cannot create a personal group inside your account automatically.</p>
      <label>Suggested group name<input readOnly value={partyName} onFocus={e=>e.target.select()}/></label><button type="button" onClick={()=>copy(partyName)}>Copy group name</button>
      <div className="rally-actions">{platform==="whatsapp"?<><a href="https://web.whatsapp.com/" target="_blank" rel="noreferrer">Open WhatsApp ↗</a><a href="https://faq.whatsapp.com/3242937609289432/" target="_blank" rel="noreferrer">Group setup help ↗</a></>:<><a href="https://discord.com/app" target="_blank" rel="noreferrer">Open Discord ↗</a><a href="https://support.discord.com/hc/en-us/articles/204849977-How-do-I-create-a-server" target="_blank" rel="noreferrer">Server setup help ↗</a></>}</div>
      <label>Ready-to-send kickoff message<textarea readOnly rows={4} value={kickoff}/></label>
      <div className="rally-actions"><button type="button" onClick={()=>copy(kickoff)}>Copy kickoff message</button>{platform==="whatsapp"&&<a href={whatsappDraftUrl(kickoff)} target="_blank" rel="noreferrer">Choose a WhatsApp chat ↗</a>}</div>
      <label>Private group invite link (optional)<input type="url" placeholder={platform==="whatsapp"?"https://chat.whatsapp.com/…":"https://discord.gg/…"} value={draft} onChange={e=>setDraft(e.target.value)}/></label>
      <div className="rally-actions"><button type="button" onClick={()=>{const url=groupInviteUrl(draft); if(!url){setNotice("Paste a valid WhatsApp or Discord invite link.");return;}onInvite(url);setNotice("Invite saved privately. It is not included in the Trip HQ or PDF.");}}>Save invite privately</button>{invite&&<><a href={invite} target="_blank" rel="noreferrer">Open saved chat ↗</a><button type="button" onClick={()=>copy(invite)}>Copy invite</button><button type="button" onClick={()=>{onInvite("");setDraft("");setNotice("Invite removed from Pep Rally. Revoke it in the chat app if needed.");}}>Remove</button></>}</div>
      <p>Only share invitation links with trusted guests. They can be forwarded; revoke them in the messaging app if necessary.</p>{notice&&<p role="status">{notice}</p>}
    </div>
  </section>;
}
