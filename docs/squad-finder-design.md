# XPlayVerse: squad finder design

## Why

XPlayVerse had a feed, chat rooms, a games list, an AI suggestor and a paid badge, with nothing connecting them.
The main purpose is now: **find people to play with tonight, and know they will show up.**

Core loop: set up a gamer profile, browse or post a squad, join, talk in the squad chat, play, rate who showed up, get better matches.

## Approaches considered

| Approach | Trade-off |
| --- | --- |
| Squad posts people browse, ranked by a match score (chosen) | Easy to understand, useful with few users, every match can be explained |
| Automatic queue that forms squads | Impressive, but never fills without many users online |
| Plain "looking for group" posts in the feed | Smallest change, but no slots, no matching, no trust |

An empty board is the known weakness of every squad finder. Two answers: a squad page is a public link that can be sent to friends
who have no account yet, and every game page or AI suggestion can start a squad.

## Not included

Voice chat, automatic queueing, native apps, stored notifications, game account linking.

## Data

`User` gains an optional `gamer` object (existing users keep working without it):

```
gamer: {
  bio: String (max 280),
  region: one of REGIONS,
  timeZone: IANA string,
  languages: [String] (max 5),
  platforms: [one of PLATFORMS],
  playstyle: one of PLAYSTYLES,
  mic: Boolean,
  availability: [one of AVAILABILITY],
  games: [{ name, image, skill: one of SKILLS }] (max 12)
}
```

`Squad`:

```
host: User, game: { name, image }, title (max 80), description (max 500),
region, platform, playstyle, skill (one of SKILLS or "any"), mic: Boolean,
size: 2..10 (total, host included), members: [User] (host first), removed: [User],
startsAt: Date, status: "open" | "closed", reminded: Boolean, timestamps
```

"Full" is derived (`members.length >= size`). A squad is over six hours after `startsAt`; it then leaves the board.

`Rating`: `{ squad, from, to, showedUp: Boolean, playAgain: Boolean }`, unique on `(squad, from, to)`.

`Notification`: `{ user, text, link, read: Boolean, createdAt }`. MongoDB deletes them after 30 days.

Reminders: a job runs every minute and notifies all members of an open squad once, when it starts within 30 minutes.
A squad posted less than 30 minutes before its start gets no reminder. Reminders are shown in the app only, not sent by email.

`Post` gains an optional `squad` reference, shown in the feed as a joinable card.

Shared value lists (served by `GET /api/squads/options`, never duplicated in the frontend):

```
REGIONS    = ["India", "Asia", "Europe", "North America", "South America", "Middle East", "Africa", "Oceania"]
PLATFORMS  = ["PC", "PlayStation", "Xbox", "Switch", "Mobile"]
PLAYSTYLES = ["casual", "competitive", "learning"]
SKILLS     = ["beginner", "intermediate", "advanced", "pro"]
AVAILABILITY = ["morning", "afternoon", "evening", "night"]   (06-12, 12-17, 17-22, 22-06 in the user's time zone)
```

## Match score

A pure function `matchSquad(gamer, squad)` returning `{ score: 0..100, reasons: [String] }`:
game 40, skill 20 (one tier apart gives 10, squad "any" gives 20), region 15, start time inside availability 15, playstyle 10.
`reasons` are short human phrases such as "You play Valorant", "Same region", "Starts when you usually play".
A user with no `gamer.games` gets `match: null`, not a low score.

## API

Errors are always `{ message }` with a correct status. Every route needs login unless marked public. The cookie is the only credential; the user is never read from the body.

Public user shape: `{ _id, name, username, profilePicture, isVerified }`. Email is only returned for yourself.

