import {validateWorkflow,originOf,pattern} from './runner-v2.mjs';

const $=id=>document.getElementById(id);
let prepared=null,controller=null,library=[],activeRecording=null;
let undoStack=[],redoStack=[],lastValidSnapshot='',jsonFocusBaseline='',jsonFocusRecorded=false;
const kinds=['wait','assert','fill','select','check','click','extract','extractList','foreach','if','captureImage','uploadImage','saveImage'];
const kindNames={wait:'انتظار شرطی',assert:'بررسی شرط',fill:'پرکردن فیلد',select:'انتخاب گزینه',check:'تغییر وضعیت چک‌باکس',click:'کلیک با تأیید نتیجه',extract:'استخراج مقدار',extractList:'استخراج فهرست',foreach:'تکرار برای هر مورد',if:'شرط متغیر',captureImage:'دریافت تصویر',uploadImage:'بارگذاری تصویر',saveImage:'ذخیرهٔ تصویر'};
const conditionStates=['visible','enabled','hidden','textEquals','valueEquals','checkedEquals','imageReady','imageMissing'];
const stateNames={visible:'قابل مشاهده',enabled:'فعال',hidden:'پنهان',textEquals:'متن برابر است با',valueEquals:'مقدار برابر است با',checkedEquals:'وضعیت چک‌باکس برابر است با',imageReady:'تصویر آماده است',imageMissing:'تصویر موجود نیست'};
const example={version:2,name:'فرایند جدید',tabs:{page:'https://example.test'},steps:[{kind:'wait',tab:'page',condition:{selector:'body',state:'visible'}}]};
const clone=value=>JSON.parse(JSON.stringify(value));
const setStatus=x=>$('status').textContent=x;
const parse=()=>{const raw=JSON.parse($('workflow').value);return validateWorkflow(raw);};
const editorWorkflow=()=>{const raw=JSON.parse($('workflow').value);if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('ساختار گردش‌کار باید یک شیء JSON باشد');return raw;};
const snapshot=()=>JSON.stringify(editorWorkflow());

$('extensionId').textContent=chrome.runtime.id;

