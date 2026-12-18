from pathlib import Path
import re, base64, html
import sys
root=Path(__file__).resolve().parents[2]
g=root/'games/honk-trail'
out=Path(sys.argv[1]) if len(sys.argv)>1 else Path('honk-valley-19.html')
def read(path):
    return (g/path.split('?')[0]).read_text(encoding="utf8")
def uri(path):
    path=path.split('?')[0]
    mime={'wav':'audio/wav','mp3':'audio/mpeg','glb':'model/gltf-binary','jpg':'image/jpeg','png':'image/png','woff2':'font/woff2'}[path.split('.')[-1]]
    return 'data:'+mime+';base64,'+base64.b64encode((g/path).read_bytes()).decode()
page=read('index.html')
css=re.sub('url\\("([^"]+)"\\)',lambda m: 'url("'+uri(m[1])+'")', read('village.css'))
page=re.sub('<link rel="stylesheet"[^>]+>',lambda m:'<style>'+css+'</style>',page)
def inline(m):
    data=read(m[1])
    if m[1].startswith("music.js"):
        data=re.sub(r'art/music/[a-z0-9-]+\.mp3\?v=[0-9a-f]+',lambda m:uri(m[0]),data)
    if m[1].startswith("sound.js"):
        data=re.sub(r'art/honk\.wav\?v=[0-9a-f]+',lambda m:uri('art/honk.wav'),data)
    if m[1].startswith("village-view.js"):
        data=re.sub(r'art/village\.glb\?v=[0-9a-f]+',lambda m:uri('art/village.glb'),data)
    return '<script>\n'+data.replace('</script','<\\/script')+'\n</script>'
page=re.sub('<script src="([^"]+)"(?: defer)?></script>',inline,page)

licenses='\n'.join(html.escape(x.read_text(encoding='utf8')) for x in g.rglob('*.txt'))
page=page.replace('</body>', '<pre hidden>'+licenses+'</pre></body>')
out.write_text(page,encoding='utf8')
assert page.count('data:audio/mpeg;base64,')==5
assert page.count('data:model/gltf-binary')==1 and 'src="vendor/' not in page
print(out.stat().st_size)
