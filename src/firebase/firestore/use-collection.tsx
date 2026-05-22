import { useState, useEffect, useMemo } from 'react';
import { Query, DocumentData, onSnapshot, collection, FirestoreDataConverter } from 'firebase/firestore';
import {Trip} from "@/lib/types";

// Firestore data converter
const getConverter = <T,>(): FirestoreDataConverter<T> => ({
  toFirestore: (data: T) => data as DocumentData,
  fromFirestore: (snapshot, options) => {
    const data = snapshot.data(options);
    return { ...data, id: snapshot.id } as T;
  }
});

export function useCollection<T>(query: Query<T> | null) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const converter = useMemo(() => getConverter<T>(), []);

  useEffect(() => {
    if (!query) {
      setData([]);
      setLoading(false);
      return;
    }

    const newQuery = query.withConverter(converter);

    const unsubscribe = onSnapshot(newQuery, (snapshot) => {
      try {
        const result = snapshot.docs.map(doc => doc.data());
        setData(result);
        setLoading(false);
      } catch (e: any) {
        setError(e);
        setLoading(false);
      }
    }, (err) => {
      setError(err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [query, converter]);

  return { data, loading, error };
}
