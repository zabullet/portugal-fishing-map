{
const $=i=>document.getElementById(i),{status,nextOpen,add,iso,at,holiday}=Rules;
const today=()=>iso(new Date());
/* ---------- language ---------- */
const LANGS={en:'English',es:'Español',pt:'Português'};
let LANG='en',DATA={};
// interface text from ui.js, with {0} {1} filled in; text() looks up a sentence that came from the data
const T=(s,...a)=>{const u=UI[s],t=LANG=='en'||!u?s:u[LANG=='es'?0:1];return a.length?t.replace(/\{(\d)\}/g,(m,i)=>a[i]):t};
const text=s=>s&&(DATA[s]??s),fish=k=>T(NAMES[k]);
const MONTHS={en:'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec',es:'ene feb mar abr may jun jul ago sep oct nov dic',pt:'jan fev mar abr mai jun jul ago set out nov dez'},WEEK={en:'Mon Tue Wed Thu Fri Sat Sun',es:'lun mar mié jue vie sáb dom',pt:'seg ter qua qui sex sáb dom'};
let MON=MONTHS.en.split(' '),DAY=WEEK.en.split(' ');
const num=x=>LANG=='en'?String(x):String(x).replace('.',',');
const short=d=>+d.slice(-2)+' '+MON[+d.slice(-5,-3)-1],long=d=>DAY[Rules.weekday(d)]+(LANG=='pt'?', ':' ')+short(d)+' '+d.slice(0,4);
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const[a,v]of Object.entries(p))a=='class'?e.className=v:a in e?e[a]=v:e.setAttribute(a,v);e.append(...k.filter(x=>x!=null&&x!==''));return e};
const soon=d=>short(d)+(d.slice(0,4)!=S.date.slice(0,4)?' '+d.slice(0,4):''),span=w=>w.map(x=>T('{0} to {1}',short(x[0]),short(x[1]))).join(', ');
const plain=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const slug=z=>z.id.normalize('NFD').replace(/[^A-Za-z0-9-]+/g,m=>m=='/'?'-':'');
const NAMES={'Truta-de-rio / truta-fário':'Brown trout','Barbo':'Barbel','Boga':'Iberian nase (boga)','Escalo do Norte':'Northern chub (escalo)','Escalo do Sul':'Southern chub (escalo)','Achigã':'Largemouth bass','Carpa':'Carp','Perca-sol':'Pumpkinseed','Pimpão':'Goldfish (pimpão)','Pimpão-cinzento':'Prussian carp','Bordalo':'Bordalo','Tenca':'Tench','Truta arco-íris':'Rainbow trout','Lagostim-vermelho':'Red swamp crayfish','Lagostim-sinal':'Signal crayfish','Ruivaco':'Ruivaco','Perca-europeia':'European perch','Alburno / ablete':'Bleak','Peixe-gato':'Catfish (peixe-gato)','Chanchito':'Chanchito','Góbio':'Gudgeon','Siluro':'Wels catfish','Rutilo / ruivo / gardon':'Roach','Gambúsia':'Mosquitofish','Enguia':'Eel','Lúcio':'Pike','Lucioperca':'Zander','Tainha / muge':'Mullet'};
const WORD={open:'Open',closed:'Closed',check:'Check first',none:'Species not listed'};
let Z=[],byId={},sel=null,S={date:today(),species:'',q:'',fState:'',fKind:'',fKeep:'',fDist:'',fFree:''};
const FIELDS=['species','q','fState','fKind','fKeep','fDist','fFree'];

/* ---------- map ---------- */
const PT=[[36.9,-9.55],[42.2,-6.15]];
const map=L.map('map',{zoomControl:false,minZoom:6,maxZoom:17,maxBounds:[[34.5,-14],[44.5,-2]],zoomSnap:.5,attributionControl:false});
L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);
L.control.attribution({prefix:false,position:'bottomright'}).addAttribution('<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors (ODbL)</a>, <a href="https://overturemaps.org">Overture</a>, <a href="https://icnf.pt/pesca">ICNF</a>').addTo(map);
map.fitBounds(PT);
const R={};['land','water','roads','free','casing','zones'].forEach((p,i)=>{map.createPane(p).style.zIndex=300+i*10;if(p!='zones')map.getPane(p).style.pointerEvents='none';R[p]=L.canvas({pane:p,padding:.25,tolerance:p=='zones'?9:0})});
map.createPane('names').style.zIndex=345;map.getPane('names').style.pointerEvents='none';   // under the zones, so names never hide one
const labels=L.layerGroup().addTo(map);let written=[];     // river names on screen: [box, name, point on the river]
const CAPITAL=new Set('Lisboa,Porto,Braga,Bragança,Viana do Castelo,Vila Real,Viseu,Guarda,Aveiro,Coimbra,Castelo Branco,Leiria,Santarém,Portalegre,Évora,Setúbal,Beja,Faro'.split(','));
const dark=()=>getComputedStyle(document.documentElement).colorScheme=='dark'||(getComputedStyle(document.documentElement).colorScheme!='light'&&matchMedia('(prefers-color-scheme:dark)').matches);
const PAL={light:{land:'#fbfbf2',edge:'#d8c5ae',abroad:'#e9e8df',water:'#a4cfe0',river:'#8fc0d5',road1:'#cf9a6b',road2:'#d9b894',road3:'#e3d3bd',road4:'#e3d9ca',open:'#0a55b5',closed:'#b3341f',check:'#e09a00',none:'#8b979c',case:'#ffffff',ring:'#13242e',sel:'#d6127e'},
dark:{land:'#1b2f38',edge:'#46565a',abroad:'#13222a',water:'#2d5f78',river:'#2f637c',road1:'#8a6749',road2:'#6e5743',road3:'#4b4a44',road4:'#3a4346',open:'#62b0ff',closed:'#ff8f78',check:'#ffc857',none:'#7d9097',case:'#0a161d',ring:'#0a161d',sel:'#ff5cab'}};
let C=PAL[dark()?'dark':'light'];
function decode(a,k){let y=a[0],x=a[1];const o=[[y/k,x/k]];for(let i=2;i<a.length;i+=2){y+=a[i];x+=a[i+1];o.push([y/k,x/k])}return o}
const styled=[],groups={near:L.layerGroup(),mid:L.layerGroup(),far:L.layerGroup().addTo(map)},names=[];
const LOOK={land:c=>({fillColor:c.land,fillOpacity:1,color:c.edge,weight:.8}),abroad:c=>({fillColor:c.abroad,fillOpacity:1,color:c.edge,weight:.6}),
 lake:c=>({fillColor:c.water,fillOpacity:1,color:c.river,weight:.5}),river:c=>({color:c.river,weight:1.4}),stream:c=>({color:c.river,weight:1}),
 road1:c=>({color:c.road1,weight:2}),road2:c=>({color:c.road2,weight:1.4}),road3:c=>({color:c.road3,weight:1.1}),road4:c=>({color:c.road4,weight:1})};
