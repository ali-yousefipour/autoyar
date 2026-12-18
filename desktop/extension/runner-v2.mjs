// AutoYar stage 02: declarative workflow interpreter, no eval or remote code.
const NAME=/^[A-Za-z][A-Za-z0-9_]{0,63}$/;
const forbidden=new Set(['__proto__','prototype','constructor']);
const name=x=>{if(typeof x!=='string'||!NAME.test(x)||forbidden.has(x))throw Error('Invalid variable or tab alias');return x;};
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(o,k)=>Object.hasOwn(o,k);
export function originOf(url){const u=new URL(url);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error('Invalid origin');return u.origin;}
export function pattern(origin){const u=new URL(originOf(origin));return `${u.protocol}//${u.hostname}/*`;}
function exactOrigin(x){if(originOf(x)!==x)throw Error('Use exact origin (no path)');return x;}
function string(x,max=2048){if(typeof x!=='string'||!x.length||x.length>max)throw Error('Invalid string');return x;}
function timeout(x=60000){if(!Number.isInteger(x)||x<250||x>180000)throw Error('Invalid timeout');return x;}
function scalar(x){if(x===null||typeof x==='boolean'||(typeof x==='number'&&Number.isFinite(x))||(typeof x==='string'&&x.length<=16384))return x;throw Error('Expected scalar');}
const BASE64=/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
async function normalizeImageFile(file){
  if(!obj(file)||!['image/jpeg','image/png'].includes(file.mime)||typeof file.base64!=='string'||file.base64.length>7000000||!BASE64.test(file.base64))throw Error('Invalid image');
  let binary;try{binary=atob(file.base64);}catch{throw Error('Invalid image encoding');}
  if(binary.length<=8||binary.length>5*1024*1024)throw Error('Invalid image size');
  const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
  const signature=file.mime==='image/png'?[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v):bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  if(!signature)throw Error('Image signature mismatch');
  if(!globalThis.crypto?.subtle)throw Error('SHA-256 unavailable');
  const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);
  const sha256=[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');
  if(file.sha256!==undefined&&(typeof file.sha256!=='string'||!/^[0-9a-f]{64}$/i.test(file.sha256)||file.sha256.toLowerCase()!==sha256))throw Error('Image SHA-256 mismatch');
  return {mime:file.mime,base64:file.base64,sha256};
}
function ref(x){if(obj(x)&&own(x,'var')){if(Object.keys(x).length!==1)throw Error('Invalid variable reference');return {var:name(x.var)};}if(obj(x)&&own(x,'literal')){if(Object.keys(x).length!==1)throw Error('Invalid literal reference');return {literal:scalar(x.literal)};}return {literal:scalar(x)};}
function booleanRef(x){const value=ref(x);if(own(value,'literal')&&typeof value.literal!=='boolean')throw Error('Expected boolean reference');return value;}
function condition(c){if(!obj(c))throw Error('Condition required');const selector=string(c.selector);if(!['visible','enabled','hidden','textEquals','valueEquals','checkedEquals','imageReady','imageMissing'].includes(c.state))throw Error('Unknown DOM condition');return {selector,state:c.state,...(['textEquals','valueEquals'].includes(c.state)?{value:ref(c.value)}:c.state==='checkedEquals'?{value:booleanRef(c.value)}:{})};}
export function validateWorkflow(w){
  if(!obj(w)||w.version!==2||!obj(w.tabs)||!Array.isArray(w.steps)||!w.steps.length)throw Error('Workflow version 2 required');
  const tabs=Object.create(null);for(const [k,v] of Object.entries(w.tabs)){tabs[name(k)]=exactOrigin(v);}if(!Object.keys(tabs).length||Object.keys(tabs).length>10)throw Error('1–10 tabs required');
  let count=0;
  function steps(xs,depth){if(!Array.isArray(xs)||depth>8)throw Error('Invalid nesting');return xs.map(s=>{
    if(!obj(s)||++count>500)throw Error('Workflow exceeds step limit');
    if(s.kind==='foreach')return {kind:s.kind,source:name(s.source),item:name(s.item),steps:steps(s.steps,depth+1)};
    if(s.kind==='if')return {kind:s.kind,left:name(s.left),equals:ref(s.equals),then:steps(s.then,depth+1),else:steps(s.else??[],depth+1)};
    if(!['wait','extract','extractList','fill','select','check','click','assert','captureImage','uploadImage','saveImage'].includes(s.kind)||!own(tabs,name(s.tab)))throw Error('Unknown action or tab');
    const base={kind:s.kind,tab:s.tab,timeout:timeout(s.timeout)};
    if(['wait','assert'].includes(s.kind))return {...base,condition:condition(s.condition)};
    if(s.kind==='extractList')return {...base,selector:string(s.selector),into:name(s.into),field:s.field==='value'?'value':'text'};
    if(s.kind==='captureImage')return {...base,selector:string(s.selector),into:name(s.into)};
    if(s.kind==='saveImage')return {...base,file:name(s.file)};
    if(s.kind==='uploadImage'){if(!s.post)throw Error('Upload requires explicit postcondition');return {...base,selector:string(s.selector),file:name(s.file),post:condition(s.post)};}
    if(s.kind==='extract')return {...base,selector:string(s.selector),into:name(s.into),field:s.field==='value'?'value':'text'};
    if(s.kind==='fill'||s.kind==='select')return {...base,selector:string(s.selector),value:ref(s.value),...(s.post?{post:condition(s.post)}:{})};
    if(s.kind==='check')return {...base,selector:string(s.selector),checked:booleanRef(s.checked),...(s.post?{post:condition(s.post)}:{})};
    if(!s.post)throw Error('Click requires an explicit postcondition');
    return {...base,selector:string(s.selector),post:condition(s.post)};
  });}
  return {version:2,name:string(w.name,100),tabs,steps:steps(w.steps,0)};
}
function read(scope,k){if(!own(scope,k))throw Error(`Missing variable: ${k}`);return scope[k];}
function resolve(scope,r){return own(r,'var')?scalar(read(scope,r.var)):r.literal;}
function resolveCondition(scope,c){if(!c.value)return c;const value=resolve(scope,c.value);if(c.state==='checkedEquals'){if(typeof value!=='boolean')throw Error('Checkbox condition must be boolean');return {...c,value};}return {...c,value:String(value??'')};}
export class UncertainError extends Error{constructor(path,cause){super(`Action ${path} uncertain; inspect before restarting: ${cause.message}`);this.name='UncertainError';}}
export async function runWorkflow(raw,{inputs={},adapter,journal=async()=>{},signal,onProgress=()=>{},maxOperations=10000}={}){
  const workflow=validateWorkflow(raw);if(!obj(inputs)||!adapter||typeof adapter.execute!=='function')throw Error('Missing inputs or adapter');
  const scope=Object.create(null), files=new Map();
  for(const [k,v] of Object.entries(inputs)){name(k);scope[k]=Array.isArray(v)?v.map(scalar):scalar(v);}
  let operations=0;const abort=()=>{if(signal?.aborted)throw new DOMException('Stopped','AbortError');};
  async function execute(xs,env,prefix){for(let i=0;i<xs.length;i++){
    abort();const s=xs[i],path=`${prefix}${i+1}`;if(++operations>maxOperations)throw Error('Operation budget exceeded');onProgress({path,kind:s.kind,operations});
    if(s.kind==='if'){const branch=read(env,s.left)===resolve(env,s.equals);await execute(branch?s.then:s.else,env,`${path}.${branch?'t':'f'}.`);continue;}
    if(s.kind==='foreach'){const items=read(env,s.source);if(!Array.isArray(items)||items.length>5000)throw Error('Loop requires array, max 5000 items');for(let j=0;j<items.length;j++){abort();if(++operations>maxOperations)throw Error('Operation budget exceeded');files.clear();const child=Object.assign(Object.create(null),env,{[s.item]:items[j]});await execute(s.steps,child,`${path}.${j+1}.`);}continue;}
    const target={alias:s.tab,origin:workflow.tabs[s.tab]};
    const command={kind:s.kind,timeout:s.timeout,...(s.selector?{selector:s.selector}:{}),...(s.field?{field:s.field}:{}),...(s.condition?{condition:resolveCondition(env,s.condition)}:{})};
    if(s.value)command.value=String(resolve(env,s.value)??'');
    if(s.checked){const checked=resolve(env,s.checked);if(typeof checked!=='boolean')throw Error('Checkbox value must be boolean');command.checked=checked;}
    if(['wait','assert','extract','extractList','captureImage'].includes(s.kind)){
      const r=await adapter.execute(target,{...command,kind:s.kind==='assert'?'probe':s.kind},signal);abort();
      if(s.kind==='assert'&&!r.matched)throw Error('Assertion failed');
      if(s.kind==='extract')env[s.into]=scalar(r.value);
      if(s.kind==='extractList'){if(!Array.isArray(r.value)||r.value.length>5000)throw Error('Invalid list');env[s.into]=r.value.map(scalar);}
      if(s.kind==='captureImage')files.set(s.into,await normalizeImageFile(r.file));
      continue;}
    if(s.kind==='saveImage'||s.kind==='uploadImage'){if(!files.has(s.file))throw Error('Missing image');command.file=await normalizeImageFile(files.get(s.file));}
    if(s.kind==='saveImage'){abort();await journal({path,kind:s.kind,phase:'intent'});try{await adapter.execute(target,command,signal);abort();await journal({path,kind:s.kind,phase:'confirmed'});}catch(e){await journal({path,kind:s.kind,phase:'uncertain'});throw new UncertainError(path,e);}continue;}
    const post=s.post?resolveCondition(env,s.post):['fill','select'].includes(s.kind)?{selector:s.selector,state:'valueEquals',value:command.value}:s.kind==='check'?{selector:s.selector,state:'checkedEquals',value:command.checked}:null;
    // Never click if the expected result is already present: stale success indicators are unsafe.
    if(['click','uploadImage'].includes(s.kind)&&(await adapter.execute(target,{kind:'probe',condition:post,timeout:s.timeout},signal)).matched)throw Error('Postcondition already true before click');
    abort();await journal({path,kind:s.kind,phase:'intent'});
    try{await adapter.execute(target,command,signal);abort();await adapter.execute(target,{kind:'wait',condition:post,timeout:s.timeout},signal);abort();await journal({path,kind:s.kind,phase:'confirmed'});}
    catch(e){await journal({path,kind:s.kind,phase:'uncertain'});throw new UncertainError(path,e);}
  }}
  await execute(workflow.steps,scope,'');return {operations};
}
