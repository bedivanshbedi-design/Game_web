import React,{useEffect,useRef,useState}from"react";
import{createRoot}from"react-dom/client";
import Phaser from"phaser";
import{supabase}from"./supabase";
import"./styles.css";

type P={id:string;name:string;color:string};
type Coin={id:number;x:number;y:number};
type Score={id:string;name:string;color:string;score:number};
type LobbyState={phase:"lobby"|"starting"|"game";startAt:number;seed:number;coins:Coin[];players:P[];hostId:string};
type M=
 |{type:"move";id:string;x:number;y:number;score:number}
 |{type:"collect";coin:number;player:string;score:number}
 |{type:"leave";id:string}
 |{type:"start";at:number;hostId:string;seed:number;coins:Coin[];players:P[]}
 |{type:"final";scores:Score[]}
 |{type:"state_request";from:string}
 |{type:"state";state:LobbyState};

const C=["#22f2b7","#ff4fd8","#ffcc33","#5aa7ff","#ff704d"],MAX=5,DUR=120000;
const rid=()=>{
  const a=new Uint32Array(2);crypto.getRandomValues(a);
  return `${a[0].toString(36)}${a[1].toString(36)}${Date.now().toString(36)}`;
};
const rc=()=>{
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";const a=new Uint32Array(6);crypto.getRandomValues(a);
  return Array.from(a,n=>alphabet[n%alphabet.length]).join("");
};
const colorFor=(id:string)=>C[[...id].reduce((a,x)=>a+x.charCodeAt(0),0)%C.length];
const getParam=(k:string)=>new URLSearchParams(location.search).get(k)||"";
const playerIdForRoom=(room:string)=>{const key=`gametoli-player:${room}`;let id=sessionStorage.getItem(key);if(!id){id=rid();sessionStorage.setItem(key,id)}return id};

function makeCoins(seed:number):Coin[]{
 const coins:Coin[]=[];let s=seed>>>0;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
 const blocked=(x:number,y:number)=>{const rects=[[430,286,610,314],[990,286,1170,314],[430,586,610,614],[990,586,1170,614],[786,165,814,335],[786,565,814,735]];return rects.some(([l,t,r,b])=>x>l-25&&x<r+25&&y>t-25&&y<b+25)||Math.hypot(x-800,y-450)<155};
 for(let i=0;i<28;i++){let x=190+rnd()*1220,y=130+rnd()*640;if(blocked(x,y)){i--;continue}coins.push({id:i,x,y})}return coins;
}

