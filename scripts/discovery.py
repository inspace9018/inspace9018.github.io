"""Build localized route previews, link guides and refresh substantive sitemap entries.
Run after sync-guides.cjs. This script never pushes the site.
"""
from pathlib import Path
from html import escape as e, unescape
from collections import defaultdict
import json,re

root=Path(__file__).resolve().parents[1]
copy=json.loads((root/'scripts/guide-copy.json').read_text())
origin='https://obeloworks.com'
date='2026-12-15'
def data(name):
 return json.loads((root/'guide/lib'/name).read_text().split('=',1)[1].strip(' ;\r\n'))
def out(file,s):
 file.parent.mkdir(parents=True,exist_ok=True)
 file.write_text(s)
def link(href,label):
 return '<a href="'+e(href)+'">'+e(label)+'</a>'
def nav(text,links):
 return '<nav class="lo-related" aria-label="'+e(text)+'"><strong>'+e(text)+'</strong>'+''.join(links)+'</nav>'
def clean(s):
 return re.sub(r'<nav class="lo-related".*?</nav>','',s,flags=re.S)
def styles(s):
 extra='    <link rel="stylesheet" href="/guide/share.css" />'
 if extra not in s:s=s.replace('  </head>',extra+'\n  </head>')
 return s
def head(s,title,desc,image):
 s=re.sub('<title>.*?</title>','<title>'+e(title)+'</title>',s)
 for k,value in [('description',desc),('og:title',title),('og:image:alt',title),('og:description',desc),('og:image',image),('twitter:title',title),('twitter:description',desc),('twitter:image',image)]:
  s=re.sub('((?:property|name)="'+k+'" content=")[^"]*"',lambda m:m[1]+e(value)+'"',s)
 return s
def graph(s,mutate):
 def edit(m):
  x=json.loads(m[2]);mutate(x['@graph'])
  return m[1]+json.dumps(x,ensure_ascii=False,separators=(',',':'))+m[3]
 return re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)',edit,s)
def section(title,body):
 return '<section class="doc-section"><h2>'+e(title)+'</h2>'+body+'</section>'
