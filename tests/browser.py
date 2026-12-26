"""Use only against the local demo fixture, with a frontend built for port 5000."""
import os, uuid, re
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:3000'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 c=b.new_context(reduced_motion="reduce",service_workers='block',geolocation={'latitude':20.5,'longitude':78.9},permissions=['geolocation'])
 def guard(r):
  url=r.request.url
  if url.startswith((base+'/','http://127.0.0.1:5000/')):r.continue_()
  elif 'overpass' in url:r.fulfill(json={'elements':[{'id':42,'type':'node','lat':20.5,'lon':78.91,'tags':{'name':'Dummy map','amenity':'clinic'}}]})
  else:r.abort()
 c.route('**/*',guard)
 p=c.new_page()
 p.set_default_timeout(45000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:120]))
 p.on('dialog',lambda d:(print('dialog',d.message[:60]),d.dismiss()))
 def go(path):
  assert p.goto(base+path).ok
  p.wait_for_timeout(550)
 def see(s):p.get_by_text(s,exact=False).first.wait_for()
 def click(s):
  el=p.get_by_text(s,exact=False).first
  el.evaluate("e=>e.scrollIntoView({block:'center'})")
  el.click()
 def fill(css,val):p.locator(css).first.fill(val)
 def passed(s):
  assert not errors,errors
  print('PASS',s,flush=True)
 go('/')
 assert p.locator('a[href="/triage"]').count()
 passed('home')
 go('/admin');see('Please sign in')
 go('/signup')
 fill('[name=name]','Test Demo')
 email=uuid.uuid4().hex+'@example.invalid'
 password=uuid.uuid4().hex
 def credentials(e,v):
  fill('[name=email]',e);fill('[name=password]',v);p.locator('form button').click()
 credentials(email,password)
 p.wait_for_url('**/login?created=1');p.wait_for_timeout(400)
 credentials(email,password);p.wait_for_url(base+'/')
 go('/admin');see('Admin role required')
 passed('signup, login and user restriction')
 go('/login');credentials(os.environ['ADMIN_EMAIL'],os.environ['ADMIN_PASSWORD'])
 see('Existing Inventory')
 name=uuid.uuid4().hex[:7]+'.csv'
 p.locator('input[type=file]').set_input_files({'name':name,'mimeType':'text/csv','buffer':b'name,age\nDummy,24'})
 click('start secure upload')
 see('saved to database')
 p.locator('h4').filter(has_text=name).wait_for()
 passed('admin upload and summary')
 go('/triage')
 fill('input[type=text]','Dummy')
 fill('input[type=date]','2000-01-01')
 p.locator('input[type=tel]').nth(0).fill('0000000000')
 p.locator('input[type=tel]').nth(1).fill('0000000123')
 fill('[placeholder^="House"]','Demo')
 click('Continue');fill('[placeholder^="Describe"]','chest pain')
 click('Run Smart Analysis');see('emergency Risk')
 assert p.evaluate("localStorage.getItem('patientData')") is None
 passed('triage')
 click('Open SOS demo')
 btn=p.get_by_text('Press & Hold')
 btn.scroll_into_view_if_needed()
 p.wait_for_timeout(900)
 btn.hover();p.mouse.down();p.wait_for_timeout(1300);p.mouse.up()
 see('No help has been requested');see('••••••0123')
 passed('local SOS and masked contact')
 go('/appointments')
 see('Demo Test Hospital')
 fill('[placeholder^="Search hospitals"]','Demo Test')
 p.wait_for_timeout(850)
 p.locator('a[href="/appointments/1"]').first.click()
 see('Sample specialists')
 fill('input[type=text]','Dummy');fill('input[type=tel]','0000000000')
 fill('input[type=email]','dummy@example.invalid');fill('input[type=date]','2030-01-01')
 p.locator('select').first.select_option(index=1)
 assert p.locator("form").evaluate("f=>f.checkValidity()")
 p.wait_for_timeout(600)
 click('Preview demo appointment');see('No appointment was booked')
 passed('hospital search, detail and appointment preview')
 go('/resources');see('Dummy map')
 p.locator('.custom-resource-marker').first.click()
 assert 'destination=' in p.locator('a[href*="maps/dir"]').first.get_attribute('href')
 passed('fixture map and directions link')
 c.clear_permissions()
 for path in ['/','/resources','/map','/appointments','/triage','/sos','/login','/signup','/admin','/appointments/1']:
  p.set_viewport_size({'width':390,'height':844})
  go(path)
  if path in ['/resources','/map']:p.locator('.leaflet-container').wait_for()
  box=p.locator("nav.fixed.bottom-8").first.bounding_box()
  assert box["x"]>=0 and box["x"]+box["width"]<=390,(path,box)
  print(path,"fits",flush=True)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 passed('ten mobile routes')
 b.close()
