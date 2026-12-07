// Private mini-site: password-gated index + unguessable per-page links. Files live in data/site (wiped on Render free redeploy).
const fs=require("fs"),path=require("path"),crypto=require("crypto");
const DIR=path.join(__dirname,"data","site"),IDX=path.join(DIR,"index.json");
const PW=()=>process.env.SITE_PASSWORD||"";const enabled=()=>PW().length>=6;
const port=()=>process.env.PORT||"3000";
const base=()=>(process.env.SITE_URL||process.env.RENDER_EXTERNAL_URL||"http://localhost:"+port()).replace(/\/$/,"");
const load=()=>{try{return JSON.parse(fs.readFileSync(IDX,"utf8"))}catch(_){return[]}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function publish(kind,title,buf,mime,ext){if(!enabled())return null;fs.mkdirSync(DIR,{recursive:true});const t=crypto.randomBytes(16).toString("hex");fs.writeFileSync(path.join(DIR,t+ext),buf);
const l=load();l.unshift({t,kind,title:String(title).slice(0,120),mime,ext,at:new Date().toISOString()});fs.writeFileSync(IDX,JSON.stringify(l.slice(0,300)));return base()+"/s/"+t}
const sess=()=>crypto.createHmac("sha256",PW()).update("flex-site-session").digest("hex");
const tse=(a,b)=>{a=Buffer.from(a);b=Buffer.from(b);return a.length===b.length&&crypto.timingSafeEqual(a,b)};
const hits={};const limited=ip=>{const n=Date.now();hits[ip]=(hits[ip]||[]).filter(x=>n-x<60000);if(hits[ip].length>=5)return true;hits[ip].push(n);return false};
const page=(b)=>'<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Flex AI</title><style>body{font-family:Tahoma,Arial,sans-serif;background:#f3f7fd;color:#0d1b2a;margin:0}header{background:#0b3d91;color:#fff;padding:18px 22px;font-size:22px}main{max-width:760px;margin:0 auto;padding:18px}a{color:#0b3d91}li{background:#fff;margin:8px 0;padding:12px;border-radius:10px;list-style:none}small{color:#6b7b93}input,button{font-size:18px;padding:10px;border-radius:8px;border:1px solid #9bb;margin:4px 0}button{background:#0b3d91;color:#fff;border:0}</style><header>Flex AI · موقعي الخاص</header><main>'+b+'</main></html>';
function handle(q,r){const u=new URL(q.url,"http://x"),p=u.pathname;const ip=q.socket.remoteAddress||"";const cookie=(q.headers.cookie||"").match(/fxs=([a-f0-9]+)/);const authed=enabled()&&cookie&&tse(cookie[1],sess());
const send=(c,b,h={})=>{r.writeHead(c,{"content-type":"text/html; charset=utf-8","x-robots-tag":"noindex","cache-control":"no-store","x-content-type-options":"nosniff",...h});r.end(b)};
if(p==="/health"||p==="/")return send(200,"ok",{"content-type":"text/plain"});
if(p==="/robots.txt")return send(200,"User-agent: *\nDisallow: /",{"content-type":"text/plain"});
if(!enabled()&&(p==="/site"||p.startsWith("/s/")))return send(404,"الموقع غير مفعّل (ضع SITE_PASSWORD).");
if(p.startsWith("/s/")){const t=p.slice(3);if(!/^[a-f0-9]{32}$/.test(t))return send(404,"غير موجود");const it=load().find(x=>x.t===t);if(!it)return send(404,"غير موجود (قد تكون حُذفت عند إعادة النشر)");let b;try{b=fs.readFileSync(path.join(DIR,t+it.ext))}catch(_){return send(404,"غير موجود")}
const h={"content-type":it.mime};if(it.ext===".html")h["content-security-policy"]="sandbox allow-scripts allow-forms allow-modals";else h["content-disposition"]="inline; filename=\"file-"+t.slice(0,6)+it.ext+"\"";r.writeHead(200,{"x-robots-tag":"noindex","x-content-type-options":"nosniff","cache-control":"no-store",...h});return r.end(b)}
if(p==="/site/login"&&q.method==="POST"){if(limited(ip))return send(429,"محاولات كثيرة، انتظر دقيقة.");let b="";q.on("data",c=>{b+=c;if(b.length>2000)q.destroy()});q.on("end",()=>{const pw=new URLSearchParams(b).get("p")||"";if(tse(pw,PW())){send(302,"",{location:"/site","set-cookie":"fxs="+sess()+"; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000"+(base().startsWith("https")?"; Secure":"")})}else send(401,page("<p>كلمة السر خاطئة.</p><a href='/site'>رجوع</a>"))});return}
if(p==="/site"){if(!authed)return send(200,page("<h3>الدخول</h3><form method=post action=/site/login><input type=password name=p placeholder='كلمة السر' autofocus><br><button>دخول</button></form>"));
const l=load();const kinds={game:"🎮",report:"📄",page:"🌐"};return send(200,page("<h3>المحتوى ("+l.length+")</h3><ul style='padding:0'>"+l.map(i=>"<li>"+(kinds[i.kind]||"📄")+" <a href='/s/"+i.t+"'>"+esc(i.title)+"</a><br><small>"+esc(i.at.slice(0,16).replace("T"," "))+" UTC</small></li>").join("")+"</ul><small>تُمسح الملفات عند إعادة نشر Render المجاني.</small>"))}
send(404,"غير موجود")}
module.exports={publish,enabled,handle,base,esc};
