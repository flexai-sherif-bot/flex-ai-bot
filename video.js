// Educational video: slides -> PNG frames (canvas) + Arabic TTS narration -> mp4 (ffmpeg). 1280x720, low bitrate to fit small servers.
const fs=require("fs"),path=require("path"),os=require("os"),{spawn}=require("child_process");
const {createCanvas,GlobalFonts}=require("@napi-rs/canvas");
try{GlobalFonts.registerFromPath(path.join(__dirname,"fonts","naskh.ttf"),"FlexNaskhB");GlobalFonts.registerFromPath(path.join(__dirname,"fonts","naskh-regular.ttf"),"FlexNaskh")}catch(_){}
let FF=null;try{FF=require("ffmpeg-static")}catch(_){}if(process.env.FFMPEG_PATH)FF=process.env.FFMPEG_PATH;
const available=()=>!!FF&&fs.existsSync(FF);
function wrap(x,t,w){const out=[];let cur="";for(const word of String(t).split(/\s+/)){const n=cur?cur+" "+word:word;if(x.measureText(n).width>w&&cur){out.push(cur);cur=word}else cur=n}if(cur)out.push(cur);return out}
function frame(d,i,total){const W=1280,H=720,c=createCanvas(W,H),x=c.getContext("2d");x.direction="rtl";x.textAlign="right";
const B="#0b3d91";if(i===0){x.fillStyle=B;x.fillRect(0,0,W,H);x.fillStyle="#fff";x.textAlign="center";x.font="64px FlexNaskhB";const L=wrap(x,d.title,1080);L.forEach((l,k)=>x.fillText(l,W/2,300+k*90-(L.length-1)*45));
if(d.bullets&&d.bullets.length){x.font="34px FlexNaskh";x.fillStyle="#dce8fa";wrap(x,d.bullets.join(" - "),1000).slice(0,3).forEach((l,k)=>x.fillText(l,W/2,470+k*50))}return c.toBuffer("image/png")}
x.fillStyle="#fff";x.fillRect(0,0,W,H);x.fillStyle=B;x.fillRect(0,0,W,130);x.fillStyle="#fff";x.font="52px FlexNaskhB";x.fillText(d.title,W-60,88);
x.fillStyle="#0d1b2a";x.font="40px FlexNaskh";let y=210;for(const b of (d.bullets||[]).slice(0,7)){const L=wrap(x,b,1060);L.forEach((l,k)=>{if(y<H-40){x.fillText((k===0?"• ":"   ")+l,W-60,y)}y+=58});y+=14}
x.fillStyle="#6b7b93";x.font="26px FlexNaskh";x.textAlign="left";x.fillText(i+" / "+(total-1),40,H-24);return c.toBuffer("image/png")}
async function ttsEdge(text){const {MsEdgeTTS,OUTPUT_FORMAT}=require("msedge-tts");const t=new MsEdgeTTS();await t.setMetadata(process.env.TTS_VOICE||"ar-SA-HamedNeural",OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
const r=t.toStream(text);const a=r.audioStream||r;return new Promise((res,rej)=>{const ch=[];const to=setTimeout(()=>rej(new Error("tts timeout")),30000);a.on("data",c=>ch.push(c));a.on("end",()=>{clearTimeout(to);const b=Buffer.concat(ch);b.length>1000?res(b):rej(new Error("empty tts"))});a.on("error",e=>{clearTimeout(to);rej(e)})})}
async function ttsGoogle(text){const parts=String(text).match(/[^.،,؟?!\n]{1,180}(?:[.،,؟?!\n]|$)/g)||[text];const bs=[];for(const p of parts){if(!p.trim())continue;const r=await fetch("https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&q="+encodeURIComponent(p.trim()),{headers:{"User-Agent":"Mozilla/5.0"},signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error("google tts "+r.status);bs.push(Buffer.from(await r.arrayBuffer()))}return Buffer.concat(bs)}
async function tts(text){try{return await ttsEdge(text)}catch(e){console.log("tts edge failed:",e.message);return await ttsGoogle(text)}}
const run=(args)=>new Promise((res,rej)=>{const p=spawn(FF,args,{stdio:["ignore","ignore","pipe"]});let err="";p.stderr.on("data",d=>err=(err+d).slice(-1500));const to=setTimeout(()=>{p.kill("SIGKILL")},180000);p.on("close",c=>{clearTimeout(to);c===0?res():rej(new Error("ffmpeg "+c+": "+err.slice(-400)))});p.on("error",rej)});
async function makeVideo(slides,onProgress){if(!available())throw new Error("ffmpeg غير متوفر");slides=slides.slice(0,12);const dir=fs.mkdtempSync(path.join(os.tmpdir(),"flexv-"));const segs=[];
try{for(let i=0;i<slides.length;i++){const d=slides[i];onProgress&&onProgress(i+1,slides.length);const png=path.join(dir,i+".png"),mp3=path.join(dir,i+".mp3"),seg=path.join(dir,"s"+i+".mp4");
fs.writeFileSync(png,frame(d,i,slides.length));const nar=String(d.narration||[d.title,...(d.bullets||[])].join(". ")).slice(0,900);fs.writeFileSync(mp3,await tts(nar));
await run(["-y","-loop","1","-framerate","5","-i",png,"-i",mp3,"-c:v","libx264","-preset","veryfast","-tune","stillimage","-crf","30","-pix_fmt","yuv420p","-vf","scale=1280:720","-c:a","aac","-b:a","64k","-ar","44100","-ac","1","-shortest","-movflags","+faststart",seg]);segs.push(seg)}
const list=path.join(dir,"l.txt");fs.writeFileSync(list,segs.map(s=>"file '"+s+"'").join("\n"));const out=path.join(dir,"out.mp4");
await run(["-y","-f","concat","-safe","0","-i",list,"-c","copy",out]);return fs.readFileSync(out)}
finally{fs.rmSync(dir,{recursive:true,force:true})}}
module.exports={makeVideo,available,frame};
