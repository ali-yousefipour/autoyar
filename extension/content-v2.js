(()=>{
  if(globalThis.__autoYarV2)return;globalThis.__autoYarV2=true;
  const denied=e=>!!e.closest('input[type=password],input[type=hidden],input[type=file],input[autocomplete*=password],input[autocomplete*=one-time-code],input[autocomplete*=cc-],input[autocomplete*=username]');
  const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible'&&getComputedStyle(e).display!=='none';
  const enabled=e=>visible(e)&&!e.matches(':disabled')&&!e.closest('[inert],[aria-disabled=true],[aria-busy=true]')&&getComputedStyle(e).pointerEvents!=='none';
  const fillableTypes=new Set(['text','search','number','email','tel','url','date','time','datetime-local','month','week','range','color']);
  const inViewport=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;};
  function validImage(b,m){return b.length>8&&b.length<=5*1024*1024&&(m==='image/png'&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v)||m==='image/jpeg'&&b[0]===255&&b[1]===216&&b[2]===255);}
  function unique(selector){const all=document.querySelectorAll(selector);if(all.length>1)throw Error('Ambiguous selector');const e=all[0];if(e&&denied(e))throw Error('Sensitive field prohibited');return e;}
  function match(c){const e=unique(c.selector);if(c.state==='hidden')return !visible(e);if(!visible(e))return false;switch(c.state){case 'visible':return true;case 'enabled':return enabled(e);case 'textEquals':return e.textContent.trim()===c.value;case 'valueEquals':return 'value'in e&&e.value===c.value;case 'checkedEquals':return e instanceof HTMLInputElement&&e.type==='checkbox'&&typeof c.value==='boolean'&&e.checked===c.value;case 'imageMissing':return e instanceof HTMLImageElement&&(!e.getAttribute('src')|| (e.complete&&e.naturalWidth===0));case 'imageReady':return e instanceof HTMLImageElement&&e.complete&&e.naturalWidth>0;default:throw Error('Invalid condition');}}
  const active=new Map();let currentSignal;
  function until(predicate,ms){const signal=currentSignal;return new Promise((resolve,reject)=>{let observer,timer,poll,done=false;function finish(err,value){if(done)return;done=true;observer?.disconnect();clearTimeout(timer);clearInterval(poll);signal?.removeEventListener('abort',abort);err?reject(err):resolve(value);}function abort(){finish(new DOMException('Stopped','AbortError'));}function check(){try{if(signal?.aborted)return abort();const x=predicate();if(x)finish(null,x);}catch(e){finish(e);}}observer=new MutationObserver(check);observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,characterData:true});signal?.addEventListener('abort',abort,{once:true});poll=setInterval(check,250);timer=setTimeout(()=>finish(Error('Condition timed out')),ms);check();});}
  chrome.runtime.onMessage.addListener((m,sender,reply)=>{
    const trustedSender=sender.url===chrome.runtime.getURL('studio.html')||sender.url===chrome.runtime.getURL('worker.mjs');
    if(sender.id!==chrome.runtime.id||!trustedSender)return;
    if(m?.type==='autoYarCancel'){active.get(m.requestId)?.abort();return;}
    if(m?.type!=='autoYarV2'||typeof m.requestId!=='string')return;
    if(active.size){reply({ok:false,error:'Another command is active'});return;}
    const ctrl=new AbortController();active.set(m.requestId,ctrl);currentSignal=ctrl.signal;
    (async()=>{
      if(location.origin!==m.origin)throw Error('Origin changed');const c=m.command;
      if(!Number.isInteger(c.timeout)||c.timeout<250||c.timeout>180000)throw Error('Invalid timeout');
      if(c.kind==='probe')return {matched:match(c.condition)};
      if(c.kind==='wait'){await until(()=>match(c.condition),c.timeout);return {};}
      if(c.kind==='extractList'){const list=await until(()=>{const xs=[...document.querySelectorAll(c.selector)].filter(visible);if(xs.length>5000)throw Error('List too long');return xs.length&&xs;},c.timeout);return {value:list.map(e=>{if(denied(e))throw Error('Sensitive field prohibited');const v=c.field==='value'?e.value:e.textContent.trim();if(typeof v!=='string'||v.length>16384)throw Error('Invalid extracted value');return v;})};}
      if(c.kind==='captureImage'){
        const e=await until(()=>{const x=unique(c.selector);return visible(x)&&x instanceof HTMLImageElement&&x.complete&&x.naturalWidth>0&&x;},c.timeout);
        const u=new URL(e.currentSrc||e.src,location.href);if(u.origin!==location.origin)throw Error('Image must be same-origin');
        const response=await fetch(u.href,{credentials:'same-origin',redirect:'error',signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(c.timeout)])});if(!response.ok)throw Error('Image unavailable');
        const mime=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();if(!['image/jpeg','image/png'].includes(mime))throw Error('Only JPEG and PNG are supported');
        const reader=response.body.getReader();const chunks=[];let n=0;try{while(true){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>5*1024*1024)throw Error('Image exceeds 5 MiB');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
        const bytes=new Uint8Array(n);let pos=0;for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.length;}if(!validImage(bytes,mime))throw Error('Image signature mismatch');let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return {file:{mime,base64:btoa(binary)}};
      }
      if(c.kind==='uploadImage'){
        const e=await until(()=>{const xs=document.querySelectorAll(c.selector);if(xs.length>1)throw Error('Ambiguous upload');const x=xs[0];return x instanceof HTMLInputElement&&x.type==='file'&&!x.disabled&&x;},c.timeout);
        if(ctrl.signal.aborted)throw new DOMException('Stopped','AbortError');const f=c.file;if(!f||typeof f.base64!=='string'||f.base64.length>7000000)throw Error('Invalid image');const bytes=Uint8Array.from(atob(f.base64),x=>x.charCodeAt(0));if(!validImage(bytes,f.mime))throw Error('Image signature mismatch');const dt=new DataTransfer();dt.items.add(new File([bytes], 'autoyar-'+crypto.randomUUID()+(f.mime==='image/png'?'.png':'.jpg'),{type:f.mime}));e.files=dt.files;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return {};
      }
      if(c.kind==='extract'){const e=await until(()=>{const e=unique(c.selector);return visible(e)&&e;},c.timeout);if(c.field==='value'&&!('value'in e))throw Error('No value');const v=c.field==='value'?e.value:e.textContent.trim();if(typeof v!=='string'||v.length>16384)throw Error('Extracted value too large');return {value:v};}
      // No arbitrary script, file selection, or password access.
      const e=await until(()=>{const e=unique(c.selector);return enabled(e)&&e;},c.timeout);
      if(ctrl.signal.aborted)throw new DOMException('Stopped','AbortError');
      if(!inViewport(e))e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
      if(!inViewport(e))throw Error('Element could not be brought into the viewport');
      if(unique(c.selector)!==e||!enabled(e))throw Error('Element changed');
      if(c.kind==='click'){if(!e.matches('button,a,[role=button],input[type=submit],input[type=button]'))throw Error('Unsupported click target');e.click();return {};}
      if(c.kind==='fill'){
        if(!((e instanceof HTMLInputElement&&fillableTypes.has(e.type))||(e instanceof HTMLTextAreaElement))||e.readOnly)throw Error('Unsupported input');
        const proto=e instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,c.value);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return {};
      }
      if(c.kind==='select'){
        if(!(e instanceof HTMLSelectElement)||e.multiple||typeof c.value!=='string')throw Error('Unsupported select');
        const options=[...e.options].filter(o=>o.value===c.value&&!o.disabled&&!(o.parentElement instanceof HTMLOptGroupElement&&o.parentElement.disabled));
        if(options.length!==1)throw Error('Select option must be unique and enabled');
        if(e.value===c.value)return {};e.value=c.value;if(e.value!==c.value)throw Error('Select value was rejected');
        e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return {};
      }
      if(c.kind==='check'){
        if(!(e instanceof HTMLInputElement)||e.type!=='checkbox'||typeof c.checked!=='boolean')throw Error('Unsupported checkbox');
        if(e.checked!==c.checked)e.click();return {};
      }
      throw Error('Unsupported command');
    })().then(r=>{active.delete(m.requestId);currentSignal=null;reply({ok:true,...r});},e=>{active.delete(m.requestId);currentSignal=null;reply({ok:false,error:e.message});});return true;
  });
})();
