'use client';

import React, { ReactNode, useState, useEffect } from 'react';
import { initializeApp, getApps, FirebaseApp, getApp } from 'firebase/app';
import { getFirestore, Firestore, enableIndexedDbPersistence, initializeFirestore } from 'firebase/firestore';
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
  const [app] = useState(() => getFirebaseApp());
  const [db] = useState(() => {
    // Безопасная инициализация Firestore для предотвращения ошибок в dev-режиме
    const apps = getApps();
    const currentApp = apps.length > 0 ? apps[0] : initializeApp(firebaseConfig);
    
    try {
      return getFirestore(currentApp);
    } catch (e) {
      return initializeFirestore(currentApp, {
        experimentalForceLongPolling: true,
      });
    }
  });
  const [auth] = useState(() => getAuth(app));

  useEffect(() => {
    if (typeof window !== 'undefined' && db) {
      enableIndexedDbPersistence(db).catch((err) => {
        if (err.code === 'failed-precondition') {
          console.warn('Persistence failed: Multiple tabs open');
        } else if (err.code === 'unimplemented') {
          console.warn('Persistence is not available in this browser');
        }
      });
    }
  }, [db]);

  return (
    <FirebaseProvider app={app} db={db} auth={auth}>
      {children}
    </FirebaseProvider>
  );
};
