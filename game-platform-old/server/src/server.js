import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomBytes, createHmac } from 'crypto';
import { WebSocketServer } from 'ws';

const __dirname=path.dirname(fileURLToPath(import.meta.url));
const FRONTEND=path.resolve(__dirname,'../../frontend/dist');
const PORT=Number(process.env.PORT||3001);
const rooms=new Map();
const games={ 'neon-dodge':49, 'orbital-clash':79 };
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.json':'application/json'};
const send=(ws,msg)=>ws.readyState===1&&ws.send(JSON.stringify(msg));
const makeCode=()=>randomBytes(3).toString('hex').toUpperCase();
const roster=r=>r.players.map(p=>({id:p.id,name:p.name,ready:p.ready,finished:p.finishTime!=null,score:p.score||0,round:p.round||1}));
const broadcast=(r,msg)=>r.players.forEach(p=>send(p.ws,msg));
const json=(res,status,payload)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'*'});res.end(JSON.stringify(payload));};
const readBody=req=>new Promise((resolve,reject)=>{let b='';req.on('data',c=>{b+=c;if(b.length>1e6)req.destroy()});req.on('end',()=>{try{resolve(b?JSON.parse(b):{})}catch{reject(new Error('Invalid JSON'))}});req.on('error',reject)});

const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url||'/',`http://${req.headers.host||'localhost'}`);
 if(req.method==='GET'&&url.pathname==='/health') return json(res,200,{ok:true,service:'GameToli',rooms:rooms.size,time:Date.now()});
 if(req.method==='POST'&&url.pathname==='/api/payments/order'){
  try{
   const body=await readBody(req);const gameId=String(body.gameId||'');const amount=games[gameId];
   if(!amount)return json(res,400,{error:'Unknown premium game'});
   if(!process.env.RAZORPAY_KEY_ID||!process.env.RAZORPAY_KEY_SECRET)return json(res,503,{error:'Payments are not configured on this server yet'});
   const auth=Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
   const rr=await fetch('https://api.razorpay.com/v1/orders',{method:'POST',headers:{Authorization:`Basic ${auth}`,'Content-Type':'application/json'},body:JSON.stringify({amount:amount*100,currency:'INR',receipt:`gt_${gameId}_${Date.now()}`,notes:{gameId,email:String(body.email||'')}})});
   const order=await rr.json();if(!rr.ok)return json(res,502,{error:order.error?.description||'Unable to create payment order'});
   return json(res,200,{orderId:order.id,amount:order.amount,currency:order.currency,key:process.env.RAZORPAY_KEY_ID});
  }catch(e){return json(res,500,{error:e.message})}
 }
 if(req.method==='POST'&&url.pathname==='/api/payments/verify'){
  try{const body=await readBody(req);if(!process.env.RAZORPAY_KEY_SECRET)return json(res,503,{error:'Payments not configured'});const expected=createHmac('sha256',process.env.RAZORPAY_KEY_SECRET).update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`).digest('hex');if(expected!==body.razorpay_signature)return json(res,400,{error:'Invalid payment signature'});return json(res,200,{ok:true,gameId:body.gameId})}catch(e){return json(res,500,{error:e.message})}
 }
 let requestPath=decodeURIComponent(url.pathname);if(requestPath==='/')requestPath='/index.html';const file=path.normalize(path.join(FRONTEND,requestPath));
 if(!file.startsWith(FRONTEND)){res.writeHead(403);return res.end('Forbidden')}
 fs.readFile(file,(err,data)=>{if(err){fs.readFile(path.join(FRONTEND,'index.html'),(e,fallback)=>{if(e){res.writeHead(503);return res.end('Frontend not built.')}res.writeHead(200,{'Content-Type':mime['.html']});res.end(fallback)});return}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':requestPath==='/index.html'?'no-cache':'public, max-age=31536000, immutable'});res.end(data)})
});
const wss=new WebSocketServer({server,path:'/ws'});
wss.on('connection',ws=>{let player=null,room=null;ws.on('message',raw=>{let m;try{m=JSON.parse(raw.toString())}catch{return}
 if(m.type==='create'){const code=makeCode();room={code,players:[],status:'lobby',startAt:0,rounds:Math.min(12,Math.max(1,Number(m.rounds)||8))};rooms.set(code,room);player={id:randomBytes(5).toString('hex'),name:String(m.name||'Player').slice(0,20),ws,ready:false,finishTime:null};room.players.push(player);return send(ws,{type:'room',code,players:roster(room),rounds:room.rounds})}
 if(m.type==='join'){const candidate=rooms.get(String(m.code||'').toUpperCase());if(!candidate||candidate.status!=='lobby'||candidate.players.length>=4)return send(ws,{type:'error',message:'Room unavailable or full'});room=candidate;player={id:randomBytes(5).toString('hex'),name:String(m.name||'Player').slice(0,20),ws,ready:false,finishTime:null};room.players.push(player);return broadcast(room,{type:'players',players:roster(room),rounds:room.rounds})}
 if(!room||!player)return;
 if(m.type==='ready'){player.ready=Boolean(m.value);return broadcast(room,{type:'players',players:roster(room),rounds:room.rounds})}
 if(m.type==='start'){if(room.players.length<2)return send(ws,{type:'error',message:'Need at least 2 players'});room.status='countdown';room.startAt=Date.now()+3500;room.players.forEach(p=>p.finishTime=null);broadcast(room,{type:'start',at:room.startAt,rounds:room.rounds});setTimeout(()=>{if(room?.status==='countdown'){room.status='racing';broadcast(room,{type:'race-started',at:Date.now()})}},3500);return}
 if(m.type==='state'&&room.status==='racing'){player.x=Number(m.x)||0;player.y=Number(m.y)||0;player.round=Number(m.round)||1;player.score=Number(m.score)||0;room.players.filter(p=>p!==player).forEach(p=>send(p,{type:'state',playerId:player.id,x:player.x,y:player.y,round:player.round,score:player.score}));return}
 if(m.type==='finish'&&room.status==='racing'&&player.finishTime==null){player.finishTime=Math.max(0,Date.now()-room.startAt);player.score=Number(m.score)||0;player.round=Number(m.round)||1;broadcast(room,{type:'finished',playerId:player.id,time:player.finishTime,round:player.round,score:player.score});if(room.players.every(p=>p.finishTime!=null))room.status='complete'}
 });ws.on('close',()=>{if(!room||!player)return;room.players=room.players.filter(p=>p!==player);if(room.players.length)broadcast(room,{type:'players',players:roster(room)});else rooms.delete(room.code)})});
server.listen(PORT,'0.0.0.0',()=>console.log(`GameToli server listening on ${PORT}`));
