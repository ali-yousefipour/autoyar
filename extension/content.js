(()=>{
  if(globalThis.__autoYarInstalled)return;
  globalThis.__autoYarInstalled=true;
  const fingerprint=e=>({tag:e.localName,type:e.getAttribute("type")||"",role:e.getAttribute("role")||""});
  const sensitive=e=>e.matches("input[type=password],input[type=hidden],input[type=file],input[type=email],input[type=tel]") || /password|credit|cc-|one-time-code|webauthn|username/i.test(e.autocomplete||"");
  const textInput=e=>e instanceof HTMLTextAreaElement || (e instanceof HTMLInputElement && ["text","search","number"].includes(e.type));
  function locator(e){
    const path=[];
    while(e && e.nodeType===1){
      let n=1;for(let p=e.previousElementSibling;p;p=p.previousElementSibling)if(p.localName===e.localName)n++;
      path.unshift(CSS.escape(e.localName)+":nth-of-type("+n+")");e=e.parentElement;
    }
    return path.join(" > ");
  }
  function send(kind,e){
    chrome.runtime.sendMessage({type:"recordEvent",step:{kind,selector:locator(e),fingerprint:fingerprint(e)}}).catch(()=>{});
  }
  document.addEventListener("click",e=>{
    if(!e.isTrusted)return;
    const target=e.target instanceof Element?e.target.closest("button,a,[role=button],input[type=submit],input[type=button]"):null;
    if(target&&!sensitive(target))send("click",target);
  },true);
  document.addEventListener("change",e=>{
    const t=e.target;
    if(e.isTrusted&&t instanceof Element&&textInput(t)&&!sensitive(t))send("fill",t);
  },true);
  function ready(step){
    const all=document.querySelectorAll(step.selector);
    if(all.length!==1)return null;
    const e=all[0], f=fingerprint(e);
    if(Object.keys(f).some(k=>f[k]!==step.fingerprint[k]))throw Error("ساختار عنصر تغییر کرده است");
    if(sensitive(e)||e.closest("[inert],[aria-disabled=true],[aria-busy=true]")||e.matches(":disabled")||!e.getClientRects().length)return null;
    const s=getComputedStyle(e);
    if(s.visibility!=="visible"||s.display==="none"||s.pointerEvents==="none")return null;
    if(step.kind==="fill"&&(!textInput(e)||e.readOnly))return null;
    return e;
  }
  function wait(step,timeout){
    return new Promise((resolve,reject)=>{
      let observer,timer,poll,finished=false;
      function finish(err,e){if(finished)return;finished=true;observer?.disconnect();clearTimeout(timer);clearInterval(poll);err?reject(err):resolve(e);}
      function check(){try{const e=ready(step);if(e)finish(null,e);}catch(e){finish(e);}}
      observer=new MutationObserver(check);observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true});
      poll=setInterval(check,250);timer=setTimeout(()=>finish(Error("مهلت انتظار تمام شد")),timeout);check();
    });
  }
  chrome.runtime.onMessage.addListener((m,sender,reply)=>{
    if(sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL("panel.html")||m?.type!=="executeStep")return;
    (async()=>{
      if(location.origin!==m.origin)throw Error("دامنه تغییر کرده");
      const e=await wait(m.step,m.timeout);
      if(ready(m.step)!==e)throw Error("عنصر تغییر کرده");
      if(m.step.kind==="click"){e.click();return;}
      if(m.step.kind==="fill"){
        const proto=e instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto,"value").set.call(e,String(m.value??""));
        e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return;
      }
      throw Error("دستور نامعتبر");
    })().then(()=>reply({ok:true}),e=>reply({ok:false,error:e.message}));
    return true;
  });
})();
