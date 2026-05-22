'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { FirebaseApp } from 'firebase/app';
import { Firestore, getFirestore, getFirestore as getExistingFirestore } from 'firebase/firestore';
import { Auth } from 'firebase/auth';

interface FirebaseContextType {
  app: FirebaseApp;
  db: Firestore;
  auth: Auth;
}

const FirebaseContext = createContext<FirebaseContextType | null>(null);

export const FirebaseProvider: React.FC<{
  children: ReactNode;
  app: FirebaseApp;
  db: Firestore;
  auth: Auth;
}> = ({ children, app, db, auth }) => {
  return (
    <FirebaseContext.Provider value={{ app, db, auth }}>
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (!context) throw new Error('useFirebase must be used within a FirebaseProvider');
  return context;
};

export const useFirestore = () => {
  const { db } = useFirebase();
  return db;
};

export const useFirebaseAuth = () => useFirebase().auth;
export const useFirebaseApp = () => useFirebase().app;
