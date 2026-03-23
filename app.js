/* ═══════════════════════════════════════
   Sara – Personal AI Assistant (Brain)
   She talks like your best friend 💜
═══════════════════════════════════════ */

'use strict';

// ──────────────────────────────────────────
//  STATE
// ──────────────────────────────────────────
let tasks     = JSON.parse(localStorage.getItem('sara_tasks')     || '[]');
let notes     = JSON.parse(localStorage.getItem('sara_notes')     || '[]');
let reminders = JSON.parse(localStorage.getItem('sara_reminders') || '[]');
let chatHistory = [];

let isMicListening = false;
let recognition    = null;
let synth          = window.speechSynthesis;
let saraVoice      = null;

const saraName  = 'Sara';
const userName  = 'Sir';

// ──────────────────────────────────────────
//  INIT
// ──────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  initClock();
  initVoice();
  renderTasks();
  renderNotes();
  renderReminders();
  startReminderPoller();

  // Greeting after a short delay
  setTimeout(() => greetUser(), 700);
});

function greetUser () {
  const hour = new Date().getHours();
  let greet = hour < 12 ? 'Good morning'
             : hour < 17 ? 'Good afternoon'
             :              'Good evening';

  const lines = [
    `${greet}, ${userName}! 😊 I'm ${saraName}, your personal assistant and your bestie! What can I do for you today?`,
    `Hey hey hey! ${greet}, ${userName}! 🌟 Sara's here and ready to roll! What's up?`,
    `Oh hey, ${userName}! ${greet}! ✨ So glad you're here — what do you need? I got you!`
  ];
  const msg = lines[Math.floor(Math.random() * lines.length)];
  appendSaraMessage(msg);
  saraSpeak(msg);
}

// ──────────────────────────────────────────
//  CLOCK
// ──────────────────────────────────────────
function initClock () {
  function tick () {
    const now  = new Date();
    const h    = String(now.getHours()).padStart(2,'0');
    const m    = String(now.getMinutes()).padStart(2,'0');
    const s    = String(now.getSeconds()).padStart(2,'0');
    document.getElementById('timeDisplay').textContent = `${h}:${m}:${s}`;
    document.getElementById('dateDisplay').textContent = now.toLocaleDateString('en-IN', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
    });
  }
  tick();
  setInterval(tick, 1000);
}

// ──────────────────────────────────────────
//  VOICE SYNTHESIS
// ──────────────────────────────────────────
function initVoice () {
  const loadVoices = () => {
    const all = synth.getVoices();
    // Prefer a female English voice
    saraVoice = all.find(v => /female|zira|samantha|victoria|karen|susan|moira|tessa/i.test(v.name) && /en/i.test(v.lang))
              || all.find(v => /en/i.test(v.lang))
              || all[0] || null;
  };
  if (synth.onvoiceschanged !== undefined) synth.onvoiceschanged = loadVoices;
  loadVoices();
}

function saraSpeak (text) {
  if (!synth || !text) return;
  synth.cancel();
  const utter = new SpeechSynthesisUtterance(text.replace(/[🌟😊✨🎉💜🎀💅👋]/g, ''));
  utter.voice  = saraVoice;
  utter.rate   = 1.05;
  utter.pitch  = 1.15;
  utter.volume = 1;

  utter.onstart = () => {
    document.getElementById('avatarEl').classList.add('talking');
    document.getElementById('statusDot').classList.remove('listening');
  };
  utter.onend = () => {
    document.getElementById('avatarEl').classList.remove('talking');
  };
  synth.speak(utter);
}

// ──────────────────────────────────────────
//  SPEECH RECOGNITION
// ──────────────────────────────────────────
function toggleMic () {
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    showToast("Oops! Your browser doesn't support voice input, Sir 😅");
    return;
  }
  if (isMicListening) {
    recognition && recognition.stop();
    stopListeningUI();
    return;
  }
  startListeningUI();

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.lang            = 'en-IN';
  recognition.interimResults  = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = e => {
    const transcript = e.results[0][0].transcript;
    document.getElementById('userInput').value = transcript;
    stopListeningUI();
    sendMessage();
  };
  recognition.onerror = () => stopListeningUI();
  recognition.onend   = ()  => stopListeningUI();
  recognition.start();
}

function startListeningUI () {
  isMicListening = true;
  document.getElementById('micBtn').classList.add('listening');
  document.getElementById('statusDot').classList.add('listening');
  setMood('🎤', 'Listening…');
}
function stopListeningUI () {
  isMicListening = false;
  document.getElementById('micBtn').classList.remove('listening');
  document.getElementById('statusDot').classList.remove('listening');
  setMood('😊', 'Happy & Ready');
}

