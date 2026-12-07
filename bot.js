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
PDF بإشراف: حين يرسل ملفات PDF ويطلب إضافة «إشراف أ/ شريف الدمرداش» أو الإشراف أو الاسم أسفل الصفحات، استخدم أداة stamp_pdf_footer مباشرة (يعالج كل الملفات المرسلة ويعيد ملفًا لكل ملف) دون أن تسأل.\nالعروض والألعاب: للعروض استخدم create_pptx (شرائح قصيرة، 5-8 نقاط كحد أقصى للشريحة)، وللألعاب التعليمية create_html_game بصفحة واحدة تعمل دون إنترنت بتصميم أزرق وأبيض واتجاه RTL وأزرار كبيرة مناسبة لطفل في الصف الثالث، وللمذكرات create_word. الفيديو التعليمي غير متاح؛ اعرض بديلًا (عرض PowerPoint أو لعبة HTML) بجملة واحدة.\nالملفات: حين يطلب ملف Word أو Excel أنشئه بالأداة وأرسله، ولا تكتفِ بالنص.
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
const T=[
["web_search","Search the web for current information.",{query:"string"}],
["read_webpage","Fetch a web page (or PDF link) and return its text. Use it to summarize links.",{url:"string"}],
["save_memory","Save a lasting fact or preference about the user.",{fact:"string"}],
["list_memory","List saved memories with numbers.",{}],
["forget_memory","Delete a saved memory by number.",{index:"number"}],
["set_reminder","Set a reminder; the bot sends a message at that time. Give minutes from now.",{text:"string",minutes_from_now:"number"}],
["list_reminders","List pending reminders.",{}],
["create_word","Create a Word (.docx) file, RTL Arabic. content uses simple markdown: # heading, - bullets, plain paragraphs.",{filename:"string",content:"string"}],
["create_excel","Create an Excel (.xlsx) file. rows_json is a JSON array of arrays (first row = headers).",{filename:"string",rows_json:"string"}],
["create_text_file","Create a text/markdown/html/csv file.",{filename:"string with extension",content:"string"}],
["create_pdf","Create a PDF (Arabic RTL, pages rendered as images so text is not selectable). content uses # heading, - bullets, paragraphs.",{filename:"string",content:"string"}],
["create_pptx","Create a PowerPoint (.pptx) lesson deck, RTL Arabic, blue/white. slides_json is a JSON array like [{\"title\":\"...\",\"bullets\":[\"...\"],\"notes\":\"...\"}]. First slide is the cover.",{filename:"string",slides_json:"string"}],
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
async function runTool(n,a,ctx){try{switch(n){
case"web_search":{const r=await fetch("https://html.duckduckgo.com/html/?q="+encodeURIComponent(a.query),{headers:UA,signal:AbortSignal.timeout(20000)});const h=await r.text();const out=[];const re=/<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;let m;
while((m=re.exec(h))&&out.length<6){let u=m[1];const q=u.match(/uddg=([^&]+)/);if(q)u=decodeURIComponent(q[1]);out.push(strip(m[2])+"\n"+u+"\n"+strip(m[3]))}return out.length?out.join("\n\n"):"لا نتائج"}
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
case"create_pdf":await sendFile(ctx.chat,nameOk(a.filename,".pdf"),Buffer.from(await require("./arpdf").makePdf(a.content)),"application/pdf");return"أُرسل ملف PDF (نصه صورة غير قابل للتحديد، وWord أنسب للتعديل)";
case"create_pptx":{const P=require("pptxgenjs");const sl=JSON.parse(a.slides_json);const pp=new P();pp.layout="LAYOUT_WIDE";pp.rtlMode=true;const B="0B3D91";
sl.forEach((d,i)=>{const s=pp.addSlide();if(i===0){s.background={color:B};s.addText(d.title||"",{x:0.6,y:2.3,w:12.1,h:1.6,fontSize:44,bold:true,color:"FFFFFF",align:"center",rtlMode:true,fontFace:"Tahoma"});if(d.bullets&&d.bullets.length)s.addText(d.bullets.join(" - "),{x:0.6,y:4.1,w:12.1,h:1,fontSize:24,color:"DCE8FA",align:"center",rtlMode:true,fontFace:"Tahoma"})}
else{s.background={color:"FFFFFF"};s.addShape(pp.ShapeType.rect,{x:0,y:0,w:13.33,h:1.2,fill:{color:B}});s.addText(d.title||"",{x:0.5,y:0.1,w:12.3,h:1,fontSize:32,bold:true,color:"FFFFFF",align:"right",rtlMode:true,fontFace:"Tahoma"});
if(d.bullets&&d.bullets.length)s.addText(d.bullets.map(b=>({text:b,options:{bullet:true,breakLine:true}})),{x:0.7,y:1.6,w:11.9,h:5.2,fontSize:26,color:"0D1B2A",align:"right",rtlMode:true,valign:"top",fontFace:"Tahoma",paraSpaceAfter:12})}
if(d.notes)s.addNotes(d.notes)});
await sendFile(ctx.chat,nameOk(a.filename,".pptx"),Buffer.from(await pp.write({outputType:"nodebuffer"})),"application/vnd.openxmlformats-officedocument.presentationml.presentation");return"أُرسل ملف PowerPoint ("+sl.length+" شريحة)"}
case"create_html_game":{await sendFile(ctx.chat,nameOk(a.filename,".html"),Buffer.from(a.html,"utf8"),"text/html");return"أُرسلت اللعبة: تُفتح بأي متصفح"}
case"stamp_pdf_footer":{const q=PDFQ[ctx.chat]||[];if(!q.length)return"لا توجد ملفات PDF مرسلة لإضافة الإشراف عليها. أرسل الملفات أولًا.";const ft=(a.footer_text&&a.footer_text.trim())||"إشراف أ/ شريف الدمرداش";let n=0;
for(const f of q){try{const out=await require("./arpdf").stampFooter(f.buf,ft);await sendFile(ctx.chat,nameOk(f.name.replace(/\.pdf$/i,""),"")+"-إشراف.pdf",Buffer.from(out),"application/pdf");n++}catch(e){await send(ctx.chat,"تعذّر "+f.name+": "+e.message)}}PDFQ[ctx.chat]=[];return"أُرسل "+n+" ملف/ملفات بعد إضافة الإشراف"}
case"generate_image":{if(!IMG_MODEL)return"توليد الصور غير مفعّل: ضع IMAGE_MODEL في .env (مثلًا dall-e-3 أو imagen-3.0-generate-002 حسب مزوّدك)";
const r=await fetch(BASE+"/images/generations",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+KEY},body:JSON.stringify({model:IMG_MODEL,prompt:a.prompt,n:1,response_format:"b64_json"})});const j=await r.json();const d=j.data&&j.data[0];if(!d)return"فشل توليد الصورة: "+JSON.stringify(j).slice(0,200);
const buf=d.b64_json?Buffer.from(d.b64_json,"base64"):Buffer.from(await(await fetch(d.url)).arrayBuffer());await sendFile(ctx.chat,"image.png",buf,"image/png","sendPhoto","photo");return"أُرسلت الصورة"}
case"calculate":{if(!/^[0-9+\-*/().%\s^e,]+$/i.test(a.expression))return"تعبير غير مسموح";return String(Function('"use strict";return ('+a.expression.replace(/\^/g,"**")+')')())}
case"get_datetime":return new Date().toLocaleString("ar-SA",{dateStyle:"full",timeStyle:"short"})+" ("+Intl.DateTimeFormat().resolvedOptions().timeZone+")";
default:return"أداة غير معروفة"}}catch(e){return"فشلت الأداة: "+e.message}}
// reminders
let timers={};function sched(){Object.values(timers).forEach(clearTimeout);timers={};REM=REM.filter(r=>r.at>Date.now()-86400000);wj("reminders.json",REM);
REM.forEach((r,i)=>{if(r.done)return;timers[i]=setTimeout(async()=>{await send(r.chat,"⏰ تذكير: "+r.text);r.done=true;wj("reminders.json",REM.filter(x=>!x.done))},Math.max(0,Math.min(r.at-Date.now(),2147483000)))})}
// model
// ===== model fallback chain: Gemini -> Groq -> Cerebras -> OpenRouter (providers without a key are skipped) =====
const list=(v,d)=>(v?String(v).split(",").map(x=>x.trim()).filter(Boolean):d);
const PROV=[];
PROV.push({name:"gemini",base:BASE,key:KEY,vision:true,models:[MODEL,...list(E.FALLBACK_MODELS,["gemini-flash-lite-latest"]).filter(x=>x!==MODEL)]});
if(E.GROQ_API_KEY)PROV.push({name:"groq",base:E.GROQ_BASE_URL||"https://api.groq.com/openai/v1",key:E.GROQ_API_KEY,models:list(E.GROQ_MODELS,["openai/gpt-oss-120b","llama-3.3-70b-versatile","qwen/qwen3-32b","llama-3.1-8b-instant"])});
if(E.CEREBRAS_API_KEY)PROV.push({name:"cerebras",base:E.CEREBRAS_BASE_URL||"https://api.cerebras.ai/v1",key:E.CEREBRAS_API_KEY,models:list(E.CEREBRAS_MODELS,["gpt-oss-120b","qwen-3-235b-a22b-instruct-2507","llama-3.3-70b"])});
if(E.OPENROUTER_API_KEY)PROV.push({name:"openrouter",base:E.OPENROUTER_BASE_URL||"https://openrouter.ai/api/v1",key:E.OPENROUTER_API_KEY,models:list(E.OPENROUTER_MODELS,["openai/gpt-oss-120b:free","meta-llama/llama-3.3-70b-instruct:free","qwen/qwen3-next-80b-a3b-instruct:free","google/gemma-3-27b-it:free"]),extra:{"HTTP-Referer":"https://flex-ai-bot","X-Title":"Flex AI"}});
if(E.EXTRA_BASE_URL&&E.EXTRA_API_KEY&&E.EXTRA_MODELS)PROV.push({name:"extra",base:E.EXTRA_BASE_URL.replace(/\/$/,""),key:E.EXTRA_API_KEY,models:list(E.EXTRA_MODELS,[])});
const COOL={};const cool=(k,ms)=>{COOL[k]=Date.now()+ms};const cooling=k=>COOL[k]&&COOL[k]>Date.now();
const hasImage=ms=>ms.some(m=>Array.isArray(m.content)&&m.content.some(c=>c.type==="image_url"));
function clean(messages,isGemini){return messages.map(m=>{if(isGemini)return m;const x={...m};if(x.tool_calls)x.tool_calls=x.tool_calls.map(t=>({id:t.id,type:"function",function:t.function}));delete x.extra_content;delete x.reasoning;delete x.reasoning_content;return x})}
let LASTP="";
async function chatCall(messages){let last="";const img=hasImage(messages);let tried=0;
for(let pass=0;pass<2;pass++){for(const pv of PROV){if(!pv.key||cooling("p:"+pv.name))continue;if(img&&!pv.vision)continue;
 for(const mdl of pv.models){const k=pv.name+":"+mdl;if(cooling(k))continue;tried++;
  let r,t;try{r=await fetch(pv.base+"/chat/completions",{method:"POST",signal:AbortSignal.timeout(90000),headers:{"Content-Type":"application/json",Authorization:"Bearer "+pv.key,...(pv.extra||{})},body:JSON.stringify({model:mdl,messages:clean(messages,pv.name==="gemini"),tools:T,temperature:TEMP})});t=await r.text()}catch(e){last=pv.name+": "+e.message;cool(k,30000);continue}
  if(r.ok){let j;try{j=JSON.parse(t)}catch(_){cool(k,30000);continue}const m=j.choices&&j.choices[0]&&j.choices[0].message;if(!m){cool(k,30000);continue}if(pv.name+":"+mdl!==LASTP){LASTP=pv.name+":"+mdl;console.log("using",LASTP)}return m}
  last=pv.name+"/"+mdl+" "+r.status+" "+t.replace(/\s+/g," ").slice(0,160);console.log("chain:",last);
  if(r.status===401||r.status===403){cool("p:"+pv.name,6*3600e3);break}
  if(r.status===429)cool(k,/day|daily|quota/i.test(t)?3600e3:90e3);else if(r.status>=500)cool(k,45e3);else if(r.status===404||r.status===400||r.status===422)cool(k,3600e3*6);else cool(k,60e3)}}
 if(tried)break;await sleep(1500)}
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
for(let round=0;round<6;round++){const m=await chatCall(msgs);msgs.push(m);if(!m.tool_calls||!m.tool_calls.length){final=m.content||"(لا رد)";break}
for(const c of m.tool_calls){let a={};try{a=JSON.parse(c.function.arguments||"{}")}catch(_){}tg("sendChatAction",{chat_id:chat,action:"typing"});msgs.push({role:"tool",tool_call_id:c.id,content:String(await runTool(c.function.name,a,{chat})).slice(0,9000)})}}
h.push({role:"user",content:text},{role:"assistant",content:final});HIST[chat]=h.slice(-40);wj("history.json",HIST);await send(chat,final||"(انتهت الخطوات)")
}catch(e){await send(chat,"⚠ "+e.message)}}

