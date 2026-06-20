import { initializeApp } from 'firebase/app';
import { 
  initializeAuth, 
  getReactNativePersistence, 
  browserLocalPersistence 
} from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// 🔒 這是你剛剛在官網產生的專屬真實金鑰！已經幫你填好了！
const firebaseConfig = {
  apiKey: "AIzaSyC0itNloQK8wbAOnJP8fPXiF0-sbxy_6pM",
  authDomain: "final-chat-app-c3964.firebaseapp.com",
  projectId: "final-chat-app-c3964",
  storageBucket: "final-chat-app-c3964.firebasestorage.app",
  messagingSenderId: "101585445629",
  appId: "1:101585445629:web:b41d9dbef9f2423e2c5494",
  measurementId: "G-HDPLTNXXQ9"
};

// 初始化 Firebase
const app = initializeApp(firebaseConfig);

// 🔒 關鍵自動判斷環境：讓電腦網頁可以讀，手機也能讀
const auth = initializeAuth(app, {
  persistence: Platform.OS === 'web' 
    ? browserLocalPersistence 
    : getReactNativePersistence(AsyncStorage)
});

// 使用支援網頁連線的 Firestore 初始化資料庫
const db = initializeFirestore(app, {
  experimentalAutoDetectLongPolling: true,
});

export { auth, db };