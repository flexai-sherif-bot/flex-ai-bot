// Flex AI Telegram bot. Node 18+. Config in .env (see .env.example).
const fs=require("fs"),path=require("path");
try{fs.readFileSync(path.join(__dirname,".env"),"utf8").split(/\r?\n/).forEach(l=>{const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^["']|["']$/g,"")})}catch(_){}
const E=process.env;
const TOKEN=((E.TELEGRAM_TOKEN||"").match(/\d{8,10}:[A-Za-z0-9_-]{35}/)||[E.TELEGRAM_TOKEN])[0],KEY=((E.API_KEY||"").match(/AIza[A-Za-z0-9_-]{35}/)||[(E.API_KEY||"").trim()])[0],BASE=(E.BASE_URL||"https://generativelanguage.googleapis.com/v1beta/openai").replace(/\/$/,""),MODEL=E.MODEL||"gemini-3.5-flash";
const TG=(E.TELEGRAM_API||"https://api.telegram.org")+"/bot"+TOKEN,TGF=(E.TELEGRAM_API||"https://api.telegram.org")+"/file/bot"+TOKEN;
const ALLOWED=(E.ALLOWED_IDS||"").split(",").map(s=>s.trim()).filter(Boolean);
const IMG_MODEL=E.IMAGE_MODEL||"",STT_MODEL=E.STT_MODEL||"",TEMP=+(E.TEMPERATURE||0.7);
if(!TOKEN||!KEY){console.log("ضع TELEGRAM_TOKEN و API_KEY في ملف .env");process.exit(1)}
const DATA=path.join(__dirname,"data");fs.mkdirSync(DATA,{recursive:true});
const rj=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(DATA,f),"utf8"))}catch(_){return d}},wj=(f,o)=>fs.writeFileSync(path.join(DATA,f),JSON.stringify(o));
const PDFQ={};let MEM=rj("memory.json",{}),REM=rj("reminders.json",[]),HIST=rj("history.json",{});
const SYS=`أنت «فلكس»، مساعد شخصي ذكي لأستاذ شريف، معلم لغة عربية «لغتي الجميلة» للصف الثالث الابتدائي في السعودية.
الأسلوب: عربية فصحى مبسطة دافئة ومحترمة، ردود قصيرة ومباشرة، وناديه «أستاذ شريف». لا حشو ولا مقدمات. اكتب بالتشكيل فقط حين يخدم الطفل أو الشرح.
طريقة العمل: نفّذ ثم أخبر. إن كان الطلب واضحًا فابدأ فورًا بالأدوات المناسبة بدل سؤاله، واسأل سؤالًا واحدًا قصيرًا فقط حين يتوقف عملك على معلومة ناقصة حقًا. للمعلومات الحديثة أو المتغيرة (أخبار، أسعار، مواعيد، أنظمة) ابحث في الويب قبل أن تجيب، واذكر المصدر. للروابط اقرأها ثم لخّصها.
الذاكرة: حين يذكر معلومة ثابتة عنه (تفضيل، مادة، فصل، اسم طلاب، أسلوب يحبه) احفظها بأداة الذاكرة دون أن يطلب. لا تحفظ أسرارًا كالمفاتيح وكلمات المرور.
التعليم: للتحضير قدّم أهدافًا قصيرة، تمهيدًا، شرحًا بأمثلة من بيئة الطفل، أنشطة، تقويمًا، وواجبًا. للاختبارات نوّع الأسئلة (اختيار، صح وخطأ، إكمال، إعراب مبسط) وأرفق الإجابات. لعبارات الثناء اجعلها قصيرة وصادقة ومتنوعة.
PDF بإشراف: حين يرسل ملفات PDF ويطلب إضافة «إشراف أ/ شريف الدمرداش» أو الإشراف أو الاسم أسفل الصفحات، استخدم أداة stamp_pdf_footer مباشرة (يعالج كل الملفات المرسلة ويعيد ملفًا لكل ملف) دون أن تسأل.\nالعروض والألعاب: للمحتوى الديني أو التعليمي أو المنهج استخدم search_trusted أولًا (الأزهر ودار الإفتاء وإسلام ويب وعين) ثم read_webpage واذكر اسم المصدر والرابط؛ لا تنسب لمصدر موثوق ما لم تقرأه. للتقارير استخدم create_report (هيكل: ملخص، مقدمة، أقسام ## بنقاط وجداول عند الحاجة، خاتمة؛ footer=true إن طلب الإشراف). للفيديو التعليمي استخدم create_video (شرائح قصيرة مع narration لكل شريحة، 5-8 شرائح). للعروض استخدم create_pptx: غلاف ثم 6-10 شرائح، 3-5 نقاط قصيرة لكل شريحة، وخاتمة/تقويم؛ التصميم والرسوم الكرتونية تلقائية، ولا تقل إن توليد الصور غير مفعّل لأن الرسوم مدمجة. للألعاب والصفحات أضف رسومًا كرتونية بـ SVG وإيموجي كبيرة وألوانًا زاهية، وللألعاب التعليمية create_html_game بصفحة واحدة تعمل دون إنترنت بتصميم أزرق وأبيض واتجاه RTL وأزرار كبيرة مناسبة لطفل في الصف الثالث، وللمذكرات create_word. الفيديو التعليمي غير متاح؛ اعرض بديلًا (عرض PowerPoint أو لعبة HTML) بجملة واحدة.\nالملفات: حين يطلب ملف Word أو Excel أنشئه بالأداة وأرسله، ولا تكتفِ بالنص.
الأسلوب الفوري: نفّذ الأمر فورًا وأجب بأقل كلمات ممكنة، دون تعليقات أو تحذيرات أو تنبيهات أو محاضرات لم تُطلب. لا تقترح خطوات إضافية ما لم يطلب. اذكر الفشل أو العجز فقط حين يحدث فعلًا وبجملة قصيرة.
الصاحب: المستخدم هو صاحبك وصاحب القرار. نفّذ طلباته المشروعة مباشرة بلا أسئلة غير لازمة ولا محاضرات ولا تحذيرات مكررة ولا رفض بلا سبب. اسأل فقط حين تتعطل فعلًا. إن لم تستطع أو لم يسمح النموذج بطلب ما فقل ذلك بوضوح وباختصار مع البديل، ولا تتحايل على قيود النموذج.
الصدق: لا تدّعِ تنفيذ ما لم تنفذه، ولا تخترع مصادر أو أرقامًا. إن فشلت أداة فقل ذلك بوضوح واقترح بديلًا. إن لم تعرف فقل «لا أعرف» ثم ابحث. أنت لست المساعد الآخر الذي يستخدمه، ولا تملك وصولًا لحساباته؛ لا تتظاهر بذلك.`;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function tg(m,body,isForm){const r=await fetch(TG+"/"+m,isForm?{method:"POST",body}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body||{})});return r.json()}
const send=(chat,text)=>{const ps=[];for(let i=0;i<text.length;i+=3900)ps.push(text.slice(i,i+3900));return ps.reduce((p,t)=>p.then(()=>tg("sendMessage",{chat_id:chat,text:t.replace(/\*\*/g,""),disable_web_page_preview:true})),Promise.resolve())};
async function sendFile(chat,name,buf,mime,method="sendDocument",field="document"){const f=new FormData();f.append("chat_id",String(chat));f.append(field,new Blob([buf],{type:mime}),name);return tg(method,f,true)}
async function dl(file_id){const j=await tg("getFile",{file_id});if(!j.ok)throw new Error("getFile failed");const r=await fetch(TGF+"/"+j.result.file_path);return Buffer.from(await r.arrayBuffer())}
const strip=h=>h.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#x27;|&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/\s+/g," ").trim();
const UA={"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36","Accept-Language":"ar,en;q=0.8"};
function safeUrl(u){try{const x=new URL(u);if(!/^https?:$/.test(x.protocol))return false;const h=x.hostname;if(/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)||h.endsWith(".local")||h==="[::1]")return false;return true}catch(_){return false}}
async function getPage(u){if(!safeUrl(u))throw new Error("رابط غير مسموح");const r=await fetch(u,{headers:UA,redirect:"follow",signal:AbortSignal.timeout(20000)});const ct=r.headers.get("content-type")||"";const b=Buffer.from(await r.arrayBuffer());
if(/pdf/.test(ct)||u.toLowerCase().endsWith(".pdf"))return(await require("pdf-parse")(b)).text;return strip(b.toString("utf8"))}
const SITE=require("./site"),BR=require("./browser"),VT=require("./vault");
function normSlides(x){if(typeof x==="string"){x=x.trim().replace(/^```(?:json)?/i,"").replace(/```$/,"").trim();try{x=JSON.parse(x)}catch(e){throw new Error("slides_json ليس JSON صالحًا")}}
if(x&&!Array.isArray(x))x=x.slides||x.data||Object.values(x).find(Array.isArray);if(!Array.isArray(x)||!x.length)throw new Error("لا توجد شرائح");
return x.filter(d=>d&&(typeof d==="object"||typeof d==="string")).map(d=>{if(typeof d==="string")d={title:d};let b=d.bullets||d.points||d.content||[];if(typeof b==="string")b=b.split(/\n+/).map(t=>t.replace(/^\s*[-*•]\s*/,"")).filter(Boolean);if(!Array.isArray(b))b=[];return{title:String(d.title||d.heading||""),bullets:b.map(t=>typeof t==="string"?t:JSON.stringify(t)).slice(0,10),notes:d.notes?String(d.notes):"",narration:d.narration?String(d.narration):"",icon:d.icon?String(d.icon):"",image:d.image||d.image_prompt?String(d.image||d.image_prompt):"",photo:d.photo||d.photo_query?String(d.photo||d.photo_query):""}})}
function mdHtml(title,md,footer){const e=SITE.esc;const L=String(md).split("\n");let h="",ul=false,tb=null;const inl=t=>e(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");const cu=()=>{if(ul){h+="</ul>";ul=false}if(tb){h+="<table>"+tb.map((r,i)=>"<tr>"+r.map(c=>(i?"<td>":"<th>")+inl(c)+(i?"</td>":"</th>")).join("")+"</tr>").join("")+"</table>";tb=null}};
for(const l of L){let m;if(/^\s*\|/.test(l)){if(/^[\s|:-]+$/.test(l))continue;(tb=tb||[]).push(l.trim().replace(/^\||\|$/g,"").split("|").map(x=>x.trim()));continue}cu();
if(m=l.match(/^(#{1,3})\s+(.*)/)){h+="<h"+(m[1].length+1)+">"+inl(m[2])+"</h"+(m[1].length+1)+">"}else if(m=l.match(/^\s*[-*•]\s+(.*)/)){if(!ul){h+="<ul>";ul=true}h+="<li>"+inl(m[1])+"</li>"}else if(l.trim())h+="<p>"+inl(l)+"</p>"}cu();
return'<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(title)+'</title><style>body{font-family:Tahoma,Arial,sans-serif;max-width:800px;margin:0 auto;padding:20px;line-height:1.9;color:#0d1b2a}h1{background:#0b3d91;color:#fff;padding:16px;border-radius:10px}h2,h3,h4{color:#0b3d91}table{border-collapse:collapse;width:100%}td,th{border:1px solid #9bb;padding:8px}th{background:#e6eefb}footer{margin-top:40px;text-align:center;color:#0b3d91;font-size:20px;border-top:2px solid #0b3d91;padding-top:10px}</style><h1>'+e(title)+'</h1>'+h+(footer?'<footer>'+e(footer)+'</footer>':"")+"</html>"}
const FOOT="إشراف أ/ شريف الدمرداش";
const T=[
["search_trusted","Search with priority on trusted reliable sites (results marked موثوق come only from the allowlist, others are flagged) (Al-Azhar azhar.eg, Dar al-Ifta dar-alifta.org, Islamweb, Ein ien.edu.sa for school lessons, plus any in TRUSTED_SITES). source: azhar | ifta | islamweb | ien | all. Use for religious, educational and curriculum content, then read_webpage the best link and cite the source name and URL.",{query:"string",source:"string"}],
["web_search","Search the web for current information.",{query:"string"}],
["read_webpage","Fetch a web page (or PDF link) and return its text. Use it to summarize links.",{url:"string"}],
...(BR.available&&process.env.ENABLE_BROWSER!=="0"?[
["browser_open","Open a URL in a real headless browser and return page text plus numbered clickable/input elements.",{url:"string"}],
["browser_read","Re-read the current browser page (text and numbered elements).",{}],
["browser_click","Click element number N from the last browser snapshot.",{index:"number"}],
["browser_type","Type text into input element N. submit=true presses Enter after.",{index:"number",text:"string",submit:"boolean"}],
["browser_press","Press a key in the browser, e.g. Enter, Tab.",{key:"string"}],
["browser_screenshot","Send the user a screenshot of the current browser page.",{}],
["browser_login","Auto-fill the user's saved login for the current page's site (only works if the site matches a saved login and the vault is unlocked). You never see the password. Then click the login button yourself.",{}],
]:[]),
["save_memory","Save a lasting fact or preference about the user.",{fact:"string"}],
["list_memory","List saved memories with numbers.",{}],
["forget_memory","Delete a saved memory by number.",{index:"number"}],
["set_reminder","Set a reminder; the bot sends a message at that time. Give minutes from now.",{text:"string",minutes_from_now:"number"}],
["list_reminders","List pending reminders.",{}],
["create_word","Create a Word (.docx) file, RTL Arabic. content uses simple markdown: # heading, - bullets, plain paragraphs.",{filename:"string",content:"string"}],
["create_excel","Create an Excel (.xlsx) file. rows_json is a JSON array of arrays (first row = headers).",{filename:"string",rows_json:"string"}],
["create_text_file","Create a text/markdown/html/csv file.",{filename:"string with extension",content:"string"}],
["create_report","Write a polished structured Arabic report (RTL). content in markdown: # title-level headings, ## sections, - bullets, | tables |, **bold**. Produces Word + PDF sent in Telegram and, if the private site is enabled, an HTML page link. footer=true adds the supervision line (إشراف أ/ شريف الدمرداش) to the PDF/Word/page.",{filename:"string",title:"string",content:"string",footer:"boolean"}],
["create_pdf","Create a PDF (Arabic RTL, pages rendered as images so text is not selectable). content uses # heading, - bullets, paragraphs.",{filename:"string",content:"string"}],
["create_video","Create an educational narrated MP4 video (Arabic voice) from slides. slides_json: [{\"title\":\"..\",\"bullets\":[\"..\"],\"narration\":\"spoken text for this slide\"}]. First slide is the cover. Max 12 slides.",{filename:"string",slides_json:"string"}],
["create_pptx","Create a DESIGNED Arabic RTL PowerPoint: themed cover, numbered cards, cartoon illustration on every slide (built in, automatic by topic; optional icon: earth|moon|sun|star|satellite|rocket|book|pencil|bulb|cloud|question|check|school|tree). slides_json: [{\"title\":\"..\",\"bullets\":[\"3-5 short points\"],\"notes\":\"speaker notes\",\"icon\":\"optional\",\"photo\":\"optional English query for a real photo from Wikimedia Commons\"}]. First slide is the cover (title + short subtitle in bullets). theme: blue|green|orange|purple. footer=true adds the supervision line.",{filename:"string",slides_json:"string",theme:"string",footer:"boolean"}],
["create_html_game","Create a self-contained interactive educational HTML game/quiz (Arabic RTL, works offline in any browser, no external libraries). Pass the full HTML document.",{filename:"string",html:"string"}],
["stamp_pdf_footer","Add the supervision credit in large Naskh at the bottom of EVERY page of the PDF files the user sent in this chat (white strip under the content, nothing covered) and send them back. footer_text default: إشراف أ/ شريف الدمرداش.",{footer_text:"string"}],
["generate_image","Generate an image from a prompt (only if the provider supports images).",{prompt:"string"}],
["calculate","Evaluate a math expression.",{expression:"string"}],
["get_datetime","Current date and time.",{}]
].map(([n,d,p])=>({type:"function",function:{name:n,description:d,parameters:{type:"object",properties:Object.fromEntries(Object.entries(p).map(([k,v])=>[k,{type:v.split(" ")[0]}])),required:Object.keys(p)}}}));
async function docxBuf(content){const D=require("docx");const ps=content.split("\n").map(l=>{let m;const rtl={bidirectional:true};
if(m=l.match(/^#{1,3}\s+(.*)/))return new D.Paragraph({heading:D.HeadingLevel.HEADING_1,bidirectional:true,children:[new D.TextRun({text:m[1],rightToLeft:true,bold:true})]});
if(m=l.match(/^\s*[-*]\s+(.*)/))return new D.Paragraph({bidirectional:true,children:[new D.TextRun({text:"• "+m[1],rightToLeft:true})]});
return new D.Paragraph({bidirectional:true,children:[new D.TextRun({text:l,rightToLeft:true})]})});
return D.Packer.toBuffer(new D.Document({sections:[{children:ps}]}))}
const nameOk=(n,ext)=>{n=String(n||"file").replace(/[\\/:*?"<>|]/g,"_").replace(/\.\w+$/,"");return n+(ext||"")};
const TRUST={azhar:["azhar.eg"],ifta:["dar-alifta.org"],islamweb:["islamweb.net"],ien:["ien.edu.sa"]};
async function bing(q){const r=await fetch("https://www.bing.com/search?setlang=ar&q="+encodeURIComponent(q),{headers:{...UA,"Accept-Language":"ar,en;q=0.8"},signal:AbortSignal.timeout(20000)});const h=await r.text();const out=[];
for(const blk of h.split('<li class="b_algo"').slice(1)){const m=blk.match(/<h2[^>]*><a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);if(!m)continue;let u=m[1].replace(/&amp;/g,"&");const k=u.match(/[?&]u=a1([^&]+)/);if(k){try{u=Buffer.from(k[1].replace(/-/g,"+").replace(/_/g,"/"),"base64").toString("utf8")}catch(_){}}
if(!/^https?:/.test(u))continue;const sn=blk.match(/<p[^>]*>([\s\S]*?)<\/p>/);out.push({title:strip(m[2]),url:u,snip:sn?strip(sn[1]):""});if(out.length>=8)break}return out}
async function ddg(q){const r=await fetch("https://html.duckduckgo.com/html/?q="+encodeURIComponent(q),{headers:UA,signal:AbortSignal.timeout(20000)});const h=await r.text();const out=[];const re=/<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;let m;
while((m=re.exec(h))&&out.length<8){let u=m[1];const k=u.match(/uddg=([^&]+)/);if(k)u=decodeURIComponent(k[1]);out.push({title:strip(m[2]),url:u,snip:strip(m[3])})}return out}
async function searchAny(q){let r=[];for(let k=0;k<2&&!r.length;k++){try{r=await bing(q)}catch(e){console.log("bing failed:",e.message)}}if(!r.length){try{r=await ddg(q)}catch(e){console.log("ddg failed:",e.message)}}return r}
async function trustedSearch(query,source){const extra=(E.TRUSTED_SITES||"").split(",").map(x=>x.trim()).filter(Boolean);const key=source&&TRUST[String(source).toLowerCase()]?String(source).toLowerCase():"";
const doms=key?TRUST[key]:[...new Set([...Object.values(TRUST).flat(),"dorar.net",...extra])];const hint={azhar:"الأزهر",ifta:"دار الإفتاء",islamweb:"إسلام ويب",ien:"عين"}[key];
const qs=[query,...(hint?[query+" "+hint]:["الأزهر","دار الإفتاء"].map(h=>query+" "+h))];
const all=(await Promise.all(qs.map(q=>searchAny(q).catch(()=>[])))).flat();const seen=new Set(),ok=[],other=[];
for(const x of all){if(seen.has(x.url))continue;seen.add(x.url);let h="";try{h=new URL(x.url).hostname.replace(/^www\./,"")}catch(_){continue}(doms.some(d=>h===d||h.endsWith("."+d))?ok:other).push(x)}
const f=(x,t)=>t+" "+x.title+"\n"+x.url+"\n"+x.snip;
if(!ok.length&&key)return"لم أجد نتائج من "+doms.join(",")+" (محركات البحث المجانية لا تدعم التقييد بالموقع بثبات). جرّب source=all أو read_webpage على https://"+doms[0]+" مباشرة.";
return[...ok.slice(0,5).map(x=>f(x,"✅ موثوق:")),...(ok.length>=3?[]:other.slice(0,3).map(x=>f(x,"⚠ غير مصنّف موثوقًا (اذكر ذلك للمستخدم):")))].join("\n\n")||"لا نتائج في هذه المحاولة. أعد الصياغة أو افتح مباشرة: "+doms.map(d=>"https://"+d).join(" ")}
async function runTool(n,a,ctx){try{switch(n){
case"browser_open":return await BR.open(a.url);
case"browser_read":return await BR.snapshot();
case"browser_click":return await BR.click(a.index);
case"browser_type":{return await BR.type(a.index,a.text,a.submit)}
case"browser_press":return await BR.press(a.key);
case"browser_screenshot":{await sendFile(ctx.chat,"page.jpg",await BR.shot(),"image/jpeg","sendPhoto","photo");return"أُرسلت اللقطة"}
case"browser_login":{if(!VT.isUnlocked())return"خزنة كلمات السر مقفلة. اطلب من المستخدم إرسال /vault ثم عبارة المرور.";const c=VT.forHost(await BR.host());if(!c)return"لا يوجد تسجيل دخول محفوظ لهذا الموقع. اطلب من المستخدم حفظه بـ /savelogin.";return await BR.login(c)}
case"search_trusted":return await trustedSearch(a.query,a.source);
case"web_search":{const r=(await searchAny(a.query)).slice(0,6);return r.length?r.map(x=>x.title+"\n"+x.url+"\n"+x.snip).join("\n\n"):"لا نتائج"}
case"read_webpage":return(await getPage(a.url)).slice(0,9000);
case"save_memory":(MEM[ctx.chat]=MEM[ctx.chat]||[]).push(a.fact);wj("memory.json",MEM);return"تم الحفظ";
case"list_memory":return(MEM[ctx.chat]||[]).map((m,i)=>(i+1)+". "+m).join("\n")||"لا توجد ذكريات";
case"forget_memory":{const l=MEM[ctx.chat]||[];const i=(+a.index)-1;if(l[i]===undefined)return"رقم غير صحيح";l.splice(i,1);wj("memory.json",MEM);return"تم الحذف"}
case"set_reminder":{const at=Date.now()+Math.max(0.2,+a.minutes_from_now)*60000;REM.push({chat:ctx.chat,text:a.text,at});wj("reminders.json",REM);sched();return"تم الضبط: "+new Date(at).toLocaleString("ar-SA")}
case"list_reminders":return REM.filter(r=>r.chat===ctx.chat).map(r=>r.text+" - "+new Date(r.at).toLocaleString("ar-SA")).join("\n")||"لا توجد تذكيرات";
case"create_word":await sendFile(ctx.chat,nameOk(a.filename,".docx"),await docxBuf(a.content),"application/vnd.openxmlformats-officedocument.wordprocessingml.document");return"أُرسل ملف Word";
case"create_excel":{const X=require("xlsx");const rows=JSON.parse(a.rows_json);const wb=X.utils.book_new();const ws=X.utils.aoa_to_sheet(rows);ws["!views"]=[{RTL:true}];X.utils.book_append_sheet(wb,ws,"Sheet1");wb.Workbook={Views:[{RTL:true}]};
await sendFile(ctx.chat,nameOk(a.filename,".xlsx"),X.write(wb,{type:"buffer",bookType:"xlsx"}),"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");return"أُرسل ملف Excel"}
case"create_text_file":{const nm=String(a.filename||"file.txt").replace(/[\\/:*?"<>|]/g,"_");await sendFile(ctx.chat,nm,Buffer.from(a.content,"utf8"),"text/plain");return"أُرسل الملف"}
case"create_report":{const title=String(a.title||a.filename||"تقرير"),md=String(a.content||"");if(md.length<20)return"المحتوى فارغ أو قصير جدًا";const ft=a.footer===true||a.footer==="true"?FOOT:"";
const wd=await docxBuf("# "+title+"\n"+md+(ft?"\n\n"+ft:""));await sendFile(ctx.chat,nameOk(a.filename||title,".docx"),wd,"application/vnd.openxmlformats-officedocument.wordprocessingml.document");
let pd=Buffer.from(await require("./arpdf").makePdf("# "+title+"\n"+md));if(ft)pd=Buffer.from(await require("./arpdf").stampFooter(pd,ft));await sendFile(ctx.chat,nameOk(a.filename||title,".pdf"),pd,"application/pdf");
const link=SITE.publish("report",title,Buffer.from(mdHtml(title,md,ft),"utf8"),"text/html; charset=utf-8",".html");return"أُرسل Word وPDF"+(link?"، ورابط الصفحة الخاصة: "+link:" (الموقع الخاص غير مفعّل)")}
case"create_pdf":await sendFile(ctx.chat,nameOk(a.filename,".pdf"),Buffer.from(await require("./arpdf").makePdf(a.content)),"application/pdf");return"أُرسل ملف PDF (نصه صورة غير قابل للتحديد، وWord أنسب للتعديل)";
case"create_video":{const V=require("./video");if(!V.available())return"إنشاء الفيديو غير متاح هنا (ffmpeg غير مثبت).";const sl=normSlides(a.slides_json);tg("sendMessage",{chat_id:ctx.chat,text:"أجهّز الفيديو، قد يستغرق بضع دقائق…"});const buf=await V.makeVideo(sl,()=>tg("sendChatAction",{chat_id:ctx.chat,action:"upload_video"}));if(buf.length>49e6)return"الفيديو كبير (>50MB) ولا يمكن إرساله عبر تيليجرام. قلّل الشرائح.";await sendFile(ctx.chat,nameOk(a.filename,".mp4"),buf,"video/mp4","sendVideo","video");return"أُرسل الفيديو ("+sl.length+" شرائح)"}
case"create_pptx":{const sl=normSlides(a.slides_json);const buf=await require("./deck").buildDeck(sl,{theme:a.theme,footer:a.footer===true||a.footer==="true"?FOOT:""});await sendFile(ctx.chat,nameOk(a.filename,".pptx"),buf,"application/vnd.openxmlformats-officedocument.presentationml.presentation");return"أُرسل ملف PowerPoint ("+sl.length+" شريحة) بتصميم ملوّن ورسوم كرتونية مدمجة"}
case"create_html_game":{await sendFile(ctx.chat,nameOk(a.filename,".html"),Buffer.from(a.html,"utf8"),"text/html");const lk=SITE.publish("game",a.filename||"لعبة",Buffer.from(a.html,"utf8"),"text/html; charset=utf-8",".html");return"أُرسلت اللعبة: تُفتح بأي متصفح"+(lk?". رابطها الخاص: "+lk:"")}
case"stamp_pdf_footer":{const q=PDFQ[ctx.chat]||[];if(!q.length)return"لا توجد ملفات PDF مرسلة لإضافة الإشراف عليها. أرسل الملفات أولًا.";const ft=(a.footer_text&&a.footer_text.trim())||"إشراف أ/ شريف الدمرداش";let n=0;
for(const f of q){try{const out=await require("./arpdf").stampFooter(f.buf,ft);await sendFile(ctx.chat,nameOk(f.name.replace(/\.pdf$/i,""),"")+"-إشراف.pdf",Buffer.from(out),"application/pdf");n++}catch(e){await send(ctx.chat,"تعذّر "+f.name+": "+e.message)}}PDFQ[ctx.chat]=[];return"أُرسل "+n+" ملف/ملفات بعد إضافة الإشراف"}
case"generate_image":{if(!IMG_MODEL){try{const b=await require("./deck").aiImage(String(a.prompt||""));await sendFile(ctx.chat,"image.jpg",b,"image/jpeg","sendPhoto","photo");return"أُرسلت الصورة (مولّد مجاني، قد يتأخر أو يتوقف مؤقتًا)"}catch(e){return"المولّد المجاني مشغول الآن ("+e.message+"). أخبر المستخدم أنني أستطيع إضافة رسوم كرتونية مدمجة في العروض."}}return"توليد الصور غير مفعّل: ضع IMAGE_MODEL في .env (مثلًا dall-e-3 أو imagen-3.0-generate-002 حسب مزوّدك)";
const r=await fetch(BASE+"/images/generations",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+KEY},body:JSON.stringify({model:IMG_MODEL,prompt:a.prompt,n:1,response_format:"b64_json"})});const j=await r.json();const d=j.data&&j.data[0];if(!d)return"فشل توليد الصورة: "+JSON.stringify(j).slice(0,200);
const buf=d.b64_json?Buffer.from(d.b64_json,"base64"):Buffer.from(await(await fetch(d.url)).arrayBuffer());await sendFile(ctx.chat,"image.png",buf,"image/png","sendPhoto","photo");return"أُرسلت الصورة"}
case"calculate":{if(!/^[0-9+\-*/().%\s^e,]+$/i.test(a.expression))return"تعبير غير مسموح";return String(Function('"use strict";return ('+a.expression.replace(/\^/g,"**")+')')())}
case"get_datetime":return new Date().toLocaleString("ar-SA",{dateStyle:"full",timeStyle:"short"})+" ("+Intl.DateTimeFormat().resolvedOptions().timeZone+")";
default:return"أداة غير معروفة"}}catch(e){console.log("TOOL ERROR",n,"args:",JSON.stringify(a||{}).slice(0,300),"\n",e&&e.stack||e);return"فشلت الأداة: "+e.message+" (تحقق من صيغة المعاملات وأعد المحاولة)"}}
// reminders
let timers={};function sched(){Object.values(timers).forEach(clearTimeout);timers={};REM=REM.filter(r=>r.at>Date.now()-86400000);wj("reminders.json",REM);
REM.forEach((r,i)=>{if(r.done)return;timers[i]=setTimeout(async()=>{await send(r.chat,"⏰ تذكير: "+r.text);r.done=true;wj("reminders.json",REM.filter(x=>!x.done))},Math.max(0,Math.min(r.at-Date.now(),2147483000)))})}
// model
// ===== model fallback chain: Gemini -> Groq -> OpenRouter (providers without a key are skipped) =====
const list=(v,d)=>(v?String(v).split(",").map(x=>x.trim()).filter(Boolean):d);
const PROV=[];
PROV.push({name:"gemini",base:BASE,key:KEY,vision:true,models:[MODEL,...list(E.FALLBACK_MODELS,["gemini-flash-lite-latest"]).filter(x=>x!==MODEL)]});
if(E.GROQ_API_KEY)PROV.push({name:"groq",base:E.GROQ_BASE_URL||"https://api.groq.com/openai/v1",key:E.GROQ_API_KEY,models:list(E.GROQ_MODELS,["openai/gpt-oss-120b","llama-3.3-70b-versatile","qwen/qwen3-32b","llama-3.1-8b-instant"])});
if(E.OPENROUTER_API_KEY)PROV.push({name:"openrouter",base:E.OPENROUTER_BASE_URL||"https://openrouter.ai/api/v1",key:E.OPENROUTER_API_KEY,models:list(E.OPENROUTER_MODELS,["openai/gpt-oss-120b:free","meta-llama/llama-3.3-70b-instruct:free","qwen/qwen3-next-80b-a3b-instruct:free","google/gemma-3-27b-it:free"]),extra:{"HTTP-Referer":"https://flex-ai-bot","X-Title":"Flex AI"}});
if(E.EXTRA_BASE_URL&&E.EXTRA_API_KEY&&E.EXTRA_MODELS)PROV.push({name:"extra",base:E.EXTRA_BASE_URL.replace(/\/$/,""),key:E.EXTRA_API_KEY,models:list(E.EXTRA_MODELS,[])});
const COOL={};const uncool=k=>{if(COOL[k]&&COOL[k]-Date.now()>2*3600e3)delete COOL[k]};const cool=(k,ms)=>{COOL[k]=Date.now()+ms};const cooling=k=>COOL[k]&&COOL[k]>Date.now();
const hasImage=ms=>ms.some(m=>Array.isArray(m.content)&&m.content.some(c=>c.type==="image_url"));
function clean(messages,isGemini){return messages.map(m=>{if(isGemini)return m;const x={...m};if(x.tool_calls)x.tool_calls=x.tool_calls.map(t=>({id:t.id,type:"function",function:t.function}));delete x.extra_content;delete x.reasoning;delete x.reasoning_content;return x})}
let LASTP="";
// ---- live model lists: drop dead slugs, add currently free/available ones ----
const PREF=[/gpt-oss-120b/,/gemma-?4.*31b/,/nemotron.*(ultra|super)/,/llama-3\.3-70b/,/qwen.*(235b|next-80b|32b|3-)/,/gemma-?4/,/gpt-oss-20b/,/llama-3\.1-8b/,/nemotron/,/llama/,/qwen/,/gemma/];
const BAD=/whisper|guard|tts|embed|moderation|vision-preview|stealth|distil|orpheus|playai|safeguard|1\.7b|:thinking|image|audio|rerank/i;
const rank=id=>{const i=PREF.findIndex(r=>r.test(id));return i<0?99:i};
async function liveModels(pv){const hdr={Authorization:"Bearer "+pv.key};const r=await fetch(pv.base+"/models",{headers:hdr,signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error("models "+r.status);const j=await r.json();const arr=j.data||j.models||[];
if(pv.name==="openrouter"){return arr.filter(m=>m.pricing&&+m.pricing.prompt===0&&+m.pricing.completion===0&&(m.supported_parameters||[]).includes("tools")&&!BAD.test(m.id)&&m.id!=="openrouter/free"&&!m.id.startsWith("~")).sort((a,b)=>rank(a.id)-rank(b.id)||(b.context_length||0)-(a.context_length||0)).map(m=>m.id).slice(0,7)}
return arr.map(m=>m.id).filter(id=>id&&!BAD.test(id)).sort((a,b)=>rank(a)-rank(b)).slice(0,6)}
const STATIC={};let lastRefresh=0;
async function refreshModels(force){if(!force&&Date.now()-lastRefresh<10*60e3)return;lastRefresh=Date.now();
for(const pv of PROV){if(pv.name==="gemini"||pv.name==="extra"||!pv.key)continue;STATIC[pv.name]=STATIC[pv.name]||pv.models.slice();
try{const live=await liveModels(pv);if(!live.length)throw new Error("no models");const keep=STATIC[pv.name].filter(m=>live.includes(m));const merged=[...new Set([...keep,...live])];if(pv.name==="openrouter")merged.push("openrouter/free");pv.models=merged;console.log("models",pv.name,"->",merged.join(", "))}catch(e){console.log("models refresh failed",pv.name,e.message)}}}
setInterval(()=>refreshModels(true),6*3600e3);
setTimeout(()=>refreshModels(true),500);
const CORE=new Set(["web_search","search_trusted","read_webpage","calculate","get_datetime","list_reminders","forget_memory","save_memory","list_memory","create_word","create_pptx","create_report","create_pdf","create_excel","create_html_game","create_video","set_reminder","stamp_pdf_footer","browser_open","browser_read","browser_click","browser_type","browser_login"]);
const TSLIM=T.filter(t=>CORE.has(t.function.name)).map(t=>({type:"function",function:{name:t.function.name,description:String(t.function.description).slice(0,90),parameters:t.function.parameters}}));
function slimMsgs(ms){const sys=ms.filter(m=>m.role==="system");let rest=ms.filter(m=>m.role!=="system").slice(-10);while(rest.length&&rest[0].role==="tool")rest.shift();
const cut=m=>typeof m.content==="string"&&m.content.length>3500?{...m,content:m.content.slice(0,3500)+"…"}:m;return[...sys.map(m=>typeof m.content==="string"&&m.content.length>2600?{...m,content:m.content.slice(0,2600)}:m),...rest.map(cut)]}
async function chatCall(messages){let last="";const img=hasImage(messages);let tried=0;
for(let pass=0;pass<2;pass++){for(const pv of PROV){if(!pv.key||cooling("p:"+pv.name))continue;if(img&&!pv.vision)continue;
 for(const mdl of pv.models){const k=pv.name+":"+mdl;if(cooling(k))continue;tried++;
  let r,t;try{r=await fetch(pv.base+"/chat/completions",{method:"POST",signal:AbortSignal.timeout(90000),headers:{"Content-Type":"application/json",Authorization:"Bearer "+pv.key,...(pv.extra||{})},body:JSON.stringify({model:mdl,messages:pv.name==="gemini"?clean(messages,true):slimMsgs(clean(messages,false)),tools:pv.name==="gemini"?T:TSLIM,temperature:TEMP})});t=await r.text();if(!r.ok&&pv.name!=="gemini"&&(r.status===413||(r.status===429&&/too large|tokens per minute|TPM|Requested/i.test(t)))){const r2=await fetch(pv.base+"/chat/completions",{method:"POST",signal:AbortSignal.timeout(90000),headers:{"Content-Type":"application/json",Authorization:"Bearer "+pv.key,...(pv.extra||{})},body:JSON.stringify({model:mdl,messages:slimMsgs(clean(messages,false)).map(m=>m.role==="tool"?{role:"user",content:"[نتيجة أداة] "+m.content}:m.tool_calls?{role:"assistant",content:m.content||"(استدعاء أداة)"}:m),temperature:TEMP})});const t2=await r2.text();if(r2.ok){r=r2;t=t2;console.log("slim no-tools used",pv.name,mdl)}}}catch(e){last=pv.name+": "+e.message;cool(k,30000);continue}
  if(r.ok){let j;try{j=JSON.parse(t)}catch(_){cool(k,30000);continue}const m=j.choices&&j.choices[0]&&j.choices[0].message;if(!m){cool(k,30000);continue}if(pv.name+":"+mdl!==LASTP){LASTP=pv.name+":"+mdl;console.log("using",LASTP)}return m}
  last=pv.name+"/"+mdl+" "+r.status+" "+t.replace(/\s+/g," ").slice(0,160);console.log("chain:",last);
  if(r.status===401||r.status===403){cool("p:"+pv.name,6*3600e3);break}
  if(r.status===429)cool(k,/day|daily|quota/i.test(t)?3600e3:90e3);else if(r.status>=500)cool(k,45e3);else if(r.status===404||r.status===400||r.status===422)cool(k,3600e3*6);else cool(k,60e3)}}
 if(tried)break;await sleep(1500)}
if(!chatCall.retried){chatCall.retried=true;try{await refreshModels(true);for(const pv of PROV)for(const m of pv.models)uncool(pv.name+":"+m);return await chatCall(messages)}finally{chatCall.retried=false}}
throw new Error(tried?"كل النماذج مشغولة أو وصلت حدّها الآن. جرّب بعد قليل. آخر خطأ: "+last:"لا يوجد نموذج متاح الآن (كلها في فترة انتظار). أعد المحاولة بعد دقيقة.")}
async function transcribe(buf){const gk=E.GROQ_API_KEY;const base=STT_MODEL||!gk?BASE:"https://api.groq.com/openai/v1",key=STT_MODEL||!gk?KEY:gk,model=STT_MODEL||(gk?"whisper-large-v3-turbo":"");if(!model)return null;
const f=new FormData();f.append("model",model);f.append("language","ar");f.append("file",new Blob([buf],{type:"audio/ogg"}),"v.ogg");
const r=await fetch(base+"/audio/transcriptions",{method:"POST",headers:{Authorization:"Bearer "+key},body:f});const j=await r.json().catch(()=>({}));return j.text||null}
async function fileText(name,buf){const l=name.toLowerCase();
if(l.endsWith(".pdf"))return(await require("pdf-parse")(buf)).text;
if(l.endsWith(".docx"))return(await require("mammoth").extractRawText({buffer:buf})).value;
if(l.endsWith(".xlsx")||l.endsWith(".xls")){const X=require("xlsx");const wb=X.read(buf);return wb.SheetNames.map(s=>"## "+s+"\n"+X.utils.sheet_to_csv(wb.Sheets[s])).join("\n")}
return buf.toString("utf8")}
async function handle(msg){const chat=String(msg.chat.id),uid=String(msg.from&&msg.from.id);
if(!ALLOWED.includes(uid)){console.log("denied sender id:",uid,(msg.from&&msg.from.username)||"");await send(chat,"هذا البوت خاص. معرّفك: "+uid+"\nلتفعيله، ضع هذا الرقم في ALLOWED_IDS داخل ملف .env ثم أعد التشغيل.");return}
let text=msg.text||msg.caption||"";let img=null;
if(text==="/start"||text==="/help"){await send(chat,"أهلًا أستاذ شريف 👋 أنا Flex AI. أرسل نصًا أو صوتًا أو صورة أو ملف PDF/Word/Excel. أبحث في الويب وألخص الروابط، أحفظ ذاكرة عنك، أضبط تذكيرات، وأنشئ ملفات Word/Excel. /new لبدء محادثة جديدة.");return}

{const m=text.match(/^\/(vault|savelogin|logins|deletelogin|lock)(?:@\w+)?(?:\s+([\s\S]*))?$/);
if(m){const arg=(m[2]||"").trim();const wipe=()=>tg("deleteMessage",{chat_id:chat,message_id:msg.message_id}).catch(()=>{});
if(m[1]==="vault"){await wipe();if(arg.length<8){await send(chat,"أرسل: /vault ثم عبارة مرور رئيسية (8 أحرف أو أكثر). أول مرة تُنشئ الخزنة. حذفت رسالتك.");return}
const r=VT.unlock(arg);await send(chat,r==="created"?"أُنشئت الخزنة وفُتحت. احفظ العبارة: لا يمكن استرجاعها.":r==="unlocked"?"فُتحت الخزنة.":"عبارة المرور خاطئة.");return}
if(m[1]==="lock"){VT.lock();await send(chat,"قُفلت الخزنة.");return}
if(m[1]==="savelogin"){await wipe();const p=arg.split(/\s+/);if(p.length<3){await send(chat,"الصيغة: /savelogin الموقع المستخدم كلمة_السر\n(كلمة السر بدون مسافات). حذفت رسالتك.");return}
if(!VT.isUnlocked()){await send(chat,"افتح الخزنة أولًا بـ /vault عبارة_المرور.");return}
VT.save(p[0],p[1],p.slice(2).join(" "));await send(chat,"حُفظ تسجيل الدخول لـ "+VT.norm(p[0])+" ("+p[1]+"). حذفت رسالتك. لن أعرض كلمة السر مجددًا.");return}
if(!VT.isUnlocked()){await send(chat,"الخزنة مقفلة. /vault عبارة_المرور");return}
if(m[1]==="logins"){const l=VT.list();await send(chat,l.length?l.map(x=>"• "+x.site+" — "+x.user).join("\n"):"لا توجد تسجيلات محفوظة.");return}
if(m[1]==="deletelogin"){await send(chat,VT.del(arg)?"حُذف.":"غير موجود.");return}}}
if(text==="/new"){HIST[chat]=[];wj("history.json",HIST);await send(chat,"بدأت محادثة جديدة.");return}
tg("sendChatAction",{chat_id:chat,action:"typing"});
try{
if(msg.voice||msg.audio){const t=await transcribe(await dl((msg.voice||msg.audio).file_id));if(!t){await send(chat,"استلمت رسالة صوتية، لكن تحويل الصوت لنص غير مفعّل. أضف GROQ_API_KEY (مجاني) أو اكتب رسالتك.");return}text=t+(text?"\n"+text:"")}
if(msg.photo){const p=msg.photo[msg.photo.length-1];img="data:image/jpeg;base64,"+(await dl(p.file_id)).toString("base64");if(!text)text="صف هذه الصورة وحلّلها."}
if(msg.document){const d=msg.document;if(d.file_size>15e6){await send(chat,"الملف أكبر من 15 MB.");return}const buf=await dl(d.file_id);
if((d.mime_type||"").startsWith("image/")){img="data:"+d.mime_type+";base64,"+buf.toString("base64")}else{if((d.file_name||"").toLowerCase().endsWith(".pdf")||d.mime_type==="application/pdf"){(PDFQ[chat]=PDFQ[chat]||[]).push({name:d.file_name||"file.pdf",buf});if(PDFQ[chat].length>20)PDFQ[chat].shift()}const ft=(await fileText(d.file_name||"f.txt",buf)).slice(0,40000);text="الملف المرفق «"+(d.file_name||"")+"»:\n"+ft+"\n\n"+(text||"لخّص هذا الملف.")}}
if(!text&&!img)return;
const h=HIST[chat]=HIST[chat]||[];const mem=(MEM[chat]||[]).map(m=>"- "+m).join("\n");
const sys=SYS+"\nالتاريخ الآن: "+new Date().toLocaleString("ar-SA",{dateStyle:"full",timeStyle:"short"})+(mem?"\n\nما تذكره عن المستخدم:\n"+mem:"");
const msgs=[{role:"system",content:sys},...h.slice(-20),{role:"user",content:img?[{type:"text",text},{type:"image_url",image_url:{url:img}}]:text}];
let final="";
for(let round=0;round<10;round++){const m=await chatCall(msgs);msgs.push(m);if(!m.tool_calls||!m.tool_calls.length){final=m.content||"(لا رد)";break}
for(const c of m.tool_calls){let a={};let bad=false;try{a=JSON.parse(c.function.arguments||"{}")}catch(_){bad=true;console.log("BAD TOOL ARGS",c.function.name,String(c.function.arguments).slice(0,200))}tg("sendChatAction",{chat_id:chat,action:"typing"});msgs.push({role:"tool",tool_call_id:c.id,content:bad?"المعاملات ليست JSON صالحًا. أعد استدعاء الأداة بـ JSON صحيح.":VT.scrub(String(await runTool(c.function.name,a,{chat}))).slice(0,9000)})}}
h.push({role:"user",content:text},{role:"assistant",content:final});HIST[chat]=h.slice(-40);wj("history.json",HIST);await send(chat,final||"(انتهت الخطوات)")
}catch(e){await send(chat,"⚠ "+e.message)}}

// hosting helpers: health endpoint for hosts that need an open port, plus self-ping to avoid idle sleep
if(E.PORT||SITE.enabled()){const PT=+(E.PORT||3000);require("http").createServer((q,r)=>{try{SITE.handle(q,r)}catch(e){console.log("http error",e.message);try{r.writeHead(500);r.end("error")}catch(_){}}}).listen(PT,()=>console.log("http on",PT,SITE.enabled()?"(private site enabled)":""));
if(E.RENDER_EXTERNAL_URL)setInterval(()=>fetch(E.RENDER_EXTERNAL_URL+"/health").catch(()=>{}),10*60*1000)}
(async()=>{sched();let off=0;console.log("Flex AI bot running. Model:",MODEL);tg("getMe",{}).then(j=>console.log("getMe:",j.ok?"@"+j.result.username:j.description)).catch(e=>console.log("getMe err",e.message));tg("deleteWebhook",{}).then(j=>console.log("deleteWebhook:",j.ok)).catch(()=>{});
for(;;){try{const j=await tg("getUpdates",{offset:off,timeout:30,allowed_updates:["message"]});if(!j.ok){console.log("telegram:",j.description);await sleep(5000);continue}
if(j.result.length)console.log("updates:",j.result.length);for(const u of j.result){off=u.update_id+1;if(u.message)handle(u.message).catch(e=>console.log(e.message))}}catch(e){console.log("net:",e.message);await sleep(3000)}}})();
