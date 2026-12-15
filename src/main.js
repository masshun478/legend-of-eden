import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#world');
const content = document.querySelector('#content');
let scene, camera, renderer, clock, stars = [], motes = [], crystal;
let heroActor, enemyActor, actorTime = 0, heroActionEnd = 0, enemyActionEnd = 0, combatLight;
const activeEffects=[];
let state = { page:'title', level:1, exp:0, nextExp:100, gold:0, lastExp:0, lastGold:0, hp:120, maxHp:120, mp:48, maxMp:48, potions:3, turn:0, enemyHp:95, enemyMaxHp:95, summonReady:true };
let audioContext;

function initWorld(){
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x071322);
  scene.fog = new THREE.FogExp2(0x071322,0.027);
  camera = new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.1,180);
  camera.position.set(0,4.5,12);
  renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  renderer.setSize(innerWidth,innerHeight,false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  scene.add(new THREE.HemisphereLight(0x9bc9e8,0x182335,1.7));
  const key = new THREE.DirectionalLight(0xffdfaa,2.5); key.position.set(-5,9,5); scene.add(key);
  const glow = new THREE.PointLight(0x4eb9e5,18,32); glow.position.set(0,3,-4); scene.add(glow);
  combatLight = new THREE.PointLight(0x8edfff,0,8); combatLight.position.set(0,1,1); scene.add(combatLight);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(28,64),new THREE.MeshStandardMaterial({color:0x102b35,roughness:.94,metalness:.05}));
  floor.rotation.x=-Math.PI/2; floor.position.y=-1.7; scene.add(floor);
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(4.2,5.1,.55,8),new THREE.MeshStandardMaterial({color:0x263c4a,metalness:.65,roughness:.4}));
  platform.position.set(0,-1.35,-3); scene.add(platform);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4,.045,8,90),new THREE.MeshBasicMaterial({color:0xd9bb79}));
  ring.rotation.x=Math.PI/2; ring.position.set(0,-1.05,-3); scene.add(ring);
  crystal = new THREE.Group(); crystal.position.set(0,1.1,-3);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.05,0),new THREE.MeshPhysicalMaterial({color:0x83d8ed,metalness:.35,roughness:.12,transmission:.25,transparent:true,opacity:.9,emissive:0x155a78,emissiveIntensity:.8}));
  gem.scale.set(.72,1.5,.72); crystal.add(gem);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.65,.025,8,90),new THREE.MeshBasicMaterial({color:0xe5d29a})); halo.rotation.x=1.15; crystal.add(halo);
  scene.add(crystal);
  heroActor=makeActor({bodyColor:0x35556d,accentColor:0xe5c27d});
  heroActor.position.set(-2.15,-1.05,1.3);heroActor.scale.setScalar(1.05);scene.add(heroActor);
  enemyActor=makeActor({bodyColor:0x253f4a,accentColor:0x69d9ec,beast:true});
  enemyActor.position.set(2.15,-1.05,-.55);enemyActor.scale.setScalar(1.12);scene.add(enemyActor);
  for(let i=0;i<150;i++){
    const geo=new THREE.SphereGeometry(.018+Math.random()*.025,6,6);
    const mat=new THREE.MeshBasicMaterial({color:i%4===0?0xffd98e:0x8edcf0,transparent:true,opacity:.35+Math.random()*.55});
    const p=new THREE.Mesh(geo,mat); p.position.set((Math.random()-.5)*32,Math.random()*13-2,(Math.random()-.5)*32-4);
    p.userData={speed:.15+Math.random()*.45,phase:Math.random()*6.28}; scene.add(p); motes.push(p);
  }
  for(let i=0;i<70;i++){
    const a=new THREE.Mesh(new THREE.ConeGeometry(.5+Math.random()*.8,3+Math.random()*4,5),new THREE.MeshStandardMaterial({color:0x102c32,roughness:1}));
    a.position.set((Math.random()-.5)*34,-.1,-8-Math.random()*23); a.rotation.z=(Math.random()-.5)*.18; scene.add(a);
  }
  clock=new THREE.Clock();
  animate();
}
function makeActor({bodyColor,accentColor,beast=false}){
  const root=new THREE.Group();
  const armor=new THREE.MeshStandardMaterial({color:bodyColor,metalness:.62,roughness:.34});
  const accent=new THREE.MeshStandardMaterial({color:accentColor,metalness:.48,roughness:.3,emissive:accentColor,emissiveIntensity:.12});
  const dark=new THREE.MeshStandardMaterial({color:0x18212c,metalness:.25,roughness:.72});
  const skin=new THREE.MeshStandardMaterial({color:0xc99e7e,roughness:.8});
  const part=(geo,mat,pos,scale)=>{const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(scale)m.scale.set(...scale);root.add(m);return m;};
  if(!beast){
    part(new THREE.CylinderGeometry(.27,.38,.78,8),armor,[0,.12,0]);
    part(new THREE.SphereGeometry(.25,12,10),skin,[0,.68,0]);
    part(new THREE.ConeGeometry(.29,.48,6),accent,[0,1.02,0]);
    part(new THREE.BoxGeometry(.16,.5,.18),armor,[-.42,.13,0]);
    part(new THREE.BoxGeometry(.16,.5,.18),armor,[.42,.13,0]);
    part(new THREE.CylinderGeometry(.11,.13,.52,7),dark,[-.16,-.52,0]);
    part(new THREE.CylinderGeometry(.11,.13,.52,7),dark,[.16,-.52,0]);
    part(new THREE.BoxGeometry(.12,.48,.13),accent,[.48,-.03,.02]);
    const blade=part(new THREE.ConeGeometry(.075,.95,5),new THREE.MeshStandardMaterial({color:0xbcecff,metalness:.8,roughness:.18,emissive:0x3d9ac8,emissiveIntensity:.55}),[.48,.62,.02]);
    blade.rotation.z=-.12;
  }else{
    part(new THREE.SphereGeometry(.58,14,12),armor,[0,-.03,0],[1.2,.78,1.45]);
    part(new THREE.SphereGeometry(.38,12,10),armor,[0,.48,-.58],[.9,.85,.85]);
    part(new THREE.ConeGeometry(.2,.72,5),accent,[-.28,.92,-.76]);
    part(new THREE.ConeGeometry(.2,.72,5),accent,[.28,.92,-.76]);
    part(new THREE.SphereGeometry(.09,8,8),new THREE.MeshBasicMaterial({color:0x79eaff}),[-.18,.55,-.98]);
    part(new THREE.SphereGeometry(.09,8,8),new THREE.MeshBasicMaterial({color:0x79eaff}),[.18,.55,-.98]);
    for(const x of [-.38,.38])for(const z of [-.42,.48])part(new THREE.CylinderGeometry(.12,.16,.62,7),dark,[x,-.55,z]);
    const aura=new THREE.Mesh(new THREE.SphereGeometry(1.02,16,12),new THREE.MeshBasicMaterial({color:0x42b9d8,transparent:true,opacity:.1,wireframe:true}));
    aura.scale.set(1.35,1.05,1.5);aura.position.y=.1;root.add(aura);
  }
  return root;
}
function syncActors(){
  const visible=state.page==='battle';
  if(heroActor)heroActor.visible=visible;
  if(enemyActor)enemyActor.visible=visible;
}
function spawnCombatEffect(kind){
  const atHero=kind==='heal';
  const color=kind==='summon'?0xffdf91:kind==='magic'?0x75dcff:0x8ce9c4;
  const group=new THREE.Group();
  const material=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,side:THREE.DoubleSide});
  const ring=new THREE.Mesh(new THREE.TorusGeometry(kind==='summon'?1.35:.72,.045,8,48),material);
  ring.rotation.x=Math.PI/2;group.add(ring);
  const core=new THREE.Mesh(new THREE.SphereGeometry(kind==='summon'?.48:.25,12,10),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8}));
  group.add(core);
  group.position.set(atHero?-2.15:2.15,kind==='summon'?-.1:.05,atHero?1.3:-.55);
  scene.add(group);activeEffects.push({group,material,core,life:0,duration:kind==='summon'?1.05:.62,kind});
}
function updateCombatEffects(delta){
  for(let i=activeEffects.length-1;i>=0;i--){
    const fx=activeEffects[i];fx.life+=delta;
    const p=Math.min(1,fx.life/fx.duration);
    const scale=fx.kind==='summon'?.7+p*2.2:.65+p*1.45;
    fx.group.scale.setScalar(scale);
    fx.group.position.y+=(fx.kind==='heal'?.012:.006);
    fx.material.opacity=Math.max(0,1-p);
    fx.core.material.opacity=Math.max(0,.8-p);
    if(p>=1){scene.remove(fx.group);fx.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});activeEffects.splice(i,1);}
  }
}
function animate(){
  requestAnimationFrame(animate);
  const delta=Math.min(clock.getDelta(),.05);\n  const t=clock.elapsedTime;\n  updateCombatEffects(delta);
  if(crystal){crystal.rotation.y=t*.18;crystal.position.y=1.1+Math.sin(t*.7)*.16;}
  if(heroActor){const lunge=Math.max(0,1-Math.abs(t-(heroActionEnd-.22))/.22);heroActor.position.set(-2.15+lunge*.62,-1.05+Math.sin(t*1.7)*.035+lunge*.12,1.3);heroActor.rotation.set(0,Math.sin(t*.7)*.035,-lunge*.28);}
  if(enemyActor){const strike=Math.max(0,1-Math.abs(t-(enemyActionEnd-.2))/.2);enemyActor.position.set(2.15-strike*.42,-1.05+Math.sin(t*1.25+1)*.055+strike*.08,-.55);enemyActor.rotation.set(0,Math.sin(t*.55)*.08,strike*.2);}
  if(combatLight){const pulse=Math.max(0,1-(t-Math.max(heroActionEnd,enemyActionEnd))/.42);combatLight.intensity=Math.max(0,pulse)*9;}
  motes.forEach(p=>{p.position.y+=Math.sin(t*p.userData.speed+p.userData.phase)*.0018;p.position.x+=Math.sin(t*.18+p.userData.phase)*.001;});
  camera.position.x=Math.sin(t*.12)*.22;
  camera.lookAt(0,.4,-2.2);
  renderer.render(scene,camera);
}
addEventListener('resize',()=>{if(!camera||!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight,false);});

