# Efrat Physiotherapy Platform — Setup Guide

## Prerequisites

- Node.js 20+
- pnpm 9+ (`npm install -g pnpm`)
- Firebase CLI (`npm install -g firebase-tools`)
- For Android: Android Studio + JDK 17 + Android SDK
- For iOS: macOS + Xcode (not supported on Windows — use EAS Build instead)

---

## Step 1: Install Dependencies

```powershell
cd C:\dev\Efrat
pnpm install
```

---

## Step 2: Register a Web App in Firebase Console

1. Go to https://console.firebase.google.com/project/efrat-6a482
2. Click the **Web** icon (`</>`) to add a web app
3. Name it "Efrat Web Dashboard"
4. Copy the `apiKey` and `appId` values

Create `apps/web/.env.local`:
```env
VITE_FIREBASE_API_KEY=<your web apiKey>
VITE_FIREBASE_APP_ID=<your web appId>
```

---

## Step 3: Deploy Firebase Rules, Indexes, and Functions

```powershell
cd C:\dev\Efrat\firebase

# Login
firebase login

# Deploy rules and indexes
firebase deploy --only firestore:rules,firestore:indexes,storage:rules

# Install function dependencies
cd functions && pnpm install && cd ..

# Set SendGrid secret (get a free API key at sendgrid.com)
firebase secrets:set SENDGRID_API_KEY
firebase secrets:set SENDER_EMAIL

# Set bootstrap secret for admin setup
firebase secrets:set BOOTSTRAP_SECRET

# Deploy functions
firebase deploy --only functions
```

---

## Step 4: Create the Physiotherapist Admin Account

1. In Firebase Console → Authentication → Users → **Add user**
2. Enter your email and a password
3. Copy the UID shown in the users list
4. Call the `setAdminClaim` function to grant admin role:

```javascript
// Run this once in your browser console on the web app, 
// or via a Firebase Functions Shell:
const { initializeApp } = require('firebase/app');
const { getFunctions, httpsCallable } = require('firebase/functions');
// ... initialize app, then:
const setAdmin = httpsCallable(functions, 'setAdminClaim');
await setAdmin({ uid: 'YOUR_UID_HERE', bootstrapSecret: 'YOUR_BOOTSTRAP_SECRET' });
```

---

## Step 5: Run the Web Dashboard

```powershell
cd C:\dev\Efrat
pnpm dev:web
# Open http://localhost:3000
# Log in with the admin credentials you created in Step 4
```

---

## Step 6: Move Firebase Config Files for Mobile

The existing config files need to be in the React Native project:

```powershell
# Android
Move-Item C:\dev\Efrat\google-services.json C:\dev\Efrat\apps\mobile\android\app\google-services.json

# iOS (after react-native init creates ios/ folder)
# Move-Item C:\dev\Efrat\GoogleService-Info.plist C:\dev\Efrat\apps\mobile\ios\Efrat\GoogleService-Info.plist
```

---

## Step 7: Initialize the React Native Project

React Native CLI requires native project folders. Run once:

```powershell
cd C:\dev\Efrat\apps\mobile

# Initialize React Native (creates android/ and ios/ folders)
npx @react-native-community/cli init Efrat --skip-install --directory .

# Install native dependencies for Android
cd android && ./gradlew wrapper && cd ..
```

---

## Step 8: Run on Android

```powershell
# Start Metro bundler
cd C:\dev\Efrat
pnpm dev:mobile

# In a second terminal, run on connected device or emulator
cd C:\dev\Efrat\apps\mobile
npx react-native run-android
```

---

## Step 9: Deploy the Web Dashboard to Firebase Hosting

```powershell
cd C:\dev\Efrat
pnpm build  # builds web app to apps/web/dist

cd firebase
firebase deploy --only hosting
```

---

## Architecture Summary

```
C:\dev\Efrat\
├── apps/web/          → React dashboard (Firebase Hosting)
├── apps/mobile/       → React Native app (Android/iOS)
├── packages/types/    → Shared TypeScript types (@efrat/types)
├── packages/utils/    → Shared utilities, Zod schemas, i18n (@efrat/utils)
└── firebase/
    ├── firestore.rules
    ├── storage.rules
    ├── firestore.indexes.json
    ├── firebase.json
    └── functions/     → Cloud Functions (Node 20)
```

## Firebase Collections

| Collection | Purpose |
|---|---|
| `users` | Auth users with role + FCM token |
| `patients` | Patient profiles |
| `exercises` | Exercise library |
| `programs` | Exercise programs |
| `assignments` | Patient-exercise links |
| `completions` | Immutable completion log |
| `messages` | Chat messages |
| `notifications` | Push notification history |

## Common Commands

```powershell
# Web dev
pnpm dev:web

# Mobile dev (Metro)
pnpm dev:mobile

# Type check all packages
pnpm type-check

# Deploy everything
cd firebase && firebase deploy
```
