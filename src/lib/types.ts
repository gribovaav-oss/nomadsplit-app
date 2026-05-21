
export type Participant = {
  id: string;
  name: string;
  email: string;
};

export type Receipt = {
  id: string;
  url: string; // Data URI for local demo
  fileName: string;
  fileType: string;
};

export type Expense = {
  id: string;
  tripId: string;
  amount: number;
  currency: string;
  description: string;
  paidBy: string; // Participant ID
  splitWith: string[]; // List of Participant IDs
  date: string;
  receipt?: Receipt;
  createdAt: string;
};

export type Trip = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  participants: Participant[];
  ownerId: string;
};

export type Settlement = {
  from: string;
  to: string;
  amount: number;
  currency: string;
};
