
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
      // Пытаемся получить уже инициализированный экземпляр
      firestore = getFirestore(app);
    } catch (e) {
      // Если не инициализирован, настраиваем оффлайн-кэш для Android PWA
      firestore = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentSingleTabManager()
        })
      });
    }
    setDb(firestore);
  }, [app]);

  if (!db) return <div className="h-screen flex items-center justify-center font-bold">Загрузка базы данных...</div>;

  return (
    <FirebaseProvider app={app} db={db} auth={auth}>
      {children}
    </FirebaseProvider>
  );
};