function addBase(rows,k,where){
  const big={};
  for(const[t,n,g]of rows){
    if(!LOOK[t]){const s=n.replace(/ \(.*/,''),cap=t!='village'&&t!='hamlet'&&CAPITAL.has(s);names.push({t:cap?'city':t=='city'?'town':t,n:s,p:[g[0],g[1]],pop:g[2]+(cap?1e9:0),z:where=='near'?(t=='village'?11:12.5):cap?6:t=='city'?7.5:g[2]>8000?8.5:10});continue}
    const parts=g.map(a=>decode(a,k));
    if(n&&(t=='river'||t=='lake'||t=='stream'))names.push({t:'riv',n,parts,z:t=='stream'?13:t=='lake'?11.5:10.5});
    (big[t]??=[]).push(...parts);
  }
  const mk=(t,part)=>{
    const poly=t=='land'||t=='lake'||t=='abroad',pane=t.startsWith('road')?'roads':poly&&t!='lake'?'land':'water';
    // rings in one multipolygon would cut holes where they overlap, so every ring is its own part
    const o={...LOOK[t](C),renderer:R[pane],pane,interactive:false,smoothFactor:1.3};
    const l=poly?L.polygon(part.map(r=>[r]),o):L.polyline(part,o);
    l.addTo(where?groups[where]:groups[t=='road3'||t=='road2'||t=='river'?'mid':'far']);styled.push([l,t]);
  };
  for(const t of['abroad','land','lake','river','stream','road4','road3','road2','road1'])if(big[t]){const n=t=='river'||t=='lake'||t=='stream'?250:1e9;for(let i=0;i<big[t].length;i+=n)mk(t,big[t].slice(i,i+n))}
}
let detail=0;
function zoomed(){
  const z=map.getZoom(),tog=(g,on)=>on?map.hasLayer(g)||map.addLayer(g):map.hasLayer(g)&&map.removeLayer(g);
  tog(groups.mid,z>=7.5);tog(groups.near,z>=11);
  if(z>=11&&!detail){detail=1;busy(T('Loading local detail…'));get('detail.json').then(r=>{addBase(r,1e5,'near');busy();drawLabels()}).catch(()=>{detail=0;busy()})}
  for(const s of Z)place(s);
  freeView();
  drawLabels();
}
function drawLabels(){
  labels.clearLayers();written=[];
  const z=map.getZoom(),b=map.getBounds(),size=map.getSize(),used=[],rank={city:0,town:1,riv:2,village:3,hamlet:4};let n=0;
  const c=[];
  for(const x of names){
    if(z<x.z)continue;
    if(x.parts){let best=null,bd=1e9;const m=b.getCenter(),B=b.pad(-.08);for(const p of x.parts)for(let i=0;i<p.length;i+=3){const q=p[i];if(q[0]<B.getSouth()||q[0]>B.getNorth()||q[1]<B.getWest()||q[1]>B.getEast())continue;const d=(q[0]-m.lat)**2+(q[1]-m.lng)**2;if(d<bd){bd=d;best=q}}if(best)c.push([x,best])}
    else if(b.contains(x.p))c.push([x,x.p]);
  }
  c.sort((a,b)=>rank[a[0].t]-rank[b[0].t]||(b[0].pop||0)-(a[0].pop||0));
  const dots=z<10.5?Z.filter(q=>q.vis).map(q=>map.latLngToContainerPoint(q.p)):[];   // names step aside for zone markers
  const max=size.x*size.y/(z<7.5?9e3:18e3);
  for(const[x,p]of c){
    if(n>max)break;
    const q=map.latLngToContainerPoint(p),g=x.t=='riv'?26:8,w=x.n.length*(x.t=='city'?8.4:7)+g,h=(x.t=='city'?14:10)+g;
    let r=null,least=9,at=null;
    for(const[dx,dy]of x.t=='riv'||!dots.length?[[0,0]]:[[0,0],[-w/2,0],[w/2,0],[0,-13],[0,13],[-w/2,-13],[w/2,-13],[-w/2,13],[w/2,13]]){
      const X=q.x+dx,Y=q.y+dy,k=[X-w/2,Y-h/2,X+w/2,Y+h/2];
      if(k[0]<0||k[2]>size.x||k[1]<0||k[3]>size.y-34||used.some(u=>u[0]<k[2]&&u[2]>k[0]&&u[1]<k[3]&&u[3]>k[1]))continue;
      const hit=dots.reduce((a,d)=>a+(d.x>k[0]-6&&d.x<k[2]+6&&d.y>k[1]-6&&d.y<k[3]+6),0);
      if(hit<least){least=hit;r=k;at=[dx,dy]}
      if(!hit)break;
    }
    if(!r||least>(x.t=='city'?1:0))continue;
    used.push(r);n++;if(x.t=='riv')written.push([r,x.n,p]);labels.addLayer(L.marker(p,{pane:'names',interactive:false,keyboard:false,icon:L.divIcon({className:'lab',iconSize:[0,0],html:el('span',{class:x.t,style:`left:${at[0]}px;top:${at[1]}px`},x.n)})}));
  }
}

/* ---------- zones on the map ---------- */
const onMap=L.featureGroup().addTo(map);
function zoneLayer(z){
  const parts=(z.g||[]).map(([poly,...r])=>[poly,r.map(a=>decode(a,1e5))]),b=L.latLngBounds([]);
  z.bits=[];z.under=[];
  for(const[poly,r]of parts){
    r[0].forEach(p=>b.extend(p));
    const mk=(pane,o)=>poly?L.polygon(r,{pane,renderer:R[pane],...o}):L.polyline(r[0],{pane,renderer:R[pane],...o});
    if(!poly)z.under.push(mk('casing',{interactive:false}));
    z.bits.push(mk('zones',{}));
  }
  z.dot=L.circleMarker(z.p,{pane:'zones',renderer:R.zones});
  z.bounds=b.isValid()?b:L.latLng(z.p).toBounds(4000);
  z.group=L.featureGroup();
  z.group.on('click',e=>{L.DomEvent.stopPropagation(e);show(z)}).bindTooltip(()=>el('span',{},el('b',{},z.n),': '+T(WORD[z.now.s])),{sticky:true,direction:'top',offset:[0,-8]});
}
function paint(z){
  const s=z.now.s,c=C[s],me=z==sel,dash=z.ap?'7 7':null;
  z.bits.forEach(l=>l.setStyle({color:me?C.sel:c,weight:me?6:4,opacity:1,fillColor:c,fillOpacity:s=='closed'?.18:.5,dashArray:dash,...(l instanceof L.Polygon?{weight:me?4:2}:{})}));
  z.under.forEach(l=>l.setStyle({color:C.case,weight:me?10:7,opacity:.9}));
  z.dot.setStyle({radius:me?9:s=='none'?4:6,color:me?C.sel:s=='open'?C.case:s=='closed'?C.closed:C.ring,weight:me?4:s=='closed'?3:1.5,fillColor:s=='closed'?C.case:c,fillOpacity:1,dashArray:null});
}
function place(z){
  if(!z.group)return;
  const big=map.getZoom()>=10.5,dot=!big||!z.bits.length,line=map.getZoom()>=8.5;
  const set=(l,on)=>on?z.group.hasLayer(l)||z.group.addLayer(l):z.group.hasLayer(l)&&z.group.removeLayer(l);
  z.under.forEach(l=>set(l,line));z.bits.forEach(l=>set(l,line));set(z.dot,dot);
  if(z.vis&&!onMap.hasLayer(z.group))onMap.addLayer(z.group);else if(!z.vis&&onMap.hasLayer(z.group))onMap.removeLayer(z.group);
}
let relabel;const labelsSoon=()=>{clearTimeout(relabel);relabel=setTimeout(drawLabels,60)};

/* ---------- rivers and reservoirs outside the zones ---------- */
let TILES={};   // map squares: name -> how far their rivers reach [south, west, north, east], from waters.json
let N=null,REF={},BANS={},NAMESX=null;const tiles={},freeOn=()=>S.fFree!='no'&&!S.fKeep;
const freeNow=k=>{const[c,x]=k.split('|');return Rules.water(N,c,+x,S.date,S.species)};
const LAKE='lu5BP';
function freeStyle(k,far){
  const s=freeNow(k).s,lake=LAKE.includes(k[0]),kind=S.fKind=='r'&&lake||S.fKind=='s'&&!lake,hide=!freeOn()||kind||(S.fState&&s!='open'&&!(S.fState=='oc'&&s=='check'));
  const big=k.endsWith('1');
  return{color:C[s],weight:lake?1.2:far?1.3:big?2.6:1.5,opacity:hide?0:s=='none'?.5:.8,fillColor:C[s],fillOpacity:hide||!lake?0:s=='closed'?.22:.42,dashArray:k[0]=='m'||k[0]=='u'?'5 5':null};
}
function freeLayers(rows,k,far){
  const G={},recs=[];
  for(const[n,c,ref,x,big,g]of rows){
    const lake=LAKE.includes(c)&&!far,parts=lake?g.map(p=>p.map(q=>decode(q,k))):g.map(q=>decode(q,k));
    (G[`${c}|${x}|${big}`]??=[]).push(...parts);
    {let a=90,b=180,d=-90,e=-180;for(const p of(lake?parts.flat():parts))for(const q of p){if(q[0]<a)a=q[0];if(q[0]>d)d=q[0];if(q[1]<b)b=q[1];if(q[1]>e)e=q[1]}recs.push({free:1,n,c,ref,x,big,parts,lake,box:[a,b,d,e]})}
  }
  const ls=Object.entries(G).map(([k,p])=>{const o={pane:'free',renderer:R.free,interactive:false,smoothFactor:far?1:1.4,...freeStyle(k,far)};const l=LAKE.includes(k[0])?L.polygon(p,o):L.polyline(p,{...o,fill:false});l.k=k;l.far=far;return l});
  return{group:L.layerGroup(ls),ls,recs};
}
let far=null;
function freeView(){
  if(!N)return;
  const near=map.getZoom()>=8.5,b=map.getBounds().pad(.1);
  if(far)near||!freeOn()?map.removeLayer(far.group):map.addLayer(far.group);
  const want=new Set;
  if(near&&freeOn())for(const[k,[s,w,n,e]]of Object.entries(TILES))if(s<=b.getNorth()&&n>=b.getSouth()&&w<=b.getEast()&&e>=b.getWest())want.add(k);
  for(const k of want){
    if(!tiles[k]){tiles[k]={};get(`water/${k}.json`).then(r=>{Object.assign(tiles[k],freeLayers(r,1e5));freeView();if(sel?.free)mark(sel);aimed()}).catch(()=>delete tiles[k])}
    else if(tiles[k].group&&!map.hasLayer(tiles[k].group)){tiles[k].ls.forEach(l=>l.setStyle(freeStyle(l.k)));map.addLayer(tiles[k].group)}
  }
  for(const k in tiles)if(!want.has(k)&&tiles[k].group&&map.hasLayer(tiles[k].group))map.removeLayer(tiles[k].group);
}
function freePaint(){if(!N)return;for(const t of[far,...Object.values(tiles)])t?.ls?.forEach(l=>{if(map.hasLayer(t.group))l.setStyle(freeStyle(l.k,l.far))})}
// p: where on the map. name: only this river, and look a little further for it
function hitFree(p,name){
  const low=map.getZoom()<8.5;
  if(!N||!freeOn()||low&&!far)return null;
  const q=map.latLngToLayerPoint(p),tol=name||matchMedia('(pointer:coarse)').matches?18:9,pad=tol*360/(256*2**map.getZoom());let best=null,bd=tol,on=null;
  for(const t of low?[far]:Object.values(tiles))if(t.recs&&map.hasLayer(t.group))for(const r of t.recs){
    if(name&&r.n!=name)continue;
    const b=r.box;if(p.lat<b[0]-pad||p.lat>b[2]+pad||p.lng<b[1]-pad||p.lng>b[3]+pad||freeStyle(`${r.c}|${r.x}|${r.big}`).opacity==0)continue;
    if(r.lake){for(const rings of r.parts){let inside=false;for(const a of rings)for(let i=0,j=a.length-1;i<a.length;j=i++)if((a[i][0]>p.lat)!=(a[j][0]>p.lat)&&p.lng<(a[j][1]-a[i][1])*(p.lat-a[i][0])/(a[j][0]-a[i][0])+a[i][1])inside=!inside;if(inside&&bd>4){bd=4;best=r}}continue}
    const reach=low?1:.05;
    for(const a of r.parts){let u=null;for(const v of a){if(Math.abs(v[0]-p.lat)>reach||Math.abs(v[1]-p.lng)>reach){u=null;continue}const w=map.latLngToLayerPoint(v);if(u){const d=L.LineUtil.pointToSegmentDistance(q,u,w)-(r.n?1:0);if(d<bd){bd=d;best=r;on=[u,w]}}u=w}}
  }
  if(best&&low)return{...best,low,on:map.layerPointToLatLng(L.LineUtil.closestPointOnSegment(q,...on))};
  return best&&{...best,at:[p.lat,p.lng],now:Rules.water(N,best.c,best.x,S.date,S.species)};
}
// the whole-country view holds simplified lines, so a click there zooms in first and picks the river once its detail has loaded
let aim=null;
function aimed(){if(!aim||map.getZoom()<8.5)return;const h=hitFree(aim.p,aim.n);if(h&&!h.low){aim=null;show(h)}}
function named(q){const w=written.find(([b])=>q.x>=b[0]+12&&q.x<=b[2]-12&&q.y>=b[1]+8&&q.y<=b[3]-8);return w&&hitFree(L.latLng(w[2]),w[1])}
function pickFree(e){
  const h=hitFree(e.latlng)||named(e.containerPoint);aim=null;if(!h)return;
  if(!h.low)return show(h);
  aim={p:h.on,n:h.n};map.setView(h.on,10);aimed();
}
const picked=L.layerGroup().addTo(map);
function mark(f){      // draw the chosen river again, in the selection colour
  picked.clearLayers();if(!f?.free)return;
  const b=f.box,near=r=>r.n==f.n&&r.c==f.c&&r.ref==f.ref&&(!f.n?r.box.every((v,i)=>v==b[i]):r.box[0]<b[2]+.25&&r.box[2]>b[0]-.25&&r.box[1]<b[3]+.3&&r.box[3]>b[1]-.3);
  if(!b)return;
  for(const k in tiles)for(const r of tiles[k].recs||[])if(near(r)){const o={pane:'casing',renderer:R.casing,interactive:false,color:C.sel,weight:4.5,fillOpacity:.15};picked.addLayer(r.lake?L.polygon(r.parts,o):L.polyline(r.parts,o))}
}
const WATERTYPE={g:'River under the general national rules',l:'Still water under the general national rules',t:'ICNF trout water',m:'Possibly an ICNF trout water',u:'Reservoir among ICNF trout waters',5:'Reservoir with its own trout season',b:'Border river',B:'Border reservoir',s:'Tidal water',p:'River with a local fishing ban',P:'Still water with a local fishing ban',x:'ICNF trout water, not located'};
function freeReason(f){
  const w=f.now.why,sp=S.species?fish(S.species):'',ref=REF[f.ref];
  const t={ban:'No fishing here at any time of year',tidal:'Below the tidal limit, maritime rules apply. This map does not cover them',any:'At least one species is in season',border:'In season under Portuguese rules, but border waters can have their own agreement with Spain',
   maybe:'ICNF lists a trout stream joining {0} near here that could not be matched to a line. If this is it, all fishing is closed now',
   basin:'This reservoir sits among listed trout waters, and ICNF does not say clearly whether it counts as one',part:'Brown trout stay open to 31 August on only part of this river',
   troutwater:f.now.s=='open'?'In season for listed trout waters':'Listed trout water: all fishing stops outside 1 March to 31 July',troutban:'{0} may not be fished in trout waters',five:'Brown trout season here is 1 April to 30 September',
   august:'Brown trout stay open here until 31 August',nonational:'The national calendar does not give a season for this species',season:f.now.s=='open'?'In season under the national calendar':'Closed season under the national calendar'}[w]||'';
  return T(t,w=='maybe'?(ref?ref.n:T('this river')):sp);
}
function freeView2(f){
  const out=[],back=el('button',{id:'back'},'‹\u00a0'+T('All zones'));back.addEventListener('click',()=>show(null));
  const ref=REF[f.ref],lake=LAKE.includes(f.c),trout=f.c=='t'||f.c=='x',miss=f.c=='x';
  f.now=Rules.water(N,miss?'t':f.c,f.x||0,S.date,S.species);
  let nx='';if(f.now.s=='closed')for(let i=1;i<400;i++){const d=add(S.date,i),y=Rules.water(N,miss?'t':f.c,f.x||0,d,S.species);if(y.s=='open'||y.s=='check'){nx='. '+T(y.s=='open'?'Opens {0}':'May open {0}',soon(d));break}}
  out.push(back,el('h2',{},f.n||T(lake?'Unnamed reservoir':'Unnamed stream')),el('p',{class:'soft'},[T('Outside the concessions'),f.where].filter(Boolean).join(' ·\u00a0')),
   el('p',{class:'state '+f.now.s},el('span',{class:'dot '+f.now.s}),` ${f.now.s=='none'?T('Not covered'):T('{0} on {1}',T(WORD[f.now.s]),long(S.date))}`),el('p',{},[S.species&&f.now.s=='open'?T('For {0}',fish(S.species)):'',freeReason(f)+nx].filter(Boolean).join('. ')));
  if(miss)out.push(el('div',{class:'warn'},el('p',{},T('ICNF lists this stream as trout water, but it could not be found on the map{0}. The rules below still apply to it.',ref&&f.where?' ('+f.where+')':''))));
  const ban=BANS[f.ref];
  if(ban)out.push(...banBox(ban));
  else if(f.c!='s')out.push(...bansOn(b=>b.w.includes(f.n)));
  if(trout&&ref?.q)out.push(el('div',{class:'warn'},el('p',{},text(ref.q))));
  const c0=f.box?[(f.box[0]+f.box[2])/2,(f.box[1]+f.box[3])/2]:null,base=plain(f.n);
  const zs=base&&c0?Z.filter(z=>plain(z.w).split(/;\s*/).some(w=>w==base)&&Math.hypot(z.p[0]-c0[0],(z.p[1]-c0[1])*.76)<.45):[];
  if(zs.length)out.push(el('h3',{},T('Concessions on this water')),el('p',{class:'soft'},T('Inside these, the concession’s own rules and licence apply.')),...zs.map(z=>{const b=el('button',{class:'zl'},el('span',{class:'dot '+z.now.s}),' '+z.n+': '+T(WORD[z.now.s]).toLowerCase());b.addEventListener('click',()=>show(z,1));return b}));
  if(f.c!='s'&&!ban){
    out.push(el('h3',{},T('Rules')),dl([['Type',T(WATERTYPE[f.c])],['Licence',T('General fishing licence. No concession licence outside the zones')],trout?['Rods',T('One rod only')]:['',''],
     ['ICNF listing',ref&&trout?`${ref.n} (${f.ref}): ${ref.e.join('; ')}`:''],['Trout season',text(ref?.x)||''],
     ['Position',trout&&ref?.a?T('The end of the trout stretch is approximate on this map'):'']]),
     el('p',{class:'soft',style:'margin-top:8px'},T('Fishing can still be banned locally, for example near dams and fish passes or in protected areas. This map holds only a few of those bans.')));
    out.push(el('h3',{},T('Seasons and limits')),el('div',{class:'months','aria-hidden':'true'},...MON.map(m=>el('span',{},m[0].toUpperCase()))));
    const still='lu5B'.includes(f.c)?1:0;
    for(const p of Object.keys(N).sort((a,b)=>(b==S.species)-(a==S.species))){
      const o=N[p],w=p=='Truta-de-rio / truta-fário'&&f.c=='5'?[['04-01','09-30']]:p=='Truta-de-rio / truta-fário'&&f.x==1?[['03-01','08-31']]:trout?o.t:still?o.l:o.g;
      const when=!w.length?T('Not allowed in trout waters'):w.length==1&&w[0][0]=='01-01'&&w[0][1]=='12-31'?T('All year'):span(w);
      const ret={'may be kept':'May be kept','release mandatory':'Must be released'}[o.r[still]]||(/except stretches/.test(o.r[still])?(still?'May be kept':'Must not be returned to the water'):'Must not be returned to the water');
      out.push(el('div',{class:'sp'+(p==S.species?' me':'')},el('div',{},el('b',{},fish(p)),plain(p)==plain(fish(p))?'':el('span',{class:'soft'},' '+p)),w.length?bar(w):'',el('div',{},when),el('div',{class:'soft'},[T(ret),o.m[still]&&T('min {0} cm',num(o.m[still]))].filter(Boolean).join(', '))));
    }
    if(f.c=='m'||f.c=='u')out.push(el('p',{class:'soft'},T('If this is trout water, every season above is cut to 1 March to 31 July.')));
  }
  const at=f.at||f.mid;if(at)out.push(el('h3',{},T('Where it is')),el('p',{},cc(...at)),el('div',{class:'links'},link(`https://www.google.com/maps/search/?api=1&query=${at[0]},${at[1]}`,'Google Maps'),link(`https://www.openstreetmap.org/?mlat=${at[0]}&mlon=${at[1]}#map=14/${at[0]}/${at[1]}`,'OpenStreetMap')));
  out.push(el('h3',{},T('ICNF documents')),el('div',{class:'links'},link('https://www.icnf.pt/api/file/doc/87075de8bab93a1c',T('National calendar')),link('https://www.icnf.pt/api/file/doc/41e5094993c716dd',T('Trout waters list')),link('https://icnf.pt/pesca/pescaludicaedesportiva/calendarios',T('Calendars and exceptions'))));
  $('zone').replaceChildren(...out.filter(Boolean));
}
const banBox=b=>[el('div',{class:'warn'},el('p',{},el('b',{},b.n)),el('p',{},text(b.r)+'.'),b.e?el('p',{},T('Exceptions: ')+text(b.e)+'.'):'',b.o?el('p',{class:'soft'},text(b.o)+'.'):'',el('div',{class:'links'},link(b.u,text(b.s))))];
const bansOn=(test,t='Part of this river is closed all year.')=>Object.values(BANS).filter(test).flatMap(b=>[el('p',{},el('b',{},T(t))),...banBox(b)]);
/* search among named waters */
function freeSearch(q){
  if(!NAMESX||q.length<3||!freeOn())return[];
  const hit=[];for(const x of NAMESX){const h=x.h??=plain(x[0]);const i=h.indexOf(q);if(i>=0)hit.push([i&&h[i-1]!=' '?2:h==q||h.endsWith(' '+q)?0:1,{t:0,p:0,P:0,g:1,l:1}[x[1]]??2,x])}
  return hit.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,40).map(h=>h[2]);
}
const asFree=x=>({free:1,n:x[0],c:x[1],ref:x[2],x:x[1]=='x'?0:extOf(x),big:1,box:x[3],mid:x[4],where:x[5]});
const extOf=x=>{const t=REF[x[2]]?.x;return!t?0:/only downstream/.test(t)?2:1};

