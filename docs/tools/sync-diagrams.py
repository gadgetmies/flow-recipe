# Sync the diagrams page (HTML artifact) from docs/scheduling-diagrams.md: replaces each D<n> figure's mermaid code,
# caption and notes in the given HTML file. Run from the repo root: python3 docs/tools/sync-diagrams.py <page.html>
import re,html,sys
md=open('docs/scheduling-diagrams.md').read()
H=sys.argv[1]; h=open(H).read()
def inline(t):
    t=html.escape(t,quote=False)
    t=re.sub(r'`([^`]+)`',r'<code>\1</code>',t)
    t=re.sub(r'\*\*([^*]+)\*\*',r'<b>\1</b>',t)
    return t
def paras(text):
    ps=[' '.join(p.split('\n')).strip() for p in text.strip().split('\n\n') if p.strip() and not p.strip().startswith('---')]
    return ''.join(f'<p>{inline(p)}</p>' for p in ps)
secs=re.split(r'(?m)^### ',md)
for sec in secs[1:]:
    m=re.match(r'(D\d+)\.',sec)
    if not m: continue
    did=m.group(1).lower()
    body=sec.split('\n',1)[1]
    body=re.split(r'(?m)^## ',body)[0]
    mm=re.search(r'```mermaid\n(.*?)```',body,re.S)
    if not mm: continue
    before,code,after=body[:mm.start()],mm.group(1),body[mm.end():]
    fa=h.index(f'<figure class="fig" id="{did}">'); fb=h.index('</figure>',fa)
    fig=h[fa:fb]
    fig=re.sub(r'<pre class="mermaid">.*?</pre>',lambda _: '<pre class="mermaid">'+html.escape(code,quote=False)+'</pre>',fig,flags=re.S)
    if '<figcaption>' in fig and before.strip():
        fig=re.sub(r'<figcaption>.*?</figcaption>',lambda _: '<figcaption>'+paras(before)+'</figcaption>',fig,flags=re.S)
    if '<div class="notes">' in fig and after.strip():
        fig=re.sub(r'<div class="notes">.*?</div>',lambda _: '<div class="notes">'+paras(after)+'</div>',fig,flags=re.S)
    h=h[:fa]+fig+h[fb:]
open(H,'w').write(h)
