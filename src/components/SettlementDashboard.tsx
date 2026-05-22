'use client';

import React, { useState } from 'react';
import { Trip, Expense, Participant } from '@/lib/types';
import { calculateSettlements } from '@/app/lib/settlement';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Wallet, Users, Banknote, Plus, UserPlus } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ExpensesList } from '@/components/ExpensesList';
import { useFirestore, updateTrip } from '@/firebase'; 
import { useToast } from '@/hooks/use-toast';

interface SettlementDashboardProps {
  trip: Trip;
  expenses: Expense[];
  currentUser: Participant;
  onEditExpense: (expense: Expense) => void;
}

export function SettlementDashboard({ trip, expenses, currentUser, onEditExpense }: SettlementDashboardProps) {
  const db = useFirestore();
  const { toast } = useToast();
  const [newParticipantName, setNewParticipantName] = useState('');

  const settlements = calculateSettlements(trip.participants, expenses);
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const currency = trip.currency || 'RUB';

  const getUserName = (id: string) => trip.participants.find(p => p.id === id)?.name || 'Неизвестно';
  
  const handleAddParticipant = async () => {
    if (!newParticipantName.trim() || !db) return;
    
    const newParticipant: Participant = {
      id: `p_${Math.random().toString(36).substr(2, 9)}`,
      name: newParticipantName.trim(),
    };

    const updatedParticipants = [...(trip.participants || []), newParticipant];

    updateTrip(db, trip.id, { 
      participants: updatedParticipants
    }).then(() => {
      setNewParticipantName('');
      toast({ title: "Участник добавлен!" });
    }).catch((error) => {
      toast({ title: "Ошибка доступа", variant: "destructive" });
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Wallet className="h-4 w-4 text-primary" /> Потрачено
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-primary">{totalSpent.toLocaleString()} <span className="text-sm font-normal">{currency}</span></div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-accent" /> Люди
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{trip.participants.length}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Banknote className="h-4 w-4" /> Траты
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{expenses.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-none shadow-lg bg-white">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              Участники
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input 
                placeholder="Имя участника" 
                value={newParticipantName}
                onChange={(e) => setNewParticipantName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddParticipant()}
                className="h-10 rounded-xl"
              />
              <Button size="icon" onClick={handleAddParticipant} className="h-10 w-10 rounded-xl">
                <Plus className="h-5 w-5" />
              </Button>
            </div>
            <ScrollArea className="h-48">
              <div className="space-y-2">
                {trip.participants.map(p => (
                  <div key={p.id} className="flex items-center gap-3 p-3 bg-muted/20 rounded-xl">
                    <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs">
                      {p.name[0]}
                    </div>
                    <span className="text-sm font-bold flex-1">{p.name} {p.id === trip.ownerId ? '(Админ)' : ''}</span>
                    {p.id === currentUser.id && <Badge variant="outline" className="text-[8px]">Вы</Badge>}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg bg-white">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Banknote className="h-5 w-5 text-primary" />
              История трат
            </CardTitle>
          </CardHeader>
          <CardContent>
             <ExpensesList trip={trip} expenses={expenses} onSelectExpense={onEditExpense} />
          </CardContent>
        </Card>
      </div>
      
      <Card className="border-none shadow-lg bg-white overflow-hidden rounded-[2.5rem]">
        <CardHeader className="text-center">
          <CardTitle className="text-lg font-black flex items-center justify-center gap-2 text-accent">
            <ArrowRight className="h-5 w-5" /> Взаиморасчеты
          </CardTitle>
        </CardHeader>
        <CardContent>
          {settlements.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground font-bold">
              Все расчеты завершены!
            </div>
          ) : (
            <div className="space-y-3">
              {settlements.map((s, idx) => (
                <div key={idx} className="p-4 bg-muted/20 rounded-2xl flex items-center justify-between">
                  <div className="flex flex-col items-center gap-1">
                    <div className="h-10 w-10 rounded-full bg-destructive/10 flex items-center justify-center text-destructive font-bold">{getUserName(s.from)[0]}</div>
                    <span className="text-[10px] font-bold uppercase truncate w-16 text-center">{getUserName(s.from)}</span>
                  </div>
                  <div className="flex-1 px-4 flex flex-col items-center">
                    <span className="text-xs font-black text-accent">{s.amount.toFixed(2)} {s.currency}</span>
                    <div className="w-full h-px bg-accent/30 relative my-2">
                      <ArrowRight className="h-3 w-3 text-accent absolute right-0 -top-1.5" />
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">{getUserName(s.to)[0]}</div>
                    <span className="text-[10px] font-bold uppercase truncate w-16 text-center">{getUserName(s.to)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}