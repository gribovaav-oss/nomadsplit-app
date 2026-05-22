 'use client';

import React, { ReactNode, useState, useEffect, useMemo } from 'react';
import { initializeApp, getApps, FirebaseApp, getApp } from 'firebase/app';
import { 
  getFirestore, 
  Firestore, 
  initializeFirestore, 
  persistentLocalCache, 
  persistentSingleTabManager 
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { FirebaseProvider } from './provider';
import { firebaseConfig } from './config';

function getFirebaseApp(): FirebaseApp {
  if (getApps().length === 0) {
    return initializeApp(firebaseConfig);
  }
  return getApp();
}

export const FirebaseClientProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const app = useMemo(() => getFirebaseApp(), []);
  const auth = useMemo(() => getAuth(app), [app]);
  const [db, setDb] = useState<Firestore | null>(null);

  useEffect(() => {
    let firestore: Firestore;
    try {
      firestore = getFirestore(app);
    } catch (e) {
      firestore = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentSingleTabManager()
        })
      });
    }
    setDb(firestore);
  }, [app]);

  if (!db) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="font-bold text-primary animate-pulse uppercase tracking-widest text-xs">Инициализация...</p>
        </div>
      </div>
    );
  }

  return (
    <FirebaseProvider app={app} db={db} auth={auth}>
      {children}
    </FirebaseProvider>
  );
};
