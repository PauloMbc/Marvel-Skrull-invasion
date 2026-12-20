import * as THREE from 'three';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinnedModel } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js';
import { clamp } from './utils.js';
import { strike } from './combat.js';
import { sound } from './audio.js';

// Three-level cel shading inspired by the bold comic-book rendering of MUA3.
const toonRamp = new THREE.DataTexture(new Uint8Array([
  38,38,38,255, 104,104,104,255, 178,178,178,255, 255,255,255,255
]),4,1,THREE.RGBAFormat);
toonRamp.needsUpdate=true;
toonRamp.magFilter=THREE.NearestFilter;
toonRamp.minFilter=THREE.NearestFilter;

// One local GLB pipeline is shared by the character dossier and the live fighter.
const sketchfabLoader = new GLTFLoader();
const modelRequests = new Map();

function requestCharacterModel(file) {
  let request = modelRequests.get(file);
  if (!request) {
    const url = new URL('../assets/models/' + file, import.meta.url).href;
    request = new Promise((resolve, reject) => sketchfabLoader.load(url, resolve, undefined, reject))
      .catch(error => { modelRequests.delete(file); throw error; });
    modelRequests.set(file, request);
  }
  return request;
}

const animationPatterns = {
  idle: /idle|stand|wait|breath/i,
  walk: /walk|run|move/i,
  attack: /attack|punch|melee|light/i,
  heavyAttack: /heavy|smash|slam/i,
  ranged: /shoot|fire|blast|repulsor/i,
  dodge: /dodge|roll|evade/i,
  block: /block|guard/i,
  hit: /hit|hurt|damage/i,
  special: /special|ultimate|skill/i
};

function playModelAnimation(root, state='idle', immediate=false) {
  const actions = root.userData.animationActions;
  if (!actions) return;
  const next = actions[state] || actions.idle || actions.first;
  if (!next || root.userData.activeAction === next) return;
  const previous = root.userData.activeAction;
  next.reset().fadeIn(immediate ? 0 : .14).play();
  if (previous && previous !== next) previous.crossFadeTo(next, immediate ? 0 : .14, false);
  root.userData.activeAction = next;
}

function loadSketchfabAsset(root, def, onStatus=null) {
  if (def.name !== 'Homem de Ferro') return;
  const file = def.form === 'hulkbuster' ? 'hulkbuster.glb' : 'iron-man.glb';
  const token = (root.userData.modelLoadToken || 0) + 1;
  root.userData.modelLoadToken = token;
  if (onStatus) onStatus('loading', file);

  requestCharacterModel(file).then(gltf => {
    if (root.userData.modelLoadToken !== token || !root.parent) return;
    const model = cloneSkinnedModel(gltf.scene);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    if (!size.y || !Number.isFinite(size.y)) throw new Error('Invalid character model bounds');

    const targetHeight = def.form === 'hulkbuster' ? 3.65 : 2.8;
    const scale = targetHeight / size.y;
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    model.traverse(node => {
      if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; }
    });

    root.clear();
    root.add(model);
    if (gltf.animations && gltf.animations.length) {
      const mixer = new THREE.AnimationMixer(model);
      const actions = {};
      for (const [state, pattern] of Object.entries(animationPatterns)) {
        const clip = gltf.animations.find(animation => pattern.test(animation.name));
        if (clip) actions[state] = mixer.clipAction(clip);
      }
      actions.first = mixer.clipAction(gltf.animations[0]);
      root.userData.mixer = mixer;
      root.userData.animationActions = actions;
      root.userData.activeAction = null;
      playModelAnimation(root, 'idle', true);
    }
    if (onStatus) onStatus('loaded', file);
  }).catch(() => {
    if (root.userData.modelLoadToken === token && onStatus) onStatus('fallback', file);
  });
}
const MAT = (color, metalness=0.08, roughness=0.62, emissive=0) =>
  new THREE.MeshToonMaterial({color, gradientMap:toonRamp, emissive, emissiveIntensity:emissive?0.55:0});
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

