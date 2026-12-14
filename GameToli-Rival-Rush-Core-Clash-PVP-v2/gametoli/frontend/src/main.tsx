import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Phaser from 'phaser';
import { supabase } from './supabase';
import './styles.css';

type PlayerId = 'p1' | 'p2';
type NetState = { x:number; y:number; vx:number; vy:number; onGround:boolean; shards:number; pulse:number; hp:number; finished:boolean; finishTime:number; seq:number; t:number };
type RoomMessage =
  | { type:'hello'; id:PlayerId; name:string }
  | { type:'ready'; id:PlayerId; ready:boolean }
  | { type:'start'; at:number; seed:number; nonce:number }
  | { type:'state'; id:PlayerId; state:NetState }
  | { type:'pulse'; id:PlayerId; at:number; x:number; y:number }
  | { type:'hit'; from:PlayerId; to:PlayerId; at:number }
  | { type:'finish'; id:PlayerId; time:number }
  | { type:'leave'; id:PlayerId };

type Room = { code:string; id:PlayerId; opponent:boolean; ready:boolean; oppReady:boolean; seed:number; startAt:number };

const COLORS = { p1:0x22f2b7, p2:0xff4fd8 };
const ACCENT = '#22f2b7';
const supa = supabase;

function roomCode(){ return Math.random().toString(36).slice(2,7).toUpperCase(); }
function clamp(n:number,a:number,b:number){ return Math.max(a,Math.min(b,n)); }

class DuelAudio {
  ctx:AudioContext|null=null; master:GainNode|null=null;
  ensure(){ if(this.ctx)return; const C=window.AudioContext||(window as any).webkitAudioContext; if(!C)return; this.ctx=new C(); this.master=this.ctx.createGain(); this.master.gain.value=.045; this.master.connect(this.ctx.destination); }
  tone(f:number,d=.1,type:OscillatorType='square',g=.035){ this.ensure(); if(!this.ctx||!this.master)return; if(this.ctx.state==='suspended')this.ctx.resume(); const o=this.ctx.createOscillator(), a=this.ctx.createGain(); o.type=type;o.frequency.value=f;a.gain.setValueAtTime(g,this.ctx.currentTime);a.gain.exponentialRampToValueAtTime(.001,this.ctx.currentTime+d);o.connect(a).connect(this.master);o.start();o.stop(this.ctx.currentTime+d); }
  start(){ [220,277,330,440].forEach((f,i)=>setTimeout(()=>this.tone(f,.22,'triangle',.025),i*80)); }
  jump(){this.tone(420,.09,'triangle',.03)}
  shard(){this.tone(760,.08,'sine',.03);this.tone(1020,.11,'sine',.02)}
  hit(){this.tone(95,.16,'sawtooth',.05);this.tone(170,.1,'square',.025)}
  pulse(){this.tone(180,.14,'sawtooth',.04);this.tone(620,.18,'sine',.025)}
  finish(){[440,554,659,880].forEach((f,i)=>setTimeout(()=>this.tone(f,.24,'triangle',.04),i*85))}
}
const audio=new DuelAudio();

