'use strict';
// node scripts/sync-guides.cjs /path/to/lane-electron [public-release.json]
// Reads a fixed allowlist of public modules. Never copy work directories or game files.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),app=path.resolve(process.argv[2] || path.join(root,'../lane-electron'));
const get=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const read=key=>get(path.join(root,key));
const write=(key,value)=>fs.writeFileSync(path.join(root,key),value);
const input=key=>get(path.join(app,'ui',key));
const source=get(path.join(app,'tools/build-site-guide.cjs'));
const scripts=[...source.split('const scripts = [')[1].split('];')[0].matchAll(/'([\w-]+\.js)'/g)].map(m=>m[1]);
const allow='i18n game-data item-catalog map-objectives jungle-ui hero-guide item-ko hero-types hero-builds hero-item-builds hero-ranges item-brief item-intel comp intel-ui opgg jungle-data map-points map-atlas-data map-atlas lane-route hero-meta hero-archetypes strategy-data strategy route-guide-data route-guide'.split(' ').map(s=>s+'.js');
assert.deepEqual(scripts,allow,'Review new public modules before publishing');
const files=[...allow,'i18n-zh.js','i18n-ru.js','farming-route-link.js','farming-routes-data.js'];
for(const name of files){
  const key='guide/lib/'+name;
  let data=input(name);
  // The site uses the accessible 2D controls even on devices without WebGL.
  if (name==='map-atlas.js') {
    const kinds=/  const KINDS[\s\S]+?(?=  const kind =)/;
    assert(kinds.test(data)&&kinds.test(read(key)));
    data=read(key).replace(kinds,()=>data.match(kinds)[0]);
  }
  if (name==='farming-routes-data.js') {
    // Keep only public display fields, never local evidence paths, compiler internals or selection flags.
    const raw=JSON.parse(data.split('window.FARMING_ROUTES=')[1].trim().replace(/;$/,''));
    const sources=raw.sources.map(({id,creator,title,url})=>{assert(new URL(url).protocol==='https:');return {id,creator,title,url}});
    const routes=raw.routes.map(({id,lane,faction,variant,first,requiresLaneCover,start,points,stops,slotTargets,sources,model})=>{
      const markers=stops.concat(slotTargets||[]).map(({origin})=>origin);
      assert([start,...points,...markers].every(v=>Array.isArray(v)&&v.length>=2&&v.every(Number.isFinite)));
      return {id,lane,faction,variant,first,requiresLaneCover,start,points,markers,sources,model:{totalSeconds:model.totalSeconds}};
    });
    data='window.FARMING_ROUTES='+JSON.stringify({checked:raw.checked,sources,routes})+';\n';
  }
  write(key,data);
}
for (const file of ['strategy.css','route-guide.css']) write('guide/lib/'+file,input(file));
const rules=JSON.parse(input('jungle-data.json')).rules;
const jsRules=JSON.parse(input('jungle-data.js').split('window.JUNGLE_DATA=')[1].trim().replace(/;$/,'')).rules;
assert.deepEqual(rules,jsRules,'Desktop and capture rules disagree');
const render=require(path.join(app,'tools/site-search.cjs')).createPrerender({directory:path.join(root,'guide'),scripts});
const langDirs=['','en/','zh/','ru/'];
const heroPaths=JSON.parse(read('guide/lib/hero-pages.js').split('=')[1].trim().replace(/;$/,''));
const entity=t=>t.replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&amp;','&');
const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
let release=JSON.parse(read('guide/snapshot.json'));
if(process.argv[3]) {
  const pub=JSON.parse(get(process.argv[3])),file=pub.assets.find(x=>x.name==='Lookout-Setup.exe');
  assert(!pub.draft&&!pub.prerelease&&file?.size>0&&/^v?\d+\.\d+\.\d+$/.test(pub.tag_name));
  release.version=pub.tag_name.replace(/^v/,'');release.bytes=file.size;
}
release.rules=rules;
release.sourceSHA256=crypto.createHash('sha256').update(files.map(f=>input(f)).join('\n')).digest('hex');
write('guide/snapshot.json',JSON.stringify(release,null,2)+'\n');
function stamp(s) {
  return s.replace(/(data-version>)\d+\.\d+\.\d+/g,'$1'+release.version)
    .replace(/("softwareVersion":")\d+\.\d+\.\d+/g,'$1'+release.version)
    .replace(/(data-size>[^<\d]*)\d+([^<]*<\/span>)/g,(_,a,b)=>a+Math.round(release.bytes/1048576)+b);
}
for (const dir of langDirs) {
  const lang=dir.slice(0,-1)||'ko';
  for (const [key,name,id] of [
    ['index','index.html'],['map','map.html'],['routes','routes.html'],['heroes','heroes.html'],['comp','comp.html'],
    ...Object.entries(heroPaths).map(([id,slug])=>['heroes','heroes/'+slug+'/index.html',+id])
  ]){
    const file=dir+'guide/'+name,html=read(file);
    const value=k=>entity(html.match(new RegExp('data-page-'+k+'="([^"]*)"'))[1]);
    const main=render(key,lang,value('description'),value('title'),id).replace(/[ \t]+$/gm,'');
    assert(main.includes('<h1')&&!main.includes('undefined</'),'Failed to render '+file);
    const slot=/<main id="app">[\s\S]*?<\/main>/;
    assert(slot.test(html));
    write(file,stamp(html.replace(slot,()=>'<main id="app">'+main+'</main>')));
  }
  const timer=dir+'guide/jungle-timers/index.html';
  let n=0;
  const data=read(timer).replace(/(<tr><th>[^<]+<\/th>)<td>\d+:\d\d<\/td><td>\d+:\d\d<\/td>/g,(_,head)=>{
    const r=rules[['weak','medium','strong','vault'][n++]];
    return head+'<td>'+time(r.first)+'</td><td>'+time(r.respawn)+'</td>';
  });
  assert.equal(n,4);
  write(timer,stamp(data));
}
const xml=read('sitemap.xml');
for (const [,url] of xml.matchAll(/<loc>https:\/\/obeloworks\.com\/([^<]*)<\/loc>/g)){
  const file=url+(!url||url.endsWith('/')?'index.html':'');
  const html=read(file),next=stamp(html);
  if(html!==next)write(file,next);
}
console.log('Synced '+files.length+' modules, '+(Object.keys(heroPaths).length*4)+' hero pages, '+release.version, release.sourceSHA256);
