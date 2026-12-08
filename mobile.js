(()=>{"use strict";
const $=id=>document.getElementById(id),canvas=$("game"),controls=$("controls"),status=$("status"),splash=$("splash"),play=$("play");
let bridgeReady=false;let u=null,touch=matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0,mode="foot",track=false,retry=false,ready=false,gas=false,rev=false,move=[0,0],fire=false,aiming=false,pressed=new Map(),sticks=[];
const cfg=window.pkConfig;
function send(method,value){if(u)u.SendMessage("MobileControls",method,String(value))}
function key(k,on){send("Key",k+":"+(on?1:0))}
function fireState(on){if(on!==fire){fire=on;send("FireButton",on?"1":"0")}}
function pushMove(){send("MoveStick",move[0].toFixed(3)+","+((gas?1:0)-(rev?1:0)||move[1]).toFixed(3))}
function show(id,on){$(id).hidden=!on}
function reset(){move=[0,0];gas=rev=aiming=false;fire=false;for(const b of document.querySelectorAll(".pressed"))b.classList.remove("pressed");pressed.clear();sticks.forEach(s=>s.clear());send("ResetInputs","")}
function setTouch(on){touch=on;controls.hidden=!ready||!on;$("touchToggle").hidden=!ready||on;send("EnableTouch",on?"1":"0");window.palmettoMode(mode+(track?"|track":"")+(retry?"|retry":""))}
window.palmettoReady=()=>{bridgeReady=true;if(u&&ready)setTouch(touch);};
window.palmettoMode=raw=>{let [m,...flags]=raw.split("|");let t=flags.includes("track"),r=flags.includes("retry");if(m!==mode||t!==track)reset();mode=m;track=t;retry=r;window.pkMode=mode;let paused=m==="map"||m==="pause",foot=m==="foot"||m==="swim"||m==="golf",air=m==="air"||m==="cargo";
document.querySelector(".left").hidden=paused;document.querySelector(".right").hidden=paused;
show("pauseTools",m==="pause");document.querySelectorAll("#pauseTools [data-key]").forEach(b=>{if(b.dataset.key!=="F4")b.hidden=!track});$("pause").hidden=m==="map";$("pause").textContent=paused?"RESUME":"PAUSE";$("map").textContent=m==="map"?"CLOSE":"MAP";$("map").hidden=m==="pause";
show("sprint",foot);show("prev",m==="foot");show("next",m==="foot");show("aim",m==="foot"||m==="golf"||m==="tank");show("drive",!foot&&!paused);show("brake",!foot&&!paused&&m!=="boat");show("descend",air);show("horn",m==="car"||m==="boat"||m==="tank");show("siren",m==="rescue");show("lights",m==="rescue"||m==="car"||m==="air");show("recover",false);show("putt",m==="golf");show("retry",!paused&&retry);
$("enter").textContent=foot?"ENTER":"EXIT";$("interact").textContent=m==="cargo"?"DROP":m==="golf"?"LEAVE":"INTERACT";$("brake").textContent=air?"UP":"BRAKE";$("gas").textContent=air?"THROTTLE":"GAS";$("rev").textContent=air?"SLOW":"REV";$("leftLabel").textContent=foot?"MOVE":"STEER";$("aimLabel").textContent=m==="golf"?"AIM":"AIM / FIRE";$("track").textContent=track?"RETURN TO TOWN":"HANDLING TRACK";
};
function button(el,down,up){
el.addEventListener("pointerdown",e=>{if(!ready||pressed.has(el))return;e.preventDefault();e.stopPropagation();pressed.set(el,e.pointerId);el.setPointerCapture(e.pointerId);el.classList.add("pressed");down()});
const end=e=>{if(pressed.get(el)!==e.pointerId)return;pressed.delete(el);el.classList.remove("pressed");up()};
el.addEventListener("pointerup",end);el.addEventListener("pointercancel",end);el.addEventListener("lostpointercapture",end);
}
for(const el of document.querySelectorAll("[data-key]")){const k=el.dataset.key;button(el,()=>key(k,true),()=>key(k,false))}
button($("gas"),()=>{gas=true;pushMove()},()=>{gas=false;pushMove()});
button($("rev"),()=>{rev=true;pushMove()},()=>{rev=false;pushMove()});
button($("putt"),()=>fireState(true),()=>fireState(false));
function stick(el,on,release){
let id=null,knob=el.querySelector(".knob");function clear(){id=null;knob.style.transform="translate(0,0)"}
function calc(e){const r=el.getBoundingClientRect(),radius=r.width*.32;let x=(e.clientX-r.left-r.width/2)/radius,y=(r.top+r.height/2-e.clientY)/radius;let len=Math.hypot(x,y);if(len>1){x/=len;y/=len}if(Math.hypot(x,y)<.10)x=y=0;knob.style.transform="translate("+x*radius+"px,"+(-y*radius)+"px)";on(x,y)}
el.addEventListener("pointerdown",e=>{if(id!==null||!ready)return;e.preventDefault();e.stopPropagation();id=e.pointerId;el.setPointerCapture(id);calc(e)});
el.addEventListener("pointermove",e=>{if(e.pointerId===id){e.preventDefault();calc(e)}});
const end=e=>{if(e.pointerId!==id)return;clear();release()};
el.addEventListener("pointerup",end);el.addEventListener("pointercancel",end);el.addEventListener("lostpointercapture",end);sticks.push({clear});
}
stick($("move"),(x,y)=>{move=[x,y];pushMove()},()=>{move=[0,0];pushMove()});
stick($("aim"),(x,y)=>{send("AimStick",x.toFixed(3)+","+y.toFixed(3));aiming=Math.hypot(x,y)>.20;if(mode==="foot"||mode==="tank")fireState(aiming)},()=>{send("AimStick","0,0");if(mode!=="golf")fireState(false)});
canvas.addEventListener("pointerdown",e=>{if(!ready||!touch||mode==="pause"||mode==="map")return;const r=canvas.getBoundingClientRect();send("SetAim",((e.clientX-r.left)/r.width).toFixed(4)+","+((r.bottom-e.clientY)/r.height).toFixed(4))});
document.addEventListener("visibilitychange",()=>{if(document.hidden)reset()});window.addEventListener("blur",reset);window.addEventListener("pagehide",reset);window.addEventListener("orientationchange",reset);document.addEventListener("contextmenu",e=>e.preventDefault());document.addEventListener("gesturestart",e=>e.preventDefault());
$("touchToggle").addEventListener("click",()=>setTouch(true));
let loading=false;
async function start(){if(loading)return;loading=true;play.hidden=true;status.textContent="Loading the island…";$("hint").textContent="Loading 12 MB on your first visit.";
try{if(!document.createElement("canvas").getContext("webgl2"))throw new Error("WebGL 2 is not available in this browser. Open this page in Safari.");
const loader=document.createElement("script");loader.src=cfg.loader;await new Promise((resolve,reject)=>{loader.onload=resolve;loader.onerror=()=>reject(new Error("Could not load game engine."));document.head.appendChild(loader)});
u=await createUnityInstance(canvas,{...cfg,devicePixelRatio:Math.min(window.devicePixelRatio||1,1.5),matchWebGLToCanvasSize:true,showBanner:(message,type)=>{if(type==="error")status.textContent=message;else console.warn(message)}},p=>{status.textContent="Loading the island… "+Math.round(p*100)+"%";$("progress").firstElementChild.style.width=Math.round(p*100)+"%"});
const deadline=performance.now()+25000;
while(!bridgeReady&&performance.now()<deadline)await new Promise(r=>setTimeout(r,100));
if(!bridgeReady)throw new Error("The island could not start. Tap retry to reload it.");
ready=true;setTouch(touch);splash.hidden=true;canvas.focus();window.pkUnity=u;window.pkLoaded=true;if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(console.warn);
}catch(e){console.error(e);loading=false;status.textContent=String(e.message||e);play.hidden=false;play.textContent="RETRY";play.onclick=()=>location.reload();$("hint").textContent="If Safari ran out of memory, close other tabs and retry.";}
}
play.addEventListener("click",start);window.palmettoStart=start;window.pkTouchTest=()=>setTouch(true);window.palmettoMode("foot");
if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(console.warn);
})();
