'use client';

import { useState, useEffect, useMemo } from 'react';
import { Query, DocumentData, onSnapshot, FirestoreDataConverter, query } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

// Firestore data converter
const getConverter = <T,>(): FirestoreDataConverter<T> => ({
  toFirestore: (data: T) => data as DocumentData,
  fromFirestore: (snapshot, options) => {
    const data = snapshot.data(options);
    return { ...data, id: snapshot.id } as T;
  }
});

export function useCollection<T>(queryRef: Query<T> | null) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const converter = useMemo(() => getConverter<T>(), []);

  useEffect(() => {
    if (!queryRef) {
      setData([]);
      setLoading(false);
      return;
    }

    const newQuery = queryRef.withConverter(converter);

    const unsubscribe = onSnapshot(newQuery, (snapshot) => {
      const result = snapshot.docs.map(doc => doc.data());
      setData(result);
      setLoading(false);
    }, async (err) => {
      // Create and emit rich contextual error
      const permissionError = new FirestorePermissionError({
        path: 'collection', // Generic since we don't always have exact path from query object easily
        operation: 'list',
      });
      errorEmitter.emit('permission-error', permissionError);
      
      setError(err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [queryRef, converter]);

  return { data, loading, error };
}