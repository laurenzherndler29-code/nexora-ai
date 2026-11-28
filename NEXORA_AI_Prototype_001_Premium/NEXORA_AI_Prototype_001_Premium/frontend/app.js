const form = document.getElementById("chatForm");
const input = document.getElementById("messageInput");
const messagesEl = document.getElementById("messages");
const welcome = document.getElementById("welcome");
const sendButton = document.getElementById("sendButton");
const micButton = document.getElementById("micButton");
const statusText = document.getElementById("statusText");
const statusDot = document.querySelector(".status-dot");
const toast = document.getElementById("toast");

let history = [];
let busy = false;
let recognition = null;
let listening = false;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function addMessage(role, text) {
  welcome.style.display = "none";
  const wrap = document.createElement("div");
  wrap.className = `message ${role}`;
  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "assistant" ? "N" : "L";
  const content = document.createElement("div");
  const meta = document.createElement("div");
  meta.className = "message-meta";
  meta.textContent = role === "assistant" ? "NEXORA" : "DU";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  content.append(meta, bubble);
  wrap.append(avatar, content);
  messagesEl.appendChild(wrap);
  messagesEl.scrollIntoView({ behavior: "smooth", block: "end" });
  return wrap;
}

function addTyping() {
  const wrap = addMessage("assistant", "");
  wrap.querySelector(".bubble").innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
  return wrap;
}

async function sendMessage(raw) {
  const message = (raw || "").trim();
  if (!message || busy) return;
  busy = true;
  sendButton.disabled = true;
  input.value = "";
  resizeInput();
  addMessage("user", message);
  const typing = addTyping();

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Unbekannter Fehler");
    typing.querySelector(".bubble").textContent = data.reply;
    history.push({ role: "user", content: message }, { role: "assistant", content: data.reply });
    history = history.slice(-24);
    if (data.mode === "live") {
      statusText.textContent = "KI verbunden";
      statusDot.classList.add("live");
    } else {
      statusText.textContent = "Demo-Modus";
      statusDot.classList.remove("live");
    }
  } catch (error) {
    typing.querySelector(".bubble").textContent = `Das hat leider nicht funktioniert: ${error.message}`;
  } finally {
    busy = false;
    sendButton.disabled = false;
    input.focus();
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});

function resizeInput() {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 150) + "px";
}
input.addEventListener("input", resizeInput);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => sendMessage(button.dataset.prompt));
});

function clearChat() {
  history = [];
  messagesEl.innerHTML = "";
  welcome.style.display = "";
}
document.getElementById("newChat").addEventListener("click", clearChat);
document.getElementById("clearChat").addEventListener("click", clearChat);
document.getElementById("historyNav").addEventListener("click", () => showToast("Chatverlauf wird in einer späteren Version ergänzt."));

function setupSpeech() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    micButton.disabled = true;
    micButton.title = "Spracheingabe wird in diesem Browser nicht unterstützt";
    showToast("Spracheingabe wird von diesem Browser nicht unterstützt.");
    return;
  }
  recognition = new SpeechRecognition();
  recognition.lang = "de-AT";
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onstart = () => {
    listening = true;
    micButton.classList.add("listening");
    micButton.textContent = "●";
    showToast("Ich höre zu …");
  };
  recognition.onresult = (event) => {
    let transcript = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    input.value = transcript;
    resizeInput();
  };
  recognition.onerror = (event) => {
    showToast(event.error === "not-allowed" ? "Bitte erlaube den Mikrofonzugriff." : "Spracheingabe: " + event.error);
  };
  recognition.onend = () => {
    listening = false;
    micButton.classList.remove("listening");
    micButton.textContent = "♩";
  };
}
setupSpeech();

micButton.addEventListener("click", () => {
  if (!recognition) return;
  if (listening) recognition.stop();
  else {
    try { recognition.start(); }
    catch { showToast("Mikrofon wird bereits verwendet."); }
  }
});

// Read assistant replies aloud with the browser's built-in speech synthesis.
messagesEl.addEventListener("dblclick", (event) => {
  const bubble = event.target.closest(".message.assistant .bubble");
  if (!bubble || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(bubble.textContent);
  utterance.lang = "de-AT";
  window.speechSynthesis.speak(utterance);
  showToast("Antwort wird vorgelesen. Doppelklick zum Vorlesen.");
});

fetch("/api/health").then(r => r.json()).then(data => {
  statusText.textContent = data.mode === "live" ? "KI verbunden" : "Demo-Modus";
  if (data.mode === "live") statusDot.classList.add("live");
}).catch(() => {
  statusText.textContent = "Backend nicht erreichbar";
});
