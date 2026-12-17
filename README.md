# LifeLink+ — AI-Powered Social Impact Platform

LifeLink+ is a modern community-driven platform that connects volunteers, NGOs, and administrators to solve local problems using Gemini AI.

## 🚀 Features

- **AI-Powered Reporting**: Volunteers can report community needs in plain text. Gemini AI extracts structured data (category, urgency, tags) and routes it automatically.
- **Smart NGO Dashboards**: NGOs can manage campaigns, accept cases, and use AI to generate compelling campaign cards and social content.
- **Admin Insights**: Real-time monitoring of platform health with AI-generated strategic recommendations.
- **Role-Based Access**: Specialized views for Volunteers, NGOs, and Admins.
- **Modern Tech Stack**: React, Express, Firebase (Auth + Firestore), and Gemini 2.0 Flash.

## 🛠 Tech Stack

- **Frontend**: React, Tailwind CSS, Framer Motion, React Router
- **Backend**: Express (Node.js) with Vite Middleware
- **Database/Auth**: Firebase Firestore & Firebase Authentication
- **AI**: Google Gemini API via `@google/generative-ai`

## 🚦 Getting Started

1. **Configuration**:
   - Copy `.env.example` to `.env` and set `GEMINI_API_KEY`.
   - Copy `firebase-applet-config.example.json` to `firebase-applet-config.json` and fill in your Firebase web app's settings (Firebase console > Project settings > Your apps). This file is gitignored.
   - Deploy `firestore.rules` to your Firestore database.

2. **Run Locally**:
   ```bash
   npm install
   npm run dev
   ```

3. **Deploy**:
   The app is ready for deployment. Static assets go to `dist/`, and the server runs on port 3000.

## 📁 Structure

- `server.ts`: Express backend handling AI routes and serving the SPA.
- `src/lib/firebase.ts`: Firebase initialization and shared logic.
- `src/context/AuthContext.tsx`: Role-based authentication logic.
- `src/pages/`: All dashboard and landing pages.
- `firestore.rules`: Hardened security rules for the database.
- `firebase-blueprint.json`: Data structure documentation.

## ⚠️ Known limitations

- The sign-up page offers the **admin** role, and `firestore.rules` allows it, so anyone can register as an admin. Before real use, remove that option and assign admins manually.
- The admin insights and the NGO vetting list use sample data.
- `/api/*` routes have no authentication or rate limiting, so anyone who can reach the server can spend the Gemini quota.

Developed with ❤️ using Google AI Studio.
