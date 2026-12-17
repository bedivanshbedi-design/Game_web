import React,{useEffect,useRef,useState}from"react";
import{createRoot}from"react-dom/client";
import Phaser from"phaser";
import{supabase}from"./supabase";
import"./styles.css";

type P={id:string;name:string;color:string;char:number};
type Coin={id:number;x:number;y:number};
type Hole={id:number;x:number;y:number};
type Score={id:string;name:string;color:string;score:number;alive:boolean};
type MapId="neon"|"jungle"|"candy"|"lava";
type Mode="multi"|"solo";
type M=
 |{type:"move";id:string;x:number;y:number;score:number;alive:boolean}
 |{type:"collect";coin:Coin;player:string;score:number}
 |{type:"hole";player:string;score:number}
 |{type:"respawn";player:string;x:number;y:number;alive:boolean;score:number}
 |{type:"leave";id:string}
 |{type:"start";at:number;hostId:string;seed:number;coins:Coin[];holes:Hole[];duration:number;map:MapId;target?:number}
 |{type:"final";scores:Score[]};

const C=["#22f2b7","#ff4fd8","#ffcc33","#5aa7ff","#ff704d","#b56cff","#ff8a3d","#5ce1e6","#a6ff4d","#ff5f8f"],MAX=5;
const CHARACTERS=[
 {name:"Bolt",color:"#22f2b7",icon:"⚡"},{name:"Blaze",color:"#ff4fd8",icon:"🔥"},{name:"Sunny",color:"#ffcc33",icon:"☀"},{name:"Sky",color:"#5aa7ff",icon:"★"},{name:"Rex",color:"#ff704d",icon:"◆"},{name:"Violet",color:"#b56cff",icon:"✦"},{name:"Tiger",color:"#ff8a3d",icon:"🐯"},{name:"Aqua",color:"#5ce1e6",icon:"●"},{name:"Leaf",color:"#a6ff4d",icon:"✿"},{name:"Rose",color:"#ff5f8f",icon:"♥"}
];
const rid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-5);
const rc=()=>Math.random().toString(36).slice(2,8).toUpperCase();
const colorFor=(id:string)=>C[[...id].reduce((a,x)=>a+x.charCodeAt(0),0)%C.length];
const getParam=(k:string)=>new URLSearchParams(location.search).get(k)||"";

const MAPS:{id:MapId;name:string;tag:string;description:string;bg:number;floor:number;wall:number;accent:string;obstacles:[number,number,number,number][];decor:number}[]=[
 {id:"neon",name:"NEON CITY",tag:"Electric grid",description:"Tight city blocks, cross barriers and central lanes.",bg:0x07111e,floor:0x10263b,wall:0x22f2b7,accent:"#22f2b7",decor:0x2b75ff,obstacles:[[390,255,250,34],[1210,255,250,34],[390,645,250,34],[1210,645,250,34],[800,225,34,170],[800,675,34,170],[570,430,190,28],[1030,430,190,28],[800,560,34,110]]},
 {id:"jungle",name:"JUNGLE RUN",tag:"Wild maze",description:"Dense jungle walls create winding lanes and choke points.",bg:0x06170d,floor:0x17351b,wall:0x7dff5a,accent:"#7dff5a",decor:0x2d8b42,obstacles:[[350,275,260,46],[1250,275,260,46],[350,625,260,46],[1250,625,260,46],[800,215,46,180],[800,685,46,180],[560,430,220,38],[1040,430,220,38],[800,430,120,38],[650,315,42,100],[950,585,42,100]]},
 {id:"candy",name:"CANDY LAND",tag:"Color chaos",description:"Candy walls split the arena into zig-zag collection routes.",bg:0x180a21,floor:0x3b1e4d,wall:0xff66cc,accent:"#ff66cc",decor:0xffc3ef,obstacles:[[370,245,230,40],[1230,245,230,40],[370,655,230,40],[1230,655,230,40],[800,235,40,155],[800,665,40,155],[540,435,180,36],[1060,435,180,36],[800,435,110,36],[650,565,40,90],[950,305,40,90]]},
 {id:"lava",name:"LAVA CORE",tag:"Volcanic arena",description:"Long lava walls and central choke points make routes risky.",bg:0x1d0806,floor:0x442019,wall:0xff7043,accent:"#ff7043",decor:0xffc21a,obstacles:[[370,260,260,46],[1230,260,260,46],[370,640,260,46],[1230,640,260,46],[800,215,46,185],[800,685,46,185],[540,435,230,38],[1060,435,230,38],[800,435,150,38],[650,350,42,120],[950,520,42,120]]}
];
const mapBy=(id:MapId)=>MAPS.find(m=>m.id===id)||MAPS[0];
function seeded(seed:number){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}};
function makePoints(seed:number,count:number,map:MapId,holes=false){
 const rnd=seeded(seed),out:any[]=[],m=mapBy(map);
 const blocked=(x:number,y:number)=>m.obstacles.some(([cx,cy,w,h])=>x>cx-w/2-55&&x<cx+w/2+55&&y>cy-h/2-55&&y<cy+h/2+55);
 for(let i=0;i<count;i++){let tries=0,x=200,y=180;do{x=170+rnd()*1260;y=145+rnd()*610;tries++}while((blocked(x,y)||out.some(p=>Math.hypot(p.x-x,p.y-y)<115))&&tries<300);out.push({id:i,x,y});}
 return out;
}
const STARTS:[[number,number],[number,number],[number,number],[number,number],[number,number]]=[[230,180],[1570,820],[230,820],[1570,180],[900,500]];
function makeHoles(seed:number,map:MapId){
 const rnd=seeded((seed^0x9e3779b9^Math.floor(Math.random()*0x7fffffff))>>>0),out:Hole[]=[];
 for(let i=0;i<3;i++){
  let h:Hole;let tries=0;
  do{h=makePoints((Math.floor(rnd()*0xffffffff))>>>0,1,map,true)[0] as Hole;tries++}
  while(tries<700&&(STARTS.some(([x,y])=>Math.hypot(x-h.x,y-h.y)<190)||out.some(v=>Math.hypot(v.x-h.x,v.y-h.y)<230)));
  out.push({...h,id:i});
 }
 return out;
}
function makeCoins(seed:number,map:MapId,holes:Hole[]=[]){
 const rnd=seeded((seed^0x51ed270b)>>>0),out:Coin[]=[];
 for(let i=0;i<3;i++){
  let c=makePoints((Math.floor(rnd()*0xffffffff))>>>0,1,map,false)[0] as Coin;
  let tries=0;
  do{
   c=makePoints((Math.floor(rnd()*0xffffffff))>>>0,1,map,false)[0] as Coin;
   tries++;
  }while(tries<500 && (holes.some(h=>Math.hypot(h.x-c.x,h.y-c.y)<105)||STARTS.some(([x,y])=>Math.hypot(x-c.x,y-c.y)<135)||out.some(v=>Math.hypot(v.x-c.x,v.y-c.y)<150)));
  out.push({...c,id:i});
 }
 return out;
}
function replacementCoin(seed:number,map:MapId,holes:Hole[],existing:Coin[],avoidX?:number,avoidY?:number){
 const rnd=seeded(seed>>>0);let c:Coin;let tries=0;
 do{c=makePoints((Math.floor(rnd()*0xffffffff))>>>0,1,map,false)[0] as Coin;tries++}
 while(tries<500&&(holes.some(h=>Math.hypot(h.x-c.x,h.y-c.y)<105)||STARTS.some(([x,y])=>Math.hypot(x-c.x,y-c.y)<135)||existing.some(v=>Math.hypot(v.x-c.x,v.y-c.y)<150)||(avoidX!==undefined&&Math.hypot(avoidX-c.x,avoidY!-c.y)<90)));
 return c;
}

