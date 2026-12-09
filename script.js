// Only https links on instagram.com (or a subdomain) are embedded.
let instaScript = null;
function safeInstagramUrl(raw) {
  let u;
  try { u = new URL(String(raw)); } catch { return null; }
  const host = u.hostname.toLowerCase();
  if (u.protocol !== "https:") return null;
  if (host !== "instagram.com" && !host.endsWith(".instagram.com")) return null;
  return u;
}

// ---------- Firebase ----------
const firebaseConfig = {
  apiKey: "AIzaSyB-OvDBFB-F7AkLaxIuomhG_1WGB7DSV44",
  authDomain: "kodechats-3e13e.firebaseapp.com",
  databaseURL: "https://kodechats-3e13e-default-rtdb.firebaseio.com",
  projectId: "kodechats-3e13e",
  storageBucket: "kodechats-3e13e.appspot.com",
  messagingSenderId: "846900397156",
  appId: "1:846900397156:web:3aaaf24086b915f6448b71"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const storage = firebase.storage();

/* ---------- Elements ---------- */
const usernameInput = document.getElementById("username-input");
const receiverInput = document.getElementById("receiver-input");
const messageInput  = document.getElementById("message-input");
const sendButton    = document.getElementById("send-button");
const messageContainer = document.getElementById("message-container");
const imageInput    = document.getElementById("image-input");
const sendImageButton = document.getElementById("send-image-button");
const recordBtn = document.getElementById("recordVoice");
const sendComplimentBtn = document.getElementById("sendCompliment");

/* ---------- Helpers ---------- */
function getChatPath(a,b){
  if(!a || !b) return null;
  const pair = [a.trim().toLowerCase(), b.trim().toLowerCase()].sort();
  return `chats/${pair[0]}_to_${pair[1]}`;
}
function relativeTime(ts){
  const d = Math.floor((Date.now() - ts)/1000);
  if(d < 60) return d+" s ago";
  if(d < 3600) return Math.floor(d/60)+" m ago";
  if(d < 86400) return Math.floor(d/3600)+" h ago";
  return new Date(ts).toLocaleDateString();
}

/* ---------- Load Chat ---------- */
function loadChat(){
  const me = usernameInput.value.trim(), peer = receiverInput.value.trim();
  const path = getChatPath(me,peer);
  if(!path) return;
  messageContainer.innerHTML="";
  db.ref(path).off();
  db.ref(path).on("child_added", snap => displayMessage(snap.key, snap.val()));
  db.ref(path).on("child_removed", snap => {
    const el = document.querySelector(`[data-id='${snap.key}']`);
    if(el) el.remove();
  });
}
usernameInput.addEventListener("change", loadChat);
receiverInput.addEventListener("change", loadChat);

/* ---------- Display Message ---------- */
function displayMessage(id, m){
  const bubble = document.createElement("div");
  bubble.className = m.sender===usernameInput.value ? "myMsg" : "theirMsg";
  bubble.setAttribute("data-id", id);

  const name = document.createElement("strong");
  name.textContent = m.sender + ": ";
  bubble.appendChild(name);

  if(m.text) bubble.appendChild(document.createTextNode(m.text));
  if(m.imageUrl){
    const i = document.createElement("img");
    i.src = m.imageUrl;
    i.style.display = "block";
    bubble.appendChild(i);
  }
  if(m.audioUrl){
    const a = document.createElement("audio");
    a.controls = true;
    a.src = m.audioUrl;
    bubble.appendChild(a);
  }

  // --- Instagram embeds ---
  const instaUrl = m.instaLink ? safeInstagramUrl(m.instaLink) : null;
  if (instaUrl) {
    const holder = document.createElement("div");
    const quote = document.createElement("blockquote");
    quote.className = "instagram-media";
    quote.setAttribute("data-instgrm-permalink", instaUrl.origin + instaUrl.pathname + "?utm_source=ig_embed");
    quote.setAttribute("data-instgrm-version", "14");
    holder.appendChild(quote);
    bubble.appendChild(holder);
    // Load embed.js once; later messages re-process with it.
    if (window.instgrm) {
      window.instgrm.Embeds.process();
    } else if (!instaScript) {
      instaScript = document.createElement("script");
      instaScript.src = "https://www.instagram.com/embed.js";
      document.body.appendChild(instaScript);
    }
  }

  if(m.timestamp){
    const d = new Date(m.timestamp);
    const exact = d.toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
    const meta = document.createElement("span");
    meta.className = "msgMeta";
    meta.textContent = ` ${exact} | ${relativeTime(m.timestamp)}`;
    bubble.appendChild(meta);
  }

  const del = document.createElement("button");
  del.textContent="🗑 Delete";
  del.style.marginLeft="6px";
  del.onclick = ()=>deleteMsg(id);
  bubble.appendChild(del);

  const bar = document.createElement("div");
  bar.classList.add("reaction-bar");
  ["👍","😂","❤️"].forEach(e=>{
    const b=document.createElement("button");
    b.textContent=e;
    b.className="reaction-btn";
    b.onclick=()=>addReaction(id,e);
    bar.appendChild(b);
  });
  bubble.appendChild(bar);

  messageContainer.appendChild(bubble);

  const nearBottom = messageContainer.scrollTop + messageContainer.clientHeight >= messageContainer.scrollHeight - 80;
  if(nearBottom) messageContainer.scrollTop = messageContainer.scrollHeight;
}

/* ---------- Delete ---------- */
function deleteMsg(id){
  const path = getChatPath(usernameInput.value, receiverInput.value);
  db.ref(path).child(id).remove();
}

/* ---------- Send Text ---------- */
sendButton.onclick = ()=>{
  const me=usernameInput.value.trim(),
        peer=receiverInput.value.trim(),
        text=messageInput.value;
  const path=getChatPath(me,peer);
  if(!me||!peer) return alert("Enter usernames!");
  if(!text) return;
  db.ref(path).push({sender:me,text,timestamp:Date.now()});
  messageInput.value="";
};
messageInput.addEventListener("keydown",e=>{
  if(e.key==="Enter"){e.preventDefault();sendButton.click();}
});

/* ---------- Image ---------- */
sendImageButton.onclick=()=>{
  const me=usernameInput.value.trim(),
        peer=receiverInput.value.trim();
  const path=getChatPath(me,peer);
  const f=imageInput.files[0];
  if(!f||!path)return alert("Select receiver & file!");
  const ref=storage.ref("chat_images/"+Date.now()+"_"+f.name);
  ref.put(f).then(s=>s.ref.getDownloadURL()).then(url=>{
    db.ref(path).push({sender:me,imageUrl:url,timestamp:Date.now()});
  });
  imageInput.value="";
};

/* ---------- Voice ---------- */
let mediaRecorder,audioChunks=[],recording=false;
recordBtn.onclick=async()=>{
  const me=usernameInput.value.trim(),peer=receiverInput.value.trim(),p=getChatPath(me,peer);
  if(!me||!peer)return alert("Enter usernames first!");
  if(!recording){
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      mediaRecorder=new MediaRecorder(stream);
      audioChunks=[];
      mediaRecorder.ondataavailable=e=>audioChunks.push(e.data);
      mediaRecorder.onstop=async()=>{
        const blob=new Blob(audioChunks,{type:"audio/webm"});
        const name=`voice_${Date.now()}.webm`;
        const ref=storage.ref("voice_notes/"+name);
        await ref.put(blob);
        const url=await ref.getDownloadURL();
        db.ref(p).push({sender:me,audioUrl:url,timestamp:Date.now()});
        stream.getTracks().forEach(t=>t.stop());
      };
      mediaRecorder.start();
      recordBtn.textContent="⏹ Stop";
      recordBtn.classList.add("recording");
      recording=true;
    }catch(e){alert("Mic access blocked.");}
  }else{
    mediaRecorder.stop();
    recordBtn.textContent="🎙 Record Voice";
    recordBtn.classList.remove("recording");
    recording=false;
  }
};

