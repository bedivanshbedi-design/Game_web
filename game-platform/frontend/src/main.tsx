import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Phaser from 'phaser';
import { supabase } from './supabase';
import './styles.css';

type GameId = 'ball' | 'drift' | 'arena' | 'sky' | 'mind';
type Screen = 'home' | 'library' | 'game' | 'store' | 'profile';

type GameDef = { id: GameId; title: string; genre: string; mode: string; description: string; price: string; accent: string; rounds: number; difficulty: string };

const GAMES: GameDef[] = [
  { id:'ball', title:'Ball Rush: Nightmare Run', genre:'Physics Racing', mode:'Solo • CPU • Multiplayer', description:'Eight brutal stages of precision, momentum and traps. One mistake can cost the run.', price:'FREE', accent:'#19f5b1', rounds:8, difficulty:'NIGHTMARE' },
  { id:'drift', title:'Neon Drift X', genre:'Arcade Racing', mode:'Solo • Time Attack', description:'High-speed neon circuits, moving barriers and shrinking reaction windows.', price:'FREE', accent:'#ff4fd8', rounds:5, difficulty:'NIGHTMARE' },
  { id:'arena', title:'Cyber Arena: Last Core', genre:'Survival Action', mode:'Solo • Waves', description:'Survive relentless enemy waves while the arena closes around you.', price:'PREMIUM', accent:'#6e7cff', rounds:6, difficulty:'NIGHTMARE' },
  { id:'sky', title:'Sky Duel: Vector Clash', genre:'Arcade Combat', mode:'Solo • CPU', description:'Pilot a vector fighter, dodge missiles and destroy the enemy core.', price:'PREMIUM', accent:'#ffb84d', rounds:5, difficulty:'NIGHTMARE' },
  { id:'mind', title:'MindGrid: Overload', genre:'Puzzle / Strategy', mode:'Solo • Score Attack', description:'Solve increasingly hostile grids before the timer collapses.', price:'FREE', accent:'#00d9ff', rounds:7, difficulty:'NIGHTMARE' },
];

function Logo({compact=false}:{compact?:boolean}) {
  return <div className={`logo ${compact?'compact':''}`} aria-label="GameToli">
    <div className="logo-orb"><div className="logo-core"/><div className="logo-ring"/><span>G</span></div>
    {!compact && <div><b>GAME<span>TOLI</span></b><small>APNI GAME. APNI TOLI.</small></div>}
  </div>;
}

class BaseScene extends Phaser.Scene {
  gameId: GameId; round=1; rounds=1; done=false; started=0; onFinish:(score:number)=>void=()=>{};
  constructor(key:string, gameId:GameId){ super(key); this.gameId=gameId; }
  finish(score:number){ if(this.done) return; this.done=true; this.onFinish(score); }
  label(text:string,x:number,y:number,size=22,color='#ffffff'){ return this.add.text(x,y,text,{fontFamily:'Arial',fontSize:`${size}px`,fontStyle:'bold',color}).setOrigin(.5); }
}