function bind(id,fn){$(id).addEventListener('click',()=>Promise.resolve().then(fn).catch(e=>setStatus(e.message)));}
function idle(){if(controller)throw Error('اجرا فعال است');}
async function message(m){const r=await chrome.runtime.sendMessage(m);if(!r?.ok)throw Error(r?.error||'خطای ارتباط');return r;}
async function loadLibrary(){library=(await chrome.storage.local.get('library')).library||[];$('library').replaceChildren(new Option('انتخاب فرایند',''));for(const w of library)$('library').append(new Option(w.name,w.name));}
function showRunJournal(journal){
  if(!journal||typeof journal!=='object')return;
  const label=journal.workflowName||'فرایند';
  const detail=Number.isInteger(journal.operations)?` · ${journal.operations} عملیات`:'';
  if(journal.path)$('progress').textContent=`${journal.path} · ${journal.kind||''}${detail}`;
  if(journal.phase==='running')setStatus(`اجرای پس‌زمینهٔ «${label}» فعال است؛ بستن استودیو آن را متوقف نمی‌کند.${detail}`);
  else if(['intent','uncertain'].includes(journal.phase))setStatus(`اجرای «${label}» نامطمئن است؛ ابتدا وضعیت مقصد را دستی بررسی کنید.${detail}`);
  else if(['completed','failed','stopped'].includes(journal.phase))setStatus(`آخرین اجرا: ${label} · ${journal.phase}${detail}`);
}
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.studioJournal)showRunJournal(changes.studioJournal.newValue);});
async function restoreRunJournal(){const {studioJournal}=await chrome.storage.local.get('studioJournal');showRunJournal(studioJournal);}
const recordingKindNames={click:'کلیک',fill:'فیلد',select:'انتخاب',check:'چک‌باکس'};
function renderRecordingState(recording){
  activeRecording=recording&&Array.isArray(recording.steps)?recording:null;
  const isActive=Boolean(activeRecording&&(activeRecording.tabs||Number.isInteger(activeRecording.tabId)));
  const count=activeRecording?.steps.length||0;
  const aliases=activeRecording?.tabs?Object.values(activeRecording.tabs).map(t=>t.alias):[];
  const state=$('recordingState');state.dataset.state=isActive?'recording':'idle';
  $('recordingSummary').textContent=isActive?`ضبط فعال · ${count} مرحله`:'آمادهٔ ضبط';
  $('recordingDetail').textContent=isActive
    ?`جلسه در مرورگر حفظ شده است${aliases.length?` · تب‌های انتخاب‌شده: ${aliases.join('، ')}`:''}. با بستن Studio ضبط متوقف نمی‌شود.`
    :'یک یا چند تب مجاز را انتخاب کنید و ضبط را شروع کنید.';
  const list=$('recordingSteps');list.replaceChildren();list.hidden=!isActive||!count;
  if(isActive&&count){
    const first=Math.max(0,count-12);
    for(let i=first;i<count;i++){
      const step=activeRecording.steps[i],item=document.createElement('li');
      item.textContent=`${i+1}. ${recordingKindNames[step.kind]||'مرحله'} · ${step.tab||aliases[0]||'تب انتخاب‌شده'}`;list.append(item);
    }
    if(first){const earlier=document.createElement('li');earlier.className='recording-older';earlier.textContent=`${first} مرحلهٔ پیشین در فهرست کامل بازبینی می‌شوند.`;list.prepend(earlier);}
  }
  const selected=$('recordTabs').querySelectorAll('input[type="checkbox"]:checked').length;
  $('scan').disabled=isActive;$('recordGrant').disabled=isActive||!selected;
  $('recordStart').disabled=isActive||!selected;$('recordStop').disabled=!isActive;
  for(const input of $('recordTabs').querySelectorAll('input[type="checkbox"]'))input.disabled=isActive;
}
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area==='session'&&Object.hasOwn(changes,'recording'))renderRecordingState(changes.recording.newValue);
});
async function restoreRecordingState(){const {recording}=await chrome.storage.session.get('recording');renderRecordingState(recording);}
async function nativeCall(command,payload={}){const r=await message({type:'nativeCall',command,payload});return r.result;}
async function refreshDesktop(){const {workflows=[]}=await nativeCall('LIST_WORKFLOWS');if(!Array.isArray(workflows))throw Error('پاسخ فهرست دسکتاپ نامعتبر است');const select=$('desktopLibrary');select.replaceChildren(new Option(workflows.length?'انتخاب فرایند دسکتاپ':'کتابخانه خالی است',''));for(const item of workflows){if(typeof item.id==='string'&&typeof item.name==='string')select.append(new Option(item.name,item.id));}return workflows.length;}
async function checkNative(){try{const {status}=await message({type:'nativeStatus'});$('nativeStatus').textContent='متصل · نسخهٔ پروتکل '+status.protocolVersion+' · '+status.workflowCount+' فرایند دسکتاپ';}catch(e){$('nativeStatus').textContent='قطع · '+e.message+' · شناسهٔ افزونه را در برنامهٔ Windows ثبت کنید.';}}
bind('nativeCheck',checkNative);
bind('desktopRefresh',async()=>{const count=await refreshDesktop();$('nativeStatus').textContent='متصل · '+count+' فرایند دسکتاپ';});
bind('desktopSave',async()=>{idle();const workflow=parse();const item=await nativeCall('IMPORT_WORKFLOW',{workflow});await refreshDesktop();$('desktopLibrary').value=item.id;setStatus('فرایند در کتابخانهٔ دسکتاپ ذخیره شد.');});
bind('desktopLoad',async()=>{idle();const id=$('desktopLibrary').value;if(!id)throw Error('فرایندی از کتابخانهٔ دسکتاپ انتخاب کنید');const {workflow}=await nativeCall('EXPORT_WORKFLOW',{id});setWorkflow(workflow);setStatus('فرایند از کتابخانهٔ دسکتاپ باز شد؛ پیش از اجرا بازبینی کنید.');});

function updateHistoryButtons(){$('undo').disabled=!undoStack.length||Boolean(controller);$('redo').disabled=!redoStack.length||Boolean(controller);}
function rememberUndo(value){undoStack.push(value);if(undoStack.length>100)undoStack.shift();redoStack=[];updateHistoryButtons();}
function setEditorWorkflow(w){let value;try{value=validateWorkflow(w);}catch{value=clone(w);}$('workflow').value=JSON.stringify(value,null,2);prepared=null;lastValidSnapshot=JSON.stringify(value);jsonFocusBaseline='';jsonFocusRecorded=false;renderCanvas();updateHistoryButtons();}
function setWorkflow(w){const safe=validateWorkflow(w);undoStack=[];redoStack=[];setEditorWorkflow(safe);}
function setDraftWorkflow(w,resetHistory=false){if(resetHistory){undoStack=[];redoStack=[];}setEditorWorkflow(w);}
function commitWorkflow(mutator){
  try{
    idle();
    const before=editorWorkflow(),beforeText=JSON.stringify(before),next=clone(before);
    mutator(next);
    let safe;try{safe=validateWorkflow(next);}catch{safe=next;}const afterText=JSON.stringify(safe);
    if(afterText===beforeText)return;
    rememberUndo(beforeText);setDraftWorkflow(safe);
  }catch(e){setStatus(e.message);}
}
function undo(){idle();if(!undoStack.length)return;const now=snapshot(),prior=undoStack.pop();redoStack.push(now);setDraftWorkflow(JSON.parse(prior));setStatus('یک تغییر برگردانده شد.');updateHistoryButtons();}
function redo(){idle();if(!redoStack.length)return;const now=snapshot(),next=redoStack.pop();undoStack.push(now);setDraftWorkflow(JSON.parse(next));setStatus('تغییر دوباره اعمال شد.');updateHistoryButtons();}
bind('undo',undo);bind('redo',redo);
document.addEventListener('keydown',event=>{
  if(!(event.ctrlKey||event.metaKey)||event.altKey)return;
  const key=event.key.toLowerCase(),target=event.target;
  if(target?.matches?.('input,textarea,select,[contenteditable=true]'))return;
  if(key==='z'){event.preventDefault();event.shiftKey?redo():undo();}
  else if(key==='y'){event.preventDefault();redo();}
});

