from pathlib import Path
import json
prompts={p.stem:p.read_text() for p in sorted(Path('prompts').glob('*.txt'))}
demo=json.loads(Path('demo-data/cafe.json').read_text())
data='const prompts='+json.dumps(prompts,ensure_ascii=False)+', demoData='+json.dumps(demo,ensure_ascii=False)+';'
Path('data.js').write_text(data.replace('<',r'\u003c'))
out=Path('dist')
out.mkdir(exist_ok=True)
html=Path('index.html').read_text()
for file in ['data.js','app.js','vendor/fflate.min.js','store.js','video.js','hr.js','gemini.js']:
    html=html.replace('src="'+file+'">','>'+Path(file).read_text())
(out/'index.html').write_text(html)
