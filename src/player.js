import * as THREE from 'three';
import { clamp } from './utils.js';
import { strike } from './combat.js';
import { sound } from './audio.js';

const MAT = (color, metalness=0.08, roughness=0.62, emissive=0) =>
  new THREE.MeshStandardMaterial({color, metalness, roughness, emissive, emissiveIntensity:emissive?0.45:0});
function add(g,geo,mat,x,y,z,rx=0,ry=0,rz=0){
  const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;
}
function ell(g,mat,x,y,z,sx,sy,sz){const o=add(g,new THREE.SphereGeometry(1,18,14),mat,x,y,z);o.scale.set(sx,sy,sz);return o}
function limb(g,mat,x,y,z,r=.16,len=.48,rz=0){const o=add(g,new THREE.CapsuleGeometry(r,len,5,10),mat,x,y,z,0,0,rz);return o}
function box(g,mat,x,y,z,sx,sy,sz,rz=0){const o=add(g,new THREE.BoxGeometry(sx,sy,sz),mat,x,y,z,0,0,rz);return o}
function makeNightcrawler(g){
  const blue=MAT(0x176bb2),blueLight=MAT(0x3d91d1),black=MAT(0x080d1b),hair=MAT(0x080a16),red=MAT(0xc92c69),redDark=MAT(0x76204f),glove=MAT(0xe7f2f4),gold=MAT(0xfff04a,.2,.25,0xffd51a),mask=MAT(0x080914);
  ell(g,blue,0,2.02,.02,.34,.4,.31);ell(g,blueLight,-.34,2.08,0,.13,.1,.12);ell(g,blueLight,.34,2.08,0,.13,.1,.12);
  ell(g,mask,0,2.09,.285,.275,.145,.065);ell(g,gold,-.115,2.1,.34,.075,.06,.035);ell(g,gold,.115,2.1,.34,.075,.06,.035);
  add(g,new THREE.ConeGeometry(.055,.13,5),blue,0,1.79,.3,Math.PI);
  ell(g,hair,0,2.39,-.005,.39,.3,.33);
  for(const t of [[-.25,2.53,-.02,-.35],[-.12,2.67,-.02,-.12],[.02,2.7,-.015,.08],[.17,2.62,-.01,.28],[.29,2.49,0,.48],[-.32,2.43,.02,-.6]])add(g,new THREE.ConeGeometry(.13,.43,7),hair,t[0],t[1],t[2],0,0,t[3]);
  add(g,new THREE.CapsuleGeometry(.42,.78,4,9),black,0,1.25,0);
  box(g,redDark,0,1.39,.035,.62,.48,.47);box(g,red,0,1.16,.08,.42,.24,.49);
  for(const s of [-1,1]){const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(.18,.05);sh.lineTo(.53,.52);sh.lineTo(.23,.47);sh.lineTo(.04,.29);sh.closePath();const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.09,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.02}),red);m.position.set(s<0?-.08:.08,1.52,.22);m.scale.x=s;g.add(m);
    limb(g,black,s*.52,1.38,0,.145,.46,-s*.2);limb(g,blue,s*.65,1.02,.04,.13,.42,-s*.18);add(g,new THREE.TorusGeometry(.145,.045,6,12),red,s*.65,1.22,.04,Math.PI/2);ell(g,glove,s*.7,.78,.08,.19,.14,.19);limb(g,black,s*.22,.55,0,.19,.47,s*.08);limb(g,blue,s*.22,.22,.015,.17,.31);box(g,glove,s*.22,.085,.09,.32,.17,.48)}
  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.86,-.22),new THREE.Vector3(-.28,.64,-.43),new THREE.Vector3(-.72,.34,-.62),new THREE.Vector3(-1.04,.43,-.72),new THREE.Vector3(-1.22,.77,-.72)]);
  const tail=add(g,new THREE.TubeGeometry(curve,24,.065,8,false),blue,0,0,0);const tip=add(g,new THREE.ConeGeometry(.19,.4,3),blueLight,-1.22,.88,-.72,0,0,-.6);
  g.userData.tail=tail;g.userData.tip=tip;
}
function makeHero(g,d){
  const skrull=d.skin==='skrull', body=MAT(skrull?0x557c48:d.color,.16,.48), accent=MAT(skrull?0x9b4bb2:d.accent,.28,.42), dark=MAT(skrull?0x263a2c:0x151b29,.12,.72), skin=MAT(skrull?0x79a95c:(['Hulk','Coisa','Venom','Motoqueiro Fantasma'].includes(d.name)?d.color:0xd6b49a)), metal=MAT(skrull?0x6d8056:0xb9c6d1,.72,.3), glow=MAT(skrull?0x8bdf56:0x75dcff,.15,.22,skrull?0x4b9d24:0x248acb);
  const n=d.name;
  // Distinct body proportions and silhouettes.
  const broad=['Hulk','Coisa','Venom','Super-Skrull','Doutor Destino','Thor'].includes(n);
  const slim=['Viúva Negra','Tempestade','Jean Grey','Mulher Invisível'].includes(n);
  const torso=add(g,new THREE.CapsuleGeometry(broad?.55:slim?.38:.45,broad?1.02:.82,6,12),body,0,1.25,0);torso.scale.x=broad?1.12:1;
  ell(g,skin,0,2.08,.015,.34,.38,.31);
  // Facial identity, masks, helmets, eyes and hair.
  if(['Homem de Ferro','Doutor Destino','Magneto','Motoqueiro Fantasma'].includes(n)){
    ell(g,metal,0,2.08,.03,.36,.4,.33);
    if(n==='Homem de Ferro'){box(g,glow,0,2.12,.325,.36,.045,.035);box(g,metal,0,1.92,.31,.23,.06,.06);add(g,new THREE.ConeGeometry(.07,.16,4),metal,0,2.4,0)}
    if(n==='Doutor Destino'){box(g,dark,0,2.05,.34,.27,.19,.045);add(g,new THREE.ConeGeometry(.11,.22,4),metal,0,2.46,0)}
    if(n==='Magneto'){add(g,new THREE.ConeGeometry(.43,.42,5),accent,0,2.39,0);box(g,metal,0,2.1,.33,.34,.05,.05)}
    if(n==='Motoqueiro Fantasma'){ell(g,glow,0,2.1,.02,.28,.34,.28);for(let i=0;i<7;i++)add(g,new THREE.ConeGeometry(.09,.5,5),MAT(0xff5b13,0,.25,0xff3b00),Math.sin(i*.8)*.22,2.45+Math.cos(i*.8)*.09,-.03,0,0,Math.sin(i)*.3)}
  }else{
    // Masks and signature face markings.
    if(['Homem-Aranha','Wolverine','Venom','Capitão América','Hawkeye','Viúva Negra'].includes(n)){
      ell(g,accent,0,2.08,.27,.31,.29,.075);
      if(n==='Homem-Aranha'||n==='Venom'){for(let s of [-1,1]){const eye=ell(g,MAT(0xffffff),s*.14,2.14,.34,.12,.075,.035);eye.rotation.z=s*.3}}
      else if(n==='Capitão América')box(g,metal,0,2.08,.35,.05,.28,.025);
      else {ell(g,MAT(0xffffff),-.12,2.1,.34,.07,.045,.025);ell(g,MAT(0xffffff),.12,2.1,.34,.07,.045,.025)}
    }else{
      ell(g,MAT(0x211b25),0,2.38,-.02,.36,.16,.32);
      if(n==='Thor'||n==='Loki'){for(let s of [-1,1])add(g,new THREE.ConeGeometry(.09,.55,5),metal,s*.28,2.36,-.02,0,0,s*-.22)}
      if(n==='Wolverine'){for(let s of [-1,1]){add(g,new THREE.ConeGeometry(.045,.48,5),metal,s*.39,2.03,.02,0,0,s*-.25)}}
    }
  }
  // Chest insignia and armor plates.
  box(g,accent,0,1.43,.34,.58,.4,.16);
  if(n==='Homem de Ferro'){ell(g,glow,0,1.48,.435,.13,.13,.035);for(let s of [-1,1])box(g,metal,s*.34,1.55,.16,.18,.4,.18)}
  if(n==='Capitão América'){ell(g,metal,0,1.48,.44,.13,.13,.035)}
  if(n==='Homem-Aranha'||n==='Venom'){ell(g,dark,0,1.43,.44,.15,.2,.035)}
  if(n==='Hulk'||n==='Coisa'){box(g,dark,0,.78,.02,.76,.28,.5)}
  if(n==='Thor'||n==='Doutor Estranho'||n==='Tempestade'||n==='Magneto'||n==='Doutor Destino'||n==='Loki'){
    const cape=add(g,new THREE.ConeGeometry(.67,1.35,4,1,true),n==='Tempestade'?MAT(0xeeeeff):accent,0,1.18,-.34,Math.PI,0,0);cape.scale.set(1,.9,.18);
  }
  // Arms, gloves, legs and boots; oversized gauntlets for heavy bruisers.
  for(const s of [-1,1]){
    limb(g,body,s*.55,1.39,0,broad?.2:.145,.52,-s*.2);
    limb(g,n==='Wolverine'?metal:accent,s*.63,1.02,.02,broad?.19:.13,.36,-s*.16);
    ell(g,n==='Hulk'||n==='Coisa'?skin:metal,s*.66,.78,.08,broad?.22:.16,.17,.18);
    limb(g,dark,s*.23,.52,0,broad?.22:.17,.43,s*.04);
    limb(g,n==='Thor'||n==='Homem de Ferro'?metal:body,s*.23,.2,.015,.16,.27);
    box(g,dark,s*.23,.075,.1,.34,.15,.48);
  }
  // Signature equipment and silhouettes.
  if(n==='Homem de Ferro'){for(let s of [-1,1]){ell(g,glow,s*.62,1.02,.2,.1,.09,.04);ell(g,glow,s*.23,.16,.18,.08,.06,.04)}}
  if(n==='Thor'){add(g,new THREE.BoxGeometry(.18,.65,.16),metal,.82,1.05,.12,0,0,-.3);box(g,metal,.82,1.42,.12,.4,.24,.27)}
  if(n==='Capitão América'){const shield=add(g,new THREE.CylinderGeometry(.48,.48,.09,32),metal,-.82,1.24,.04,Math.PI/2,0,0);ell(g,accent,-.82,1.24,.105,.28,.28,.045);ell(g,metal,-.82,1.24,.15,.13,.13,.03)}
  if(n==='Wolverine'){for(let s of [-1,1])for(let j=0;j<3;j++)add(g,new THREE.ConeGeometry(.035,.58,5),metal,s*.78,1.04,.25+j*.09,0,0,-s*.12)}
  if(n==='Hulk'||n==='Coisa'||n==='Venom'){for(let s of [-1,1])ell(g,body,s*.58,1.58,0,.25,.25,.22)}
  if(n==='Tempestade'){ell(g,MAT(0xeceff5),0,2.4,-.08,.39,.22,.34)}
  if(n==='Homem-Aranha'){for(let y=1.1;y<1.85;y+=.17)box(g,dark,0,y,.44,.48,.018,.018)}
  if(n==='Tocha Humana'){for(let s of [-1,1]){add(g,new THREE.ConeGeometry(.2,.75,7),glow,s*.58,1.5,-.12,0,0,s*.25);}}
  if(n==='Mulher Invisível'){for(let s of [-1,1])ell(g,glow,s*.72,1.35,.05,.2,.3,.16)}
  if(n==='Super-Skrull'){for(let s of [-1,1])add(g,new THREE.ConeGeometry(.15,.5,5),accent,s*.72,1.38,0,0,0,-s*.6)}
  if(n==='Rainha Veranke'){add(g,new THREE.ConeGeometry(.35,.45,6),metal,0,2.47,0);ell(g,accent,0,1.85,-.34,.44,.16,.16)}
  if(n==='Motoqueiro Fantasma'){for(let s of [-1,1])add(g,new THREE.ConeGeometry(.08,.5,6),glow,s*.22,1.8,-.1,0,0,s*.4)}
  if(n==='Doutor Estranho'){for(let s of [-1,1])add(g,new THREE.TorusGeometry(.17,.045,8,18),metal,s*.72,1.4,.03,Math.PI/2)}
  if(n==='Loki'){add(g,new THREE.ConeGeometry(.1,.6,5),metal,-.38,2.38,0,0,0,-.5);add(g,new THREE.ConeGeometry(.1,.6,5),metal,.38,2.38,0,0,0,.5)}
  if(n==='Hawkeye'){add(g,new THREE.CylinderGeometry(.025,.025,1.5,8),metal,.82,1.4,0,0,0,-.3);add(g,new THREE.TorusGeometry(.22,.025,6,16),accent,.82,1.4,0,0,0,-.3)}
  if(n==='Jean Grey'){ell(g,accent,0,2.43,-.05,.38,.16,.32)}
  if(n==='Iceman'){for(let s of [-1,1])add(g,new THREE.ConeGeometry(.1,.4,5),glow,s*.5,1.6,.1)}
  if(n==='Viúva Negra'){for(let s of [-1,1])ell(g,glow,s*.66,1.02,.13,.12,.07,.08)}
  if(n==='Venom'){for(let s of [-1,1])ell(g,MAT(0xffffff),s*.14,2.16,.34,.14,.065,.035);add(g,new THREE.ConeGeometry(.055,.35,5),MAT(0xd8e4e8),0,1.08,.45,Math.PI)}
  if(n==='Coisa'){for(let x=-.35;x<=.35;x+=.23)for(let y=.95;y<1.8;y+=.22)ell(g,accent,x,y,.37,.12,.12,.07)}
  if(n==='Hulk'){ell(g,MAT(0x2d231e),0,2.42,-.04,.39,.12,.3)}
  if(n==='Noturno')return;
  // Glowing eyes on cosmic / alien fighters.
  if(skrull){for(let s of [-1,1])ell(g,glow,s*.12,2.13,.32,.07,.035,.025)}
}
export function fighter(scene,d,x,player=true){
  const g=new THREE.Group();if(d.name==='Noturno'&&!d.skin)makeNightcrawler(g);else makeHero(g,d);
  g.position.x=x;scene.add(g);
  return{group:g,def:d,x,z:0,y:0,hp:d.hp,maxHp:d.hp,energy:0,dead:false,stun:0,cool:0,invuln:0,blocking:false,knock:0,combo:0,player,abilityCooldown:0};
}
function special(p,t,enemies,shots,fx){
  const n=p.def.name, pow=p.def.power;
  const hit=(target,damage,stun=.45)=>{target.hp=Math.max(0,target.hp-damage*pow);target.stun=stun;if(!target.hp)target.dead=true};
  const close=enemies.filter(e=>!e.dead&&Math.abs(e.x-p.x)<(n==='Hulk'||n==='Coisa'?5:3.5));
  if(n==='Homem de Ferro'||n==='Thor'||n==='Hawkeye'||n==='Doutor Estranho'||n==='Magneto'||n==='Loki'){
    const damage=n==='Thor'?48:38;shots.push({x:p.x,z:p.z,vx:Math.sign(t.x-p.x)*17,damage:damage*pow,life:1.5,color:p.def.accent});sound('special');fx(p.x,p.z,'special');
  }else if(n==='Capitão América'||n==='Homem-Aranha'||n==='Wolverine'||n==='Viúva Negra'){
    hit(t,n==='Wolverine'?52:36,.8);p.invuln=.3;fx(t.x,t.z,'special');sound('special');
  }else if(n==='Hulk'||n==='Coisa'||n==='Venom'||n==='Super-Skrull'){
    close.forEach(e=>hit(e,n==='Hulk'?65:48,1));fx(p.x,p.z,'special');sound('special');
  }else if(n==='Tempestade'||n==='Jean Grey'||n==='Iceman'||n==='Mulher Invisível'||n==='Rainha Veranke'){
    enemies.filter(e=>!e.dead&&Math.abs(e.x-p.x)<7).forEach(e=>hit(e,42,.9));fx(p.x,p.z,'ultimate');sound('special');
  }else if(n==='Tocha Humana'||n==='Motoqueiro Fantasma'){
    enemies.filter(e=>!e.dead&&Math.abs(e.x-p.x)<5).forEach(e=>hit(e,55,.7));fx(p.x,p.z,'ultimate');sound('special');
  }else if(n==='Doutor Destino'){
    enemies.filter(e=>!e.dead&&Math.abs(e.x-p.x)<6).forEach(e=>hit(e,50,1));fx(p.x,p.z,'ultimate');
  }else hit(t,40,.6);
}
export function updatePlayer(p,dt,i,enemies,shots,fx){
  if(p.dead)return;
  p.stun=Math.max(0,p.stun-dt);p.cool=Math.max(0,p.cool-dt);p.invuln=Math.max(0,p.invuln-dt);p.blocking=i.block;p.y=Math.sin(performance.now()*.004+(p.player?0:1.7))*.025;
  if(p.stun>0){p.x+=p.knock*dt*2;return}
  const speed=i.dodge?9:5;p.x=clamp(p.x+i.moveX*speed*dt,-11,11);p.z=clamp(p.z+i.moveY*speed*dt,-3,3);p.group.position.set(p.x,p.y,p.z);
  if(Math.abs(i.moveX)+Math.abs(i.moveY)>.1)p.group.rotation.y=Math.atan2(i.moveX,i.moveY);
  if(i.dodge)p.invuln=.3;
  const t=enemies.find(e=>!e.dead);if(!t)return;
  if(i.light&&p.cool<=0){p.cool=.28;p.combo=p.combo%3+1;strike(p,t,10*p.def.power);fx(t.x,t.z,'hit')}
  if(i.heavy&&p.cool<=0){p.cool=.55;strike(p,t,25*p.def.power,'heavy');fx(t.x,t.z,'heavy')}
  if(i.ranged&&p.cool<=0){p.cool=.45;shots.push({x:p.x,z:p.z,vx:Math.sign(t.x-p.x)*14,damage:15*p.def.power,life:1.5,color:p.def.accent});sound('special')}
  if(i.special1&&p.energy>=25&&p.cool<=0){p.energy-=25;p.cool=.7;
    if(p.def.name==='Noturno'){const oldX=p.x,oldZ=p.z,side=t.x>=p.x?-1:1;p.x=clamp(t.x+side*1.15,-11,11);p.z=clamp(t.z+.35,-3,3);p.group.position.set(p.x,p.y,p.z);p.invuln=.38;fx(oldX,oldZ,'special');fx(p.x,p.z,'special');strike(p,t,42*p.def.power,'special');sound('special')}
    else special(p,t,enemies,shots,fx);
  }
  if(i.special2&&p.energy>=50&&p.cool<=0){p.energy-=50;p.cool=1;special(p,t,enemies,shots,fx)}
  if(i.ultimate&&p.energy>=100&&p.cool<=0){p.energy=0;p.cool=2;enemies.forEach(e=>{if(!e.dead){e.hp=Math.max(0,e.hp-150*p.def.power);e.stun=1.5;if(!e.hp)e.dead=true}});fx(p.x,p.z,'ultimate');sound('ultimate')}
  if(p.def.name==='Noturno'&&p.group.userData.tail){const time=performance.now()*.003;p.group.userData.tail.rotation.y=Math.sin(time)*.18;p.group.userData.tip.rotation.y=Math.sin(time)*.18}
}

export function toggleSkin(f){
  if(!f||!f.group.parent)return;
  const parent=f.group.parent,position=f.group.position.clone(),rotation=f.group.rotation.clone();
  parent.remove(f.group);f.def.skin=f.def.skin==='skrull'?'classic':'skrull';
  const next=new THREE.Group();
  if(f.def.name==='Noturno'&&f.def.skin==='classic')makeNightcrawler(next);else makeHero(next,f.def);
  next.position.copy(position);next.rotation.copy(rotation);parent.add(next);f.group=next;
}
