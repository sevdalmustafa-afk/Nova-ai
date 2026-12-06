const form=document.querySelector("#form");
const input=document.querySelector("#input");
const conversation=document.querySelector("#conversation");
const welcome=document.querySelector("#welcome");
const statusEl=document.querySelector("#status");
const send=document.querySelector("#send");
const history=[];
function addMessage(role,text){const el=document.createElement("div");el.className="message "+role;el.textContent=text;conversation.append(el);el.scrollIntoView({behavior:"smooth",block:"nearest"});}
async function health(){try{const r=await fetch("/api/health");const d=await r.json();statusEl.textContent=d.modelConfigured?"KI verbunden":"Server online · Demo";statusEl.parentElement.classList.add("online");}catch{statusEl.textContent="Server nicht erreichbar";}}
async function submitMessage(text){const value=text.trim();if(!value)return;welcome.hidden=true;input.value="";input.style.height="auto";history.push({role:"user",content:value});addMessage("user",value);send.disabled=true;send.textContent="…";const pending=document.createElement("div");pending.className="message assistant";pending.textContent="NOVA denkt nach …";conversation.append(pending);try{const r=await fetch("/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({messages:history})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Anfrage fehlgeschlagen");pending.textContent=d.reply||"Keine Antwort erhalten.";history.push({role:"assistant",content:pending.textContent});statusEl.textContent=d.mode==="live"?"KI verbunden":"Demo-Modus";}catch(e){pending.textContent="Ich konnte den Server gerade nicht erreichen: "+e.message;history.pop();}finally{send.disabled=false;send.textContent="↑";input.focus();}}
form.addEventListener("submit",e=>{e.preventDefault();submitMessage(input.value);});
input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,140)+"px";});
document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>submitMessage(b.dataset.prompt)));
health();