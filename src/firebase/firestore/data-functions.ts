'use client';

import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { Trip, Expense } from '@/lib/types';

// Generic function to update a trip
export const updateTrip = async (db: any, tripId: string, data: Partial<Trip>) => {
  if (!db || !tripId) return;
  const tripRef = doc(db, 'trips', tripId);
  await updateDoc(tripRef, data);
};

export const handleAddTrip = async (e: React.FormEvent<HTMLFormElement>, db: any, currentUser: any, newTripParticipants: any, setActiveTripId: (id: string) => void, setShowAddTrip: (show: boolean) => void, setNewTripParticipants: (participants: any) => void, toast: (options: any) => void) => {
  e.preventDefault();
  if (!db || !currentUser) return;
  const formData = new FormData(e.currentTarget);
  const tripId = Math.random().toString(36).substr(2, 9);
  const newTrip: Trip = {
    id: tripId,
    name: formData.get('name') as string,
    startDate: formData.get('start') as string,
    endDate: formData.get('end') as string,
    participants: [currentUser, ...newTripParticipants],
    ownerId: currentUser.id
  };
  try {
    await setDoc(doc(db, 'trips', tripId), newTrip);
    setActiveTripId(tripId);
    setShowAddTrip(false);
    setNewTripParticipants([]);
    toast({ title: "Поездка создана!" });
  } catch (err) {
    toast({ title: "Ошибка создания", variant: "destructive" });
  }
};

export const handleSaveExpense = async (expenseData: Partial<Expense>, db: any, activeTripId: string, editingExpense: any, toast: (options: any) => void, setShowAddExpense: (show: boolean) => void, setEditingExpense: (expense: any) => void) => {
  if (!db || !activeTripId) return;
  try {
    const expenseId = editingExpense?.id || Math.random().toString(36).substr(2, 9);
    const newExpense = {
      ...expenseData,
      id: expenseId,
      tripId: activeTripId,
      createdAt: editingExpense?.createdAt || new Date().toISOString()
    };
    await setDoc(doc(db, 'trips', activeTripId, 'expenses', expenseId), newExpense, { merge: true });
    toast({ title: editingExpense ? "Расход обновлен" : "Расход добавлен" });
    setShowAddExpense(false);
    setEditingExpense(undefined);
  } catch (err) {
    toast({ title: "Ошибка сохранения", variant: "destructive" });
  }
};