class RivalRushScene extends Phaser.Scene {
  myId:PlayerId; seed:number; send:(m:RoomMessage)=>void; onFinish:(r:any)=>void;
  player!:Phaser.GameObjects.Arc; body!:Phaser.Physics.Arcade.Body; rival!:Phaser.GameObjects.Arc; rivalBody?:Phaser.Physics.Arcade.Body;
  solids:Phaser.GameObjects.Rectangle[]=[]; hazards:any[]=[]; shards:any[]=[]; boosts:any[]=[]; pulses:any[]=[]; decor:any[]=[];
  keys:any; roundStarted=false; finished=false; countdownDone=false; startAt=0; finishTime=0; localStart=0; lastSend=0; seq=0; lastOppSeq=-1;
  myState:NetState={x:140,y:500,vx:0,vy:0,onGround:false,shards:0,pulse:0,hp:100,finished:false,finishTime:0,seq:0,t:0};
  oppState:NetState={...this.myState,x:170,y:500};
  hud:any={}; toast:any[]=[]; cameraTargetX=0; trackEnd=30000; finishX=29400; laneY=570; invulnUntil=0; lastPulse=0; pulseCooldown=0;
  constructor(id:PlayerId,seed:number,startAt:number,send:(m:RoomMessage)=>void,onFinish:(r:any)=>void){ super({key:`RIVAL-${Date.now()}-${Math.random()}`}); this.myId=id;this.seed=seed;this.startAt=startAt;this.send=send;this.onFinish=onFinish; }
  preload(){ }
  create(){
    this.cameras.main.setBackgroundColor('#040713');
    this.keys=this.input.keyboard?.addKeys('A,D,W,LEFT,RIGHT,SPACE,SHIFT');
    this.input.keyboard?.addCapture(['SPACE','SHIFT','LEFT','RIGHT','A','D','W']);
    this.buildWorld();
    const startX=this.myId==='p1'?140:210;
    this.player=this.add.circle(startX,500,18,COLORS[this.myId],1).setDepth(20).setStrokeStyle(3,0xffffff,.7);
    this.physics.add.existing(this.player);
    this.body=this.player.body as Phaser.Physics.Arcade.Body;
    this.body.setCircle(18,-18,-18);this.body.setBounce(.18);this.body.setMaxVelocity(850,1100);this.body.setDragX(500);this.body.setCollideWorldBounds(true);
    this.rival=this.add.circle(this.myId==='p1'?210:140,500,18,COLORS[this.myId==='p1'?'p2':'p1'],.95).setDepth(19).setStrokeStyle(2,0xffffff,.5);
    this.physics.add.existing(this.rival);this.rivalBody=this.rival.body as Phaser.Physics.Arcade.Body;this.rivalBody.setCircle(18,-18,-18);this.rivalBody.setImmovable(true);this.rivalBody.setAllowGravity(false);
    this.cameras.main.setBounds(0,0,this.trackEnd,720);this.cameras.main.startFollow(this.player,true,.09,.09);this.cameras.main.setDeadzone(0.18,0.25);
    this.drawHUD();
    this.showBanner('RIVAL RUSH','CORE CLASH • FIRST TO THE CITADEL');
  }
  buildWorld(){
    this.add.rectangle(this.trackEnd/2,360,this.trackEnd,720,0x050817).setDepth(-20);
    for(let i=0;i<30;i++){
      const x=i*1050+200; const h=80+(i%5)*28;
      this.add.rectangle(x,540-h/2,220,h,0x0c1830,.95).setDepth(-15);
      this.add.rectangle(x,540-h/2,220,2,i%2?0x244a68:0x315b7a,.7).setDepth(-14);
      for(let j=0;j<4;j++) this.add.rectangle(x-80+j*52,530-h/2,22,3,i%3===0?0x22f2b7:0xff4fd8,.6).setDepth(-13);
    }
    for(let i=0;i<85;i++) this.add.circle((i*389)%this.trackEnd,60+(i*71)%270,1+(i%3),0x9bc7ff,.4).setDepth(-18);
    this.add.circle(1080,145,62,0xdff7ff,.12).setDepth(-17);this.add.circle(1080,145,48,0xeafcff,.12).setDepth(-17);
    // Continuous track: no voids.
    const floor=this.add.rectangle(this.trackEnd/2,630,this.trackEnd,180,0x101c2a,1).setDepth(2);
    this.physics.add.existing(floor,true);this.solids.push(floor);
    this.add.rectangle(this.trackEnd/2,544,this.trackEnd,5,0x22f2b7,.8).setDepth(3);
    this.add.rectangle(this.trackEnd/2,552,this.trackEnd,2,0x7affd6,.25).setDepth(3);
    for(let i=0;i<180;i++){const x=i*170;this.add.rectangle(x,612+(i%3)*5,90,3,i%4===0?0x24415a:0x1a2c3f,.8).setDepth(3)}
    this.createObstacles();
    this.createFinish();
    this.physics.add.collider(this.player as any,this.solids as any);
  }
  createObstacles(){
    const rng=()=>{this.seed=(this.seed*1664525+1013904223)>>>0;return this.seed/4294967296};
    for(let x=650;x<this.finishX-500;x+=260+rng()*260){
      const type=Math.floor(rng()*6); const y=555;
      if(type===0){ // bumper
        const o=this.add.rectangle(x,y-20,42,42,0xff3d5f,1).setDepth(10).setStrokeStyle(2,0xffd3dc,.55);this.physics.add.existing(o,true);this.solids.push(o);this.hazards.push({type:'bumper',obj:o});
      } else if(type===1){ // block + jump pad
        const h=48+rng()*35;const o=this.add.rectangle(x,y-h/2,70,h,0x25a9ff,1).setDepth(10).setStrokeStyle(2,0x9ee8ff,.5);this.physics.add.existing(o,true);this.solids.push(o);this.hazards.push({type:'block',obj:o});
        const b=this.add.rectangle(x+105,y-5,62,10,0x22f2b7,.9).setDepth(9);this.physics.add.existing(b,true);this.boosts.push(b);
      } else if(type===2){ // laser gate
        const o=this.add.rectangle(x,y-65,16,125,0xff4fd8,.9).setDepth(9);this.physics.add.existing(o,true);this.hazards.push({type:'laser',obj:o});
      } else if(type===3){ // mines
        for(let j=0;j<3;j++){const o=this.add.circle(x+j*32,y-14-(j%2)*10,12,0xffbd2e,1).setDepth(11);this.physics.add.existing(o,true);this.hazards.push({type:'mine',obj:o})}
      } else if(type===4){ // low ceiling challenge
        const o=this.add.rectangle(x,y-112,150,32,0x7b5cff,.95).setDepth(9);this.physics.add.existing(o,true);this.solids.push(o);this.hazards.push({type:'ceiling',obj:o});
      } else { // shard cluster
        for(let j=0;j<3;j++){const s=this.add.polygon(x+j*34,y-85-(j%2)*25,[-12,0,0,-16,12,0,0,16],0xffe66b,1).setDepth(12);this.physics.add.existing(s);const sb=s.body as Phaser.Physics.Arcade.Body;sb.setAllowGravity(false);sb.setImmovable(true);this.shards.push({obj:s,collected:false})}
      }
    }
    // authored challenge zones
    [4200,8500,13200,18400,23600].forEach((x,i)=>{
      const gate=this.add.rectangle(x,520,110,16,i%2?0xff4fd8:0x22f2b7,.85).setDepth(10);this.physics.add.existing(gate,true);this.solids.push(gate);
      const label=this.add.text(x-60,490,`SECTOR ${i+1}`,{fontFamily:'Arial',fontSize:'11px',fontStyle:'bold',color:'#cfe8ff'}).setDepth(11);this.decor?.push(label);
    });
  }
  createFinish(){
    const x=this.finishX;
    this.add.rectangle(x,360,8,380,0x22f2b7,.3).setDepth(5);
    this.add.rectangle(x,260,220,120,0x08101d,.96).setDepth(8).setStrokeStyle(3,0x22f2b7,.8);
    this.add.text(x-83,220,'CORE CITADEL',{fontFamily:'Arial',fontSize:'18px',fontStyle:'bold',color:'#22f2b7'}).setDepth(9);
    this.add.text(x-64,250,'FINISH GATE',{fontFamily:'Arial',fontSize:'11px',fontStyle:'bold',color:'#fff'}).setDepth(9);
  }
  drawHUD(){
    const w=this.scale.width;
    const bar=this.add.rectangle(w/2,32,w-20,56,0x02050c,.92).setScrollFactor(0).setDepth(100);
    const mine=this.myId==='p1'?'P1':'P2'; const other=this.myId==='p1'?'P2':'P1';
    this.hud.mine=this.add.text(18,16,`${mine}  •  CORE 0/5`,{fontFamily:'Arial',fontSize:'14px',fontStyle:'bold',color:this.myId==='p1'?'#22f2b7':'#ff4fd8'}).setScrollFactor(0).setDepth(101);
    this.hud.opp=this.add.text(190,16,`${other}  •  CORE 0/5`,{fontFamily:'Arial',fontSize:'12px',fontStyle:'bold',color:'#b5c4d6'}).setScrollFactor(0).setDepth(101);
    this.hud.speed=this.add.text(w/2-80,16,'SPEED 0',{fontFamily:'Arial',fontSize:'12px',fontStyle:'bold',color:'#fff'}).setScrollFactor(0).setDepth(101);
    this.hud.pulse=this.add.text(w-190,16,'PULSE 0%',{fontFamily:'Arial',fontSize:'12px',fontStyle:'bold',color:'#ffe66b'}).setScrollFactor(0).setDepth(101);
    this.hud.hp=this.add.text(w-92,16,'HP 100',{fontFamily:'Arial',fontSize:'12px',fontStyle:'bold',color:'#fff'}).setScrollFactor(0).setDepth(101);
    this.hud.distance=this.add.text(18,52,'0m',{fontFamily:'Arial',fontSize:'10px',fontStyle:'bold',color:'#7e93ad'}).setScrollFactor(0).setDepth(101);
    this.hud.tip=this.add.text(w-390,52,'SPACE JUMP  •  SHIFT PULSE  •  A/D CONTROL SPEED',{fontFamily:'Arial',fontSize:'9px',fontStyle:'bold',color:'#7e93ad'}).setScrollFactor(0).setDepth(101);
    this.hud.bar=bar;
  }
  showBanner(title:string,sub:string){
    const c=this.myId==='p1'?0x22f2b7:0xff4fd8; const p=this.add.rectangle(this.scale.width/2,250,600,140,0x02050c,.94).setScrollFactor(0).setDepth(200).setStrokeStyle(2,c,.7);
    const t=this.add.text(this.scale.width/2,215,title,{fontFamily:'Arial',fontSize:'32px',fontStyle:'bold',color:'#ffffff'}).setOrigin(.5).setScrollFactor(0).setDepth(201);
    const s=this.add.text(this.scale.width/2,265,sub,{fontFamily:'Arial',fontSize:'13px',fontStyle:'bold',color:'#91a8bf'}).setOrigin(.5).setScrollFactor(0).setDepth(201);
    setTimeout(()=>[p,t,s].forEach(o=>o.destroy()),1800); this.toast.push(p,t,s);
  }
  countdown(at:number){
    // startAt is a shared wall-clock timestamp from Date.now().
    // Do not compare it with performance.now(), which uses a different clock.
    const now=Date.now(); const left=Math.ceil((at-now)/1000);
    if(left<=0){
      this.roundStarted=true;this.countdownDone=true;
      this.localStart=performance.now();
      audio.start();
      return;
    }
    if((this as any).lastCount!==left){(this as any).lastCount=left;const t=this.add.text(this.scale.width/2,270,String(left),{fontFamily:'Arial Black,Arial',fontSize:'90px',fontStyle:'bold',color:left===1?'#ff4fd8':'#22f2b7',stroke:'#02050c',strokeThickness:8}).setOrigin(.5).setScrollFactor(0).setDepth(300);setTimeout(()=>t.destroy(),650)}
  }
  receive(m:RoomMessage){
    if(m.type==='start'){
      // GAME_START is authoritative for both clients. Use the same wall-clock
      // timestamp so host and rival enter the race together.
      this.startAt=m.at;this.seed=m.seed;this.countdownDone=false;this.roundStarted=false;return;
    }
    if(m.type==='state'&&m.id!==this.myId){if(m.state.seq<=this.lastOppSeq)return;this.lastOppSeq=m.state.seq;this.oppState=m.state;return;}
    if(m.type==='pulse'&&m.id!==this.myId){this.remotePulse(m.x,m.y);return;}
    if(m.type==='hit'&&m.to===this.myId){this.takeHit();return;}
    if(m.type==='finish'&&m.id!==this.myId){this.oppState.finished=true;this.oppState.finishTime=m.time;this.checkResult();}
  }
  remotePulse(x:number,y:number){audio.pulse();const ring=this.add.circle(x,y,20,this.myId==='p1'?COLORS.p2:COLORS.p1,.16).setDepth(30);this.tweens.add({targets:ring,scale:12,alpha:0,duration:450,onComplete:()=>ring.destroy()});const d=Phaser.Math.Distance.Between(this.player.x,this.player.y,x,y);if(d<190)this.body.setVelocityX(this.body.velocity.x-260)}
  takeHit(){if(performance.now()<this.invulnUntil)return;this.invulnUntil=performance.now()+700;this.myState.hp=Math.max(0,this.myState.hp-18);this.body.setVelocityX(Math.max(120,this.body.velocity.x-300));audio.hit();this.player.setFillStyle(0xffffff,1);this.time.delayedCall(140,()=>this.player.setFillStyle(COLORS[this.myId],1));if(this.myState.hp<=0){this.myState.hp=55;this.body.setVelocityX(220)}}
  update(){
    if(!this.player)return;
    if(this.startAt&&!this.roundStarted){this.countdown(this.startAt);return;}
    if(!this.roundStarted||this.finished)return;
    const k=this.keys||{};const left=!!(k.A?.isDown||k.LEFT?.isDown);const right=!!(k.D?.isDown||k.RIGHT?.isDown);const jump=!!(k.W?.isDown||k.SPACE?.isDown);const pulse=!!k.SHIFT?.isDown;
    const base=440; const target=clamp(base+(right?260:0)-(left?180:0),250,760); const delta=target-this.body.velocity.x;this.body.setAccelerationX(clamp(delta*5,-1800,1800));
    const grounded=this.body.blocked.down||this.body.touching.down; const justJump=jump&&!((this as any).jumpHeld);(this as any).jumpHeld=jump;
    if(justJump&&grounded){this.body.setVelocityY(-590);audio.jump()}
    if(pulse&&performance.now()>this.lastPulse&&this.myState.pulse>=100){this.lastPulse=performance.now()+1000;this.myState.pulse=0;audio.pulse();this.send({type:'pulse',id:this.myId,at:Date.now(),x:this.player.x,y:this.player.y});const r=this.add.circle(this.player.x,this.player.y,20,COLORS[this.myId],.2).setDepth(30);this.tweens.add({targets:r,scale:11,alpha:0,duration:380,onComplete:()=>r.destroy()})}
    this.body.velocity.x=clamp(this.body.velocity.x,180,820);
    this.collectShards();this.checkHazards();this.updateBoosts();
    if(this.player.x>=this.finishX-40&&!this.myState.finished){this.myState.finished=true;this.finishTime=(performance.now()-this.localStart)/1000;this.send({type:'finish',id:this.myId,time:this.finishTime});audio.finish();this.showBanner('FINISH REACHED','Waiting for the rival…');this.checkResult()}
    this.myState={x:this.player.x,y:this.player.y,vx:this.body.velocity.x,vy:this.body.velocity.y,onGround:grounded,shards:this.myState.shards,pulse:this.myState.pulse,hp:this.myState.hp,finished:this.myState.finished,finishTime:this.finishTime,seq:this.seq++,t:performance.now()};
    if(performance.now()-this.lastSend>55){this.lastSend=performance.now();this.send({type:'state',id:this.myId,state:this.myState})}
    this.rival.x=Phaser.Math.Linear(this.rival.x,this.oppState.x,.25);this.rival.y=Phaser.Math.Linear(this.rival.y,this.oppState.y,.25);
    this.updateHUD();
  }
  collectShards(){
    for(const s of this.shards){if(s.collected)continue;const d=Phaser.Math.Distance.Between(this.player.x,this.player.y,s.obj.x,s.obj.y);if(d<38){s.collected=true;s.obj.destroy();this.myState.shards++;this.myState.pulse=clamp(this.myState.pulse+22,0,100);audio.shard();this.showFloating('+1 CORE',this.player.x,this.player.y-35)}}
  }
  checkHazards(){
    if(performance.now()<this.invulnUntil)return;
    for(const h of this.hazards){if(!h.obj.active)continue;const d=Phaser.Math.Distance.Between(this.player.x,this.player.y,h.obj.x,h.obj.y);if(d<46){if(h.type==='mine'||h.type==='laser'){this.takeHit();this.body.setVelocityY(-280)}else if(h.type==='bumper'){this.body.setVelocityX(Math.max(160,this.body.velocity.x-360));this.body.setVelocityY(-220);this.takeHit()}else if(h.type==='block'){/* collision handled */}}}
  }
  updateBoosts(){for(const b of this.boosts){if(!b.active)continue;if(Math.abs(this.player.x-b.x)<48&&Math.abs(this.player.y-b.y)<55){this.body.setVelocityX(Math.max(this.body.velocity.x,780));this.myState.pulse=clamp(this.myState.pulse+8,0,100)}}}
  showFloating(t:string,x:number,y:number){const o=this.add.text(x,y,t,{fontFamily:'Arial',fontSize:'13px',fontStyle:'bold',color:'#ffe66b'}).setDepth(50);this.tweens.add({targets:o,y:y-35,alpha:0,duration:500,onComplete:()=>o.destroy()})}
  updateHUD(){if(!this.hud.mine)return;this.hud.mine.setText(`${this.myId==='p1'?'P1':'P2'}  •  CORE ${this.myState.shards}/5+`);this.hud.opp.setText(`${this.myId==='p1'?'P2':'P1'}  •  CORE ${this.oppState.shards}/5+`);this.hud.speed.setText(`SPEED ${Math.round(this.body.velocity.x)}`);this.hud.pulse.setText(`PULSE ${Math.round(this.myState.pulse)}%`);this.hud.hp.setText(`HP ${this.myState.hp}`);this.hud.distance.setText(`${Math.floor(this.player.x/10)}m`)}
  checkResult(){if(!this.myState.finished||!this.oppState.finished)return;this.finished=true;const win=this.finishTime<this.oppState.finishTime;this.onFinish({win,me:this.finishTime,opponent:this.oppState.finishTime,cores:this.myState.shards,opponentCores:this.oppState.shards});}
}