class BallScene extends BaseScene {
  ball!:Phaser.Physics.Arcade.Image; cursors!:Phaser.Types.Input.Keyboard.CursorKeys; keys!:any; platforms!:Phaser.Physics.Arcade.StaticGroup; finishX=0; start=0; lives=3;
  constructor(){super('BallScene','ball');}
  create(){
    this.cameras.main.setBackgroundColor('#07101d');
    const W=6800,H=700; this.physics.world.setBounds(0,0,W,H); this.cameras.main.setBounds(0,0,W,H);
    this.add.rectangle(W/2,H/2,W,H,0x07101d);
    for(let x=0;x<W;x+=160){ this.add.rectangle(x+80,610,156,180, x%320===0?0x12263b:0x0e1e31); }
    this.platforms=this.physics.add.staticGroup();
    const floor=this.platforms.create(W/2,635,W,80) as Phaser.Physics.Arcade.Image; floor.setVisible(false); floor.refreshBody();
    for(let i=0;i<58;i++){
      const x=260+i*112; const y=530-(i%5)*42; const w=48+(i%4)*18;
      const r=this.add.rectangle(x,y,w,26, i%3===0?0xff355e:(i%3===1?0x19f5b1:0x7b61ff),.9); this.physics.add.existing(r,true); this.platforms.add(r);
      if(i%7===3){ const spike=this.add.triangle(x+55,y-32,0,40,22,0,44,40,0xffc43d); this.physics.add.existing(spike,true); this.platforms.add(spike); }
    }
    for(let x=900;x<W;x+=700){ const gate=this.add.rectangle(x,370,22,260,0xff355e,.8); this.physics.add.existing(gate,true); this.platforms.add(gate); }
    this.finishX=W-220; this.add.rectangle(this.finishX,340,12,520,0x19f5b1); this.label('FINISH',this.finishX,180,28,'#19f5b1');
    const g=this.add.graphics(); g.fillStyle(0xffffff); g.fillCircle(24,24,24); g.lineStyle(4,0x19f5b1); g.strokeCircle(24,24,24); g.generateTexture('ballPlayer',48,48); g.destroy();
    this.ball=this.physics.add.image(110,540,'ballPlayer'); this.ball.setCircle(23); this.ball.setBounce(.35); this.ball.setMaxVelocity(720,1000); this.ball.setDragX(40); this.ball.setTint(0x19f5b1);
    this.physics.add.collider(this.ball,this.platforms,(b:any)=>{ if(b.y>650){this.lives--; this.ball.setPosition(110,500); this.ball.setVelocity(0); if(this.lives<=0)this.finish(0); }});
    this.cursors=this.input.keyboard!.createCursorKeys(); this.keys=this.input.keyboard!.addKeys('W,A,S,D'); this.cameras.main.startFollow(this.ball,true,.09,.09); this.start=performance.now();
    this.add.text(20,20,'NIGHTMARE • BALL RUSH',{
      fontFamily:'Arial',
      fontSize:'18px',
      fontStyle:'bold',
      color:'#19f5b1'
    }).setScrollFactor(0);
  }
  update(){
    if(this.done)return; const b=this.ball.body as Phaser.Physics.Arcade.Body; const left=this.cursors.left.isDown||this.keys.A.isDown,right=this.cursors.right.isDown||this.keys.D.isDown,up=this.cursors.up.isDown||this.keys.W.isDown;
    b.setAccelerationX(left?-1250:right?1250:0); if(up && b.blocked.down)b.setVelocityY(-600); if(this.ball.x>this.finishX)this.finish(Math.max(1,Math.round((performance.now()-this.start)/10)));
  }
}

class DriftScene extends BaseScene {
  car!:Phaser.GameObjects.Rectangle; vx=0; obstacles:Phaser.GameObjects.Rectangle[]=[]; start=0; distance=0;
  constructor(){super('DriftScene','drift');}
  create(){
    this.cameras.main.setBackgroundColor('#080313'); this.add.rectangle(340,310,680,620,0x0b0620); for(let y=0;y<620;y+=70)this.add.rectangle(340,y,360,42,0x181040);
    this.car=this.add.rectangle(340,520,34,58,0xff4fd8); this.add.rectangle(340,560,420,4,0xff4fd8,.45);
    for(let i=0;i<18;i++){const o=this.add.rectangle(80+(i%5)*130,80+Math.floor(i/5)*105,42,42,i%2?0x6e7cff:0xff4fd8); this.obstacles.push(o);}
    this.add.text(20,18,'NIGHTMARE • NEON DRIFT X',{fontFamily:'Arial',fontSize:'18px',fontStyle:'bold',color:'#ff4fd8'}); this.start=performance.now();
  }
  update(){ if(this.done)return; const curs=this.input.keyboard!.createCursorKeys(); const a=curs.left.isDown?-0.7:curs.right.isDown?0.7:0; this.vx=(this.vx+a)*.92; this.car.x=Phaser.Math.Clamp(this.car.x+this.vx,90,590); this.obstacles.forEach(o=>{o.y+=5.8;if(o.y>650){o.y=-40;o.x=80+Math.random()*520;this.distance++;} if(Phaser.Geom.Intersects.RectangleToRectangle(this.car.getBounds(),o.getBounds()))this.finish(0);}); if(performance.now()-this.start>42000)this.finish(Math.max(1,10000-Math.floor(this.distance*220)-(performance.now()-this.start)/10)); }
}