/* ---------- list ---------- */
function reason(z){
  const n=z.now,sp=S.species?fish(S.species):'';
  const nx=nextOpen(z,S.date,S.species),opens=nx?T(nx.s=='open'?'Opens {0}':'May open {0}',soon(nx.d)):'';
  const t={closed:{zone:'No fishing in this zone',season:sp?'{0}: closed season':'Closed season',weekday:holiday(S.date)?'In season, but no fishing on this holiday':'In season, but no fishing on this weekday'},
   check:{zone:'Current position unclear',expired:'The concession term has ended by this date',season:'The notice and the general closed season differ or do not say',general:'The notice allows fish in general but does not name this species',somedays:'In season, but only some days or stretches',nodays:'In season, but the notice does not say which weekdays'},
   open:{notice:''},none:{unlisted:'The notice does not mention this species'}}[n.s][n.why];
  return[T(t,sp),opens].filter(Boolean).join('. ');
}
function refresh(){
  const q=plain(S.q),n={open:0,closed:0,check:0,none:0};
  for(const z of Z){
    z.now=status(z,S.date,S.species);
    const f=(!q||z.hay.includes(q))&&(!S.fKind||z.k==S.fKind||z.k=='m')&&(!S.fDist||z.d.includes(S.fDist))&&(!S.fKeep||(S.fKeep=='cr'?z.m=='catch_and_release_only':z.m=='keep_allowed'||z.m=='mixed'));
    if(f)n[z.now.s]++;
    z.vis=f&&(!S.fState||z.now.s=='open'||(S.fState=='oc'&&z.now.s=='check'))||z==sel;
    paint(z);place(z);
  }
  labelsSoon();
  $('counts').replaceChildren(...['open','closed','check','none'].filter(k=>k!='none'||n.none).map(k=>el('span',{class:k},el('span',{class:'dot '+k}),' ',el('b',{},n[k]),' '+T({open:'open',closed:'closed',check:'to check',none:'not listed'}[k]))));
  $('counts').prepend(el('span',{class:'soft'},T('Zones: ')));
  freePaint();
  const fs=freeSearch(q);
  const o={open:0,check:1,closed:2,none:3},v=Z.filter(z=>z.vis).sort((a,b)=>o[a.now.s]-o[b.now.s]||a.n.localeCompare(b.n,'pt'));
  $('list').replaceChildren(...(v.length?v.map(z=>{const b=el('button',{},el('span',{class:'dot '+z.now.s}),el('span',{},el('b',{},z.n),el('small',{},[z.c||z.d.join(', '),reason(z)].filter(Boolean).join('. '))));b.addEventListener('click',()=>show(z,1));return el('li',{},b)}):[el('li',{class:'soft',style:'padding:16px'},T('No zones match. Clear a filter or change the date.'))]),...(fs.length?[el('li',{class:'head'},T('Outside the concessions')),...fs.map(x=>{const f=asFree(x),n=Rules.water(N,f.c=='x'?'t':f.c,f.x,S.date,S.species),b=el('button',{},el('span',{class:'dot '+n.s}),el('span',{},el('b',{},f.n),el('small',{},[f.where,T(WATERTYPE[f.c])].filter(Boolean).join('. '))));b.addEventListener('click',()=>show(f,1));return el('li',{},b)})]:[]));
  const f=['fState','fKind','fKeep','fDist','fFree'].filter(k=>S[k]).length;$('filterText').textContent=f?T('More filters ({0} on)',f):T('More filters');
  $('gripText').textContent=sel?sel.n||'':T('{0}: {1} open',short(S.date),n.open);
  if(sel)sel.free?freeView2(sel):detailView(sel);
  try{localStorage.setItem('pfz',JSON.stringify({species:S.species,lang:chosen}))}catch{}
}

