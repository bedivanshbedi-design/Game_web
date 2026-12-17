import React,{useEffect,useRef,useState}from"react";
import{createRoot}from"react-dom/client";
import Phaser from"phaser";
import{supabase}from"./supabase";
import"./styles.css";

type P={id:string;name:string;color:string};
type M={type:"move";id:string;x:number;y:number;hp:number;score:number}|{type:"hit";from:string;to:string;damage:number}|{type:"leave";id:string};
const C=["#22f2b7","#ff4fd8","#ffcc33","#5aa7ff","#ff704d"],MAX=5,DUR=120000;
const rid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const rc=()=>Math.random().toString(36).slice(2,7).toUpperCase();
const colorFor=(id:string)=>C[[...id].reduce((a,x)=>a+x.charCodeAt(0),0)%C.length];
const getParam=(k:string)=>new URLSearchParams(location.search).get(k)||"";

class Arena extends Phaser.Scene{
 me!:Phaser.GameObjects.Arc; b!:Phaser.Physics.Arcade.Body; id:string; ps:P[]; send:(m:M)=>void; rem=new Map<string,any>(); objs=new Map<string,Phaser.GameObjects.Arc>(); last=0; atk=0; hp=100; score=0; end=0; hud!:Phaser.GameObjects.Text; timer!:Phaser.GameObjects.Text; done=false; keys:any;
 constructor(id:string,ps:P[],at:number,send:(m:M)=>void){super("arena");this.id=id;this.ps=ps;this.end=at+DUR;this.send=send}
 create(){this.physics.world.setBounds(0,0,1600,900);this.cameras.main.setBackgroundColor("#050713");this.keys=this.input.keyboard?.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE");this.add.rectangle(800,450,1600,900,0x050713);
 for(let i=0;i<70;i++)this.add.circle((i*139)%1600,40+(i*91)%820,1+i%3,0x6f8fb5,.3);
 this.add.rectangle(800,450,1200,660,0x0d1828).setStrokeStyle(5,0x29415d);this.add.rectangle(800,450,1100,560,0x08111e).setStrokeStyle(2,0x22f2b7,.25);
 [[520,300,180,28],[1080,300,180,28],[520,600,180,28],[1080,600,180,28],[800,250,28,170],[800,650,28,170]].forEach(a=>{let o=this.add.rectangle(...a as any,0x29415d);this.physics.add.existing(o,true)});
 const starts=[[400,450],[1200,450],[620,340],[980,560],[800,450]];
 this.ps.forEach((p,i)=>{let q=starts[i]||starts[4],o=this.add.circle(q[0],q[1],21,Phaser.Display.Color.HexStringToColor(p.color).color).setStrokeStyle(3,0xffffff,.5);this.physics.add.existing(o);let b=o.body as Phaser.Physics.Arcade.Body;b.setCircle(21,-21,-21).setCollideWorldBounds(true).setMaxVelocity(520,520).setDrag(180);this.objs.set(p.id,o);this.rem.set(p.id,{x:q[0],y:q[1],hp:100,score:0});this.add.text(q[0]-25,q[1]-46,p.name,{fontSize:"11px",fontStyle:"bold",color:p.color}).setDepth(10)});
 this.me=this.objs.get(this.id)!;this.b=this.me.body as Phaser.Physics.Arcade.Body;this.cameras.main.startFollow(this.me,true,.08,.08);this.hud=this.add.text(20,20,"",{fontSize:"17px",fontStyle:"bold",color:"#fff"}).setScrollFactor(0).setDepth(50);this.timer=this.add.text(1080,20,"",{fontSize:"19px",fontStyle:"bold",color:"#ffcc33"}).setScrollFactor(0).setDepth(50);
 this.add.text(20,50,"WASD / ARROWS MOVE • SPACE ATTACK",{fontSize:"11px",color:"#8fa5bd"}).setScrollFactor(0).setDepth(50);
 }
 receive(m:M){if(m.type==="move"&&m.id!==this.id)this.rem.set(m.id,{x:m.x,y:m.y,hp:m.hp,score:m.score});if(m.type==="hit"&&m.to===this.id){this.hp=Math.max(0,this.hp-m.damage);if(this.hp===0){this.hp=40;this.score=Math.max(0,this.score-20)}}if(m.type==="hit"&&m.from===this.id)this.score+=10;if(m.type==="leave")this.rem.delete(m.id)}
 update(){if(this.done)return;let now=Date.now(),left=Math.max(0,this.end-now);this.timer.setText(`${String(Math.floor(left/60000)).padStart(2,"0")}:${String(Math.floor(left/1000)%60).padStart(2,"0")}`);if(!left){this.done=true;return}
 let k=this.keys,x=(k.D?.isDown||k.RIGHT?.isDown?1:0)-(k.A?.isDown||k.LEFT?.isDown?1:0),y=(k.S?.isDown||k.DOWN?.isDown?1:0)-(k.W?.isDown||k.UP?.isDown?1:0);let n=Math.hypot(x,y)||1;this.b.setAcceleration(x/n*1050,y/n*1050);if(!x&&!y)this.b.setAcceleration(0,0);
 if(k.SPACE?.isDown&&now>this.atk){this.atk=now+450;for(let [pid,r]of this.rem){if(pid===this.id)continue;let d=Math.hypot(r.x-this.me.x,r.y-this.me.y);if(d<125)this.send({type:"hit",from:this.id,to:pid,damage:25})}}
 if(now-this.last>70){this.last=now;this.send({type:"move",id:this.id,x:this.me.x,y:this.me.y,hp:this.hp,score:this.score})}
 for(let[p,o]of this.objs)if(p!==this.id){let r=this.rem.get(p);if(r){o.x=Phaser.Math.Linear(o.x,r.x,.22);o.y=Phaser.Math.Linear(o.y,r.y,.22)}}this.hud.setText(`SMASH TOLI • HP ${this.hp} • SCORE ${this.score}`)}
}

