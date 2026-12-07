// Arabic PDF helpers using canvas text shaping (correct Arabic joining). Footer stamping + simple PDF builder.
const fs=require("fs"),path=require("path");
const {PDFDocument}=require("pdf-lib");
const {createCanvas,GlobalFonts}=require("@napi-rs/canvas");
GlobalFonts.registerFromPath(path.join(__dirname,"fonts","naskh.ttf"),"FlexNaskhB");
GlobalFonts.registerFromPath(path.join(__dirname,"fonts","naskh-regular.ttf"),"FlexNaskh");
function footerPng(text,px,color){const m=createCanvas(10,10).getContext("2d");m.font=px+"px FlexNaskhB";m.direction="rtl";const w=Math.ceil(m.measureText(text).width)+40,h=Math.ceil(px*1.8);
const c=createCanvas(w,h),x=c.getContext("2d");x.clearRect(0,0,w,h);x.font=px+"px FlexNaskhB";x.direction="rtl";x.textAlign="center";x.textBaseline="middle";x.fillStyle=color||"#0a3d91";x.fillText(text,w/2,h/2);return{png:c.toBuffer("image/png"),w,h}}
// adds a white strip under every page and writes the text centered in it (original page content is untouched)
async function stampFooter(buf,text,opts={}){const src=await PDFDocument.load(buf,{ignoreEncryption:true});const out=await PDFDocument.create();
const img=footerPng(text,200,opts.color);const emb=await out.embedPng(img.png);const strip=opts.strip||58,fh=opts.height||40;const fw=fh*img.w/img.h;
for(const p of src.getPages()){const {width,height}=p.getSize();const e=await out.embedPage(p);const pg=out.addPage([width,height+strip]);
pg.drawPage(e,{x:0,y:strip});pg.drawImage(emb,{x:(width-fw)/2,y:(strip-fh)/2,width:fw,height:fh})}
return out.save()}
// simple text-to-PDF (pages rendered as images, so text is not selectable): # heading, - bullet, paragraph
async function makePdf(content){const W=1240,H=1754,M=110;const pages=[];let c,x,y;
const np=()=>{c=createCanvas(W,H);x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,H);x.direction="rtl";x.textAlign="right";pages.push(c);y=M};np();
const wrap=(t,font)=>{x.font=font;const ws=t.split(/\s+/).filter(Boolean),ls=[];let cur="";for(const w of ws){const test=cur?cur+" "+w:w;if(x.measureText(test).width>W-2*M&&cur){ls.push(cur);cur=w}else cur=test}if(cur)ls.push(cur);return ls};
for(const raw of String(content).split("\n")){let t=raw.trim(),size=34,fam="FlexNaskh",col="#0d1b2a",m;if(!t){y+=24;continue}
if(m=t.match(/^#{1,3}\s+(.*)/)){t=m[1];size=50;fam="FlexNaskhB";col="#0a3d91"}else if(m=t.match(/^[-*]\s+(.*)/))t="• "+m[1];
for(const l of wrap(t,size+"px "+fam)){if(y+size*1.8>H-M)np();x.font=size+"px "+fam;x.fillStyle=col;x.fillText(l,W-M,y+size*1.3);y+=size*1.8}}
const doc=await PDFDocument.create();for(const cv of pages){const im=await doc.embedPng(cv.toBuffer("image/png"));const p=doc.addPage([595,842]);p.drawImage(im,{x:0,y:0,width:595,height:842})}
return doc.save()}
module.exports={stampFooter,makePdf};
