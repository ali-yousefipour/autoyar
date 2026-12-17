import {originOf,permissionPattern,validateStep,MAX_STEPS} from "./core.mjs";
chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true}).catch(()=>{});
let chain=Promise.resolve();
async function recording() { return (await chrome.storage.session.get("recording")).recording; }
async function inject(tabId,origin) {
  const t=await chrome.tabs.get(tabId);
  if(originOf(t.url)!==origin || !await chrome.permissions.contains({origins:[permissionPattern(origin)]})) throw Error("دامنه یا مجوز تغییر کرده است");
  await chrome.scripting.executeScript({target:{tabId},files:["content.js"]});
}
chrome.tabs.onUpdated.addListener((id,change)=>{
  if(change.status!=="complete")return;
  chain=chain.catch(()=>{}).then(async()=>{
    const r=await recording();
    if(r?.tabId===id) await inject(id,r.origin);
  }).catch(()=>{});
});
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(!m || !["recordStart","recordStop","recordEvent","inject"].includes(m.type))return;
  chain=chain.catch(()=>{}).then(async()=>{
    const panel=sender.url===chrome.runtime.getURL("panel.html");
    if(m.type==="recordEvent"){
      const r=await recording();
      if(!r || sender.tab?.id!==r.tabId || sender.frameId!==0 || originOf(sender.url)!==r.origin || r.steps.length>=MAX_STEPS)throw Error("ضبط غیرمجاز یا ظرفیت تکمیل شده");
      const step=validateStep({...m.step,...(m.step?.kind==="fill"?{variable:"v"+(r.steps.length+1)}:{})});
      r.steps.push(step);
      await chrome.storage.session.set({recording:r});
      return {ok:true};
    }
    if(!panel)throw Error("درخواست غیرمجاز");
    if(m.type==="recordStart"){
      if(await recording())throw Error("ضبط دیگری فعال است");
      const t=await chrome.tabs.get(m.tabId), origin=originOf(t.url);
      await inject(t.id,origin);
      await chrome.storage.session.set({recording:{tabId:t.id,origin,steps:[]}});
      return {ok:true};
    }
    if(m.type==="recordStop"){
      const r=await recording();
      await chrome.storage.session.remove("recording");
      return {ok:true,recording:r};
    }
    await inject(m.tabId,m.origin);
    return {ok:true};
  }).then(reply,e=>reply({ok:false,error:e.message}));
  return true;
});
