import json, os, pathlib, shutil, tempfile, threading, functools, http.server, sys
from playwright.sync_api import expect, sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
def chromium_executable():
    configured=os.environ.get('CHROMIUM_PATH')
    if configured:return configured
    configured_root=os.environ.get('PLAYWRIGHT_BROWSERS_PATH')
    if os.name=='nt':
        root=pathlib.Path(configured_root) if configured_root else pathlib.Path(os.environ.get('LOCALAPPDATA',pathlib.Path.home()/'AppData'/'Local'))/'ms-playwright'
        candidates=[*root.glob('chromium-*/chrome-win/chrome.exe'),*root.glob('chromium-*/chrome-win64/chrome.exe')]
    elif sys.platform.startswith('linux'):
        root=pathlib.Path(configured_root) if configured_root else pathlib.Path.home()/'.cache'/'ms-playwright'
        candidates=[*root.glob('chromium-*/chrome-linux/chrome'),*root.glob('chromium-*/chrome-linux64/chrome')]
    elif sys.platform=='darwin':
        root=pathlib.Path(configured_root) if configured_root else pathlib.Path.home()/'Library'/'Caches'/'ms-playwright'
        candidates=list(root.glob('chromium-*/chrome-mac/Chromium.app/Contents/MacOS/Chromium'))
    else:
        candidates=[]
    if candidates:
        def revision(path):
            for part in path.parts:
                if part.startswith('chromium-'):
                    try:return int(part.split('-')[-1])
                    except ValueError:return 0
            return 0
        return str(max(candidates,key=revision))
    return None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),functools.partial(Quiet,directory=str(ROOT/'fixtures')))