/* ---------- one zone ---------- */
const KEEP={keep:'May be kept',release_mandatory:'Must be released',return_prohibited:'Must not be returned to the water',unspecified:''};
function doy(d){const[m,x]=d.split('-').map(Number);return(Date.UTC(2024,m-1,x)-Date.UTC(2024,0,1))/864e5}
function bar(w){
  const y=el('div',{class:'year','aria-hidden':'true'});
  for(const[a,b]of w)for(const[p,q]of a<=b?[[doy(a),doy(b)+1]]:[[doy(a),366],[0,doy(b)+1]])y.append(el('i',{style:`left:${p/3.66}%;width:${(q-p)/3.66}%`}));
  y.append(el('u',{style:`left:${(doy(S.date.slice(5))+.5)/3.66}%`}));return y;
}
const link=(h,t)=>el('a',{href:h,target:'_blank',rel:'noopener'},t);
const dl=r=>el('dl',{},...r.filter(x=>x[1]!=null&&x[1]!=='').flatMap(([a,b])=>[el('dt',{},T(a)),el('dd',{},...(Array.isArray(b)?b:[b]))]));
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const cc=(a,b)=>`${a.toFixed(5)}, ${b.toFixed(5)}`;
function detailView(z){
  const yrs=String(z.ny||'').match(/20\d\d/g),late=yrs&&!/onward/.test(z.ny)&&Math.max(...yrs)<+S.date.slice(0,4);
  const out=[],r=reason(z),back=el('button',{id:'back'},'‹\u00a0'+T('All zones'));back.addEventListener('click',()=>show(null));
  out.push(back,el('h2',{},z.n),el('p',{class:'soft'},[z.w&&z.w!=z.n?z.w:'',z.c,z.d.join(', ')].filter(Boolean).join(' ·\u00a0')),
   el('p',{class:'state '+z.now.s},el('span',{class:'dot '+z.now.s}),' '+(z.now.s=='none'?T(WORD.none):T('{0} on {1}',T(WORD[z.now.s]),long(S.date)))),
   el('p',{},[S.species&&z.now.s=='open'?T('For {0}',fish(S.species)):'',r].filter(Boolean).join('. ')),late?el('p',{class:'soft'},T('These dates come from the notice for {0}. A newer notice may change them.',text(z.ny))):'',z.sn?el('p',{},text(z.sn)):'',z.s?el('p',{},text(z.s)):'');
  if(z.fl||z.is_)out.push(el('div',{class:'warn'},z.fl?el('p',{},el('b',{},T('Check: ')),text(z.fl)):'',z.is_?el('details',{},el('summary',{},T('Remarks from reading the notice')),...z.is_.split(/;\s+(?=[A-Z])/).map(t=>el('p',{},text(t)))):''));
  out.push(...bansOn(b=>b.z.includes(z.id),'The protected area next to this zone is closed all year.'));
  const P=(z.li||[]).map(l=>l[2]).filter(x=>x!=null),eur=x=>{const v=Number.isInteger(x)?x:x.toFixed(2);return LANG=='en'?'€'+v:num(v)+' €'};
  const price=P.length?(Math.min(...P)==Math.max(...P)?eur(P[0]):T('{0} to {1}',eur(Math.min(...P)),eur(Math.max(...P)))):null;
  out.push(el('h3',{},T('Fishing here')),dl([['Days',cap(text(z.fd))],['Hours',cap(text(z.fh))],['Night',z.nf&&T(cap(z.nf))],['Keeping fish',T({keep_allowed:'Allowed, within the limits below',catch_and_release_only:'Catch and release only',mixed:'Depends on species or stretch',unclear:'Not clear in the notice'}[z.m]||'')],['Methods',text(z.me)],['Licence price',price]]));
  if(z.tb?.length){
    out.push(el('h3',{},T('Seasons and limits')),el('div',{class:'months','aria-hidden':'true'},...MON.map(m=>el('span',{},m[0].toUpperCase()))));
    for(const[en,pt,ok,w,src,ret,mn,mx,day,note]of[...z.tb].sort((a,b)=>(b[1]==S.species&&!!S.species)-(a[1]==S.species&&!!S.species))){
      const rule=[ok?T(KEEP[ret]||''):'',mn&&T('min {0} cm',num(mn)),mx&&T('max {0} cm',num(mx)),day&&T('{0} a day',day)].filter(Boolean).join(', ');
      const when=!ok?T('Fishing for it is not allowed'):!w.length?T(/national/.test(src)?'General national season applies':'Season not stated'):w.length==1&&w[0][0]=='01-01'&&w[0][1]=='12-31'?T('All year'):span(w);
      out.push(el('div',{class:'sp'+(S.species&&pt==S.species?' me':'')},el('div',{},el('b',{},cap(text(en))),pt&&plain(pt)!=plain(text(en))?el('span',{class:'soft'},' '+pt):''),ok&&w.length?bar(w):'',el('div',{},when+(/^national calendar/.test(src)&&w.length?T(' (general national season)'):'')),rule?el('div',{class:'soft'},rule):'',note?el('div',{class:'soft'},text(note)):''));
    }
  }
  if(z.se?.length)out.push(el('h3',{},T('Stretches with their own rule')),el('table',{},el('tbody',{},...z.se.map(([a,b,c])=>el('tr',{},el('td',{},el('b',{},text(a)||''),el('div',{class:'soft'},text(c)||'')),el('td',{},text(b)||''))))));
  if(z.li?.length||z.ls)out.push(el('h3',{},T('Special licence')));
  if(z.li?.length)out.push(el('table',{},el('thead',{},el('tr',{},el('th',{},T('Who')),el('th',{class:'n'},T('Price')),el('th',{},T('Per')),el('th',{class:'n'},T('Daily quota')))),el('tbody',{},...z.li.map(([t,w,p,per,q])=>el('tr',{},el('td',{},[t,w].filter(Boolean).map(text).join(': ')),el('td',{class:'n'},p==null?'?':eur(p)),el('td',{},text(per)||''),el('td',{class:'n'},q??''))))));
  if(z.ls)out.push(el('p',{style:'margin-top:8px'},text(z.ls)));
  const web=z.vb&&/calculated/.test(z.vb)?T(' (grant date plus term)'):'';
  out.push(el('h3',{},T('Concession')),dl([['Holder',z.h],['Type',T({ZPL:'Recreational fishing zone (ZPL)',CPD:'Older sport-fishing concession (CPD)',ZPR:'State reserved zone (ZPR)'}[z.t])+', '+z.id],['Granted',z.go&&short(z.go)+' '+z.go.slice(0,4)],['Valid until',z.vu&&short(z.vu)+' '+z.vu.slice(0,4)+web],['Phone',z.ph],['Email',z.em],['Address',text(z.ad)],['Notice for',text(z.ny)]]));
  out.push(el('h3',{},T('Where it is')),dl([['From',text(z.up)],['To',text(z.dn)],['Size',[z.km&&num(z.km)+' km',z.ha&&num(z.ha)+' ha'].filter(Boolean).join(', ')],['Centre',z.p[0]!=null&&cc(...z.p)],['Upstream',z.a&&cc(z.a[0],z.a[1])],['Downstream',z.a&&cc(z.a[2],z.a[3])],['Position',cap(text(z.lq))]]));
  out.push(el('div',{class:'links'},link(`https://www.google.com/maps/search/?api=1&query=${z.p[0]},${z.p[1]}`,'Google Maps'),link(`https://www.openstreetmap.org/?mlat=${z.p[0]}&mlon=${z.p[1]}#map=14/${z.p[0]}/${z.p[1]}`,'OpenStreetMap')));
  const u=z.u.flatMap((l,i)=>l.map((h,j)=>link(h,T(['Notice','Zone map','Grant'][i])+(l.length>1?' '+(j+1):''))));
  if(u.length)out.push(el('h3',{},T('ICNF documents')),el('div',{class:'links'},...u));
  out.push(el('p',{class:'soft'},T('Unofficial map. Check the ICNF notice before you fish.')));
  $('zone').replaceChildren(...out.filter(Boolean));
}
const phone=()=>matchMedia('(max-width:760px)').matches;
function sheet(c){$('panel').className=c;$('more').textContent=T(c=='full'?'Shrink':'Expand');$('less').textContent=T(c=='low'?'Show panel':'Map only')}
let listTop=0;
function show(z,fly){
  const was=sel;const sc=phone()?$('inner'):$('scroll');
  if(!was)listTop=sc.scrollTop;
  sel=z;$('zone').hidden=!z;$('listWrap').hidden=!!z;$('controls').hidden=!!z&&phone();$('counts').hidden=!!z;
  if(phone())sheet(z?'':$('panel').className);
  refresh();sc.scrollTop=z?0:listTop;
  mark(z);
  if(z?.free){if(fly&&z.box)map.fitBounds([[z.box[0],z.box[1]],[z.box[2],z.box[3]]],{padding:[50,50],maxZoom:14})}
  else if(z){z.group.bringToFront();if(fly||map.getZoom()<9.5||!map.getBounds().contains(z.bounds))map.fitBounds(z.bounds,{padding:[50,50],maxZoom:14})}
  const h=z&&!z.free?'#'+slug(z):'';if(location.hash!=h&&(h||location.hash.length>1))location.hash=h;
}
addEventListener('hashchange',()=>{const z=byId[location.hash.slice(1)]||null;if(z!=sel&&!(sel?.free&&!z))show(z,1)});

