import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyA9y_bLWPzypeQV_nC1au3nNLnTU7Fg6n8',
  authDomain: 'hotel-dfe05.firebaseapp.com',
  projectId: 'hotel-dfe05',
  storageBucket: 'hotel-dfe05.firebasestorage.app',
  messagingSenderId: '997052431865',
  appId: '1:997052431865:web:028bb0fd22052b935cd128',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    return getFirestore(app);
  }
}

export const db: Firestore = createFirestoreInstance();
export const auth = getAuth(app);

export { firebaseConfig };

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
