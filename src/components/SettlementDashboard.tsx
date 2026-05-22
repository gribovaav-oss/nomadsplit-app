'use client';

import React, { useState } from 'react';
import { Trip, Expense, Participant } from '@/lib/types';
import { calculateSettlements } from '@/app/lib/settlement';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Wallet, Users, Banknote, Minus, PlusCircle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';

import { ParticipantsManager } from '@/components/ParticipantsManager';
import { ExpensesList } from '@/components/ExpensesList';
import { ExpenseForm } from '@/components/ExpenseForm';

import { useFirestore, useAuth, updateTrip, handleSaveExpense } from '@/firebase'; 
import { useToast } from '@/hooks/use-toast';

interface SettlementDashboardProps {
  trip: Trip;
  expenses: Expense[];
}

export function SettlementDashboard({ trip, expenses }: SettlementDashboardProps) {
  const db = useFirestore();
  const { user } = useAuth();
  const { toast } = useToast();

  const [showAddExpense, setShowAddExpense] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
  
  const settlements = calculateSettlements(trip.participants, expenses);
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const currency = trip.currency || 'RUB';

  const getUserName = (id: string) => trip.participants.find(p => p.id === id)?.name || 'Неизвестно';
  
  const handleAddParticipant = async (name: string) => {
    if (!user) return;
    const newParticipant: Participant = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      email: '' 
    };
    try {
      await updateTrip(db, trip.id, { 
        participants: [...trip.participants, newParticipant]
      });
      toast({ title: "Участник добавлен!" });
    } catch (error) {
      toast({ title: "Ошибка добавления участника", variant: "destructive" });
    }
  };

  const onSaveExpense = async (expenseData: Partial<Expense>) => {
      await handleSaveExpense(expenseData, db, trip.id, editingExpense, toast, setShowAddExpense, setEditingExpense);
  }

  const handleSelectExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setShowAddExpense(true);
  }

  const handleAddNewExpenseClick = () => {
    setEditingExpense(undefined);
    setShowAddExpense(true);
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Wallet className="h-4 w-4 text-primary" /> Всего потрачено
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{totalSpent.toLocaleString()} <span className="text-sm font-normal">{currency}</span></div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-accent" /> Участники
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{trip.participants.length}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Banknote className="h-4 w-4" /> Транзакции
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{expenses.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ParticipantsManager trip={trip} onAddParticipant={handleAddParticipant} />

        <Card className="border-none shadow-lg bg-white">
          <CardHeader className='flex flex-row items-center justify-between'>
            <CardTitle className="text-lg flex items-center gap-2">
              <Banknote className="h-5 w-5 text-primary" />
              Расходы
            </CardTitle>
             <Button onClick={handleAddNewExpenseClick} size='sm'><PlusCircle className="h-4 w-4 mr-2" />Добавить</Button>
          </CardHeader>
          <CardContent>
             <ExpensesList trip={trip} expenses={expenses} onSelectExpense={handleSelectExpense} />
          </CardContent>
        </Card>
      </div>
      
      <Card className="border-none shadow-lg bg-white">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <ArrowRight className="h-5 w-5 text-accent" />
              Как рассчитаться
            </CardTitle>
          </CardHeader>
          <CardContent>
            {settlements.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground space-y-3">
                 <div className="mx-auto h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center"><Minus className="h-6 w-6 text-accent" /></div>
                <div className="text-sm">Все долги закрыты!</div>
                <Badge variant="outline" className="bg-accent/5 text-accent border-accent/20">Взаиморасчет завершен</Badge>
              </div>
            ) : (
              <ScrollArea className="h-[400px] pr-4">
                <div className="space-y-3">
                  {settlements.map((s, idx) => (
                    <div key={idx} className="relative group p-4 bg-muted/20 rounded-2xl">
                      <div className="flex items-center justify-between relative z-10">
                        <div className="flex flex-col items-center gap-1 w-24">
                          <div className="h-10 w-10 rounded-full bg-destructive/10 flex items-center justify-center text-destructive font-bold">{getUserName(s.from)[0]}</div>
                          <span className="text-[10px] font-bold truncate w-full text-center uppercase">{getUserName(s.from)}</span>
                        </div>
                        <div className="flex-1 flex flex-col items-center px-2">
                          <div className="text-[10px] text-muted-foreground font-bold uppercase mb-1">переводит</div>
                          <div className="w-full h-[2px] bg-gradient-to-r from-destructive/20 via-accent to-primary/20 relative">
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-2 py-0.5 rounded-full border shadow-sm text-xs font-bold text-accent whitespace-nowrap">{s.amount.toFixed(2)} {s.currency}</div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-accent mt-4 animate-pulse" />
                        </div>
                        <div className="flex flex-col items-center gap-1 w-24">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">{getUserName(s.to)[0]}</div>
                          <span className="text-[10px] font-bold truncate w-full text-center uppercase">{getUserName(s.to)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

       <Sheet open={showAddExpense} onOpenChange={setShowAddExpense}>
            <SheetContent className="p-0 border-none w-full max-w-md">
                {user && (
                    <ExpenseForm 
                        tripId={trip.id}
                        tripOwnerId={trip.ownerId}
                        participants={trip.participants}
                        currentUser={{id: user.uid, name: user.displayName || 'Я', email: user.email || ''}}
                        onSave={onSaveExpense}
                        onCancel={() => setShowAddExpense(false)}
                        initialData={editingExpense}
                    />
                )}
            </SheetContent>
        </Sheet>
    </div>
  );
}
