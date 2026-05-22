'use client';

import React, { ReactNode, useState, useEffect, useMemo } from 'react';
import { initializeApp, getApps, FirebaseApp, getApp } from 'firebase/app';
import { 
  getFirestore, 
  Firestore, 
  initializeFirestore, 
  persistentLocalCache, 
  persistentSingleTabManager,
  enableIndexedDbPersistence,
  terminate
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
      // Пытаемся получить существующий экземпляр
      firestore = getFirestore(app);
    } catch (e) {
      // Если не инициализировано, создаем с поддержкой кэширования
      firestore = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentSingleTabManager()
        })
      });
    }
    setDb(firestore);

    return () => {
      // Чистка при размонтировании не обязательна для Singleton, но полезна для отладки
    };
  }, [app]);

  if (!db) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-16 w-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <div className="text-center">
            <h2 className="font-black text-primary uppercase tracking-[0.2em] text-xs">NomadSplit</h2>
            <p className="text-[10px] text-muted-foreground font-bold mt-1 uppercase">Загрузка системы...</p>
          </div>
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
