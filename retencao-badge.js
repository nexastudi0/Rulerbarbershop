const RETENTION_DAYS = 30;
function retentionParseDate(value){if(!value)return null;const d=new Date(value.includes("T")?value:`${value}T12:00:00`);return Number.isNaN(d.getTime())?null:d;}
function retentionDaysSince(date,now=new Date()){return Math.floor((now-date)/86400000);}
function retentionCandidates(){
 const clients=JSON.parse(localStorage.getItem("ruler_clients")||"[]");
 const users=JSON.parse(localStorage.getItem("ruler_client_users")||"[]");
 const appts=JSON.parse(localStorage.getItem("ruler_appointments")||"[]");
 const map=new Map();
 const put=(id,data)=>{const key=(data.email||data.phone||id||data.name||"").toLowerCase();if(!key)return;map.set(key,{...(map.get(key)||{}),...data,key});};
 clients.forEach(c=>put(c.id,{id:c.id,name:c.name,phone:c.phone,email:c.email,lastService:c.service,lastDate:c.date}));
 users.forEach(u=>put(u.id,{id:u.id,name:u.name,phone:u.phone,email:u.email}));
 appts.forEach(a=>put(a.clientId,{id:a.clientId,name:a.clientName,phone:a.clientPhone,email:a.clientEmail}));
 const now=new Date();
 return [...map.values()].map(c=>{
   const related=appts.filter(a=>(c.id&&a.clientId===c.id)||(c.email&&a.clientEmail===c.email)||(c.phone&&String(a.clientPhone).replace(/\D/g,"")===String(c.phone).replace(/\D/g,"")));
   const completed=related.filter(a=>a.status==="concluido").map(a=>retentionParseDate(a.completedAt||a.date)).filter(Boolean).sort((a,b)=>b-a);
   const manual=retentionParseDate(c.lastDate);
   const last=completed[0]||manual;
   const future=related.some(a=>["confirmado","em_atendimento"].includes(a.status)&&retentionParseDate(`${a.date}T${a.time||"00:00"}`)>=now);
   return {...c,lastDate:last,days:last?retentionDaysSince(last,now):null,future};
 }).filter(c=>c.lastDate&&c.days>=RETENTION_DAYS&&!c.future);
}
function updateRetentionBadges(){const n=retentionCandidates().length;document.querySelectorAll("#inactiveNavBadge,#inactiveCardBadge").forEach(e=>{e.textContent=n;e.classList.toggle("hidden",n===0);});}
updateRetentionBadges();