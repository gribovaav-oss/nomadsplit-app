'use client';

import { doc, setDoc, updateDoc, deleteDoc, Firestore } from 'firebase/firestore';
import { Trip, Expense, Participant } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * Очистка объекта для корректного сохранения в Firestore (удаление undefined)
 */
const cleanForFirestore = (obj: any) => {
  return JSON.parse(JSON.stringify(obj, (key, value) => {
    return value === undefined ? null : value;
  }));
};

export const updateTrip = (db: Firestore, tripId: string, data: Partial<Trip>) => {
  if (!db || !tripId) return Promise.resolve();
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
  const cleanData = cleanForFirestore(newTrip);

  setDoc(tripRef, cleanData).then(() => {
    onSuccess(tripId);
    toast({ title: "Поездка создана!" });
  }).catch((err) => {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: tripRef.path,
      operation: 'create',
      requestResourceData: cleanData,
    }));
    toast({ title: "Ошибка создания", variant: "destructive" });
  });
};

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
    .catch((err) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: tripRef.path,
        operation: 'delete',
      }));
      toast({ title: "Ошибка удаления", variant: "destructive" });
    });
};

export const handleSaveExpense = (
  expenseData: Partial<Expense>, 
  db: Firestore, 
  activeTripId: string, 
  editingExpenseId: string | undefined, 
  toast: (options: any) => void, 
  onSuccess: () => void
) => {
  if (!db || !activeTripId) return;

  const expenseId = editingExpenseId || `exp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  
  const amountValue = typeof expenseData.amount === 'string' 
    ? parseFloat(expenseData.amount) 
    : (Number(expenseData.amount) || 0);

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

  if (!finalExpense.paidBy) {
    toast({ title: "Выберите, кто оплатил", variant: "destructive" });
    return;
  }

  const expenseRef = doc(db, 'trips', activeTripId, 'expenses', expenseId);
  const cleanData = cleanForFirestore(finalExpense);

  setDoc(expenseRef, cleanData, { merge: true }).then(() => {
    toast({ title: editingExpenseId ? "Расход обновлен" : "Расход добавлен" });
    onSuccess();
  }).catch((err) => {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: expenseRef.path,
      operation: 'write',
      requestResourceData: cleanData,
    }));
    toast({ title: "Ошибка сохранения", description: "Убедитесь, что вы являетесь участником поездки", variant: "destructive" });
  });
};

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
  }).catch((err) => {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: expenseRef.path,
      operation: 'delete',
    }));
    toast({ title: "Ошибка удаления", variant: "destructive" });
  });
};