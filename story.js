// transferee · the story: one for the whole project, read by every version (versions only change the look).
// The same steps, by the same names, as dialogues.md (the text to read and edit); this is what the game plays.
//
// A step: what happens in it (`do`, in order), then either `next` (the step after) or `choose` (the replies under the
// line; each leads `to` a step; `send` is what Moi sends, by default the reply's own words, `false` for nothing;
// `seconds` and `silence`: a hidden time limit, and where saying nothing leads).
// `chat`: where it happens (camille, requins, luca).
// The rule: Moi never writes on its own. Every message of Moi is a reply the player sends (a `choose`), one at a
// time; only the chats' history (`before`) has Moi's messages already there.
//
// What can happen, in `do`:
//   ["in", chat]                     what follows happens in that chat
//   ["quiet", true|false]            messages already there before the story: no notification
//   ["time", "aujourd'hui · 20h01"]  a date or a time, in green
//   ["system", "Luca a changé…"]     what happens in a group, in green
//   ["put", who, text]               a message, at once
//   ["say", who, text, {wait, typing}]   a message after `wait` ms, then `typing` ms of dots (by default from its length)
//   ["media", who, {kind: "video"|"meme", caption, tag}, {wait, typing}]   a picture; `tag` names it, to delete it later
//   ["typing", who, ms]              dots for that long, then nothing
//   ["dots", who]                    dots that stay
//   ["givesUp", who]                 writes 8 s, stops, tries 1 s, gives up (while the story goes on)
//   ["wait", ms]
//   ["together", [...], [...]]      several lists played at once (people writing at the same time); then the next
//   ["mark", name] / ["waitSince", name, ms]    a moment, and waiting until `ms` after it
//   ["ifNotOpened", chat, [...]]     only if that chat hasn't been opened yet
//   ["delete", tag]                  « X a supprimé ce message » in place of the tagged picture
//   ["open", chat]                   the player is taken into that chat
//   ["wake", ms]                     the black at the start: `ms` without a click, or 1 s after the click that wakes it
//   ["black", ms] / ["blackText", text, ms]   the screen black (with a line of text) for that long
//   ["lock", "7h58"]                 the phone wakes on the clock
//   ["end", [lines…]]                the black with its lines and the large REJOUER button