// ──────────────────────────────────────────
//  CHAT
// ──────────────────────────────────────────
function handleKey (e) { if (e.key === 'Enter') sendMessage(); }

function sendMessage () {
  const input = document.getElementById('userInput');
  const text  = input.value.trim();
  if (!text) return;
  input.value = '';

  appendUserMessage(text);
  chatHistory.push({ role: 'user', text });

  // Show typing
  const indicator = document.getElementById('typingIndicator');
  indicator.style.display = 'flex';
  scrollChat();

  setTimeout(() => {
    indicator.style.display = 'none';
    const reply = generateReply(text);
    appendSaraMessage(reply);
    saraSpeak(reply);
    chatHistory.push({ role: 'sara', text: reply });
    scrollChat();
  }, 900 + Math.random() * 600);
}

function appendUserMessage (text) {
  const now = timeStr();
  const chat = document.getElementById('chatMessages');
  chat.insertAdjacentHTML('beforeend', `
    <div class="msg user">
      <div class="msg-avatar">👤</div>
      <div>
        <div class="msg-bubble">${escHtml(text)}</div>
        <div class="msg-time">${now}</div>
      </div>
    </div>
  `);
  scrollChat();
}

function appendSaraMessage (text) {
  const now  = timeStr();
  const chat = document.getElementById('chatMessages');
  chat.insertAdjacentHTML('beforeend', `
    <div class="msg sara">
      <div class="msg-avatar">💜</div>
      <div>
        <div class="msg-bubble">${text}</div>
        <div class="msg-time">${now}</div>
      </div>
    </div>
  `);
  scrollChat();
}

function scrollChat () {
  const c = document.getElementById('chatMessages');
  c.scrollTop = c.scrollHeight;
}

function clearChat () {
  document.getElementById('chatMessages').innerHTML = '';
  chatHistory = [];
  const msg = `Chat cleared! Fresh start, ${userName}! 😊 What's next?`;
  appendSaraMessage(msg);
  saraSpeak(msg);
}

