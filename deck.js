// Designed RTL Arabic PPTX: themed cover, card layouts, cartoon illustrations (built-in) or optional free photos/AI image.
const I=require("./illus");
const THEMES={blue:{m:"0B3D91",a:"FFB703",l:"EAF1FB",t:"0D1B2A"},green:{m:"146C43",a:"FFB703",l:"E8F6EE",t:"10261B"},orange:{m:"C2410C",a:"1D4ED8",l:"FFF1E6",t:"2B1408"},purple:{m:"5B21B6",a:"FBBF24",l:"F3EBFF",t:"1E1033"}};
const F="Tahoma",UA={"User-Agent":"FlexAIBot/1.3 (educational use; contact owner)"};
async function img(url,ms=25000){const r=await fetch(url,{headers:UA,signal:AbortSignal.timeout(ms)});if(!r.ok||!/^image\//.test(r.headers.get("content-type")||""))throw new Error("img "+r.status);return Buffer.from(await r.arrayBuffer())}
async function aiImage(prompt){return img("https://image.pollinations.ai/prompt/"+encodeURIComponent("cute colorful cartoon illustration for children, flat style, white background: "+prompt)+"?width=768&height=768&nologo=true",30000)}
async function photo(q){const j=await(await fetch("https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900&format=json&gsrsearch="+encodeURIComponent(q+" filetype:bitmap"),{headers:UA,signal:AbortSignal.timeout(15000)})).json();
const ps=Object.values((j.query||{}).pages||{}).sort((a,b)=>a.index-b.index);for(const p of ps){const ii=p.imageinfo&&p.imageinfo[0];if(!ii||!ii.thumburl||!/\.(jpe?g|png)(\?|$)/i.test(ii.thumburl))continue;try{const b=await img(ii.thumburl);const lic=(ii.extmetadata&&ii.extmetadata.LicenseShortName&&ii.extmetadata.LicenseShortName.value)||"";return{buf:b,credit:"صورة: Wikimedia Commons ("+lic+") - "+p.title.replace(/^File:/,"").slice(0,50)}}catch(_){}}return null}
const b64=(b,m)=>"data:"+m+";base64,"+b.toString("base64");
async function buildDeck(slides,o={}){const P=require("pptxgenjs");const th=THEMES[o.theme]||THEMES.blue;const pp=new P();pp.layout="LAYOUT_WIDE";pp.rtlMode=true;const W=13.33;
let ai=0,ph=0,last="",used={};const ft=o.footer||"";const lesson=(slides[0]&&slides[0].title)||"";
const txt=(s,t,x,y,w,h,op)=>s.addText(t,{x,y,w,h,fontFace:F,rtlMode:true,align:"right",...op});
for(let i=0;i<slides.length;i++){const d=slides[i],s=pp.addSlide();let kind=d.icon&&I.KEYS.includes(d.icon)?d.icon:I.pick(d.title+" "+(d.bullets||[]).join(" "),i);if(!d.icon&&(kind===last||(used[kind]>=2&&i>0)))kind=I.KEYS.filter(k=>!(k in used)||used[k]<1)[i%3]||kind;last=kind;used[kind]=(used[kind]||0)+1;let pic=null,credit="";
if(d.photo&&ph<3){try{const r=await photo(d.photo);if(r){pic={data:b64(r.buf,"image/jpeg"),photo:true};credit=r.credit;ph++}}catch(e){console.log("photo failed:",e.message)}}
if(!pic&&d.image&&ai<1&&i===0){try{pic={data:b64(await aiImage(d.image),"image/jpeg")};ai++}catch(e){console.log("ai image failed:",e.message)}}
if(!pic)pic={data:b64(I.draw(kind),"image/png")};
if(i===0){s.background={color:th.m};s.addShape(pp.ShapeType.ellipse,{x:-1.5,y:-1.5,w:5,h:5,fill:{color:th.a,transparency:80},line:{type:"none"}});s.addShape(pp.ShapeType.ellipse,{x:9.5,y:4.5,w:5,h:5,fill:{color:"FFFFFF",transparency:90},line:{type:"none"}});s.addShape(pp.ShapeType.ellipse,{x:0.9,y:1.4,w:4.9,h:4.9,fill:{color:"FFFFFF",transparency:8},line:{type:"none"}});
s.addImage({data:pic.data,x:1.15,y:1.65,w:4.4,h:4.4,...(pic.photo?{sizing:{type:"cover",w:4.4,h:4.4}}:{})});
txt(s,d.title,6,1.9,6.9,2.2,{fontSize:d.title.length>40?36:46,bold:true,color:"FFFFFF",valign:"middle"});s.addShape(pp.ShapeType.roundRect,{x:9.9,y:4.2,w:3,h:0.09,fill:{color:th.a},line:{type:"none"},rectRadius:0.04});
if(d.bullets&&d.bullets.length)txt(s,d.bullets.join(" • "),6,4.45,6.9,1.2,{fontSize:22,color:"DCE8FA",valign:"top"});
s.addShape(pp.ShapeType.rect,{x:0,y:7.1,w:W,h:0.4,fill:{color:th.a},line:{type:"none"}});if(ft)txt(s,ft,0.4,7.1,W-0.8,0.4,{fontSize:16,bold:true,color:th.m,align:"center",valign:"middle"})}
else{s.background={color:th.l};const bl=(d.bullets||[]).slice(0,6);
s.addShape(pp.ShapeType.rect,{x:0,y:0,w:W,h:1.25,fill:{color:th.m},line:{type:"none"}});s.addShape(pp.ShapeType.ellipse,{x:-0.6,y:-0.9,w:2.6,h:2.6,fill:{color:th.a,transparency:70},line:{type:"none"}});
s.addShape(pp.ShapeType.ellipse,{x:12.1,y:0.28,w:0.7,h:0.7,fill:{color:th.a},line:{type:"none"}});txt(s,String(i),12.1,0.28,0.7,0.7,{fontSize:22,bold:true,color:th.m,align:"center",valign:"middle"});
txt(s,d.title,2.2,0.12,9.7,1,{fontSize:d.title.length>38?26:32,bold:true,color:"FFFFFF",valign:"middle"});
const hasPic=true,cx=hasPic?4.9:0.6,cw=W-0.6-cx;
s.addShape(pp.ShapeType.ellipse,{x:0.5,y:1.75,w:4.1,h:4.1,fill:{color:"FFFFFF"},line:{color:th.a,width:3}});
s.addImage({data:pic.data,x:0.75,y:2,w:3.6,h:3.6,...(pic.photo?{sizing:{type:"cover",w:3.6,h:3.6}}:{})});
if(credit)txt(s,credit,0.4,6.0,4.3,0.5,{fontSize:10,color:"5B6B80",align:"center"});
const n=bl.length||0;if(n){const top=1.6,avail=5.35,gap=0.18,h=Math.min(1.25,(avail-gap*(n-1))/n);const fs=h>1?24:h>0.8?21:18;
bl.forEach((b,k)=>{const y=top+k*(h+gap);const col=k%2?th.a:th.m;s.addShape(pp.ShapeType.roundRect,{x:cx,y,w:cw,h,fill:{color:"FFFFFF"},line:{color:"D5E0F2",width:1},rectRadius:0.18,shadow:{type:"outer",blur:6,offset:2,angle:90,color:"000000",opacity:0.15}});
s.addShape(pp.ShapeType.ellipse,{x:cx+cw-0.85,y:y+(h-0.62)/2,w:0.62,h:0.62,fill:{color:col},line:{type:"none"}});txt(s,String(k+1),cx+cw-0.85,y+(h-0.62)/2,0.62,0.62,{fontSize:20,bold:true,color:k%2?th.m:"FFFFFF",align:"center",valign:"middle"});
txt(s,b,cx+0.25,y,cw-1.25,h,{fontSize:fs,color:th.t,valign:"middle"})})}
s.addShape(pp.ShapeType.rect,{x:0,y:7.1,w:W,h:0.4,fill:{color:th.m},line:{type:"none"}});txt(s,ft||lesson,0.4,7.1,W-0.8,0.4,{fontSize:14,bold:!!ft,color:"FFFFFF",align:"center",valign:"middle"})}
if(d.notes)s.addNotes(d.notes)}
return Buffer.from(await pp.write({outputType:"nodebuffer"}))}
module.exports={buildDeck,THEMES,aiImage};
