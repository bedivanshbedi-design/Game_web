import { WebSocketServer } from 'ws';
import { randomBytes } from 'crypto';
const PORT=process.env.PORT||3001;
const wss=new WebSocketServer({port:PORT});
const rooms=new Map();
const code=()=>randomBytes(3).toString('hex').toUpperCase();
function send(ws,msg){if(ws.readyState===1)ws.send(JSON.stringify(msg))}
function broadcast(room,msg){for(const p of room.players)send(p.ws,msg)}
wss.on('connection',ws=>{
 let player=null,room=null;
 ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}
   if(m.type==='create'){const c=code();room={code:c,players:[],status:'lobby'};rooms.set(c,room);player={id:randomBytes(4).toString('hex'),name:m.name||'Player',ws};room.players.push(player);send(ws,{type:'room',code:c,players:room.players.map(p=>({id:p.id,name:p.name}))});}
   if(m.type==='join'){room=rooms.get(String(m.code||'').toUpperCase());if(!room||room.players.length>=4)return send(ws,{type:'error',message:'Room unavailable'});player={id:randomBytes(4).toString('hex'),name:m.name||'Player',ws};room.players.push(player);broadcast(room,{type:'players',players:room.players.map(p=>({id:p.id,name:p.name}))});}
   if(m.type==='start'&&room&&room.players.length>=2){room.status='countdown';room.startAt=Date.now()+3500;broadcast(room,{type:'start',at:room.startAt});setTimeout(()=>{if(room){room.status='racing';broadcast(room,{type:'race-started'})}},3500)}
   if(m.type==='input'&&room&&room.status==='racing'){broadcast(room,{type:'state',playerId:player.id,x:m.x,y:m.y,vx:m.vx,vy:m.vy});}
   if(m.type==='finish'&&room){player.finishTime=Date.now()-room.startAt;broadcast(room,{type:'finished',playerId:player.id,time:player.finishTime});}
 });
 ws.on('close',()=>{if(room&&player){room.players=room.players.filter(p=>p!==player);broadcast(room,{type:'players',players:room.players.map(p=>({id:p.id,name:p.name}))});if(!room.players.length)rooms.delete(room.code)}})
});
console.log(`Game Arena server listening on ${PORT}`);
