import {WebGLRenderer,Scene,PerspectiveCamera,InstancedMesh,MeshStandardMaterial,MeshPhysicalMaterial,Mesh,Group,Object3D,Vector3,Quaternion,Matrix4,Color,DirectionalLight,HemisphereLight,PMREMGenerator,PlaneGeometry,ShadowMaterial,NeutralToneMapping,PCFShadowMap,Raycaster,Plane,Euler} from "three";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {RoomEnvironment} from "three/examples/jsm/environments/RoomEnvironment.js";

const $=id=>document.getElementById(id),tela=$("cena"),botao=$("pausa");
const calmo=matchMedia("(prefers-reduced-motion:reduce)");
const lim=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),suave=k=>k*k*(3-2*k),mist=(a,b,k)=>a+(b-a)*k;

let r;
try{r=new WebGLRenderer({canvas:tela,antialias:true,alpha:true,powerPreference:"high-performance"})}catch{tela.remove();botao.remove()}
if(r)monta();

function monta(){
const movel=matchMedia("(pointer:coarse)").matches;
r.toneMapping=NeutralToneMapping;r.toneMappingExposure=1.05;
r.shadowMap.enabled=true;r.shadowMap.type=PCFShadowMap;
const cena=new Scene(),cam=new PerspectiveCamera(32,1,.1,120);
const pm=new PMREMGenerator(r);cena.environment=pm.fromScene(new RoomEnvironment(),.04).texture;cena.environmentIntensity=.55;
cena.add(new HemisphereLight(0xbfd6ff,0x0c1530,.5));
const sol=new DirectionalLight(0xfff1dc,2.6);sol.position.set(-6,10,9);sol.castShadow=true;
sol.shadow.mapSize.setScalar(movel?1024:2048);sol.shadow.radius=5;sol.shadow.bias=-.0006;sol.shadow.normalBias=.02;
Object.assign(sol.shadow.camera,{left:-11,right:11,top:10,bottom:-10,near:1,far:40});cena.add(sol);
const contra=new DirectionalLight(0x5f8dff,1.6);contra.position.set(8,3,-8);cena.add(contra);
const CHAO=-3.15;
const chao=new Mesh(new PlaneGeometry(80,80),new ShadowMaterial({opacity:.42}));chao.rotation.x=-Math.PI/2;chao.position.y=CHAO;chao.receiveShadow=true;cena.add(chao);

// Os dois aparelhos: corpo de metal liso, tela feita de blocos
const metal=new MeshPhysicalMaterial({color:0x1b2746,metalness:.85,roughness:.32,clearcoat:.6,clearcoatRoughness:.25});
const caixa=(w,h,d,raio,x,y,z,pai)=>{const m=new Mesh(new RoundedBoxGeometry(w,h,d,5,raio),metal);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;pai.add(m);return m};
const MON={c:40,l:25,p:.2},FON={c:14,l:28,p:.134};
const monitor=new Group(),fone=new Group();
monitor.position.set(-.5,.45,0);monitor.rotation.y=.16;
caixa(MON.c*MON.p+.36,MON.l*MON.p+.36,.3,.14,0,0,-.17,monitor);
caixa(1.1,1.5,.16,.07,0,-2.95,-.34,monitor);caixa(3,.12,1.7,.055,0,CHAO-.45+.06,-.2,monitor);
fone.position.set(3.75,-1.02,2.1);fone.rotation.set(-.05,-.3,0);
caixa(FON.c*FON.p+.26,FON.l*FON.p+.3,.26,.125,0,0,-.15,fone);
cena.add(monitor,fone);

const N=MON.c*MON.l+FON.c*FON.l; // 1392
const bloco=new InstancedMesh(new RoundedBoxGeometry(1,1,1,movel?1:2,.11),new MeshStandardMaterial({roughness:.38,metalness:.04}),N);
bloco.castShadow=bloco.receiveShadow=true;bloco.frustumCulled=false;cena.add(bloco);

const C=h=>new Color(h);
const K={branco:C("#eef3fb"),cinza:C("#b9c6dc"),tinta:C("#1d3a86"),menu:C("#4c6fc6"),azul:C("#2a6ff0"),ceu:C("#58b4f5"),sol:C("#ffc233"),coral:C("#ff7a59"),grafite:C("#51618a")};
const DIA=["#2a4080","#5a5fb0","#b06a9a","#ff7a59","#ffa24a","#ffc94d","#bfe0f7","#79c2f8","#2a8cf0","#2a6ff0"].map(C);
const faixa=(k,alvo)=>{k=lim(k)*(DIA.length-1);const i=Math.min(DIA.length-2,Math.floor(k));return alvo.lerpColors(DIA[i],DIA[i+1],k-i)};

let sem=11;const acaso=()=>(sem=sem*16807%2147483647)/2147483647;
const itens=[];
for(let y=0;y<MON.l;y++)for(let x=0;x<MON.c;x++)itens.push({a:0,x,y});
for(let y=0;y<FON.l;y++)for(let x=0;x<FON.c;x++)itens.push({a:1,x,y});
itens.forEach((e,i)=>{
  const d=e.a?FON:MON;e.d=d;e.lx=(e.x-(d.c-1)/2)*d.p;e.ly=((d.l-1)/2-e.y)*d.p;e.z=.06;e.toque=0;
  e.atraso=acaso();e.solto=new Vector3(acaso()-.5,acaso()-.5,acaso()-.5);e.giro=new Quaternion().setFromEuler(new Euler(acaso()*6,acaso()*6,acaso()*6));
  e.entra=new Vector3((acaso()-.5)*26,(acaso()-.2)*16,(acaso()-.5)*14-3);
  e.cor=new Color();
});
// Ordem embaralhada: cada bloco da tela vai parar num lugar qualquer do cubo e do campo
const ordem=itens.map((_,i)=>i);for(let i=N-1;i>0;i--){const j=Math.floor(acaso()*(i+1));[ordem[i],ordem[j]]=[ordem[j],ordem[i]]}
itens.forEach((e,i)=>{const o=ordem[i];
  const cx=o%14,cy=Math.floor(o/14)%10,cz=Math.floor(o/140);e.cubo=new Vector3((cx-6.5)*.42,(4.5-cy)*-.42,(4.5-cz)*.42);e.corCubo=faixa((cx/13*.7+cy/9*.3),new Color());
  e.fx=o%48;e.fz=Math.floor(o/48);e.corCampo=faixa(e.fx/47,new Color());
});

// O que cada tela mostra, bloco a bloco: devolve cor e altura do relevo
const barra=(b,t)=>3+6.4*(.5+.5*Math.sin(t*.55+b*1.35))*(.55+.45*Math.sin(b*2.1+t*.21));
function telaMon(x,y,t,s){
  if(x<7){if(y>=2&&y<=3&&x>1&&x<5)return s.cor=K.branco,.12;
    const i=(y-7)/3;if(i>=0&&i<4&&Number.isInteger(i)&&x>0&&x<6){const at=Math.floor(t/2.6)%4===i;s.cor=at?K.sol:K.menu;return at?.2:.1}
    return s.cor=K.tinta,.06}
  if(y===1&&x>8&&x<18)return s.cor=K.grafite,.1;
  if(y>=1&&y<=2&&x>=36&&x<=37)return s.cor=K.coral,.16;
  if(y>=5&&y<=9){const k=(x-9)/10;const i=Math.floor(k);if(i>=0&&i<3&&(x-9)%10<9){
    s.cor=y===6&&(x-9)%10>0&&(x-9)%10<5+i?K.branco:[K.coral,K.sol,K.ceu][i];return .2+.07*Math.sin(t*1.1+i*1.4)+(y===6&&(x-9)%10>0&&(x-9)%10<5+i?.05:0)}}
  if(y>=12&&y<=22){const b=Math.floor((x-9)/3);if(x>=9&&b<10&&(x-9)%3<2){const h=barra(b,t),n=22-y;if(n<h){const f=lim(h-n);s.cor=b===Math.floor(t/1.3)%10?K.coral:K.azul;return .06+.34*f}}
    if(y===22&&x>8&&x<39)return s.cor=K.cinza,.07}
  return s.cor=K.branco,.06}
function telaFon(x,y,t,s){
  if(y<4){if(y===2&&x>0&&x<7)return s.cor=K.branco,.14;return s.cor=K.azul,.09}
  if(y>=6&&y<=11&&x>0&&x<13){const l=(y===8&&x>1&&x<8)||(y===10&&x>1&&x<6);s.cor=l?K.branco:K.sol;return(l?.24:.19)+.03*Math.sin(t*1.2)}
  const i=Math.floor((y-14)/3);if(y>=14&&i<3&&(y-14)%3<2){
    const passo=lim(Math.sin(t*.8-i*.9)*3);
    if(x>0&&x<3)return s.cor=[K.coral,K.ceu,K.tinta][i],.14;
    if((y-14)%3===0&&x>3&&x<11-i)return s.cor=K.grafite,.1;
    if(x>=12&&x<13)return s.cor=passo>.5?K.azul:K.cinza,.08+.1*passo}
  if(y>=24&&y<=25&&x>1&&x<12){const b=Math.pow(Math.max(0,Math.sin(t*1.25)),18);s.cor=b>.4?K.coral:K.azul;return .26-.16*b}
  return s.cor=K.branco,.06}

// Passos da câmera, um por seção: alvo, giro, altura, distância e quanto a cena sai do centro
const FP=fone.position.clone(),MP=monitor.position.clone();
const PASSOS=[ // m: quanto a câmera recua a mais na tela em pé
  {a:[1.15,-.3,0],g:-.16,e:.1,d:22.5,o:1.2,m:1.72},
  {a:[3.75,-.97,2.1],g:-.5,e:.1,d:10.6,o:.95,m:1.65},
  {a:[-.2,-.35,0],g:.42,e:.13,d:19.5,o:1.2,m:1.66},
  {a:[0,-.1,0],g:.75,e:.42,d:18,o:1.1,m:1.6},
  {a:[0,1.3,-3],g:0,e:.2,d:19,o:0,m:1.15}];
const secoes=[...document.querySelectorAll("[data-passo]")];
let passo=0,alvo=0,tempo=0,entrada=calmo.matches?1:0,parado=calmo.matches,ult=0,px=0,py=0,gx=0,gy=0,vivo=false;
const raio=new Raycaster(),pos2={x:9,y:9},planoLocal=new Plane(),aux=new Vector3(),dedo=[new Vector3(99,99,0),new Vector3(99,99,0)];
const obj=new Object3D(),P=new Vector3(),Q=new Quaternion(),Q0=new Quaternion(),S=new Vector3(),S2=new Vector3(),M=new Matrix4(),saida={cor:null},qd=[new Quaternion(),new Quaternion()];

function medeRolagem(){
  const meio=innerHeight*.5,cs=secoes.map(s=>{const b=s.getBoundingClientRect();return b.top+Math.min(b.height,innerHeight)*.5});
  let i=0;while(i<cs.length-2&&cs[i+1]<meio)i++;
  alvo=i+lim((meio-cs[i])/(cs[i+1]-cs[i]));
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-4)alvo=cs.length-1;
}
function tamanho(){
  const w=innerWidth,h=tela.clientHeight||innerHeight;r.setPixelRatio(Math.min(devicePixelRatio||1,movel?1.75:2));r.setSize(w,h,false);cam.aspect=w/h;
}
function camera(){
  const i=Math.min(PASSOS.length-2,Math.floor(passo)),k=suave(passo-i),a=PASSOS[i],b=PASSOS[i+1],v=n=>mist(a[n],b[n],k);
  const w=innerWidth,h=tela.clientHeight||innerHeight,em=w/h<.95,o=v("o");
  const d=v("d")*(em?v("m")*lim(.46/cam.aspect,.62,1.2):lim(1.6/cam.aspect,1,1.5)),g=v("g")+gx*.22+Math.sin(tempo*.22)*.05,e=v("e")-gy*.1;
  aux.set(mist(a.a[0],b.a[0],k),mist(a.a[1],b.a[1],k),mist(a.a[2],b.a[2],k));
  cam.position.set(aux.x+Math.sin(g)*Math.cos(e)*d,Math.max(CHAO+.4,aux.y+Math.sin(e)*d),aux.z+Math.cos(g)*Math.cos(e)*d);
  cam.lookAt(aux);
  cam.setViewOffset(w,h,em?0:-w*.215*o,em?-h*.19*lim(o):0,w,h);cam.updateMatrixWorld();
}
function blocos(){
  const ab=lim(passo-2),bc=lim(passo-3),corpo=1-suave(lim(ab*2.6));
  const so1=suave(lim(1-Math.abs(passo-1))),so2=suave(lim(passo-1));
  monitor.position.set(mist(MP.x,7.4,so1),mist(MP.y,MP.y,so1),mist(0,-8.5,so1));
  fone.position.set(mist(FP.x,11.5,so2),FP.y,mist(FP.z,-2,so2));
  for(const g of [monitor,fone]){g.scale.setScalar(Math.max(.0001,corpo*mist(.6,1,suave(lim(entrada*1.5)))));g.visible=corpo>.01;g.updateMatrixWorld();}
  monitor.getWorldQuaternion(qd[0]);fone.getWorldQuaternion(qd[1]);
  const gira=tempo*.12;Q0.setFromAxisAngle(aux.set(0,1,0),gira*(1-bc));
  for(let i=0;i<N;i++){
    const e=itens[i],dev=e.a?fone:monitor,d=e.d;
    let z=e.a?telaFon(e.x,e.y,tempo,saida):telaMon(e.x,e.y,tempo,saida);
    const q=dedo[e.a],dist=Math.hypot(e.lx-q.x,e.ly-q.y);
    e.toque+=((dist<.75?(1-dist/.75)*(e.a?.22:.34):0)-e.toque)*.14;
    e.z+=(z+e.toque-e.z)*(parado?1:.16);
    P.set(e.lx,e.ly,e.z/2).applyQuaternion(qd[e.a]).add(dev.position);Q.copy(qd[e.a]);S.set(d.p*.965,d.p*.965,e.z);
    e.cor.lerp(saida.cor,parado?1:.3);obj.position.copy(P);
    const cor=COR.copy(e.cor);
    if(entrada<1){const k=suave(lim(entrada*1.7-e.atraso*.7));P.lerpVectors(e.entra,P,k);Q.slerpQuaternions(e.giro,Q,k);S.multiplyScalar(mist(.2,1,k))}
    if(ab>0){
      const k=suave(lim(ab*1.5-e.atraso*.5)),m=Math.sin(Math.PI*k);
      aux.copy(e.cubo).applyQuaternion(Q0);P.lerp(aux,k).addScaledVector(e.solto,m*8.5);
      Q.slerp(Q0,k);if(m>.001)Q.slerp(e.giro,m*.8);
      S.lerp(S2.setScalar(.385),k);cor.lerp(e.corCubo,k);
      if(bc>0){
        const c=suave(lim(bc*1.5-e.atraso*.5)),n=Math.sin(Math.PI*c),x=(e.fx-23.5)*.62,w=3.5-e.fz*.62;
        const h=.35+.95*(1+Math.sin(x*.42+tempo*.7)*Math.cos(w*.5-tempo*.45))+.5*(1+Math.sin(x*.9-tempo*.5+w));
        aux.set(x,CHAO+h/2,w);P.lerp(aux,c).addScaledVector(e.solto,n*4);Q.slerp(QI,c);S.lerp(S2.set(.56,h,.56),c);cor.lerp(e.corCampo,c)}
    }
    M.compose(P,Q,S);bloco.setMatrixAt(i,M);bloco.setColorAt(i,cor);
  }
  bloco.instanceMatrix.needsUpdate=true;bloco.instanceColor.needsUpdate=true;
}
const COR=new Color(),QI=new Quaternion();
function ponta(){
  raio.setFromCamera(pos2,cam);
  [monitor,fone].forEach((g,i)=>{const n=new Vector3(0,0,1).applyQuaternion(g.quaternion);planoLocal.setFromNormalAndCoplanarPoint(n,g.position);const h=raio.ray.intersectPlane(planoLocal,aux);if(h&&g.visible&&g.scale.x>.5)dedo[i].copy(g.worldToLocal(h));else dedo[i].set(99,99,0)});
}
function quadro(ms){
  requestAnimationFrame(quadro);
  if(document.hidden)return;
  const dt=Math.min(.05,(ms-ult)/1000||0);ult=ms;
  const mexe=Math.abs(alvo-passo)>.0005;
  if(parado&&!mexe&&vivo)return;
  if(parado){passo=alvo;entrada=1}else{tempo+=dt;entrada=Math.min(1,entrada+dt/2.4);passo+=(alvo-passo)*(1-Math.exp(-dt*5));gx+=(px-gx)*(1-Math.exp(-dt*4));gy+=(py-gy)*(1-Math.exp(-dt*4))}
  camera();if(!parado&&!movel)ponta();blocos();r.render(cena,cam);vivo=true;tela.dataset.pronta="1";
}
const refaz=()=>{vivo=false};
addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;pos2.x=e.clientX/innerWidth*2-1;pos2.y=1-e.clientY/innerHeight*2;px=pos2.x;py=pos2.y},{passive:true});
addEventListener("scroll",medeRolagem,{passive:true});
let larg=0;addEventListener("resize",()=>{tamanho();medeRolagem();refaz()});
const rotulo=()=>{botao.textContent=parado?"Continuar animação":"Pausar animação"};
botao.addEventListener("click",()=>{parado=!parado;rotulo();refaz()});
calmo.addEventListener("change",()=>{parado=calmo.matches;rotulo();refaz()});
rotulo();tamanho();medeRolagem();passo=alvo;requestAnimationFrame(quadro);
}
