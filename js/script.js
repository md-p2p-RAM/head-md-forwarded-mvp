// transferee · 0.03: the phone, drawn (assets/), playing the story of ../story.js step by step.
// The story is the project's, not this version's: this file only shows it. Plain script, opens from the disk.

const $ = (id) => document.getElementById(id);
const art = (path) => "assets/" + path + ".png";
const ME = "Moi";

// the pace, so the game breathes: tune here
const PACE = {
  replies: 1800,   // ms between the last message and the replies appearing (time to read)
  between: 1500,   // ms before someone starts writing, when the story doesn't say
  typing: [900, 40, 2800],   // the dots: at least, per letter, at most (when the story doesn't say)
  media: 1800,     // the dots before a picture
};

// ---------- time: one clock for the story, that dev can pause ----------
// Every wait of the story (dots, pauses, the 12 s to answer) runs on this clock: paused, the others stop writing.
// `run` counts the plays: going back or jumping starts a new one, and the old one's waits never end.
// `instant`: while going back or jumping, the story is replayed at once up to the chosen step.

let vnow = 0, paused = false, run = 0, instant = false;
const timers = new Set();
let lastTick = performance.now();
setInterval(() => {
  const t = performance.now();
  if (!paused) vnow += t - lastTick;
  lastTick = t;
  for (const tm of [...timers]) if (tm.at <= vnow) { timers.delete(tm); tm.fn(); }
}, 30);
function sleep(ms) {
  if (instant) return Promise.resolve();
  const g = run;
  return new Promise((r) => timers.add({ at: vnow + ms, fn: () => { if (g === run) r(); } }));
}

// the video: a still drawing (frame and play button drawn in); its sound is the song
const VIDEO = "assets/media/msg_video.png";

// the drawn emoji: these characters show as drawings wherever they're written
const EMOJI = { "❤️": "ui-symbols/emoji_heart", "💀": "ui-symbols/emoji_skull", "😭": "ui-symbols/emoji_cry" };
// the language (dev switch, data-lang on <html>): French as written in story.js, or English from story-en.js
const english = () => document.documentElement.dataset.lang === "en";
// a French line in the language shown (a line missing from story-en.js stays French); times 20h01 → 20:01
function t(fr) {
  if (!english() || !fr) return fr;
  return STORY_EN[fr] ?? fr.replace(/^(\d{1,2})h(\d{2})$/, "$1:$2");
}

// write `text` into `el` (in the language shown), the drawn emoji as pictures; a message of emoji only gets them big
function fill(el, text) {
  el.textContent = "";
  text = t(text);
  for (const part of text.split(/(❤️|💀|😭)/u)) {
    if (!part) continue;
    if (EMOJI[part]) {
      const img = document.createElement("img");
      img.className = "emoji";
      img.alt = part;
      img.src = art(EMOJI[part]);
      el.appendChild(img);
    } else el.appendChild(document.createTextNode(part));
  }
  if (text.trim() && !text.replace(/❤️|💀|😭|\s/gu, "")) el.classList.add("big");
}

// ---------- the chats with messages ----------

const chats = {
  camille: { name: "Camille", avatar: "characters/char_camille" },
  requins: { name: "REQUINS", avatar: "groups/group_requin",
    // its header: four faces, before or after the name (the last one is Luca)
    faces: [["characters/char_lea", "characters/char_sarah"], ["groups/group_requin", "characters/char_thomas"]] },
  // Luca (drawn as char_thomas): a friend, their chat already there (Naruto)
  luca: { name: "Luca", avatar: "characters/char_thomas", smiley: "ui-contacts/ui_smiley_thomas" },
};

// ---------- the clock ----------

const hm = (t) => { const m = /(\d{1,2})h(\d{2})/.exec(t); return m ? +m[1] * 60 + +m[2] : 0; };
let clockAt = null;   // the time shown, in minutes