/* ---------- controls ---------- */
function setDate(d){if(!/^\d{4}-\d\d-\d\d$/.test(d||''))return;S.date=d;$('date').value=d;refresh()}
$('date').value=S.date;
$('date').addEventListener('change',e=>setDate(e.target.value));
$('prev').addEventListener('click',()=>setDate(add(S.date,-1)));$('next').addEventListener('click',()=>setDate(add(S.date,1)));$('today').addEventListener('click',()=>setDate(today()));
let wait;for(const k of FIELDS)$(k).addEventListener('input',e=>{S[k]=e.target.value;clearTimeout(wait);wait=setTimeout(refresh,k=='q'?180:0)});
$('reset').addEventListener('click',()=>{for(const k of FIELDS.slice(1)){S[k]='';$(k).value=''}refresh()});
$('moreInfo').addEventListener('click',e=>{e.preventDefault();$('disclaimer').scrollIntoView({block:'start'})});
$('less').addEventListener('click',()=>sheet($('panel').className=='low'?'':'low'));$('more').addEventListener('click',()=>sheet($('panel').className=='full'?'':'full'));
map.on('zoomend',zoomed);map.on('moveend',()=>{freeView();drawLabels()});map.on('click',pickFree);map.on('moveend',aimed);
let hov=0;map.on('mousemove',e=>{const t=performance.now();if(t-hov<70)return;hov=t;map.getContainer().classList.toggle('hit',!!(hitFree(e.latlng)||named(e.containerPoint)))});
function theme(){const n=PAL[dark()?'dark':'light'];if(n==C)return;C=n;for(const[l,t]of styled)l.setStyle(LOOK[t](C));Z.forEach(paint);freePaint();mark(sel)}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);const themeWatch=new MutationObserver(theme);themeWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
const sizeWatch=new ResizeObserver(()=>map.invalidateSize());sizeWatch.observe($('map'));