class Arena extends Phaser.Scene{
 mobile={up:false,down:false,left:false,right:false};
 id:string;ps:P[];send:(m:M)=>void;isHost:boolean;end:number;duration:number;target:number;mapId:MapId;map=MAPS[0];
 me!:Phaser.GameObjects.Arc;b!:Phaser.Physics.Arcade.Body;objs=new Map<string,Phaser.GameObjects.Arc>();labels=new Map<string,Phaser.GameObjects.Text>();rem=new Map<string,{x:number;y:number;score:number;alive:boolean}>();
 coins=new Map<number,Phaser.GameObjects.Arc>();coinData:Coin[]=[];holes:Hole[]=[];avatars=new Map<string,Phaser.GameObjects.Container>();score=0;alive=true;respawnAt=0;last=0;hud!:Phaser.GameObjects.Text;scoreHud!:Phaser.GameObjects.Text;timer!:Phaser.GameObjects.Text;done=false;finalSent=false;keys:any;onFinal?:(scores:Score[])=>void;
 constructor(id:string,ps:P[],at:number,duration:number,target:number,send:(m:M)=>void,isHost:boolean,coins:Coin[],holes:Hole[],map:MapId){super("arena");this.id=id;this.ps=ps;this.end=at+duration;this.duration=duration;this.target=target;this.send=send;this.isHost=isHost;this.coinData=coins;this.holes=holes;this.mapId=map;this.map=mapBy(map)}
 create(){
  this.cameras.main.setBackgroundColor(this.map.bg);this.cameras.main.setBounds(0,0,1800,1000);this.cameras.main.setZoom(0.70);this.cameras.main.centerOn(900,500);this.physics.world.setBounds(100,100,1600,800);
  this.add.rectangle(900,500,1800,1000,this.map.bg).setDepth(-20);
  for(let i=0;i<100;i++){const x=(i*137)%1600,y=35+(i*83)%830;this.add.circle(x,y,1+i%4,this.map.decor,.25).setDepth(-10)}
  this.add.rectangle(900,500,1600,800,this.map.floor).setStrokeStyle(10,this.map.wall,.95).setDepth(-5);
  this.drawMapDecor();
  const wallT=30;[[900,100,1600,wallT],[900,900,1600,wallT],[100,500,wallT,800],[1700,500,wallT,800]].forEach(a=>{const o=this.add.rectangle(...a as any,this.map.wall);this.physics.add.existing(o,true)});
  this.map.obstacles.forEach(([x,y,w,h],i)=>{const o=this.add.rectangle(x,y,w,h,[0x193b55,0x285d32,0x7a2d78,0x6d281c][i%4],1).setStrokeStyle(4,this.map.wall,.75);this.physics.add.existing(o,true)});
  this.holes.forEach(h=>{const ring=this.add.circle(h.x,h.y,38,0x020307).setStrokeStyle(6,0x000000,1).setDepth(2);const glow=this.add.circle(h.x,h.y,25,this.map.wall,.16).setDepth(2);this.tweens.add({targets:[ring,glow],scale:1.14,alpha:.55,duration:650,yoyo:true,repeat:-1})});
  this.coinData.forEach(c=>this.spawnCoin(c));
  const starts=[[230,180],[1570,820],[230,820],[1570,180],[900,500]];
  this.ps.forEach((p,i)=>{const q=starts[i]||starts[4],o=this.add.circle(q[0],q[1],20,0xffffff,0).setDepth(5);this.physics.add.existing(o);const b=o.body as Phaser.Physics.Arcade.Body;b.setCircle(20,-20,-20);b.setCollideWorldBounds(true);b.setMaxVelocity(520,520);b.setDrag(190);this.objs.set(p.id,o);this.rem.set(p.id,{x:q[0],y:q[1],score:0,alive:true});const col=Phaser.Display.Color.HexStringToColor(p.color).color;const av=this.add.container(q[0],q[1]).setDepth(6);this.buildAvatar(av,p.char,col);this.avatars.set(p.id,av);this.labels.set(p.id,this.add.text(q[0]-30,q[1]-42,p.name,{fontSize:"12px",fontStyle:"bold",color:p.color,stroke:"#000",strokeThickness:3}).setDepth(10))});
  const solids=this.children.list.filter(x=>(x as any).body?.immovable) as any[];for(const o of this.objs.values())this.physics.add.collider(o,solids as any);
  this.me=this.objs.get(this.id)!;this.b=this.me.body as Phaser.Physics.Arcade.Body;
  this.keys=this.input.keyboard?.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT")||{};
  const mobileHandler=(e:any)=>{const d=e.detail||{};this.mobile={up:!!d.up,down:!!d.down,left:!!d.left,right:!!d.right};};
  window.addEventListener("gametoli-mobile",mobileHandler);
  this.events.once("shutdown",()=>window.removeEventListener("gametoli-mobile",mobileHandler));
  this.add.rectangle(18,10,760,72,0x02060c,.88).setScrollFactor(0).setDepth(49);this.hud=this.add.text(35,22,"",{fontSize:"20px",fontStyle:"bold",color:"#fff",stroke:"#000",strokeThickness:4}).setScrollFactor(0).setDepth(50);
  this.add.rectangle(1015,10,235,72,0x02060c,.94).setScrollFactor(0).setDepth(49);this.scoreHud=this.add.text(810,24,"",{fontSize:"24px",fontStyle:"bold",color:"#ffcc33",stroke:"#000",strokeThickness:5}).setOrigin(.5,0).setScrollFactor(0).setDepth(50);this.timer=this.add.text(1132,22,"",{fontSize:"31px",fontStyle:"bold",color:this.map.accent,stroke:"#000",strokeThickness:5}).setOrigin(.5,0).setScrollFactor(0).setDepth(50);
  this.add.text(35,60,this.target?`TARGET ${this.target} COINS • COLLECT GOLD • AVOID BLACK HOLES`:`COLLECT GOLD COINS • AVOID BLACK HOLES • HOLE = 5s RESPAWN`,{fontSize:"11px",color:"#d7e6f4",stroke:"#000",strokeThickness:3}).setScrollFactor(0).setDepth(50);
  this.add.text(800,835,this.map.name,{fontSize:"18px",fontStyle:"bold",color:this.map.accent,stroke:"#000",strokeThickness:4}).setOrigin(.5).setScrollFactor(0).setDepth(50);
 }
 buildAvatar(av:Phaser.GameObjects.Container,char:number,col:number){const skin=0xffd0a6,dark=0x1d2633;av.removeAll(true);av.add(this.add.ellipse(0,10,28,20,col));av.add(this.add.rectangle(0,0,16,22,col));av.add(this.add.circle(0,-15,14,skin));av.add(this.add.circle(-5,-17,2,0x111111));av.add(this.add.circle(5,-17,2,0x111111));if(char%10===0){av.add(this.add.rectangle(-16,-4,6,25,col));av.add(this.add.rectangle(16,-4,6,25,col));av.add(this.add.arc(0,-29,16,190,350,false,0x203040,1));}else if(char%10===1){av.add(this.add.circle(0,-29,15,col));av.add(this.add.triangle(0,-38,0,-22,-13,-25,col));av.add(this.add.triangle(0,-38,0,-22,13,-25,col));}else if(char%10===2){av.add(this.add.rectangle(-14,5,28,6,0xfff5f5));av.add(this.add.rectangle(0,-28,20,6,col));}else if(char%10===3){av.add(this.add.arc(0,-27,16,200,340,false,col,1));}else if(char%10===4){av.add(this.add.rectangle(-18,-2,8,20,col));av.add(this.add.rectangle(18,-2,8,20,col));av.add(this.add.circle(0,-29,9,col));}else if(char%10===5){av.add(this.add.star(0,-29,5,17,8,col));}else if(char%10===6){av.add(this.add.triangle(0,-34,0,-18,-16,-22,col));av.add(this.add.triangle(0,-34,0,-18,16,-22,col));}else if(char%10===7){av.add(this.add.arc(0,-29,17,180,360,false,col,1));}else if(char%10===8){av.add(this.add.circle(0,-30,10,0xa6ff4d));av.add(this.add.circle(-11,-30,6,0xa6ff4d));av.add(this.add.circle(11,-30,6,0xa6ff4d));}else{av.add(this.add.star(0,-29,5,15,7,col));}av.add(this.add.rectangle(-7,23,6,10,dark));av.add(this.add.rectangle(7,23,6,10,dark));av.add(this.add.rectangle(-20,4,7,15,skin));av.add(this.add.rectangle(20,4,7,15,skin));}
 drawMapDecor(){
  if(this.mapId==="neon"){for(let x=180;x<1450;x+=140)this.add.line(x,140,0,0,0,520,this.map.wall,.12).setLineWidth(2);}
  if(this.mapId==="jungle"){for(let i=0;i<28;i++){const x=150+(i*173)%1300,y=130+(i*97)%640;this.add.circle(x,y,18,this.map.decor,.28);this.add.circle(x,y-20,12,this.map.decor,.2);}}
  if(this.mapId==="candy"){for(let i=0;i<18;i++){const x=150+(i*211)%1300,y=150+(i*131)%600;this.add.circle(x,y,14,[0xff66cc,0xffcc33,0x66ccff][i%3],.28);}}
  if(this.mapId==="lava"){for(let i=0;i<16;i++){const x=160+(i*97)%1280,y=160+(i*173)%580;this.add.circle(x,y,9,this.map.decor,.38);}}
 }
 spawnCoin(c:Coin){const o=this.add.circle(c.x,c.y,17,0xffcc33).setStrokeStyle(4,0xfff5a3,.95).setDepth(4);this.tweens.add({targets:o,scale:1.25,duration:500,yoyo:true,repeat:-1});this.coins.set(c.id,o)}
 claimCoin(c:Coin,player:string,score:number){this.coins.get(c.id)?.destroy();this.coins.delete(c.id);const r=this.rem.get(player);if(r)r.score=score;if(player===this.id)this.score=score}
 checkCoins(player:string,x:number,y:number,current:number){if(!this.isHost||!this.rem.get(player)?.alive)return;for(const c of [...this.coinData]){if(Math.hypot(c.x-x,c.y-y)<48){const next=current+1;const n=replacementCoin((Date.now()^c.id^next^Math.floor(Math.random()*0x7fffffff))>>>0,this.mapId,this.holes,this.coinData.filter(v=>v.id!==c.id),x,y);this.claimCoin(c,player,next);this.coinData=this.coinData.filter(v=>v.id!==c.id).concat([{id:c.id,x:n.x,y:n.y}]);this.spawnCoin(n);this.send({type:"collect",coin:n,player,score:next});break;}}}
 checkHole(){if(!this.alive)return;for(const h of this.holes){if(Math.hypot(this.me.x-h.x,this.me.y-h.y)<40){this.alive=false;this.respawnAt=Date.now()+5000;this.send({type:"hole",player:this.id,score:this.score});this.me.setVisible(false);this.avatars.get(this.id)?.setVisible(false);this.b.setVelocity(0,0);this.b.setAcceleration(0,0);return}}}
 receive(m:M){
  if(m.type==="move"&&m.id!==this.id){this.rem.set(m.id,{x:m.x,y:m.y,score:m.score,alive:m.alive});if(this.isHost&&m.alive)this.checkCoins(m.id,m.x,m.y,m.score)}
  if(m.type==="collect"){const r=this.rem.get(m.player);if(r)r.score=m.score;if(m.player===this.id)this.score=m.score;const old=this.coinData.find(c=>c.id===m.coin.id);if(old)this.coins.get(old.id)?.destroy();this.coins.delete(m.coin.id);this.coinData=this.coinData.filter(c=>c.id!==m.coin.id).concat([m.coin]);this.spawnCoin(m.coin)}
  if(m.type==="hole"){const r=this.rem.get(m.player);if(r)r.alive=false;this.avatars.get(m.player)?.setVisible(false);if(m.player===this.id){this.alive=false;this.me.setVisible(false);this.respawnAt=Date.now()+5000}}
  if(m.type==="respawn"){const r=this.rem.get(m.player);if(r){r.alive=true;r.x=m.x;r.y=m.y;r.score=m.score}if(m.player===this.id){this.alive=true;this.me.setVisible(true);this.avatars.get(this.id)?.setVisible(true);this.me.setPosition(m.x,m.y);this.avatars.get(this.id)?.setPosition(m.x,m.y);this.b.reset(m.x,m.y)}}
  if(m.type==="leave"){this.rem.delete(m.id);this.objs.get(m.id)?.destroy();this.labels.get(m.id)?.destroy();this.avatars.get(m.id)?.destroy()}
  if(m.type==="final"&&!this.done){this.done=true;this.onFinal?.(m.scores)}
 }
 getScores():Score[]{return this.ps.map(p=>{const r=this.rem.get(p.id);return{id:p.id,name:p.name,color:p.color,score:p.id===this.id?this.score:(r?.score||0),alive:p.id===this.id?this.alive:(r?.alive??true)}}).sort((a,b)=>b.score-a.score)}
 finish(){if(this.done)return;this.done=true;const scores=this.getScores();if(this.isHost&&!this.finalSent){this.finalSent=true;this.send({type:"final",scores})}this.onFinal?.(scores)}
 update(){if(this.done)return;const now=Date.now(),left=Math.max(0,this.end-now);const mins=String(Math.floor(left/60000)).padStart(2,"0"),secs=String(Math.floor(left/1000)%60).padStart(2,"0");this.timer.setText(`TIME ${mins}:${secs}`);this.scoreHud.setText(this.target?`SCORE ${this.score} / ${this.target}`:`SCORE ${this.score}`);if(this.target&&this.score>=this.target){this.finish();return}if(!left){this.finish();return}
  if(!this.alive){const wait=Math.max(0,this.respawnAt-now);this.timer.setText(`RESPAWN ${Math.ceil(wait/1000)}s`);if(!wait){const q=STARTS[this.ps.findIndex(p=>p.id===this.id)]||STARTS[0];this.alive=true;this.me.setVisible(true);this.avatars.get(this.id)?.setVisible(true);this.me.setPosition(q[0],q[1]);this.avatars.get(this.id)?.setPosition(q[0],q[1]);this.b.reset(q[0],q[1]);this.send({type:"respawn",player:this.id,x:q[0],y:q[1],alive:true,score:this.score})}return}
  const k=this.keys,x=(k.D?.isDown||k.RIGHT?.isDown||this.mobile.right?1:0)-(k.A?.isDown||k.LEFT?.isDown||this.mobile.left?1:0),y=(k.S?.isDown||k.DOWN?.isDown||this.mobile.down?1:0)-(k.W?.isDown||k.UP?.isDown||this.mobile.up?1:0),n=Math.hypot(x,y)||1;this.b.setAcceleration(x/n*1050,y/n*1050);if(!x&&!y)this.b.setAcceleration(0,0);this.me.x=Phaser.Math.Clamp(this.me.x,128,1672);this.me.y=Phaser.Math.Clamp(this.me.y,128,872);this.avatars.get(this.id)?.setPosition(this.me.x,this.me.y);
  this.checkHole();if(this.isHost)this.checkCoins(this.id,this.me.x,this.me.y,this.score);if(now-this.last>70){this.last=now;this.send({type:"move",id:this.id,x:this.me.x,y:this.me.y,score:this.score,alive:this.alive})}
  for(const[p,o]of this.objs){const r=this.rem.get(p);if(p!==this.id&&r){o.setVisible(r.alive);o.x=Phaser.Math.Linear(o.x,r.x,.22);o.y=Phaser.Math.Linear(o.y,r.y,.22);this.avatars.get(p)?.setVisible(r.alive).setPosition(o.x,o.y);this.labels.get(p)?.setVisible(r.alive).setPosition(o.x-30,o.y-42)}else{this.avatars.get(p)?.setPosition(o.x,o.y);this.labels.get(p)?.setPosition(o.x-30,o.y-42)}}
  const scores=this.ps.map(p=>`${p.name}: ${p.id===this.id?this.score:(this.rem.get(p.id)?.score||0)}`).join("   |   ");this.hud.setText(this.target?`SOLO • ${scores}   •   TARGET ${this.target}`:`COIN RUSH • ${scores}`);
 }
}

