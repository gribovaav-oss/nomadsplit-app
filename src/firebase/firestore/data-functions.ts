'use client';

import { doc, setDoc, updateDoc, deleteDoc, Firestore } from 'firebase/firestore';
import { Trip, Expense, Participant } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * Глубокая очистка объекта перед сохранением в Firestore.
 * Гарантирует отсутствие undefined и корректные типы чисел.
 */
export const cleanForFirestore = (obj: any): any => {
  if (obj === null || obj === undefined) return null;
  if (typeof obj !== 'object') return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(item => cleanForFirestore(item)).filter(item => item !== null);
  }
  
  const clean: any = {};
  Object.keys(obj).forEach(key => {
    const value = obj[key];
    
    if (value === undefined) {
      return; 
    } else if (key === 'amount') {
      clean[key] = Number(value) || 0;
    } else if (value && typeof value === 'object' && !(value instanceof Date)) {
      clean[key] = cleanForFirestore(value);
    } else {
      clean[key] = value;
    }
  });
  
  return clean;
};

/**
 * Обновление данных поездки
 */
export const updateTrip = async (db: Firestore, tripId: string, data: Partial<Trip>) => {
  if (!db || !tripId) return;
  const tripRef = doc(db, 'trips', tripId);
  const cleanData = cleanForFirestore(data);

  return updateDoc(tripRef, cleanData).catch((err) => {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: tripRef.path,
      operation: 'update',
      requestResourceData: cleanData,
    }));
    throw err;
  });
};

/**
 * Создание новой поездки
 * Использует неблокирующую запись для отзывчивости UI
 */
export const handleAddTrip = (
  e: React.FormEvent<HTMLFormElement>, 
  db: Firestore, 
  currentUser: Participant, 
  additionalParticipants: Participant[], 
  ownerId: string,
  onSuccess: (id: string) => void, 
  setShowAddTrip: (show: boolean) => void, 
  setNewTripParticipants: (participants: any[]) => void, 
  toast: (options: any) => void
) => {
  e.preventDefault();
  if (!db || !currentUser) return;
  
  const formData = new FormData(e.currentTarget);
  const name = (formData.get('name') as string)?.trim();
  const start = formData.get('start') as string;
  const end = formData.get('end') as string;

  if (!name || !start || !end) {
    toast({ title: "Заполните все поля", variant: "destructive" });
    return;
  }

  // Создаем уникальный ID для документа
  const tripId = `trip_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  
  // Объединяем текущего пользователя и добавленных участников
  const participantsList = [currentUser, ...additionalParticipants];

  const newTrip: Trip = {
    id: tripId,
    name,
    startDate: start,
    endDate: end,
    participants: participantsList,
    ownerId: ownerId || currentUser.id,
    currency: 'RUB'
  };

  const tripRef = doc(db, 'trips', tripId);
  const cleanData = cleanForFirestore(newTrip);

  // Оптимистичное обновление UI: немедленно закрываем форму и переходим к поездке
  setShowAddTrip(false);
  setNewTripParticipants([]);
  onSuccess(tripId);

  // Выполняем запись в фоновом режиме без await
  setDoc(tripRef, cleanData)
    .then(() => {
      console.log("Trip successfully saved to Firestore");
    })
    .catch(async (err) => {
      // Если возникла ошибка доступа, уведомляем пользователя через централизованный эмиттер
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: tripRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
      toast({ 
        title: "Ошибка синхронизации", 
        description: "Не удалось сохранить поездку в облаке. Проверьте права доступа.",
        variant: "destructive" 
      });
    });
};

/**
 * Удаление поездки
 */
export const handleDeleteTrip = async (
  db: Firestore,
  tripId: string,
  toast: (options: any) => void,
  onSuccess: () => void
) => {
  if (!db || !tripId) return;
  const tripRef = doc(db, 'trips', tripId);
  
  try {
    await deleteDoc(tripRef);
    toast({ title: "Поездка удалена" });
    onSuccess();
  } catch (err) {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: tripRef.path,
      operation: 'delete',
    }));
    toast({ title: "Ошибка удаления", variant: "destructive" });
  }
};

/**
 * Сохранение расхода (создание или редактирование)
 */
export const handleSaveExpense = (
  expenseData: Partial<Expense>, 
  db: Firestore, 
  activeTripId: string, 
  editingExpenseId: string | undefined, 
  toast: (options: any) => void, 
  onSuccess: () => void
) => {
  if (!db || !activeTripId) return;

  const expenseId = editingExpenseId || `exp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  
  const finalExpense = {
    id: expenseId,
    tripId: activeTripId,
    description: expenseData.description || 'Без названия',
    amount: Number(expenseData.amount) || 0,
    currency: expenseData.currency || 'RUB',
    paidBy: expenseData.paidBy || '',
    splitWith: expenseData.splitWith || [],
    date: expenseData.date || new Date().toISOString().split('T')[0],
    createdAt: expenseData.createdAt || new Date().toISOString(),
    receipt: expenseData.receipt || null
  };

  const expenseRef = doc(db, 'trips', activeTripId, 'expenses', expenseId);
  const cleanData = cleanForFirestore(finalExpense);

  // Закрываем форму сразу (оптимистично)
  onSuccess();

  setDoc(expenseRef, cleanData, { merge: true })
    .catch(async (err) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: expenseRef.path,
        operation: editingExpenseId ? 'update' : 'create',
        requestResourceData: cleanData,
      }));
      toast({ title: "Ошибка сохранения расхода", variant: "destructive" });
    });
};
