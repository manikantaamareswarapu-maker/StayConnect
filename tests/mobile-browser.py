import http.server, threading, functools, pathlib, os
from playwright.sync_api import sync_playwright, expect
root=pathlib.Path(__file__).resolve().parent.parent/'out'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('STAYCONNECT_CHROMIUM_PATH'),headless=True)
 print('Browser',browser.version,flush=True)
 for w,h in [(320,640),(375,812),(390,844),(430,932),(768,1024),(1280,800)]:
  page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<768,has_touch=w<768,device_scale_factor=1)
  # Local functionality/layout test; no third-party traffic or real backend.
  page.route('**/*',lambda route: route.continue_() if route.request.url.startswith(base) else route.abort())
  errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  result={'width':w,'height':h}
  try:
   resp=page.goto(base+'/',wait_until='networkidle');assert resp.status==200
   expect(page.locator('article')).to_have_count(6)
   dims=page.evaluate('({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
   assert dims['scroll']<=dims['width']+1,(w,dims)
   page.locator('select').nth(0).select_option('Nanterre');expect(page.locator('article')).to_have_count(1)
   page.get_by_role('button',name='Save Modern shared apartment',exact=True).click();expect(page.get_by_role('button',name='Remove Modern shared apartment from saved homes')).to_have_attribute('aria-pressed','true')
   page.get_by_role('button',name='Saved homes (1)',exact=True).click();expect(page.locator('article')).to_have_count(1)
   page.get_by_role('button',name='Reset filters').click();expect(page.locator('article')).to_have_count(6)
   page.locator('select').nth(2).select_option('low');expect(page.locator('article h3').first).to_have_text('Comfortable shared room')
   page.locator('article summary').first.click();expect(page.locator('article details').first).to_have_attribute('open','')
   assert not errors,errors
   page.goto(base+'/legal/',wait_until='networkidle');expect(page.get_by_role('heading',name='Demonstration privacy and legal information')).to_have_count(1)
   dims2=page.evaluate('({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})');assert dims2['scroll']<=dims2['width']+1,(w,dims2)
   result['status']='PASS';print('PASS',w,h,'homepage + legal; no horizontal overflow; filter/save/reset/sort/details; no JS errors',flush=True)
  except Exception as e:
   result['status']='FAIL';result['reason']=str(e);print('FAIL',w,h,e,flush=True)
  finally:
   results.append(result);page.close()
 browser.close()
server.shutdown()
assert all(x['status']=='PASS' for x in results)