function Game({id,ps,at,duration,target,send,onDone,isHost,coins,holes,map,device}:{id:string;ps:P[];at:number;duration:number;target:number;send:(m:M)=>void;onDone:(scores:Score[])=>void;isHost:boolean;coins:Coin[];holes:Hole[];map:MapId;device:"pc"|"mobile"}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!ref.current)return;const s=new Arena(id,ps,at,duration,target,send,isHost,coins,holes,map);s.onFinal=onDone;const g=new Phaser.Game({type:Phaser.AUTO,width:1280,height:720,parent:ref.current,backgroundColor:"#07111e",render:{antialias:true,pixelArt:false},physics:{default:"arcade",arcade:{gravity:{x:0,y:0},debug:false}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[s]});const f=(e:any)=>s.receive(e.detail);window.addEventListener("smash",f);return()=>{window.removeEventListener("smash",f);g.destroy(true)}},[id,at,duration,target,map,device]);
 useEffect(()=>{if(device!=="mobile")return;const root=ref.current?.parentElement;if(!root)return;const sendMobile=(el:Element,down:boolean)=>{const dir=el.getAttribute("data-dir");const state=(root as any).__mobile||{up:false,down:false,left:false,right:false};if(dir)state[dir]=down;(root as any).__mobile=state;window.dispatchEvent(new CustomEvent("gametoli-mobile",{detail:state}))};const buttons=[...root.querySelectorAll("[data-dir]")];const down=(e:Event)=>{e.preventDefault();sendMobile(e.currentTarget as Element,true)};const up=(e:Event)=>{e.preventDefault();sendMobile(e.currentTarget as Element,false)};buttons.forEach(b=>{b.addEventListener("pointerdown",down);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("pointerleave",up)});return()=>buttons.forEach(b=>{b.removeEventListener("pointerdown",down);b.removeEventListener("pointerup",up);b.removeEventListener("pointercancel",up);b.removeEventListener("pointerleave",up)})},[device]);
 return <div className={`game-shell ${device}`}><div ref={ref} className="game"/>{device==="mobile"&&<div className="mobile-controls" aria-label="Mobile controls"><div/><button data-dir="up">▲</button><div/><button data-dir="left">◀</button><button data-dir="down">▼</button><button data-dir="right">▶</button></div>}</div>;
}