class ArenaScene extends BaseScene {
  player!:Phaser.GameObjects.Arc; enemies:Phaser.GameObjects.Arc[]=[]; bullets:Phaser.GameObjects.Arc[]=[]; wave=1; start=0;
  constructor(){super('ArenaScene','arena');}
  create(){ this.cameras.main.setBackgroundColor('#060816'); this.add.circle(340,310,250,0x0c1230); this.player=this.add.circle(340,310,18,0x6e7cff); this.start=performance.now(); for(let i=0;i<8;i++)this.spawnEnemy(); this.input.on('pointerdown',(p:Phaser.Input.Pointer)=>this.shoot(p.x,p.y)); this.add.text(20,18,'NIGHTMARE • CYBER ARENA',{fontFamily:'Arial',fontSize:'18px',fontStyle:'bold',color:'#6e7cff'}); }
  spawnEnemy(){ const e=this.add.circle(Math.random()*640+20,Math.random()*580+20,12,0xff355e); this.enemies.push(e); }
  shoot(x:number,y:number){const b=this.add.circle(this.player.x,this.player.y,5,0x00d9ff); const a=Phaser.Math.Angle.Between(this.player.x,this.player.y,x,y); this.physics.add.existing(b); (b.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(a)*620,Math.sin(a)*620); this.bullets.push(b);}
  update(){ if(this.done)return; const k=this.input.keyboard!.createCursorKeys(); const sp=6; this.player.x=Phaser.Math.Clamp(this.player.x+(k.left.isDown?-sp:k.right.isDown?sp:0),20,660); this.player.y=Phaser.Math.Clamp(this.player.y+(k.up.isDown?-sp:k.down.isDown?sp:0),20,600); this.enemies.forEach(e=>{const a=Phaser.Math.Angle.Between(e.x,e.y,this.player.x,this.player.y);e.x+=Math.cos(a)*(2.2+this.wave*.2);e.y+=Math.sin(a)*(2.2+this.wave*.2);if(Phaser.Math.Distance.Between(e.x,e.y,this.player.x,this.player.y)<26)this.finish(0);}); this.bullets=this.bullets.filter(b=>{let alive=true;this.enemies=this.enemies.filter(e=>{if(Phaser.Math.Distance.Between(b.x,b.y,e.x,e.y)<18){e.destroy();alive=false;this.spawnEnemy();return false;}return true});if(!b.active||b.x<0||b.x>680||b.y<0||b.y>620){b.destroy();return false}return alive}); if(performance.now()-this.start>50000)this.finish(Math.max(1,5000-this.enemies.length*100)); }
}

class SkyScene extends BaseScene {
  ship!:Phaser.GameObjects.Triangle; enemy!:Phaser.GameObjects.Triangle; start=0; missiles:Phaser.GameObjects.Arc[]=[];
  constructor(){super('SkyScene','sky');}
  create(){ this.cameras.main.setBackgroundColor('#0b0b18'); for(let i=0;i<70;i++)this.add.circle(Math.random()*680,Math.random()*620,Math.random()*2+1,0xffffff,.7); this.ship=this.add.triangle(340,520,0,45,22,0,44,45,0xffb84d); this.enemy=this.add.triangle(340,110,0,45,22,0,44,45,0xff355e); this.start=performance.now(); this.add.text(20,18,'NIGHTMARE • SKY DUEL',{fontFamily:'Arial',fontSize:'18px',fontStyle:'bold',color:'#ffb84d'}); }
  update(){ if(this.done)return;const c=this.input.keyboard!.createCursorKeys();this.ship.x=Phaser.Math.Clamp(this.ship.x+(c.left.isDown?-7:c.right.isDown?7:0),25,655);this.ship.y=Phaser.Math.Clamp(this.ship.y+(c.up.isDown?-7:c.down.isDown?7:0),25,595);if(Math.random()<.025){const m=this.add.circle(this.enemy.x,this.enemy.y+30,5,0xff355e);this.missiles.push(m);};this.missiles=this.missiles.filter(m=>{m.y+=6.5;if(Phaser.Math.Distance.Between(m.x,m.y,this.ship.x,this.ship.y)<24){this.finish(0);return false}if(m.y>650){m.destroy();return false}return true});if(performance.now()-this.start>45000)this.finish(9000-Math.floor((performance.now()-this.start)/10)); }
}

