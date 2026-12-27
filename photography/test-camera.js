(function(){
"use strict";
var root=document.getElementById("testCamera"); if(!root) return;
var AP=[1.8,2,2.8,3.5,4,4.5,5.6,6.3,8,9,11,13,16,18,22];
var SH=[30,15,8,4,2,1,0.5,0.25,1/8,1/15,1/30,1/60,1/125,1/250,1/500,1/1000,1/2000,1/4000];
var ISO=[100,200,400,800,1600,3200,6400,12800];
var SCENES={
 day:{name:"Bright day",ev:15,sky:["#7ec3f5","#dff2ff"],sun:"#ffd94d",sunX:.82,sunY:.16,ground:"#6f9e57",far:"#5b7a99",near:"#3f6b3a",build:"#8aa3b8"},
 golden:{name:"Golden hour",ev:11,sky:["#f7a54d","#ffe3b3"],sun:"#ffdf7e",sunX:.78,sunY:.42,ground:"#7a7a44",far:"#8a5f6b",near:"#4c5a35",build:"#9b7a72"},
 indoor:{name:"Indoor dim",ev:7,sky:["#cbb79b","#e8dcc6"],sun:"#fff2c4",sunX:.85,sunY:.2,ground:"#8a6f52",far:"#a68d6d",near:"#6e5638",build:"#b39a78"},
 night:{name:"Night street",ev:5,sky:["#0b1633","#23365e"],sun:"#f4f1de",sunX:.84,sunY:.15,ground:"#2c3444",far:"#1c2740",near:"#141c2c",build:"#2a3752"}
};
var WB={daylight:{name:"Daylight",cast:"rgba(0,0,0,0)"},cloudy:{name:"Cloudy",cast:"rgba(255,150,40,0.14)"},shade:{name:"Shade",cast:"rgba(255,110,20,0.22)"},tungsten:{name:"Tungsten",cast:"rgba(70,130,255,0.20)"}};
var S={mode:"Av",scene:"day",ap:6,sh:12,iso:0,ec:0,wb:"daylight",drive:"single",flash:false,af:4};
var eff={ap:6,sh:12,iso:0,diff:0,note:""};
var gallery=[];
function fmtSh(v){return v>=1?(v+"s"):("1/"+Math.round(1/v));}
function evSettings(ap,sh,iso){return Math.log2((ap*ap)/sh)-Math.log2(iso/100);}
function nearestSh(target){var best=0,bd=1e9;SH.forEach(function(v,i){var d=Math.abs(Math.log2(v/target));if(d<bd){bd=d;best=i;}});return best;}
function nearestAp(target){var best=0,bd=1e9;AP.forEach(function(v,i){var d=Math.abs(Math.log2(v/target));if(d<bd){bd=d;best=i;}});return best;}
function solve(){
 var scene=SCENES[S.scene], target=scene.ev-S.ec; // settings EV needed (EC+ = brighter photo = lower settings EV)
 eff.note="";
 if(S.mode==="M"){eff.ap=S.ap;eff.sh=S.sh;eff.iso=S.iso;}
 else if(S.mode==="Av"){eff.ap=S.ap;eff.iso=S.iso;
   var t=(AP[eff.ap]*AP[eff.ap])/Math.pow(2,target+Math.log2(ISO[eff.iso]/100));
   eff.sh=nearestSh(t); if(t>30)eff.note="Camera hit its slowest shutter (30s). Raise ISO or open aperture.";
   if(t<1/4000)eff.note="Camera hit its fastest shutter (1/4000). Lower ISO or close aperture.";}
 else if(S.mode==="Tv"){eff.sh=S.sh;eff.iso=S.iso;
   var n=Math.sqrt(SH[eff.sh]*Math.pow(2,target+Math.log2(ISO[eff.iso]/100)));
   eff.ap=nearestAp(n); if(n<AP[0])eff.note="Lens cannot open wider. Raise ISO or slow the shutter.";
   if(n>AP[AP.length-1])eff.note="Lens cannot close more. Lower ISO or speed the shutter.";}
 else if(S.mode==="P"){eff.iso=S.iso;eff.ap=6;
   var t2=(AP[eff.ap]*AP[eff.ap])/Math.pow(2,target+Math.log2(ISO[eff.iso]/100));
   if(t2>1/60){eff.ap=3;t2=(AP[eff.ap]*AP[eff.ap])/Math.pow(2,target+Math.log2(ISO[eff.iso]/100));}
   if(t2<1/500){eff.ap=9;t2=(AP[eff.ap]*AP[eff.ap])/Math.pow(2,target+Math.log2(ISO[eff.iso]/100));}
   eff.sh=nearestSh(t2);}
 else{ // Auto: camera picks all, ISO auto up to 3200
   eff.ap=6;eff.iso=0;
   for(var i=0;i<ISO.length&&ISO[i]<=3200;i++){eff.iso=i;
     var t3=(AP[eff.ap]*AP[eff.ap])/Math.pow(2,target+Math.log2(ISO[i]/100));
     if(t3<=1/125)break;}
   if(t3>1/60){eff.ap=3;t3=(AP[eff.ap]*AP[eff.ap])/Math.pow(2,target+Math.log2(ISO[eff.iso]/100));}
   eff.sh=nearestSh(t3);
   eff.note="Auto: the camera chose everything. Switch to Av, Tv or M to take control.";}
 eff.diff=scene.ev-evSettings(AP[eff.ap],SH[eff.sh],ISO[eff.iso]); // + = too bright
}
function blurFor(apVal){return Math.max(0,(Math.log2(22/apVal)/Math.log2(22/1.8))*11);}
function draw(ctx,W,H,time,forCapture){
 var sc=SCENES[S.scene], ap=AP[eff.ap], sh=SH[eff.sh], iso=ISO[eff.iso];
 var diff=Math.max(-4,Math.min(4,eff.diff));
 var bright=Math.pow(2,diff*0.55);
 var focusZone=S.af%3===0?"person":(S.af%3===2?"runner":"bg"); // left col person, mid bg, right runner
 if(S.af<3)focusZone="bg";
 var dof=blurFor(ap);
 var blurBg=focusZone==="bg"?0:dof, blurPerson=focusZone==="person"?0:Math.min(9,dof*0.9+ (focusZone==="bg"?2:0)), blurRunner=focusZone==="runner"?0:Math.min(7,dof*0.6);
 var shake=sh>1/60?Math.min(4,(Math.log2(sh*60))*1.2):0;
 function layer(blur,fn){var c=document.createElement("canvas");c.width=W;c.height=H;var x=c.getContext("2d");fn(x);
   ctx.save();ctx.filter="brightness("+bright+")"+(blur>0.3?" blur("+blur+"px)":"");ctx.drawImage(c,0,0);ctx.restore();}
 // background
 layer(blurBg,function(x){
   var g=x.createLinearGradient(0,0,0,H*0.72);g.addColorStop(0,sc.sky[0]);g.addColorStop(1,sc.sky[1]);
   x.fillStyle=g;x.fillRect(0,0,W,H);
   if(S.scene==="night"){x.fillStyle="#fff";for(var i=0;i<70;i++){x.globalAlpha=0.4+((i*37)%60)/100;x.fillRect((i*53)%W,(i*29)%(H*0.45),2,2);}x.globalAlpha=1;}
   x.fillStyle=sc.sun;x.beginPath();x.arc(W*sc.sunX,H*sc.sunY,S.scene==="night"?W*0.028:W*0.045,0,7);x.fill();
   if(S.scene==="indoor"){x.fillStyle="#fff6da";x.fillRect(W*0.68,H*0.1,W*0.24,H*0.42);x.strokeStyle="#7a6248";x.lineWidth=6;x.strokeRect(W*0.68,H*0.1,W*0.24,H*0.42);
     x.beginPath();x.moveTo(W*0.8,H*0.1);x.lineTo(W*0.8,H*0.52);x.stroke();
     x.fillStyle="#5a4632";x.fillRect(W*0.06,H*0.18,W*0.2,H*0.3);x.fillStyle="#d9c9a8";x.fillRect(W*0.085,H*0.205,W*0.15,H*0.25);}
   else{ // mountains + buildings + trees
     x.fillStyle=sc.far;x.beginPath();x.moveTo(0,H*0.72);x.lineTo(W*0.28,H*0.3);x.lineTo(W*0.52,H*0.72);x.closePath();x.fill();
     x.beginPath();x.moveTo(W*0.34,H*0.72);x.lineTo(W*0.62,H*0.36);x.lineTo(W*0.88,H*0.72);x.closePath();x.fill();
     x.fillStyle=sc.build;[[0.6,0.42,0.09],[0.71,0.5,0.07],[0.9,0.46,0.08]].forEach(function(b){x.fillRect(W*b[0],H*b[1],W*b[2],H*(0.72-b[1]));
       x.fillStyle=S.scene==="night"?"#ffd94d":"rgba(255,255,255,.55)";
       for(var r=0;r<4;r++)for(var col=0;col<2;col++)x.fillRect(W*b[0]+6+col*W*0.03,H*b[1]+8+r*H*0.055,W*0.016,H*0.03);
       x.fillStyle=sc.build;});
     x.fillStyle=sc.near;[0.45,0.55,0.97].forEach(function(tx){x.beginPath();x.arc(W*tx,H*0.62,W*0.035,0,7);x.fill();x.fillRect(W*tx-3,H*0.62,6,H*0.1);});
   }
   x.fillStyle=sc.ground;x.fillRect(0,H*0.72,W,H*0.28);
   if(S.scene==="night"){x.fillStyle="#ffd94d";x.beginPath();x.arc(W*0.55,H*0.4,7,0,7);x.fill();
     var lg=x.createRadialGradient(W*0.55,H*0.4,4,W*0.55,H*0.4,W*0.16);lg.addColorStop(0,"rgba(255,217,77,.5)");lg.addColorStop(1,"rgba(255,217,77,0)");x.fillStyle=lg;x.fillRect(0,0,W,H);
     x.fillStyle="#111";x.fillRect(W*0.55-2,H*0.4,4,H*0.32);}
 });
 // runner (moving element) with motion blur ghosts
 var speed=0.00009, pos=((time*speed)%1.3)-0.15, rx=W*(0.35+pos*0.55), ry=H*0.78, rs=H/640;
 var ghosts=sh<=1/250?1:Math.min(14,Math.round(Math.log2(sh*250)*3)+2);
 layer(blurRunner,function(x){
   for(var gi=ghosts-1;gi>=0;gi--){x.save();x.globalAlpha=gi===0?1:0.16;
     drawRunner(x,rx-gi*Math.min(46,sh*900)*rs*2,ry,rs,time);x.restore();}
 });
 // person foreground
 layer(blurPerson+shake,function(x){drawPerson(x,W*0.2,H*0.98,H*0.62);});
 // flash: brighten foreground subject area
 if(S.flash){var fg=ctx.createRadialGradient(W*0.2,H*0.62,10,W*0.2,H*0.62,W*0.42);
   fg.addColorStop(0,"rgba(255,255,240,0.55)");fg.addColorStop(1,"rgba(255,255,240,0)");
   ctx.fillStyle=fg;ctx.fillRect(0,0,W,H);}
 // white balance cast
 ctx.fillStyle=WB[S.wb].cast;ctx.fillRect(0,0,W,H);
 // ISO grain
 var grain=Math.max(0,(Math.log2(iso/100))/7);
 if(grain>0.02){var n=Math.round(grain*5200*(W/960));
   for(var i2=0;i2<n;i2++){ctx.fillStyle=Math.random()>0.5?"rgba(255,255,255,"+(0.25*grain)+")":"rgba(0,0,0,"+(0.3*grain)+")";
     ctx.fillRect(Math.random()*W,Math.random()*H,1.6,1.6);}}
 // vignette when very dark/bright handled by brightness; add frame label on capture
 if(forCapture){ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillRect(0,H-34,W,34);ctx.fillStyle="#fff";ctx.font="600 17px system-ui";
   ctx.fillText(S.mode+"  f/"+ap+"  "+fmtSh(sh)+"  ISO "+iso+"  WB "+WB[S.wb].name+(S.flash?"  Flash":"")+"  "+SCENES[S.scene].name,14,H-12);}
}
function drawPerson(x,cx,base,h){
 var headR=h*0.11, headY=base-h+headR;
 x.fillStyle="#3a2c22";x.beginPath();x.arc(cx,headY,headR*1.06,Math.PI,0);x.fill(); // hair
 x.fillStyle="#8a5a3b";x.beginPath();x.arc(cx,headY,headR,0,7);x.fill(); // face
 x.fillStyle="#1c1c22";x.beginPath();x.arc(cx-headR*0.35,headY-headR*0.1,headR*0.09,0,7);x.arc(cx+headR*0.35,headY-headR*0.1,headR*0.09,0,7);x.fill();
 x.strokeStyle="#5d3a24";x.lineWidth=headR*0.12;x.beginPath();x.arc(cx,headY+headR*0.25,headR*0.42,0.25,Math.PI-0.25);x.stroke();
 x.fillStyle="#1f7a5c"; // shirt
 x.beginPath();x.moveTo(cx-h*0.17,base);x.lineTo(cx-h*0.15,headY+headR*1.25);x.quadraticCurveTo(cx,headY+headR*0.95,cx+h*0.15,headY+headR*1.25);
 x.lineTo(cx+h*0.17,base);x.closePath();x.fill();
 x.fillStyle="#d9a521";x.fillRect(cx-h*0.17,base-h*0.05,h*0.34,h*0.05);
}
function drawRunner(x,cx,base,s,time){
 var ph=Math.sin(time/130), u=54*s;
 x.strokeStyle="#20304a";x.lineWidth=9*s;x.lineCap="round";
 x.beginPath();x.moveTo(cx,base-u*1.15);x.lineTo(cx+u*0.28,base-u*1.75);x.stroke(); // torso lean
 x.beginPath();x.moveTo(cx,base-u*1.15);x.lineTo(cx+ph*u*0.55,base-u*0.55);x.lineTo(cx+ph*u*0.8,base);x.stroke();
 x.beginPath();x.moveTo(cx,base-u*1.15);x.lineTo(cx-ph*u*0.55,base-u*0.6);x.lineTo(cx-ph*u*0.85,base-u*0.12);x.stroke();
 x.beginPath();x.moveTo(cx+u*0.24,base-u*1.65);x.lineTo(cx-ph*u*0.4,base-u*1.25);x.stroke();
 x.beginPath();x.moveTo(cx+u*0.24,base-u*1.65);x.lineTo(cx+ph*u*0.55,base-u*1.35);x.stroke();
 x.fillStyle="#8a5a3b";x.beginPath();x.arc(cx+u*0.42,base-u*1.95,u*0.3,0,7);x.fill();
 x.fillStyle="#c0392b";x.beginPath();x.arc(cx+u*0.42,base-u*2.02,u*0.31,Math.PI,0);x.fill();
}
// ---- UI build ----
root.innerHTML=
'<div class="tc-body"><div class="tc-top"><span class="tc-brand">TEST CAMERA · Rebel T6 style</span>'+
'<div class="tc-modes" role="group" aria-label="Mode dial">'+["Auto","P","Av","Tv","M"].map(function(m){return '<button type="button" data-mode="'+m+'">'+m+'</button>';}).join("")+'</div></div>'+
'<div class="tc-scenes" role="group" aria-label="Scene light">'+Object.keys(SCENES).map(function(k){return '<button type="button" data-scene="'+k+'">'+SCENES[k].name+'</button>';}).join("")+'</div>'+
'<div class="tc-view"><canvas id="tcCanvas" width="960" height="640" aria-label="Camera viewfinder"></canvas>'+
'<div class="tc-af" role="group" aria-label="Autofocus points">'+[0,1,2,3,4,5,6,7,8].map(function(i){return '<button type="button" data-af="'+i+'" aria-label="Focus point '+(i+1)+'"></button>';}).join("")+'</div>'+
'<div class="tc-hud" id="tcHud"></div></div>'+
'<div class="tc-meterwrap"><div class="tc-meter"><i id="tcNeedle"></i></div><p class="tc-feedback" id="tcFeedback"></p></div>'+
'<div class="tc-controls">'+
 stepper("ap","Aperture")+
 stepper("sh","Shutter")+
 stepper("iso","ISO")+
 '<div class="tc-ctl"><span class="tc-label">Exposure comp.</span><div class="tc-step"><button type="button" data-step="ec:-1" aria-label="Darker">−</button><strong id="tcVal-ec"></strong><button type="button" data-step="ec:1" aria-label="Brighter">+</button></div><small id="tcWho-ec"></small></div>'+
'</div>'+
'<div class="tc-row"><span class="tc-label">White balance</span><div class="tc-chips">'+Object.keys(WB).map(function(k){return '<button type="button" data-wb="'+k+'">'+WB[k].name+'</button>';}).join("")+'</div></div>'+
'<div class="tc-row"><span class="tc-label">Drive</span><div class="tc-chips"><button type="button" data-drive="single">Single</button><button type="button" data-drive="burst">Burst (3)</button></div>'+
'<span class="tc-label">Flash</span><div class="tc-chips"><button type="button" data-flash="off">Off</button><button type="button" data-flash="on">On</button></div></div>'+
'<button type="button" class="tc-shutter" id="tcShoot">● SHUTTER — take photo</button>'+
'<p class="tc-tip">Tap a focus square in the viewfinder to move focus (9 points, like your T6). Left column = the person, middle = background, right = runner.</p>'+
'<div class="tc-compare" id="tcCompare"></div><div class="tc-gallery" id="tcGallery"></div></div>';
function stepper(key,label){return '<div class="tc-ctl"><span class="tc-label">'+label+'</span><div class="tc-step"><button type="button" data-step="'+key+':-1" aria-label="'+label+' down">−</button><strong id="tcVal-'+key+'"></strong><button type="button" data-step="'+key+':1" aria-label="'+label+' up">+</button></div><small id="tcWho-'+key+'"></small></div>';}
var canvas=document.getElementById("tcCanvas"),ctx=canvas.getContext("2d");
function who(key){
 if(S.mode==="M")return "You set it";
 if(S.mode==="Auto")return "Camera sets it";
 if(S.mode==="Av")return key==="sh"?"Camera sets it":"You set it";
 if(S.mode==="Tv")return key==="ap"?"Camera sets it":"You set it";
 return key==="iso"||key==="ec"?"You set it":"Camera sets it"; // P
}
function locked(key){return who(key)==="Camera sets it";}
function feedback(){
 var d=eff.diff-S.ec;
 if(eff.note)return eff.note;
 if(Math.abs(d)<=0.4){
   if(SH[eff.sh]>1/60)return "Exposure is balanced, but shutter "+fmtSh(SH[eff.sh])+" is slow to hand-hold — expect shake and motion blur. Raise ISO to speed it up.";
   if(ISO[eff.iso]>=3200)return "Exposure is balanced, but ISO "+ISO[eff.iso]+" will look grainy. That is the trade for dark light.";
   if(AP[eff.ap]<=2.8)return "Good exposure. Wide aperture f/"+AP[eff.ap]+" gives strong background blur.";
   return "Good exposure. This is balanced for the light.";}
 if(d<-2)return "Too dark — raise ISO, slow the shutter, or open the aperture (smaller f-number).";
 if(d<0)return "A little dark — raise ISO one step or slow the shutter.";
 if(d>2)return "Too bright — lower ISO, speed the shutter, or close the aperture (bigger f-number).";
 return "A little bright — lower ISO or speed the shutter.";
}
function refresh(){
 solve();
 root.querySelectorAll("[data-mode]").forEach(function(b){b.classList.toggle("on",b.dataset.mode===S.mode);});
 root.querySelectorAll("[data-scene]").forEach(function(b){b.classList.toggle("on",b.dataset.scene===S.scene);});
 root.querySelectorAll("[data-wb]").forEach(function(b){b.classList.toggle("on",b.dataset.wb===S.wb);});
 root.querySelectorAll("[data-drive]").forEach(function(b){b.classList.toggle("on",b.dataset.drive===S.drive);});
 root.querySelectorAll("[data-flash]").forEach(function(b){b.classList.toggle("on",(b.dataset.flash==="on")===S.flash);});
 root.querySelectorAll("[data-af]").forEach(function(b){b.classList.toggle("on",+b.dataset.af===S.af);});
 document.getElementById("tcVal-ap").textContent="f/"+AP[eff.ap];
 document.getElementById("tcVal-sh").textContent=fmtSh(SH[eff.sh]);
 document.getElementById("tcVal-iso").textContent=ISO[eff.iso];
 document.getElementById("tcVal-ec").textContent=(S.ec>0?"+":"")+S.ec.toFixed(1);
 ["ap","sh","iso","ec"].forEach(function(k){
   document.getElementById("tcWho-"+k).textContent=who(k);
   root.querySelectorAll('[data-step^="'+k+':"]').forEach(function(b){b.disabled=locked(k);b.classList.toggle("locked",locked(k));});
 });
 document.getElementById("tcHud").textContent=S.mode+"   f/"+AP[eff.ap]+"   "+fmtSh(SH[eff.sh])+"   ISO "+ISO[eff.iso]+(S.flash?"   FLASH":"");
 var d=Math.max(-3,Math.min(3,eff.diff-S.ec));
 document.getElementById("tcNeedle").style.left=(50+d/3*48)+"%";
 document.getElementById("tcFeedback").textContent=feedback();
}
var raf=null;
function loop(t){draw(ctx,960,640,t||0,false);raf=requestAnimationFrame(loop);}
function startStop(){var r=root.getBoundingClientRect();
 if(r.bottom>0&&r.top<innerHeight){if(!raf)raf=requestAnimationFrame(loop);}
 else if(raf){cancelAnimationFrame(raf);raf=null;}}
addEventListener("scroll",startStop,{passive:true});addEventListener("resize",startStop);
root.addEventListener("click",function(e){
 var b=e.target.closest("button");if(!b)return;
 if(b.dataset.mode){S.mode=b.dataset.mode;}
 else if(b.dataset.scene){S.scene=b.dataset.scene;}
 else if(b.dataset.wb){S.wb=b.dataset.wb;}
 else if(b.dataset.drive){S.drive=b.dataset.drive;}
 else if(b.dataset.flash){S.flash=b.dataset.flash==="on";}
 else if(b.dataset.af!==undefined&&b.dataset.af!==""){S.af=+b.dataset.af;}
 else if(b.dataset.step){var p=b.dataset.step.split(":"),k=p[0],dir=+p[1];
   if(k==="ec")S.ec=Math.max(-3,Math.min(3,S.ec+dir*0.5));
   else if(k==="ap")S.ap=Math.max(0,Math.min(AP.length-1,S.ap+dir));
   else if(k==="sh")S.sh=Math.max(0,Math.min(SH.length-1,S.sh+dir));
   else if(k==="iso")S.iso=Math.max(0,Math.min(ISO.length-1,S.iso+dir));}
 else return;
 refresh();startStop();
});
function capture(time){
 var c=document.createElement("canvas");c.width=960;c.height=640;
 draw(c.getContext("2d"),960,640,time,true);
 var label=S.mode+" · f/"+AP[eff.ap]+" · "+fmtSh(SH[eff.sh])+" · ISO "+ISO[eff.iso]+" · "+WB[S.wb].name+(S.flash?" · Flash":"")+" · "+SCENES[S.scene].name;
 gallery.unshift({url:c.toDataURL("image/jpeg",0.85),label:label});
 if(gallery.length>12)gallery.pop();
 renderGallery();
}
function renderGallery(){
 var g=document.getElementById("tcGallery");
 g.innerHTML=gallery.map(function(p,i){
  return '<figure class="tc-shot"><img src="'+p.url+'" alt="Captured test photo '+(i+1)+'"><figcaption>'+p.label+'</figcaption>'+
  '<div class="tc-shotbtns"><button type="button" data-view="'+i+'">Compare</button>'+
  '<a href="'+p.url+'" download="test-camera-'+(i+1)+'.jpg">Download</a>'+
  '<button type="button" data-del="'+i+'">Delete</button></div></figure>';}).join("");
}
document.getElementById("tcGallery").addEventListener("click",function(e){
 var b=e.target.closest("button");if(!b)return;
 if(b.dataset.del!==undefined&&b.dataset.del!==""){gallery.splice(+b.dataset.del,1);renderGallery();
   document.getElementById("tcCompare").innerHTML="";}
 if(b.dataset.view!==undefined&&b.dataset.view!==""){var p=gallery[+b.dataset.view];
   document.getElementById("tcCompare").innerHTML='<figure class="tc-shot big"><img src="'+p.url+'" alt="Selected test photo"><figcaption>'+p.label+'</figcaption></figure>';
   document.getElementById("tcCompare").scrollIntoView({behavior:"smooth",block:"nearest"});}
});
document.getElementById("tcShoot").addEventListener("click",function(){
 var btn=this;btn.classList.add("fired");setTimeout(function(){btn.classList.remove("fired");},180);
 if(S.flash){var v=root.querySelector(".tc-view");v.classList.add("flashfx");setTimeout(function(){v.classList.remove("flashfx");},220);}
 var now=performance.now();
 if(S.drive==="burst"){capture(now);setTimeout(function(){capture(now+420);},260);setTimeout(function(){capture(now+840);},520);}
 else capture(now);
});
refresh();startStop();
})();