class Arena extends Phaser.Scene{
 me!:Phaser.GameObjects.Arc;b!:Phaser.Physics.Arcade.Body;id:string;ps:P[];send:(m:M)=>void;isHost:boolean;
 rem=new Map<string,{x:number;y:number;score:number}>();objs=new Map<string,Phaser.GameObjects.Arc>();labels=new Map<string,Phaser.GameObjects.Text>();
 coins=new Map<number,Phaser.GameObjects.Arc>();coinData:Coin[]=[];claimed=new Set<number>();last=0;score=0;end=0;hud!:Phaser.GameObjects.Text;timer!:Phaser.GameObjects.Text;done=false;finalSent=false;keys:any;
 constructor(id:string,ps:P[],at:number,send:(m:M)=>void,isHost:boolean,coins:Coin[]){super("arena");this.id=id;this.ps=ps;this.end=at+DUR;this.send=send;this.isHost=isHost;this.coinData=coins}
 create(){
  this.physics.world.setBounds(100,100,1400,700);this.cameras.main.setBackgroundColor("#050713");this.keys=this.input.keyboard?.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT");
  this.add.rectangle(800,450,1600,900,0x050713);for(let i=0;i<70;i++)this.add.circle((i*139)%1600,40+(i*91)%820,1+i%3,0x6f8fb5,.3);
  this.add.rectangle(800,450,1400,700,0x0d1828).setStrokeStyle(8,0x22f2b7,.9);const wallT=28;
  [[800,100,1400,wallT],[800,800,1400,wallT],[100,450,wallT,700],[1500,450,wallT,700]].forEach(a=>{const o=this.add.rectangle(...a as any,0x182d42);this.physics.add.existing(o,true)});
  [[520,300,180,28],[1080,300,180,28],[520,600,180,28],[1080,600,180,28],[800,250,28,170],[800,650,28,170]].forEach(a=>{const o=this.add.rectangle(...a as any,0x29415d);this.physics.add.existing(o,true)});
  this.coinData.forEach(c=>{const o=this.add.circle(c.x,c.y,10,0xffcc33).setStrokeStyle(3,0xfff4a3,.9);this.coins.set(c.id,o)});
  const starts=[[260,220],[1340,680],[260,680],[1340,220],[800,450]];
  this.ps.forEach((p,i)=>{const q=starts[i]||starts[4],o=this.add.circle(q[0],q[1],21,Phaser.Display.Color.HexStringToColor(p.color).color).setStrokeStyle(3,0xffffff,.5);this.physics.add.existing(o);const b=o.body as Phaser.Physics.Arcade.Body;b.setCircle(21,-21,-21).setCollideWorldBounds(true).setMaxVelocity(520,520).setDrag(180);this.objs.set(p.id,o);this.rem.set(p.id,{x:q[0],y:q[1],score:0});this.labels.set(p.id,this.add.text(q[0]-25,q[1]-46,p.name,{fontSize:"11px",fontStyle:"bold",color:p.color}).setDepth(10))});
  const solids=this.children.list.filter(x=>(x as any).body?.immovable);for(const o of this.objs.values())for(const s of solids)this.physics.add.collider(o,s as any);
  this.me=this.objs.get(this.id)!;this.b=this.me.body as Phaser.Physics.Arcade.Body;this.cameras.main.startFollow(this.me,true,.08,.08);
  this.hud=this.add.text(20,20,"",{fontSize:"17px",fontStyle:"bold",color:"#fff"}).setScrollFactor(0).setDepth(50);this.timer=this.add.text(1080,20,"",{fontSize:"19px",fontStyle:"bold",color:"#ffcc33"}).setScrollFactor(0).setDepth(50);this.add.text(20,50,"WASD / ARROWS MOVE • COLLECT GOLD COINS • MORE COINS = WIN",{fontSize:"11px",color:"#8fa5bd"}).setScrollFactor(0).setDepth(50);
 }
 claimCoin(coinId:number,playerId:string,score:number){if(this.claimed.has(coinId))return;this.claimed.add(coinId);this.coins.get(coinId)?.destroy();const r=this.rem.get(playerId);if(r)r.score=score;if(playerId===this.id)this.score=score}
 checkCoins(playerId:string,x:number,y:number,currentScore:number){if(!this.isHost)return;for(const c of this.coinData){if(this.claimed.has(c.id))continue;if(Math.hypot(c.x-x,c.y-y)<34){const next=currentScore+1;this.claimCoin(c.id,playerId,next);this.send({type:"collect",coin:c.id,player:playerId,score:next})}}}
 receive(m:M){
  if(m.type==="move"&&m.id!==this.id){this.rem.set(m.id,{x:m.x,y:m.y,score:m.score});this.checkCoins(m.id,m.x,m.y,m.score)}
  if(m.type==="collect")this.claimCoin(m.coin,m.player,m.score);
  if(m.type==="leave"){this.rem.delete(m.id);this.objs.get(m.id)?.destroy();this.labels.get(m.id)?.destroy()}
  if(m.type==="final"&&!this.done){this.done=true;this.onFinal?.(m.scores)}
 }
 onFinal?: (scores:Score[])=>void;
 getScores():Score[]{return this.ps.map(p=>({id:p.id,name:p.name,color:p.color,score:p.id===this.id?this.score:(this.rem.get(p.id)?.score||0)})).sort((a,b)=>b.score-a.score)}
 update(){
  if(this.done)return;const now=Date.now(),left=Math.max(0,this.end-now);this.timer.setText(`${String(Math.floor(left/60000)).padStart(2,"0")}:${String(Math.floor(left/1000)%60).padStart(2,"0")}`);
  if(!left){this.done=true;if(this.isHost&&!this.finalSent){this.finalSent=true;const scores=this.getScores();this.send({type:"final",scores});this.onFinal?.(scores)}return}
  const k=this.keys,x=(k.D?.isDown||k.RIGHT?.isDown?1:0)-(k.A?.isDown||k.LEFT?.isDown?1:0),y=(k.S?.isDown||k.DOWN?.isDown?1:0)-(k.W?.isDown||k.UP?.isDown?1:0),n=Math.hypot(x,y)||1;this.b.setAcceleration(x/n*1050,y/n*1050);if(!x&&!y)this.b.setAcceleration(0,0);this.b.setCollideWorldBounds(true);this.me.x=Phaser.Math.Clamp(this.me.x,128,1472);this.me.y=Phaser.Math.Clamp(this.me.y,128,772);
  if(this.isHost)this.checkCoins(this.id,this.me.x,this.me.y,this.score);if(now-this.last>70){this.last=now;this.send({type:"move",id:this.id,x:this.me.x,y:this.me.y,score:this.score})}
  for(const[p,o]of this.objs){if(p!==this.id){const r=this.rem.get(p);if(r){o.x=Phaser.Math.Linear(o.x,r.x,.22);o.y=Phaser.Math.Linear(o.y,r.y,.22);this.labels.get(p)?.setPosition(o.x-25,o.y-46)}}else this.labels.get(p)?.setPosition(o.x-25,o.y-46)}
  this.hud.setText(`SMASH TOLI   •   ${this.ps.map(p=>`${p.name}: ${p.id===this.id?this.score:(this.rem.get(p.id)?.score||0)}`).join("   |   ")}`);
 }
}
function Game({id,ps,at,send,onDone,isHost,coins}:{id:string;ps:P[];at:number;send:(m:M)=>void;onDone:(scores:Score[])=>void;isHost:boolean;coins:Coin[]}){const ref=useRef<HTMLDivElement>(null);useEffect(()=>{if(!ref.current)return;const s=new Arena(id,ps,at,send,isHost,coins);s.onFinal=onDone;const g=new Phaser.Game({type:Phaser.AUTO,width:1280,height:720,parent:ref.current,physics:{default:"arcade",arcade:{gravity:{x:0,y:0}}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:s});const f=(e:any)=>s.receive(e.detail);window.addEventListener("smash",f);return()=>{window.removeEventListener("smash",f);g.destroy(true)}},[]);return <div ref={ref} className="game"/>}

function App(){
 let[room,setRoom]=useState<string|null>(null),[me,setMe]=useState<P|null>(null),[ps,setPs]=useState<P[]>([]),[host,setHost]=useState(""),[start,setStart]=useState(0),[coins,setCoins]=useState<Coin[]>([]),[status,setStatus]=useState(""),[name,setName]=useState("Rider"+Math.floor(100+Math.random()*900)),[join,setJoin]=useState(""),[result,setResult]=useState<Score[]|null>(null),[phase,setPhase]=useState<"lobby"|"starting"|"game"|"result">("lobby");
 const ch=useRef<any>(null),roomRef=useRef<string|null>(null),meRef=useRef<P|null>(null),hostRef=useRef(""),psRef=useRef<P[]>([]),stateRef=useRef<LobbyState|null>(null);
 const syncPlayers=(state:any)=>{const all:any[]=[];Object.values(state||{}).forEach((v:any)=>{(Array.isArray(v)?v:[v]).forEach(x=>all.push(x))});const unique=new Map<string,P>();all.forEach(x=>{if(x?.id&&!unique.has(x.id))unique.set(x.id,{id:x.id,name:x.name||"Rider",color:x.color||colorFor(x.id)})});const arr=[...unique.values()].slice(0,MAX);psRef.current=arr;setPs(arr);return arr};
 const send=(m:M)=>ch.current?.send({type:"broadcast",event:"game",payload:m});
 const begin=(at:number,c:Coin[],players?:P[])=>{if(!at||Date.now()>at+DUR)return;setStart(at);setCoins(c);if(players?.length){psRef.current=players;setPs(players)}setPhase("starting");setStatus("3… 2… 1… GO!");stateRef.current={...(stateRef.current||{hostId:hostRef.current,seed:0}),phase:"starting",startAt:at,coins:c,players:players||psRef.current,hostId:hostRef.current};window.setTimeout(()=>{if(Date.now()>=at)setPhase("game")},Math.max(0,at-Date.now()));};
 const sendRoomState=()=>{if(!hostRef.current||!ch.current)return;const s=stateRef.current;if(!s)return;send({type:"state",state:{...s,players:psRef.current}})};
 const connect=(code:string,p:P,isHost:boolean,hostId:string)=>{if(!supabase){setStatus("Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.");return}
   roomRef.current=code;meRef.current=p;hostRef.current=hostId;
   const c=supabase.channel("smash-toli:"+code,{config:{broadcast:{self:false},presence:{key:p.id}}});ch.current=c;
   c.on("presence",{event:"sync"},()=>{const arr=syncPlayers(c.presenceState());const hs=(c.presenceState() as any)[hostId]?.[0];if(hs?.phase==="starting"&&hs.startAt&&hs.coins)begin(hs.startAt,hs.coins,arr)});
   c.on("presence",{event:"join"},()=>syncPlayers(c.presenceState()));c.on("presence",{event:"leave"},()=>syncPlayers(c.presenceState()));
   c.on("broadcast",{event:"game"},({payload}:any)=>{const m:M=payload;
     if(m.type==="state_request"&&isHost){sendRoomState();return}
     if(m.type==="state"){if(m.state.hostId!==hostId)return;stateRef.current=m.state;psRef.current=m.state.players;setPs(m.state.players);if(m.state.phase==="starting"&&m.state.startAt&&m.state.coins)begin(m.state.startAt,m.state.coins,m.state.players);return}
     if(m.type==="start"&&m.hostId===hostId)begin(m.at,m.coins,m.players);
     if(["move","collect","leave","final"].includes(m.type))window.dispatchEvent(new CustomEvent("smash",{detail:m}));
   });
   c.subscribe(async(s:string)=>{if(s!=="SUBSCRIBED")return;await c.track({id:p.id,name:p.name,color:p.color,host:isHost,phase:"lobby",startAt:0,coins:[]});syncPlayers(c.presenceState());
     if(isHost){stateRef.current={phase:"lobby",startAt:0,seed:0,coins:[],players:[p],hostId:hostId};setStatus("Room created. Share the link.");setTimeout(sendRoomState,250)}
     else {setStatus("Joined room. Waiting for host to start.");setTimeout(()=>send({type:"state_request",from:p.id}),250)}
   });
 };
 const create=()=>{const code=rc(),id=rid(),p={id,name:name.trim()||"Rider",color:C[0]},h=id;setMe(p);meRef.current=p;setPs([p]);psRef.current=[p];setHost(h);hostRef.current=h;setRoom(code);history.replaceState(null,"",`${location.pathname}?room=${code}&host=${encodeURIComponent(h)}`);connect(code,p,true,h)};
 const joinRoom=(codeArg?:string,hostArg?:string)=>{const code=(codeArg||join).trim().toUpperCase(),h=hostArg||getParam("host");if(code.length<4)return setStatus("Enter a valid room code.");if(!h)return setStatus("This invite link is missing the host. Ask the host to create/share a fresh link.");const id=playerIdForRoom(code),isHost=id===h,p={id,name:name.trim()||"Rider",color:isHost?C[0]:colorFor(id)};setMe(p);meRef.current=p;setHost(h);hostRef.current=h;setRoom(code);history.replaceState(null,"",`${location.pathname}?room=${code}&host=${encodeURIComponent(h)}`);connect(code,p,isHost,h)};
 useEffect(()=>{const r=getParam("room"),h=getParam("host");if(r&&h&&!room)joinRoom(r,h)},[]);
 const startGame=async()=>{if(!me||me.id!==host||ps.length<2||!ch.current)return;const at=Date.now()+3500,seed=Math.floor(Math.random()*1e9),c=makeCoins(seed),players=psRef.current;const s:LobbyState={phase:"starting",startAt:at,seed,coins:c,players,hostId:host};stateRef.current=s;setStart(at);setCoins(c);setPhase("starting");setStatus("3… 2… 1… GO!");await ch.current.track({id:me.id,name:me.name,color:me.color,host:true,phase:"starting",startAt:at,seed,coins:c});send({type:"state",state:s});send({type:"start",at,hostId:host,seed,coins:c,players});begin(at,c,players)};
 const share=()=>{const u=new URL(location.href);u.searchParams.set("room",room||"");u.searchParams.set("host",host);const t=`Join my GameToli Smash Toli match 🎮\n${u.toString()}`;window.open("https://wa.me/?text="+encodeURIComponent(t),"_blank")};
 const leave=()=>{if(me)send({type:"leave",id:me.id});ch.current?.untrack();ch.current?.unsubscribe();ch.current=null;setRoom(null);setMe(null);meRef.current=null;setPs([]);psRef.current=[];setCoins([]);setPhase("lobby");setResult(null);stateRef.current=null;history.replaceState(null,"",location.pathname)};
 const final=(scores:Score[])=>{setResult(scores);setPhase("result")};
 const updateName=(value:string)=>{const n=value.slice(0,16);setName(n);if(me&&phase==="lobby"){const next={...me,name:n||"Rider"};setMe(next);meRef.current=next;ch.current?.track({id:next.id,name:next.name,color:next.color,host:next.id===host,phase:"lobby",startAt:0,coins:[]});if(next.id===host&&stateRef.current){stateRef.current={...stateRef.current,players:psRef.current.map(p=>p.id===next.id?next:p)};sendRoomState()}}};
 if(!room)return <div className="page"><header>GAMETOLI <span>SMASH TOLI • 5 PLAYER</span></header><main><div><small>GAMETOLI ORIGINAL</small><h1>SMASH<br/><b>TOLI</b></h1><p>2–5 players. Two minutes. Collect the most gold coins. Highest score wins.</p></div><section><h2>Create / Join</h2><label>Your name</label><input value={name} onChange={e=>setName(e.target.value.slice(0,16))} placeholder="Your name"/><button onClick={create}>CREATE ROOM</button><div className="or">OR</div><input value={join} onChange={e=>setJoin(e.target.value.toUpperCase().slice(0,6))} placeholder="ROOM CODE"/><button className="alt" onClick={()=>joinRoom()}>JOIN ROOM</button><small>{status}</small></section></main><footer>APNI GAME. APNI TOLI.</footer></div>;
 return <div className="page"><header>GAMETOLI <span>ROOM {room} • {ps.length}/5</span><button className="exit" onClick={leave}>EXIT</button></header>{phase==="lobby"||phase==="starting"?<main className="lobby"><section><small>{phase==="starting"?"MATCH STARTING":"PRIVATE ROOM"}</small><h1>{room}</h1><p>{phase==="starting"?status:"Share this link through WhatsApp. Players open it and join."}</p><label>Your name</label><input value={name} onChange={e=>updateName(e.target.value)} disabled={phase!=="lobby"}/><div className="link">{location.href}</div><button onClick={share}>SHARE ON WHATSAPP</button><h3>PLAYERS {ps.length}/5</h3>{ps.map((p,i)=><div className="pl" key={p.id}><b style={{color:p.color}}>P{i+1}</b>{p.name}{p.id===host&&<em>HOST</em>}</div>)}<button disabled={ps.length<2||me?.id!==host||phase!=="lobby"} onClick={startGame}>{ps.length<2?"WAITING FOR PLAYERS":me?.id!==host?"WAITING FOR HOST":`START GAME • ${ps.length} PLAYERS`}</button><small>{status||"Host starts when everyone has joined."}</small></section></main>:phase==="game"?<main className="arena"><Game id={me!.id} ps={ps} at={start} send={send} onDone={final} isHost={me!.id===host} coins={coins}/></main>:<main className="lobby result"><section><small>MATCH COMPLETE</small><h1>FINAL RESULTS</h1><div className="winner">🏆 {result?.[0]?.name||"Winner"}</div>{result?.map((s,i)=><div className={"score-row "+(i===0?"first":"")} key={s.id}><span>#{i+1}</span><b style={{color:s.color}}>{s.name}</b><strong>{s.score}</strong></div>)}<button onClick={leave}>BACK TO LOBBY</button></section></main>}<footer>SMASH TOLI • COIN RUSH</footer></div>
}
createRoot(document.getElementById("root")!).render(<App/>);
