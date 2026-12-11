/* Velmora Suites website → n8n production webhook.
   This URL was supplied by the user. Never add credentials or payment secrets here. */
const WEBHOOK_URL = "https://edutrace-n8n.onrender.com/webhook/hotel-ai-operations";
const $ = (s) => document.querySelector(s);
const today = new Date();
const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0,10);
const checkInEl = $("#checkIn"), checkOutEl = $("#checkOut");
checkInEl.min = localDate; checkOutEl.min = localDate;
checkInEl.addEventListener("change", () => {
  if (!checkInEl.value) return;
  const d = new Date(checkInEl.value + "T00:00:00"); d.setDate(d.getDate()+1);
  const minOut = new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
  checkOutEl.min = minOut;
  if (checkOutEl.value && checkOutEl.value <= checkInEl.value) checkOutEl.value = "";
});
$("#year").textContent = new Date().getFullYear();
$("#menuToggle").addEventListener("click", () => { const nav=$("#mainNav"); nav.classList.toggle("open"); $("#menuToggle").setAttribute("aria-expanded",nav.classList.contains("open")?"true":"false"); });
document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>$("#mainNav").classList.remove("open")));

function showFeedback(el, message, ok=false){el.textContent=message;el.style.color=ok?"#496b52":"#9b6634";}
async function postToHotel(payload, feedbackEl){
  showFeedback(feedbackEl,"Sending your request…");
  try{
    const response=await fetch(WEBHOOK_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const raw=await response.text(); let data={}; try{data=raw?JSON.parse(raw):{}}catch{data={reply:raw};}
    // n8n may return the response item as a one-element array. Normalize both shapes.
    if(Array.isArray(data)) data=data[0]||{};
    if(!response.ok) throw new Error(data.message||data.error||`Request failed (${response.status})`);
    const reply=data.reply||data.message||data.response||data.text||"Your request has reached the hotel system.";
    showFeedback(feedbackEl,reply,true); return data;
  }catch(err){showFeedback(feedbackEl,"We couldn't connect to the reservation service. Please try again shortly or contact the hotel team.");return null;}
}

function formatNaira(value){
  const n=Number(value);
  return Number.isFinite(n)&&n>0 ? "₦"+new Intl.NumberFormat("en-NG",{maximumFractionDigits:0}).format(n) : "Rate on request";
}
function renderRoomCatalog(data){
  const grid=$("#roomGrid"), status=$("#roomCatalogStatus"), select=document.querySelector('#bookingForm select[name="room_type"]');
  const types=Array.isArray(data.room_types)?data.room_types:[];
  grid.replaceChildren();
  if(!types.length){
    status.textContent="Our room catalogue is temporarily unavailable. Please contact the hotel team.";
    return;
  }
  const options=[new Option("Any available suite","Any available suite")];
  types.forEach((room,i)=>{
    const name=String(room.room_type||"Suite");
    options.push(new Option(name,name));
    const slug=name.toLowerCase();
    const photoClass=slug.includes("presidential")?"photo-presidential":slug.includes("executive")?"photo-executive":"photo-deluxe";
    const card=document.createElement("article"); card.className="room-card";
    const photo=document.createElement("div"); photo.className="room-photo "+photoClass;
    const photoLabel=document.createElement("span"); photoLabel.className="photo-label";
    photoLabel.textContent=String(i+1).padStart(2,"0")+" / "+name.toUpperCase();
    photo.append(photoLabel);
    const info=document.createElement("div"); info.className="room-info";
    const copy=document.createElement("div");
    const heading=document.createElement("h3"); heading.textContent=name;
    const desc=document.createElement("p"); desc.textContent="A thoughtfully appointed suite for a comfortable stay.";
    copy.append(heading,desc);
    const link=document.createElement("a"); link.href="#booking"; link.className="round-link"; link.setAttribute("aria-label","Book "+name); link.textContent="↗";
    info.append(copy,link);
    const meta=document.createElement("div"); meta.className="room-meta";
    const capacity=document.createElement("span"); capacity.textContent="Up to "+Number(room.max_capacity||0)+" guests";
    const count=document.createElement("span"); count.textContent=Number(room.room_count||0)+" demonstration rooms";
    const rate=document.createElement("span"); rate.textContent=formatNaira(room.starting_price ?? room.starting_rate)+" / night";
    meta.append(capacity,count,rate);
    card.append(photo,info,meta);
    grid.append(card);
  });
  select.replaceChildren(...options);
  status.textContent="Room catalogue loaded from the live inventory source.";
}
async function loadRoomCatalog(){
  const status=$("#roomCatalogStatus");
  const result=await postToHotel({channel:"website",action:"ROOM_CATALOG",message:"Load the current room catalogue."},status);
  if(result) renderRoomCatalog(result);
}

function bookingPayload(action){
  const f=new FormData($("#bookingForm"));
  return {channel:"website",action,message:action==="AVAILABILITY"?"Please check available rooms for my selected dates and guest count.":"I would like to request a room reservation.",check_in:f.get("check_in"),check_out:f.get("check_out"),number_of_guests:Number(f.get("guests")),room_type:f.get("room_type"),guest_name:String(f.get("guest_name")||"").trim(),email:String(f.get("email")||"").trim().toLowerCase(),phone:String(f.get("phone")||"").trim(),request_id:"WEB-"+(crypto.randomUUID?crypto.randomUUID():Date.now())};
}
function validateDates(p){if(!p.check_in||!p.check_out||p.check_out<=p.check_in){showFeedback($("#availabilityFeedback"),"Please choose a check-out date after your check-in date.");return false;}return true;}
$("#availabilityCheck").addEventListener("click",async()=>{const p=bookingPayload("AVAILABILITY");if(validateDates(p))await postToHotel(p,$("#availabilityFeedback"));});
$("#bookingForm").addEventListener("submit",async e=>{e.preventDefault();const p=bookingPayload("NEW_BOOKING");if(!validateDates(p))return;if(!p.guest_name||(!p.email&&!p.phone)){showFeedback($("#availabilityFeedback"),"Please provide your name and at least an email address or phone number.");return;}const r=await postToHotel(p,$("#availabilityFeedback"));if(r&&r.reply&&r.reply.toLowerCase().includes("recorded as pending")){/* keep values visible so guest can retain their details */}});

$("#contactForm").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const p={channel:"website",action:"HUMAN_ESCALATION",message:String(f.get("message")),guest_name:String(f.get("guest_name")),email:String(f.get("guest_email")).trim().toLowerCase(),phone:String(f.get("guest_phone")||"").trim(),request_id:"ENQ-"+Date.now()};const r=await postToHotel(p,$("#contactFeedback"));if(r)e.currentTarget.reset();});