function makeMark42(g,skrull=false){
  // Mark XLII: gold is the dominant alloy, with deep red armor panels and silver mechanics.
  const gold=MAT(skrull?0x78965a:0xd9b45c,.88,.2),goldHi=MAT(skrull?0xa4c779:0xf0d184,.86,.17),red=MAT(skrull?0x426e43:0x8f2028,.82,.23),redHi=MAT(skrull?0x659b55:0xb72c32,.8,.2),steel=MAT(0x697783,.82,.3),joint=MAT(0x171d26,.48,.48),light=MAT(skrull?0xa5ff67:0x9cefff,.2,.15,skrull?0x69e92e:0x49dfff);
  const plate=(x,y,z,sx,sy,sz,mat=gold,rz=0)=>{const o=add(g,new THREE.SphereGeometry(1,20,14),mat,x,y,z);o.scale.set(sx,sy,sz);o.rotation.z=rz;return o};
  // Inner exoskeleton remains visible at joints and waist.
  const core=add(g,new THREE.CapsuleGeometry(.39,.78,7,14),joint,0,1.27,0);core.scale.set(1.08,1,.78);
  plate(0,1.55,.015,.49,.48,.37,gold);
  plate(0,1.72,.23,.43,.27,.22,goldHi);
  plate(0,1.38,.285,.43,.25,.15,red);
  plate(0,1.12,.19,.34,.16,.27,goldHi);
  for(let y of [1.18,1.3,1.42])box(g,steel,0,y,.34,.46,.022,.025);
  // Layered pectoral plates and collar.
  for(const s of [-1,1]){
    const pec=plate(s*.225,1.58,.285,.24,.23,.12,s===1?goldHi:gold,-s*.08);
    plate(s*.34,1.78,.02,.23,.2,.28,red,s*.18);
    plate(s*.52,1.68,0,.29,.23,.3,redHi,s*.2);
    limb(g,gold,s*.59,1.39,0,.17,.4,-s*.12);
    plate(s*.64,1.14,.025,.19,.23,.19,goldHi,-s*.08);
    limb(g,red,s*.67,.94,.01,.18,.34,-s*.08);
    plate(s*.67,.78,.05,.2,.15,.2,gold);
    ell(g,light,s*.67,.78,.225,.095,.095,.035);
    // Exposed piston at the elbow.
    add(g,new THREE.CylinderGeometry(.055,.055,.19,10),steel,s*.66,1.02,-.13,0,0,Math.PI/2);
    // Upper legs, red thigh insets, articulated knees and shin shells.
    limb(g,joint,s*.22,.63,0,.19,.42,s*.025);
    plate(s*.22,.59,.16,.205,.29,.12,goldHi,s*.025);
    plate(s*.22,.42,.235,.15,.11,.045,red);
    ell(g,steel,s*.22,.32,.025,.17,.13,.17);
    limb(g,gold,s*.22,.2,.01,.17,.28);
    plate(s*.22,.19,.15,.19,.24,.12,goldHi);
    box(g,red,s*.22,.075,.18,.33,.12,.3);
    box(g,joint,s*.22,.018,.1,.23,.035,.24);
    // Small rivets and side vents.
    for(let k=0;k<3;k++)box(g,steel,s*.4,1.45+k*.09,.29,.025,.045,.018);
  }
  // Helmet: gold face mask, red crown/temples, narrow luminous eyes.
  plate(0,2.13,0,.34,.39,.31,gold);
  plate(0,2.39,-.025,.355,.18,.31,red);
  plate(0,2.12,.245,.275,.29,.105,goldHi);
  box(g,red,0,1.94,.27,.19,.075,.1);
  for(const s of [-1,1]){
    const eye=box(g,light,s*.12,2.18,.342,.105,.027,.018);eye.rotation.z=s*.16;
    plate(s*.27,2.12,.13,.085,.2,.17,red,s*.2);
    box(g,steel,s*.29,2.03,.23,.035,.08,.025);
  }
  // Distinct jaw vent and central forehead ridge.
  box(g,steel,0,2.02,.35,.105,.025,.018);
  box(g,goldHi,0,2.31,.337,.045,.12,.025);
  // Circular reactor surrounded by a machined concentric bezel.
  add(g,new THREE.TorusGeometry(.16,.027,10,32),steel,0,1.55,.402);
  add(g,new THREE.TorusGeometry(.12,.016,8,32),goldHi,0,1.55,.425);
  ell(g,light,0,1.55,.43,.095,.095,.035);
  // Forearm repulsors, back thrusters and boot vents.
  for(const s of [-1,1]){
    add(g,new THREE.TorusGeometry(.105,.018,8,20),steel,s*.67,.78,.23,0,0,0);
    ell(g,light,s*.22,.12,.2,.075,.035,.035);
    for(let k=0;k<3;k++)box(g,steel,s*.22,.24+k*.045,-.17,.12,.018,.025);
  }
  add(g,new THREE.CylinderGeometry(.2,.23,.15,16),steel,0,1.91,0);
}

