'use client';

import React, { useState, useMemo } from 'react';
import { Trip, Expense, Participant, Settlement } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wallet, Users, Banknote, Plus, UserPlus, FileText, Image as ImageIcon, ExternalLink, ArrowRight, Trash2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFirestore, updateTrip } from '@/firebase'; 
import { useToast } from '@/hooks/use-toast';
import { calculateSettlements } from '@/app/lib/settlement';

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

  const totalSpent = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses]);
  const currency = trip.currency || 'RUB';

  const settlements = useMemo(() => {
    if (!trip.participants || trip.participants.length === 0) return [];
    return calculateSettlements(trip.participants, expenses);
  }, [trip.participants, expenses]);

  const documents = useMemo(() => expenses.filter(e => !!e.receipt).map(e => ({
    ...e.receipt!,
    expenseDescription: e.description,
    expenseDate: e.date,
    expenseAmount: e.amount,
    currency: e.currency
  })), [expenses]);
  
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

  const handleRemoveParticipant = (participantId: string) => {
    if (!db || !trip.participants) return;
    if (participantId === currentUser.id) {
      toast({ title: "Вы не можете удалить себя", variant: "destructive" });
      return;
    }

    if (!confirm('Удалить участника из группы?')) return;

    const updatedParticipants = trip.participants.filter(p => p.id !== participantId);
    updateTrip(db, trip.id, { 
      participants: updatedParticipants
    }).then(() => {
      toast({ title: "Участник удален" });
    }).catch(() => {
      toast({ title: "Ошибка удаления", variant: "destructive" });
    });
  };

  const openDocument = (url: string) => {
    const win = window.open();
    if (win) {
      win.document.write(`<iframe src="${url}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`);
    }
  };

  const getParticipantName = (id: string) => {
    return trip.participants.find(p => p.id === id)?.name || 'Неизвестно';
  };

  const isOwner = trip.ownerId === currentUser.id;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      {/* Статистика */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-none shadow-md bg-white rounded-[2rem]">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Wallet className="h-4 w-4 text-primary" /> Потрачено
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-primary">{totalSpent.toLocaleString()} <span className="text-sm font-normal">{currency}</span></div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-white rounded-[2rem]">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-accent" /> Люди
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{trip.participants.length}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-white rounded-[2rem]">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <FileText className="h-4 w-4" /> Документы
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{documents.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Блок расчетов */}
        <Card className="border-none shadow-lg bg-white rounded-[2.5rem] overflow-hidden">
          <CardHeader className="bg-primary/5">
            <CardTitle className="text-lg font-black flex items-center gap-2 text-primary">
              <Banknote className="h-5 w-5" /> Кто кому должен
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <ScrollArea className="h-64 pr-4">
              {settlements.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground font-medium italic">
                  Все расчеты закрыты или расходов пока нет.
                </div>
              ) : (
                <div className="space-y-3">
                  {settlements.map((s, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-muted/30 rounded-2xl border border-transparent hover:border-primary/10 transition-all">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-tight">Отдает</span>
                        <span className="text-sm font-black">{getParticipantName(s.from)}</span>
                      </div>
                      <div className="flex flex-col items-center px-2">
                        <ArrowRight className="h-4 w-4 text-primary animate-pulse" />
                        <span className="text-[10px] font-black text-primary mt-1">{s.amount.toLocaleString()} {s.currency}</span>
                      </div>
                      <div className="flex flex-col text-right">
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-tight">Получает</span>
                        <span className="text-sm font-black">{getParticipantName(s.to)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Участники */}
        <Card className="border-none shadow-lg bg-white rounded-[2.5rem] overflow-hidden">
          <CardHeader className="bg-accent/5">
            <CardTitle className="text-lg font-black flex items-center gap-2 text-accent">
              <UserPlus className="h-5 w-5" /> Участники группы
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="flex gap-2">
              <Input 
                placeholder="Имя нового участника" 
                value={newParticipantName}
                onChange={(e) => setNewParticipantName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddParticipant()}
                className="h-12 rounded-2xl bg-muted/40 border-none font-bold"
              />
              <Button size="icon" onClick={handleAddParticipant} className="h-12 w-12 rounded-2xl bg-accent hover:bg-accent/90 shadow-lg shadow-accent/20">
                <Plus className="h-6 w-6" />
              </Button>
            </div>
            <ScrollArea className="h-48 pr-2">
              <div className="grid grid-cols-1 gap-2">
                {trip.participants.map(p => (
                  <div key={p.id} className="flex items-center gap-3 p-3 bg-muted/20 rounded-2xl border border-transparent hover:bg-white hover:shadow-sm transition-all group">
                    <div className="h-9 w-9 rounded-xl bg-accent/10 flex items-center justify-center text-accent font-black text-sm">
                      {p.name[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-black truncate">{p.name}</p>
                      {p.id === trip.ownerId && <p className="text-[9px] font-bold uppercase text-accent tracking-widest">Администратор</p>}
                    </div>
                    {isOwner && p.id !== currentUser.id && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 rounded-lg opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 transition-opacity"
                        onClick={() => handleRemoveParticipant(p.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Галерея документов */}
      <Card className="border-none shadow-lg bg-white overflow-hidden rounded-[2.5rem]">
        <CardHeader className="bg-muted/50">
          <CardTitle className="text-lg font-black flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" /> Галерея чеков и документов
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <ScrollArea className="h-80 pr-4">
            {documents.length === 0 ? (
              <div className="py-20 text-center flex flex-col items-center gap-4">
                <div className="h-16 w-16 rounded-full bg-muted/40 flex items-center justify-center">
                  <ImageIcon className="h-8 w-8 text-muted-foreground/40" />
                </div>
                <p className="text-muted-foreground font-bold text-sm uppercase tracking-widest">Нет загруженных документов</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {documents.map((doc, idx) => (
                  <div 
                    key={idx} 
                    className="group relative bg-muted/20 rounded-[2rem] p-4 border border-transparent hover:border-primary/20 hover:bg-white hover:shadow-xl transition-all cursor-pointer" 
                    onClick={() => openDocument(doc.url)}
                  >
                    <div className="aspect-[3/4] bg-white rounded-[1.5rem] mb-3 flex items-center justify-center overflow-hidden border border-muted/20 relative">
                      {doc.type === 'pdf' ? (
                        <div className="flex flex-col items-center gap-2">
                          <FileText className="h-12 w-12 text-primary" />
                          <span className="text-[10px] font-black text-primary uppercase">PDF Документ</span>
                        </div>
                      ) : (
                        <img src={doc.url} alt="receipt" className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-500" />
                      )}
                      <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <div className="h-10 w-10 rounded-full bg-white shadow-xl flex items-center justify-center">
                          <ExternalLink className="text-primary h-5 w-5" />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] font-black uppercase truncate text-foreground leading-none">{doc.expenseDescription}</p>
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-bold text-primary">{doc.expenseAmount.toLocaleString()} {doc.currency}</p>
                        <p className="text-[8px] font-bold text-muted-foreground">{doc.expenseDate}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
