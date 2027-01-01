# XPlayVerse

**Find people to play with tonight, and know they will show up.**

XPlayVerse is a full-stack MERN app for gamers who are tired of queueing alone. Post a squad with open seats, get matched with
players by game, skill, region and time, talk in a live squad chat, and build a record of showing up.

**[Open the live app](https://xplayverse-squads.onrender.com)** and sign in with Google.

![The XPlayVerse home page](docs/images/home.jpg)

| Squad board with match scores | Popular games |
| --- | --- |
| ![The squad board](docs/images/squads.jpg) | ![The games page](docs/images/games.jpg) |

## What it does

| | |
| --- | --- |
| **Squads** | Post "need 2 for ranked tonight" with a time, size, platform and playstyle. Players take a seat and the board updates live. |
| **Match scores** | Every squad gets a score for you, with the reasons: same game, close in skill, same region, starts when you usually play. |
| **Show-up record** | After a session, players say who came and who they would play with again. Most of the squad has to agree before a no-show counts. |
| **Shareable links** | A squad page opens without an account, so you can send it to friends. |
| **AI squad form** | Write "chill Valorant tonight at 9, need 2, India" and Gemini fills in the form. |
| **Live chat** | Private squad chat, public rooms with AI reply suggestions, and direct messages over Socket.io. |
| **Reminders** | A bell keeps your notifications while you are away, and everyone in a squad is reminded 30 minutes before it starts. |
| **Feed** | Posts in markdown with images, likes and comments. Squads can be posted to the feed and joined from there. |
| **Games** | Popular games and search from RAWG, plus AI suggestions. Each game links to its open squads. |
| **Verified badge** | Bought through PayPal. |

The design, API and socket events are described in [docs/squad-finder-design.md](docs/squad-finder-design.md).

## Tech stack

- **Frontend:** React 19, Vite, React Router, Material UI, Axios, Socket.io client, Vitest
- **Backend:** Node.js, Express, MongoDB with Mongoose, Socket.io, JWT cookies, Passport (Google), node:test
- **Services:** RAWG, Gemini, Cloudinary, PayPal, Nodemailer

## Run it on your computer

You need Node 20 or newer and MongoDB.

1. Start the backend:

   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm run seed
   npm run dev
   ```

   Fill in `URL`, `JWT_SECRET` and `FRONTEND_URL` in `.env` before `npm run seed`. Everything else is optional: a feature without its key
   is switched off and the rest keeps working. Without email settings, signup codes are printed in the backend's terminal.

2. Start the frontend in a second terminal:

   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```

3. Open http://localhost:5173 and sign up, or sign in as a demo player. `npm run seed` prints their addresses, and the password is
   `DEMO_PASSWORD` in `backend/.env`.

With Docker, `docker compose up --build` starts MongoDB, the backend and the frontend together.

## Deploy

`render.yaml` describes one free [Render](https://render.com) service that builds the frontend and serves it together with the API.
In Render choose **New > Blueprint**, pick this repository and fill in the values it asks for:

- `URL`: a MongoDB Atlas connection string, with the database name in it
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: from the Google Cloud console
- `GOOGLE_CALLBACK_URL`: `https://<your service>.onrender.com/api/auth/google/callback`, also added as a redirect URI in Google

Optional keys from `backend/.env.example` can be added later under **Environment**. Render's free plan blocks the ports that send email, so
players sign in with Google there. It also stops services after 15 quiet minutes, so the backend calls its own
`/api/health` every 3 minutes to stay awake. That uses about 744 of the 750 free hours a month, so keep other free services suspended.

## Tests

```bash
cd backend && npm test
```

```bash
cd frontend && npm test
```

The backend tests need a running MongoDB and use their own test databases. Set `MONGO_TEST_URL` if yours is not on the default port.

## Security

- The login token is kept in an httpOnly cookie, and the server decides who you are. It never trusts an id sent by the browser.
- Sockets use the same login. Squad chats are only open to the squad, and direct messages only to the two people in them.
- You can only edit or delete your own profile and posts.
- Passwords are hashed with bcrypt. Signup codes expire and allow five attempts. Login, signup and AI routes are rate limited.
- API keys stay on the server.

## Ideas for later

- Reminders by email or push, for players who do not have the site open
- Blocking and reporting players
- Repeating squads ("every Friday at 21:00")
- Checking a player's games through Steam login
- Tournaments with brackets built from squads

## Links

- **Low-fidelity design:** [Figma](https://www.figma.com/design/zvTKu4qX6rupzpCpBNdlHr/XPlayVeres-Low-Fid?node-id=0-1&t=q4WmQ1AgxVItbuZW-1)
- **High-fidelity design (first version):** [Figma](https://www.figma.com/design/gZA0ZEjELdux57nxeGTviT/XPlayVeres-High-Fid?t=q4WmQ1AgxVItbuZW-1)
- **First version, live:** https://xplayverse.netlify.app/

## Author

Atharva Dudhe, [GitHub](https://github.com/atharv1205), [LinkedIn](https://www.linkedin.com/in/atharva-dudhe/)

Game data from [RAWG](https://rawg.io). Built with React, Express, MongoDB and a lot of open-source work.
