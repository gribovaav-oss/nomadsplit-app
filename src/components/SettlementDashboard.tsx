'use client';

import React from 'react';
import { Trip, Expense } from '@/lib/types';
import { calculateSettlements, calculateBalances } from '@/app/lib/settlement';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Wallet, Users, Banknote, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface SettlementDashboardProps {
  trip: Trip;
  expenses: Expense[];
}

export function SettlementDashboard({ trip, expenses }: SettlementDashboardProps) {
  const settlements = calculateSettlements(trip.participants, expenses);
  const balances = calculateBalances(trip.participants, expenses);
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const currency = expenses[0]?.currency || 'RUB';

  const getUserName = (id: string) => trip.participants.find(p => p.id === id)?.name || 'Неизвестно';

  // Расчет сколько реально потратил каждый (сумма всех его платежей)
  const userPaidAmounts: Record<string, number> = {};
  trip.participants.forEach(p => userPaidAmounts[p.id] = 0);
  expenses.forEach(e => {
    if (userPaidAmounts[e.paidBy] !== undefined) {
      userPaidAmounts[e.paidBy] += e.amount;
    }
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-none shadow-md bg-white overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Wallet className="h-4 w-4 text-primary" /> Всего потрачено
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary group-hover:scale-105 transition-transform origin-left">
              {totalSpent.toLocaleString()} <span className="text-sm font-normal">{currency}</span>
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-white overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-accent" />
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-accent" /> Участники
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{trip.participants.length}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-white overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-muted-foreground" />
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
        {/* Баланс участников */}
        <Card className="border-none shadow-lg bg-white">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Итоги по участникам
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {trip.participants.map(p => {
                const balance = balances[p.id] || 0;
                const paid = userPaidAmounts[p.id] || 0;
                return (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/30 transition-colors border border-transparent hover:border-border">
                    <div className="flex items-center gap-3">
                      <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-white ${balance > 0.01 ? 'bg-primary' : balance < -0.01 ? 'bg-destructive' : 'bg-muted-foreground'}`}>
                        {p.name[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold truncate text-sm">{p.name}</p>
                        <p className="text-xs text-muted-foreground">Оплатил: {paid.toLocaleString()} {currency}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-bold flex items-center justify-end gap-1 ${balance > 0.01 ? 'text-primary' : balance < -0.01 ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {balance > 0.01 ? (
                          <>
                            <TrendingUp className="h-3 w-3" />
                            + {balance.toFixed(2)}
                          </>
                        ) : balance < -0.01 ? (
                          <>
                            <TrendingDown className="h-3 w-3" />
                            {balance.toFixed(2)}
                          </>
                        ) : (
                          <>
                            <Minus className="h-3 w-3" />
                            0.00
                          </>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-tighter">
                        {balance > 0.01 ? 'должны вернуть' : balance < -0.01 ? 'должен отдать' : 'в расчете'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Схема расчетов */}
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
                <div className="mx-auto h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center">
                  <Minus className="h-6 w-6 text-accent" />
                </div>
                <div className="text-sm">Все долги закрыты!</div>
                <Badge variant="outline" className="bg-accent/5 text-accent border-accent/20">Взаиморасчет завершен</Badge>
              </div>
            ) : (
              <ScrollArea className="h-[400px] pr-4">
                <div className="space-y-3">
                  {settlements.map((s, idx) => (
                    <div key={idx} className="relative group p-4 bg-muted/20 rounded-2xl hover:bg-muted/30 transition-all border border-transparent hover:border-accent/20">
                      <div className="flex items-center justify-between relative z-10">
                        <div className="flex flex-col items-center gap-1 w-24">
                          <div className="h-10 w-10 rounded-full bg-destructive/10 flex items-center justify-center text-destructive font-bold">
                            {getUserName(s.from)[0]}
                          </div>
                          <span className="text-[10px] font-bold truncate w-full text-center uppercase">{getUserName(s.from)}</span>
                        </div>
                        
                        <div className="flex-1 flex flex-col items-center px-2">
                          <div className="text-[10px] text-muted-foreground font-bold uppercase mb-1">переводит</div>
                          <div className="w-full h-[2px] bg-gradient-to-r from-destructive/20 via-accent to-primary/20 relative">
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-2 py-0.5 rounded-full border shadow-sm text-xs font-bold text-accent whitespace-nowrap">
                              {s.amount.toFixed(2)} {s.currency}
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-accent mt-4 animate-pulse" />
                        </div>

                        <div className="flex flex-col items-center gap-1 w-24">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                            {getUserName(s.to)[0]}
                          </div>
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
      </div>
    </div>
  );
}