/* ---------- switching language ---------- */
let chosen='',known=[];
async function language(l){      // loads the data text first, so a page never mixes two languages
  let d={};if(l!='en')try{d=await get(`i18n/${l}.json`)}catch{busy(T('The translation could not be loaded. Rule text is shown in English.'))}
  LANG=l;DATA=d;MON=MONTHS[l].split(' ');DAY=WEEK[l].split(' ');words();
}
function words(){                // everything written in index.html, plus the species menu
  document.documentElement.lang=LANG;document.title=T('Portugal fishing zones');
  for(const e of document.querySelectorAll('[data-t]')){e.dataset.t||=e.textContent.trim();e.textContent=T(e.dataset.t)}
  for(const e of document.querySelectorAll('[aria-label]')){e.dataset.a||=e.getAttribute('aria-label');e.setAttribute('aria-label',T(e.dataset.a))}
  $('locate').title=T('Show my location');
  for(const[c,t]of[['in','Zoom in'],['out','Zoom out']]){const e=document.querySelector('.leaflet-control-zoom-'+c);e.title=T(t);e.setAttribute('aria-label',T(t))}
  for(const b of document.querySelectorAll('[data-lang]'))b.setAttribute('aria-pressed',b.dataset.lang==LANG);
  const first=k=>k.split(' /')[0],name=k=>{const n=fish(k);return n.includes('(')||plain(n).replace(/-/g,' ')==plain(first(k)).replace(/-/g,' ')?n:`${n} (${first(k).toLowerCase()})`};
  $('species').replaceChildren(el('option',{value:''},T('Any fish')),...known.sort((a,b)=>fish(a).localeCompare(fish(b),LANG)).map(k=>el('option',{value:k},name(k))));
  $('species').value=S.species;sheet($('panel').className);
}
const pick=L.control({position:'topright'});
pick.onAdd=()=>{const d=el('div',{class:'langs leaflet-bar',role:'group','aria-label':'Language'},...Object.entries(LANGS).map(([k,n])=>{
  const b=el('button',{type:'button','data-lang':k,title:n,lang:k},k.toUpperCase());
  b.addEventListener('click',async()=>{chosen=k;await language(k);history.replaceState(null,'',location.pathname+'?lang='+k+location.hash);refresh()});return b}));
  L.DomEvent.disableClickPropagation(d);return d};