function GameCanvas({room,onFinish,send}:{room:Room;onFinish:(r:any)=>void;send:(m:RoomMessage)=>void}){
  const ref=useRef<HTMLDivElement>(null); const sceneRef=useRef<RivalRushScene|null>(null);
  useEffect(()=>{if(!ref.current)return;const scene=new RivalRushScene(room.id,room.seed,room.startAt,send,onFinish);sceneRef.current=scene;const game=new Phaser.Game({type:Phaser.AUTO,width:1280,height:720,parent:ref.current,backgroundColor:'#040713',physics:{default:'arcade',arcade:{gravity:{x:0,y:1500},debug:false}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},render:{antialias:true,powerPreference:'high-performance'},scene});const receive=(e:any)=>scene.receive(e.detail);window.addEventListener('gametoli-net',receive);return()=>{window.removeEventListener('gametoli-net',receive);sceneRef.current=null;game.destroy(true)}},[room.code,room.id,room.seed,room.startAt,send]);return <div ref={ref} className="duel-canvas"/>;
}

function GameToliLogo(){return <div className="gt-logo"><div className="gt-mark"><span/><span/><span/><i/></div><div><b>GAME<span>TOLI</span></b><small>APNI GAME. APNI TOLI.</small></div></div>}

function App(){
  const [room,setRoom]=useState<Room|null>(null); const [code,setCode]=useState(''); const [join,setJoin]=useState(''); const [name,setName]=useState(()=>`Rider${Math.floor(100+Math.random()*900)}`); const [status,setStatus]=useState(''); const [winner,setWinner]=useState<any>(null); const channelRef=useRef<any>(null); const myIdRef=useRef<PlayerId>('p1');
  const [connected,setConnected]=useState(false); const [ready,setReady]=useState(false); const [oppReady,setOppReady]=useState(false); const [started,setStarted]=useState(false); const [starting,setStarting]=useState(false);
  const cleanup=()=>{try{channelRef.current?.unsubscribe()}catch{}channelRef.current=null;setConnected(false)};
  useEffect(()=>()=>cleanup(),[]);
  const subscribe=(roomCode:string,id:PlayerId,host:boolean)=>{
    if(!supa){setStatus('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.');return;}
    cleanup();myIdRef.current=id;const ch=supa.channel(`rival-rush:${roomCode}`,{config:{broadcast:{self:false}}});channelRef.current=ch;
    ch.on('broadcast',{event:'game'},({payload}:{payload:RoomMessage})=>{
      const m=payload;if(m.type==='hello'&&m.id!==id){setRoom(r=>r?{...r,opponent:true}:r);setStatus(`${m.name} joined the arena.`)}
      if(m.type==='ready'&&m.id!==id)setOppReady(m.ready);
      if(m.type==='start'){
        setRoom(r=>r?{...r,seed:m.seed,startAt:m.at}:r);
        setStarting(true);
        setStarted(true);
        setStatus('MATCH STARTING — 3… 2… 1… GO!');
      }
      if(m.type==='state'||m.type==='pulse'||m.type==='hit'||m.type==='finish'||m.type==='leave')window.dispatchEvent(new CustomEvent('gametoli-net',{detail:m}))
    }).subscribe((s:string)=>{if(s==='SUBSCRIBED'){setConnected(true);setStatus(host?'Room created. Share the code.':'Joined room. Waiting for host.');ch.send({type:'broadcast',event:'game',payload:{type:'hello',id,name} as RoomMessage})}});
  };
  const createRoom=()=>{const c=roomCode();const r:Room={code:c,id:'p1',opponent:false,ready:false,oppReady:false,seed:Math.floor(Math.random()*1e9),startAt:0};setRoom(r);setCode(c);setWinner(null);subscribe(c,'p1',true)};
  const joinRoom=()=>{const c=join.trim().toUpperCase();if(c.length<4){setStatus('Enter a valid room code.');return;}const r:Room={code:c,id:'p2',opponent:false,ready:false,oppReady:false,seed:0,startAt:0};setRoom(r);setCode(c);setWinner(null);subscribe(c,'p2',false)};
  const broadcast=useCallback((m:RoomMessage)=>{channelRef.current?.send({type:'broadcast',event:'game',payload:m});window.dispatchEvent(new CustomEvent('gametoli-net',{detail:m}))},[]);
  const toggleReady=()=>{const next=!ready;setReady(next);broadcast({type:'ready',id:myIdRef.current,ready:next});setStatus(next?'READY — waiting for rival.':'Not ready.');};
  useEffect(()=>{if(room?.id==='p1'&&connected&&ready&&oppReady&&!started){const at=Date.now()+2500;const m:RoomMessage={type:'start',at,seed:room.seed||Math.floor(Math.random()*1e9),nonce:Date.now()};
      setRoom(r=>r?{...r,startAt:at,seed:m.seed}:r);
      setStarting(true);
      setStatus('MATCH STARTING — 3… 2… 1… GO!');
      broadcast(m);
      setStarted(true)}},[room?.id,connected,ready,oppReady,started]);
  const exit=()=>{if(room)broadcast({type:'leave',id:room.id});cleanup();setRoom(null);setReady(false);setOppReady(false);setStarted(false);setStarting(false);setWinner(null);setStatus('');};
  const result=(r:any)=>setWinner(r);
  return <div className="site"><header><button className="brand-btn" onClick={exit}><GameToliLogo/></button><div className="top-badge">2D ARCADE • REAL-TIME PVP</div><div className={`conn ${connected?'on':''}`}>{connected?'● ONLINE':'○ OFFLINE'}</div></header>
    {!room ? <main className="lobby-page"><section className="hero-copy"><div className="eyebrow">GAMETOLI ORIGINAL • SEGA-ERA ENERGY, NEW RULES</div><h1>RIVAL RUSH<br/><span>CORE CLASH</span></h1><p>Two riders. One neon course. Collect cores, build your pulse, break the rival's rhythm and reach the Citadel first.</p><div className="pill-row"><span>REAL-TIME PVP</span><span>NO DOWNLOAD</span><span>ONE ROUND • 3 SECTORS</span></div></section><section className="lobby-card"><div className="lobby-title"><div><small>CREATE MATCH</small><h2>Start a Rival Room</h2></div><div className="room-icon">VS</div></div><input value={name} onChange={e=>setName(e.target.value.slice(0,16))} placeholder="Rider name"/><button className="primary" onClick={createRoom}>CREATE PVP ROOM →</button><div className="divider"><span>OR</span></div><input value={join} onChange={e=>setJoin(e.target.value.toUpperCase().slice(0,6))} placeholder="ENTER ROOM CODE"/><button className="secondary" onClick={joinRoom}>JOIN RIVAL →</button>{status&&<div className="status">{status}</div>}</section><section className="how"><h3>HOW THE DUEL WORKS</h3><div className="rules"><div><b>01</b><strong>RUSH</strong><span>Auto-run forward. A/D changes your speed.</span></div><div><b>02</b><strong>CHARGE</strong><span>Collect Core Shards to charge your Pulse.</span></div><div><b>03</b><strong>CLASH</strong><span>SHIFT fires a shockwave that can knock the rival back.</span></div><div><b>04</b><strong>FINISH</strong><span>Reach the Citadel first. Fastest time wins.</span></div></div></section></main> : <main className="match-page"><div className="match-bar"><div><small>RIVAL ROOM</small><strong>{room.code}</strong></div><div className="match-status">{room.opponent?'RIVAL CONNECTED':'WAITING FOR RIVAL…'}</div><button className="secondary" onClick={exit}>EXIT</button></div>{!started?<section className="ready-card"><div className="vs-orbit"><div className="rider p1">P1</div><div className="vs">VS</div><div className="rider p2">P2</div></div><h1>{room.opponent?'READY FOR THE CLASH?':'ROOM OPEN'}</h1><p>{room.opponent?'Both riders must ready up.':'Send this code to your rival, then wait for them to join.'}</p><div className="share-code">{room.code}</div><div className="ready-row"><span className={ready?'ready':''}>YOU {ready?'✓ READY':'NOT READY'}</span><span className={oppReady?'ready':''}>RIVAL {oppReady?'✓ READY':'WAITING'}</span></div><button className="primary" disabled={!room.opponent} onClick={toggleReady}>{ready?'CANCEL READY':'READY UP →'}</button>{status&&<div className="status">{status}</div>}</section>:<section className="game-wrap"><GameCanvas room={room} onFinish={result} send={broadcast}/>{starting&&<div className="match-starting">MATCH STARTING…</div>}<div className="game-help">A/D or ←/→ speed • SPACE jump • SHIFT pulse • First to CORE CITADEL wins</div>{winner&&<div className="winner-overlay"><div className="winner-card"><small>{winner.win?'VICTORY':'DEFEAT'}</small><h2>{winner.win?'YOU WIN':'RIVAL WINS'}</h2><p>Your time: <b>{winner.me?.toFixed(2)}s</b> • Rival: <b>{winner.opponent?.toFixed(2)}s</b></p><div className="score-row"><span>YOUR CORES <b>{winner.cores}</b></span><span>RIVAL CORES <b>{winner.opponentCores}</b></span></div><button className="primary" onClick={exit}>BACK TO LOBBY</button></div></div>}</section>}</main>}
    <footer><GameToliLogo/><span>A Brand of VB Mannschaft • GameToli Original</span></footer>
  </div>
}

createRoot(document.getElementById('root')!).render(<App/>);
