# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Three audiences with equal priority; none wins by default when their needs conflict:

- **Families at home**, mixed ages in one room, around a television.
- **Friends at gatherings**, who want a fast, competitive round.
- **Teachers in class**, running the game from one device on a projector, with students who have no phones.

In each, one person is the host (المقدم): reads the question, sees the answer, judges. The others play in teams.

## Product Purpose

«حروف كلاسيكية» is a team letters quiz. Teams answer questions whose answers start with the chosen letter, and win by connecting a path of cells across the board. Success, in the owner's words: his family and friends enjoy it.

## Positioning

A live contest in the same room, modelled on the old TV show «حروف»: the board is on the shared screen, every player's phone is a buzzer, and a human host judges. It supports two teams on boards from 3×3 to 10×10, and three or four teams on hexagonal or octagonal boards («سباق التاج»).

## Operating Context

- Three kinds of screen in one session: shared display (TV, projector, laptop), the host's device, players' phones.
- Players join by QR code or a 5-character room code.
- The display can be one full screen, or split into a board-only screen and a questions-only screen.
- School preset runs without student devices: the host presses the button of the team that was first.
- Old smart-TV browsers are a real environment (build targets Chrome 79 and Safari 13).

## Capabilities and Constraints

- Free, and no sign-up (owner's standing constraint).
- Arabic only, right to left (owner's standing constraint). The footer credit carries a short English line.
- Every page address is two letters: `hs` host, `pl` player, `sc` screen, `bd` board, `qs` questions.
- Team colours are chosen by the host only.
- Whoever answers picks the next letter from their phone by default.
- Rooms live in server memory: a restart or deploy ends running games.
- Free hosting plan that sleeps when idle, so the first visit can be slow. Upgrading is undecided.
- Question bank: 168 trial questions (6 per letter), not reviewed by a specialist.
- Not built: question administration, teachers' own questions, choosing subject areas.

## Brand Commitments

- Name: «حروف كلاسيكية».
- Stays close to the spirit of the old TV show «حروف» (owner's standing constraint).
- Footer credit «من وحي سعد بن إبراهيم / inspired by Saad Ibrahim», linked to me@saadibrahim.sa.

## Evidence on Hand

- Real screenshots of the running game: `public/shots/tv.webp`, `player.webp`, `host.webp`; share image `public/og.jpg`.
- No testimonials, user counts, press or school endorsements exist. Do not invent any.

## Product Principles

1. The people in the room come first; screens serve the contest between them.
2. Anyone can join in seconds: no payment, no account, no download.
3. A grandparent and a child must both be able to read it and play it.
4. Keep the spirit of the old show when adding anything new.
5. Claim only what the game does today.

## Accessibility & Inclusion

Must suit older adults and children (owner's requirement): readable text, large touch targets, plain words. No formal standard has been set.