function makeHulkbuster(g,skrull=false){
  // Mark XLIV silhouette: oversized shoulders, reinforced limbs and heavy chest armor.
  const red=MAT(skrull?0x557b43:0x8f2028,.82,.24),redHi=MAT(skrull?0x719b54:0xb52d34,.82,.2);
  const gold=MAT(skrull?0x8da35b:0xd6ae58,.86,.2),goldHi=MAT(skrull?0xb2c77b:0xf0d184,.86,.17);
  const steel=MAT(0x77838b,.82,.28),dark=MAT(0x171d25,.5,.48),glow=MAT(0x9cefff,.2,.14,0x49dfff);
  const plate=(x,y,z,sx,sy,sz,mat=red,rz=0)=>{const o=ell(g,mat,x,y,z,sx,sy,sz);o.rotation.z=rz;return o};
  const core=add(g,new THREE.CapsuleGeometry(.61,1.02,8,16),dark,0,1.25,0);core.scale.set(1.14,1,.9);
  plate(0,1.5,.13,.66,.47,.46,red);
  plate(0,1.72,.19,.59,.29,.36,redHi);
  plate(0,1.26,.29,.49,.22,.2,gold);
  plate(0,1.08,.2,.48,.17,.26,redHi);
  // Heavy shoulder shells and hydraulic arms.
  for(const s of [-1,1]){
    plate(s*.72,1.78,0,.48,.38,.43,redHi,-s*.08);
    plate(s*.78,1.82,.23,.36,.27,.25,red);
    box(g,gold,s*.78,1.98,.18,.42,.07,.16,-s*.08);
    limb(g,dark,s*.68,1.42,0,.245,.48,-s*.1);
    plate(s*.7,1.29,.15,.29,.25,.23,red);
    limb(g,red,s*.75,1.04,.02,.245,.4,-s*.08);
    plate(s*.75,.82,.13,.29,.24,.25,gold);
    plate(s*.75,.74,.25,.2,.17,.12,redHi);
    // Oversized gauntlets / palms.
    box(g,dark,s*.75,.58,.14,.39,.25,.32);
    for(let k=0;k<4;k++)limb(g,gold,s*(.6+k*.1),.42,.22,.055,.17,-s*.05);
    // Reinforced thighs, piston knees and broad boots.
    limb(g,dark,s*.27,.65,0,.27,.44,s*.025);
    plate(s*.27,.6,.16,.29,.3,.19,redHi,s*.03);
    ell(g,steel,s*.27,.35,.17,.23,.18,.15);
    limb(g,red,s*.27,.2,.015,.235,.3);
    box(g,dark,s*.27,.07,.17,.46,.15,.52);
    box(g,gold,s*.27,.14,.39,.31,.045,.035);
    // Shoulder and forearm panel seams.
    for(let k=0;k<3;k++)box(g,steel,s*.78,1.48+k*.08,.34,.025,.045,.018);
  }
  // Helmet enlarged and recessed between the shoulder towers.
  plate(0,2.15,0,.37,.39,.34,red);
  plate(0,2.12,.245,.29,.29,.16,goldHi);
  plate(0,2.38,-.015,.38,.17,.32,redHi);
  for(const s of [-1,1]){
    box(g,dark,s*.145,2.18,.368,.12,.045,.025);
    box(g,glow,s*.145,2.18,.39,.09,.022,.015);
    plate(s*.29,2.12,.12,.09,.19,.15,red);
  }
  box(g,steel,0,2.0,.385,.13,.035,.02);
  // Large reactor housing and bright core.
  add(g,new THREE.TorusGeometry(.22,.04,10,32),steel,0,1.53,.43);
  add(g,new THREE.TorusGeometry(.17,.022,8,32),goldHi,0,1.53,.46);
  ell(g,glow,0,1.53,.475,.135,.135,.04);
  // Backpack exhausts and shoulder-mounted mechanical details.
  for(const s of [-1,1]){
    add(g,new THREE.CylinderGeometry(.13,.16,.48,12),steel,s*.37,1.42,-.38,Math.PI/2);
    add(g,new THREE.TorusGeometry(.13,.035,8,20),gold,s*.37,1.42,-.62,Math.PI/2);
  }
  box(g,red,0,1.86,-.34,.62,.32,.18);
  for(let k=0;k<4;k++)box(g,steel,-.22+k*.145,1.86,-.445,.045,.2,.025);
}

