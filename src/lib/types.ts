
export interface Participant {
  id: string;
  name: string;
  email?: string;
}

export interface Trip {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  participants: Participant[];
  ownerId: string;
  currency?: string;
  participantEmails?: string[];
}

export interface Expense {
  id: string;
  tripId: string;
  description: string;
  amount: number;
  currency: string;
  paidBy: string;
  splitWith: string[];
  date: string;
  createdAt: string;
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
  currency: string;
}
