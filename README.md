# Nimish & Pranita — Wedding RSVP Website

A static, mobile-friendly wedding RSVP page built with HTML, CSS, JavaScript, and Cloud Firestore.

## 1. Preview Locally
Double-click `index.html` to open it in your browser. Until Firebase is configured, submissions work in **Preview Mode** (saved in your browser's `localStorage`).

## 2. Connect Firebase (Cloud Firestore)
1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project (e.g., `nimish-pranita-wedding`).
2. In the left sidebar, go to **Build → Firestore Database → Create database** (choose `asia-south1 (Mumbai)` for lowest latency in India).
3. Go to **Project Settings (gear icon) → General → Your apps → Web (`</>`)** to register a web app and copy your `firebaseConfig`.
4. Open `firebase-config.js` and replace the placeholder values with your actual config.

## 3. Recommended Firestore Security Rules
Go to **Firestore Database → Rules** and paste these rules so guests can submit RSVPs without being able to view, edit, or delete other guests' details:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /rsvps/{rsvpId} {
      allow create: if request.resource.data.fullName is string
                    && request.resource.data.fullName.size() > 0
                    && request.resource.data.phone is string
                    && request.resource.data.attending is bool;
      allow read, update, delete: if false;
    }
  }
}
```

You can view all guest responses anytime inside **Firebase Console → Firestore Database → `rsvps` collection**.

## 4. Free Hosting (Firebase Hosting)
If you have Node.js installed:
```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # select your project, public directory: ".", single-page app: No
firebase deploy
```