| Method and path | Body or query | Returns |
| --- | --- | --- |
| GET /api/health (public) | | `{ ok: true }`, called every 3 minutes on Render to stay awake |
| GET /api/me | | `{ user }` with email and `gamer` |
| GET /api/users?search= | max 30 results, never yourself | `[publicUser]` |
| GET /api/users/:id | | publicUser plus `gamer`, `createdAt`, `stats` |
| PUT /api/users/:id | own id only: `name`, `username`, `gamer` | own user |
| DELETE /api/users/:id | own id only; clears the cookie | `{ message }` |
| GET /api/squads/options (public) | | `{ regions, platforms, playstyles, skills, availability }` |
| GET /api/squads | `game, region, platform, playstyle, mine=1` | `[squad]`, best match first, then soonest |
| POST /api/squads | squad fields | 201 squad |
| GET /api/squads/:id (public) | | squad |
| POST /api/squads/:id/join | | squad; 409 when full, closed, over or removed |
| POST /api/squads/:id/leave | before `startsAt`; the host cannot leave, only close | squad |
| POST /api/squads/:id/close | host only | squad |
| POST /api/squads/:id/remove | host only, before `startsAt`, `{ userId }` | squad |
| POST /api/squads/:id/ratings | member, after `startsAt`: `{ userId, showedUp, playAgain }` | `{ message }`; rating again overwrites |
| GET /api/squads/:id/ratings | member | own ratings `[{ to, showedUp, playAgain }]` |
| GET /api/games/trending (public) | | `{ games: [game], source: "rawg" or "fallback" }` |
| GET /api/games/search?q= (public) | | same shape |
| POST /api/ai/parse-squad | `{ text, timeZone }` | `{ game, title, region, platform, playstyle, skill, mic, size, startsAt }`, unknown values null |
| POST /api/ai/smart-reply | `{ message }` | `[String]` |
| POST /api/ai/recommend | `{ query }` | `{ ok, aiText, rawgResults }` |
| GET /api/posts?before= | ISO date, pages of 20 | `[post]` newest first |
| POST /api/posts | multipart `caption`, `image`, `squadId` | 201 populated post |
| DELETE /api/posts/:id | own post only | `{ message }` |
| GET /api/posts/user/:userId, POST /api/posts/:id/like, POST /api/posts/:id/comment | unchanged | populated post(s) |
| GET /api/chats | | `[{ user, lastMessage: { content, createdAt, sender }, roomId }]`, newest first |
| GET /api/notifications | | `{ items: [{ _id, text, link, read, createdAt }], unread }`, newest 30 |
| POST /api/notifications/read | | marks all of yours as read |
| GET /api/rooms, POST /api/rooms | | unchanged |
| signup, verify-otp, login, logout, paypal | | unchanged paths |

Squad shape: all fields with `host` and `members` as public users each carrying `stats`, plus
`isFull`, `isOver`, and `match` (`{ score, reasons }` or null; null when logged out). `removed` is never returned.

`stats`: `{ squadsPlayed, showUpRate (0..100 or null when unrated), playAgain (count) }`.
For one squad, a player counts as present when at least half of their raters said so, so one angry rater cannot sink a record.

game: `{ id, name, background_image, rating, released, genres: [{ id, name }] }`.
AI routes answer 503 `{ message }` when no Gemini key is set or Gemini fails.

## Sockets

The handshake is authenticated from the same cookie; unauthenticated sockets are refused. The sender is always the socket's user.

| Client emits | Server emits |
| --- | --- |
| `join_room` roomName | `previous_messages` `{ room, messages }` (last 100, oldest first) |
| `leave_room` roomName | |
| `send_message` `{ room, content }` | `receive_message` message (has `room`) |
| `join_private_chat` `{ userId }` | `previous_private_messages` `{ roomId, messages }` |
| `send_private_message` `{ userId, content }` | `receive_private_message` message (has `roomId`) to both people |
| | `squad_updated` `{ _id }` to everyone when a squad changes |
| | `notify` `{ _id, text, link, read, createdAt }` to one user: someone joined, you were removed, squad closed, squad starts soon |
| | `chat_error` `{ message }` |

Squad chat uses room `squad:<id>` and is only for current members. Private rooms are the two ids sorted and joined with `_`, as before, so existing chats are kept.
Content is trimmed and limited to 1000 characters.
Messages: `{ _id, room or roomId, content, createdAt, time, userId or sender: publicUser or null }`.

## Look

Dark, purple, flat. Slots are the signature: every squad shows its party as a row of seats, filled with avatars or left open.
Purple is for brand and navigation. Lime is used only for an open seat and the join action, so the eye always finds where to go.
Tokens live in `frontend/src/theme.js`; pages do not use raw hex values.