class MindScene extends BaseScene {
  selected:number[]=[]; cells:Phaser.GameObjects.Rectangle[]=[]; start=0; target:number[]=[]; status!:Phaser.GameObjects.Text;
  constructor(){super('MindScene','mind');}
  create(){ this.cameras.main.setBackgroundColor('#041018'); this.start=performance.now(); this.status=this.add.text(340,40,'MEMORIZE THE SIGNAL',{fontFamily:'Arial',fontSize:'20px',fontStyle:'bold',color:'#00d9ff'}).setOrigin(.5); const n=16; this.target=[...Array(n).keys()].sort(()=>Math.random()-.5).slice(0,6); for(let i=0;i<n;i++){const x=140+(i%4)*135,y=150+Math.floor(i/4)*110;const cell=this.add.rectangle(x,y,92,72,0x123044).setInteractive();cell.on('pointerdown',()=>this.pick(i,cell));this.cells.push(cell);}this.time.delayedCall(1800,()=>this.cells.forEach((c,i)=>{if(this.target.includes(i))c.setFillStyle(0x00d9ff)})); this.time.delayedCall(2800,()=>this.cells.forEach(c=>c.setFillStyle(0x123044))); }
  pick(i:number,c:Phaser.GameObjects.Rectangle){if(this.done)return;if(this.target.includes(i)){this.selected.push(i);c.setFillStyle(0x19f5b1);if(this.selected.length===this.target.length)this.finish(Math.max(1,10000-Math.floor((performance.now()-this.start)/5)));}else{c.setFillStyle(0xff355e);this.finish(0)}}
  update(){if(!this.done&&performance.now()-this.start>18000)this.finish(0)}
}

function GameCanvas({gameId,onFinish}:{gameId:GameId;onFinish:(score:number)=>void}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
   if(!ref.current)return;
   const sceneMap:any={ball:BallScene,drift:DriftScene,arena:ArenaScene,sky:SkyScene,mind:MindScene};
   const game=new Phaser.Game({type:Phaser.AUTO,width:680,height:620,parent:ref.current,backgroundColor:'#050914',physics:{default:'arcade',arcade:{gravity:{x:0,y:0},debug:false}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[sceneMap[gameId]]});
   const scene=game.scene.getScene(sceneMap[gameId].prototype.sys?.settings?.key || ({ball:'BallScene',drift:'DriftScene',arena:'ArenaScene',sky:'SkyScene',mind:'MindScene'} as any)[gameId]) as BaseScene;
   const timer=window.setTimeout(()=>{ const active=game.scene.getScenes(true)[0] as BaseScene|undefined; if(active)active.onFinish=onFinish; },50);
   return()=>{window.clearTimeout(timer);game.destroy(true);};
 },[gameId]);
 return <div className="canvas-shell"><div ref={ref} className="game-canvas"/></div>;
}