def p(t):return '<p>'+e(t)+'</p>'
def routekey(team,band,plan):return f'{team}-{band}-{plan}'
heroes=data('hero-pages.js')
roles=defaultdict(list)
for hero in data('hero-guide.js'):roles[hero['role']].append(str(hero['id']))
assert len(heroes)==44 and all(len(ids)>1 for ids in roles.values())
snap=json.loads((root/'guide/snapshot.json').read_text())
assert snap['rules']['medium']['respawn']==280 and snap['rules']['strong']['respawn']==320,'Review worked examples'
patch1='https://store.steampowered.com/news/app/1422450/view/680768104678032838'
patch2='https://store.steampowered.com/news/app/1422450/view/680768104678033485'
paths=[]
sitemap=(root/'sitemap.xml').read_text()
for lang,c in copy.items():
 part='' if lang=='ko' else '/'+lang
 g=part+'/guide/'
 base=root/part.lstrip('/')
 guide=base/'guide'
 article=g+'lane-farming/'
 mapping={11:'map.html?layers=camp-small,camp-medium,camp-large,vault,crate,tough,snack&floor=all',12:'jungle-timers/',13:'routes.html',14:'heroes.html',15:'lane-farming/',31:''}
 def row(*keys):return nav(c[25],[link(g+mapping[i],c[i]) for i in keys])
 def edit(file,s):out(file,styles(s));paths.append(origin+'/'+file.relative_to(root).as_posix().replace('index.html',''))
 f=base/'index.html'
 html=clean(f.read_text())
 pos=html.index('<section class="download-section download-install"')
 edit(f,html[:pos]+row(12,15,13)+html[pos:])
 for name,keys in [('index.html',[12,15,11,13]),('map.html',[12,15,13]),('routes.html',[12,11,15]),('heroes.html',[31,15,13]),('comp.html',[14,15])]:
  f=guide/name
  s=clean(f.read_text())
  if name=='map.html' and 'farming-route-web.js' not in s:
   at=s.index('    <script defer src="lib/hero-pages.js">')
   s=s[:at]+'    <link rel="stylesheet" href="/guide/lib/farming-route-web.css" />\n'+''.join('    <script defer src="/guide/lib/'+n+'.js"></script>\n'for n in ['farming-routes-data','farming-route-link','farming-route-references','farming-route-web'])+s[at:]
  edit(f,s.replace('</main>',row(*keys)+'</main>'))
 names={}
 for id,slug in heroes.items():
  file=guide/'heroes'/slug/'index.html'
  html=file.read_text()
  name=re.search(r'<img class="op-portrait lg"[^>]*alt="([^"]+)"',html)
  if not name:name=re.search(r'<h2>([^<]+)',html.split('op-hero-head')[1])
  names[id]=unescape(name[1]).strip() if name else slug.replace('-',' ').title()
 for ids in roles.values():
  for i,id in enumerate(ids):
   f=guide/'heroes'/heroes[id]/'index.html'
   s=clean(f.read_text())
   s=re.sub('data-page-description="[^"]+"','data-page-description="'+e(c[30])+'"',s)
   s=re.sub('(<div class="page-heading"><div><h1>.*?</h1><p>).*?</p>',lambda m:m[1]+e(c[30])+'</p>',s,count=1)
   peers=list(dict.fromkeys([ids[i-1],ids[(i+1)%len(ids)]]))
   related=[f'<a href="{g}heroes/{heroes[q]}/"><img src="/guide/assets/portraits/{q}-small.png" width="28" height="32" loading="lazy" alt="">{e(names[q])}</a>' for q in peers]
   s=s.replace('</main>',nav(c[26],related+[link(g+'heroes.html',c[14]),link(article,c[15])])+'</main>')
   edit(f,s)
 timer=guide/'jungle-timers/index.html'
 s=clean(timer.read_text())
 s=re.sub('<section class="doc-section lo-example">.*?</section>','',s)
 s=s.replace('2026-10-23',snap['rulesReviewed']).replace(' · 2026-10-31',' · '+date).replace('"dateModified":"2026-10-31"','"dateModified":"'+date+'"')
 block='<section class="doc-section lo-example"><h2>'+c[28]+'</h2>'+p(c[8])+'<p>'+c[29]+' '+link(patch2,'Steam · 2026-11-29')+'</p></section>'
 at=s.index('</section>')+len('</section>')
 s=s[:at]+block+row(11,13,15)+s[at:]
 edit(timer,s)
 source=styles(s)
 title=c[0]+' | Lookout'
 img=origin+'/guide/assets/routes/0-mid-small.jpg'
 source=head(source.replace('/guide/jungle-timers/','/guide/lane-farming/'),title,c[1],img)
 def meta(items):
  for obj in items:
   kind=obj['@type']
   if kind=='WebPage':obj.update(name=title,description=c[1])
   if kind=='TechArticle':obj.update(headline=c[0],description=c[1],datePublished=date,dateModified=date,image=img,citation=[patch1,patch2])
   if kind=='BreadcrumbList':
    obj['itemListElement'][1].update(name=c[31],item=origin+g)
    obj['itemListElement'][2].update(name=c[0],item=origin+article)
 source=graph(source,meta)
 source=re.sub('data-page-title="[^"]+"','data-page-title="'+e(c[0])+'"',source)
 source=re.sub('data-page-description="[^"]+"','data-page-description="'+e(c[1])+'"',source)
 bands=['left','mid','right']
 plans=['small','loot','buff']
 table='<div class="doc-table"><table class="lo-route-table"><thead><tr>'+''.join('<th scope="col">'+e(t)+'</th>'for t in c[16:19])+'</tr></thead><tbody>'
 for i,band in enumerate(bands):
  table+='<tr><th scope="row">'+c[19+i]+'</th>'+''.join('<td>'+link(g+f'routes/{team}-{band}-small/',c[22])+'</td>' for team in [0,1])+'</tr>'
 table+='</tbody></table></div>'
 main='<main id="site-main" class="doc-page lo-article"><nav class="doc-breadcrumb" aria-label="Breadcrumb">'+link(part+'/','Lookout')+' / '+link(g,c[31])+'</nav>'
 main+='<header class="doc-heading"><p class="label">Deadlock · '+date+'</p><h1>'+e(c[0])+'</h1><p class="doc-lead">'+e(c[1])+'</p></header>'
 main+=section(c[2],'<p class="lo-notice">'+e(c[3])+'</p>')+section(c[4],p(c[5])+table)
 main+=section(c[6],p(c[7])+p(c[8])+link(g+mapping[12],c[12]))+section(c[9],p(c[10])+link(g+mapping[11],c[11]))
 main+=section(c[27],link(patch1,'Steam · 2026-11-26')+' · '+link(patch2,'Steam · 2026-11-29'))+row(13,14,12)+'</main>'
 edit(guide/'lane-farming/index.html',re.sub('<main .*?</main>',lambda _:main,source,flags=re.S))
 # Social cards are useful to chat clients. Only the guide and route picker belong in search.
 template=(guide/'routes.html').read_text()
 for team in [0,1]:
  for i,band in enumerate(bands):
   for j,plan in enumerate(plans):
    key=routekey(team,band,plan)
    pic=origin+'/guide/assets/routes/'+key+'.jpg'
    assert (root/'guide/assets/routes'/(key+'.jpg')).exists()
    address=g+'routes/'+key+'/'
    name=' · '.join([c[17+team],c[19+i],c[22+j]])
    h=head(template,name+' | Lookout',c[13]+' · '+name,pic)
    h=h.replace('<body ','<body data-route="'+key+'" ',1)
    h=h.replace('content="index, follow,','content="noindex, follow,')
    h=re.sub('<meta property="og:url"[^>]+>','<meta property="og:url" content="'+origin+address+'" />',h)
    h=re.sub('    <link rel="alternate".*?\\n','',h)
    h=re.sub('    <script type="application/ld\\+json">.*?</script>','',h)
    h=re.sub(r'<main id="app">.*?</main>',lambda _:'<main id="app"><h1>'+e(name)+'</h1><img style="width:100%;height:auto" src="'+pic+'" alt="'+e(name)+'">'+row(13,11,15)+'</main>',h,flags=re.S)
    out(guide/'routes'/key/'index.html',h)
 if origin+article+'</loc>' not in sitemap:
  timer_xml=next(x[0] for x in re.finditer(r'  <url>[\s\S]*?</url>',sitemap) if origin+g+'jungle-timers/</loc>' in x[0])
  sitemap=sitemap.replace('</urlset>',timer_xml.replace('/guide/jungle-timers/','/guide/lane-farming/')+'\n</urlset>')
for url in paths:
 sitemap=re.sub('(<loc>'+re.escape(url)+r'</loc>\s+<lastmod>)[^<]+',lambda m:m[1]+date,sitemap)
out(root/'sitemap.xml',sitemap)
print('Reviewed pages',len(set(paths)),'share previews',len(copy)*18)
