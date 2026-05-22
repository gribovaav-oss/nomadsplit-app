
'use client';

import React, { ReactNode } from 'react';
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';
import { FirebaseProvider } from './provider';
import { firebaseConfig } from './config';

// Инициализация Firebase с проверкой среды (Client/Server)
function getFirebaseApp(): FirebaseApp {
  if (getApps().length === 0) {
    return initializeApp(firebaseConfig);
  }
  return getApps()[0];
}

export const FirebaseClientProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [app] = React.useState(() => getFirebaseApp());
  const [db] = React.useState(() => getFirestore(app));
  const [auth] = React.useState(() => getAuth(app));

  return (
    <FirebaseProvider app={app} db={db} auth={auth}>
      {children}
    </FirebaseProvider>
  );
};