// show `time` ("19h58"); from the time shown before, the hands turn forward, calm and slow
function setClock(time) {
  const target = hm(time);
  const gap = clockAt === null ? 0 : ((target - clockAt) % 720 + 720) % 720;
  $("clock-time").textContent = t(time);
  const hands = [[$("hour"), 0.5], [$("minute"), 6]];
  const start = target - gap;
  for (const [hand, k] of hands) { hand.style.transition = "none"; hand.style.transform = `rotate(${start * k}deg)`; }
  if (gap) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      for (const [hand, k] of hands) {
        hand.style.transition = `transform ${1.5 + gap / 720 * 3}s ease-in-out`;
        hand.style.transform = `rotate(${target * k}deg)`;
      }
    }));
  }
  clockAt = target;
}

function only(id) {
  for (const s of ["lock", "contacts", "chat"]) $(s).hidden = s !== id;
}

// the clock, nothing under it
function lockScreen(time) {
  only("lock");
  setClock(time);
  $("lock-below").innerHTML = "";
}

// a notification, as on a phone: the sender's portrait on the left, their name and the message on the right
function notice(from, text, onclick) {
  const n = document.createElement("button");
  n.className = "lock-notice";
  n.innerHTML = "<img alt=''><span><b></b><i></i></span>";
  n.querySelector("img").src = art(chats[from].avatar);
  n.querySelector("b").textContent = t(chats[from].name);
  fill(n.querySelector("i"), text);
  n.onclick = onclick;
  return n;
}

// a new message in a chat that isn't open: its notification, under the clock or over the open app.
// It never stops the story. Notifications pile up like post-its: each new one lands on the others,
// a little shifted and tilted; opening a chat clears the pile.
const TILTS = [[0, 0, -1.2], [5, -4, 1.6], [-4, 3, -2.4], [3, 5, 0.8], [-6, -2, 2.2], [2, -5, -0.6]];
// the post-it's pictures, read and made ready as the page opens: the first one to arrive then unrolls smoothly
// (unprepared, the browser froze its first frames while reading the big strip of the arrival)
const POSTIT = ["ui_notifications/notif_in", "ui-global/ui_notification-b", "ui-global/ui_notification_hover-b"]
  .map((f) => Object.assign(new Image(), { src: art(f) }));
let postitReady = false;
const postitsReady = Promise.all(POSTIT.map((i) => i.decode().catch(() => {}))).then(() => { postitReady = true; });