function Game({id,ps,at,send,onDone}:{id:string;ps:P[];at:number;send:(m:M)=>void;onDone:(n:number)=>void}){let ref=useRef<HTMLDivElement>(null);useEffect(()=>{if(!ref.current)return;let s=new Arena(id,ps,at,send),g=new Phaser.Game({type:Phaser.AUTO,width:1280,height:720,parent:ref.current,physics:{default:"arcade",arcade:{gravity:{x:0,y:0}}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:s});let f=(e:any)=>s.receive(e.detail);window.addEventListener("smash",f);let t=setInterval(()=>{if(s.done)onDone(s.score)},200);return()=>{window.removeEventListener("smash",f);clearInterval(t);g.destroy(true)}},[]);return <div ref={ref} className="game"/>}

function App(){
 let[room,setRoom]=useState<string|null>(null),[me,setMe]=useState<P|null>(null),[ps,setPs]=useState<P[]>([]),[host,setHost]=useState(""),[start,setStart]=useState(0),[status,setStatus]=useState(""),[name,setName]=useState("Rider"+Math.floor(100+Math.random()*900)),[join,setJoin]=useState(""),[result,setResult]=useState<number|null>(null),[started,setStarted]=useState(false),[phase,setPhase]=useState<"lobby"|"starting"|"game">("lobby");
 let ch=useRef<any>(null),my=useRef(localStorage.getItem("gametoli-player-id")||rid());
 useEffect(()=>localStorage.setItem("gametoli-player-id",my.current),[]);
 const syncPlayers=(state:any)=>{let all:Object[]=[];Object.values(state||{}).forEach((v:any)=>{(Array.isArray(v)?v:[v]).forEach(x=>all.push(x))});let unique=new Map<string,P>();all.forEach((x:any)=>{if(x?.id&&!unique.has(x.id))unique.set(x.id,{id:x.id,name:x.name||"Rider",color:x.color||colorFor(x.id)})});let arr=[...unique.values()].slice(0,MAX);setPs(arr);return arr};
 const send=(m:M)=>ch.current?.send({type:"broadcast",event:"game",payload:m});
 const begin=(at:number)=>{setStart(at);setPhase("starting");setStatus("3… 2… 1… GO!");setTimeout(()=>{setStarted(true);setPhase("game")},Math.max(0,at-Date.now()));};
 const connect=(code:string,p:P,isHost:boolean,hostId:string)=>{if(!supabase){setStatus("Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.");return}
   let c=supabase.channel("smash-toli:"+code,{config:{broadcast:{self:false},presence:{key:p.id}}});ch.current=c;
   c.on("presence",{event:"sync"},()=>{let arr=syncPlayers(c.presenceState());let hs=(c.presenceState() as any)[hostId]?.[0];if(hs?.phase==="starting"&&hs.startAt)begin(hs.startAt)});
   c.on("presence",{event:"join"},()=>syncPlayers(c.presenceState()));
   c.on("presence",{event:"leave"},()=>syncPlayers(c.presenceState()));
   c.on("broadcast",{event:"game"},({payload}:any)=>{let m:any=payload;if(m.type==="start"&&m.hostId===hostId){begin(m.at)}if(["move","hit","leave"].includes(m.type))window.dispatchEvent(new CustomEvent("smash",{detail:m}))});
   c.subscribe(async(s:string)=>{if(s!=="SUBSCRIBED")return;
     await c.track({id:p.id,name:p.name,color:p.color,host:isHost,phase:"lobby",startAt:0});
     syncPlayers(c.presenceState());
     setStatus(isHost?"Room created. Share the link.":"Joined room. Waiting for host to start.");
   });
 };
 const create=()=>{let code=rc(),p={id:my.current,name:name.trim()||"Rider",color:C[0]};let h=p.id;setMe(p);setPs([p]);setHost(h);setRoom(code);history.replaceState({},"",location.pathname+"?room="+code+"&host="+h);connect(code,p,true,h)};
 const joinRoom=(codeArg?:string,hostArg?:string)=>{let code=(codeArg||join).trim().toUpperCase(),h=hostArg||getParam("host");if(code.length<4)return setStatus("Enter a valid room code.");if(!h)return setStatus("This invite link is missing the host. Ask the host to create/share a fresh link.");let isHost=my.current===h;let p={id:my.current,name:name.trim()||"Rider",color:isHost?C[0]:colorFor(my.current)};setMe(p);setHost(h);setRoom(code);history.replaceState({},"",location.pathname+"?room="+code+"&host="+h);connect(code,p,isHost,h)};
 useEffect(()=>{let r=getParam("room"),h=getParam("host");if(r&&h&&!room&&!me)joinRoom(r,h)},[]);
 const startGame=async()=>{if(!me||me.id!==host||ps.length<2||!ch.current)return;let at=Date.now()+3500,seed=Math.floor(Math.random()*1e9);setStart(at);setPhase("starting");setStatus("3… 2… 1… GO!");await ch.current.track({id:me.id,name:me.name,color:me.color,host:true,phase:"starting",startAt:at,seed});await send({type:"start",at,hostId:host,seed} as any);begin(at)};
 const share=()=>{let u=location.href,t=`Join my GameToli Smash Toli match 🎮\n${u}`;window.open("https://wa.me/?text="+encodeURIComponent(t),"_blank")};
 const leave=()=>{if(me)send({type:"leave",id:me.id});ch.current?.untrack();ch.current?.unsubscribe();ch.current=null;setRoom(null);setMe(null);setPs([]);setStarted(false);setPhase("lobby");setResult(null);history.replaceState({},"",location.pathname)};
 if(!room)return <div className="page"><header>GAMETOLI <span>SMASH TOLI • 5 PLAYER</span></header><main><div><small>GAMETOLI ORIGINAL</small><h1>SMASH<br/><b>TOLI</b></h1><p>2–5 players. Two minutes. Attack rivals. Highest score wins.</p></div><section><h2>Create / Join</h2><input value={name} onChange={e=>setName(e.target.value.slice(0,16))} placeholder="Your name"/><button onClick={create}>CREATE ROOM</button><div className="or">OR</div><input value={join} onChange={e=>setJoin(e.target.value.toUpperCase().slice(0,6))} placeholder="ROOM CODE"/><button className="alt" onClick={()=>joinRoom()}>JOIN ROOM</button><small>{status}</small></section></main><footer>APNI GAME. APNI TOLI.</footer></div>;
 return <div className="page"><header>GAMETOLI <span>ROOM {room} • {ps.length}/5</span><button className="exit" onClick={leave}>EXIT</button></header>{phase!=="game"?<main className="lobby"><section><small>{phase==="starting"?"MATCH STARTING":"PRIVATE ROOM"}</small><h1>{room}</h1><p>{phase==="starting"?status:"Share this link through WhatsApp. Players open it and join."}</p><div className="link">{location.href}</div><button onClick={share}>SHARE ON WHATSAPP</button><h3>PLAYERS {ps.length}/5</h3>{ps.map((p,i)=><div className="pl" key={p.id}><b style={{color:p.color}}>P{i+1}</b>{p.name}{p.id===host&&<em>HOST</em>}</div>)}<button disabled={ps.length<2||me?.id!==host||phase!=="lobby"} onClick={startGame}>{ps.length<2?"WAITING FOR PLAYERS":me?.id!==host?"WAITING FOR HOST":`START GAME • ${ps.length} PLAYERS`}</button><small>{status||"Host starts when everyone has joined."}</small></section></main>:<main className="arena"><Game id={me!.id} ps={ps} at={start} send={send} onDone={setResult}/>{result!==null&&<div className="overlay"><section><small>MATCH COMPLETE</small><h2>{result}</h2><p>Your final score</p><button onClick={leave}>BACK TO LOBBY</button></section></div>}</main>}<footer>SMASH TOLI • REAL-TIME PVP</footer></div>
}
createRoot(document.getElementById("root")!).render(<App/>);