const STORY = { start: "before", steps: {

  // ---------- 1 · Camille ----------

  "before": { chat: "camille", note: "already in the chats", do: [
    ["quiet", true],
    ["in", "camille"],
    ["time", "lundi 23 novembre · 17h12"],
    ["put", "Camille", "t'as pris les notes en histoire ?"],
    ["put", "Moi", "ouais je te les envoie ce soir"],
    ["put", "Camille", "merciii t'es la meilleure"],
    ["time", "aujourd'hui · 19h58"],
    ["in", "requins"],
    ["time", "jeudi 10 décembre · 7h40"],
    ["put", "Léa", "oubliez pas ce soir c'est mon anni !!"],
    ["put", "Mia", "trop hâte"],
    ["put", "Luca", "on ramène quoi ?"],
    ["put", "Léa", "rien du tout, venez juste"],
    ["put", "Elias", "je serai là vers 21h"],
    ["time", "aujourd'hui · 10h12"],
    ["put", "Léa", "merci pour hier soir les gens ❤️"],
    ["put", "Mia", "meilleure soirée de l'année"],
    ["put", "Elias", "j'ai plus de voix"],
    ["in", "luca"],
    ["time", "hier · 16h32"],
    ["put", "Luca", "t'as avancé naruto sans moi ??"],
    ["put", "Moi", "juste un épisode"],
    ["put", "Luca", "MAIS"],
    ["put", "Luca", "on avait dit quoi"],
    ["put", "Moi", "pardon 😭😭"],
    ["put", "Moi", "jte jure il se passe rien"],
    ["put", "Luca", "ferme la je veux rien savoir"],
    ["put", "Moi", "mdrrrr"],
    ["put", "Luca", "tu passes chez moi avant d'aller chez léa ?"],
    ["put", "Moi", "ouais comme d'hab"],
    ["quiet", false],
  ], next: "black" },

  "black": { chat: "camille", note: "the phone asleep", do: [["wake", 12000]], next: "sorry" },

  "sorry": { chat: "camille", do: [
    ["put", "Camille", "trop désolée 😭"],
    ["say", "Camille", "j'ai pris tes AirPods sans faire exprès", { wait: 2100, typing: 1900 }],
  ], next: "first" },

  "first": { chat: "camille", choose: { options: [
    { text: "trop bien, je les cherchais partout !", to: "kind" },
    { text: "pas de souci, ça arrive", to: "kind" },
    { text: "t'es vraiment tête en l'air, j'en avais besoin", to: "hurt" },
  ] } },

  "kind": { chat: "camille", do: [
    ["say", "Camille", "déso encore, je te les rends lundi"],
  ], next: "kind-reply" },

  "kind-reply": { chat: "camille", choose: { options: [
    { text: "t'inquiète, t'étais en feu à l'anni de léa !!", to: "heart" },
    { text: "merci, c'était trop bien de chanter ensemble l'autre soir :)", to: "heart" },
  ] } },

  "heart": { chat: "camille", do: [
    ["say", "Camille", "❤️", { wait: 1000 }],
    ["wait", 500],
    ["typing", "Camille", 1000],
    ["wait", 1000],
  ], next: "group" },

  "hurt": { chat: "camille", do: [
    ["say", "Camille", "oui j'ai la tête ailleurs, c'est pas facile en ce moment"],
    ["wait", 2000],
    ["say", "Camille", "désolée", { wait: 0 }],
  ], next: "hurt-reply" },

  "hurt-reply": { chat: "camille", choose: { options: [
    { text: "ah bon ? qu'est ce qui t'arrive ?", to: "nothing" },
    { text: "oublie les pas lundi, c'est tout ce que je te demande", to: "gives-up" },
  ] } },

  "nothing": { chat: "camille", do: [
    ["say", "Camille", "c'est rien, je te les ramène lundi", { wait: 700, typing: 3200 }],
    ["wait", 600],
    ["typing", "Camille", 700],
    ["wait", 2500],
  ], next: "group" },

  "gives-up": { chat: "camille", do: [
    ["givesUp", "Camille"],
    ["wait", 4500],
  ], next: "group" },

  // ---------- 2 · REQUINS ----------

  "group": { chat: "requins", do: [
    ["time", "aujourd'hui · 17h20"],
    ["system", "Luca a changé la photo du groupe"],
    ["system", "Luca a renommé le groupe « REQUINS »"],
    ["time", "aujourd'hui · 20h01"],
    ["put", "Luca", "on joue contre Servette demain, qui vient nous voir ?"],
    ["mark", "luca"],
    // Mia and Léa answer at the same time; Léa sends her two messages one on the other
    ["together",
      [["say", "Mia", "gros match ! vasiii", { wait: 1800 }]],
      [["say", "Léa", "je vais au marché avec ma famille", { wait: 2400, typing: 3000 }],
       ["say", "Léa", "zzzz", { wait: 300, typing: 700 }]],
    ],
    // (at-you): only if the group still isn't open
    ["ifNotOpened", "requins", [
      ["say", "Luca", "@toi tu seras là ?", { wait: 1500 }],
      ["mark", "luca"],
    ]],
  ], next: "video" },

  "video": { chat: "requins", do: [
    ["waitSince", "luca", 5600],
    ["media", "Léa", { kind: "video", tag: "video" }, { wait: 0 }],
    // Mia reacts while Luca starts writing something, and stops
    ["together",
      [["say", "Mia", "queen C !!!", { wait: 2500 }]],
      [["wait", 1500], ["typing", "Luca", 3500]],
    ],
  ], next: "video-reply" },

  "video-reply": { chat: "requins", choose: { seconds: 12, silence: "how", options: [
    { text: "faire un meme", send: { kind: "meme", caption: "moi à 3h du mat au karaoké" }, to: "meme" },
    { text: "c'est pas drôle, est-ce que Camille est d'accord avec ça ?", to: "not-funny", before: [["time", "aujourd'hui · 20h03"]] },
    { text: "💀", to: "how" },
  ] } },

  "meme": { chat: "requins", do: [
    ["say", "Luca", "💀"],
  ], next: "last-word" },

  // 💀 or nothing: Luca makes his meme of the karaoke and asks; the same replies as after « trop tard »
  "how": { chat: "requins", do: [
    ["media", "Luca", { kind: "meme", caption: "queen C en tournée mondiale 👑", tag: "meme" }, { wait: 1500 }],
    ["say", "Luca", "vous le trouvez cmt ?"],
  ], next: "meme-reply" },

  "not-funny": { chat: "requins", do: [
    // Luca and Léa write at the same time
    ["together",
      [["say", "Luca", "rabat joieeeee"]],
      [["say", "Léa", "...", { wait: 2000 }]],
    ],
    ["say", "Léa", "c'est vrai qu'elle m'a dit de pas partager, faites pas tourner svp"],
    ["wait", 1400],
    ["delete", "video"],
    ["say", "Luca", "trop tard", { wait: 1400 }],
    ["media", "Luca", { kind: "meme", caption: "queen C en tournée mondiale 👑", tag: "meme" }, { wait: 1500 }],
  ], next: "meme-reply" },

  "meme-reply": { chat: "requins", choose: { options: [
    { text: "😂", to: "laugh" },
    { text: "Écrire à Luca en privé", send: false, to: "luca-private" },
  ] } },

  "laugh": { chat: "requins", note: "you stay in REQUINS", do: [], next: "last-word" },

  // ---------- 3 · Luca, in private ----------

  // the player is taken into Luca's chat; their message waits under the line, sent only when clicked
  // (a rule for the whole story: Moi never writes without the player sending it, except the chats' history)
  "luca-private": { chat: "luca", do: [
    ["open", "luca"],
    ["time", "aujourd'hui · 20h04"],
  ], next: "luca-ask" },

  "luca-ask": { chat: "luca", choose: { options: [
    { text: "luca je te connais, tu vas l'envoyer sur le groupe de memes de l'école ?", to: "luca-asked" },
    { text: "t'es un tueur 💀", to: "killer" },
  ] } },

  // the player cheers him on: Luca isn't stopped
  "killer": { chat: "luca", do: [
    ["say", "Luca", "mdrr je sais"],
  ], next: "last-word" },

  "luca-asked": { chat: "luca", do: [
    ["say", "Luca", "peut-être pk ?"],
  ], next: "luca-reply" },

  "luca-reply": { chat: "luca", choose: { options: [
    { text: "comme ça", to: "just-asking" },
    { text: "fais le pas", to: "dont-do-it" },
    { text: "j'ai déjà vu une histoire comme ça qui a mal fini", to: "similar-story" },
  ] } },

  // 01 · comme ça
  "just-asking": { chat: "luca", do: [
    ["say", "Luca", "chelou toi"],
    ["dots", "Luca"],
    ["wait", 3000],
  ], next: "last-word" },

  // 02 · fais le pas
  "dont-do-it": { chat: "luca", do: [
    ["say", "Luca", "rohhh"],
    ["say", "Luca", "c'est bon c'est juste un meme"],
  ], next: "dont-do-it-reply" },

  "dont-do-it-reply": { chat: "luca", choose: { options: [
    { text: "ouais t'as raison laisse tomber", to: "give-up" },
    { text: "imagine c'est toi à sa place", to: "empathy" },
    { text: "j'ai un mauvais pressentiment", to: "intuition" },
  ] } },

  "give-up": { chat: "luca", do: [["say", "Luca", "bah voilà mdrr"]], next: "last-word" },
  "empathy": { chat: "luca", do: [["say", "Luca", "bah je trouverais ça drôle moi"]], next: "last-word" },
  "intuition": { chat: "luca", do: [["say", "Luca", "tu lis dans les boules de cristal mtn ?"]], next: "last-word" },

  // 03 · j'ai déjà vu une histoire comme ça
  "similar-story": { chat: "luca", do: [["say", "Luca", "comment ça ?"]], next: "similar-story-reply" },

  "similar-story-reply": { chat: "luca", choose: { options: [
    { text: "y avait une fille dans la classe de ma cousine, ils avaient fait un meme d'elle aussi", to: "cousin-story" },
    { text: "nan laisse tomber", to: "last-word" },
  ] } },

  "cousin-story": { chat: "luca", do: [["say", "Luca", "et ?"]], next: "cousin-story-reply" },

  "cousin-story-reply": { chat: "luca", choose: { options: [
    { text: "même des gens qu'elle connaissait pas venaient se foutre de sa gueule dans les couloirs pendant des mois", to: "realisation" },
    { text: "bref fais comme tu veux", to: "last-word" },
  ] } },

  "realisation": { chat: "luca", do: [
    ["say", "Luca", "ah ouais"],
    ["say", "Luca", "chaud"],
    ["say", "Luca", "bon je vais l'enlever alors", { typing: 4000 }],
  ], next: "deleted" },

  "deleted": { chat: "requins", do: [
    ["in", "requins"],
    ["delete", "meme"],
    ["wait", 3000],
  ], next: "monday" },

  // ---------- 4 · the endings ----------

  // Luca wasn't stopped: Camille's last word, then « À suivre… »
  "last-word": { chat: "camille", do: [
    ["in", "camille"],
    ["say", "Camille", "t'es dans le groupe avec luca et léa ?", { wait: 3000 }],
    ["wait", 5000],
  ], next: "to-be-continued" },

  "to-be-continued": { chat: null, note: "the meme stays in REQUINS", do: [
    ["black", 1500],
    ["end", ["À suivre…"]],
  ] },

  // the prevention ending: the video and the meme are gone; Monday morning
  "monday": { chat: "camille", do: [
    ["black", 1500],
    ["blackText", "Lundi, 7h58.", 3000],
    ["lock", "7h58"],
    ["in", "camille"],
    ["say", "Camille", "t'es où que je te rende tes airpods ?", { wait: 600 }],
    ["wait", 5000],
    ["black", 1500],
    ["end", ["Fin.", "Pour Camille, ce lundi sera un lundi comme les autres.\nIl aurait pu en être autrement.",
      "Découvrez ce qui aurait pu se passer en rejouant."]],
  ] },

} };
