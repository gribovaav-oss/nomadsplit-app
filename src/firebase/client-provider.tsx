
'use client';

import React, { ReactNode, useState, useEffect, useMemo } from 'react';
import { initializeApp, getApps, FirebaseApp, getApp } from 'firebase/app';
import { getFirestore, Firestore, enableIndexedDbPersistence, initializeFirestore, CACHE_SIZE_UNLIMITED } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';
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
        localCache: {
          kind: 'persistent',
        }
      });
    }
    
    setDb(firestore);

    if (typeof window !== 'undefined') {
      enableIndexedDbPersistence(firestore).catch((err) => {
        if (err.code === 'failed-precondition') {
          console.warn('Persistence failed: Multiple tabs open');
        } else if (err.code === 'unimplemented') {
          console.warn('Persistence is not available in this browser');
        }
      });
    }
  }, [app]);

  if (!db) return null;

  return (
    <FirebaseProvider app={app} db={db} auth={auth}>
      {children}
    </FirebaseProvider>
  );
};
