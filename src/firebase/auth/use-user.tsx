'use client';

import { useState, useEffect } from 'react';
import { onAuthStateChanged, User, getRedirectResult } from 'firebase/auth';
import { useFirebaseAuth } from '../provider';

export function useAuth() {
  const auth = useFirebaseAuth();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Проверяем результат редиректа при загрузке
    getRedirectResult(auth)
      .then((result) => {
        if (result) {
          // Пользователь только что вошел в систему через редирект
          setUser(result.user);
        }
      })
      .catch((error) => {
        // Обработка ошибок, которые могли произойти во время редиректа
        console.error("Ошибка при получении результата редиректа:", error);
      })
      .finally(() => {
        // После обработки редиректа, устанавливаем обычный слушатель
        const unsubscribe = onAuthStateChanged(auth, (user) => {
          setUser(user);
          setLoading(false);
        });
        return () => unsubscribe();
      });
  }, [auth]);

  return { user, loading };
}
