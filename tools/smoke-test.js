const fs=require('fs'),vm=require('vm');
const handlers={},rafs=[];
const gradient={addColorStop(){}};
const ctxStub=new Proxy({}, {get:(t,k)=>(k==='createLinearGradient'||k==='createRadialGradient')?()=>gradient:(typeof t[k]!=='undefined'?t[k]:()=>{}),set:(t,k,v)=>{t[k]=v;return true;}});
const canvas={style:{},getContext:()=>ctxStub,width:0,height:0};
const sb={getBoundingClientRect:()=>({top:776,left:0,width:1400,height:24})};
const store={};
const doc={body:{className:'vscode-dark',appendChild(){}},head:{appendChild(){}},hidden:false,hasFocus:()=>false,currentScript:{getAttribute:()=>'x'},
 querySelector:(q)=>q==='.part.statusbar'?sb:(q==='.monaco-workbench'?{}:null),createElement:(t)=>t==='canvas'?canvas:{remove(){},set src(v){throw new TypeError('Trusted Types: VS Code bloquea script.src');}},documentElement:{addEventListener(){}}};
const ctl={on:true,n:100,wind:2,acc:true,men:true,lights:'siempre',cmd:'',cmdSeq:0};
const win={innerWidth:1400,innerHeight:800,devicePixelRatio:2,matchMedia:()=>({matches:false}),addEventListener:(e,f)=>{(handlers[e]=handlers[e]||[]).push(f);},
 localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v;}}};