function getAt(root,path){let value=root;for(const key of path)value=value[key];return value;}
function setAt(root,path,value){let parent=root;for(let i=0;i<path.length-1;i++)parent=parent[path[i]];parent[path[path.length-1]]=value;}
function defaultStep(kind,w){
  const tab=Object.keys(w.tabs)[0],base={kind,tab,timeout:60000};
  if(kind==='wait'||kind==='assert')return {...base,condition:{selector:'body',state:'visible'}};
  if(kind==='fill')return {...base,selector:'#field',value:{var:'value'}};
  if(kind==='select')return {...base,selector:'#choice',value:{var:'value'}};
  if(kind==='check')return {...base,selector:'#checked',checked:{var:'enabled'}};
  if(kind==='click')return {...base,selector:'#button',post:{selector:'#status',state:'visible'}};
  if(kind==='extract'||kind==='extractList')return {...base,selector:'#result',into:'result',field:'text'};
  if(kind==='captureImage')return {...base,selector:'img',into:'picture'};
  if(kind==='uploadImage')return {...base,selector:'input[type="file"]',file:'picture',post:{selector:'#status',state:'visible'}};
  if(kind==='saveImage')return {...base,file:'picture'};
  if(kind==='foreach')return {kind,source:'items',item:'item',steps:[]};
  if(kind==='if')return {kind,left:'value',equals:{var:'expected'},then:[],else:[]};
  throw Error('بلوک ناشناخته است');
}
function textControl(parent,label,value,onChange,{dir='',type='text',min,max,step}={}){
  const wrap=document.createElement('label');wrap.className='canvas-field';wrap.append(document.createTextNode(label));
  const input=document.createElement('input');input.type=type;input.value=value??'';if(dir)input.dir=dir;if(min!==undefined)input.min=String(min);if(max!==undefined)input.max=String(max);if(step!==undefined)input.step=String(step);
  input.addEventListener('change',()=>onChange(type==='number'?Number(input.value):input.value));
  wrap.append(input);parent.append(wrap);return input;
}
function selectControl(parent,label,value,options,onChange){
  const wrap=document.createElement('label');wrap.className='canvas-field';wrap.append(document.createTextNode(label));
  const select=document.createElement('select');for(const [key,title] of options)select.append(new Option(title,key));select.value=value;
  select.addEventListener('change',()=>onChange(select.value));wrap.append(select);parent.append(wrap);return select;
}
function referenceEditor(parent,label,path,value,{boolean=false}={}){
  const ref=value&&typeof value==='object'&&Object.hasOwn(value,'var')?{type:'variable',text:value.var}:{type:'literal',text:value?.literal??''};
  const row=document.createElement('div');row.className='canvas-reference';
  const mode=document.createElement('select');mode.setAttribute('aria-label',label+' نوع مقدار');mode.append(new Option('مقدار ثابت','literal'),new Option('متغیر ورودی','variable'));mode.value=ref.type;
  const input=document.createElement('input');input.type='text';input.dir='ltr';input.value=String(ref.text);input.setAttribute('aria-label',label);
  const boolValue=document.createElement('select');boolValue.setAttribute('aria-label',label);boolValue.append(new Option('درست','true'),new Option('نادرست','false'));boolValue.value=ref.text===true?'true':'false';
  const save=()=>commitWorkflow(w=>setAt(w,path,mode.value==='variable'?{var:input.value}:{literal:boolean?boolValue.value==='true':input.value}));
  const sync=()=>{input.hidden=boolean&&mode.value!=='variable';boolValue.hidden=!boolean||mode.value!=='literal';};
  mode.addEventListener('change',()=>{if(mode.value==='variable'&&!input.value)input.value='value';sync();save();});
  input.addEventListener('change',save);boolValue.addEventListener('change',save);
  row.append(mode);if(boolean)row.append(input,boolValue);else row.append(input);const wrap=document.createElement('label');wrap.className='canvas-field';wrap.append(document.createTextNode(label),row);parent.append(wrap);sync();
}
function conditionEditor(parent,stepPath,key,title){
  const conditionPath=stepPath.concat(key),condition=getAt(editorWorkflow(),conditionPath),box=document.createElement('fieldset'),legend=document.createElement('legend');
  legend.textContent=title;box.className='canvas-condition';box.append(legend);
  textControl(box,'انتخابگر',condition.selector,value=>commitWorkflow(w=>setAt(w,conditionPath.concat('selector'),value)),{dir:'ltr'});
  selectControl(box,'شرط',condition.state,conditionStates.map(x=>[x,stateNames[x]]),value=>commitWorkflow(w=>{const c=getAt(w,conditionPath);c.state=value;if(value==='checkedEquals')c.value={literal:false};else if(['textEquals','valueEquals'].includes(value))c.value={literal:''};}));
  if(['textEquals','valueEquals'].includes(condition.state))referenceEditor(box,'مقدار مورد انتظار',conditionPath.concat('value'),condition.value);
  if(condition.state==='checkedEquals')referenceEditor(box,'وضعیت مورد انتظار',conditionPath.concat('value'),condition.value,{boolean:true});
  parent.append(box);
}
function renderFields(card,step,stepPath){
  const fields=document.createElement('div');fields.className='canvas-fields';
  if(step.tab){
    const aliases=Object.keys(editorWorkflow().tabs);
    selectControl(fields,'تب',step.tab,aliases.map(x=>[x,x]),value=>commitWorkflow(w=>setAt(w,stepPath.concat('tab'),value)));
  }
  if(step.timeout!==undefined)textControl(fields,'مهلت (میلی‌ثانیه)',step.timeout,value=>commitWorkflow(w=>setAt(w,stepPath.concat('timeout'),value)),{type:'number',min:250,max:180000,step:250});
  if(step.kind==='wait'||step.kind==='assert')conditionEditor(fields,stepPath,'condition','شرط صفحه');
  if(step.kind==='fill'){
    textControl(fields,'انتخابگر فیلد',step.selector,value=>commitWorkflow(w=>setAt(w,stepPath.concat('selector'),value)),{dir:'ltr'});
    referenceEditor(fields,'مقدار ورودی',stepPath.concat('value'),step.value);
    if(step.post)conditionEditor(fields,stepPath,'post','شرط نتیجه (اختیاری)');
    else{const add=document.createElement('button');add.type='button';add.className='small-action';add.textContent='افزودن شرط نتیجه';add.addEventListener('click',()=>commitWorkflow(w=>{getAt(w,stepPath).post={selector:step.selector,state:'valueEquals',value:clone(step.value)};}));fields.append(add);}
  }
  if(step.kind==='select'||step.kind==='check'){
    textControl(fields,step.kind==='select'?'انتخابگر فهرست':'انتخابگر چک‌باکس',step.selector,value=>commitWorkflow(w=>setAt(w,stepPath.concat('selector'),value)),{dir:'ltr'});
    if(step.kind==='select')referenceEditor(fields,'گزینهٔ مورد انتظار',stepPath.concat('value'),step.value);
    else referenceEditor(fields,'وضعیت مورد انتظار',stepPath.concat('checked'),step.checked,{boolean:true});
    if(step.post)conditionEditor(fields,stepPath,'post','شرط نتیجه (اختیاری)');
    else{const add=document.createElement('button');add.type='button';add.className='small-action';add.textContent='افزودن شرط نتیجه';add.addEventListener('click',()=>commitWorkflow(w=>{const current=getAt(w,stepPath);current.post={selector:current.selector,state:step.kind==='select'?'valueEquals':'checkedEquals',value:clone(step.kind==='select'?current.value:current.checked)};}));fields.append(add);}
  }
  if(step.kind==='click'||step.kind==='uploadImage'){
    textControl(fields,'انتخابگر',step.selector,value=>commitWorkflow(w=>setAt(w,stepPath.concat('selector'),value)),{dir:'ltr'});
    if(step.kind==='click'){
      const help=document.createElement('p');help.className='condition-help';
      help.textContent='شرطی انتخاب کنید که پیش از کلیک برقرار نباشد و پس از موفقیت برقرار شود؛ مثلاً نمایش یک پیامِ یکتا. اگر نتیجه مبهم بماند، کلیک خودکار تکرار نمی‌شود.';
      fields.append(help);conditionEditor(fields,stepPath,'post','شرط تأیید نتیجه');
    }
    else{
      textControl(fields,'نام تصویر',step.file,value=>commitWorkflow(w=>setAt(w,stepPath.concat('file'),value)),{dir:'ltr'});
      conditionEditor(fields,stepPath,'post','شرط تأیید بارگذاری');
    }
  }
  if(step.kind==='extract'||step.kind==='extractList'||step.kind==='captureImage'){
    textControl(fields,'انتخابگر',step.selector,value=>commitWorkflow(w=>setAt(w,stepPath.concat('selector'),value)),{dir:'ltr'});
    textControl(fields,step.kind==='captureImage'?'نام تصویر موقت':'نام متغیر خروجی',step.into,value=>commitWorkflow(w=>setAt(w,stepPath.concat('into'),value)),{dir:'ltr'});
    if(step.kind==='extract'||step.kind==='extractList')selectControl(fields,'دریافت از',step.field||'text',[['text','متن'],['value','مقدار فیلد']],value=>commitWorkflow(w=>setAt(w,stepPath.concat('field'),value)));
  }
  if(step.kind==='saveImage')textControl(fields,'نام تصویر موقت',step.file,value=>commitWorkflow(w=>setAt(w,stepPath.concat('file'),value)),{dir:'ltr'});
  if(step.kind==='foreach'){
    textControl(fields,'نام متغیر آرایه',step.source,value=>commitWorkflow(w=>setAt(w,stepPath.concat('source'),value)),{dir:'ltr'});
    textControl(fields,'نام متغیر هر مورد',step.item,value=>commitWorkflow(w=>setAt(w,stepPath.concat('item'),value)),{dir:'ltr'});
  }
  if(step.kind==='if'){
    textControl(fields,'متغیر برای مقایسه',step.left,value=>commitWorkflow(w=>setAt(w,stepPath.concat('left'),value)),{dir:'ltr'});
    referenceEditor(fields,'برابر با',stepPath.concat('equals'),step.equals);
  }
  card.append(fields);
}
function insertPalette(listPath,kind,index){
  commitWorkflow(w=>{const list=getAt(w,listPath);list.splice(index,0,defaultStep(kind,w));});
}
function renderCanvas(){
  const root=$('steps');root.replaceChildren();
  try{
    const w=editorWorkflow();if(!Array.isArray(w.steps)||!w.tabs||typeof w.tabs!=='object')throw Error('تب‌ها و فهرست مراحل لازم است');
    root.append(renderList(['steps'],w));
    const missing=findIncompleteClicks(w.steps).length,summary=$('workflowReadiness');
    summary.dataset.state=missing?'needs-review':'review';
    summary.textContent=missing?`${missing} کلیک برای بازپخش به شرط نتیجه نیاز دارد؛ مرحله را باز کنید و نتیجهٔ قابل مشاهده را مشخص کنید.`:`${countWorkflowSteps(w.steps)} مرحله در Canvas است. پیش از اجرا، شرط‌ها و ورودی‌ها را بازبینی کنید.`;
  }
  catch(e){root.replaceChildren();const note=document.createElement('p');note.className='canvas-error';note.textContent='ساختار JSON معتبر نیست؛ ابتدا خطا را اصلاح کنید. '+e.message;root.append(note);$('workflowReadiness').dataset.state='invalid';$('workflowReadiness').textContent='پیش‌نویس هنوز قابل اعتبارسنجی نیست.';}
}
function findIncompleteClicks(steps,path=['steps'],found=[]){
  if(!Array.isArray(steps))return found;
  steps.forEach((step,index)=>{
    const current=path.concat(index);
    if(step?.kind==='click'&&(!step.post||typeof step.post.selector!=='string'||!step.post.selector.trim()))found.push(current);
    if(step?.kind==='foreach')findIncompleteClicks(step.steps,current.concat('steps'),found);
    if(step?.kind==='if'){findIncompleteClicks(step.then,current.concat('then'),found);findIncompleteClicks(step.else,current.concat('else'),found);}
  });return found;
}
function countWorkflowSteps(steps){return Array.isArray(steps)?steps.reduce((n,step)=>n+1+(step?.kind==='foreach'?countWorkflowSteps(step.steps):step?.kind==='if'?countWorkflowSteps(step.then)+countWorkflowSteps(step.else):0),0):0;}
function renderToolbox(){
  const root=$('toolbox');root.replaceChildren();
  for(const kind of kinds){
    const button=document.createElement('button');button.type='button';button.className='toolbox-block';button.draggable=true;button.dataset.paletteKind=kind;button.textContent=kindNames[kind];button.title='برای افزودن بکشید یا کلیک کنید';
    button.addEventListener('click',()=>{try{const w=editorWorkflow();insertPalette(['steps'],kind,w.steps.length);}catch(e){setStatus(e.message);}});
    button.addEventListener('dragstart',event=>{event.dataTransfer.setData('application/x-autoyar-kind',kind);event.dataTransfer.setData('text/plain','autoyar-kind:'+kind);event.dataTransfer.effectAllowed='copy';});
    root.append(button);
  }
}
function renderList(listPath,workflow){
  const section=document.createElement('section');section.className='canvas-list';
  section.dataset.listPath=JSON.stringify(listPath);section.setAttribute('role','list');section.setAttribute('aria-label',listPath.length===1?'مراحل اصلی':'مراحل تودرتو');
  const list=getAt(workflow,listPath);
  if(!list.length){const empty=document.createElement('p');empty.className='canvas-empty';empty.textContent='این بخش هنوز بلوکی ندارد؛ بلوکی را از نوار بالا بکشید یا از فهرست زیر بیفزایید.';section.append(empty);}
  list.forEach((step,index)=>{
    const path=listPath.concat(index),card=document.createElement('article');card.className='canvas-step';card.dataset.stepPath=JSON.stringify(path);card.dataset.kind=step.kind;card.dataset.index=String(index);card.setAttribute('role','listitem');
    const heading=document.createElement('div');heading.className='canvas-step-heading';
    const handle=document.createElement('button');handle.type='button';handle.className='drag-handle';handle.draggable=true;handle.dataset.dragPath=JSON.stringify(path);handle.textContent='⠿';handle.title='برای جابه‌جایی بکشید';handle.setAttribute('aria-label','جابجایی بلوک '+(index+1));
    handle.addEventListener('dragstart',event=>{const encoded=JSON.stringify(path);event.dataTransfer.setData('application/x-autoyar-step',encoded);event.dataTransfer.setData('text/plain','autoyar-step:'+encoded);event.dataTransfer.effectAllowed='move';});
    const title=document.createElement('strong');title.textContent=(index+1)+'. '+(kindNames[step.kind]||step.kind);
    const controls=document.createElement('div');controls.className='canvas-controls';
    const up=document.createElement('button');up.type='button';up.className='small-action';up.textContent='بالا';up.disabled=index===0;up.addEventListener('click',()=>commitWorkflow(w=>{const xs=getAt(w,listPath);[xs[index-1],xs[index]]=[xs[index],xs[index-1]];}));
    const down=document.createElement('button');down.type='button';down.className='small-action';down.textContent='پایین';down.disabled=index===list.length-1;down.addEventListener('click',()=>commitWorkflow(w=>{const xs=getAt(w,listPath);[xs[index],xs[index+1]]=[xs[index+1],xs[index]];}));
    const duplicate=document.createElement('button');duplicate.type='button';duplicate.className='small-action';duplicate.textContent='تکثیر';duplicate.addEventListener('click',()=>commitWorkflow(w=>getAt(w,listPath).splice(index+1,0,clone(getAt(w,path)))));
    const remove=document.createElement('button');remove.type='button';remove.className='small-action danger-action';remove.textContent='حذف';remove.disabled=listPath.length===1&&list.length===1;remove.addEventListener('click',()=>commitWorkflow(w=>getAt(w,listPath).splice(index,1)));
    controls.append(up,down,duplicate,remove);
    if(step.kind==='click'&&(!step.post?.selector||!step.post.selector.trim())){
      const badge=document.createElement('span');badge.className='step-status needs-review';badge.textContent='نیازمند شرط نتیجه';
      heading.append(handle,title,badge,controls);
    }else heading.append(handle,title,controls);
    card.append(heading);renderFields(card,step,path);
    if(step.kind==='foreach')card.append(renderList(path.concat('steps'),workflow));
    if(step.kind==='if'){const thenTitle=document.createElement('h4');thenTitle.textContent='اگر برقرار بود';card.append(thenTitle,renderList(path.concat('then'),workflow));const elseTitle=document.createElement('h4');elseTitle.textContent='در غیر این صورت';card.append(elseTitle,renderList(path.concat('else'),workflow));}
    section.append(card);
    card.addEventListener('dragover',event=>{if(event.dataTransfer?.types?.length){event.preventDefault();card.classList.add('drop-before');}});
    card.addEventListener('dragleave',event=>{if(!card.contains(event.relatedTarget))card.classList.remove('drop-before');});
    card.addEventListener('drop',event=>{event.preventDefault();event.stopPropagation();card.classList.remove('drop-before');handleDrop(event,path.slice(0,-1),index,workflow);});
  });
  const addRow=document.createElement('div');addRow.className='canvas-add-row';
  const addKind=document.createElement('select');addKind.setAttribute('aria-label','نوع بلوک برای افزودن');for(const kind of kinds)addKind.append(new Option(kindNames[kind],kind));
  const add=document.createElement('button');add.type='button';add.className='secondary';add.textContent='افزودن به این بخش';add.addEventListener('click',()=>insertPalette(listPath,addKind.value,getAt(editorWorkflow(),listPath).length));addRow.append(addKind,add);section.append(addRow);
  section.addEventListener('dragover',event=>{if(event.dataTransfer?.types?.length){event.preventDefault();section.classList.add('drop-target');}});
  section.addEventListener('dragleave',event=>{if(!section.contains(event.relatedTarget))section.classList.remove('drop-target');});
  section.addEventListener('drop',event=>{event.preventDefault();event.stopPropagation();section.classList.remove('drop-target');handleDrop(event,listPath,list.length,workflow);});
  return section;
}
function handleDrop(event,targetListPath,targetIndex,workflow){
  const transfer=event.dataTransfer;if(!transfer)return;
  const plain=transfer.getData('text/plain');
  const kind=transfer.getData('application/x-autoyar-kind')||(plain.startsWith('autoyar-kind:')?plain.slice(13):'');
  if(kind){if(kinds.includes(kind))insertPalette(targetListPath,kind,targetIndex);return;}
  const encoded=transfer.getData('application/x-autoyar-step')||(plain.startsWith('autoyar-step:')?plain.slice(13):'');
  let sourcePath;try{sourcePath=JSON.parse(encoded);}catch{return;}
  if(!Array.isArray(sourcePath)||sourcePath.length<2)return;
  const sourceListPath=sourcePath.slice(0,-1),sourceIndex=sourcePath[sourcePath.length-1];
  if(JSON.stringify(sourceListPath)!==JSON.stringify(targetListPath)){setStatus('جابجایی بلوک بین شاخه‌ها پشتیبانی نمی‌شود؛ از دکمه‌های بالا و پایین همان فهرست استفاده کنید.');return;}
  if(sourceIndex===targetIndex)return;
  commitWorkflow(w=>{const list=getAt(w,sourceListPath),[item]=list.splice(sourceIndex,1);const index=targetIndex>sourceIndex?targetIndex-1:targetIndex;list.splice(Math.max(0,Math.min(index,list.length)),0,item);});
}

