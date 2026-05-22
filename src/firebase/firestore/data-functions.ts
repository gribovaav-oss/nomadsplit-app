
'use client';

import { doc, setDoc, updateDoc, collection, addDoc } from 'firebase/firestore';
import { Trip, Expense } from '@/lib/types';

export const updateTrip = async (db: any, tripId: string, data: Partial<Trip>) => {
  if (!db || !tripId) return;
  const tripRef = doc(db, 'trips', tripId);
  await updateDoc(tripRef, data);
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

  const tripId = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  const newTrip: Trip = {
    id: tripId,
    name,
    startDate: start,
    endDate: end,
    participants: [currentUser, ...newTripParticipants],
    ownerId: currentUser.id,
    currency: 'RUB'
  };

  try {
    await setDoc(doc(db, 'trips', tripId), newTrip);
    setActiveTripId(tripId);
    setShowAddTrip(false);
    setNewTripParticipants([]);
    toast({ title: "Поездка создана!" });
  } catch (err) {
    console.error("Error adding trip:", err);
    toast({ title: "Ошибка создания", variant: "destructive" });
  }
};

export const handleSaveExpense = async (
  expenseData: Partial<Expense>, 
  db: any, 
  activeTripId: string, 
  editingExpenseId: string | undefined, 
  toast: (options: any) => void, 
  onSuccess: () => void
) => {
  if (!db || !activeTripId) {
    toast({ title: "Ошибка: база данных не готова", variant: "destructive" });
    return;
  }

  try {
    const expenseId = editingExpenseId || (Date.now().toString(36) + Math.random().toString(36).substr(2, 5));
    const finalExpense = {
      ...expenseData,
      id: expenseId,
      tripId: activeTripId,
      createdAt: expenseData.createdAt || new Date().toISOString()
    };

    const expenseRef = doc(db, 'trips', activeTripId, 'expenses', expenseId);
    await setDoc(expenseRef, finalExpense, { merge: true });
    
    toast({ title: editingExpenseId ? "Расход обновлен" : "Расход добавлен" });
    onSuccess();
  } catch (err) {
    console.error("Error saving expense:", err);
    toast({ title: "Ошибка сохранения", variant: "destructive" });
  }
};