function playTone(freq=440,duration=.12,type='sine'){
  try{audioContext??=new (window.AudioContext||window.webkitAudioContext)();const o=audioContext.createOscillator(),g=audioContext.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.045,audioContext.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);o.connect(g);g.connect(audioContext.destination);o.start();o.stop(audioContext.currentTime+duration);}catch{}
}
function button(label,action,primary=false){return `<button class="btn ${primary?'primary':''}" data-action="${action}">${label}</button>`;}
function render(){
  if(state.page==='title') content.innerHTML=`
    <div class="eyebrow">THE WORLD BEYOND THE STARS</div>
    <h1 class="logo">LEGEND<br>OF EDEN</h1>
    <div class="subtitle">レジェンド オブ エデン</div><div class="ornament">✧ ── ✦ ── ✧</div>
    <p class="lead">空に浮かぶ聖域エデン。<br>失われた光を求め、運命を越える旅が始まる。</p>
    <div class="actions">${button('冒険を始める','start',true)}${button('世界観・操作について','about')}</div>`;
  if(state.page==='about') content.innerHTML=`<section class="panel"><h2>THE FIRST LIGHT</h2><p>これは、まだ名もない旅人が星々の記憶をたどる物語。世界樹の光が弱まり、空に浮かぶ島々は静かに闇へ沈み始めている。</p><p>画面のボタンをタップして探索と戦闘を進めます。戦闘はターン制。魔法や召喚はMPを消費します。</p>${button('タイトルへ戻る','title')}</section>`;
  if(state.page==='field') content.innerHTML=`
    <div class="eyebrow">CHAPTER 01 · THE CRYSTAL SANCTUARY</div><h1 class="logo" style="font-size:34px">星降る聖域</h1>
    <p class="lead">世界樹の根元に、かすかな魔力の揺らぎを感じる。</p>
    <section class="panel"><span class="tag">旅人 · LV. ${state.level}</span><div class="stats"><div class="stat">HP<b>${state.hp}/${state.maxHp}</b></div><div class="stat">MP<b>${state.mp}/${state.maxMp}</b></div><div class="stat">所持品<b>薬草 ${state.potions}</b></div><div class="stat">経験値<b>${state.exp}/${state.nextExp}</b></div><div class="stat">所持金<b>${state.gold} G</b></div></div><p>青白い結晶の向こうから、魔物の気配が近づいてくる。</p><div class="actions">${button('周囲を探索する','battle',true)}${button('休息する','rest')}${button('タイトル画面へ','title')}</div></section>`;
  if(state.page==='battle') content.innerHTML=`
    <div class="eyebrow">ENCOUNTER · TURN ${state.turn+1}</div><h1 class="logo" style="font-size:32px">蒼影の守護獣</h1><p class="lead">結晶を守る魔獣が立ちはだかった！</p>
    <section class="panel"><span class="tag">ENEMY · CRYSTAL WARDEN</span><p>敵 HP　${Math.max(0,state.enemyHp)} / ${state.enemyMaxHp}</p><div class="bar"><i style="width:${Math.max(0,state.enemyHp)/state.enemyMaxHp*100}%"></i></div><p>旅人 HP　${state.hp} / ${state.maxHp}</p><div class="bar"><i style="width:${state.hp/state.maxHp*100}%"></i></div><div id="battle-message" class="message">行動を選択してください。</div><div class="battle-actions">${button('攻撃','attack',true)}${button('星光魔法 · MP 8','magic')}${button('召喚 · MP 20','summon')}${button('薬草を使う','potion')}</div></section>`;
  if(state.page==='victory') content.innerHTML=`<section class="panel"><div class="eyebrow">VICTORY</div><h1 class="logo" style="font-size:38px">勝利</h1><p>守護獣は光の粒となって消えた。結晶に新たな輝きが戻る。</p><div class="stats"><div class="stat">獲得経験値<b>${state.lastExp} EXP</b></div><div class="stat">獲得ゴールド<b>${state.lastGold} G</b></div><div class="stat">回復<b>全快</b></div></div>${button('探索を続ける','continue',true)}</section>`;
  syncActors();
}
function setMessage(msg){const el=document.querySelector('#battle-message');if(el)el.textContent=msg;}
function enemyTurn(){
  if(state.enemyHp<=0)return;
  enemyActionEnd=clock.getElapsedTime()+.42;
  const damage=8+Math.floor(Math.random()*8);state.hp=Math.max(0,state.hp-damage);
  setMessage(`蒼影の守護獣の反撃！ ${damage} ダメージ。`);
  if(state.hp===0){setTimeout(()=>{state.hp=state.maxHp;state.mp=state.maxMp;state.page='field';render();},900);return;}
  renderBars();
}
function renderBars(){const p=document.querySelectorAll('.panel p');if(p.length>1){p[0].textContent=`敵 HP　${Math.max(0,state.enemyHp)} / ${state.enemyMaxHp}`;p[1].textContent=`旅人 HP　${state.hp} / ${state.maxHp}`;}const bars=document.querySelectorAll('.bar i');if(bars[0])bars[0].style.width=Math.max(0,state.enemyHp)/state.enemyMaxHp*100+'%';if(bars[1])bars[1].style.width=state.hp/state.maxHp*100+'%';}
function finishTurn(damage,message){heroActionEnd=clock.getElapsedTime()+.46;state.enemyHp=Math.max(0,state.enemyHp-damage);state.turn++;playTone(260+damage*3,.16,'triangle');if(state.enemyHp===0){state.lastExp=120+state.level*8;state.lastGold=35+state.level*5;state.exp+=state.lastExp;state.gold+=state.lastGold;while(state.exp>=state.nextExp){state.exp-=state.nextExp;state.level++;state.nextExp=Math.floor(state.nextExp*1.35);state.maxHp+=18;state.maxMp+=6;}state.page='victory';state.hp=state.maxHp;state.mp=state.maxMp;render();return;}setMessage(message);renderBars();setTimeout(enemyTurn,650);}
content.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;playTone(520,.07);
  if(a==='title'){state.page='title';render();}
  if(a==='about'){state.page='about';render();}
  if(a==='start'){state.page='field';render();}
  if(a==='battle'){state.enemyHp=state.enemyMaxHp;state.turn=0;state.page='battle';render();}
  if(a==='rest'){state.hp=state.maxHp;state.mp=state.maxMp;render();}
  if(a==='attack'&&state.page==='battle')finishTurn(18+Math.floor(Math.random()*9),'旅人の剣撃！ 敵にダメージを与えた。');
  if(a==='magic'&&state.page==='battle'){if(state.mp<8){setMessage('MPが足りない！');return;}state.mp-=8;spawnCombatEffect('magic');finishTurn(31+Math.floor(Math.random()*12),'星光魔法が敵を貫いた！');}
  if(a==='summon'&&state.page==='battle'){if(state.mp<20||!state.summonReady){setMessage('召喚できない。MPを確認してください。');return;}state.mp-=20;state.summonReady=false;spawnCombatEffect('summon');finishTurn(58,'召喚獣《天晶のルミナ》が降臨！ 光の奔流が敵を包む！');}
  if(a==='potion'&&state.page==='battle'){if(!state.potions){setMessage('薬草を持っていない！');return;}state.potions--;state.hp=Math.min(state.maxHp,state.hp+45);spawnCombatEffect('heal');setMessage('薬草を使った。HPが回復した。');renderBars();setTimeout(enemyTurn,650);}
  if(a==='continue'){state.summonReady=true;state.potions=Math.min(5,state.potions+1);state.page='field';render();}
});
initWorld();
render();