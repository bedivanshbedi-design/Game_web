import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Phaser from 'phaser';
import './styles.css';

type Screen='home'|'character'|'mode'|'lobby'|'game'|'results';
type Mode='practice'|'cpu'|'multi';
const chars=[['⚡','Volt','Fast starter'],['🔥','Blaze','Balanced'],['🌊','Wave','Smooth rider'],['🌿','Nova','Heavy bounce']];

class BallScene extends Phaser.Scene{
  ball!:Phaser.Physics.Arcade.Image; cursors!:Phaser.Types.Input.Keyboard.CursorKeys; keys:any; start=0; finished=false; onFinish:(t:number)=>void=()=>{};
  constructor(){super('BallScene')}
  create(){
    this.cameras.main.setBackgroundColor('#08111f');
    this.physics.world.setBounds(0,0,3000,620);
    for(let i=0;i<40;i++){const x=i*75; this.add.rectangle(x,585,74,70,0x101e31).setOrigin(0);}
    const g=this.add.graphics(); g.fillStyle(0x172b43); g.fillRect(0,0,3000,580); g.lineStyle(3,0x25d0a6,0.35); for(let x=0;x<3000;x+=80) g.lineBetween(x,0,x,580); g.lineStyle(2,0x1c3857,1); for(let y=80;y<580;y+=80) g.lineBetween(0,y,3000,y);
    for(const o of [{x:420,y:500,w:80,h:30},{x:760,y:430,w:30,h:150},{x:1120,y:510,w:110,h:30},{x:1480,y:390,w:35,h:190},{x:1850,y:480,w:120,h:30},{x:2200,y:420,w:35,h:160},{x:2540,y:500,w:120,h:30}]){
      const r=this.add.rectangle(o.x,o.y,o.w,o.h,0xff5577).setOrigin(.5); this.physics.add.existing(r,true);
    }
    this.add.text(2920,300,'FINISH',{fontFamily:'Arial',fontSize:'30px',color:'#25d0a6',fontStyle:'bold'}).setOrigin(.5).setAngle(-90);
    const ballG=this.add.graphics(); ballG.fillStyle(0xffffff,1); ballG.fillCircle(28,28,26); ballG.generateTexture('ball',56,56); ballG.destroy();
    this.ball=this.physics.add.image(100,500,'ball'); this.ball.setCircle(24); this.ball.setBounce(.55); this.ball.setCollideWorldBounds(true); this.ball.setDrag(35,0); this.ball.setMaxVelocity(480,800);
    this.ball.setTint(0x25d0a6);
    this.cursors=this.input.keyboard!.createCursorKeys(); this.keys=this.input.keyboard!.addKeys('W,A,S,D');
    this.cameras.main.startFollow(this.ball,true,.12,.12); this.cameras.main.setDeadzone(420,220); this.start=performance.now();
  }
  update(){
    const left=this.cursors.left.isDown||this.keys.A.isDown,right=this.cursors.right.isDown||this.keys.D.isDown,up=this.cursors.up.isDown||this.keys.W.isDown;
    if(left)this.ball.setAccelerationX(-850); else if(right)this.ball.setAccelerationX(850); else this.ball.setAccelerationX(0);
    if(up && Math.abs(this.ball.body!.velocity.y)<35)this.ball.setVelocityY(-470);
    if(this.ball.x>2870&&!this.finished){this.finished=true;this.onFinish((performance.now()-this.start)/1000)}
  }
}
function GameCanvas({onFinish}:{onFinish:(t:number)=>void}){
  const ref=React.useRef<HTMLDivElement>(null);
  React.useEffect(()=>{const game=new Phaser.Game({type:Phaser.AUTO,width:1000,height:620,parent:ref.current!,physics:{default:'arcade',arcade:{gravity:{y:900},debug:false}},scene:BallScene,render:{antialias:true}}); const scene=game.scene.getScene('BallScene') as BallScene; scene.onFinish=onFinish; const c=game.scene.getScene('BallScene'); return()=>game.destroy(true);},[]);
  return <div ref={ref} className="game-canvas"/>;
}
function App(){
 const [screen,setScreen]=useState<Screen>('home'); const [char,setChar]=useState(0); const [mode,setMode]=useState<Mode>('practice'); const [code,setCode]=useState(''); const [room,setRoom]=useState(''); const [time,setTime]=useState(0);
 const go=(s:Screen)=>setScreen(s);
 return <div className="app">
  <div className="bg-orb one"/><div className="bg-orb two"/>
  <header><div className="brand" onClick={()=>go('home')}><span className="brand-mark">◉</span> GAME<span>ARENA</span></div><div className="nav"><span>Games</span><span>Leaderboard</span><span className="coin">◈ 0</span><button className="profile">Guest</button></div></header>
  {screen==='home'&&<main className="home"><section className="hero"><div><div className="eyebrow">REAL-TIME • 2–4 PLAYERS</div><h1>Race. Bounce.<br/><em>Beat everyone.</em></h1><p>Jump into fast, physics-driven races with friends. No stages. One track. One winner.</p><button className="primary" onClick={()=>go('character')}>PLAY BALL RUSH <span>→</span></button></div><div className="hero-card"><div className="mini-label">LIVE MATCH</div><div className="track"><i>🔵</i><div/><b>🏁</b></div><div className="live-row"><span>01</span><strong>Ball Rush</strong><small>2–4 players</small></div></div></section>
  <section className="games"><div className="section-head"><div><span>GAME LIBRARY</span><h2>Choose your arena</h2></div><small>More games arriving soon</small></div><div className="game-card active" onClick={()=>go('character')}><div className="game-art"><div className="planet">◉</div><div className="ob o1"/><div className="ob o2"/><div className="finish">FINISH</div></div><div className="game-info"><div><h3>Ball Rush 2D</h3><p>Physics racing · 2–4 players</p></div><label>FREE</label></div></div><div className="locked-card"><span>COMING SOON</span><h3>???</h3><p>New multiplayer arena</p></div></section></main>}
  {screen==='character'&&<main className="flow"><div className="step">01 / 03</div><h1>Choose your racer</h1><p className="sub">Pick a ball. Your choice, your style.</p><div className="characters">{chars.map((c,i)=><button key={c[1]} className={'char '+(char===i?'selected':'')} onClick={()=>setChar(i)}><div className="char-ball">{c[0]}</div><strong>{c[1]}</strong><small>{c[2]}</small></button>)}</div><button className="primary" onClick={()=>go('mode')}>CONTINUE <span>→</span></button></main>}
  {screen==='mode'&&<main className="flow"><div className="step">02 / 03</div><h1>How do you want to play?</h1><p className="sub">Same track. Different challenge.</p><div className="modes">{[['practice','PRACTICE','Train your timing alone','◎'],['cpu','VS CPU','Race against an AI rival','◈'],['multi','MULTIPLAYER','Challenge 2–4 friends','⚡']].map(m=><button className="mode" key={m[0]} onClick={()=>{setMode(m[0] as Mode); if(m[0]==='multi')go('lobby'); else go('game')}}><span className="mode-icon">{m[3]}</span><div><strong>{m[1]}</strong><small>{m[2]}</small></div><b>→</b></button>)}</div></main>}
  {screen==='lobby'&&<main className="flow"><div className="step">03 / 03</div><h1>Build your race</h1><p className="sub">Create a room and send the code to your friends.</p><div className="room-box"><span>ROOM CODE</span><strong>{room||'— — — — —'}</strong><div className="room-actions"><button className="primary" onClick={()=>setRoom(Math.random().toString(36).slice(2,7).toUpperCase())}>CREATE ROOM</button><input placeholder="ENTER CODE" value={code} onChange={e=>setCode(e.target.value.toUpperCase())}/><button className="secondary" onClick={()=>setRoom(code)}>JOIN</button></div></div>{room&&<button className="primary wide" onClick={()=>go('game')}>START RACE · 1 PLAYER DEMO <span>→</span></button>}</main>}
  {screen==='game'&&<main className="game-screen"><div className="game-top"><div><span>BALL RUSH</span><strong>{mode==='multi'?'ROOM '+(room||'LOCAL'):'PRACTICE RUN'}</strong></div><div className="race-time">{time?time.toFixed(2):'00.00'}<small>TIME</small></div><div><span>POSITION</span><strong>01 / {mode==='multi'?4:1}</strong></div></div><GameCanvas onFinish={(t)=>{setTime(t);setTimeout(()=>go('results'),500)}}/><div className="controls"><span>WASD / ARROWS <small>MOVE</small></span><span>SPACE <small>JUMP</small></span><span>ESC <small>MENU</small></span></div></main>}
  {screen==='results'&&<main className="results"><div className="trophy">🏆</div><div className="eyebrow">RACE COMPLETE</div><h1>{time.toFixed(2)}s</h1><p>Personal race time</p><div className="result-table"><div><b>1</b><span>{chars[char][0]} You</span><strong>{time.toFixed(2)}s</strong></div><div><b>2</b><span>🔴 Rival</span><strong>—</strong></div><div><b>3</b><span>🟢 Rival</span><strong>—</strong></div></div><button className="primary" onClick={()=>go('game')}>RACE AGAIN <span>→</span></button><button className="text-btn" onClick={()=>go('home')}>Back to games</button></main>}
 </div>
}
createRoot(document.getElementById('root')!).render(<App/>);