function makeBetaRayBill(g,skrull=false){
  // Korbinite physiology: long equine muzzle, cheek plates, pointed ears and a swept golden crest.
  const hide=MAT(skrull?0x719b55:0x9b806d,.22,.5),muzzle=MAT(skrull?0x8eb96b:0xb49a83,.18,.48),nostril=MAT(0x302b2b,.1,.72),eye=MAT(skrull?0xbaff67:0xff3d32,.22,.18,skrull?0x5cff22:0xd51b16),crest=MAT(skrull?0xa4bd68:0xd7b44e,.72,.27),navy=MAT(skrull?0x456b43:0x202a3b,.48,.4),blue=MAT(skrull?0x678e4d:0x34465e,.55,.34),silver=MAT(skrull?0x91ad68:0xb8c2cb,.82,.25),dark=MAT(0x111821,.35,.55),red=MAT(skrull?0x557e49:0x982c39,.18,.64),leather=MAT(0x4a302b,.1,.78);
  const plate=(x,y,z,sx,sy,sz,mat=navy,rz=0)=>{const o=ell(g,mat,x,y,z,sx,sy,sz);o.rotation.z=rz;return o};
  // Broad, powerful frame; armor is layered over a dark flexible under-suit.
  const torso=add(g,new THREE.CapsuleGeometry(.49,.9,8,16),navy,0,1.25,0);torso.scale.set(1.14,1,.82);
  plate(0,1.48,.22,.49,.48,.25,blue);
  plate(0,1.15,.23,.38,.22,.2,navy);
  box(g,silver,0,1.74,.22,.52,.075,.09);
  // Weathered chest harness and asymmetric battle plates.
  for(const s of [-1,1]){
    const pauldron=plate(s*.55,1.66,0,.31,.25,.32,s===-1?silver:blue,s*.16);
    plate(s*.38,1.45,.35,.2,.3,.08,navy,-s*.12);
    limb(g,navy,s*.61,1.36,0,.19,.42,-s*.12);
    plate(s*.66,1.08,.03,.2,.22,.19,silver);
    limb(g,blue,s*.67,.91,.01,.18,.32,-s*.1);
    // Broad gauntlets and fingered gloves.
    plate(s*.68,.75,.08,.22,.16,.2,silver);
    for(let k=0;k<3;k++)limb(g,dark,s*(.57+k*.09),.61,.11,.045,.16,-s*.08);
    // Massive armored thighs, knee plates, greaves and boots.
    limb(g,dark,s*.23,.63,0,.22,.42,s*.02);
    plate(s*.23,.59,.13,.24,.29,.17,blue,s*.04);
    ell(g,silver,s*.23,.34,.15,.2,.16,.11);
    limb(g,navy,s*.23,.19,.01,.18,.27);
    plate(s*.23,.19,.13,.2,.23,.15,silver);
    box(g,dark,s*.23,.07,.14,.39,.14,.49);
    box(g,silver,s*.23,.13,.34,.27,.045,.025);
    // Rivets on armor edges.
    for(let k=0;k<3;k++)ell(g,crest,s*(.38+k*.07),1.57-k*.08,.36,.025,.025,.018);
  }
  // Neck and unmistakable horse skull silhouette.
  add(g,new THREE.CylinderGeometry(.2,.23,.25,12),hide,0,1.91,0);
  plate(0,2.16,.01,.36,.37,.31,hide);
  // Long tapered muzzle projects forward; lower jaw and bridge are separate forms.
  plate(0,2.03,.28,.265,.19,.34,muzzle);
  plate(0,1.94,.43,.235,.105,.25,hide);
  plate(0,2.12,.49,.21,.11,.2,muzzle);
  // Nostrils on the front-facing muzzle and sculpted mouth line.
  for(const s of [-1,1]){
    ell(g,nostril,s*.12,2.06,.64,.035,.045,.018);
    const cheek=plate(s*.245,2.08,.16,.16,.22,.19,hide,-s*.25);
    // Long pointed ears rising behind the temples.
    const ear=add(g,new THREE.ConeGeometry(.105,.48,6),hide,s*.29,2.49,-.015,0,0,-s*.28);
    plate(s*.16,2.25,.255,.12,.055,.04,crest,-s*.12);
    // Glowing red eyes set deep under a heavy brow.
    const socket=plate(s*.17,2.23,.275,.115,.075,.045,dark,-s*.12);
    const eyeOrb=ell(g,eye,s*.17,2.23,.315,.067,.035,.025);
    box(g,crest,s*.17,2.31,.29,.2,.035,.035);
  }
  // Crown-like swept crest: layered gold fins rather than a human hairstyle.
  plate(0,2.46,-.06,.29,.16,.27,crest);
  for(let i=0;i<5;i++){
    const x=(i-2)*.105;
    const fin=add(g,new THREE.ConeGeometry(.075,.48+(2-Math.abs(i-2))*.035,5),crest,x,2.62,-.12,0,0,(2-i)*.12);
    fin.rotation.x=-.28;
  }
  // Distinctive red cape attached at both shoulders, with folded ridges.
  const capeShape=new THREE.Shape();capeShape.moveTo(-.42,0);capeShape.quadraticCurveTo(-.58,-.45,-.5,-1.12);capeShape.quadraticCurveTo(0,-1.28,.5,-1.12);capeShape.quadraticCurveTo(.58,-.45,.42,0);capeShape.closePath();
  const cape=new THREE.Mesh(new THREE.ShapeGeometry(capeShape,12),red);cape.position.set(0,1.79,-.34);cape.rotation.x=.08;cape.material.side=THREE.DoubleSide;cape.castShadow=true;g.add(cape);
  for(let s of [-1,1])add(g,new THREE.CylinderGeometry(.045,.025,.15,8),crest,s*.42,1.72,-.22,Math.PI/2,0,0);
  // Stormbreaker: heavy dwarven haft, crescent axe blade and hammer poll.
  const weapon=new THREE.Group();weapon.position.set(.88,1.0,.12);weapon.rotation.z=-.22;g.add(weapon);
  const haft=add(weapon,new THREE.CylinderGeometry(.045,.06,1.08,12),leather,0,0,0);
  for(let y=-.42;y<=.42;y+=.14)add(weapon,new THREE.TorusGeometry(.055,.012,6,12),crest,0,y,.0,Math.PI/2);
  // Axe blade on the upper end; faceted crescent silhouette.
  const bladeShape=new THREE.Shape();bladeShape.moveTo(.02,.38);bladeShape.quadraticCurveTo(.55,.55,.53,.12);bladeShape.quadraticCurveTo(.48,-.18,.12,-.31);bladeShape.lineTo(.02,-.2);bladeShape.closePath();
  const blade=new THREE.Mesh(new THREE.ExtrudeGeometry(bladeShape,{depth:.09,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.025}),silver);blade.position.set(.015,.43,-.045);blade.castShadow=true;weapon.add(blade);
  const poll=add(weapon,new THREE.BoxGeometry(.24,.36,.23),silver,-.12,.37,0,0,0,-.08);
  add(weapon,new THREE.TorusGeometry(.11,.025,8,20),crest,0,.34,.09,Math.PI/2);
  ell(weapon,eye,0,.34,.115,.055,.055,.025);
  g.userData.stormbreaker=weapon;
}