function App(){
 let[room,setRoom]=useState<string|null>(null),[me,setMe]=useState<P|null>(null),[ps,setPs]=useState<P[]>([]),[host,setHost]=useState(""),[start,setStart]=useState(0),[coins,setCoins]=useState<Coin[]>([]),[holes,setHoles]=useState<Hole[]>([]),[map,setMap]=useState<MapId>("neon"),[duration,setDuration]=useState(120000),[target,setTarget]=useState(30),[status,setStatus]=useState(""),[name,setName]=useState("Rider"+Math.floor(100+Math.random()*900)),[join,setJoin]=useState(""),[result,setResult]=useState<Score[]|null>(null),[mode,setMode]=useState<Mode>("multi"),[character,setCharacter]=useState(0),[device,setDevice]=useState<"pc"|"mobile">("pc"),[phase,setPhase]=useState<"home"|"solo"|"lobby"|"starting"|"game"|"result">("home");
 let ch=useRef<any>(null),my=useRef(rid());
 const syncPlayers=(state:any)=>{let all:any[]=[];Object.values(state||{}).forEach((v:any)=>{(Array.isArray(v)?v:[v]).forEach(x=>all.push(x))});const unique=new Map<string,P>();all.forEach(x=>{if(x?.id&&!unique.has(x.id))unique.set(x.id,{id:x.id,name:x.name||"Rider",color:x.color||colorFor(x.id),char:Number.isFinite(x.char)?x.char:0})});const arr=[...unique.values()].slice(0,MAX);setPs(arr);return arr};
 const send=(m:M)=>ch.current?.send({type:"broadcast",event:"game",payload:m});
 const begin=(at:number,c:Coin[],h:Hole[],d:number,mp:MapId,t:number)=>{setStart(at);setCoins(c);setHoles(h);setDuration(d);setMap(mp);setTarget(t);setPhase("starting");setStatus("3… 2… 1… GO!");window.setTimeout(()=>setPhase("game"),Math.max(0,at-Date.now()))};
 const connect=(code:string,p:P,isHost:boolean,hostId:string)=>{if(!supabase){setStatus("Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.");return}const c=supabase.channel("smash-toli:"+code,{config:{broadcast:{self:true},presence:{key:p.id}}});ch.current=c;
  c.on("presence",{event:"sync"},()=>{const state=c.presenceState() as any;syncPlayers(state);const hs=state[hostId]?.[0];if(hs?.phase==="starting"&&hs.startAt&&hs.coins)begin(hs.startAt,hs.coins,hs.holes||[],hs.duration||120000,hs.map||"neon",hs.target||0)});
  c.on("presence",{event:"join"},()=>syncPlayers(c.presenceState()));c.on("presence",{event:"leave"},()=>syncPlayers(c.presenceState()));
  c.on("broadcast",{event:"game"},({payload}:any)=>{const m:M=payload;if(m.type==="start"&&m.hostId===hostId)begin(m.at,m.coins,m.holes,m.duration,m.map,m.target||0);if(["move","collect","hole","respawn","leave","final"].includes(m.type))window.dispatchEvent(new CustomEvent("smash",{detail:m}))});
  c.subscribe(async(s:string)=>{if(s!=="SUBSCRIBED")return;await c.track({id:p.id,name:p.name,color:p.color,host:isHost,char:p.char,phase:"lobby",startAt:0,coins:[],holes:[],duration:120000,map:"neon",target:0});syncPlayers(c.presenceState());setStatus(isHost?"Room created. Share the code or WhatsApp link.":"Joined room. Waiting for host to start.")});
 };
 const create=()=>{const code=rc(),p={id:my.current,name:name.trim()||"Rider",color:CHARACTERS[character].color,char:character},h=p.id;setMode("multi");setMe(p);setPs([p]);setHost(h);setRoom(code);setPhase("lobby");history.replaceState({},"",location.pathname+"?room="+code+"&host="+h);connect(code,p,true,h)};
 const joinRoom=(codeArg?:string,hostArg?:string)=>{const code=(codeArg||join).trim().toUpperCase(),h=hostArg||getParam("host");if(code.length<4)return setStatus("Enter a valid room code.");if(!h)return setStatus("This invite link is missing the host.");const isHost=my.current===h,p={id:my.current,name:name.trim()||"Rider",color:CHARACTERS[character].color,char:character};setMode("multi");setMe(p);setHost(h);setRoom(code);setPhase("lobby");history.replaceState({},"",location.pathname+"?room="+code+"&host="+h);connect(code,p,isHost,h)};
 useEffect(()=>{const r=getParam("room"),h=getParam("host");if(r&&h&&!room&&!me)joinRoom(r,h)},[]);
 const startGame=async()=>{if(!me||me.id!==host||ps.length<2||!ch.current)return;const at=Date.now()+3500,seed=Math.floor(Math.random()*1e9),h=makeHoles(seed,map),c=makeCoins(seed,map,h);setStart(at);setCoins(c);setHoles(h);setPhase("starting");setStatus("3… 2… 1… GO!");await ch.current.track({id:me.id,name:me.name,color:me.color,host:true,char:me.char,phase:"starting",startAt:at,seed,coins:c,holes:h,duration,map,target:0});await send({type:"start",at,hostId:host,seed,coins:c,holes:h,duration,map});begin(at,c,h,duration,map,0)};
 const startSolo=()=>{const p={id:my.current,name:name.trim()||"Solo Rider",color:CHARACTERS[character].color,char:character},at=Date.now()+1800,seed=Math.floor(Math.random()*1e9),h=makeHoles(seed,map),c=makeCoins(seed,map,h);setMode("solo");setMe(p);setPs([p]);setHost(p.id);setStart(at);setCoins(c);setHoles(h);setStatus("Get ready…");begin(at,c,h,duration,map,target)};
 const share=()=>{const u=location.href,t=`Join my GameToli Coin Rush 🎮\nRoom Code: ${room}\n${u}`;window.open("https://wa.me/?text="+encodeURIComponent(t),"_blank")};
 const copyCode=async()=>{if(room){await navigator.clipboard?.writeText(room);setStatus("Room code copied. Send it to your friends.")}};
 const leave=()=>{if(me&&room)send({type:"leave",id:me.id});ch.current?.untrack();ch.current?.unsubscribe();ch.current=null;setRoom(null);setMe(null);setPs([]);setPhase("home");setResult(null);history.replaceState({},"",location.pathname)};
 const final=(scores:Score[])=>{setResult(scores);setPhase("result")};
 const updateName=(value:string)=>{const n=value.slice(0,16);setName(n);if(me&&room){const next={...me,name:n||"Rider"};setMe(next);ch.current?.track({id:next.id,name:next.name,color:next.color,host:next.id===host,char:next.char,phase:"lobby",startAt:0,coins:[],holes:[],duration,map,target:0})}};
 const selected=mapBy(map);
 if(phase==="home")return <div className="page"><header>GAMETOLI <span>COIN RUSH • 2–5 PLAYERS + SOLO</span></header><main className="home"><div><small>GAMETOLI ORIGINAL</small><h1>COIN<br/><b>RUSH</b></h1><p>Collect the live 3-coin set, dodge deadly holes and chase the highest score. Play with friends or train alone against a coin target.</p><div className="home-pills"><span>3 ACTIVE COINS</span><span>3 DEADLY HOLES</span><span>4 MAPS</span><span>5s RESPAWN</span></div></div><section><h2>Choose your game</h2><label>Your name</label><input value={name} onChange={e=>setName(e.target.value.slice(0,16))} placeholder="Your name"/><label>How are you playing?</label><div className="device-row"><button className={device==="pc"?"selected-device":"alt"} onClick={()=>setDevice("pc")}>🖥️ PC / LAPTOP</button><button className={device==="mobile"?"selected-device":"alt"} onClick={()=>setDevice("mobile")}>📱 MOBILE</button></div><button onClick={create}>CREATE MULTIPLAYER ROOM</button><div className="or">OR</div><input value={join} onChange={e=>setJoin(e.target.value.toUpperCase().slice(0,6))} placeholder="ROOM CODE"/><button className="alt" onClick={()=>joinRoom()}>JOIN BY CODE</button><button className="solo-btn" onClick={()=>setPhase("solo")}>PLAY SOLO</button><small>{status}</small></section></main><footer>APNI GAME. APNI TOLI. • A BRAND OF VB MANNSCHAFT</footer></div>;
 if(phase==="solo")return <div className="page"><header>GAMETOLI <span>SOLO COIN CHALLENGE</span><button className="exit" onClick={()=>setPhase("home")}>BACK</button></header><main className="lobby solo-setup"><section><small>SOLO MODE • NO INTERNET REQUIRED</small><h1>COIN TARGET</h1><p>Collect a particular number of coins before the timer reaches zero. The 3 active coins keep moving to new random locations after every collection.</p><label>How are you playing?</label><div className="device-row"><button className={device==="pc"?"selected-device":"alt"} onClick={()=>setDevice("pc")}>🖥️ PC / LAPTOP</button><button className={device==="mobile"?"selected-device":"alt"} onClick={()=>setDevice("mobile")}>📱 MOBILE</button></div><label>Choose character</label><div className="characters">{CHARACTERS.map((c,i)=><button key={c.name} className={character===i?"character selected-character":"character"} onClick={()=>setCharacter(i)}><span>{c.icon}</span><b>{c.name}</b></button>)}</div><label>Target coins</label><div className="target-row">{[10,20,30,50,75,100].map(v=><button key={v} className={target===v?"selected":"alt"} onClick={()=>setTarget(v)}>{v} COINS</button>)}</div><label>Time limit</label><div className="time-row">{[1,2,3,5,10].map(v=><button key={v} className={duration===v*60000?"selected":"alt"} onClick={()=>setDuration(v*60000)}>{v} MIN</button>)}</div><label>Choose map</label><div className="maps">{MAPS.map(m=><button key={m.id} className={map===m.id?"map-card selected-map":"map-card"} onClick={()=>setMap(m.id)}><b>{m.name}</b><small>{m.tag}</small><span>{m.description}</span></button>)}</div><button className="start-solo" onClick={startSolo}>START SOLO • {target} COINS • {duration/60000} MIN</button></section></main><footer>COIN RUSH • SOLO CHALLENGE</footer></div>;
 if(phase==="lobby"||phase==="starting")return <div className="page"><header>GAMETOLI <span>ROOM {room} • {ps.length}/5</span><button className="exit" onClick={leave}>EXIT</button></header><main className="lobby"><section><small>{phase==="starting"?"MATCH STARTING":"PRIVATE ROOM"}</small><h1>{room}</h1><p>{phase==="starting"?status:"Share the room code OR send the WhatsApp link."}</p><label>Your name</label><input value={name} onChange={e=>updateName(e.target.value)} disabled={phase!=="lobby"}/><label>Choose your character</label><div className="characters">{CHARACTERS.map((c,i)=><button key={c.name} className={character===i?"character selected-character":"character"} onClick={()=>{setCharacter(i);if(me&&room){const next={...me,char:i,color:c.color};setMe(next);ch.current?.track({id:next.id,name:next.name,color:next.color,char:i,host:next.id===host,phase:"lobby",startAt:0,coins:[],holes:[],duration,map,target:0})}}}><span>{c.icon}</span><b>{c.name}</b></button>)}</div><div className="share-row"><button onClick={copyCode}>COPY ROOM CODE</button><button className="wa" onClick={share}>WHATSAPP LINK</button></div>{me?.id===host&&phase==="lobby"&&<><label>Game time — host only</label><div className="time-row">{Array.from({length:10},(_,i)=>i+1).map(m=><button key={m} className={duration===m*60000?"selected":"alt"} onClick={()=>setDuration(m*60000)}>{m} MIN</button>)}</div><label>Choose map — host only</label><div className="maps">{MAPS.map(m=><button key={m.id} className={map===m.id?"map-card selected-map":"map-card"} onClick={()=>setMap(m.id)}><b>{m.name}</b><small>{m.tag}</small><span>{m.description}</span></button>)}</div></>}<div className="link">{location.href}</div><h3>PLAYERS {ps.length}/5</h3>{ps.map((p,i)=><div className="pl" key={p.id}><b style={{color:p.color}}>P{i+1}</b>{p.name}{p.id===host&&<em>HOST</em>}</div>)}<button disabled={ps.length<2||me?.id!==host||phase!=="lobby"} onClick={startGame}>{ps.length<2?"WAITING FOR PLAYERS":me?.id!==host?"WAITING FOR HOST":`START GAME • ${selected.name} • ${duration/60000} MIN`}</button><small>{status||"Host chooses time/map and starts when ready."}</small></section></main><footer>COIN RUSH • GAMETOLI</footer></div>;
 if(phase==="game")return <div className="page"><header>GAMETOLI <span>{mode==="solo"?`SOLO • ${selected.name}`:`ROOM ${room}`}</span><button className="exit" onClick={leave}>EXIT</button></header><main className="arena"><Game id={me!.id} ps={ps} at={start} duration={duration} target={mode==="solo"?target:0} send={send} onDone={final} isHost={true} coins={coins} holes={holes} map={map} device={device}/></main><footer>WASD / ARROWS MOVE • COLLECT COINS • AVOID HOLES • {selected.name}</footer></div>;
 return <div className="page"><header>GAMETOLI <span>{mode==="solo"?"SOLO RESULT":"MATCH RESULT"}</span></header><main className="lobby result"><section><small>{mode==="solo"?"SOLO CHALLENGE COMPLETE":"MATCH COMPLETE"}</small><h1>{mode==="solo"?(result?.[0]?.score||0)>=target?"TARGET REACHED":"TIME UP":"FINAL RESULTS"}</h1>{result?.map((s,i)=><div className="score-row" key={s.id}><span>#{i+1}</span><b style={{color:s.color}}>{s.name}</b><strong>{s.score}{mode==="solo"?` / ${target}`:""}</strong></div>)}<button onClick={()=>{if(mode==="solo"){setPhase("solo")}else leave()}}>{mode==="solo"?"PLAY AGAIN":"BACK TO HOME"}</button></section></main><footer>COIN RUSH • GAMETOLI</footer></div>;
}
createRoot(document.getElementById("root")!).render(<App/>);
