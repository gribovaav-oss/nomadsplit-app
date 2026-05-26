'use client';

import { doc, setDoc, updateDoc, deleteDoc, Firestore, collection } from 'firebase/firestore';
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
  
  const updateData: any = { ...data };
  if (data.participants) {
    // Гарантируем нижний регистр для Email при обновлении
    updateData.participantEmails = data.participants
      .map(p => p.email?.toLowerCase())
      .filter((email): email is string => !!email);
  }

  const cleanData = cleanForFirestore(updateData);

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
  onSuccess: () => void, 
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

  const newTripRef = doc(collection(db, 'trips'));
  const tripId = newTripRef.id;

  // Формируем список участников и их Email в нижнем регистре
  const participantsList = [
    { id: currentUser.id, name: currentUser.name, email: currentUser.email?.toLowerCase() || '' },
    ...additionalParticipants.map(p => ({
      id: p.id || 'p_' + Math.random().toString(36).substring(2, 9),
      name: p.name,
      email: p.email?.toLowerCase() || ''
    }))
  ];

  const newTripData = {
    id: tripId,
    name,
    startDate: start,
    endDate: end,
    participants: participantsList,
    ownerId: currentUser.id,
    currency: 'RUB',
    participantEmails: participantsList.map(p => p.email).filter(Boolean)
  };

  const cleanData = cleanForFirestore(newTripData);

  setDoc(newTripRef, cleanData)
    .then(() => {
      setShowAddTrip(false);
      setNewTripParticipants([]);
      onSuccess();
      toast({ title: "Поездка создана!" });
    })
    .catch(async (err) => {
      toast({ title: "Ошибка при создании поездки", description: "Возможно, у вас нет прав на это действие.", variant: "destructive" });
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: newTripRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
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
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: tripRef.path,
        operation: 'delete',
      }));
    });
};

export const handleSaveExpense = async (
  expenseData: Partial<Expense>, 
  db: Firestore, 
  activeTripId: string, 
  editingExpenseId: string | undefined, 
  toast: (options: any) => void, 
  onSuccess: () => void
) => {
  if (!db || !activeTripId) return;

  const isNewExpense = !editingExpenseId;
  const expenseRef = isNewExpense
    ? doc(collection(db, 'trips', activeTripId, 'expenses'))
    : doc(db, 'trips', activeTripId, 'expenses', editingExpenseId);
  
  const expenseId = expenseRef.id;
  const now = new Date().toISOString();

  const finalExpense = {
    id: expenseId,
    tripId: activeTripId,
    description: expenseData.description || 'Без названия',
    amount: Number(expenseData.amount) || 0,
    currency: expenseData.currency || 'RUB',
    paidBy: expenseData.paidBy || '',
    splitWith: expenseData.splitWith || [],
    date: expenseData.date || now.split('T')[0],
    createdAt: isNewExpense ? now : (expenseData.createdAt || now)
  };

  const cleanData = cleanForFirestore(finalExpense);

  setDoc(expenseRef, cleanData, { merge: true })
    .then(() => {
      toast({ title: "Расход сохранен" });
      onSuccess();
    })
    .catch(async (err) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: expenseRef.path,
        operation: isNewExpense ? 'create' : 'update',
        requestResourceData: cleanData,
      }));
    });
};

export const handleDeleteExpense = async (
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
    });
};