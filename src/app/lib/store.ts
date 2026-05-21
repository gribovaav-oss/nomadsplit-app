
import { Trip, Expense, Participant } from '@/lib/types';

const TRIPS_KEY = 'nomadsplit_trips';
const EXPENSES_KEY = 'nomadsplit_expenses';
const USER_KEY = 'nomadsplit_user';

export const getStoredTrips = (): Trip[] => {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(TRIPS_KEY);
  return stored ? JSON.parse(stored) : [];
};

export const saveTrips = (trips: Trip[]) => {
  localStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
};

export const getStoredExpenses = (): Expense[] => {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(EXPENSES_KEY);
  return stored ? JSON.parse(stored) : [];
};

export const saveExpenses = (expenses: Expense[]) => {
  localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses));
};

export const getStoredUser = (): Participant | null => {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem(USER_KEY);
  return stored ? JSON.parse(stored) : null;
};

export const saveUser = (user: Participant) => {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};
