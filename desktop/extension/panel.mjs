import {originOf,permissionPattern,validateWorkflow,nextCheckpoint} from "./core.mjs";
const $=id=>document.getElementById(id);
let workflows=[],running=false,stopping=false;
const status=s=>$("status").textContent=s;
const active=async()=>{const [t]=await chrome.tabs.query({active:true,currentWindow:true});if(!t?.id)throw Error("تب فعال پیدا نشد");return t;};
async function message(m){const r=await chrome.runtime.sendMessage(m);if(!r?.ok)throw Error(r?.error||"خطای ارتباط");return r;}
function selected(){return workflows[Number($("workflows").value)];}
function vars(){
  $("vars").replaceChildren();
  for(const s of selected()?.steps||[])if(s.kind==="fill"){
    const label=document.createElement("label");label.textContent="مقدار "+s.variable;
    const input=document.createElement("input");input.type="password";input.autocomplete="off";input.dataset.variable=s.variable;label.append(input);$("vars").append(label);
  }
}
async function load(){
  workflows=(await chrome.storage.local.get("workflows")).workflows||[];
  $("workflows").replaceChildren();
  workflows.forEach((w,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=w.name;$("workflows").append(o);});
  vars();
}
async function grant(origin){if(!await chrome.permissions.request({origins:[permissionPattern(origin)]}))throw Error("مجوز دامنه داده نشد");}
function handle(id,fn){$(id).addEventListener("click",()=>fn().catch(e=>status(e.message)));}
$("workflows").addEventListener("change",vars);
handle("record",async()=>{if(running)throw Error("اجرا فعال است");const t=await active();await grant(originOf(t.url));await message({type:"recordStart",tabId:t.id});status("ضبط شروع شد؛ مقادیر فیلدها ذخیره نمی‌شوند.");});
handle("save",async()=>{if(running)throw Error("اجرا فعال است");const name=$("name").value.trim();if(!name)throw Error("نام لازم است");const {recording:r}=await message({type:"recordStop"});if(!r?.steps.length)throw Error("مرحله‌ای ضبط نشده");const w=validateWorkflow({version:1,name,origin:r.origin,steps:r.steps});workflows.push(w);await chrome.storage.local.set({workflows});await load();status("فرایند ذخیره شد: "+w.steps.length+" مرحله");});
handle("remove",async()=>{if(running||!selected())return;if(!confirm("فرایند حذف شود؟"))return;workflows.splice(Number($("workflows").value),1);await chrome.storage.local.set({workflows});await load();});
handle("stop",async()=>{stopping=true;status("درخواست توقف؛ مرحله در حال اجرا ممکن است تکمیل شود.");});
handle("run",async()=>{
  if(running)return;
  if((await chrome.storage.session.get("recording")).recording)throw Error("ابتدا ضبط را متوقف کنید");
  const w=validateWorkflow(selected());const t=await active();if(originOf(t.url)!==w.origin)throw Error("تب در دامنه فرایند نیست");
  const prior=(await chrome.storage.session.get("checkpoint")).checkpoint;
  if(prior?.phase==="intent"||prior?.phase==="uncertain"){
    if(!confirm("اجرای قبلی نامطمئن است. فقط پس از بررسی دستی وضعیت، شروع مجدد را تأیید کنید."))return;
  }
  await grant(w.origin);
  if(!confirm("اجرای آزمایشی از ابتدا؛ صفحه باید در وضعیت اولیه باشد. ادامه؟"))return;
  const values=Object.fromEntries([...$("vars").querySelectorAll("input")].map(e=>[e.dataset.variable,e.value]));
  const timeout=Math.max(1,Math.min(120,Number($("timeout").value)||60))*1000;
  running=true;stopping=false;$("run").disabled=true;
  try{
    for(let i=0;i<w.steps.length;i++){
      if(stopping){await chrome.storage.session.set({checkpoint:nextCheckpoint(i,"paused")});status("متوقف شد.");return;}
      const s=w.steps[i];
      status("مرحله "+(i+1)+" / "+w.steps.length+"؛ انتظار آمادگی عنصر");
      if(s.kind==="click"&&!confirm("کلیک مرحله "+(i+1)+" مجاز است؟")){status("متوقف شد.");return;}
      await message({type:"inject",tabId:t.id,origin:w.origin});
      await chrome.storage.session.set({checkpoint:nextCheckpoint(i,"intent")});
      try{
        const r=await chrome.tabs.sendMessage(t.id,{type:"executeStep",step:s,origin:w.origin,timeout,value:s.kind==="fill"?values[s.variable]:undefined},{frameId:0});
        if(!r?.ok)throw Error(r?.error||"پاسخ نامطمئن");
        await chrome.storage.session.set({checkpoint:nextCheckpoint(i,"done")});
      }catch(e){await chrome.storage.session.set({checkpoint:nextCheckpoint(i,"uncertain")});throw Error("مرحله "+(i+1)+" نامطمئن؛ بررسی دستی: "+e.message);}
    }
    status("دستورهای DOM اجرا شدند؛ ثبت نهایی در سامانه تأیید نشده است.");
  }finally{running=false;$("run").disabled=false;for(const e of $("vars").querySelectorAll("input"))e.value="";}
});
load().catch(e=>status(e.message));