function makeHero(g,d){
  const skrull=d.skin==='skrull';
  if(d.name==='Homem de Ferro'&&d.form==='hulkbuster'){makeHulkbuster(g,skrull);return;}
  if(d.name==='Homem de Ferro'){makeMark42(g,skrull);return;}
  if(d.name==='Bill Raio Beta'){makeBetaRayBill(g,skrull);return;}
  const body=MAT(skrull?0x557c48:d.color,.16,.48), accent=MAT(skrull?0x9b4bb2:d.accent,.28,.42), dark=MAT(skrull?0x263a2c:0x151b29,.12,.72), skin=MAT(skrull?0x79a95c:(['Hulk','Coisa','Venom','Motoqueiro Fantasma'].includes(d.name)?d.color:0xd6b49a)), metal=MAT(skrull?0x6d8056:0xb9c6d1,.72,.3), glow=MAT(skrull?0x8bdf56:0x75dcff,.15,.22,skrull?0x4b9d24:0x248acb);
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
  // New roster identities: signature silhouettes and readable comic-book accessories.
  if(n==='Pantera Negra'){
    ell(g,dark,0,2.1,.31,.3,.31,.09);
    for(let s of [-1,1])add(g,new THREE.ConeGeometry(.09,.3,4),dark,s*.22,2.43,.02,0,0,-s*.28);
    for(let k=0;k<7;k++){const a=-1.1+k*.36;ell(g,metal,Math.sin(a)*.25,1.72+Math.cos(a)*.16,.34,.035,.035,.025)}
    box(g,metal,0,1.42,.43,.08,.22,.035);
  }
  if(n==='Capitã Marvel'){
    ell(g,metal,0,2.08,.29,.31,.3,.08);
    for(let s of [-1,1])box(g,glow,s*.13,2.13,.36,.12,.035,.025);
    const star=new THREE.Mesh(new THREE.ConeGeometry(.13,.22,5),MAT(0xffd65c,.3,.3,0xffa800));star.position.set(0,1.49,.48);star.rotation.x=Math.PI/2;g.add(star);
    for(let s of [-1,1])add(g,new THREE.ConeGeometry(.1,.38,6),glow,s*.58,1.55,-.12,0,0,s*.25);
  }
  if(n==='Deadpool'){
    ell(g,accent,0,2.1,.3,.32,.32,.1);
    for(let s of [-1,1]){ell(g,dark,s*.13,2.13,.385,.12,.16,.035);ell(g,MAT(0xffffff),s*.13,2.14,.414,.055,.035,.018)}
    box(g,dark,0,1.44,.43,.2,.08,.025);
    for(let s of [-1,1]){const sword=add(g,new THREE.BoxGeometry(.055,1.15,.06),metal,s*.37,1.9,-.28,0,0,s*.15);box(g,dark,s*.37,1.34,-.28,.2,.08,.09)}
  }
  if(n==='Feiticeira Escarlate'){
    ell(g,accent,0,2.4,-.02,.39,.2,.31);
    const crown=new THREE.Shape();crown.moveTo(-.32,0);crown.lineTo(-.25,.22);crown.lineTo(-.08,.08);crown.lineTo(0,.32);crown.lineTo(.1,.08);crown.lineTo(.28,.22);crown.lineTo(.33,0);crown.closePath();
    const cm=new THREE.Mesh(new THREE.ExtrudeGeometry(crown,{depth:.05,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2}),metal);cm.position.set(0,2.3,.27);g.add(cm);
    for(let s of [-1,1])ell(g,glow,s*.65,1.35,.12,.2,.27,.15);
  }
  if(n==='Thanos'){
    const chin=ell(g,accent,0,2.02,.31,.2,.25,.09);
    for(let y=1.9;y<2.2;y+=.09)box(g,metal,0,y,.4,.12,.025,.02);
    for(let s of [-1,1]){ell(g,metal,s*.32,2.12,.04,.12,.3,.14);box(g,accent,s*.34,1.68,.27,.25,.3,.12)}
    ell(g,glow,-.68,1.04,.12,.22,.25,.2);
  }
  if(n==='Cavaleiro da Lua'){
    ell(g,metal,0,2.1,.31,.3,.32,.09);
    add(g,new THREE.ConeGeometry(.12,.42,5),metal,0,2.48,.02);
    for(let s of [-1,1]){ell(g,glow,s*.13,2.15,.39,.065,.035,.02);add(g,new THREE.ConeGeometry(.11,.4,5),metal,s*.7,1.2,.1,0,0,s*.4)}
    ell(g,metal,0,1.47,.42,.13,.16,.04);
  }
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
export function fighter(scene,d,x,player=true,onModelStatus=null){
  const def={...d};
  if(def.name==='Homem de Ferro')def.form='mark42';
  const g=new THREE.Group();if(def.name==='Noturno'&&!def.skin)makeNightcrawler(g);else makeHero(g,def);
  g.position.x=x;scene.add(g);loadSketchfabAsset(g,def,onModelStatus);
  return{group:g,def,x,z:0,y:0,hp:def.hp,maxHp:def.hp,energy:0,dead:false,stun:0,cool:0,invuln:0,blocking:false,knock:0,combo:0,player,abilityCooldown:0,basePower:def.power,modelStatus:onModelStatus};
}
function special(p,t,enemies,shots,fx){
  const n=p.def.name, pow=p.def.power;
  const hit=(target,damage,stun=.45)=>{target.hp=Math.max(0,target.hp-damage*pow);target.stun=stun;if(!target.hp)target.dead=true};
  const close=enemies.filter(e=>!e.dead&&Math.abs(e.x-p.x)<(n==='Hulk'||n==='Coisa'?5:3.5));
  if(n==='Homem de Ferro'||n==='Bill Raio Beta'||n==='Thor'||n==='Hawkeye'||n==='Doutor Estranho'||n==='Magneto'||n==='Loki'){
    const damage=n==='Thor'||n==='Bill Raio Beta'?48:38;shots.push({x:p.x,z:p.z,vx:Math.sign(t.x-p.x)*17,damage:damage*pow,life:1.5,color:p.def.accent});sound('special');fx(p.x,p.z,'special');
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
  if(p.group.userData.mixer)p.group.userData.mixer.update(dt);
  const animationState=p.stun>0?'hit':i.block?'block':i.dodge?'dodge':i.heavy?'heavyAttack':i.light?'attack':i.ranged?'ranged':(i.special1||i.special2||i.ultimate)?'special':Math.abs(i.moveX)+Math.abs(i.moveY)>.1?'walk':'idle';
  playModelAnimation(p.group,animationState);
  if(p.stun>0){p.x+=p.knock*dt*2;return}
  const speed=(i.dodge?9:5)*(p.def.form==='hulkbuster'?.78:1);p.x=clamp(p.x+i.moveX*speed*dt,-11,11);p.z=clamp(p.z+i.moveY*speed*dt,-3,3);p.group.position.set(p.x,p.y,p.z);
  if(Math.abs(i.moveX)+Math.abs(i.moveY)>.1)p.group.rotation.y=Math.atan2(i.moveX,i.moveY);
  if(i.dodge)p.invuln=.3;
  if(i.special2&&p.def.name==='Homem de Ferro'&&p.energy>=50&&p.cool<=0){p.energy-=50;p.cool=1.2;toggleHulkbuster(p);fx(p.x,p.z,'ultimate');sound('special')}
  const t=enemies.find(e=>!e.dead);if(!t)return;
  if(i.light&&p.cool<=0){p.cool=.28;p.combo=p.combo%3+1;strike(p,t,10*p.def.power);fx(t.x,t.z,'hit')}
  if(i.heavy&&p.cool<=0){p.cool=.55;strike(p,t,25*p.def.power,'heavy');fx(t.x,t.z,'heavy')}
  if(i.ranged&&p.cool<=0){p.cool=.45;shots.push({x:p.x,z:p.z,vx:Math.sign(t.x-p.x)*14,damage:15*p.def.power,life:1.5,color:p.def.accent});sound('special')}
  if(i.special1&&p.energy>=25&&p.cool<=0){p.energy-=25;p.cool=.7;
    if(p.def.name==='Noturno'){const oldX=p.x,oldZ=p.z,side=t.x>=p.x?-1:1;p.x=clamp(t.x+side*1.15,-11,11);p.z=clamp(t.z+.35,-3,3);p.group.position.set(p.x,p.y,p.z);p.invuln=.38;fx(oldX,oldZ,'special');fx(p.x,p.z,'special');strike(p,t,42*p.def.power,'special');sound('special')}
    else special(p,t,enemies,shots,fx);
  }
  if(i.special2&&p.def.name!=='Homem de Ferro'&&p.energy>=50&&p.cool<=0){p.energy-=50;p.cool=1;special(p,t,enemies,shots,fx)}
  if(i.ultimate&&p.energy>=100&&p.cool<=0){p.energy=0;p.cool=2;enemies.forEach(e=>{if(!e.dead){e.hp=Math.max(0,e.hp-150*p.def.power);e.stun=1.5;if(!e.hp)e.dead=true}});fx(p.x,p.z,'ultimate');sound('ultimate')}
  if(p.def.name==='Noturno'&&p.group.userData.tail){const time=performance.now()*.003;p.group.userData.tail.rotation.y=Math.sin(time)*.18;p.group.userData.tip.rotation.y=Math.sin(time)*.18}
}


export function toggleHulkbuster(f){
  if(!f||!f.group.parent||f.def.name!=='Homem de Ferro')return false;
  const parent=f.group.parent,position=f.group.position.clone(),rotation=f.group.rotation.clone();
  const wasHulkbuster=f.def.form==='hulkbuster';
  const previousScale=f.group.scale.x||1;
  const baseScale=wasHulkbuster?previousScale/1.22:previousScale;
  f.def.form=wasHulkbuster?'mark42':'hulkbuster';
  f.def.power=f.basePower*(f.def.form==='hulkbuster'?1.35:1);
  parent.remove(f.group);
  const next=new THREE.Group();
  makeHero(next,f.def);
  next.position.copy(position);next.rotation.copy(rotation);
  next.scale.setScalar(baseScale*(f.def.form==='hulkbuster'?1.22:1));
  parent.add(next);f.group=next;loadSketchfabAsset(next,f.def,f.modelStatus);
  f.formToast=f.def.form==='hulkbuster'?'PROTOCOLO HULKBUSTER ATIVADO':'ARMADURA MARK 42 RESTAURADA';
  return true;
}

export function toggleSkin(f){
  if(!f||!f.group.parent)return;
  const parent=f.group.parent,position=f.group.position.clone(),rotation=f.group.rotation.clone();
  const previousScale=f.group.scale.x||1;
  const baseScale=f.def.name==='Homem de Ferro'&&f.def.form==='hulkbuster'?previousScale/1.22:previousScale;
  parent.remove(f.group);f.def.skin=f.def.skin==='skrull'?'classic':'skrull';
  const next=new THREE.Group();
  if(f.def.name==='Noturno'&&f.def.skin==='classic')makeNightcrawler(next);else makeHero(next,f.def);
  next.position.copy(position);next.rotation.copy(rotation);
  next.scale.setScalar(baseScale*(f.def.name==='Homem de Ferro'&&f.def.form==='hulkbuster'?1.22:1));
  parent.add(next);f.group=next;loadSketchfabAsset(next,f.def,f.modelStatus);
}