const sandbox=Object.assign(win,{document:doc,fetch:()=>Promise.resolve({json:()=>Promise.resolve(Object.assign({},ctl))}),performance,Math,Date,JSON,Float32Array,setTimeout,setInterval,console,requestAnimationFrame:f=>rafs.push(f)});
sandbox.window=sandbox;
vm.createContext(sandbox);
let src=fs.readFileSync(require('path').join(__dirname,'..','media','snow.js'),'utf8').replace('boot();\n})();','boot();window.__dbg=function(){return {pine:pine,men:men,L:L,puffs:puffs,bulbs:BULBS,shots:shots};};\n})();');
vm.runInContext(src,sandbox);
let t=1000;const run=n=>{for(let i=0;i<n;i++){t+=34;rafs.splice(0).forEach(f=>f(t));}};
const fire=(e,o={})=>(handlers[e]||[]).forEach(f=>f(Object.assign({preventDefault(){},stopPropagation(){},button:0,altKey:true},o)));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const d=()=>sandbox.__dbg();
const check=(c,m)=>{console.log((c?'OK  ':'FAIL')+' '+m);if(!c)process.exitCode=1;};
(async()=>{
  await sleep(100); run(900);
  const L=d().L,hs=Array.from(L.h);
  check(Math.max(...hs)-Math.min(...hs)>1.0,'pile irregular (rango '+(Math.max(...hs)-Math.min(...hs)).toFixed(2)+'px)');
  const Y=L.y-5;
  // doble clic en nieve vacía -> brote
  fire('pointermove',{clientX:500,clientY:Y});
  fire('pointerdown',{clientX:500,clientY:Y});run(2);fire('pointerup');run(2);
  check(d().men.length===0,'clic simple no deja bola');
  fire('pointerdown',{clientX:500,clientY:Y});run(2);fire('pointerup');run(3);
  check(d().pine&&d().pine.st==='sprout','doble clic crea brote');
  // doble clic en otro lugar -> no crea segundo (ya hay)
  const p0=d().pine;
  fire('pointerdown',{clientX:900,clientY:Y});fire('pointerup');fire('pointerdown',{clientX:900,clientY:Y});fire('pointerup');run(2);
  check(d().pine===p0,'solo un pino a la vez');
  // doble clic en brote -> crece
  await sleep(400);
  fire('pointerdown',{clientX:500,clientY:Y});fire('pointerup');fire('pointerdown',{clientX:500,clientY:Y});fire('pointerup');run(3);
  check(d().pine.st==='grow','doble clic en brote lo hace crecer');
  run(80);check(d().pine.st==='pine','termina de crecer');
  // 5 clics lo tumban
  await sleep(400);
  for(let i=0;i<5&&d().pine&&d().pine.st==='pine';i++){fire('pointerdown',{clientX:500,clientY:L.y-20});fire('pointerup');run(3);await sleep(5);}
  check(d().pine&&d().pine.st==='dis','con 4-5 clics se deshace');
  run(80);
  check(d().pine===null,'el pino se deshace y desaparece');
  await sleep(1600);run(5);
  check(d().pine&&d().pine.st==='sprout'&&Math.abs(d().pine.x-500)>=0,'sale otro brote aleatorio (x='+Math.round(d().pine.x)+')');
  // bolas y muñeco
  await sleep(400);
  fire('pointermove',{clientX:200,clientY:Y});fire('pointerdown',{clientX:200,clientY:Y});run(40);await sleep(260);fire('pointerup');run(20);
  fire('pointermove',{clientX:300,clientY:Y});fire('pointerdown',{clientX:300,clientY:Y});run(60);await sleep(260);fire('pointerup');run(20);
  check(d().men.length===2,'dos bolas creadas');
  await sleep(400);fire('pointermove',{clientX:300,clientY:L.y-10});
  fire('pointerdown',{clientX:300,clientY:L.y-10});fire('pointermove',{clientX:200,clientY:L.y-30});run(2);fire('pointerup');run(3);
  console.log(JSON.stringify(d().men.map(m=>({x:Math.round(m.x),y:Math.round(m.y),r:+m.r.toFixed(1),st:m.st,dis:m.dis}))),'L.y',d().L.y);
  check(d().men.some(m=>m.hd),'apilar forma muñeco');
  // doble clic en muñeco -> se deshace
  await sleep(450);
  const b=d().men.find(m=>m.hd);
  fire('pointerdown',{clientX:b.x,clientY:b.y});fire('pointerup');run(3);
  check(b.wob>0&&!(b.dis>0),'un clic solo lo menea un poco');
  await sleep(900);run(20);
  fire('pointerdown',{clientX:b.x,clientY:b.y});fire('pointerup');run(3);
  check(b.dis>0,'el segundo clic (sin prisa) lo sacude para deshacerlo');
  run(40);
  check(d().men.length===0,'el muñeco se deshace');
  // Alt + clic fuera de la franja lanza una bolita
  await sleep(400);const pb=d().puffs.length;
  fire('pointermove',{clientX:700,clientY:300});fire('pointerdown',{clientX:700,clientY:300});fire('pointerup');run(2);
  check(d().shots.length===1,'Alt+clic fuera de la franja lanza una bolita');
  run(120);check(d().shots.length===0,'la bolita cae y se deshace');
  fire('pointerdown',{clientX:700,clientY:300,altKey:false});fire('pointerup');run(2);
  check(d().shots.length===0,'sin Alt no lanza nada');
  // con munecos apagado, lanzarBolas sigue funcionando
  ctl.men=false;await sleep(1700);
  fire('pointerdown',{clientX:700,clientY:300});fire('pointerup');run(2);
  check(d().shots.length===1&&d().men.length===0,'los ajustes llegan en vivo y las bolitas no dependen de munecos');
  run(120);ctl.men=true;
  // oculta (minimizada) sí se detiene; sin foco no (todo este archivo corre sin foco)
  fire('pointerdown',{clientX:700,clientY:300});fire('pointerup');run(1);
  doc.hidden=true;const sy=d().shots[0].y;run(5);const quieta=d().shots[0].y===sy;doc.hidden=false;run(5);
  check(quieta&&d().shots[0].y!==sy,'se detiene solo si la ventana está oculta');run(120);
  // las bombillas se columpian al pasar el mouse
  let moved=0;
  for(let yy=10;yy<=180;yy+=8){for(let xx=1120;xx<=1400;xx+=10){fire('pointermove',{clientX:xx,clientY:yy});run(1);moved=Math.max(moved,...d().bulbs.map(b=>Math.abs(b.a)));}}
  check(moved>0.25&&moved<0.95,'las bombillas se columpian con el mouse (ángulo máx '+moved.toFixed(2)+' rad)');
  fire('pointermove',{clientX:300,clientY:300});run(260);check(Math.max(...d().bulbs.map(b=>Math.abs(b.a)))<0.02,'y se van calmando solas');
  console.log('FIN');process.exit(process.exitCode||0);
})();
