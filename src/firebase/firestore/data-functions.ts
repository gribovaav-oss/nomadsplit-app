'use client';

import { doc, setDoc, updateDoc, deleteDoc, Firestore } from 'firebase/firestore';
import { Trip, Expense, Participant } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export const cleanForFirestore = (obj: any): any => {
  if (obj === null || obj === undefined) return null;
  if (typeof obj !== 'object') return obj;
  if (obj instanceof Date) return obj.toISOString();
  
  if (Array.isArray(obj)) {
    return obj.map(item => cleanForFirestore(item)).filter(item => item !== null);
  }
  
  const clean: any = {};
  Object.keys(obj).forEach(key => {
    const value = obj[key];
    if (value === undefined) return;
    clean[key] = cleanForFirestore(value);
  });
  
  return clean;
};

export const updateTrip = async (db: Firestore, tripId: string, data: Partial<Trip>) => {
  if (!db || !tripId) return;
  const tripRef = doc(db, 'trips', tripId);
  const cleanData = cleanForFirestore(data);

  return updateDoc(tripRef, cleanData).catch(async (err) => {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: tripRef.path,
      operation: 'update',
      requestResourceData: cleanData,
    }));
    throw err;
  });
};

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

  const tripId = `trip_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const participantsList = [
    { id: currentUser.id, name: currentUser.name, email: currentUser.email || '' },
    ...additionalParticipants.map(p => ({
      id: p.id || `p_${Math.random().toString(36).substring(2, 9)}`,
      name: p.name,
      email: p.email || ''
    }))
  ];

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

  setShowAddTrip(false);
  setNewTripParticipants([]);

  setDoc(tripRef, cleanData)
    .then(() => {
      onSuccess(tripId);
      toast({ title: "Поездка создана!" });
    })
    .catch(async (err) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: tripRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
      toast({ 
        title: "Ошибка сохранения", 
        description: "Не удалось сохранить поездку в облако.",
        variant: "destructive" 
      });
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
    .catch(async (err) => {
      const permissionError = new FirestorePermissionError({
        path: tripRef.path,
        operation: 'delete',
      });
      errorEmitter.emit('permission-error', permissionError);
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

  setDoc(expenseRef, cleanData, { merge: true })
    .then(() => {
      toast({ title: "Расход сохранен" });
      onSuccess();
    })
    .catch(async (err) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: expenseRef.path,
        operation: editingExpenseId ? 'update' : 'create',
        requestResourceData: cleanData,
      }));
      toast({ title: "Ошибка сохранения расхода", variant: "destructive" });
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
  
  deleteDoc(expenseRef)
    .then(() => {
      toast({ title: "Расход удален" });
      onSuccess();
    })
    .catch(async (err) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: expenseRef.path,
        operation: 'delete',
      }));
      toast({ title: "Ошибка удаления расхода", variant: "destructive" });
    });
};
