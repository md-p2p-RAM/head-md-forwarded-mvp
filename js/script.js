// Forwarded · MVP: scenes 1 and 2 of the script, with the drawings in assets/. Plain script, opens from the disk.

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const art = (path) => "assets/" + path + ".png";
const ME = "Moi";

// the video: a still drawing (frame and play button drawn in); its sound is the song
const VIDEO = "assets/media/msg_video.png";

// the drawn emoji: these characters show as drawings wherever they're written
const EMOJI = { "❤️": "symbols/emoji_heart", "💀": "symbols/emoji_skull", "😭": "symbols/emoji_cry" };
// write `text` into `el`, the drawn emoji as pictures; a message of emoji only gets them big
function fill(el, text) {
  el.textContent = "";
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
  requins: { name: "REQUINS", avatar: "groups/group_requin" },
};

// ---------- the clock ----------

const hm = (t) => { const m = /(\d{1,2})h(\d{2})/.exec(t); return m ? +m[1] * 60 + +m[2] : 0; };
let clockAt = null;   // the time shown, in minutes

// show `time` ("19h58"); from the time shown before, the hands turn forward, calm and slow
function setClock(time) {
  const target = hm(time);
  const gap = clockAt === null ? 0 : ((target - clockAt) % 720 + 720) % 720;
  $("clock-time").textContent = time;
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

// the clock, with a caption under it
function lockScreen(time, caption) {
  only("lock");
  setClock(time);
  const below = $("lock-below");
  below.innerHTML = "";
  if (caption) {
    const c = document.createElement("span");
    c.className = "ellipsis-caption";
    c.textContent = caption;
    below.appendChild(c);
  }
}

// a notification, as on a phone: the sender's portrait on the left, their name and the message on the right
function notice(from, text, onclick) {
  const n = document.createElement("button");
  n.className = "lock-notice";
  n.innerHTML = "<img alt=''><span><b></b><i></i></span>";
  n.querySelector("img").src = art(chats[from].avatar);
  n.querySelector("b").textContent = chats[from].name;
  fill(n.querySelector("i"), text);
  n.onclick = onclick;
  return n;
}

// a new message in a chat that isn't open: its notification, under the clock or over the open app.
// It never stops the story. Notifications pile up like post-its: each new one lands on the others,
// a little shifted and tilted; opening a chat clears the pile.
const TILTS = [[0, 0, -1.2], [5, -4, 1.6], [-4, 3, -2.4], [3, 5, 0.8], [-6, -2, 2.2], [2, -5, -0.6]];
function notify(id, who, text, media) {
  const what = media ? (media.kind === "video" ? "a envoyé une vidéo" : "a envoyé une image") : text;
  const line = id === "requins" ? `${who} : ${what}` : (media ? `${who} ${what}` : what);
  const n = notice(id, line, () => openChat(id));
  const pile = !$("lock").hidden ? $("lock-below") : $("banner");
  const [x, y, r] = TILTS[pile.querySelectorAll(".lock-notice").length % TILTS.length];
  n.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg)`;
  pile.appendChild(n);
  pile.hidden = false;
}

const blackOn = () => { $("asleep").hidden = false; };
const blackOff = () => { $("asleep").hidden = true; };

// at the start: a click on the black wakes the phone (the clock), a click on the clock opens the contacts
let wakeable = false, unlockable = false;
let woken = null;   // set during the black at the start: called when the phone is woken by a click
$("asleep").onclick = () => {
  if (!wakeable) return;
  blackOff();
  lockScreen("19h58");
  if (woken) woken();
};
$("lock").onclick = (e) => {
  if (unlockable && !e.target.closest(".lock-notice")) openContacts();
};
function setWakeable(on) { wakeable = on; $("asleep").classList.toggle("wakeable", on); }
function setUnlockable(on) { unlockable = on; $("lock").classList.toggle("unlockable", on); }

// resolves after `ms` without a click (each click starts the wait again)
function idle(ms) {
  return new Promise((resolve) => {
    let timer;
    const arm = () => { clearTimeout(timer); timer = setTimeout(done, ms); };
    const done = () => { document.removeEventListener("pointerdown", arm, true); resolve(); };
    document.addEventListener("pointerdown", arm, true);
    arm();
  });
}

// ---------- chats ----------

// the other contacts, greyed: no messages in the MVP
const others = [
  { name: "Léa", avatar: "characters/char_lea", smiley: "ui/ui_smiley_lea" },
  { name: "Thomas", avatar: "characters/char_thomas", smiley: "ui/ui_smiley_thomas" },
  { name: "Sarah", avatar: "characters/char_sarah" },
  { name: "La Classe", avatar: "groups/group_class" },
];
// the ruled lines of assets/ui/ui_contacts.png, in % of its height: a row sits between two
const LINES = [13.75, 24.98, 36.28, 48.18, 61.02, 73.25, 84.49];
let current = null;      // the chat on screen
let pending = null;      // the replies waiting: { chat, options, resolve, left }

function conv(id) {
  const c = chats[id];
  if (!c.el) {
    c.el = document.createElement("div");
    c.el.className = "conversation";
    c.el.hidden = true;
    $("conversations").appendChild(c.el);
    c.lastTime = null;
  }
  return c.el;
}

function openChat(id) {
  current = id;
  only("chat");
  for (const k in chats) if (chats[k].el) chats[k].el.hidden = k !== id;
  conv(id).hidden = false;
  chats[id].unread = false;
  chats[id].opened = true;
  if (chats[id].onOpen) chats[id].onOpen();
  $("banner").hidden = true;
  $("banner").innerHTML = "";
  $("chat-name").textContent = chats[id].name;
  $("chat-avatar").src = art(chats[id].avatar);
  drawReplies();
  bottom(id);
}

function openContacts() {
  current = null;
  only("contacts");
  const list = $("chat-list");
  list.innerHTML = "";
  // the chats with messages first (the one talking now on top), then the others
  const ids = Object.keys(chats).filter((id) => chats[id].el).reverse();
  const rows = [...ids.map((id) => ({ ...chats[id], id })), ...others].slice(0, LINES.length - 1);
  rows.forEach((c, i) => {
    const row = document.createElement("button");
    row.className = "row";
    row.style.top = LINES[i] + "%";
    row.style.height = LINES[i + 1] - LINES[i] + "%";
    row.innerHTML = `<img class="avatar" alt=""><span class="row-name"></span>`;
    row.querySelector("img").src = art(c.avatar);
    row.querySelector(".row-name").textContent = c.name;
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
  d.textContent = text;
  conv(id).appendChild(d);
  bottom(id);
}

// resolves once the chat has been opened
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
  a.textContent = who;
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
      wrap.querySelector("strong").textContent = media.caption;
      wrap.querySelector("img").src = VIDEO;
    }
    m.appendChild(wrap);
  } else {
    const p = document.createElement("p");
    fill(p, text);
    m.appendChild(p);
  }
  conv(id).appendChild(m);
  if (current !== id) {
    chats[id].unread = true;
    if (who !== ME && !quiet) notify(id, who, text, media);
    if (!$("contacts").hidden) openContacts();   // the unread dot appears on its row
  }
  bottom(id);
  return m;
}

// the three dots under the name of who is writing; returns them, to be removed
function dots(id, who) {
  const t = document.createElement("div");
  t.className = "message";
  t.innerHTML = `<div class="message-author"></div><div class="typing"><i></i><i></i><i></i></div>`;
  t.firstChild.textContent = who;
  conv(id).appendChild(t);
  bottom(id);
  return t;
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
async function say(id, who, text, media, wait = 700, typing) {
  await sleep(wait);
  const t = dots(id, who);
  await sleep(typing ?? (media ? 1400 : Math.min(500 + (text || "").length * 35, 1900)));
  t.remove();
  return put(id, who, text, media);
}

// ---------- replies ----------

// the replies, under a line; resolves with the index chosen, or -1 when the seconds run out
// with `seconds`: a hidden time limit, counted from when the chat is open
function choose(id, options, seconds) {
  return new Promise((resolve) => {
    const p = { chat: id, options, resolve };
    pending = p;
    if (seconds) {
      opened(id).then(() => {
        if (pending !== p) return;   // already answered
        p.timer = setTimeout(() => { if (pending === p) finish(-1); }, seconds * 1000);
      });
    }
    drawReplies();
  });
}

function finish(i) {
  const p = pending;
  clearTimeout(p.timer);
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

setInterval(() => document.body.classList.toggle("alt"), 160);

// ---------- scene 1: Camille ----------

async function scene1() {
  // three weeks ago: nothing to do with the karaoke
  quiet = true;
  label("camille", "lundi 23 novembre · 17h12");
  put("camille", "Camille", "t'as pris les notes en histoire ?");
  put("camille", ME, "ouais je te les envoie ce soir");
  put("camille", "Camille", "merciii t'es la meilleure");
  label("camille", "aujourd'hui · 19h58");
  quiet = false;

  // black; woken or not, her first message comes after 12 s without a click
  blackOn();
  setWakeable(true);
  setUnlockable(true);
  // 12 s without a click, or 1 s after a click wakes the phone
  await Promise.race([idle(12000), new Promise((r) => { woken = () => sleep(1000).then(r); })]);
  woken = null;
  setWakeable(false);
  if (!$("asleep").hidden) { blackOff(); lockScreen("19h58"); }
  // her message in two: clicked quickly, the chat shows her still writing the second
  put("camille", "Camille", "trop désolée 😭");
  // 4 s between her two messages: 2.1 s of nothing, then 1.9 s of dots
  await say("camille", "Camille", "j'ai pris tes AirPods sans faire exprès", null, 2100, 1900);

  const first = ["trop bien, je les cherchais partout !", "pas de souci, ça arrive", "t'es vraiment tête en l'air, j'en avais besoin"];
  const a = await choose("camille", first);
  put("camille", ME, first[a]);

  if (a < 2) {
    // positive
    await say("camille", "Camille", "déso encore, je te les rends lundi");
    const second = ["t'inquiète, t'étais en feu à l'anni de léa !!", "merci, c'était trop bien de chanter ensemble l'autre soir :)"];
    const b = await choose("camille", second);
    put("camille", ME, second[b]);
    await say("camille", "Camille", "❤️", null, 1000);
    // after her heart she starts writing, 1 s, deletes it; the group comes in 2.5 s after the heart
    await sleep(500);
    const t = dots("camille", "Camille");
    await sleep(1000);
    t.remove();
    await sleep(1000);
    return;
  } else {
    // negative
    await say("camille", "Camille", "oui j'ai la tête ailleurs, c'est pas facile en ce moment");
    await sleep(2000);
    await say("camille", "Camille", "désolée", null, 0);
    const second = ["ah bon ? qu'est ce qui t'arrive ?", "oublie les pas lundi, c'est tout ce que je te demande"];
    const b = await choose("camille", second);
    put("camille", ME, second[b]);
    if (b === 0) {
      // she takes her time over this one, then quickly starts another and erases it after 0.7 s
      await say("camille", "Camille", "c'est rien, je te les ramène lundi", null, 700, 3200);
      await sleep(600);
      const t = dots("camille", "Camille");
      await sleep(700);
      t.remove();
      // the group comes in only once her dots are gone
      await sleep(2500);
      return;
    }
    // "oublie les pas lundi…": she starts writing at once, before the group comes in
    typesThenGivesUp("camille", "Camille");
  }
  // a pause before the group comes in (the heart branch has its own, above)
  await sleep(4500);
}

// ---------- scene 2: REQUINS ----------

async function scene2() {
  // earlier in the group, to scroll back to: Léa's birthday
  quiet = true;
  label("requins", "jeudi 10 décembre · 7h40");
  put("requins", "Léa", "oubliez pas ce soir c'est mon anni !!");
  put("requins", "Mia", "trop hâte");
  put("requins", "Luca", "on ramène quoi ?");
  put("requins", "Léa", "rien du tout, venez juste");
  put("requins", "Elias", "je serai là vers 21h");
  label("requins", "aujourd'hui · 10h12");
  put("requins", "Léa", "merci pour hier soir les gens ❤️");
  put("requins", "Mia", "meilleure soirée de l'année");
  put("requins", "Elias", "j'ai plus de voix");
  quiet = false;

  label("requins", "aujourd'hui · 17h20");
  label("requins", "Luca a changé la photo du groupe", "system");
  label("requins", "Luca a renommé le groupe « REQUINS »", "system");
  label("requins", "aujourd'hui · 20h01");
  // the same evening, over Camille's chat: the group's messages come as notifications until it's opened
  put("requins", "Luca", "on joue contre Servette demain, qui vient nous voir ?");
  let lucaAt = Date.now();   // when Luca last wrote
  // (Camille's typing is set off in each ending of scene 1, never at the same moment as a notification)

  // the group, calmer: about 2 s between one message and the next one's dots
  const GAP = 2000;
  await say("requins", "Mia", "gros match ! vasiii", null, GAP);
  await say("requins", "Léa", "je vais au marché avec ma famille", null, GAP);
  await say("requins", "Léa", "zzzz", null, GAP);
  // right after Léa's zzzz, if the group still isn't open: Luca asks you
  if (!chats.requins.opened) {
    await say("requins", "Luca", "@toi tu seras là ?", null, 1500);
    lucaAt = Date.now();
  }
  // Léa's video: at least 7 s after Luca's last message
  await sleep(Math.max(0, 7000 - (Date.now() - lucaAt) - 1400));
  const video = await say("requins", "Léa", "", { kind: "video" }, 0);

  await sleep(5000);
  await say("requins", "Mia", "queen C !!!", null, 0);

  const pick = await choose("requins", [
    "faire un meme",
    "c'est pas drôle, est-ce que Camille est d'accord avec ça ?",
    "💀",
  ], 12);

  if (pick === 0) {
    put("requins", ME, "", { kind: "meme", caption: "moi à 3h du mat au karaoké" });
    await say("requins", "Luca", "💀");
  } else if (pick === 1) {
    put("requins", ME, "c'est pas drôle, est-ce que Camille est d'accord avec ça ?");
    await say("requins", "Luca", "rabat joieeeee");
    await say("requins", "Léa", "...", null, 1400);
    await say("requins", "Léa", "c'est vrai qu'elle m'a dit de pas partager, faites pas tourner svp");
    await sleep(1400);
    // Léa deletes the video
    const gone = document.createElement("p");
    gone.className = "deleted";
    gone.textContent = "Léa a supprimé ce message";
    stopSong();
    video.querySelector(".media-wrap").replaceWith(gone);
    await say("requins", "Luca", "trop tard", null, 1400);
    await say("requins", "Luca", "", { kind: "meme", caption: "queen C en tournée mondiale 👑" }, 600);
  } else {
    if (pick === 2) put("requins", ME, "💀");
    await say("requins", "Luca", "vous le trouvez cmt ?", null, 900);
  }
  // the last word: Camille
  await say("camille", "Camille", "t'es dans le groupe avec luca et léa ?", null, 3000);
  await sleep(5000);
}

// ---------- the end of the MVP ----------

async function end() {
  setUnlockable(false);
  stopSong();
  blackOn();
  await sleep(1500);
  blackOff();
  only("lock");
  $("lock-below").innerHTML = "";
  setClock("20h06");
  const c = document.createElement("span");
  c.className = "ellipsis-caption";
  c.textContent = "à suivre";
  const again = document.createElement("button");
  again.className = "primary";
  again.textContent = "Rejouer →";
  again.onclick = () => location.reload();
  $("lock-below").append(c, again);
}

(async () => {
  await scene1();
  await scene2();
  await end();
})();
