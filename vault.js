// Encrypted login store: AES-256-GCM, key from master passphrase via scrypt. Secrets never go to the model.
const crypto=require("crypto"),fs=require("fs"),path=require("path");
const FILE=path.join(__dirname,"data","logins.enc");let KEY=null,SALT=null,DB=null;
const derive=(pw,salt)=>crypto.scryptSync(pw,salt,32,{N:2**15,r:8,p:1,maxmem:128*1024*1024});
function enc(obj){const iv=crypto.randomBytes(12),c=crypto.createCipheriv("aes-256-gcm",KEY,iv);const ct=Buffer.concat([c.update(JSON.stringify(obj),"utf8"),c.final()]);return JSON.stringify({v:1,salt:SALT.toString("base64"),iv:iv.toString("base64"),tag:c.getAuthTag().toString("base64"),ct:ct.toString("base64")})}
function persist(){fs.mkdirSync(path.dirname(FILE),{recursive:true});fs.writeFileSync(FILE,enc(DB),{mode:0o600})}
function unlock(pw){let j=null;try{j=JSON.parse(fs.readFileSync(FILE,"utf8"))}catch(_){}
if(!j){SALT=crypto.randomBytes(16);KEY=derive(pw,SALT);DB={logins:{}};persist();return"created"}
SALT=Buffer.from(j.salt,"base64");const k=derive(pw,SALT);try{const d=crypto.createDecipheriv("aes-256-gcm",k,Buffer.from(j.iv,"base64"));d.setAuthTag(Buffer.from(j.tag,"base64"));DB=JSON.parse(Buffer.concat([d.update(Buffer.from(j.ct,"base64")),d.final()]).toString("utf8"));KEY=k;return"unlocked"}catch(_){return"wrong"}}
let T=null;const lock=()=>{KEY=null;DB=null;clearTimeout(T)};const isUnlocked=()=>{if(DB){clearTimeout(T);T=setTimeout(lock,30*60*1000);T.unref&&T.unref()}return !!DB};
const norm=s=>String(s||"").toLowerCase().replace(/^https?:\/\//,"").replace(/^www\./,"").split("/")[0];
function save(site,user,pass){DB.logins[norm(site)]={user,pass};persist()}
const del=site=>{const k=norm(site);const had=!!DB.logins[k];delete DB.logins[k];persist();return had};
const list=()=>Object.entries(DB.logins).map(([s,v])=>({site:s,user:v.user}));
// match only when the page host equals the saved host or is a subdomain of it
function forHost(host){host=norm(host);for(const [s,v] of Object.entries(DB.logins)){if(host===s||host.endsWith("."+s))return{site:s,...v}}return null}
function scrub(t){if(!DB)return t;for(const x of Object.values(DB.logins)){for(const sec of [x.pass]){if(!sec||sec.length<4)continue;for(const f of [sec,encodeURIComponent(sec),encodeURI(sec),escape(sec)])t=t.split(f).join("•••")}}return t}
module.exports={scrub,unlock,lock,isUnlocked,save,del,list,forHost,norm};