/* ---------- Compliment ---------- */
const compliments=[
  "You're awesome!","You light up the chat!","Your vibe is immaculate 😊",
  "Keep being amazing!","That smile could fix Wi‑Fi!"
];
sendComplimentBtn.onclick=()=>{
  const me=usernameInput.value.trim(),peer=receiverInput.value.trim();
  const path=getChatPath(me,peer);
  if(!me||!peer)return alert("Enter usernames first!");
  const text=compliments[Math.floor(Math.random()*compliments.length)];
  db.ref(path).push({sender:me,text,timestamp:Date.now()});
  const n=document.createElement("div");
  n.className="compliment-note";
  n.textContent=text;
  document.body.appendChild(n);
  setTimeout(()=>n.remove(),2000);
};

/* ---------- Typing Indicator ---------- */
const typingBox=document.getElementById("typingBox");
messageInput.addEventListener("input",()=>{
  const me=usernameInput.value.trim(),peer=receiverInput.value.trim();
  const p=getChatPath(me,peer);if(!p)return;
  const ref=db.ref(`typing/${p}/${me}`);
  ref.set(true);
  clearTimeout(window.typingTimeout);
  window.typingTimeout=setTimeout(()=>ref.remove(),1500);
});
db.ref("typing").on("value",snap=>{
  const d=snap.val()||{},me=usernameInput.value,peer=receiverInput.value,p=getChatPath(me,peer),n=d[p];
  if(!n){typingBox.textContent="";return;}
  const o=Object.keys(n).filter(u=>u!==me);
  typingBox.textContent=o.length?`${o.join(", ")} is typing…`:"";
});

