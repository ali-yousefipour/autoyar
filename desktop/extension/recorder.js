(()=>{if(globalThis.__ayRecorder)return;globalThis.__ayRecorder=true;
const deny=e=>e.closest('input[type=password],input[type=hidden],input[type=file],input[autocomplete*=password],input[autocomplete*=one-time-code],input[autocomplete*=cc-],input[autocomplete=username]');
function locator(e){for(const a of ['data-testid','data-test','id','name']){const v=e.getAttribute(a);if(v&&/^[a-zA-Z][\w-]{0,80}$/.test(v)){const s=e.localName+'['+a+'="'+CSS.escape(v)+'"]';if(document.querySelectorAll(s).length===1)return s;}}const path=[];for(let p=e;p;p=p.parentElement){let i=1;for(let s=p.previousElementSibling;s;s=s.previousElementSibling)if(s.localName===p.localName)i++;path.unshift(CSS.escape(p.localName)+':nth-of-type('+i+')');}return path.join(' > ');}
function emit(kind,e){chrome.runtime.sendMessage({type:'recordEvent',step:{kind,selector:locator(e)}}).catch(()=>{});}
document.addEventListener('click',ev=>{if(!ev.isTrusted||!(ev.target instanceof Element))return;const e=ev.target.closest('button,a,[role=button],input[type=submit],input[type=button]');if(e&&!deny(e))emit('click',e);},true);
document.addEventListener('change',ev=>{const e=ev.target;if(ev.isTrusted&&e instanceof Element&&!deny(e)&&(e.matches('input:not([type]),input[type=text],input[type=search],input[type=number],textarea')))emit('fill',e);},true);
})();
