'use client';

import React, { useState } from 'react';
import { Trip, Expense, Participant } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wallet, Users, Banknote, Plus, UserPlus, FileText, Image as ImageIcon, ExternalLink } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const currency = trip.currency || 'RUB';

  // Собираем все документы из расходов
  const documents = expenses.filter(e => !!e.receipt).map(e => ({
    ...e.receipt!,
    expenseDescription: e.description,
    expenseDate: e.date,
    expenseAmount: e.amount,
    currency: e.currency
  }));
  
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

  const openDocument = (url: string) => {
    const win = window.open();
    if (win) {
      win.document.write(`<iframe src="${url}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`);
    }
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
              <FileText className="h-4 w-4" /> Документы
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{documents.length}</div>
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

        <Card className="border-none shadow-lg bg-white overflow-hidden rounded-[2.5rem]">
          <CardHeader>
            <CardTitle className="text-lg font-black flex items-center gap-2 text-accent">
              <FileText className="h-5 w-5" /> Галерея документов
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              {documents.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground font-bold">
                  Нет загруженных документов.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {documents.map((doc, idx) => (
                    <div key={idx} className="group relative bg-muted/20 rounded-2xl p-3 border hover:border-accent transition-all cursor-pointer" onClick={() => openDocument(doc.url)}>
                      <div className="aspect-square bg-white rounded-xl mb-2 flex items-center justify-center overflow-hidden border">
                        {doc.type === 'pdf' ? (
                          <FileText className="h-8 w-8 text-primary" />
                        ) : (
                          <img src={doc.url} alt="receipt" className="object-cover w-full h-full" />
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-2xl">
                          <ExternalLink className="text-white h-6 w-6" />
                        </div>
                      </div>
                      <p className="text-[10px] font-black uppercase truncate text-muted-foreground">{doc.expenseDescription}</p>
                      <p className="text-[9px] font-bold text-accent">{doc.expenseAmount} {doc.currency}</p>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
