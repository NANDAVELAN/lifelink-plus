# LifeLink+

A community help platform. Volunteers report local needs in plain words, AI sorts each report by category and urgency, verified NGOs take on the cases and run volunteer drives, and admins keep the platform trustworthy.

Built with React 19, TypeScript, Tailwind CSS, Express, Firebase Authentication, Cloud Firestore and the OpenRouter API.

## What each role can do

| Volunteer | NGO | Admin |
|---|---|---|
| Report a need: AI suggests the title, category, urgency and the kind of NGO that should help, and the volunteer checks it before publishing | See every open case and, once approved by an admin, take one on | See live platform numbers: volunteers, NGOs, open cases, resolution rate |
| Follow their reports from *reported* to *resolved*, with a notification at each step | Move their cases through *assigned → ongoing → resolved* | Approve or reject NGOs; only approved NGOs show the *Verified* badge |
| Browse and join volunteer events, or leave them | Launch events once approved, optionally with an AI-written campaign card and social caption | Change the status of any case |
| Get event recommendations scored against their skills and interests | Cancel an event; everyone who joined is notified | Ask the AI for three recommendations based on the live numbers |
| Earn badges for events joined | Track sign-ups per campaign | |

Everyone has a profile page and a notification bell.

## How it works

```mermaid
flowchart LR
    B[React app in the browser] -- sign-in --> A[Firebase Authentication]
    B -- reads and writes, checked by firestore.rules --> F[(Cloud Firestore)]
    B -- ID token + request --> S[Express server]
    S -- verifies the token --> A
    S -- prompt --> G[OpenRouter API]
```

- **The browser talks to Firestore directly.** [`firestore.rules`](firestore.rules) enforces who may do what, so the rules, not the UI, are the security boundary. For example: sign-up can only create volunteers or NGOs, an NGO cannot verify itself, take a case or launch an event before an admin approves it, a user can add or remove only themselves from an event and only while there is room, and profiles (with emails and phone numbers) are private to their owner and admins.
- **The server only handles the AI.** Each `/api` route checks the caller's Firebase ID token, limits each user to `AI_REQUESTS_PER_MINUTE` requests, caps the input size, asks the model (through OpenRouter) for JSON and validates every field it returns. The OpenRouter key never reaches the browser.
- **User text is treated as data.** Reports are wrapped in markers and the model is told not to follow instructions inside them; the category and urgency must come from fixed lists.

### Data model

| Collection | Holds |
|---|---|
| `users/{uid}` | Name, email, role, phone, location, skills, interests, availability |
| `ngos/{uid}` | Organisation name, about, contact, `verified`, `rejected` |
| `cases/{id}` | The report, AI classification, location, status, reporter, assigned NGO |
| `events/{id}` | NGO, title, description, date, location, volunteers needed, `joinedUsers`, optional AI card, status |
| `notifications/{id}` | Recipient, title, message, link, read flag |

## Run it locally

You need Node.js 20 or later, a Firebase project and an OpenRouter API key.

**1. Set up Firebase** (console.firebase.google.com):

1. Create a project and add a **Web app**. Keep its config values.
2. **Authentication → Sign-in method:** turn on *Email/Password* and *Google*.
3. **Firestore Database:** create a database.
4. Deploy the security rules and indexes from this folder:

   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add          # pick your project
   firebase deploy --only firestore
   ```

**2. Configure and start:**

```bash
npm install
cp .env.example .env        # then fill in the VITE_FIREBASE_* values and OPENROUTER_API_KEY
npm run dev
```

Open http://localhost:3000.

**3. Make yourself an admin.** Sign-up never creates admins. Register as a volunteer, then in the Firebase console open **Firestore → users → your user** and change `role` to `admin`.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Starts the server with hot reload |
| `npm run build` | Builds the app into `dist/` |
| `npm start` | Serves `dist/` and the API in production mode |
| `npm run lint` | Type-checks the project |
| `npm test` | Runs the unit tests for the matching, badge, date and validation logic |

## Deploy

The app is one Node.js server, so it runs on any host that runs Node (Cloud Run, Render, Railway, a VM):

1. Set the same variables as in `.env` on the host. The `VITE_FIREBASE_*` values must be present when `npm run build` runs, because they are built into the app.
2. Build with `npm run build`, then start with `npm start`. The server listens on `PORT`.
3. In Firebase **Authentication → Settings → Authorized domains**, add your site's domain so Google sign-in works there.

## Project structure

```
server.ts                 Express server: AI routes, auth check, rate limit
firestore.rules           Who can read and write what
firestore.indexes.json    Indexes the queries need
src/
  App.tsx                 Routes and role guards
  context/AuthContext.tsx Signed-in user and live profile
  lib/
    firebase.ts           Firebase setup and the authenticated API helper
    data.ts               Shared Firestore actions (cases, events, notifications)
    logic.ts              Pure logic: matching, badges, validation (tested)
    types.ts              Data types
  components/             Layout and notification bell
  pages/                  Landing, sign-in, sign-up, the three dashboards, cases, events, profile
```

## Notes

- The AI rate limit is kept in the server's memory, so it resets on restart and is per server instance.
- Recommendations match words in an event's text against a volunteer's skills and interests; they do not use location.

## Contributing

Pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains the setup and how to pick an issue.

## License

[MIT](LICENSE)
