'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Plane, 
  ChevronRight, 
  Calendar, 
  LogOut, 
  Users, 
  Search,
  LayoutDashboard,
  Receipt,
  Settings,
  Menu,
  X,
  UserCircle,
  UserPlus,
  Trash2,
  ShieldCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Trip, Expense, Participant } from '@/lib/types';
import { getStoredTrips, saveTrips, getStoredExpenses, saveExpenses, getStoredUser, saveUser } from './lib/store';
import { ExpenseForm } from '@/components/ExpenseForm';
import { SettlementDashboard } from '@/components/SettlementDashboard';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const MOCK_CURRENT_USER: Participant = {
  id: 'user-1',
  name: 'Алекс Номад',
  email: 'alex@example.com'
};

const INITIAL_TRIP: Trip = {
  id: 'trip-1',
  name: 'Поездка #1',
  startDate: '2024-06-01',
  endDate: '2024-06-15',
  participants: [
    { id: 'user-1', name: 'Алекс Номад', email: 'alex@example.com' },
    { id: 'user-2', name: 'Саша Пекарь', email: 'sasha@example.com' }
  ],
  ownerId: 'user-1'
};

export default function NomadSplitApp() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddTrip, setShowAddTrip] = useState(false);
  const [showManageParticipants, setShowManageParticipants] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
  const [currentUser, setCurrentUser] = useState<Participant | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const [newParticipantName, setNewParticipantName] = useState('');
  const [newParticipantEmail, setNewParticipantEmail] = useState('');

  useEffect(() => {
    const storedTrips = getStoredTrips();
    const storedExpenses = getStoredExpenses();
    const storedUser = getStoredUser();

    if (storedTrips.length === 0) {
      setTrips([INITIAL_TRIP]);
      saveTrips([INITIAL_TRIP]);
      setActiveTripId(INITIAL_TRIP.id);
    } else {
      setTrips(storedTrips);
      setActiveTripId(storedTrips[0].id);
    }

    setExpenses(storedExpenses);
    
    if (!storedUser) {
      setCurrentUser(MOCK_CURRENT_USER);
      saveUser(MOCK_CURRENT_USER);
    } else {
      setCurrentUser(storedUser);
    }
  }, []);

  const activeTrip = trips.find(t => t.id === activeTripId);
  const tripExpenses = expenses.filter(e => e.tripId === activeTripId);
  const isOwner = activeTrip && currentUser && activeTrip.ownerId === currentUser.id;

  const handleAddTrip = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newTrip: Trip = {
      id: Math.random().toString(36).substr(2, 9),
      name: formData.get('name') as string,
      startDate: formData.get('start') as string,
      endDate: formData.get('end') as string,
      participants: [currentUser!],
      ownerId: currentUser!.id
    };
    const updated = [...trips, newTrip];
    setTrips(updated);
    saveTrips(updated);
    setActiveTripId(newTrip.id);
    setShowAddTrip(false);
  };

  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || !newParticipantName) return;

    const newParticipant: Participant = {
      id: Math.random().toString(36).substr(2, 9),
      name: newParticipantName,
      email: newParticipantEmail || `${newParticipantName.toLowerCase().replace(/\s+/g, '.')}@example.com`
    };

    const updatedTrips = trips.map(t => {
      if (t.id === activeTrip.id) {
        return {
          ...t,
          participants: [...t.participants, newParticipant]
        };
      }
      return t;
    });

    setTrips(updatedTrips);
    saveTrips(updatedTrips);
    setNewParticipantName('');
    setNewParticipantEmail('');
  };

  const handleRemoveParticipant = (participantId: string) => {
    if (!activeTrip || participantId === currentUser?.id) return;
    
    const hasExpenses = expenses.some(e => e.paidBy === participantId || e.splitWith.includes(participantId));
    if (hasExpenses) {
      alert("Нельзя удалить участника, у которого есть связанные расходы.");
      return;
    }

    const updatedTrips = trips.map(t => {
      if (t.id === activeTrip.id) {
        return {
          ...t,
          participants: t.participants.filter(p => p.id !== participantId)
        };
      }
      return t;
    });

    setTrips(updatedTrips);
    saveTrips(updatedTrips);
  };

  const handleSaveExpense = (expenseData: Partial<Expense>) => {
    let updated: Expense[];
    if (editingExpense) {
      updated = expenses.map(e => 
        e.id === editingExpense.id ? { ...e, ...expenseData } as Expense : e
      );
    } else {
      const newExpense: Expense = {
        ...expenseData,
        id: Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString()
      } as Expense;
      updated = [newExpense, ...expenses];
    }
    setExpenses(updated);
    saveExpenses(updated);
    setShowAddExpense(false);
    setEditingExpense(undefined);
  };

  const handleDeleteExpense = (id: string) => {
    const expenseToDelete = expenses.find(e => e.id === id);
    if (!expenseToDelete) return;

    const canDelete = isOwner || expenseToDelete.paidBy === currentUser?.id;
    if (!canDelete) {
      alert("Только администратор или плательщик может удалить этот расход.");
      return;
    }

    const updated = expenses.filter(e => e.id !== id);
    setExpenses(updated);
    saveExpenses(updated);
  };

  const switchUser = (id: string) => {
    const participant = activeTrip?.participants.find(p => p.id === id);
    if (participant) {
      setCurrentUser(participant);
      saveUser(participant);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className={`bg-white border-r transition-all duration-300 z-50 fixed inset-y-0 lg:relative ${isSidebarOpen ? 'w-72 translate-x-0' : 'w-0 -translate-x-full lg:w-20 lg:translate-x-0'}`}>
        <div className="flex flex-col h-full p-4">
          <div className="flex items-center gap-3 mb-8 px-2 overflow-hidden">
            <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Plane className="text-white h-6 w-6" />
            </div>
            {isSidebarOpen && <h1 className="text-xl font-headline font-bold text-primary tracking-tight">NomadSplit</h1>}
          </div>

          <div className="flex-1 space-y-6">
            <div>
              {isSidebarOpen && <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest px-2 mb-3">ВАШИ ПОЕЗДКИ</h2>}
              <div className="space-y-1">
                {trips.map(trip => (
                  <button
                    key={trip.id}
                    onClick={() => setActiveTripId(trip.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${activeTripId === trip.id ? 'bg-primary/10 text-primary' : 'hover:bg-muted text-muted-foreground'}`}
                  >
                    <div className={`h-2 w-2 rounded-full shrink-0 ${activeTripId === trip.id ? 'bg-primary' : 'bg-muted-foreground/30'}`} />
                    {isSidebarOpen && (
                      <div className="flex flex-1 items-center justify-between min-w-0">
                        <span className="text-sm font-medium truncate">{trip.name}</span>
                        {trip.ownerId === currentUser.id && <ShieldCheck className="h-3 w-3 text-primary" />}
                      </div>
                    )}
                  </button>
                ))}
                <button 
                  onClick={() => setShowAddTrip(true)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-accent hover:bg-accent/10 transition-all"
                >
                  <Plus className="h-5 w-5 shrink-0" />
                  {isSidebarOpen && <span className="text-sm font-semibold">Новая поездка</span>}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t">
            <div className="flex items-center gap-3 px-3 py-2 mb-2 bg-muted/40 rounded-xl">
              <div className="h-8 w-8 rounded-full bg-accent flex items-center justify-center text-white shrink-0">
                {currentUser.name[0]}
              </div>
              {isSidebarOpen && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{currentUser.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{currentUser.email}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full relative overflow-hidden">
        <header className="h-16 border-b bg-white flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
              <Menu className="h-5 w-5" />
            </Button>
            <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground">
              <span>Поездки</span>
              <ChevronRight className="h-4 w-4" />
              <span className="font-semibold text-foreground">{activeTrip?.name || 'Загрузка...'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-muted rounded-full text-xs font-medium">
              <UserCircle className="h-4 w-4" />
              Переключить:
              <select 
                className="bg-transparent border-none font-bold text-primary focus:ring-0 cursor-pointer"
                value={currentUser.id}
                onChange={(e) => switchUser(e.target.value)}
              >
                {activeTrip?.participants.map(p => (
                  <option key={p.id} value={p.id}>{p.id === activeTrip.ownerId ? `${p.name} (Админ)` : p.name}</option>
                ))}
              </select>
            </div>
            <Button className="bg-primary hover:bg-primary/90 text-white shadow-lg" onClick={() => {setEditingExpense(undefined); setShowAddExpense(true)}}>
              <Plus className="h-4 w-4 mr-2" /> Добавить расход
            </Button>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-6xl mx-auto p-4 md:p-8">
            {activeTrip ? (
              <Tabs defaultValue="expenses" className="space-y-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                  <div>
                    <h2 className="text-3xl font-headline font-bold text-foreground mb-2">{activeTrip.name}</h2>
                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1.5 bg-white px-3 py-1 rounded-full border shadow-sm">
                        <Calendar className="h-4 w-4 text-primary" />
                        {activeTrip.startDate} — {activeTrip.endDate}
                      </div>
                      <button 
                        onClick={() => setShowManageParticipants(true)}
                        className="flex items-center gap-1.5 bg-white px-3 py-1 rounded-full border shadow-sm hover:bg-muted transition-colors group"
                      >
                        <Users className="h-4 w-4 text-accent group-hover:scale-110 transition-transform" />
                        {activeTrip.participants.length} участников
                        {isOwner && <Plus className="h-3 w-3 text-muted-foreground" />}
                      </button>
                    </div>
                  </div>
                  <TabsList className="bg-muted p-1 rounded-xl h-11 w-full md:w-auto">
                    <TabsTrigger value="expenses" className="rounded-lg px-6 flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm">
                      <Receipt className="h-4 w-4" /> Расходы
                    </TabsTrigger>
                    <TabsTrigger value="settle" className="rounded-lg px-6 flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm">
                      <LayoutDashboard className="h-4 w-4" /> Расчеты
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="expenses" className="space-y-6 m-0">
                  <div className="flex items-center gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="Поиск расходов..." className="pl-10 bg-white border-none shadow-sm h-11 rounded-xl" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {tripExpenses.length === 0 ? (
                      <Card className="border-none shadow-sm py-20 text-center bg-white/50 backdrop-blur-sm">
                        <CardContent>
                          <div className="mx-auto h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
                            <Receipt className="h-8 w-8 text-muted-foreground" />
                          </div>
                          <h3 className="text-lg font-semibold mb-2 font-headline">Расходов пока нет</h3>
                          <p className="text-muted-foreground mb-6">Добавьте свой первый расход в путешествии!</p>
                          <Button onClick={() => setShowAddExpense(true)} className="bg-accent hover:bg-accent/90">Добавить расход</Button>
                        </CardContent>
                      </Card>
                    ) : (
                      tripExpenses.map(expense => (
                        <Card key={expense.id} className="group border-none shadow-sm hover:shadow-md transition-all rounded-2xl bg-white">
                          <CardContent className="p-4 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4 flex-1">
                              <div className="h-12 w-12 rounded-xl bg-primary/5 flex items-center justify-center text-primary font-bold">
                                {expense.description[0].toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-semibold text-foreground truncate">{expense.description}</h4>
                                <p className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                                  <span>{expense.date}</span>
                                  <span>•</span>
                                  <span>Оплатил {activeTrip.participants.find(p => p.id === expense.paidBy)?.name}</span>
                                </p>
                              </div>
                            </div>
                            
                            <div className="text-right flex items-center gap-6">
                              <div className="hidden sm:block">
                                <p className="text-xs text-muted-foreground mb-0.5">Разделено с</p>
                                <div className="flex -space-x-2">
                                  {expense.splitWith.map(pid => (
                                    <div key={pid} className="h-6 w-6 rounded-full border-2 border-white bg-secondary flex items-center justify-center text-[10px] font-bold" title={activeTrip.participants.find(p => p.id === pid)?.name}>
                                      {activeTrip.participants.find(p => p.id === pid)?.name[0] || '?'}
                                    </div>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <div className="text-lg font-bold text-primary">{expense.amount.toFixed(2)} {expense.currency}</div>
                                <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  {(isOwner || expense.paidBy === currentUser.id) && (
                                    <>
                                      <button onClick={() => {setEditingExpense(expense); setShowAddExpense(true)}} className="text-xs text-muted-foreground hover:text-accent font-medium">Ред.</button>
                                      <button onClick={() => handleDeleteExpense(expense.id)} className="text-xs text-muted-foreground hover:text-destructive font-medium">Удалить</button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="settle" className="m-0">
                  <SettlementDashboard trip={activeTrip} expenses={tripExpenses} />
                </TabsContent>
              </Tabs>
            ) : (
              <div className="flex items-center justify-center py-20">
                <p>Загрузка деталей поездки...</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      <Dialog open={showManageParticipants} onOpenChange={setShowManageParticipants}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Участники поездки
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {isOwner ? (
              <form onSubmit={handleAddParticipant} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="part-name">Имя участника</Label>
                  <div className="flex gap-2">
                    <Input 
                      id="part-name" 
                      placeholder="Напр. Иван Иванов" 
                      value={newParticipantName}
                      onChange={(e) => setNewParticipantName(e.target.value)}
                      required
                    />
                    <Button type="submit" className="bg-accent shrink-0">
                      <UserPlus className="h-4 w-4 mr-2" /> Добавить
                    </Button>
                  </div>
                </div>
              </form>
            ) : (
              <p className="text-sm text-muted-foreground">Только администратор может добавлять участников.</p>
            )}

            <div className="space-y-3">
              <Label>Текущие участники</Label>
              <ScrollArea className="h-[200px] pr-4">
                <div className="space-y-2">
                  {activeTrip?.participants.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-xl">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0">
                          {p.name[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {p.name} {p.id === currentUser.id ? '(Вы)' : ''}
                            {p.id === activeTrip.ownerId && <Badge variant="secondary" className="ml-2 scale-75">Админ</Badge>}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">{p.email}</p>
                        </div>
                      </div>
                      {isOwner && p.id !== currentUser.id && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleRemoveParticipant(p.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowManageParticipants(false)}>Готово</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {(showAddExpense || editingExpense) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-xl animate-in zoom-in-95 duration-300">
            <ExpenseForm 
              tripId={activeTripId!}
              tripOwnerId={activeTrip!.ownerId}
              participants={activeTrip!.participants}
              currentUser={currentUser}
              onSave={handleSaveExpense}
              onCancel={() => {setShowAddExpense(false); setEditingExpense(undefined)}}
              initialData={editingExpense}
            />
          </div>
        </div>
      )}

      {showAddTrip && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300">
          <Card className="w-full max-w-md border-none shadow-2xl bg-white animate-in zoom-in-95 duration-300">
            <form onSubmit={handleAddTrip}>
              <div className="p-6">
                <h3 className="text-2xl font-headline font-bold mb-6">Новая поездка</h3>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="trip-name">Название поездки</Label>
                    <Input id="trip-name" name="name" placeholder="Напр. Поездка #1" required />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="trip-start">Дата начала</Label>
                      <Input id="trip-start" name="start" type="date" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="trip-end">Дата окончания</Label>
                      <Input id="trip-end" name="end" type="date" required />
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-6 bg-muted/20 flex justify-end gap-3 rounded-b-2xl">
                <Button type="button" variant="ghost" onClick={() => setShowAddTrip(false)}>Отмена</Button>
                <Button type="submit" className="bg-primary">Создать</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