function App(){
 const [screen,setScreen]=useState<Screen>('home'); const [game,setGame]=useState<GameDef>(GAMES[0]); const [score,setScore]=useState<number|null>(null); const [user,setUser]=useState<any>(null); const [auth,setAuth]=useState(false);
 useEffect(()=>{supabase?.auth?.getSession?.().then(({data}:any)=>setUser(data?.session?.user||null)).catch(()=>{}); const sub=supabase?.auth?.onAuthStateChange?.((_e:any,s:any)=>setUser(s?.user||null)); return()=>sub?.data?.subscription?.unsubscribe?.();},[]);
 const launch=(g:GameDef)=>{setGame(g);setScore(null);setScreen('game')};
 return <div className="app">
   <div className="ambient a1"/><div className="ambient a2"/><header><div onClick={()=>setScreen('home')} className="clickable"><Logo/></div><nav><button onClick={()=>setScreen('home')}>Home</button><button onClick={()=>setScreen('library')}>Games</button><button onClick={()=>setScreen('store')}>Game Store</button><button>Leaderboard</button></nav><button className="profile-pill" onClick={()=>setScreen('profile')}>{user?.email?user.email.split('@')[0]:'LOGIN'}</button></header>
   {screen==='home'&&<main><section className="hero"><div className="hero-copy"><div className="eyebrow">GAME PLATFORM • FREE + PREMIUM • MULTIPLAYER</div><h1>Different games.<br/><span>One legendary arena.</span></h1><p>Race, drift, survive, fight and think. GameToli is built as a real game platform — not a single-game website.</p><div className="hero-actions"><button className="primary" onClick={()=>setScreen('library')}>EXPLORE GAMES →</button><button className="ghost" onClick={()=>setScreen('store')}>PREMIUM ARCADE</button></div><div className="stats"><b>05 <small>GAMES</small></b><b>31 <small>ROUNDS</small></b><b>∞ <small>CHALLENGES</small></b></div></div><div className="hero-visual"><div className="holo"><Logo compact/><strong>NIGHTMARE<br/>MODE</strong><small>HARDER THAN HARD</small><div className="orbit o1"/><div className="orbit o2"/></div></div></section>
   <section className="featured"><div className="section-title"><div><span>FEATURED ARCADES</span><h2>Pick your kind of chaos</h2></div><button onClick={()=>setScreen('library')}>VIEW ALL →</button></div><div className="game-grid">{GAMES.slice(0,4).map(g=><GameCard key={g.id} g={g} onPlay={launch}/>)}</div></section></main>}
   {screen==='library'&&<main className="page"><div className="page-head"><div><span>GAME LIBRARY</span><h1>Five genres. Nightmare difficulty.</h1><p>Every playable tile below launches a real game scene. No placeholder black screens.</p></div></div><div className="game-grid wide">{GAMES.map(g=><GameCard key={g.id} g={g} onPlay={launch}/>)}</div></main>}
   {screen==='store'&&<main className="page"><div className="page-head"><span>GAME STORE</span><h1>Premium games are coming alive.</h1><p>Paid content is separated from the free arcade. Payments stay server-verified when you connect Razorpay.</p></div><div className="store-grid">{GAMES.filter(g=>g.price==='PREMIUM').map(g=><GameCard key={g.id} g={g} onPlay={launch}/>)}</div></main>}
   {screen==='profile'&&<main className="profile-page"><div className="profile-card"><div className="avatar">G</div><span>PLAYER PROFILE</span><h1>{user?.email?user.email.split('@')[0]:'Guest Player'}</h1><p>{user?.email||'Sign in to save scores, purchases and progression.'}</p><button className="primary" onClick={async()=>{if(user&&supabase)await supabase.auth.signOut();else setAuth(true)}}>{user?'LOG OUT':'LOGIN / SIGN UP'}</button></div>{auth&&<Auth onDone={()=>setAuth(false)}/>}</main>}
   {screen==='game'&&<main className="game-page"><div className="game-header"><button onClick={()=>setScreen('library')}>← BACK</button><div><span>{game.genre.toUpperCase()}</span><h1>{game.title}</h1></div><div className="difficulty">{game.difficulty}</div></div><div className="game-meta"><span>{game.mode}</span><span>{game.rounds} ROUNDS</span><span>HARDCORE RULESET</span></div><GameCanvas gameId={game.id} onFinish={setScore}/>{score!==null&&<div className="result-overlay"><div className="result-card"><span>RUN COMPLETE</span><h2>{score===0?'ELIMINATED':score.toLocaleString()}</h2><p>{score===0?'Nightmare got you. Try again.':'Excellent run. The leaderboard is waiting.'}</p><button className="primary" onClick={()=>{setScore(null);launch(game)}}>RUN AGAIN →</button><button className="ghost" onClick={()=>setScreen('library')}>BACK TO GAMES</button></div></div>}</main>}
   <footer><Logo compact/><div><b>A Brand of VB Mannschaft</b><small>© 2026 GameToli. Built for players, friends and future champions.</small></div></footer>
 </div>
}
function GameCard({g,onPlay}:{g:GameDef;onPlay:(g:GameDef)=>void}){return <article className="game-card" style={{'--accent':g.accent} as React.CSSProperties} onClick={()=>onPlay(g)}><div className="art"><div className={`art-icon ${g.id}`}>{g.id==='ball'?'●':g.id==='drift'?'↯':g.id==='arena'?'✦':g.id==='sky'?'◆':'▦'}</div><span>{g.difficulty}</span><i/></div><div className="card-body"><div><span>{g.genre}</span><h3>{g.title}</h3><p>{g.description}</p></div><div className="card-bottom"><small>{g.rounds} ROUNDS • {g.mode}</small><strong>{g.price}</strong></div></div></article>}
function Auth({onDone}:{onDone:()=>void}){const [email,setEmail]=useState('');const [pass,setPass]=useState('');const [error,setError]=useState('');const submit=async()=>{setError('');if(!supabase){setError('Authentication is not configured yet. Add Supabase environment variables.');return;} const {error}=await supabase.auth.signInWithPassword({email,password:pass});if(error)setError(error.message);else onDone()};return <div className="auth-modal"><div className="auth-box"><Logo/><h2>Enter GameToli</h2><input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/><input placeholder="Password" type="password" value={pass} onChange={e=>setPass(e.target.value)}/>{error&&<p className="error">{error}</p>}<button className="primary" onClick={submit}>LOGIN</button><button className="ghost" onClick={onDone}>CLOSE</button></div></div>}

createRoot(document.getElementById('root')!).render(<App/>);
