# TRANSFERÉE

—HEAD Genève, MD1 (2026)

https://md-p2p-ram.github.io/head-md-forwarded-mvp/

## What's here

- `index.html`: the page
- `story.js`: the story, as steps (every message, reply, branch and timing); the same steps as `dialogues.md` in the
  project folder
- `story-en.js`: the story in English, line by line (each French line of `story.js` and its English)
- `js/script.js`: plays the story (chats, notifications, replies) and the dev tools
- `css/style.css`: the look
- `assets/`
  - `characters/` portraits (`char_…`)
  - `groups/` group pictures (`group_…`)
  - `ui-lock/` phone, clock and its hands, highlight
  - `ui-global/` the drawn lines (black lying, red upright, six of each), the notification post-its
  - `ui-contacts/` the contacts title, smileys
  - `ui-symbols/` drawn emoji (`emoji_…`)
  - `ui_notifications/` the post-it's arrival (`notif_in.png`, five frames)
  - `media/` the video's still (`msg_video.png`)
  - `sound/` the video's sound
  - `fonts/` the handwriting font

- `experience.json`, `icon.png`, `preview.webp`: for the class launcher (title, description, icon, preview)

Plain files, no build: double-click `index.html` to play it.

## Dev

**Cmd+E** (Ctrl+E) shows and hides the dev panel, bottom left:
- switches to compare: the highlight (revealed left to right or at once), its drawing (blue or yellow), the REQUINS
  header (the faces before or after the name), the post-it's arrival (unrolled or at once), its folded corner
- **language**: French or English; the story is written again at once, at the same step
- **linear**: a chat that isn't open gets one notification, then the story waits until the player opens it
- **← back**: the last reply again, as things were before it
- **❚❚ pause**: the others stop (messages, writing, the time to answer)
- **tree**: every step and its branches; click one to go there at once

## Publishing from the terminal

In the project (`–26-11-17_play-2-prev`), the page is the folder `v03/` with `story.js` and `story-en.js`
beside it (one story for every version). The online page is the repository `md-p2p-RAM/head-md-forwarded-mvp`, whose `main` branch GitHub
Pages publishes: there, `story.js` and `story-en.js` sit next to `index.html`, which loads them from there.

Once, to tell git where the online page is (already done on rai's Mac):

    git remote add pages https://github.com/md-p2p-RAM/head-md-forwarded-mvp.git

Each time, first see whether someone changed the page online (and bring it into the project):

    git fetch pages main
    git diff --stat pages/main HEAD:v03

Then Claude makes one new version of the online page from `v03/` and `story.js`, on top of the online history,
and sends it. The page updates about a minute later.