/* ---------- Drawing (responsive) ---------- */
const canvas=document.getElementById("drawCanvas"),ctx=canvas.getContext("2d");
const colorPicker=document.getElementById("colorPicker"),brushSize=document.getElementById("brushSize");
const clearCanvasBtn=document.getElementById("clearCanvas"),sendDrawing=document.getElementById("sendDrawing");
const drawSection=document.getElementById("draw-section"),toggleDrawButton=document.getElementById("toggleDrawPanel");
function resizeCanvas(){const r=canvas.getBoundingClientRect();canvas.width=r.width;canvas.height=r.width;}
window.addEventListener("resize",resizeCanvas);
toggleDrawButton.addEventListener("click",()=>setTimeout(resizeCanvas,200));
resizeCanvas();
drawSection.style.display="none";
toggleDrawButton.onclick=()=>{const v=drawSection.style.display==="block";drawSection.style.display=v?"none":"block";resizeCanvas();};
let drawing=false;
canvas.addEventListener("mousedown",e=>{drawing=true;ctx.beginPath();ctx.moveTo(e.offsetX,e.offsetY);});
canvas.addEventListener("mousemove",e=>{if(!drawing)return;ctx.strokeStyle=colorPicker.value;ctx.lineWidth=brushSize.value;ctx.lineCap="round";ctx.lineTo(e.offsetX,e.offsetY);ctx.stroke();});
["mouseup","mouseleave"].forEach(ev=>canvas.addEventListener(ev,()=>drawing=false));
canvas.addEventListener("touchstart",e=>{e.preventDefault();drawing=true;const r=canvas.getBoundingClientRect();ctx.beginPath();ctx.moveTo(e.touches[0].clientX-r.left,e.touches[0].clientY-r.top);});
canvas.addEventListener("touchmove",e=>{if(!drawing)return;e.preventDefault();const r=canvas.getBoundingClientRect();ctx.strokeStyle=colorPicker.value;ctx.lineWidth=brushSize.value;ctx.lineCap="round";ctx.lineTo(e.touches[0].clientX-r.left,e.touches[0].clientY-r.top);ctx.stroke();});
["touchend","touchcancel"].forEach(ev=>canvas.addEventListener(ev,()=>drawing=false));
clearCanvasBtn.onclick=()=>ctx.clearRect(0,0,canvas.width,canvas.height);
sendDrawing.onclick=()=>{
  const me=usernameInput.value.trim(),peer=receiverInput.value.trim(),p=getChatPath(me,peer);
  if(!p)return alert("Enter usernames first!");
  const data=canvas.toDataURL("image/png");
  db.ref(p).push({sender:me,imageUrl:data,timestamp:Date.now()});
  ctx.clearRect(0,0,canvas.width,canvas.height);
  alert("Drawing sent!");
};

/* ---------- Instagram panel ---------- */
const instaSection=document.getElementById("insta-section");
const toggleInsta=document.getElementById("toggleInstaPanel");
const instaInput=document.getElementById("instaLink");
const loadInsta=document.getElementById("loadInsta");
instaSection.style.display="none";
toggleInsta.onclick=()=>{
  const v=instaSection.style.display==="block";
  instaSection.style.display=v?"none":"block";
  toggleInsta.textContent=v?"📸 Instagram Panel":"❌ Close Instagram Panel";
};
loadInsta.onclick=()=>{
  const url=instaInput.value.trim();
  const me=usernameInput.value.trim(), peer=receiverInput.value.trim();
  const path=getChatPath(me,peer);
  if(!url||!path)return alert("Enter usernames and an Instagram URL!");
  if(!safeInstagramUrl(url))return alert("Paste a valid https://instagram.com link!");
  db.ref(path).push({sender:me,instaLink:url,timestamp:Date.now()});
  instaInput.value="";
  alert("Instagram link shared!");
};

/* ---------- Auto refresh ---------- */
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="hidden")location.reload();
});
window.addEventListener("pagehide",()=>location.reload());