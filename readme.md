# head-md-transferer-mvp

Projet HEAD – Genève, Media Design (2026–2027).

Forwarded · MVP: scenes 1 and 2 (Camille, the AirPods; the REQUINS group, Léa's video).
Online: https://md-p2p-ram.github.io/head-md-forwarded-mvp/

## What's here

- `index.html`: the page
- `css/style.css`: the look
- `js/script.js`: the story (messages, replies, timings)
- `assets/`
  - `characters/` portraits (`char_…`)
  - `groups/` group pictures (`group_…`)
  - `ui/` phone, clock, contacts page, notification, highlight (`ui_…`)
  - `symbols/` drawn emoji (`emoji_…`)
  - `media/` the video's still (`msg_video.png`)
  - `sound/` the video's sound
  - `fonts/` the handwriting font

Plain files, no build: double-click `index.html` to play it.

## Publishing from the terminal

This folder lives inside the project's repository (`–26-11-17_play-2-prev`); the online page is the repository
`md-p2p-RAM/head-md-forwarded-mvp`, whose `main` branch GitHub Pages publishes. Run these from the project folder.

Once, to tell git where the online page is:

    git remote add pages https://github.com/md-p2p-RAM/head-md-forwarded-mvp.git

Each time you want the page online:

    git add mvp
    git commit -m "what changed"
    git subtree push --prefix mvp pages main

The page updates about a minute later.
