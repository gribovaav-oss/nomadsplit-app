import { Expense, Participant, Settlement } from '@/lib/types';

export function calculateBalances(participants: Participant[], expenses: Expense[]): Record<string, number> {
  const netBalances: Record<string, number> = {};
  
  participants.forEach(p => {
    netBalances[p.id] = 0;
  });

  expenses.forEach(expense => {
    const amount = expense.amount;
    const payerId = expense.paidBy;
    const beneficiaries = expense.splitWith;
    
    if (beneficiaries.length === 0) return;

    const sharePerPerson = amount / beneficiaries.length;
    
    beneficiaries.forEach(beneficiaryId => {
      if (beneficiaryId !== payerId) {
        netBalances[payerId] += sharePerPerson;
        netBalances[beneficiaryId] -= sharePerPerson;
      }
    });
  });

  return netBalances;
}

export function calculateSettlements(participants: Participant[], expenses: Expense[]): Settlement[] {
  const netBalances = calculateBalances(participants, expenses);

  const creditors: { id: string; balance: number }[] = [];
  const debtors: { id: string; balance: number }[] = [];

  Object.entries(netBalances).forEach(([id, balance]) => {
    if (balance > 0.01) creditors.push({ id, balance });
    else if (balance < -0.01) debtors.push({ id, balance: -balance });
  });

  const settlements: Settlement[] = [];
  let i = 0, j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settlementAmount = Math.min(debtor.balance, creditor.balance);

    settlements.push({
      from: debtor.id,
      to: creditor.id,
      amount: settlementAmount,
      currency: expenses[0]?.currency || 'RUB'
    });

    debtor.balance -= settlementAmount;
    creditor.balance -= settlementAmount;

    if (debtor.balance < 0.01) i++;
    if (creditor.balance < 0.01) j++;
  }

  return settlements;
}
