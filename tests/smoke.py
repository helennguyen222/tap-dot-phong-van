"""Run after python3 build.py. Browser network is intercepted, no API credentials needed."""
import json, shutil, os
from pathlib import Path
from playwright.sync_api import sync_playwright
demo=json.loads(Path('demo-data/cafe.json').read_text())
groups=['Chuyên môn','Tình huống','Hành vi (STAR)','Phù hợp văn hóa']
questions=[dict(group=groups[i//2],**dict(zip(('question','purpose','good','risk','probe'),r))) for i,r in enumerate(demo['rows'])]
calls=[]
invalid=0
def mock(route):
    global invalid
    req=route.request
    calls.append(req.url)
    if 'models?' in req.url:
        if req.headers.get('x-goog-api-key')=='wrong':
            return route.fulfill(status=400,json={})
        return route.fulfill(json={'models':[dict(name='models/'+name,supportedGenerationMethods=['generateContent']) for name in ['flash-2','flash-10','pro']]})
    assert 'flash-10:generateContent' in req.url
    data=req.post_data_json
    fields=data['generationConfig']['responseSchema']['properties']
    value={'questions':questions} if 'questions' in fields else demo['report'] if 'tasks' in fields else dict(score=3,feedback='Đạt',tip='Thêm số liệu',follow='Ví dụ?')
    raw=json.dumps(value)
    if invalid:
        invalid-=1
        raw='{'
    route.fulfill(json={'candidates':[{'content':{'parts':[{'text':raw}]}}]})
with sync_playwright() as engine:
    browser=engine.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which('chromium'))
    page=browser.new_page(viewport={'width':390,'height':844})
    page.set_default_timeout(3000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' and '400' not in m.text else None)
    page.route('https://generativelanguage.googleapis.com/**',mock)
    url="http://localhost:8791/"
    page.route(url+"**", lambda route: route.fulfill(path="dist/index.html",content_type="text/html"))
    page.goto(url)
    def check():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
    def hit(name):
        page.get_by_role('button',name=name).first.click()
        check()
    check()
    page.click('#demo')
    hit('Xem phỏng vấn mẫu')
    for i in range(8):
        hit('Xem câu trả lời mẫu')
        if i==1:
            hit('Xem câu trả lời mẫu')
            assert '2/5' in page.inner_text('main')
        hit('Câu tiếp theo' if i<7 else 'Xem báo cáo')
    assert '3 việc nên luyện' in page.inner_text('main') and not calls
    with page.expect_download() as download: hit('Tải .md')
    assert '2/5' in Path(download.value.path()).read_text()
    print('Demo, markdown, mobile OK')
    hit('Trang chủ')
    page.click('#settings')
    page.fill('#key','wrong')
    page.check('#free')
    page.click('#save')
    page.wait_for_selector('#err:text("không hợp lệ")')
    page.fill('#key','mock')
    page.click('#save')
    page.wait_for_selector('dialog',state='hidden')
    page.fill('#jd','Test')
    invalid=2
    page.click('#start')
    page.wait_for_selector('#notice:text("2 lần")')
    invalid=1
    page.click('#start')
    page.wait_for_selector('text=Phiếu chấm năng lực')
    assert page.pdf(format="A4").startswith(b"%PDF")
    check()
    hit('Trang chủ')
    page.click('#cv')
    page.click('#start')
    for i in range(8):
        for j in range(3):
            page.fill('#reply','Trả lời mẫu')
            hit('Gửi câu trả lời')
            page.wait_for_function("!document.querySelector('button:disabled')")
        hit('Câu tiếp theo' if i<7 else 'Xem báo cáo')
    page.wait_for_selector('text=Điểm trung bình')
    page.set_viewport_size({'width':1280,'height':850})
    check()
    hit('Lịch sử')
    assert page.locator('#result p button').count()==2
    page.click('#settings')
    page.on('dialog',lambda d:d.accept())
    page.click('#clearBtn')
    page.wait_for_load_state()
    assert page.evaluate('localStorage.length')==0
    print('Invalid key, JSON retries, mocked HR + candidate, history, reset OK')
    browser.close()
