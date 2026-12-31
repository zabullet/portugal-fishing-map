// Open or closed? Pure functions, no page access. Dates are local 'YYYY-MM-DD' strings.
const Rules=(()=>{
const at=iso=>{const[y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d,12)};
const pad=n=>String(n).padStart(2,'0'),iso=t=>`${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`;
const add=(s,n)=>{const t=at(s);t.setDate(t.getDate()+n);return iso(t)};
const weekday=s=>(at(s).getDay()+6)%7;            // 0 = Monday
const cache={};
function holidays(y){                              // Portuguese national holidays
  if(cache[y])return cache[y];
  const a=y%19,b=y/100|0,c=y%100,h=(19*a+b-(b>>2)-(((b-((b+8)/25|0)+1)/3)|0)+15)%30,l=(32+2*(b%4)+2*(c>>2)-h-c%4)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114;
  const e=`${y}-${pad(n/31|0)}-${pad(n%31+1)}`;
  return cache[y]=new Set([...['01-01','04-25','05-01','06-10','08-15','10-05','11-01','12-01','12-08','12-25'].map(d=>y+'-'+d),e,add(e,-2),add(e,60)]);
}
const holiday=s=>holidays(+s.slice(0,4)).has(s);
const within=(w,d)=>w.some(([a,b])=>a<=b?a<=d&&d<=b:d>=a||d<=b);
// -> 'yes' | 'no' | 'some' (some days or stretches) | 'unknown'
function dayRule({d,s,h},date){
  if(!d)return s?'some':'unknown';
  let ok=d.includes(weekday(date)),hol=holiday(date);
  if(h=='n'){                                      // closed day moves to the next day when it is a holiday
    if(hol)ok=true;else{const y=add(date,-1);if(holiday(y)&&!d.includes(weekday(y)))ok=false}
  }else if(hol&&h=='o')ok=true;else if(hol&&h=='c')ok=false;
  return !ok?'no':s&&d.length<7?'some':'yes';
}
// -> {s:'open'|'closed'|'check'|'none', why:code}
function status(z,date,species){
  if(z.st=='closed')return{s:'closed',why:'zone'};
  const r=species?z.sp?.[species]:z.any;
  if(z.st=='unclear')return{s:'check',why:'zone'};
  if(z.vu&&date>=z.vu)return{s:'check',why:'expired'};
  if(!r)return{s:'none',why:'unlisted'};
  const d=date.slice(5),sure=within(r[0],d),may=within(r[1],d);
  if(!sure&&!may)return{s:'closed',why:'season'};
  const w=dayRule(z.wd,date);
  if(w=='no')return{s:'closed',why:'weekday'};
  if(!sure)return{s:'check',why:'season'};
  if(w!='yes')return{s:'check',why:w=='some'?'somedays':'nodays'};
  if(r[2]=='r')return{s:'check',why:'general'};      // allowed by an 'all species' line, species not named
  return{s:'open',why:'notice'};
}
function nextOpen(z,date,species){
  const x=status(z,date,species);
  if(x.s!='closed'||x.why=='zone')return null;
  for(let i=1;i<=400;i++){const d=add(date,i),y=status(z,d,species);if(y.why=='expired')return null;if(y.s=='open'||y.s=='check')return{d,s:y.s}}
  return null;
}
// Waters outside the zones. c = class, x = 1 trout season runs to 31 August, 2 = only part of the river, N = national seasons
// classes: g general river, l general still water, t ICNF trout water, m maybe a listed trout stream, u still water inside a trout basin,
// 5 northern reservoir with its own trout season, b/B border, s tidal, p/P local fishing ban
const FISH=p=>!/Lagostim|Gamb|Enguia/.test(p),TROUT='Truta-de-rio / truta-fário';
function water(N,c,x,date,species){
  if(c=='p'||c=='P')return{s:'closed',why:'ban'};
  if(c=='s')return{s:'none',why:'tidal'};
  if(!species){
    let best='closed';for(const p in N)if(FISH(p)){const a=water(N,c,x,date,p);if(a.s=='open')return{s:'open',why:'any'};if(a.s=='check')best='check'}
    if(best=='check'){const e=c=='b'||c=='B'?'border':c=='m'?'maybe':c=='u'?'basin':'part';return{s:'check',why:e}}
    return{s:'closed',why:c=='t'?'troutwater':'season'};
  }
  const n=N[species];if(!n)return{s:'none',why:'nonational'};
  const d=date.slice(5),gen=within(c=='l'||c=='u'||c=='5'||c=='B'?n.l:n.g,d),tr=within(n.t,d),aug=species==TROUT&&d>='08-01'&&d<='08-31';
  if(c=='b'||c=='B')return gen?{s:'check',why:'border'}:{s:'closed',why:'season'};
  if(c=='5'&&species==TROUT)return d>='04-01'&&d<='09-30'?{s:'open',why:'five'}:{s:'closed',why:'five'};
  if(aug&&x)return x==1?{s:'open',why:'august'}:{s:'check',why:'part'};
  if(c=='t')return tr?{s:'open',why:'troutwater'}:{s:'closed',why:n.t.length?gen?'troutwater':'season':'troutban'};
  if(c=='m'||c=='u')return gen==tr?{s:gen?'open':'closed',why:gen?'season':'season'}:{s:'check',why:c=='m'?'maybe':'basin'};
  return gen?{s:'open',why:'season'}:{s:'closed',why:'season'};
}
return{status,water,nextOpen,add,iso,at,holiday,weekday,dayRule};
})();
if(typeof module!='undefined')module.exports=Rules;
