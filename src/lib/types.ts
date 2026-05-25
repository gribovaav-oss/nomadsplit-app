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
  receipt?: Receipt;
}

export interface Receipt {
  url: string;
  name?: string;
  type?: 'image' | 'pdf';
  parsedData?: any; 
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
  currency: string;
}