// hosting helpers: health endpoint for hosts that need an open port, plus self-ping to avoid idle sleep
if(E.PORT){require("http").createServer((q,r)=>{r.writeHead(200,{"content-type":"text/plain"});r.end("ok")}).listen(+E.PORT,()=>console.log("health on",E.PORT));
if(E.RENDER_EXTERNAL_URL)setInterval(()=>fetch(E.RENDER_EXTERNAL_URL+"/health").catch(()=>{}),10*60*1000)}
(async()=>{sched();let off=0;console.log("Flex AI bot running. Model:",MODEL);tg("getMe",{}).then(j=>console.log("getMe:",j.ok?"@"+j.result.username:j.description)).catch(e=>console.log("getMe err",e.message));tg("deleteWebhook",{}).then(j=>console.log("deleteWebhook:",j.ok)).catch(()=>{});
for(;;){try{const j=await tg("getUpdates",{offset:off,timeout:30,allowed_updates:["message"]});if(!j.ok){console.log("telegram:",j.description);await sleep(5000);continue}
if(j.result.length)console.log("updates:",j.result.length);for(const u of j.result){off=u.update_id+1;if(u.message)handle(u.message).catch(e=>console.log(e.message))}}catch(e){console.log("net:",e.message);await sleep(3000)}}})();