const chatPanel=$("#chatPanel");function openChat(){chatPanel.classList.add("open");chatPanel.setAttribute("aria-hidden","false");}function closeChat(){chatPanel.classList.remove("open");chatPanel.setAttribute("aria-hidden","true");}
$("#chatLauncher").addEventListener("click",()=>chatPanel.classList.contains("open")?closeChat():openChat());$("#chatClose").addEventListener("click",closeChat);
function addChatMessage(t,who="bot"){const el=document.createElement("div");el.className=who==="user"?"user-message":"bot-message";el.textContent=t;$("#chatMessages").appendChild(el);$("#chatMessages").scrollTop=$("#chatMessages").scrollHeight;}
const chatId="WEBCHAT-"+(crypto.randomUUID?crypto.randomUUID():Date.now());
async function sendChat(message,action="FREE_TEXT"){
 addChatMessage(message,"user");const wait=document.createElement("div");wait.className="bot-message";wait.textContent="One moment…";$("#chatMessages").appendChild(wait);
 try{const res=await fetch(WEBHOOK_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({channel:"website",action,message,chatId,request_id:chatId})});const raw=await res.text();let data={};try{data=raw?JSON.parse(raw):{}}catch{data={reply:raw};}if(!res.ok)throw new Error("Request failed");wait.textContent=data.reply||data.message||"Thank you. Your message has been received.";}catch{wait.textContent="We couldn't connect just now. Please use the reservation or enquiry form, or try again shortly.";}$("#chatMessages").scrollTop=$("#chatMessages").scrollHeight;
}
document.querySelectorAll(".quick-actions button").forEach(btn=>btn.addEventListener("click",()=>{
 const a=btn.dataset.action;
 // Human handoff uses the existing contact form, which collects the guest's
 // name, email, phone and message and sends them through the tested n8n route.
 // This avoids creating anonymous chatbot escalations or consuming an AI call.
 if(a==="talk_to_human"){
   closeChat();
   showFeedback($("#contactFeedback"),"Please complete this form and our hotel team will contact you.",true);
   $("#contact").scrollIntoView({behavior:"smooth",block:"start"});
   $("#contactForm [name=\"guest_name\"]").focus({preventScroll:true});
   return;
 }
 openChat();
 if(a==="check_availability"||a==="make_booking"){$("#booking").scrollIntoView({behavior:"smooth"});addChatMessage(a==="check_availability"?"Please enter your dates and guest count in the booking section to check live availability.":"Please complete the reservation form with your contact details and stay dates. Your request will be sent to the hotel for confirmation.");return;}
 const actions={hotel_information:{action:"HOTEL_INFO",message:"Please share the approved hotel information, facilities, check-in and check-out details."}};
 const v=actions[a];if(v)sendChat(v.message,v.action);
}));
$("#chatForm").addEventListener("submit",e=>{e.preventDefault();const i=$("#chatInput"),m=i.value.trim();if(!m)return;i.value="";sendChat(m,"FREE_TEXT");});

// Load room categories and rates from the existing Google Sheets inventory via n8n.
loadRoomCatalog();
