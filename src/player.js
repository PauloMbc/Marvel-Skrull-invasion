import*as THREE from'three';
import{clamp}from'./utils.js';
import{strike}from'./combat.js';
import{sound}from'./audio.js';

function makeNightcrawler(g){
  const blue=new THREE.MeshStandardMaterial({color:0x176bb2,roughness:.72});
  const blueLight=new THREE.MeshStandardMaterial({color:0x3d91d1,roughness:.58});
  const black=new THREE.MeshStandardMaterial({color:0x080d1b,roughness:.48});
  const hair=new THREE.MeshStandardMaterial({color:0x080a16,roughness:.9});
  const red=new THREE.MeshStandardMaterial({color:0xc92c69,roughness:.55});
  const redDark=new THREE.MeshStandardMaterial({color:0x76204f,roughness:.6});
  const glove=new THREE.MeshStandardMaterial({color:0xe7f2f4,roughness:.38});
  const gold=new THREE.MeshStandardMaterial({color:0xfff04a,emissive:0xffd51a,emissiveIntensity:2.2,roughness:.25});
  const mask=new THREE.MeshStandardMaterial({color:0x080914,roughness:.8});
  const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0,parent=g)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);parent.add(o);return o};
  const ell=(mat,x,y,z,sx,sy,sz)=>{const o=add(new THREE.SphereGeometry(1,14,12),mat,x,y,z);o.scale.set(sx,sy,sz);return o};
  // Blue face, pointed ears and bright yellow eyes.
  const face=ell(blue,0,2.02,.02,.34,.4,.31);
  ell(blueLight,-.34,2.08,0,.13,.1,.12);ell(blueLight,.34,2.08,0,.13,.1,.12);
  const eyePatch=ell(mask,0,2.09,.285,.275,.145,.065);
  ell(gold,-.115,2.1,.34,.075,.06,.035);ell(gold,.115,2.1,.34,.075,.06,.035);
  add(new THREE.ConeGeometry(.055,.13,5),blue,0,1.79,.3,Math.PI,0,0);
  // Voluminous black swept hair with separated curved-looking tufts.
  ell(hair,0,2.39,-.005,.39,.3,.33);
  const tufts=[[-.25,2.53,-.02,-.35],[-.12,2.67,-.02,-.12],[.02,2.7,-.015,.08],[.17,2.62,-.01,.28],[.29,2.49,0,.48],[-.32,2.43,.02,-.6]];
  for(const t of tufts){const o=add(new THREE.ConeGeometry(.13,.43,7),hair,t[0],t[1],t[2],0,0,t[3]);o.scale.set(1.15,1.1,.9)}
  // Black fitted suit, magenta chest panels and the raised split collar.
  add(new THREE.CapsuleGeometry(.42,.78,4,9),black,0,1.25,0);
  add(new THREE.BoxGeometry(.62,.48,.47),redDark,0,1.39,.035);
  add(new THREE.BoxGeometry(.42,.24,.49),red,0,1.16,.08);
  const collarShape=new THREE.Shape();collarShape.moveTo(0,0);collarShape.lineTo(.18,.05);collarShape.lineTo(.53,.52);collarShape.lineTo(.23,.47);collarShape.lineTo(.04,.29);collarShape.closePath();
  const collarGeo=new THREE.ExtrudeGeometry(collarShape,{depth:.09,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.02});
  const c1=new THREE.Mesh(collarGeo,red);c1.position.set(-.08,1.52,.22);c1.rotation.z=.04;g.add(c1);
  const c2=new THREE.Mesh(collarGeo,red);c2.position.set(.08,1.52,.22);c2.scale.x=-1;c2.rotation.z=-.04;g.add(c2);
  // Dark sleeves, blue forearms, pink wrist bands and white gloves.
  for(const s of[-1,1]){
    const upper=add(new THREE.CapsuleGeometry(.145,.46,3,7),black,s*.52,1.38,0,0,0,s*-.2);upper.rotation.z=s*-.22;
    const fore=add(new THREE.CapsuleGeometry(.13,.42,3,7),blue,s*.65,1.02,.04,0,0,s*-.18);
    add(new THREE.TorusGeometry(.145,.045,6,12),red,s*.65,1.22,.04,Math.PI/2,0,0);
    ell(glove,s*.7,.78,.08,.19,.14,.19);
    const thigh=add(new THREE.CapsuleGeometry(.19,.47,3,7),black,s*.22,.55,0,0,0,s*.08);
    add(new THREE.CapsuleGeometry(.17,.31,3,7),blue,s*.22,.22,.015);
    add(new THREE.BoxGeometry(.32,.17,.48),glove,s*.22,.085,.09);
  }
  // Long curved prehensile tail with a distinct arrow-shaped tip.
  const curve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,.86,-.22),new THREE.Vector3(-.28,.64,-.43),
    new THREE.Vector3(-.72,.34,-.62),new THREE.Vector3(-1.04,.43,-.72),
    new THREE.Vector3(-1.22,.77,-.72)
  ]);
  const tail=new THREE.Mesh(new THREE.TubeGeometry(curve,24,.065,8,false),blue);
  g.add(tail);
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.19,.4,3),blueLight);
  tip.position.set(-1.22,.88,-.72);tip.rotation.z=-.6;tip.rotation.x=Math.PI/2;g.add(tip);
  g.userData.nightcrawlerTail=tail;g.userData.nightcrawlerTip=tip;
  g.userData.nightcrawlerHair=hair;
}
function makeGeneric(g,d){
  const m=c=>new THREE.MeshStandardMaterial({color:c,roughness:.65});
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.9,4,8),m(d.color));body.position.y=1.2;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.34,12,10),m(d.team==='Skrulls'?0x75a65f:0xd6b7a2));head.position.y=2.05;g.add(head);
  const chest=new THREE.Mesh(new THREE.BoxGeometry(.72,.45,.53),m(d.accent));chest.position.y=1.4;g.add(chest);
  for(const s of[-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.6,3,6),m(d.color));arm.position.set(s*.58,1.35,0);g.add(arm);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.18,.65,3,6),m(0x17202c));leg.position.set(s*.22,.42,0);g.add(leg)}
}
export function fighter(scene,d,x,player=true){
  const g=new THREE.Group();
  if(d.name==='Noturno')makeNightcrawler(g);else makeGeneric(g,d);
  g.position.x=x;scene.add(g);
  return{group:g,def:d,x,z:0,y:0,hp:d.hp,maxHp:d.hp,energy:0,dead:false,stun:0,cool:0,invuln:0,blocking:false,knock:0,combo:0,player};
}
export function updatePlayer(p,dt,i,enemies,shots,fx){
  if(p.dead)return;
  p.stun=Math.max(0,p.stun-dt);p.cool=Math.max(0,p.cool-dt);p.invuln=Math.max(0,p.invuln-dt);p.blocking=i.block;
  if(p.stun>0){p.x+=p.knock*dt*2;return}
  const speed=i.dodge?9:5;
  p.x=clamp(p.x+i.moveX*speed*dt,-11,11);p.z=clamp(p.z+i.moveY*speed*dt,-3,3);
  p.group.position.set(p.x,p.y,p.z);
  if(Math.abs(i.moveX)+Math.abs(i.moveY)>.1)p.group.rotation.y=Math.atan2(i.moveX,i.moveY);
  if(i.dodge)p.invuln=.3;
  const t=enemies.find(e=>!e.dead);
  if(!t)return;
  if(i.light&&p.cool<=0){p.cool=.28;p.combo=p.combo%3+1;strike(p,t,10*p.def.power);fx(t.x,t.z,'hit')}
  if(i.heavy&&p.cool<=0){p.cool=.55;strike(p,t,25*p.def.power,'heavy');fx(t.x,t.z,'heavy')}
  if(i.ranged&&p.cool<=0){p.cool=.45;shots.push({x:p.x,z:p.z,vx:Math.sign(t.x-p.x)*14,damage:15*p.def.power,life:1.5,color:p.def.accent});sound('special')}
  if(i.special1&&p.energy>=25&&p.cool<=0){
    p.energy-=25;p.cool=.7;
    if(p.def.name==='Noturno'){
      const oldX=p.x,oldZ=p.z,side=t.x>=p.x?-1:1;
      p.x=clamp(t.x+side*1.15,-11,11);p.z=clamp(t.z+.35,-3,3);
      p.group.position.set(p.x,p.y,p.z);p.invuln=.38;
      fx(oldX,oldZ,'special');fx(p.x,p.z,'special');
      strike(p,t,42*p.def.power,'special');sound('special');
    }else{
      enemies.forEach(e=>{if(!e.dead&&Math.abs(e.x-p.x)<5){e.hp=Math.max(0,e.hp-35*p.def.power);e.stun=.7;if(!e.hp)e.dead=true}});
      fx(p.x,p.z,'special');sound('special');
    }
  }
  if(i.special2&&p.energy>=50&&p.cool<=0){p.energy-=50;p.cool=1;enemies.forEach(e=>{if(!e.dead&&Math.abs(e.x-p.x)<7){e.hp=Math.max(0,e.hp-28*p.def.power);e.stun=.7;if(!e.hp)e.dead=true}});fx(p.x,p.z,'special')}
  if(i.ultimate&&p.energy>=100&&p.cool<=0){p.energy=0;p.cool=2;enemies.forEach(e=>{if(!e.dead){e.hp=Math.max(0,e.hp-150*p.def.power);e.stun=1.5;if(!e.hp)e.dead=true}});fx(p.x,p.z,'ultimate');sound('ultimate')}
  if(p.def.name==='Noturno'&&p.group.userData.nightcrawlerTail){const time=performance.now()*.003;p.group.userData.nightcrawlerTail.rotation.y=Math.sin(time)*.18;p.group.userData.nightcrawlerTip.rotation.y=Math.sin(time)*.18}
}