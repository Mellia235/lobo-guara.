// Lobo-Guará no Cerrado — servidor sem dependências (só Node 16+)
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const MAPS=require('./public/maps.js');
const PORT=process.env.PORT||3000,MAX=5,ROUND=60000;
const FRUITS=['pequi','cereja-do-cerrado','cagaita','buriti','baru','araticum-do-cerrado'];
const rooms=new Map(),players=new Map();let rid=0,pid=0;
const send=(p,o)=>{try{p.res.write('data:'+JSON.stringify(o)+'\n\n')}catch(e){}};
const bc=(r,o)=>r.players.forEach(p=>send(p,o));
function addFruit(r){const m=MAPS[r.mi];if(r.fr.length<MAX){const k=r.fr.length,s=m.sv[k];r.fr.push({id:k,x:s[0],y:s[1]-30,on:true})}}
function newRoom(fruit,diff){const mi=FRUITS.indexOf(fruit),m=MAPS[mi];const r={id:++rid,fruit,mi,diff,players:new Set(),end:Date.now()+ROUND,ending:false,revealed:false,fr:[],
 h:{x:(m.h[0]+m.h[1])/2,d:1,m:0}};rooms.set(r.id,r);return r}
function assign(p){
 let r=[...rooms.values()].find(r=>r.diff===p.diff&&!r.ending&&r.players.size<MAX&&r.end-Date.now()>15000&&!p.seen.includes(r.fruit));
 if(!r){let free=FRUITS.filter(f=>!p.seen.includes(f));if(!free.length){p.seen=[];free=FRUITS}
  r=newRoom(free[Math.floor(Math.random()*free.length)],p.diff)}
 const m=MAPS[r.mi];p.room=r;r.players.add(p);p.score=0;p.c=false;p.dead=false;p.done=false;p.x=m.sd[0]+Math.random()*60;p.y=m.sd[1];addFruit(r);
 if(!p.seen.includes(r.fruit))p.seen.push(r.fruit);
 send(p,{ev:'room',id:r.id,mi:r.mi,diff:r.diff,pid:p.id,end:r.end,n:r.players.size})}
function drop(p){if(p.c&&p.cf){p.cf.on=true;p.c=false}}
function leave(p){const r=p.room;if(!r)return;drop(p);r.players.delete(p);{const i=r.fr.findIndex(f=>f.on);if(i>=0&&r.fr.length>r.players.size)r.fr.splice(i,1)}if(!r.players.size)rooms.delete(r.id)}
const dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
setInterval(()=>{const now=Date.now();
 for(const r of rooms.values()){
  if(!r.ending&&now>=r.end){r.ending=true;
   const rank=[...r.players].sort((a,b)=>b.score-a.score).map(p=>({n:p.name,s:p.score}));
   bc(r,{ev:'end',rank,fruit:r.fruit});
   setTimeout(()=>{const ps=[...r.players];rooms.delete(r.id);ps.forEach(p=>assign(p))},7000)}
  if(r.diff===2&&!r.ending){const m=MAPS[r.mi],h=r.h;let tg=null;
   for(const p of r.players)if(!p.dead){const dx=(p.x-h.x)*h.d;if(dx>0&&dx<520&&Math.abs(p.y-m.h[2])<140&&(!tg||dx<(tg.x-h.x)*h.d))tg=p}
   h.m=tg?1:0;if(tg){h.d=tg.x>h.x?1:-1;h.x+=h.d*240*.05}else h.x+=h.d*110*.05;
   if(h.x<m.h[0]+40){h.x=m.h[0]+40;h.d=1}if(h.x>m.h[1]-40){h.x=m.h[1]-40;h.d=-1}}
  bc(r,{ev:'st',h:r.diff===2?r.h:null,t:Math.max(0,r.end-now),rv:r.revealed,
   p:[...r.players].map(p=>({i:p.id,n:p.name,x:p.x,y:p.y,f:p.f,c:p.c,s:p.score,a:!p.dead})),
   fr:r.fr.map(f=>f.on?[f.id,f.x,f.y]:null)})}},50);
const MIME={'.html':'text/html;charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.js':'text/javascript','.json':'application/manifest+json'};
http.createServer((req,res)=>{
 const u=new URL(req.url,'http://x');
 if(u.pathname==='/events'){
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache',Connection:'keep-alive'});
  const p={id:++pid,name:(u.searchParams.get('name')||'Lobinho').slice(0,12),res,diff:Math.min(2,Math.max(0,+u.searchParams.get('d')||0)),seen:[],score:0,x:0,y:0,f:1,c:false};
  players.set(String(p.id),p);assign(p);
  req.on('close',()=>{leave(p);players.delete(String(p.id))});return}
 if(u.pathname==='/act'&&req.method==='POST'){
  let b='';req.on('data',d=>b+=d);req.on('end',()=>{res.end('ok');
   const p=players.get(u.searchParams.get('pid'));if(!p||!p.room)return;let m;try{m=JSON.parse(b)}catch(e){return}
   const r=p.room;
   if(m.t==='pos'){p.x=+m.x;p.y=+m.y;p.f=m.f;p.vx=m.vx}
   else if(m.t==='die'&&!p.dead){p.dead=true;drop(p)}
   else if(m.t==='pick'&&!p.c&&!p.done&&!p.dead&&!r.ending){const f=r.fr[m.id];
    if(f&&f.on&&dist(p.x,p.y,f.x,f.y)<150){f.on=false;p.c=true;p.cf=f}}
   else if(m.t==='deliver'&&p.c&&!r.ending&&dist(p.x,p.y,MAPS[r.mi].gr[0],MAPS[r.mi].gr[1])<260){
    p.c=false;p.done=true;p.score++;
    if(!r.revealed){r.revealed=true;bc(r,{ev:'reveal',fruit:r.fruit,by:p.name})}
    else send(p,{ev:'thanks',fruit:r.fruit})}});return}
 let f=u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname);
 const fp=path.join(__dirname,'public',path.normalize(f).replace(/^(\.\.[\/\\])+/,''));
 fs.readFile(fp,(e,d)=>{if(e){res.writeHead(404);return res.end('404')}
  res.writeHead(200,{'Content-Type':MIME[path.extname(fp)]||'application/octet-stream'});res.end(d)})
}).listen(PORT,'0.0.0.0',()=>{
 console.log('\n🦊 Lobo-Guará no Cerrado rodando!\n');
 for(const l of Object.values(os.networkInterfaces()))for(const i of l)
  if(i.family==='IPv4'&&!i.internal)console.log('  Link para todos na mesma internet:  http://'+i.address+':'+PORT);
 console.log('  Neste computador:                   http://localhost:'+PORT+'\n')});