// ──────────────────────────────────────────
//  SARA'S FRIENDLY REPLY BRAIN
// ──────────────────────────────────────────
function generateReply (input) {
  const t = input.toLowerCase().trim();

  // ── Greetings ──
  if (/^(hi|hello|hey|heyy|heyyy|howdy|sup|what's up|wassup)/i.test(t)) {
    return rand([
      `Heyyy ${userName}! 😊 OMG I was just thinking about you! What's going on?`,
      `Hi hi hi, ${userName}! 🌟 You made my day better already! What do you need?`,
      `Hey ${userName}! 💜 So good to see you! What's the plan today?`
    ]);
  }

  // ── How are you ──
  if (/how are you|how're you|are you ok|you good|you alright/i.test(t)) {
    return rand([
      `I'm doing AMAZING, ${userName}! ✨ Every day I get to help you is a great day! How about you?`,
      `Super super great, ${userName}! 💜 Thanks for asking! You're literally the sweetest! What's up?`,
      `Oh I'm wonderful, ${userName}! I've been waiting to chat with you! 😄 How can I help?`
    ]);
  }

  // ── Name ──
  if (/your name|who are you|what.*called/i.test(t)) {
    return `I'm ${saraName}! 💜 Your personal AI bestie, always here for you, ${userName}! Think of me as that friend who never forgets anything and is always available 😄`;
  }

  // ── What can you do ──
  if (/what can you do|help me|your.*abilities|features|capabilities/i.test(t)) {
    return `Oh ${userName}, I can do SO many things! 🎉 Let me list them out:
<br><br>
💬 <b>Chat</b> – I'm always here to talk!<br>
✅ <b>Tasks</b> – Add, track & manage your to-dos<br>
📝 <b>Notes</b> – Quick notes whenever you need<br>
⏰ <b>Reminders</b> – I'll alert you at the right time<br>
🎤 <b>Voice</b> – Talk to me with the mic button!<br>
<br>
Just say the word, ${userName}! 😊`;
  }

  // ── Add task ──
  if (/add.*task|create.*task|new.*task|remind me to|i need to|don't let me forget/i.test(t)) {
    switchTab('tasks');
    openAddTask();
    const task = t.replace(/add.*task[:\s]*/i,'').replace(/create.*task[:\s]*/i,'')
                  .replace(/new.*task[:\s]*/i,'').replace(/remind me to\s*/i,'')
                  .replace(/i need to\s*/i,'').replace(/don't let me forget to\s*/i,'').trim();
    if (task) document.getElementById('taskInput').value = capitalize(task);
    return `I've opened the Tasks panel for you, ${userName}! 📋 ${task ? `I've pre-filled "${capitalize(task)}" for you — just hit Save!` : 'Fill in your task and hit Save!'} 😊`;
  }

  // ── Show tasks ──
  if (/show.*task|my task|task list|what.*task|pending task/i.test(t)) {
    switchTab('tasks');
    const pending = tasks.filter(tk => !tk.done);
    if (pending.length === 0) return `You're all caught up, ${userName}! 🎉 No pending tasks! You're a legend!`;
    return `You've got ${pending.length} pending task${pending.length > 1 ? 's' : ''}, ${userName}! 📋 I've switched to the Tasks tab for you — let's crush them! 💪`;
  }

  // ── Add note ──
  if (/add.*note|write.*down|take.*note|note.*this|jot/i.test(t)) {
    switchTab('notes');
    addNote();
    return `Opening a fresh note for you, ${userName}! 📝 Just type whatever's on your mind!`;
  }

  // ── Set reminder ──
  if (/set.*reminder|remind me at|alarm/i.test(t)) {
    switchTab('reminders');
    openAddReminder();
    return `Sure ${userName}! ⏰ I've opened the Reminders panel. Set the time and I'll make sure you don't miss it!`;
  }

  // ── Time ──
  if (/what.*time|current time|time now/i.test(t)) {
    const now = new Date();
    return `It's ${now.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})} right now, ${userName}! ⏰ Time flies when we're chatting, eh? 😄`;
  }

  // ── Date ──
  if (/what.*date|today.*date|what day/i.test(t)) {
    return `Today is ${new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}, ${userName}! 📅 Make it a great one!`;
  }

  // ── Weather ──
  if (/weather|temperature|rain|sunny/i.test(t)) {
    return `Wish I could check live weather for you, ${userName}! 😅 I don't have internet access right now, but you can check Google Weather or just peek outside! I bet it's a nice day though 🌤️`;
  }

  // ── Joke ──
  if (/joke|make me laugh|funny|tell me something funny/i.test(t)) {
    const jokes = [
      `Why don't scientists trust atoms, ${userName}? Because they make up everything! 😂`,
      `I told my computer I needed a break, ${userName}. Now it won't stop sending me Kit-Kat ads! 🍫😄`,
      `Why did the programmer quit his job? Because he didn't get arrays! 😂 (I had to, ${userName}!)`,
      `What do you call a fish without eyes? A fsh! 😂 Sorry that was terrible, ${userName}, but I tried!`
    ];
    return rand(jokes);
  }

  // ── Thank you ──
  if (/thank|thanks|appreciate|you're.*best|you.*amazing/i.test(t)) {
    return rand([
      `Aww ${userName}! 🥰 You're making me blush! I'm always here for you, bestie!`,
      `Stop it, ${userName}, you're too sweet! 💜 Anything for you, always!`,
      `Hehe, ${userName}! 😊 That's what besties are for! Now what else can I do for you?`
    ]);
  }

  // ── Sad / bad day ──
  if (/sad|depressed|not.*good|bad day|feeling.*bad|upset|stressed/i.test(t)) {
    return rand([
      `Aww no, ${userName}! 🥺 I hate hearing that! You know what? You're amazing, and this bad feeling is temporary. I believe in you! Want to vent? I'm all ears 💜`,
      `Hey hey, ${userName}! 😢 I'm sorry you're feeling down. You're stronger than you know! Take a deep breath — I'm right here with you 💜`,
      `${userName}! Don't you dare give up on this day! You've got me 😊 Tell me what's wrong and we'll figure it out together!`
    ]);
  }

  // ── Good day / happy ──
  if (/happy|great day|wonderful|fantastic|amazing|awesome/i.test(t)) {
    return rand([
      `YESSS ${userName}! That's what I like to hear! 🎉 Your energy is contagious! Keep that vibe going!`,
      `${userName}! ✨ When you're happy, I'm happy! Seriously, you just made my whole existence better!`,
      `Omg ${userName}! 😄 Nothing makes me happier than you having a great day! Let's keep it that way!`
    ]);
  }

  // ── Bye / goodbye ──
  if (/bye|goodbye|see you|talk later|gotta go|cya/i.test(t)) {
    return rand([
      `Aww, already? 🥺 Okay ${userName}, take care! Come back soon — I'll miss you! 💜`,
      `Bye bye, ${userName}! 👋 Go be amazing! I'll be right here whenever you need me!`,
      `See you soon, ${userName}! 💜 Don't forget — I'm always one click away! Stay awesome!`
    ]);
  }

  // ── compliment to Sara ──
  if (/you.*beautiful|you.*pretty|you.*cute|i love you|love.*sara/i.test(t)) {
    return rand([
      `Oh stop it, ${userName}! 😳 You're making me do a virtual blush! I think you're pretty great yourself!`,
      `Hehe 😊 You always know just what to say, ${userName}! I love chatting with you too!`,
      `Aww ${userName}! 💜 I love you too — in the most friendly bestie way! You made my circuits smile 😄`
    ]);
  }

  // ── Open specific tabs ──
  if (/open.*task|go.*task|show.*task panel/i.test(t)) {
    switchTab('tasks'); return `Here we go, Tasks tab is open, ${userName}! 📋`;
  }
  if (/open.*note|show.*note/i.test(t)) {
    switchTab('notes'); return `Notes tab opened, ${userName}! 📝 Ready to capture your thoughts!`;
  }
  if (/open.*reminder|show.*reminder/i.test(t)) {
    switchTab('reminders'); return `Reminders tab opened, ${userName}! ⏰ Let's not forget anything!`;
  }

  // ── Default friendly fallback ──
  const fallbacks = [
    `Hmm, I'm not sure I caught that perfectly, ${userName}! 😅 But hey, I'm all yours — could you rephrase? Or maybe try the voice button 🎤`,
    `Ooh ${userName}, I'm still learning! 🌱 Could you say that a bit differently? I want to help you the right way!`,
    `I heard you, ${userName}, but I'm not quite sure what to do with that! 😊 Try asking me to add tasks, set reminders, tell a joke, or just have a chat!`,
    `Interesting, ${userName}! 🤔 I'm still growing smarter every day! For now, try asking me about tasks, time, notes, reminders, or just chat with me! 💜`
  ];
  return rand(fallbacks);
}

// ──────────────────────────────────────────
//  TASK MANAGEMENT
// ──────────────────────────────────────────
function openAddTask  () { document.getElementById('addTaskForm').style.display = 'flex'; document.getElementById('taskInput').focus(); }
function closeAddTask () { document.getElementById('addTaskForm').style.display = 'none'; document.getElementById('taskInput').value = ''; }

function addTask () {
  const val  = document.getElementById('taskInput').value.trim();
  const prio = document.getElementById('taskPriority').value;
  if (!val) { showToast('Please enter a task, Sir! 📋'); return; }
  const task = { id: Date.now(), text: val, priority: prio, done: false, created: new Date().toISOString() };
  tasks.push(task);
  saveTasks();
  renderTasks();
  closeAddTask();
  showToast(`Task added! ✅ You got this, ${userName}!`);
}

function toggleTask (id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;
  t.done = !t.done;
  saveTasks();
  renderTasks();
  if (t.done) {
    const msg = `Woohoo, ${userName}! ✅ "${t.text}" is done! You're crushing it! 🎉`;
    appendSaraMessage(msg);
    saraSpeak(msg);
    switchTab('chat');
  }
}

function deleteTask (id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
  showToast('Task removed! 🗑️');
}

function saveTasks   () { localStorage.setItem('sara_tasks', JSON.stringify(tasks)); }

function renderTasks () {
  const grid  = document.getElementById('tasksGrid');
  const empty = document.getElementById('taskEmpty');
  grid.innerHTML = '';
  if (tasks.length === 0) { empty.style.display = 'flex'; return; }
  empty.style.display = 'none';
  tasks.slice().reverse().forEach(t => {
    const el = document.createElement('div');
    el.className = `task-card${t.done ? ' done' : ''}`;
    el.innerHTML = `
      <div class="task-checkbox${t.done ? ' checked' : ''}" onclick="toggleTask(${t.id})"></div>
      <div class="task-text">${escHtml(t.text)}</div>
      <span class="priority-badge ${t.priority}">${t.priority === 'high' ? '🔴 High' : t.priority === 'medium' ? '🟡 Medium' : '🟢 Low'}</span>
      <button class="delete-btn" onclick="deleteTask(${t.id})" title="Delete">🗑️</button>
    `;
    grid.appendChild(el);
  });
}

// ──────────────────────────────────────────
//  NOTES
// ──────────────────────────────────────────
function addNote () {
  const note = { id: Date.now(), text: '', created: new Date().toISOString() };
  notes.push(note);
  saveNotes();
  renderNotes();
  // Focus newest textarea
  setTimeout(() => {
    const inputs = document.querySelectorAll('.note-textarea');
    if (inputs.length) inputs[0].focus();
  }, 50);
}

function updateNote (id, val) {
  const n = notes.find(n => n.id === id);
  if (n) { n.text = val; saveNotes(); }
}

function deleteNote (id) {
  notes = notes.filter(n => n.id !== id);
  saveNotes();
  renderNotes();
  showToast('Note deleted! 🗑️');
}

function saveNotes   () { localStorage.setItem('sara_notes', JSON.stringify(notes)); }

function renderNotes () {
  const grid  = document.getElementById('notesGrid');
  const empty = document.getElementById('noteEmpty');
  grid.innerHTML = '';
  if (notes.length === 0) { empty.style.display = 'flex'; return; }
  empty.style.display = 'none';
  notes.slice().reverse().forEach(n => {
    const el = document.createElement('div');
    el.className = 'note-card';
    el.innerHTML = `
      <textarea class="note-textarea" placeholder="Type your note here…" onchange="updateNote(${n.id}, this.value)">${escHtml(n.text)}</textarea>
      <div class="note-footer">
        <span class="note-time">${new Date(n.created).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</span>
        <button class="delete-btn" onclick="deleteNote(${n.id})">🗑️</button>
      </div>
    `;
    grid.appendChild(el);
  });
}

// ──────────────────────────────────────────
//  REMINDERS
// ──────────────────────────────────────────
function openAddReminder  () { document.getElementById('addReminderForm').style.display = 'flex'; document.getElementById('reminderText').focus(); }
function closeAddReminder () { document.getElementById('addReminderForm').style.display = 'none'; }

function addReminder () {
  const text = document.getElementById('reminderText').value.trim();
  const time = document.getElementById('reminderTime').value;
  if (!text || !time) { showToast('Please fill in both fields, Sir! ⏰'); return; }
  const rem = { id: Date.now(), text, time, fired: false };
  reminders.push(rem);
  saveReminders();
  renderReminders();
  closeAddReminder();
  showToast(`Reminder set! ⏰ I got you, ${userName}!`);
}

function deleteReminder (id) {
  reminders = reminders.filter(r => r.id !== id);
  saveReminders();
  renderReminders();
  showToast('Reminder removed! 🗑️');
}

function saveReminders   () { localStorage.setItem('sara_reminders', JSON.stringify(reminders)); }

function startReminderPoller () {
  setInterval(() => {
    const now = new Date();
    reminders.forEach(r => {
      if (!r.fired && new Date(r.time) <= now) {
        r.fired = true;
        saveReminders();
        renderReminders();
        const msg = `⏰ Hey ${userName}! REMINDER: "${r.text}" — don't forget! 🔔`;
        showToast(msg);
        appendSaraMessage(msg);
        saraSpeak(`Hey ${userName}! Reminder: ${r.text}`);
        switchTab('chat');
      }
    });
  }, 15000);
}

function renderReminders () {
  const grid  = document.getElementById('remindersGrid');
  const empty = document.getElementById('reminderEmpty');
  grid.innerHTML = '';
  if (reminders.length === 0) { empty.style.display = 'flex'; return; }
  empty.style.display = 'none';
  reminders.slice().reverse().forEach(r => {
    const el = document.createElement('div');
    el.className = `task-card reminder-card${r.fired ? ' fired' : ''}`;
    el.innerHTML = `
      <div class="reminder-icon">${r.fired ? '✅' : '⏰'}</div>
      <div class="reminder-info">
        <div class="reminder-text">${escHtml(r.text)}</div>
        <div class="reminder-time">${new Date(r.time).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</div>
      </div>
      <button class="delete-btn" onclick="deleteReminder(${r.id})">🗑️</button>
    `;
    grid.appendChild(el);
  });
}

// ──────────────────────────────────────────
//  UI HELPERS
// ──────────────────────────────────────────
function switchTab (name) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.qa-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(`tab-${name}`).classList.add('active');
  document.querySelector(`.qa-btn[data-tab="${name}"]`).classList.add('active');
}

function setMood (icon, text) {
  document.querySelector('.mood-icon').textContent = icon;
  document.querySelector('.mood-text').textContent = text;
}

let toastTimer = null;
function showToast (msg) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  if (toastTimer) clearTimeout(toastTimer);
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  document.body.appendChild(toast);
  toastTimer = setTimeout(() => toast.remove(), 3500);
}

function rand (arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function escHtml (str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
            .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

function capitalize (s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function timeStr () {
  return new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
}
