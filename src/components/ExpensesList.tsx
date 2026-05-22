'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Expense, Trip } from '@/lib/types';
import { Banknote, Calendar, Tag, User } from 'lucide-react';

interface ExpensesListProps {
  trip: Trip;
  expenses: Expense[];
  onSelectExpense: (expense: Expense) => void;
}

export function ExpensesList({ trip, expenses, onSelectExpense }: ExpensesListProps) {
  const getUserName = (id: string) => trip.participants.find(p => p.id === id)?.name || 'Неизвестно';

  if (expenses.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-10">
        <p>Расходов пока нет.</p>
        <p className="text-sm">Нажмите \"Добавить\", чтобы записать первую трату.</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[350px] pr-4">
      <div className="space-y-3">
        {expenses.map(expense => (
          <div key={expense.id} onClick={() => onSelectExpense(expense)} className="p-3 rounded-xl bg-muted/30 hover:bg-muted/50 cursor-pointer transition-colors">
            <div className="flex items-center justify-between mb-2">
                <p className="font-semibold truncate text-sm flex items-center gap-2"><Tag className="h-3 w-3"/>{expense.description}</p>
                <p className="font-bold text-sm whitespace-nowrap">{expense.amount.toLocaleString()} {expense.currency}</p>
            </div>
            <div className="text-xs text-muted-foreground flex items-center justify-between">
                <div className='flex items-center gap-2'><User className="h-3 w-3"/> <span className='font-semibold'>{getUserName(expense.paidBy)}</span></div>
                <div className='flex items-center gap-2'><Calendar className="h-3 w-3"/> {new Date(expense.date).toLocaleDateString('ru-RU')}</div>
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}