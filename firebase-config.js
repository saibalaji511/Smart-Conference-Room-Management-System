// ===== FIREBASE CONFIGURATION =====
const firebaseConfig = {
    apiKey: "AIzaSyAvY9pqmNq-xM2y3kjpQWw_6sLiJbb2wHM",
    authDomain: "smart-conference-room-mngt.firebaseapp.com",
    projectId: "smart-conference-room-mngt",
    storageBucket: "smart-conference-room-mngt.firebasestorage.app",
    messagingSenderId: "674149997798",
    appId: "1:674149997798:web:f08c8aaa3e4999825def27",
    measurementId: "G-WZSZTN9LMF"
};

// Initialize Firebase
const firebaseApp = firebase.initializeApp(firebaseConfig);
const firebaseAuth = firebase.auth();
const db = firebase.firestore();

// Enable Firestore offline persistence
db.enablePersistence({ synchronizeTabs: true }).catch(err => {
    if (err.code === 'failed-precondition') {
        console.warn('Firestore persistence unavailable: multiple tabs open');
    } else if (err.code === 'unimplemented') {
        console.warn('Firestore persistence not supported by browser');
    }
});

// Analytics (optional)
try { firebase.analytics(); } catch (e) { /* analytics not critical */ }

console.log('🔥 Firebase initialized:', firebaseConfig.projectId);