pick.addTo(map);L.control.zoom({position:'topright'}).addTo(map);

/* ---------- where am I ---------- */
// The position stays in the browser: it is only drawn on the map, never sent or saved.
map.createPane('me').style.zIndex=640;map.getPane('me').style.pointerEvents='none';
const here=L.layerGroup().addTo(map),finder=L.control({position:'topright'});let told,asking=0;
const tell=t=>{clearTimeout(told);busy(t);told=setTimeout(busy,6000)};
function locate(){
  if(asking)return;
  if(!navigator.geolocation)return tell(T('This browser cannot give your location.'));
  asking=1;clearTimeout(told);busy(T('Finding your location…'));
  navigator.geolocation.getCurrentPosition(({coords:c})=>{
    asking=0;const p=[c.latitude,c.longitude];here.clearLayers();
    if(!map.options.maxBounds.contains(p))return tell(T('You are outside the area of this map.'));
    busy();
    L.circle(p,{pane:'me',radius:c.accuracy,color:C.sel,weight:1,fillColor:C.sel,fillOpacity:.1,interactive:false}).addTo(here);
    L.circleMarker(p,{pane:'me',radius:8,color:'#fff',weight:3,fillColor:C.sel,fillOpacity:1,interactive:false}).addTo(here);
    if(phone())sheet('');
    map.setView(p,Math.max(map.getZoom(),c.accuracy>5000?10:12));
  },e=>{asking=0;tell(T(e.code==1?'Location is blocked. Allow it for this site in your browser settings.':'Your location could not be found. Try again.'))},{enableHighAccuracy:true,timeout:15000});
}
finder.onAdd=()=>{
  const d=el('div',{class:'leaflet-bar'}),b=el('button',{type:'button',id:'locate','aria-label':'Show my location'});
  b.addEventListener('click',locate);d.append(b);L.DomEvent.disableClickPropagation(d);return d};
