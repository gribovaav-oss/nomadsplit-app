
'use client';

import { doc, setDoc, updateDoc, deleteDoc, Firestore, getDoc, collection } from 'firebase/firestore';
import { getStorage, ref, uploadString, getDownloadURL, deleteObject } from 'firebase/storage';
import { Trip, Expense, Participant } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { getApp } from 'firebase/app';
import { firebaseConfig } from '../config';

/**
 * Очистка объекта перед сохранением в Firestore
 */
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

/**
 * Обновление данных поездки
 */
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

/**
 * Создание новой поездки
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

  const newTripRef = doc(collection(db, 'trips'));
  const tripId = newTripRef.id;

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

  const cleanData = cleanForFirestore(newTrip);

  setShowAddTrip(false);
  setNewTripParticipants([]);

  setDoc(newTripRef, cleanData)
    .then(() => {
      onSuccess(tripId);
      toast({ title: "Поездка создана!" });
    })
    .catch(async (err) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: newTripRef.path,
        operation: 'create',
        requestResourceData: cleanData,
      }));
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
    });
};

/**
 * Сохранение расхода (создание или редактирование)
 */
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

  const app = getApp("default");
  const storage = getStorage(app, `gs://${firebaseConfig.storageBucket}`);
  
  let finalReceipt = expenseData.receipt || null;

  // Если есть новое фото чека (base64), загружаем его в Storage
  if (expenseData.receipt && expenseData.receipt.url && expenseData.receipt.url.startsWith('data:')) {
    const storageRef = ref(storage, `trips/${activeTripId}/receipts/${expenseId}_${expenseData.receipt.name}`);
    try {
      const uploadResult = await uploadString(storageRef, expenseData.receipt.url, 'data_url');
      const downloadURL = await getDownloadURL(uploadResult.ref);
      finalReceipt = { ...expenseData.receipt, url: downloadURL };
    } catch (storageError) {
      console.error("Error uploading receipt:", storageError);
      toast({ title: "Ошибка загрузки чека", variant: "destructive" });
      return;
    }
  }

  const finalExpense = {
    id: expenseId,
    tripId: activeTripId,
    description: expenseData.description || 'Без названия',
    amount: Number(expenseData.amount) || 0,
    currency: expenseData.currency || 'RUB',
    paidBy: expenseData.paidBy || '',
    splitWith: expenseData.splitWith || [],
    date: expenseData.date || new Date().toISOString().split('T')[0],
    createdAt: isNewExpense ? new Date().toISOString() : expenseData.createdAt,
    receipt: finalReceipt
  };

  const cleanData = cleanForFirestore(finalExpense);

  try {
    await setDoc(expenseRef, cleanData, { merge: true });
    toast({ title: "Расход сохранен" });
    onSuccess();
  } catch (err) {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: expenseRef.path,
      operation: isNewExpense ? 'create' : 'update',
      requestResourceData: cleanData,
    }));
  }
};

/**
 * Удаление расхода и связанного с ним файла чека
 */
export const handleDeleteExpense = async (
  db: Firestore,
  tripId: string,
  expenseId: string,
  toast: (options: any) => void,
  onSuccess: () => void
) => {
  if (!db || !tripId || !expenseId) return;

  const expenseRef = doc(db, 'trips', tripId, 'expenses', expenseId);
  const app = getApp("default");
  const storage = getStorage(app, `gs://${firebaseConfig.storageBucket}`);

  try {
    const expenseDoc = await getDoc(expenseRef);
    if (expenseDoc.exists()) {
      const expenseToDelete = expenseDoc.data() as Expense;
      if (expenseToDelete.receipt && expenseToDelete.receipt.url) {
        try {
          // Пытаемся удалить файл из Storage
          const receiptRef = ref(storage, expenseToDelete.receipt.url);
          await deleteObject(receiptRef);
        } catch (storageError: any) {
          if (storageError.code !== 'storage/object-not-found') {
            console.warn("Could not delete receipt file:", storageError);
            toast({ 
              title: "Ошибка при удалении чека", 
              description: "Расход был удален, но связанный с ним файл чека не удалось удалить из хранилища.",
              variant: "destructive" 
            });
          }
        }
      }
    }
  } catch (docError) {
    console.error("Error fetching expense before deletion:", docError);
  }

  try {
    await deleteDoc(expenseRef);
    toast({ title: "Расход удален" });
    onSuccess();
  } catch (err) {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: expenseRef.path,
      operation: 'delete',
    }));
  }
};
