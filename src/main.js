import*as THREE from'three';import{CHARACTERS,SKETCHFAB_MODELS}from'./characters.js';import{createInput}from'./input.js';import{fighter,updatePlayer,toggleSkin,toggleHulkbuster}from'./player.js';import{spawn,updateEnemies}from'./enemy.js';import{missionFor}from'./levels.js';import{bar,$,toast,show}from'./ui.js';import{rand}from'./utils.js';
const canvas=$('game-canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;const scene=new THREE.Scene();scene.background=new THREE.Color(0x17152c);scene.fog=new THREE.Fog(0x17152c,20,48);const camera=new THREE.PerspectiveCamera(48,1,.1,100);camera.position.set(0,7.2,16);camera.lookAt(0,1,0);scene.add(new THREE.HemisphereLight(0xc8dcff,0x302044,2.15));const rim=new THREE.DirectionalLight(0x8b79ff,1.25);rim.position.set(7,6,-8);scene.add(rim);const sun=new THREE.DirectionalLight(0xffdfc0,2.5);sun.position.set(-5,12,8);sun.castShadow=true;scene.add(sun);const floor=new THREE.Mesh(new THREE.PlaneGeometry(34,20),new THREE.MeshStandardMaterial({color:0x35314a,roughness:.92}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);const grid=new THREE.GridHelper(34,34,0x8870b5,0x49405f);grid.position.y=.01;scene.add(grid);for(let n=0;n<12;n++){const h=rand(3,9),b=new THREE.Mesh(new THREE.BoxGeometry(1.8,h,1.5),new THREE.MeshToonMaterial({color:n%2?0x292744:0x44345c}));b.position.set(-15+n*2.8,h/2,-9);scene.add(b)}const ring=new THREE.Mesh(new THREE.TorusGeometry(12,.05,6,64),new THREE.MeshBasicMaterial({color:0x9b78ed,transparent:true,opacity:.62}));ring.rotation.x=Math.PI/2;ring.position.y=.04;scene.add(ring);const input=createInput();let player=null,preview=null,selectedIndex=0,activeFilter='Todos',enemies=[],shots=[],fxs=[],running=false,paused=false,mode='campaign',mission=0,arcade=1,last=0;function resize(){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.updateProjectionMatrix()}addEventListener('resize',resize);resize();CHARACTERS.forEach((c,i)=>{const o=document.createElement('option');o.value=i;o.textContent=c.name+' · '+c.team;$('character-select').append(o)});
const heroLore={
 'Homem de Ferro':['O INVENCÍVEL','Gênio, bilionário e estrategista. A armadura Mark 42 transforma tecnologia em poder de combate.'],
 'Bill Raio Beta':['O CAMPEÃO DE KORBIN','Guerreiro cósmico de força colossal, portador da Stormbreaker.'],
 'Noturno':['O TELEPORTADOR DOS X-MEN','Ágil e imprevisível, desaparece em uma nuvem de fumaça e surge onde o inimigo menos espera.'],
 'Hulk':['A FORÇA IMPARÁVEL','Quanto maior a pressão, maior a força do Golias Esmeralda.'],
 'Pantera Negra':['O REI DE WAKANDA','Tática, velocidade e tecnologia de vibranium em perfeita harmonia.'],
 'Capitã Marvel':['A POTÊNCIA CÓSMICA','Uma das maiores forças do universo, capaz de canalizar energia estelar.'],
 'Deadpool':['O MERCENÁRIO TAGARELA','Regeneração absurda, reflexos letais e zero respeito pela quarta parede.'],
 'Feiticeira Escarlate':['A FEITICEIRA DO CAOS','Dobra a realidade e transforma energia mística em devastação.'],
 'Thanos':['O TITÃ LOUCO','Um conquistador implacável cuja força ameaça toda a existência.'],
 'Cavaleiro da Lua':['O PUNHO DE KHONSHU','Combatente feroz guiado por uma divindade lunar.']
};
function renderSelection(){
 const grid=$('character-grid');if(!grid)return;
 if(preview){scene.remove(preview.group);preview=null}
 const def=CHARACTERS[selectedIndex]||CHARACTERS[0];
 const art=$('hero-showcase').querySelector('.hero-art-frame');
 art.querySelectorAll('.model-form-switch,.model-asset-status,.sketchfab-credit,.sketchfab-viewer,.sketchfab-switch').forEach(node=>node.remove());
 let modelStatus=null;
 if(def.name==='Homem de Ferro'){
  modelStatus=document.createElement('div');modelStatus.className='model-asset-status';modelStatus.textContent='CARREGANDO MODELO 3D LOCAL...';
  art.append(modelStatus);
 }
 preview=fighter(scene,def,1.8,true,state=>{
  if(!modelStatus)return;
  modelStatus.textContent=state==='loaded'
   ?'MODELO 3D ORIGINAL CARREGADO · MESMO ASSET NA BATALHA'
   :state==='fallback'
    ?'GLB AUSENTE · PREVIEW E COMBATE USAM MODELO TEMPORÁRIO'
    :'CARREGANDO MODELO 3D LOCAL...';
 });
 preview.group.position.set(1.8,0,1.5);preview.group.scale.setScalar(1.28);preview.group.rotation.y=.18;
 if(def.name==='Homem de Ferro'){
  const switcher=document.createElement('button');switcher.type='button';switcher.className='model-form-switch';switcher.textContent='VER HULKBUSTER XLIV';
  const credit=document.createElement('a');credit.className='sketchfab-credit';credit.href=SKETCHFAB_MODELS.ironMan.url;credit.target='_blank';credit.rel='noopener noreferrer';credit.textContent='CRÉDITO: GRANT RILEY · SKETCHFAB ↗';
  switcher.onclick=()=>{
   if(!preview)return;
   toggleHulkbuster(preview);
   const isHulkbuster=preview.def.form==='hulkbuster';
   switcher.textContent=isHulkbuster?'VOLTAR À MARK 42':'VER HULKBUSTER XLIV';
   credit.href=isHulkbuster?SKETCHFAB_MODELS.hulkbuster.url:SKETCHFAB_MODELS.ironMan.url;
   credit.textContent=isHulkbuster?'CRÉDITO: EL_ROBOTTO · SKETCHFAB ↗':'CRÉDITO: GRANT RILEY · SKETCHFAB ↗';
  };
  art.append(switcher,credit);
 }
 $('character-select').value=String(selectedIndex);
 $('hero-name').textContent=def.name.toUpperCase();$('hero-team').textContent=def.team.toUpperCase();$('hero-showcase').style.setProperty('--hero-accent','#'+def.color.toString(16).padStart(6,'0'));
 const lore=heroLore[def.name]||['NA LINHA DE FRENTE',def.team+' · Um combatente essencial na resistência contra a invasão Skrull.'];
 $('hero-codename').textContent=lore[0];$('hero-description').textContent=lore[1];
 $('hero-index').textContent=String(selectedIndex+1).padStart(2,'0')+' / '+String(CHARACTERS.length).padStart(2,'0');
 $('stat-health').style.width=Math.min(100,def.hp/180*100)+'%';$('stat-power').style.width=Math.min(100,def.power/1.5*100)+'%';
 grid.replaceChildren();
 CHARACTERS.forEach((c,i)=>{
  if(activeFilter!=='Todos'&&c.team!==activeFilter)return;
  const card=document.createElement('button');card.type='button';card.className='character-card'+(i===selectedIndex?' selected':'');card.style.setProperty('--card-accent','#'+c.color.toString(16).padStart(6,'0'));
  card.setAttribute('aria-label','Selecionar '+c.name);card.setAttribute('aria-pressed',String(i===selectedIndex));
  const emblem=document.createElement('span');emblem.className='card-emblem';emblem.textContent=c.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  const name=document.createElement('span');name.className='card-name';name.textContent=c.name;
  const team=document.createElement('span');team.className='card-team';team.textContent=c.team;
  card.append(emblem,name,team);card.onclick=()=>{selectedIndex=i;renderSelection()};grid.append(card);
 });
}

document.querySelectorAll('.filter-chip').forEach(b=>b.onclick=()=>{activeFilter=b.dataset.filter;document.querySelectorAll('.filter-chip').forEach(x=>x.classList.toggle('active',x===b));renderSelection()});
$('character-select').onchange=()=>{selectedIndex=Number($('character-select').value)||0;renderSelection()};document.querySelectorAll('.mode-button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.mode-button').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');mode=b.dataset.mode});function clear(){if(preview){scene.remove(preview.group);preview=null}[player,...enemies].filter(Boolean).forEach(f=>scene.remove(f.group));player=null;enemies=[];shots=[];fxs.forEach(x=>scene.remove(x.mesh));fxs=[]}function effect(x,z,type){const color=type==='ultimate'?0xffc65b:type==='special'?0x59e9ff:0xff5968,m=new THREE.Mesh(new THREE.SphereGeometry(type==='ultimate'?1.5:.35,12,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8,wireframe:type!=='hit'}));m.position.set(x,1,z);scene.add(m);fxs.push({mesh:m,life:.35,max:.35})}function begin(){clear();const def=CHARACTERS[Number($('character-select').value)||0],info=missionFor(mission);player=fighter(scene,def,-4,true);enemies=mode==='training'?[]:spawn(scene,{...info,boss:mode==='campaign'&&info.mission===5?info.boss:null},mode==='arcade'?Math.min(5,arcade+1):2+(info.chapter%3));$('player-name').textContent=def.name.toUpperCase();$('player-tag').textContent=def.team.toUpperCase();$('mission-title').textContent=mode==='training'?'SALA DE TREINO':mode==='arcade'?'MODO ARCADE':info.name.toUpperCase();$('mission-subtitle').textContent=mode==='campaign'?'CAPÍTULO 0'+info.chapter+' · MISSÃO 0'+info.mission:mode.toUpperCase();$('menu').classList.add('hidden');$('hud').classList.remove('hidden');$('control-help').classList.remove('hidden');$('pause-screen').classList.add('hidden');$('result-screen').classList.add('hidden');running=true;paused=false;toast('MISSÃO INICIADA')}function pause(){if(!running)return;paused=!paused;$('pause-screen').classList.toggle('hidden',!paused)}function finish(win){running=false;$('hud').classList.add('hidden');$('control-help').classList.add('hidden');$('result-screen').classList.remove('hidden');$('result-kicker').textContent=win?'MISSÃO CONCLUÍDA':'SINAL PERDIDO';$('result-title').textContent=win?'VITÓRIA':'DERROTA';$('result-copy').textContent=win?'A ameaça foi neutralizada. A resistência continua.':'Seu esquadrão precisa se reagrupar.'}function next(){if(mode==='campaign')mission=(mission+1)%30;if(mode==='arcade')arcade=arcade%10+1;begin()}$('start-btn').onclick=begin;$('pause-btn').onclick=pause;$('resume-btn').onclick=pause;$('back-menu-btn').onclick=()=>{running=false;$('hud').classList.add('hidden');$('control-help').classList.add('hidden');show('menu');renderSelection()};$('result-menu-btn').onclick=()=>{show('menu');$('hud').classList.add('hidden');renderSelection()};$('next-btn').onclick=next;addEventListener('keydown',e=>{if(e.code==='Escape'&&running)pause();if(e.code==='KeyC'&&running&&!paused&&player){toggleSkin(player);toast(player.def.skin==='skrull'?'VISUAL SKRULL ATIVADO':'VISUAL CLÁSSICO ATIVADO')}});function update(dt){if(!running||paused||!player)return;input.poll();const s=input.state;if(s.pause){pause();return}updatePlayer(player,dt,s,enemies,shots,(x,z,t)=>effect(x,z,t));if(player.formToast){$('player-tag').textContent=player.def.form==='hulkbuster'?'MARK XLIV HULKBUSTER':player.def.team.toUpperCase();toast(player.formToast);player.formToast=''}updateEnemies(enemies,player,dt);shots.forEach(p=>{p.x+=p.vx*dt;p.life-=dt;const target=enemies.find(e=>!e.dead&&Math.abs(e.x-p.x)<.7);if(target){target.hp=Math.max(0,target.hp-p.damage);target.stun=.3;if(!target.hp)target.dead=true;p.life=0;effect(target.x,target.z,'hit')}});shots=shots.filter(p=>p.life>0);shots.forEach(p=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.15,8,8),new THREE.MeshBasicMaterial({color:p.color}));m.position.set(p.x,1.3,p.z);scene.add(m);setTimeout(()=>scene.remove(m),40)});fxs=fxs.filter(f=>{f.life-=dt;f.mesh.scale.multiplyScalar(1+dt*2);f.mesh.material.opacity=Math.max(0,f.life/f.max);if(f.life<=0){scene.remove(f.mesh);return false}return true});bar('player-health',player.hp/player.maxHp*100);bar('player-energy',player.energy);$('player-health-label').textContent=Math.ceil(player.hp)+' / '+player.maxHp;const target=enemies.find(e=>!e.dead);if(target){$('enemy-name').textContent=target.def.name.toUpperCase();bar('enemy-health',target.hp/target.maxHp*100);$('enemy-health-label').textContent=Math.ceil(target.hp)+' / '+target.maxHp}else{bar('enemy-health',0);if(enemies.length&&mode!=='training')finish(true)}if(player.dead)finish(false);camera.position.x+=(player.x*.18-camera.position.x)*dt*2;camera.lookAt(player.x*.2,1,0)}function loop(t){requestAnimationFrame(loop);const dt=Math.min((t-last)/1000||0,.05);last=t;update(dt);if(preview&&!running){preview.group.rotation.y+=dt*.28;if(preview.group.userData.mixer)preview.group.userData.mixer.update(dt);}renderer.render(scene,camera)}renderSelection();requestAnimationFrame(loop);$('status-text').textContent='WEBGL ONLINE';addEventListener('gamepadconnected',()=>toast('CONTROLE CONECTADO'));addEventListener('gamepaddisconnected',()=>toast('CONTROLE DESCONECTADO'));