function downloadJSON(data,name){const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);}
$('workflow').addEventListener('focus',()=>{jsonFocusBaseline=lastValidSnapshot;jsonFocusRecorded=false;});
$('workflow').addEventListener('input',()=>{prepared=null;try{const safe=parse(),current=JSON.stringify(safe);if(current!==lastValidSnapshot){if(!jsonFocusRecorded)rememberUndo(jsonFocusBaseline||lastValidSnapshot);lastValidSnapshot=current;}}catch{}});
$('workflow').addEventListener('change',()=>{try{idle();const safe=parse();$('workflow').value=JSON.stringify(safe,null,2);lastValidSnapshot=JSON.stringify(safe);jsonFocusBaseline='';jsonFocusRecorded=false;prepared=null;renderCanvas();}catch(e){setStatus(e.message);renderCanvas();}});
bind('visual',()=>{idle();renderCanvas();});
bind('save',async()=>{idle();const w=parse();library=library.filter(x=>x.name!==w.name);library.push(w);await chrome.storage.local.set({library});await loadLibrary();$('library').value=w.name;setStatus('فرایند ذخیره شد. مقادیر ورودی ذخیره نشده‌اند.');});
bind('restore',()=>{idle();const w=library.find(x=>x.name===$('library').value);if(w)setWorkflow(w);});
bind('remove',async()=>{idle();const n=$('library').value;if(n&&confirm('حذف فرایند؟')){library=library.filter(x=>x.name!==n);await chrome.storage.local.set({library});await loadLibrary();}});
bind('export',()=>downloadJSON(parse(),'autoyar-workflow.json'));
$('import').addEventListener('change',async()=>{try{idle();const f=$('import').files[0];if(!f||f.size>1000000)throw Error('فایل نامعتبر یا بزرگ است');setWorkflow(JSON.parse(await f.text()));setStatus('فرایند وارد شد؛ پیش از اجرا بازبینی کنید.');}catch(e){setStatus(e.message);}finally{$('import').value='';}});
$('csv').addEventListener('change',async()=>{try{idle();const f=$('csv').files[0];if(!f||f.size>1000000)throw Error('فایل نامعتبر');const rows=(await f.text()).replace(/^\uFEFF/,'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(rows.length>5000||rows.some(x=>x.includes(',')||x.includes('"')))throw Error('CSV تک‌ستونه بدون عنوان و نقل‌قول لازم است');const data=JSON.parse($('inputs').value);data.items=rows;$('inputs').value=JSON.stringify(data,null,2);setStatus(rows.length+' رکورد وارد شد (در حافظه).');}catch(e){setStatus(e.message);}finally{$('csv').value='';}});
bind('scan',async()=>{idle();const root=$('recordTabs');root.replaceChildren();for(const t of await chrome.tabs.query({})){let origin;try{origin=originOf(t.url);}catch{continue;}const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.dataset.id=t.id;c.dataset.origin=origin;l.append(c,document.createTextNode(' '+origin+' · Tab '+t.id));root.append(l);}renderRecordingState(activeRecording);});
const checked=()=>[...$('recordTabs').querySelectorAll('input:checked')];
$('recordTabs').addEventListener('change',()=>renderRecordingState(activeRecording));
$('recordGrant').addEventListener('click',()=>{try{idle();const origins=[...new Set(checked().map(c=>pattern(c.dataset.origin)))];if(!origins.length)throw Error('تب انتخاب کنید');chrome.permissions.request({origins}).then(ok=>setStatus(ok?'مجوز داده شد':'مجوز رد شد'),e=>setStatus(e.message));}catch(e){setStatus(e.message);}});
bind('recordStart',async()=>{idle();const ids=Object.fromEntries(checked().map((c,i)=>['tab'+(i+1),Number(c.dataset.id)]));await message({type:'recordStart',ids});await restoreRecordingState();setStatus('ضبط فعال است؛ در تب‌های انتخاب‌شده عملیات انجام دهید.');});
bind('recordStop',async()=>{idle();const {recording:r}=await message({type:'recordStop'});await restoreRecordingState();if(!r?.steps.length)throw Error('مرحله‌ای ضبط نشده؛ نشست پایان یافت و می‌توانید دوباره ضبط کنید.');setDraftWorkflow({version:2,name:'ضبط جدید',tabs:Object.fromEntries(Object.values(r.tabs).map(t=>[t.alias,t.origin])),steps:r.steps},true);setStatus('ضبط پایان یافت. کلیک‌های نیازمند شرط نتیجه در Canvas مشخص شده‌اند.');});
bind('prepare',async()=>{
  idle();prepared=null;$('tabs').replaceChildren();let w;
  try{w=parse();}catch(e){
    let raw;try{raw=editorWorkflow();}catch{throw e;}
    const missing=findIncompleteClicks(raw.steps);
    if(missing.length){
      const cardPath=JSON.stringify(missing[0]),card=[...$('steps').querySelectorAll('.canvas-step')].find(x=>x.dataset.stepPath===cardPath);
      setStatus('این کلیک هنوز شرط نتیجه ندارد. نتیجه‌ای یکتا را مشخص کنید که پیش از کلیک برقرار نباشد.');
      card?.querySelector('.canvas-condition input')?.focus();return;
    }
    throw e;
  }
  const all=await chrome.tabs.query({});for(const [alias,origin] of Object.entries(w.tabs)){const l=document.createElement('label');l.textContent=alias+' — '+origin;const select=document.createElement('select');select.dataset.alias=alias;select.append(new Option('انتخاب تب',''));for(const t of all){try{if(originOf(t.url)!==origin)continue;}catch{continue;}select.append(new Option('Tab '+t.id,String(t.id)));}if(select.options.length===2)select.selectedIndex=1;l.append(select);$('tabs').append(l);}prepared=$('workflow').value;setStatus('ساختار معتبر؛ تب‌ها و مجوزها را تعیین کنید.');
});
$('grant').addEventListener('click',()=>{try{idle();const w=parse();chrome.permissions.request({origins:[...new Set(Object.values(w.tabs).map(pattern))]}).then(ok=>setStatus(ok?'مجوزها دریافت شدند':'مجوز رد شد'),e=>setStatus(e.message));}catch(e){setStatus(e.message);}});
bind('stop',async()=>{await message({type:'workflowStop'});setStatus('توقف به اجرای پس‌زمینه درخواست شد؛ نتیجهٔ عملیات جاری را بررسی کنید.');});
bind('history',async()=>{const h=(await chrome.storage.local.get('history')).history||[];$('report').textContent=h.map(x=>new Date(x.at).toLocaleString('fa-IR')+' · '+x.state+' · '+x.operations+' عملیات').join('\n')||'بدون سابقه';});
bind('clearHistory',async()=>{idle();await chrome.storage.local.remove('history');$('report').textContent='';});
bind('run',async()=>{
  idle();if((await chrome.storage.session.get('recording')).recording)throw Error('ابتدا ضبط را متوقف کنید');const w=parse();if(prepared!==$('workflow').value)throw Error('ابتدا اعتبارسنجی کنید');const inputs=JSON.parse($('inputs').value);const ids=Object.fromEntries([...$('tabs').querySelectorAll('select')].map(s=>[s.dataset.alias,Number(s.value)]));for(const [alias,origin] of Object.entries(w.tabs)){if(!ids[alias]||!await chrome.permissions.contains({origins:[pattern(origin)]}))throw Error('تب و مجوز لازم است');}if(new Set(Object.values(ids)).size!==Object.keys(ids).length)throw Error('برای هر نام تب جداگانه انتخاب کنید');
  let restartReviewed=false;const prev=(await chrome.storage.local.get('studioJournal')).studioJournal;if(prev&&['intent','uncertain','running','confirmed'].includes(prev.phase)){if(!confirm('اجرای قبلی ناتمام یا نامطمئن است. پس از بررسی دستی وضعیت مقصد، شروع از ابتدا را تأیید می‌کنید؟'))return;restartReviewed=true;}
  if(!confirm('فرایند بازبینی شده و مجوز اجرای آن را دارید؟'))return;
  controller=new AbortController();$('run').disabled=true;updateHistoryButtons();
  try{const {result}=await message({type:'workflowRun',workflow:w,inputs,tabs:ids,restartReviewed});setStatus(`پایان؛ ${result.operations} عملیات. اجرا در Service Worker انجام شد.`);$('progress').textContent=result.operations+' عملیات';$('inputs').value='{}';}finally{controller=null;$('run').disabled=false;updateHistoryButtons();}
});

$('workflow').value=JSON.stringify(example,null,2);
lastValidSnapshot=JSON.stringify(validateWorkflow(example));
renderToolbox();renderCanvas();loadLibrary().catch(e=>setStatus(e.message));restoreRunJournal().catch(e=>setStatus(e.message));restoreRecordingState().catch(e=>setStatus(e.message));checkNative();
