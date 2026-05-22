'use client';

import { doc, setDoc, updateDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Trip, Expense } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export const updateTrip = async (db: any, tripId: string, data: Partial<Trip>) => {
  if (!db || !tripId) return;
  const tripRef = doc(db, 'trips', tripId);
  updateDoc(tripRef, data).catch(async (err) => {
    const permissionError = new FirestorePermissionError({
      path: tripRef.path,
      operation: 'update',
      requestResourceData: data,
    });
    errorEmitter.emit('permission-error', permissionError);
  });
};

export const handleAddTrip = async (
  e: React.FormEvent<HTMLFormElement>, 
  db: any, 
  currentUser: any, 
  newTripParticipants: any, 
  setActiveTripId: (id: string) => void, 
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
  const newTrip: Trip = {
    id: tripId,
    name,
    startDate: start,
    endDate: end,
    participants: [currentUser, ...newTripParticipants],
    ownerId: currentUser.id,
    currency: 'RUB'
  };

  const tripRef = doc(db, 'trips', tripId);
  setDoc(tripRef, newTrip).then(() => {
    setActiveTripId(tripId);
    setShowAddTrip(false);
    setNewTripParticipants([]);
    toast({ title: "Поездка создана!" });
  }).catch(async (err) => {
    const permissionError = new FirestorePermissionError({
      path: tripRef.path,
      operation: 'create',
      requestResourceData: newTrip,
    });
    errorEmitter.emit('permission-error', permissionError);
    toast({ title: "Ошибка создания", description: err.message, variant: "destructive" });
  });
};

export const handleSaveExpense = async (
  expenseData: Partial<Expense>, 
  db: any, 
  activeTripId: string, 
  editingExpenseId: string | undefined, 
  toast: (options: any) => void, 
  onSuccess: () => void
) => {
  if (!db || !activeTripId) return;

  const expenseId = editingExpenseId || `exp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  const finalExpense = {
    ...expenseData,
    id: expenseId,
    tripId: activeTripId,
    createdAt: expenseData.createdAt || new Date().toISOString()
  };

  const expenseRef = doc(db, 'trips', activeTripId, 'expenses', expenseId);
  
  setDoc(expenseRef, finalExpense, { merge: true }).then(() => {
    toast({ title: editingExpenseId ? "Обновлено" : "Расход добавлен" });
    onSuccess();
  }).catch(async (err) => {
    const permissionError = new FirestorePermissionError({
      path: expenseRef.path,
      operation: 'write',
      requestResourceData: finalExpense,
    });
    errorEmitter.emit('permission-error', permissionError);
    toast({ title: "Ошибка сохранения", description: err.message, variant: "destructive" });
  });
};
