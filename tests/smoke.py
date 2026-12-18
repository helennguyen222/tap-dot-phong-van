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
        return route.fulfill(json={'models':[dict(name='models/'+name,supportedGenerationMethods=['generateContent']) for name in ['flash-2','flash-10','pro','gemini-tts']]})
    if 'gemini-tts:generateContent' in req.url:
        assert req.post_data_json['generationConfig']['responseModalities']==['AUDIO']
        return route.fulfill(json={'candidates':[{'content':{'parts':[{'inlineData':{'data':'AAAA'*1600}}]}}]})
    assert 'flash-10:generateContent' in req.url
    data=req.post_data_json
    fields=data['generationConfig']['responseSchema']['properties']
    value={'questions':questions} if 'questions' in fields else demo['report'] if 'tasks' in fields else dict(score=3,feedback='Đạt',tip='Thêm số liệu',follow='Ví dụ?')
    if 'transcript' in fields:
        assert data['contents'][0]['parts'][1]['inlineData']['mimeType'].startswith('audio/')
        value['transcript']='Câu trả lời giả lập'
    raw=json.dumps(value)
    if invalid:
        invalid-=1
        raw='{'
    route.fulfill(json={'candidates':[{'content':{'parts':[{'text':raw}]}}]})
with sync_playwright() as engine:
    browser=engine.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'],executable_path=os.getenv("CHROMIUM") or shutil.which('chromium'))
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
    with page.expect_navigation(): page.click('#clearBtn')
    page.wait_for_load_state()
    assert page.evaluate('localStorage.length')==0
    print('Invalid key, JSON retries, mocked HR + candidate, history, reset OK')
    import io,zipfile,base64
    page.set_default_timeout(7000)
    page.add_init_script("""window.SpeechSynthesisUtterance=class {};Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[{name:'Mock',lang:'vi-VN'}],addEventListener(){},cancel(){},speak(u){setTimeout(()=>u.onend(),20)}
    }})""")
    page.goto(url+'?hr')
    page.click('#demo')
    hit('Tạo bài phỏng vấn video')
    page.fill('input[placeholder=UV07]','UV01')
    for c in page.locator('form input[type=checkbox]').all()[2:]:c.uncheck()
    page.locator('form input[type=number]').nth(0).fill('0')
    page.locator('form input[type=number]').nth(1).fill('1')
    hit('Tạo link')
    link=page.locator('[aria-label="Link bài"]').input_value()
    exam=json.loads(base64.urlsafe_b64decode(link.split('#de=')[1]+'=='))
    assert set(exam['qs'][0])=={'question','group'}
    def enter(n=0):
        info=exam.copy()
        if n:info['id']='test00000'+str(n)
        hashed=base64.urlsafe_b64encode(json.dumps(info).encode()).decode().rstrip('=')
        page.goto(url+'?test='+str(n)+'#de='+hashed)
        page.locator('#result input[type=checkbox]').check()
        hit('Kiểm tra thiết bị')
        hit('Bật camera')
        hit('Tôi đã sẵn')
        page.wait_for_selector('text=Đang quay')
        assert not page.get_by_role('button',name='Quay lại').count()
    def hide(seconds):
        page.evaluate("""secs=>{
         const time=Date.now
         for(const hidden of [true,false]){
           Object.defineProperty(document,'hidden',{value:hidden,configurable:true})
           if(!hidden)Date.now=()=>time()+secs*1000
           document.dispatchEvent(new Event('visibilitychange'))
         }
         Date.now=time
        }""",seconds)
    def archive():
        with page.expect_download() as d: hit('Tải tất cả')
        return Path(d.value.path()).read_bytes()
    def inspect(raw):
        hit('Lịch sử')
        page.locator('input[type=file]').set_input_files(dict(name='hr.zip',mimeType='application/zip',buffer=raw))
        page.wait_for_selector('text=Điểm và ghi chú tự lưu')
        check()
    enter()
    hide(2)
    hit('Câu tiếp')
    hit('Câu tiếp')
    raw=archive()
    page.reload()
    page.wait_for_selector('text=Bạn đã hoàn thành')
    inspect(raw)
    assert page.locator('video').count()==2 and 'chỉnh sửa' not in page.inner_text('main')
    assert '1 lần (2 giây)' in page.inner_text('main')
    page.locator('#result select').first.select_option('4')
    page.locator('#result textarea').first.fill('ghi chú kiểm thử')
    with page.expect_download() as d: hit('Tải .md')
    assert '4/5 · ghi chú kiểm thử' in Path(d.value.path()).read_text()
    z=zipfile.ZipFile(io.BytesIO(raw))
    files={name:z.read(name) for name in z.namelist()}
    m=json.loads(files['manifest.json'])
    m['attempt']='0123456789abcdef'
    files['manifest.json']=json.dumps(m).encode()
    clip=m['answers'][0]['file']
    files[clip]=bytes([files[clip][0]^1])+files[clip][1:]
    out=io.BytesIO()
    with zipfile.ZipFile(out,'w') as z:
        for name,data in files.items():z.writestr(name,data)
    inspect(out.getvalue())
    assert 'lượt làm thứ 2' in page.inner_text('main') and 'chỉnh sửa' in page.inner_text('main')
    enter(1)
    hit('Câu tiếp')
    page.wait_for_selector('text=Đang quay')
    page.reload()
    page.wait_for_selector('text=Bài phỏng vấn đã bị ngắt')
    assert not page.get_by_role('button',name='Tiếp tục').count()
    enter(2)
    hide(6)
    page.wait_for_selector('text=Bài phỏng vấn đã bị ngắt')
    enter(3)
    page.wait_for_timeout(450)
    page.evaluate('()=>{const time=Date.now;Date.now=()=>time()+300000}')
    page.wait_for_selector('text=Hết giờ, không trả lời')
    assert page.locator('video').count()==1
    check()
    print('Video HR, review, reload, visibility, timeout, SHA-256, duplicate, grading OK')
    page.goto(url+'?practice')
    page.click('#settings')
    page.fill('#key','mock')
    page.check('#free')
    page.click('#save')
    page.wait_for_selector('dialog',state='hidden')
    page.click('#settings')
    assert 'tts' not in page.inner_text('#model')
    page.select_option('#tts','models/gemini-tts')
    page.click('#closeBtn')
    page.click('#cv')
    page.fill('#custom','Một\nHai\nBa')
    hit('Bắt đầu phỏng vấn video')
    hit('Bật camera')
    page.locator('form input').nth(0).fill('0')
    page.locator('form input').nth(1).fill('1')
    hit('Tôi đã sẵn')
    hit('Quay lại (còn 1 lần)')
    for i in range(3):
        hit('Dùng bài này')
    assert page.get_by_role('button',name='Nhờ AI nhận xét').is_disabled()
    assert len([c for c in calls if 'gemini-tts' in c])==3
    assert page.evaluate("""async()=> (await get('clips')).filter(c=>c.video instanceof Blob && c.audio instanceof Blob).length""")>=3
    z=zipfile.ZipFile(io.BytesIO(archive()))
    assert sorted(z.namelist())==['cau-01.webm','cau-02.webm','cau-03.webm','cau-hoi.md','manifest.json']
    page.locator('#result input[type=checkbox]').check()
    hit('Nhờ AI nhận xét')
    page.wait_for_selector('text=Báo cáo tổng')
    assert page.get_by_text('Câu trả lời giả lập').count()==3
    print('Practice, retake, ZIP, Gemini TTS cache, audio consent and report OK')
    page.set_viewport_size({'width':390,'height':844})
    check()
    hit('Xóa các video')
    page.wait_for_selector('#home')
    page.click('#settings')
    with page.expect_navigation(): page.click('#clearBtn')
    page.wait_for_selector('#quickVideo')
    page.wait_for_function("!localStorage.length")
    assert not page.evaluate("get('clips')")
    before=len(calls)
    hit('Xem phỏng vấn video mẫu')
    hit('Bật camera')
    hit('Quay thử 10 giây')
    page.wait_for_timeout(600)
    hit('Dừng quay thử')
    page.wait_for_selector('text=Tải bản thử')
    page.locator('form input').nth(0).fill('0')
    page.locator('form input').nth(1).fill('2')
    hit('Tôi đã sẵn')
    hit('Dùng bài này')
    page.wait_for_selector('text=Câu 2/3')
    page.reload()
    hit('Bật camera')
    hit('Tôi đã sẵn')
    page.wait_for_selector('text=Câu 2/3')
    hit('Dùng bài này')
    hit('Dùng bài này')
    page.wait_for_function("document.querySelectorAll('#result video').length===3")
    assert page.evaluate("async()=> (await get('clips')).filter(c=>c.video.size && c.audio.size).length")==3
    assert len(calls)==before
    assert page.locator('video').count()==3
    check()
    print('Local demo, trial, resume question 2, deletion and mobile OK')
    browser.close()
