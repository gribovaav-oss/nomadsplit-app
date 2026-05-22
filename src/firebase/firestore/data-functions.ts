'use client';

import { doc, setDoc, updateDoc, deleteDoc, Firestore } from 'firebase/firestore';
import { Trip, Expense, Participant } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * Обновление данных поездки (например, добавление участников)
 */
export const updateTrip = (db: Firestore, tripId: string, data: Partial<Trip>) => {
  if (!db || !tripId) return Promise.resolve();
  const tripRef = doc(db, 'trips', tripId);
  
  // Очищаем данные от undefined для Firestore
  const cleanData = JSON.parse(JSON.stringify(data));

  return updateDoc(tripRef, cleanData).catch(async (err) => {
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
 */
export const handleAddTrip = async (
  e: React.FormEvent<HTMLFormElement>, 
  db: Firestore, 
  currentUser: any, 
  additionalParticipants: Participant[], 
  selectedOwnerId: string,
  onSuccess: (id: string) => void, 
  setShowAddTrip: (show: boolean) => void, 
  setNewTripParticipants: (participants: any) => void, 
  toast: (options: any) => void
) => {
  e.preventDefault();
  if (!db || !currentUser) return;
  
  const formData = new FormData(e.currentTarget);
  const name = formData.get('name') as string;
  const start = formData.get('start') as string;
  const end = formData.get('end') as string;

  if (!name || !start || !end) {
    toast({ title: "Заполните все поля", variant: "destructive" });
    return;
  }

  const tripId = `trip_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  const participantsList = [currentUser, ...additionalParticipants];

  const newTrip: Trip = {
    id: tripId,
    name,
    startDate: start,
    endDate: end,
    participants: participantsList,
    ownerId: selectedOwnerId || currentUser.id,
    currency: 'RUB'
  };

  const tripRef = doc(db, 'trips', tripId);
  setDoc(tripRef, newTrip).then(() => {
    onSuccess(tripId);
    toast({ title: "Поездка создана!" });
  }).catch(async (err) => {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: tripRef.path,
      operation: 'create',
      requestResourceData: newTrip,
    }));
    toast({ title: "Ошибка создания", description: "Проверьте соединение", variant: "destructive" });
  });
};

/**
 * Удаление поездки
 */
export const handleDeleteTrip = (
  db: Firestore,
  tripId: string,
  toast: (options: any) => void,
  onSuccess: () => void
) => {
  if (!db || !tripId) return;
  const tripRef = doc(db, 'trips', tripId);
  
  deleteDoc(tripRef)
    .then(() => {
      toast({ title: "Поездка удалена" });
      onSuccess();
    })
    .catch(async (err) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: tripRef.path,
        operation: 'delete',
      }));
      toast({ 
        title: "Ошибка удаления", 
        description: "У вас нет прав на удаление этой поездки.", 
        variant: "destructive" 
      });
    });
};

/**
 * Сохранение или обновление расхода
 */
export const handleSaveExpense = (
  expenseData: Partial<Expense>, 
  db: Firestore, 
  activeTripId: string, 
  editingExpenseId: string | undefined, 
  toast: (options: any) => void, 
  onSuccess: () => void
) => {
  if (!db || !activeTripId) {
    console.error("Missing DB or activeTripId", { db, activeTripId });
    return;
  }

  const expenseId = editingExpenseId || `exp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  
  // Гарантируем отсутствие undefined и корректные типы данных для Firestore
  const amountValue = typeof expenseData.amount === 'string' 
    ? parseFloat(expenseData.amount) 
    : (expenseData.amount || 0);

  const finalExpense = {
    id: expenseId,
    tripId: activeTripId,
    description: expenseData.description || 'Без названия',
    amount: isNaN(amountValue) ? 0 : amountValue,
    currency: expenseData.currency || 'RUB',
    paidBy: expenseData.paidBy || '',
    splitWith: expenseData.splitWith || [],
    date: expenseData.date || new Date().toISOString().split('T')[0],
    createdAt: expenseData.createdAt || new Date().toISOString(),
    receipt: expenseData.receipt || null
  };

  // Валидация обязательных полей перед отправкой
  if (!finalExpense.paidBy) {
    toast({ title: "Выберите, кто оплатил", variant: "destructive" });
    return;
  }

  const expenseRef = doc(db, 'trips', activeTripId, 'expenses', expenseId);
  
  setDoc(expenseRef, finalExpense, { merge: true }).then(() => {
    toast({ title: editingExpenseId ? "Расход обновлен" : "Расход добавлен" });
    onSuccess();
  }).catch(async (err) => {
    console.error("Firestore Save Error:", err);
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: expenseRef.path,
      operation: 'write',
      requestResourceData: finalExpense,
    }));
    toast({ 
      title: "Ошибка сохранения", 
      description: "Проверьте права доступа или соединение.", 
      variant: "destructive" 
    });
  });
};

/**
 * Удаление расхода
 */
export const handleDeleteExpense = (
  db: Firestore,
  tripId: string,
  expenseId: string,
  toast: (options: any) => void,
  onSuccess: () => void
) => {
  if (!db || !tripId || !expenseId) return;
  const expenseRef = doc(db, 'trips', tripId, 'expenses', expenseId);
  deleteDoc(expenseRef).then(() => {
    toast({ title: "Расход удален" });
    onSuccess();
  }).catch(async (err) => {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: expenseRef.path,
      operation: 'delete',
    }));
  });
};
