'use client';

import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

// Предполагается, что у вас есть глобальное событие для ошибок Firebase
// Если нет, этот компонент нужно будет адаптировать для прослушивания ошибок
// из вашего конкретного стека управления состоянием Firebase.

export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handleFirebaseError = (event: CustomEvent) => {
      const error = event.detail;
      // Игнорируем ошибки "Not Found", так как они ожидаемы при удалении
      if (error.code === 'not-found') {
        console.log('Ignored a recoverable "not-found" error.');
        return;
      }

      // Показываем тост для всех остальных ошибок
      toast({
        variant: "destructive",
        title: "Произошла ошибка",
        description: error.message || "Пожалуйста, попробуйте еще раз позже.",
      });
    };

    window.addEventListener('firebase-error', handleFirebaseError as EventListener);

    return () => {
      window.removeEventListener('firebase-error', handleFirebaseError as EventListener);
    };
  }, [toast]);

  return null; // Этот компонент не рендерит ничего в DOM
}