threading.Thread(target=server.serve_forever,daemon=True).start()
desktop_server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'desktop'/'frontend')))
threading.Thread(target=desktop_server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p, tempfile.TemporaryDirectory() as profile:
        ext=str(pathlib.Path(profile)/'extension')
        shutil.copytree(ROOT/'extension',ext)
        manifest_path=pathlib.Path(ext)/'manifest.json'
        manifest=json.loads(manifest_path.read_text(encoding='utf-8'))
        manifest['host_permissions']=['http://localhost/*','http://127.0.0.1/*']
        manifest.pop('optional_host_permissions',None)
        manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
        ctx=p.chromium.launch_persistent_context(profile, executable_path=chromium_executable(), headless=True, ignore_default_args=['--disable-extensions'], args=['--no-sandbox','--disable-extensions-except='+ext,'--load-extension='+ext])
        try:
            worker=ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker',timeout=15000)
            eid=worker.url.split('/')[2]; print('Extension loaded:',eid,flush=True)
            source=ctx.new_page();source.goto('http://localhost:8765/photo-source.html');dest=ctx.new_page();dest.goto('http://127.0.0.1:8765/photo-destination.html');panel=ctx.new_page();panel.set_viewport_size({'width':440,'height':920});panel.goto('chrome-extension://'+eid+'/studio.html')
            panel.on('dialog',lambda d:d.accept());panel.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
            assert panel.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth')
            assert panel.evaluate('async()=>{await document.fonts.ready;return document.fonts.check(\'14px "AutoYar Vazirmatn"\')}')
            panel.set_viewport_size({'width':390,'height':844});assert panel.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth')
            panel.set_viewport_size({'width':440,'height':920})
            expect(panel.get_by_role('navigation',name='بخش‌های استودیو')).to_be_visible()
            canvas=panel.locator('#steps > .canvas-list > .canvas-step')
            panel.evaluate("""()=>{const source=document.querySelector('[data-palette-kind=\"fill\"]'),target=document.querySelector('#steps > .canvas-list'),transfer=new DataTransfer();source.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:transfer}));target.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:transfer}));target.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:transfer}));source.dispatchEvent(new DragEvent('dragend',{bubbles:true,dataTransfer:transfer}))}""")
            expect(canvas).to_have_count(2)
            assert [x['kind'] for x in json.loads(panel.locator('#workflow').input_value())['steps']]==['wait','fill']
            panel.locator('#undo').click();expect(canvas).to_have_count(1)
            panel.locator('#redo').click();expect(canvas).to_have_count(2)
            panel.locator('#undo').click();expect(canvas).to_have_count(1)
            panel.locator('[data-palette-kind=\"click\"]').click();expect(canvas).to_have_count(2)
            panel.evaluate("""()=>{const source=document.querySelectorAll('#steps > .canvas-list > .canvas-step')[1].querySelector('.drag-handle'),target=document.querySelectorAll('#steps > .canvas-list > .canvas-step')[0],transfer=new DataTransfer();source.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:transfer}));target.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:transfer}));target.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:transfer}));source.dispatchEvent(new DragEvent('dragend',{bubbles:true,dataTransfer:transfer}))}""")
            expect(canvas.nth(0)).to_have_attribute('data-kind','click')
            assert [x['kind'] for x in json.loads(panel.locator('#workflow').input_value())['steps']]==['click','wait']
            panel.locator('#undo').click()
            assert [x['kind'] for x in json.loads(panel.locator('#workflow').input_value())['steps']]==['wait','click']
            panel.locator('#redo').click()
            assert [x['kind'] for x in json.loads(panel.locator('#workflow').input_value())['steps']]==['click','wait']
            panel.locator('#undo').click()
            panel.locator('[data-palette-kind="select"]').click();panel.locator('[data-palette-kind="check"]').click()
            expect(canvas.nth(2)).to_have_attribute('data-kind','select');expect(canvas.nth(3)).to_have_attribute('data-kind','check')
            check_ref=panel.locator('#steps > .canvas-list > .canvas-step[data-kind="check"] .canvas-reference')
            assert check_ref.locator('select:visible').count()==1 and check_ref.locator('input:visible').count()==1
            check_ref.locator('select').first.select_option('literal')
            expect(check_ref.locator('select:visible')).to_have_count(2);expect(check_ref.locator('input:visible')).to_have_count(0)
            check_ref.locator('select').first.select_option('variable')
            expect(check_ref.locator('select:visible')).to_have_count(1);expect(check_ref.locator('input:visible')).to_have_count(1)
            panel.locator('#undo').click();panel.locator('#undo').click()
            assert json.loads(panel.locator('#workflow').input_value())['steps'][3]['checked']=={'var':'enabled'}
            panel.locator('#undo').click();panel.locator('#undo').click()
            assert [x['kind'] for x in json.loads(panel.locator('#workflow').input_value())['steps']]==['wait','click']
            panel.locator('.json-editor > summary').click()
            panel.locator('#workflow').fill((ROOT/'fixtures/photo-workflow.json').read_text(encoding='utf-8'));panel.locator('#workflow').dispatch_event('change')
            panel.locator('#inputs').fill(json.dumps({'code':'TEST-001'}));panel.locator('#prepare').click();panel.locator('#grant').click(timeout=5000)
            expect(panel.locator('#status')).to_contain_text('دریافت شدند',timeout=10000)
            print('Optional permissions granted',flush=True)
            panel.locator('#run').click();expect(panel.locator('#status')).to_contain_text('پایان؛',timeout=20000)
            assert dest.locator('#saved').inner_text()=='TEST-001';assert dest.locator('#photo').evaluate('(e)=>e.files[0].size')==(ROOT/'fixtures/sample.png').stat().st_size
            assert source.locator('#category').input_value()=='north';assert source.locator('#verified').is_checked()
            print('PASS: cross-origin-tab image transfer with delayed DOM and exact identity',flush=True)
            panel.locator('#scan').click()
            expect(panel.locator('#recordTabs input')).to_have_count(2)
            panel.locator('#recordTabs input[data-origin="http://localhost:8765"]').check()
            panel.locator('#recordStart').click()
            expect(panel.locator('#status')).to_contain_text('ضبط فعال',timeout=10000)
            expect(panel.locator('#recordingSummary')).to_contain_text('0 مرحله')
            expect(panel.locator('#recordStop')).to_be_enabled();expect(panel.locator('#recordStart')).to_be_disabled()
            panel.close();panel=ctx.new_page();panel.set_viewport_size({'width':440,'height':920});panel.goto('chrome-extension://'+eid+'/studio.html')
            panel.on('dialog',lambda d:d.accept());panel.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
            expect(panel.locator('#recordingState')).to_have_attribute('data-state','recording',timeout=10000)
            expect(panel.locator('#recordingSummary')).to_contain_text('0 مرحله')
            source.locator('#category').focus();source.locator('#category').press('ArrowDown')
            source.locator('#verified').uncheck()
            source.locator('#search').fill('TEST-002');source.locator('#search').press('Tab');source.locator('#contact').fill('synthetic@example.test');source.locator('#contact').press('Tab');source.locator('#day').fill('2026-03-17');source.locator('#day').press('Tab');source.locator('#submit').click()
            assert source.locator('#day').input_value()=='2026-03-17'
            expect(panel.locator('#recordingSummary')).to_contain_text('5 مرحله',timeout=10000)
            expect(panel.locator('#recordingSteps li')).to_have_count(5)
            panel.locator('#recordStop').click();expect(panel.locator('#status')).to_contain_text('ضبط پایان',timeout=10000)
            expect(panel.locator('#recordStop')).to_be_disabled();expect(panel.locator('#recordingSteps')).to_be_hidden()
            w=json.loads(panel.locator('#workflow').input_value())
            assert [x['kind'] for x in w['steps']]==['select','check','fill','fill','click']
            assert [w['steps'][i]['value'] for i in [0,2,3]]==[{'var':'v1'},{'var':'v3'},{'var':'v4'}]
            assert w['steps'][1]['checked']=={'var':'v2'}
            assert 'local' not in json.dumps(w['steps']) and 'TEST-002' not in json.dumps(w) and 'synthetic@example.test' not in json.dumps(w) and '2026-03-17' not in json.dumps(w) and '"checked":true' not in json.dumps(w)
            expect(panel.locator('#workflowReadiness')).to_contain_text('1 کلیک')
            expect(panel.locator('.step-status')).to_contain_text('نیازمند شرط نتیجه')
            panel.locator('#prepare').click();expect(panel.locator('#status')).to_contain_text('شرط نتیجه',timeout=5000)
            click_card=panel.locator('#steps > .canvas-list > .canvas-step[data-kind="click"]')
            assert click_card.locator('.canvas-condition input').evaluate('(e)=>e===document.activeElement')
            click_card.locator('.canvas-condition input').fill('#result');panel.locator('#inputs').fill(json.dumps({'v1':'local','v2':False,'v3':'TEST-003','v4':'synthetic@example.test'}));panel.locator('#prepare').click();expect(panel.locator('#status')).to_contain_text('ساختار معتبر',timeout=5000);w=json.loads(panel.locator('#workflow').input_value());assert w['steps'][4]['post']['selector']=='#result';assert 'local' not in json.dumps(w['steps']) and 'TEST-002' not in json.dumps(w) and 'synthetic@example.test' not in json.dumps(w) and '2026-03-17' not in json.dumps(w);source.locator('#category').select_option('north');source.locator('#verified').check();source.evaluate("document.querySelector('#result').hidden=true;document.querySelector('#result').textContent='';document.querySelector('#search').value='';document.querySelector('#contact').value='';document.querySelector('#day').value=''");panel.locator('#run').click();expect(panel.locator('#status')).to_contain_text('پایان؛',timeout=20000);assert source.locator('#category').input_value()=='local' and not source.locator('#verified').is_checked() and source.locator('#result').inner_text()=='TEST-003' and source.locator('#contact').input_value()=='synthetic@example.test';print('PASS: recording resumes in Studio after close, captures privacy-safe inputs, and replays reviewed form steps on synthetic pages',flush=True)
            background_tab=ctx.new_page();background_tab.goto('http://localhost:8765/background-run.html')
            background_workflow={'version':2,'name':'synthetic-background-run','tabs':{'page':'http://localhost:8765'},'steps':[{'kind':'wait','tab':'page','condition':{'selector':'#ready','state':'visible'}}]}
            panel.locator('.json-editor > summary').click();panel.locator('#workflow').fill(json.dumps(background_workflow));panel.locator('#workflow').dispatch_event('change');panel.locator('#prepare').click();expect(panel.locator('#status')).to_contain_text('ساختار معتبر',timeout=5000)
            background_ids=worker.evaluate("async url => (await chrome.tabs.query({url})).map(tab => tab.id)",'http://localhost:8765/background-run.html');assert len(background_ids)==1
            panel.locator('#tabs select').select_option(str(background_ids[0]));panel.locator('#run').click();panel.close()
            background_tab.locator('#ready').wait_for(state='visible',timeout=10000)
            panel=ctx.new_page();panel.goto('chrome-extension://'+eid+'/studio.html');expect(panel.locator('#status')).to_contain_text('آخرین اجرا',timeout=10000)
            panel.locator('#history').click();expect(panel.locator('#report')).to_contain_text('completed',timeout=5000)
            print('PASS: workflow continues after Studio closes and persists completion state',flush=True)

            app=ctx.new_page()
            app.set_viewport_size({'width':1180,'height':800})
            app.route('**/bindings/**/desktopservice.js',lambda route:route.fulfill(content_type='text/javascript',body='''
              window.__autoYarMock={registered:true,operationState:'uncertain',calls:[]};
              export async function GetOverview(){return {version:'0.6.2',chromeInstalled:true,extensionInstalled:true,nativeHostRegistered:window.__autoYarMock.registered,nativeHostOperationState:window.__autoYarMock.operationState,nativeHostOperationMessage:window.__autoYarMock.operationState==='uncertain'?'نتیجهٔ عملیات اتصال روشن نیست؛ ثبت یا حذف را تکرار نکنید.':'اتصال کتابخانهٔ دسکتاپ اختیاری است.',workflowCount:3,extensionDirectory:'C:/synthetic/AutoYar/extension'}}
              export async function OpenChromeExtensions(){window.__autoYarMock.calls.push('openChrome')}
              export async function OpenStudio(){window.__autoYarMock.calls.push('openStudio')}
              export async function OpenExtensionFolder(){window.__autoYarMock.calls.push('openFolder')}
              export async function RegisterNativeHost(id){window.__autoYarMock.calls.push('register:'+id);window.__autoYarMock.registered=true;window.__autoYarMock.operationState='complete'}
              export async function UnregisterNativeHost(){window.__autoYarMock.calls.push('unregister');window.__autoYarMock.registered=false;window.__autoYarMock.operationState='complete'}
            '''))
            app.goto('http://127.0.0.1:'+str(desktop_server.server_address[1])+'/index.html')
            expect(app.get_by_role('heading',name='ضبط، بازبینی و بازپخش')).to_be_visible()
            assert app.evaluate('async()=>{await document.fonts.ready;return document.fonts.check(\'14px "AutoYar Vazirmatn"\')}')
            expect(app.locator('#chromeStatus')).to_contain_text('یافت شد')
            app.locator('[data-page="setup"]').click()
            expect(app.get_by_role('heading',name='راه‌اندازی افزونه')).to_be_visible()
            expect(app.locator('#extensionPath')).to_have_value('C:/synthetic/AutoYar/extension')
            expect(app.locator('#registrationStatus')).to_contain_text('روشن نیست')
            assert app.locator('#registerHost').is_disabled()
            assert app.locator('#unregisterHost').is_disabled()
            app.locator('[data-page="home"]').click()
            app.evaluate("window.__autoYarMock.operationState='none'")
            app.locator('#refreshStatus').click()
            expect(app.locator('#appStatus')).to_contain_text('به‌روز شد')
            app.locator('[data-page="setup"]').click()
            app.locator('#extensionId').fill('invalid')
            app.locator('#registerHost').click()
            expect(app.locator('#appStatus')).to_contain_text('۳۲ نویسه')
            extension_id='a'*32
            app.locator('#extensionId').fill(extension_id)
            app.locator('#registerHost').click()
            expect(app.locator('#appStatus')).to_contain_text('برای همین کاربر ثبت شد')
            assert app.evaluate('window.__autoYarMock.calls').count('register:'+extension_id)==1
            app.locator('#themeToggle').click()
            assert app.locator('html').get_attribute('data-theme') in ['light','dark']
            app.locator('#unregisterHost').click()
            expect(app.locator('#removeHostDialog')).to_be_visible()
            app.locator('#confirmRemoveHost').click()
            expect(app.locator('#appStatus')).to_contain_text('ثبت میزبان حذف شد')
            assert app.evaluate('window.__autoYarMock.calls').count('unregister')==1
            app.set_viewport_size({'width':860,'height':680})
            assert app.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth')
            print('PASS: Windows setup guide shows real component states and registration/recovery actions against a synthetic bridge',flush=True)
        finally:
            ctx.close()
finally:
    server.shutdown();desktop_server.shutdown()