finder.addTo(map);

/* ---------- start ---------- */
function busy(t){$('load').hidden=!t;$('load').textContent=t||''}
async function get(f){const r=await fetch(f);if(!r.ok)throw Error(f);return r.json()}
async function start(){
  try{const p=JSON.parse(localStorage.getItem('pfz')||'{}');if(p.species in NAMES)S.species=p.species;if(p.lang in LANGS)chosen=p.lang}catch{}
  const asked=new URLSearchParams(location.search).get('lang');if(asked in LANGS)chosen=asked;
  await language(chosen||(navigator.languages||[navigator.language]).map(l=>l.slice(0,2).toLowerCase()).find(l=>l in LANGS)||'en');
  busy(T('Loading map…'));
  try{Z=await get('zones.json')}catch{busy(T('The zones could not be loaded. Reload the page to try again.'));return}
  for(const z of Z){byId[slug(z)]=z;z.d??=[];z.hay=plain([z.n,z.w,z.c,z.h,z.id,z.d.join(' '),z.up,z.dn].join(' '));zoneLayer(z)}
  const cnt={};Z.forEach(z=>Object.keys(z.sp||{}).forEach(k=>cnt[k]=(cnt[k]||0)+1));
  known=Object.keys(cnt);
  $('fDist').append(...[...new Set(Z.flatMap(z=>z.d))].filter(Boolean).sort((a,b)=>a.localeCompare(b,'pt')).map(d=>el('option',{value:d},d)));
  words();for(const k of FIELDS)$(k).value=S[k];$('date').value=S.date;
  refresh();map.invalidateSize();map.fitBounds(PT,{paddingBottomRight:[0,34]});
  const z=byId[location.hash.slice(1)];if(z)show(z,1);
  Promise.all([get('waters.json'),get('far.json')]).then(([w,f])=>{N=w[0].nat;REF=w[0].refs;BANS=w[0].bans||{};TILES=w[0].tiles;far=freeLayers(f,1e4,1);freeView();refresh();get('names.json').then(n=>{NAMESX=n;if(S.q)refresh()}).catch(()=>{})}).catch(()=>busy(T('Rivers outside the concessions could not be loaded. Zones still work.')));
  get('base.json').then(r=>{addBase(r,1e4);busy();zoomed()}).catch(()=>busy(T('The background map could not be loaded. Zones still work.')));
}
start();
}
