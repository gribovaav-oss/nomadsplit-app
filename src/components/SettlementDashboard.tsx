
'use client';

import React from 'react';
import { Trip, Expense, Participant } from '@/lib/types';
import { calculateSettlements } from '@/app/lib/settlement';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Wallet, Users, Banknote } from 'lucide-react';

interface SettlementDashboardProps {
  trip: Trip;
  expenses: Expense[];
}

export function SettlementDashboard({ trip, expenses }: SettlementDashboardProps) {
  const settlements = calculateSettlements(trip.participants, expenses);
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const currency = expenses[0]?.currency || 'USD';

  const getUserName = (id: string) => trip.participants.find(p => p.id === id)?.name || 'Unknown';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Wallet className="h-4 w-4" /> Total Spent
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {totalSpent.toLocaleString()} <span className="text-sm">{currency}</span>
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4" /> Participants
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{trip.participants.length}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Banknote className="h-4 w-4" /> Transactions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{expenses.length}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-lg">
        <CardHeader>
          <CardTitle>Suggested Settlements</CardTitle>
        </CardHeader>
        <CardContent>
          {settlements.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <div className="mb-2">No debts! Everyone is even.</div>
              <Badge variant="outline" className="bg-accent/10 text-accent border-accent/20">All settled up</Badge>
            </div>
          ) : (
            <div className="space-y-4">
              {settlements.map((s, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-muted/20 rounded-xl hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                      {getUserName(s.from)[0]}
                    </div>
                    <span className="font-medium">{getUserName(s.from)}</span>
                  </div>
                  
                  <div className="flex flex-col items-center flex-1 px-4">
                    <div className="text-sm text-muted-foreground mb-1">pays</div>
                    <div className="flex items-center gap-2 text-primary font-bold">
                      {s.amount.toFixed(2)} {s.currency}
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-medium">{getUserName(s.to)}</span>
                    <div className="h-10 w-10 rounded-full bg-accent/10 flex items-center justify-center text-accent font-bold">
                      {getUserName(s.to)[0]}
                    </div>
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