function notify(id, who, text, media) {
  // in the rare case a post-it comes before its pictures are ready, it waits for them
  if (!postitReady) { const r = run; postitsReady.then(() => { if (r === run) notify(id, who, text, media); }); return; }
  const what = t(media ? (media.kind === "video" ? "a envoyé une vidéo" : "a envoyé une image") : text);
  const colon = english() ? ": " : " : ";
  const line = id === "requins" ? `${t(who)}${colon}${what}` : (media ? `${t(who)} ${what}` : what);
  const n = notice(id, line, () => openChat(id));
  const pile = !$("lock").hidden ? $("lock-below") : $("banner");
  const [x, y, r] = TILTS[pile.querySelectorAll(".lock-notice").length % TILTS.length];
  n.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg)`;
  pile.appendChild(n);
  pile.hidden = false;
}

const blackOn = () => { $("asleep").hidden = false; };
const blackOff = () => { $("asleep").hidden = true; };

// the black's own words (« Lundi, 7h58. », « À suivre… »), with or without the large REJOUER button
function showCard(lines, again) {
  const card = $("endcard");
  card.innerHTML = "";
  for (const l of [].concat(lines)) {
    const p = document.createElement("p");
    p.textContent = t(l);
    card.appendChild(p);
  }
  if (again) {
    const b = document.createElement("button");
    b.className = "again";
    b.textContent = t("REJOUER");
    b.onclick = () => location.reload();   // everything starts again: choices, chats, what was hidden
    card.appendChild(b);
  }
  card.hidden = false;
}
const hideCard = () => { $("endcard").hidden = true; };

// at the start: a click on the black wakes the phone (the clock). From the clock, only a notification opens
// something: its own chat (the other chats are reached from inside the app, with ‹)
let wakeable = false;
let woken = null;   // set during the black at the start: called when the phone is woken by a click
$("asleep").onclick = () => {
  if (!wakeable) return;
  blackOff();
  lockScreen("19h58");
  if (woken) woken();
};
function setWakeable(on) { wakeable = on; $("asleep").classList.toggle("wakeable", on); }

// resolves after `ms` without a click (each click starts the wait again), on the story's clock
function idle(ms) {
  if (instant) return Promise.resolve();
  const g = run;
  return new Promise((resolve) => {
    let tm = null;
    const arm = () => { if (tm) timers.delete(tm); tm = { at: vnow + ms, fn: done }; timers.add(tm); };
    const done = () => { document.removeEventListener("pointerdown", arm, true); if (g === run) resolve(); };
    document.addEventListener("pointerdown", arm, true);
    arm();
  });
}

// ---------- chats ----------

// the other contacts, greyed: no messages
const others = [
  { name: "Léa", avatar: "characters/char_lea", smiley: "ui-contacts/ui_smiley_lea" },
  { name: "Sarah", avatar: "characters/char_sarah" },
  { name: "La Classe", avatar: "groups/group_class" },
];
// the contacts show six rows, each under its own drawn line (style.css)
const ROWS = 6;
let current = null;      // the chat on screen
let pending = null;      // the replies waiting: { chat, options, resolve }
let activity = 0;        // counts the messages, so the contacts list the chat that spoke last on top

function conv(id) {
  const c = chats[id];
  if (!c.el) {
    c.el = document.createElement("div");
    c.el.className = "conversation";
    c.el.hidden = true;
    $("conversations").appendChild(c.el);
  }
  return c.el;
}

function openChat(id) {
  current = id;
  only("chat");
  for (const k in chats) if (chats[k].el) chats[k].el.hidden = k !== id;
  document.querySelectorAll(".peek").forEach((p) => { p.hidden = p.dataset.chat !== id; });
  conv(id).hidden = false;
  chats[id].unread = false;
  chats[id].opened = true;
  chats[id].unseen = false;
  openGates(id);
  if (chats[id].onOpen) chats[id].onOpen();
  $("banner").hidden = true;
  $("banner").innerHTML = "";
  $("chat-name").textContent = t(chats[id].name);
  $("chat-avatar").src = art(chats[id].avatar);
  // a chat with faces shows them instead of its one picture
  const faces = chats[id].faces;
  $("chat-avatar").hidden = !!faces;
  $("chat-faces").hidden = !faces;
  if (faces) {
    $("chat-faces").querySelectorAll(".faces-l, .faces-r").forEach((half, i) => {
      half.innerHTML = faces[i].map((f) => `<img alt="" src="${art(f)}">`).join("");
    });
  }
  drawReplies();
  bottom(id);
}

function openContacts() {
  current = null;
  only("contacts");
  const list = $("chat-list");
  list.innerHTML = "";
  // the chats with messages first (the one that spoke last on top), then the others
  const ids = Object.keys(chats).filter((id) => chats[id].el).sort((a, b) => (chats[b].lastAt || 0) - (chats[a].lastAt || 0));
  const rows = [...ids.map((id) => ({ ...chats[id], id })), ...others].slice(0, ROWS);
  rows.forEach((c) => {
    const row = document.createElement("button");
    row.className = "row";
    row.innerHTML = `<img class="avatar" alt=""><span class="row-name"></span>`;
    row.querySelector("img").src = art(c.avatar);
    row.querySelector(".row-name").textContent = t(c.name);
    if (c.unread) row.insertAdjacentHTML("beforeend", `<span class="unread-dot"></span>`);
    if (c.smiley) row.insertAdjacentHTML("beforeend", `<img class="smiley" alt="" src="${art(c.smiley)}">`);
    if (c.id) row.onclick = () => openChat(c.id);
    else row.disabled = true;
    list.appendChild(row);
  });
}
$("back").onclick = openContacts;

const bottom = (id) => { const el = conv(id); el.scrollTop = el.scrollHeight; };

function label(id, text, cls = "time-label") {
  const d = document.createElement("div");
  d.className = cls;
  d.textContent = t(text);
  conv(id).appendChild(d);
  bottom(id);
}

// resolves once the chat has been opened
// linear (dev switch): a chat that isn't open gets one notification, then the story waits for the player to open it
const linear = () => document.documentElement.dataset.linear === "on";
let gates = [];   // waiting for a chat to be opened: { id, go, g }
function gate(id) {
  if (!linear() || instant || quiet || !id || current === id || !chats[id].unseen) return null;
  return new Promise((go) => gates.push({ id, go, g: run }));
}
function openGates(id) {
  const ready = gates.filter((x) => (id === undefined || x.id === id) && x.g === run);
  gates = gates.filter((x) => !ready.includes(x) && x.g === run);
  ready.forEach((x) => x.go());
}

const opened = (id) => new Promise((r) => { if (chats[id].opened) r(); else chats[id].onOpen = r; });

// messages already there before the story starts make no notification
let quiet = false;

// a message, right away. media: { kind: "video" } or { kind: "meme", caption }
function put(id, who, text, media) {
  const m = document.createElement("div");
  m.className = "message" + (who === ME ? " mine" : "");
  // every message under its sender's name; mine on the right, under a blue Moi
  const a = document.createElement("div");
  a.className = "message-author";
  a.textContent = t(who);
  m.appendChild(a);
  if (media) {
    const wrap = document.createElement("div");
    if (media.kind === "video") {
      wrap.className = "media-wrap";
      wrap.innerHTML = `<img alt="Camille qui chante au micro"><button class="play-hit" aria-label="Lecture"></button>`;
      wrap.querySelector("img").src = VIDEO;
      wrap.querySelector("button").onclick = toggleSong;
    } else {
      wrap.className = "meme";
      wrap.innerHTML = `<strong></strong><div class="crop"><img alt=""></div>`;
      wrap.querySelector("strong").textContent = t(media.caption);
      wrap.querySelector("img").src = VIDEO;
    }
    m.appendChild(wrap);
    // the picture takes its height only once loaded: go down again then (unless the player scrolled up meanwhile)
    const img = wrap.querySelector("img");
    if (!img.complete) img.addEventListener("load", () => {
      const el = conv(id);
      if (el.scrollHeight - el.scrollTop - el.clientHeight < img.clientHeight + 120) bottom(id);
    }, { once: true });
  } else {
    const p = document.createElement("p");
    fill(p, text);
    m.appendChild(p);
  }
  conv(id).appendChild(m);
  if (!quiet) chats[id].lastAt = ++activity;
  if (current !== id) {
    if (!quiet) chats[id].unread = true;
    if (who !== ME && !quiet) { notify(id, who, text, media); chats[id].unseen = true; }
    if (!$("contacts").hidden) openContacts();   // the unread dot appears on its row
  }
  bottom(id);
  return m;
}

// in a chat with faces (REQUINS), who is writing peeks out of the bottom line, three dots over the head
// (Mia has no drawing yet: Sarah's stands in)
const PEEK = { "Léa": "characters/char_lea", "Luca": "characters/char_thomas", "Mia": "characters/char_sarah",
  "Sarah": "characters/char_sarah", "Camille": "characters/char_camille" };

// the three dots under the name of who is writing; returns them, to be removed
function dots(id, who) {
  if (chats[id].faces && PEEK[who]) {
    const p = document.createElement("div");
    p.className = "peek";
    p.dataset.chat = id;
    p.hidden = current !== id;
    p.innerHTML = `<div class="typing"><i></i><i></i><i></i></div><img alt="">`;
    p.querySelector("img").src = art(PEEK[who]);
    $("conversations").appendChild(p);
    bottom(id);
    return p;
  }
  const d = document.createElement("div");
  d.className = "message";
  d.innerHTML = `<div class="message-author"></div><div class="typing"><i></i><i></i><i></i></div>`;
  d.firstChild.textContent = t(who);
  conv(id).appendChild(d);
  bottom(id);
  return d;
}

// someone writes for a while, stops, tries once more briefly, then gives up for good; nothing is sent
async function typesThenGivesUp(id, who) {
  let t = dots(id, who);
  await sleep(8000);
  t.remove();
  await sleep(1500);
  t = dots(id, who);
  await sleep(1000);
  t.remove();
}

// someone else writes: the three dots, then the message
// `typing`: how long the dots stay (by default, from the message's length)
async function say(id, who, text, media, wait = PACE.between, typing) {
  await sleep(wait);
  const t = dots(id, who);
  await sleep(typing ?? (media ? PACE.media : Math.min(PACE.typing[0] + (text || "").length * PACE.typing[1], PACE.typing[2])));
  t.remove();
  return put(id, who, text, media);
}

// ---------- replies ----------

// the replies, under a line; resolves with the index chosen, or -1 when the seconds run out
// with `seconds`: a hidden time limit, counted from when the chat is open (on the story's clock)
function choose(id, options, seconds) {
  return new Promise((resolve) => {
    const p = { chat: id, options, resolve };
    pending = p;
    if (seconds) {
      opened(id).then(() => sleep(seconds * 1000)).then(() => { if (pending === p) finish(-1); });
    }
    drawReplies();
  });
}

function finish(i) {
  const p = pending;
  pending = null;
  drawReplies();
  p.resolve(i);
}

function drawReplies() {
  const box = $("composer");
  box.innerHTML = "";
  // the replies push the chat up: its last messages stay in view
  if (current) requestAnimationFrame(() => bottom(current));
  if (!pending || pending.chat !== current) return;
  const r = document.createElement("div");
  r.className = "replies";
  pending.options.forEach((text, i) => {
    const b = document.createElement("button");
    fill(b, text);
    b.onclick = () => finish(i);
    r.appendChild(b);
  });
  box.appendChild(r);
}

// ---------- the video's sound: the drawn play button plays and pauses the song ----------

function toggleSong() {
  const song = $("song");
  if (song.paused) song.play().catch(() => {}); else song.pause();
}
const stopSong = () => $("song").pause();

// ---------- old film: the drawings with two versions (case, black screen, clock, hands) take turns ----------

// in the same beat, the six drawn lines take turns: data-line 0…5 on <html>
let line = 0;
document.documentElement.dataset.line = line;
setInterval(() => {
  document.body.classList.toggle("alt");
  line = (line + 1) % 6;
  document.documentElement.dataset.line = line;
}, 160);

// ---------- the story: ../story.js, played step by step ----------

const S = STORY.steps;
let ctx = null;           // the chat the story is writing in
let at = null;            // the step being played
let trail = [];           // the replies chosen so far: [{ id, pick }] (pick -1: said nothing in time)
let replay = [];          // while replaying at once: the replies to choose again, in order
let stopAt = null;        // while replaying at once: the step where it plays normally again
const reached = new Set();   // the steps played (marked in the tree)
const marks = {}, tagged = {};

// the black at the start: `ms` without a click, or 1 s after the click that wakes the phone
async function wake(ms) {
  if (instant) { blackOff(); lockScreen("19h58"); return; }
  blackOn();
  setWakeable(true);
  await Promise.race([idle(ms), new Promise((r) => { woken = () => sleep(1000).then(r); })]);
  woken = null;
  setWakeable(false);
  if (!$("asleep").hidden) { blackOff(); lockScreen("19h58"); }
}

// one thing of a step's `do` (the list is in ../story.js)
async function act([k, ...x]) {
  // linear: someone about to write in a chat whose notification hasn't been opened yet waits for it
  if (["put", "say", "media", "typing", "dots", "givesUp"].includes(k)) { const w = gate(ctx); if (w) await w; }
  const o = (typeof x[x.length - 1] === "object" && !Array.isArray(x[x.length - 1]) && k !== "media") ? x[x.length - 1] : {};
  switch (k) {
    case "in": ctx = x[0]; break;
    case "quiet": quiet = x[0]; break;
    case "time": label(ctx, x[0]); break;
    case "system": label(ctx, x[0], "system"); break;
    case "put": put(ctx, x[0], x[1]); break;
    case "say": await say(ctx, x[0], x[1], null, o.wait, o.typing); break;
    case "media": {
      const opt = x[2] || {};
      const m = await say(ctx, x[0], "", x[1], opt.wait, opt.typing);
      if (x[1].tag) tagged[x[1].tag] = { el: m, who: x[0] };
      break;
    }
    case "typing": { const t = dots(ctx, x[0]); await sleep(x[1]); t.remove(); break; }
    case "dots": dots(ctx, x[0]); break;
    case "givesUp": typesThenGivesUp(ctx, x[0]); break;
    case "wait": await sleep(x[0]); break;
    case "mark": marks[x[0]] = vnow; break;
    case "waitSince": await sleep(Math.max(0, x[1] - (vnow - (marks[x[0]] ?? vnow)))); break;
    // several people at once: each list plays on its own, side by side; the step goes on when all are done
    case "together": await Promise.all(x.map(async (lane) => { for (const a of lane) await act(a); })); break;
    case "ifNotOpened": if (!chats[x[0]].opened) for (const a of x[1]) await act(a); break;
    case "delete": {
      const tg = tagged[x[0]];
      if (!tg) break;
      const gone = document.createElement("p");
      gone.className = "deleted";
      gone.textContent = `${t(tg.who)} ${t("a supprimé ce message")}`;
      if (tg.el.querySelector(".media-wrap")) stopSong();
      tg.el.querySelector(".media-wrap, .meme")?.replaceWith(gone);
      break;
    }
    case "open": openChat(x[0]); break;
    case "wake": await wake(x[0]); break;
    case "black": stopSong(); hideCard(); blackOn(); await sleep(x[0]); break;
    case "blackText": blackOn(); showCard(x[0], false); await sleep(x[1]); hideCard(); break;
    case "lock": hideCard(); blackOff(); lockScreen(x[0]); break;
    case "end": blackOn(); showCard(x[0], true); break;
  }
}

// a step's replies: chosen by the player, or again at once while replaying
async function ask(id) {
  const c = S[id].choose;
  if (instant) return replay.shift() ?? 0;
  await sleep(PACE.replies);   // time to read the last message before the replies come
  return choose(S[id].chat, c.options.map((o) => o.text), c.seconds);
}

// play from step `id` until the story ends (or another play starts: back, jump)
async function play(id) {
  const g = run;
  while (id && g === run) {
    if (instant && id === stopAt) land(id);
    at = id;
    reached.add(id);
    drawTree();
    const step = S[id];
    if (step.chat) ctx = step.chat;
    for (const a of step.do || []) { await act(a); if (g !== run) return; }
    if (step.choose) {
      const i = await ask(id);
      if (g !== run) return;
      trail.push({ id, pick: i });
      const o = i < 0 ? { to: step.choose.silence, send: false } : step.choose.options[i];
      for (const a of o.before || []) await act(a);
      if (o.send !== false) {
        if (typeof o.send === "object") put(step.chat, ME, "", o.send);
        else put(step.chat, ME, o.send ?? o.text);
      }
      id = o.to;
    } else id = step.next;
  }
}

// the end of a replay at once: from here the story plays normally, in the step's chat
function land(id) {
  instant = false;
  $("banner").innerHTML = ""; $("banner").hidden = true;
  $("lock-below").innerHTML = "";
  if (S[id].chat && id !== "black") openChat(S[id].chat);
}

// everything as before the story: no chats, no replies, the clock, no notifications
function resetWorld() {
  pending = null; current = null; ctx = null; quiet = false; woken = null; activity = 0;
  timers.clear();
  gates = [];
  trail = []; reached.clear();
  for (const k in tagged) delete tagged[k];
  for (const k in marks) delete marks[k];
  for (const k in chats) Object.assign(chats[k], { el: null, opened: false, unread: false, unseen: false, onOpen: null, lastAt: 0 });
  $("conversations").innerHTML = "";
  $("composer").innerHTML = "";
  $("banner").innerHTML = ""; $("banner").hidden = true;
  $("lock-below").innerHTML = "";
  stopSong(); $("song").currentTime = 0;
  hideCard(); blackOff(); setWakeable(false);
  clockAt = null;
  only("lock");
}

// play the story up to step `target` at once, choosing `picks` on the way, then normally from there
function goTo(target, picks) {
  run++;
  resetWorld();
  replay = [...picks];
  stopAt = target;
  instant = target !== STORY.start;
  play(STORY.start);
}

// the way from the start to a step: the replies to choose on the way (the first ones that lead there)
function pathTo(target) {
  const prev = { [STORY.start]: null };
  const queue = [STORY.start];
  while (queue.length) {
    const id = queue.shift();
    if (id === target) break;
    const s = S[id];
    const out = s.choose
      ? [...s.choose.options.map((o, i) => [o.to, i]), ...(s.choose.silence ? [[s.choose.silence, -1]] : [])]
      : (s.next ? [[s.next, null]] : []);
    for (const [to, pick] of out) if (!(to in prev)) { prev[to] = [id, pick]; queue.push(to); }
  }
  const picks = [];
  for (let id = target; prev[id]; id = prev[id][0]) if (prev[id][1] !== null) picks.unshift(prev[id][1]);
  return picks;
}

// ---------- dev: the bar (Cmd+E), the switches to compare, and moving in the story ----------

// Cmd+E (Ctrl+E): inside the bar's frame, passed on to the bar (which opens the panel with it);
// opened alone (online), it shows and hides the dev panel itself, at once
const framed = window.parent !== window;
const showDev = (on) => {
  document.documentElement.toggleAttribute("data-dev-on", on);
  $("dev-panel").hidden = !on;
};
addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.code === "KeyE") {
    e.preventDefault();
    if (framed) window.parent.postMessage({ barToggle: true }, "*");
    else showDev(!document.documentElement.hasAttribute("data-dev-on"));
  }
});

// each switch: two or three values (a click goes to the next), written on <html> as data-hl, data-hl-art, data-group…; a click changes it at once.
// Remembered in this browser, and used only inside the bar: opened alone, the page starts with the first values.
const SETS = "transferee-v03:";
document.querySelectorAll("#dev-panel [data-set]").forEach((b) => {
  const { set, a } = b.dataset;
  const values = [a, b.dataset.b, b.dataset.c].filter(Boolean);
  let v = a;
  if (framed) try { const kept = localStorage.getItem(SETS + set); if (values.includes(kept)) v = kept; } catch {}
  const show = () => {
    document.documentElement.dataset[set.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = v;
    b.querySelector("span").textContent = v;
    b.setAttribute("aria-pressed", String(v !== a));
  };
  b.onclick = () => {
    v = values[(values.indexOf(v) + 1) % values.length];
    if (set === "lang") { relang(v); return; }
    if (set === "linear" && v === "off") setTimeout(() => openGates());   // turned off: whatever waited goes on
    try { v === a ? localStorage.removeItem(SETS + set) : localStorage.setItem(SETS + set, v); } catch {}
    show();
  };
  show();
  if (set === "lang") document.documentElement.lang = v;
});

// the language changed: everything written again in it, at once, back to the step where the story is
function relang(v) {
  try { v === "fr" ? localStorage.removeItem(SETS + "lang") : localStorage.setItem(SETS + "lang", v); } catch {}
  document.documentElement.dataset.lang = v;
  document.documentElement.lang = v;
  const b = document.querySelector('#dev-panel [data-set="lang"]');
  b.querySelector("span").textContent = v;
  b.setAttribute("aria-pressed", String(v !== "fr"));
  $("back").setAttribute("aria-label", t("Retour aux contacts"));
  if (typeof goTo === "function" && at) goTo(at, trail.map((x) => x.pick));
}

// ← back: to the last reply chosen, asked again (from the very start if none yet)
$("dev-back").onclick = () => {
  const last = trail[trail.length - 1];
  if (!last) return goTo(STORY.start, []);
  goTo(last.id, trail.slice(0, -1).map((t) => t.pick));
};

// pause: the others stop (their messages, their dots, the time to answer); the player can still read and answer
$("dev-pause").onclick = () => {
  paused = !paused;
  $("dev-pause").setAttribute("aria-pressed", String(paused));
  $("dev-pause").textContent = paused ? "▶ play" : "❚❚ pause";
};

// the tree: every step, the replies as branches; the step playing marked; a click on a step goes there
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function summary(s) {
  if (s.choose) return "replies";
  const l = (s.do || []).find((a) => ["say", "put", "media"].includes(a[0]));
  if (!l) return s.note || "";
  return l[0] === "media" ? `${l[1]} · [${l[2].kind}]` : `${l[1]} · ${l[2]}`;
}
function drawTree() {
  $("dev-at").textContent = at ? `(${at})` : "";
  if ($("tree").hidden) return;
  const seen = new Set();
  const node = (id) => {
    const cls = (id === at ? " here" : "") + (reached.has(id) ? " done" : "");
    if (seen.has(id)) return `<li><button type="button" class="tree-step tree-join${cls}" data-go="${id}">↪ (${id})</button></li>`;
    seen.add(id);
    const s = S[id];
    const self = `<button type="button" class="tree-step${cls}" data-go="${id}"><b>(${id})</b> ${esc(summary(s))}</button>`;
    if (s.choose) {
      const branches = s.choose.options.map((o) => `<li class="tree-reply">« ${esc(t(o.text))} »<ul>${node(o.to)}</ul></li>`).join("")
        + (s.choose.silence ? `<li class="tree-reply">nothing in ${s.choose.seconds} s<ul>${node(s.choose.silence)}</ul></li>` : "");
      return `<li>${self}<ul>${branches}</ul></li>`;
    }
    return `<li>${self}</li>` + (s.next ? node(s.next) : "");
  };
  $("tree").innerHTML = `<ul>${node(STORY.start)}</ul>`;
  $("tree").querySelectorAll("[data-go]").forEach((b) => {
    b.onclick = () => goTo(b.dataset.go, pathTo(b.dataset.go));
  });
  $("tree").querySelector(".here")?.scrollIntoView({ block: "nearest" });
}
$("dev-tree").onclick = () => {
  $("tree").hidden = !$("tree").hidden;
  $("dev-tree").setAttribute("aria-pressed", String(!$("tree").hidden));
  drawTree();
};

// the bar's dev square opens the panel (data-dev-on on <html>; anything data-dev shows with it)
addEventListener("message", (e) => {
  if (typeof e.data?.barDev !== "boolean") return;
  showDev(e.data.barDev);
});

// ---------- go ----------

goTo(STORY.start, []);
