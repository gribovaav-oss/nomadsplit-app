'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Plane, 
  ChevronRight, 
  Calendar, 
  Users, 
  Search,
  LayoutDashboard,
  Receipt,
  Menu,
  UserCircle,
  UserPlus,
  Trash2,
  ShieldCheck,
  Settings,
  AlertTriangle,
  X,
  Shield,
  User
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
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const MOCK_CURRENT_USER: Participant = {
  id: 'user-1',
  name: 'Алекс Номад',
  email: 'alex@example.com'
};

const INITIAL_TRIP: Trip = {
  id: 'trip-1',
  name: 'Поездка в Сочи',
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
  const [showEditTrip, setShowEditTrip] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showManageParticipants, setShowManageParticipants] = useState(false);
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
  const [currentUser, setCurrentUser] = useState<Participant | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [editingUserName, setEditingUserName] = useState('');
  const [newTripParticipants, setNewTripParticipants] = useState<Participant[]>([]);
  const [tempPartName, setTempPartName] = useState('');
  const [tempAdminId, setTempAdminId] = useState<string>('');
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
      const user = MOCK_CURRENT_USER;
      setCurrentUser(user);
      saveUser(user);
      setTempAdminId(user.id);
      setEditingUserName(user.name);
    } else {
      setCurrentUser(storedUser);
      setTempAdminId(storedUser.id);
      setEditingUserName(storedUser.name);
    }
  }, []);

  const activeTrip = trips.find(t => t.id === activeTripId);
  const tripExpenses = expenses.filter(e => e.tripId === activeTripId);
  const filteredExpenses = tripExpenses.filter(e => 
    e.description.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const isOwner = activeTrip && currentUser && activeTrip.ownerId === currentUser.id;

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !editingUserName.trim()) return;

    const newName = editingUserName.trim();
    const updatedUser = { ...currentUser, name: newName };
    setCurrentUser(updatedUser);
    saveUser(updatedUser);

    const updatedTrips = trips.map(trip => ({
      ...trip,
      participants: trip.participants.map(p => 
        p.id === currentUser.id ? { ...p, name: newName } : p
      )
    }));
    setTrips(updatedTrips);
    saveTrips(updatedTrips);
    setShowProfileSettings(false);
  };

  const handleAddTrip = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUser) return;

    const formData = new FormData(e.currentTarget);
    const newTrip: Trip = {
      id: Math.random().toString(36).substr(2, 9),
      name: formData.get('name') as string,
      startDate: formData.get('start') as string,
      endDate: formData.get('end') as string,
      participants: [currentUser, ...newTripParticipants],
      ownerId: tempAdminId || currentUser.id
    };
    
    const updated = [...trips, newTrip];
    setTrips(updated);
    saveTrips(updated);
    setActiveTripId(newTrip.id);
    setShowAddTrip(false);
    setNewTripParticipants([]);
    setTempPartName('');
  };

  const addTempParticipant = () => {
    if (!tempPartName.trim()) return;
    const newPart: Participant = {
      id: Math.random().toString(36).substr(2, 9),
      name: tempPartName.trim(),
      email: `${tempPartName.toLowerCase().replace(/\s+/g, '.')}@example.com`
    };
    setNewTripParticipants([...newTripParticipants, newPart]);
    setTempPartName('');
  };

  const removeTempParticipant = (id: string) => {
    setNewTripParticipants(newTripParticipants.filter(p => p.id !== id));
    if (tempAdminId === id && currentUser) {
      setTempAdminId(currentUser.id);
    }
  };

  const handleUpdateTrip = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeTrip) return;
    const formData = new FormData(e.currentTarget);
    const updatedTrip: Trip = {
      ...activeTrip,
      name: formData.get('name') as string,
      startDate: formData.get('start') as string,
      endDate: formData.get('end') as string,
    };
    const updatedTrips = trips.map(t => t.id === activeTrip.id ? updatedTrip : t);
    setTrips(updatedTrips);
    saveTrips(updatedTrips);
    setShowEditTrip(false);
  };

  const handleDeleteTrip = () => {
    if (!activeTripId) return;
    const updatedTrips = trips.filter(t => t.id !== activeTripId);
    const updatedExpenses = expenses.filter(e => e.tripId !== activeTripId);
    
    setTrips(updatedTrips);
    saveTrips(updatedTrips);
    setExpenses(updatedExpenses);
    saveExpenses(updatedExpenses);
    
    if (updatedTrips.length > 0) {
      setActiveTripId(updatedTrips[0].id);
    } else {
      setActiveTripId(null);
    }
    setShowDeleteConfirm(false);
    setShowEditTrip(false);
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
        return { ...t, participants: [...t.participants, newParticipant] };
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
      setEditingUserName(participant.name);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Боковая панель (Мобильное меню) */}
      <aside className={`bg-white border-r transition-all duration-300 z-[100] fixed inset-y-0 left-0 shadow-2xl ${isSidebarOpen ? 'w-full xs:w-72' : 'w-0 -translate-x-full'}`}>
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center">
                <Plane className="text-white h-6 w-6" />
              </div>
              <h1 className="text-xl font-headline font-bold text-primary">NomadSplit</h1>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)}>
              <X className="h-6 w-6" />
            </Button>
          </div>

          <ScrollArea className="flex-1 -mx-2 px-2">
            <div className="space-y-6">
              <div>
                <h2 className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-4">ВАШИ ПОЕЗДКИ</h2>
                <div className="space-y-2">
                  {trips.map(trip => (
                    <button
                      key={trip.id}
                      onClick={() => {
                        setActiveTripId(trip.id);
                        setIsSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all ${activeTripId === trip.id ? 'bg-primary/10 text-primary' : 'hover:bg-muted text-muted-foreground'}`}
                    >
                      <div className={`h-2 w-2 rounded-full ${activeTripId === trip.id ? 'bg-primary' : 'bg-muted-foreground/30'}`} />
                      <span className="text-sm font-bold truncate flex-1 text-left">{trip.name}</span>
                      {trip.ownerId === currentUser.id && <ShieldCheck className="h-4 w-4 text-primary" />}
                    </button>
                  ))}
                  <button 
                    onClick={() => {setShowAddTrip(true); setIsSidebarOpen(false)}}
                    className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-accent hover:bg-accent/10 transition-all font-black text-sm"
                  >
                    <Plus className="h-5 w-5" />
                    Новая поездка
                  </button>
                </div>
              </div>
            </div>
          </ScrollArea>

          <div className="pt-6 border-t mt-auto">
            <button 
              onClick={() => {
                setEditingUserName(currentUser.name);
                setShowProfileSettings(true);
                setIsSidebarOpen(false);
              }}
              className="w-full flex items-center gap-4 p-4 bg-muted/40 rounded-3xl text-left"
            >
              <div className="h-10 w-10 rounded-full bg-accent flex items-center justify-center text-white font-black">
                {currentUser.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black truncate">{currentUser.name}</p>
                <p className="text-[10px] text-muted-foreground truncate uppercase">{currentUser.email}</p>
              </div>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full bg-background relative">
        <header className="h-20 bg-white border-b flex items-center justify-between px-6 shrink-0 z-40 sticky top-0">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50" onClick={() => setIsSidebarOpen(true)}>
              <Menu className="h-6 w-6" />
            </Button>
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Текущая поездка</span>
              <span className="font-bold text-foreground truncate max-w-[140px] xs:max-w-xs">{activeTrip?.name || '...'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-muted rounded-full text-xs font-medium">
              <UserCircle className="h-4 w-4 text-primary" />
              <select 
                className="bg-transparent border-none font-bold text-primary focus:ring-0 cursor-pointer p-0"
                value={currentUser.id}
                onChange={(e) => switchUser(e.target.value)}
              >
                {activeTrip?.participants.map(p => (
                  <option key={p.id} value={p.id}>{p.id === activeTrip.ownerId ? `${p.name} (Админ)` : p.name}</option>
                ))}
              </select>
            </div>
            {activeTrip && (
              <Button className="bg-primary hover:bg-primary/90 text-white shadow-xl shadow-primary/20 rounded-2xl h-12 w-12 sm:w-auto sm:px-4 shrink-0" onClick={() => {setEditingExpense(undefined); setShowAddExpense(true)}}>
                <Plus className="h-6 w-6 sm:mr-2" />
                <span className="hidden sm:inline font-bold">Расход</span>
              </Button>
            )}
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto p-6 md:p-10">
            {activeTrip ? (
              <Tabs defaultValue="expenses" className="space-y-10">
                <div className="flex flex-col gap-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <h2 className="text-3xl font-headline font-black text-foreground">{activeTrip.name}</h2>
                        {isOwner && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-10 w-10 text-muted-foreground hover:text-primary bg-white shadow-sm border rounded-2xl"
                            onClick={() => setShowEditTrip(true)}
                          >
                            <Settings className="h-5 w-5" />
                          </Button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-2xl border shadow-sm font-bold text-muted-foreground">
                          <Calendar className="h-4 w-4 text-primary" />
                          {activeTrip.startDate} — {activeTrip.endDate}
                        </div>
                        <button 
                          onClick={() => setShowManageParticipants(true)}
                          className="flex items-center gap-2 bg-white px-4 py-2 rounded-2xl border shadow-sm hover:bg-muted transition-colors font-bold text-muted-foreground group"
                        >
                          <Users className="h-4 w-4 text-accent" />
                          {activeTrip.participants.length} чел.
                          {isOwner && <Plus className="h-3 w-3" />}
                        </button>
                      </div>
                    </div>
                  </div>
                  <TabsList className="bg-muted p-1.5 rounded-[1.5rem] h-14 w-full grid grid-cols-2">
                    <TabsTrigger value="expenses" className="rounded-[1.2rem] flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-xl font-bold transition-all h-full">
                      <Receipt className="h-5 w-5" /> Расходы
                    </TabsTrigger>
                    <TabsTrigger value="settle" className="rounded-[1.2rem] flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-xl font-bold transition-all h-full">
                      <LayoutDashboard className="h-5 w-5" /> Расчеты
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="expenses" className="space-y-6 m-0 animate-in fade-in duration-300">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                      placeholder="Найти по названию..." 
                      className="pl-12 bg-white border-none shadow-sm h-14 rounded-2xl text-lg"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {filteredExpenses.length === 0 ? (
                      <Card className="border-none shadow-sm py-20 text-center bg-white/50 backdrop-blur-sm rounded-[2.5rem]">
                        <CardContent>
                          <div className="mx-auto h-20 w-20 bg-muted rounded-full flex items-center justify-center mb-6">
                            <Receipt className="h-10 w-10 text-muted-foreground" />
                          </div>
                          <h3 className="text-xl font-black mb-2 font-headline">Расходов пока нет</h3>
                          <p className="text-muted-foreground mb-8">Нажмите «Добавить», чтобы записать первую трату</p>
                          <Button onClick={() => setShowAddExpense(true)} className="bg-accent hover:bg-accent/90 rounded-2xl px-10 h-14 text-lg font-bold shadow-xl shadow-accent/20">Добавить расход</Button>
                        </CardContent>
                      </Card>
                    ) : (
                      filteredExpenses.map(expense => (
                        <Card key={expense.id} className="group border-none shadow-sm hover:shadow-xl transition-all rounded-[2rem] bg-white overflow-hidden active:scale-[0.98]">
                          <CardContent className="p-5 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4 flex-1 min-w-0">
                              <div className="h-14 w-14 rounded-2xl bg-primary/5 flex items-center justify-center text-primary font-black text-2xl shrink-0">
                                {expense.description[0].toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-black text-foreground truncate text-lg">{expense.description}</h4>
                                <p className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                                  <span>{expense.date}</span>
                                  <span>•</span>
                                  <span className="truncate">Оплатил: {activeTrip.participants.find(p => p.id === expense.paidBy)?.name}</span>
                                </p>
                              </div>
                            </div>
                            
                            <div className="text-right shrink-0">
                              <div className="text-xl font-black text-primary leading-tight">{expense.amount.toLocaleString()} {expense.currency}</div>
                              <div className="flex items-center justify-end gap-3 mt-2">
                                {(isOwner || expense.paidBy === currentUser.id) && (
                                  <>
                                    <button onClick={(e) => {e.stopPropagation(); setEditingExpense(expense); setShowAddExpense(true)}} className="h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-accent bg-muted/30 rounded-full"><Settings className="h-4 w-4" /></button>
                                    <button onClick={(e) => {e.stopPropagation(); handleDeleteExpense(expense.id)}} className="h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-destructive bg-muted/30 rounded-full"><Trash2 className="h-4 w-4" /></button>
                                  </>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="settle" className="m-0 animate-in fade-in duration-300">
                  <SettlementDashboard trip={activeTrip} expenses={tripExpenses} />
                </TabsContent>
              </Tabs>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center animate-in zoom-in-95 duration-500">
                <div className="h-32 w-32 bg-primary/10 rounded-full flex items-center justify-center mb-10 shadow-2xl shadow-primary/10">
                  <Plane className="h-16 w-16 text-primary" />
                </div>
                <h2 className="text-4xl font-headline font-black mb-4">Начните учет</h2>
                <p className="text-muted-foreground mb-10 max-w-sm mx-auto text-lg leading-relaxed">Создайте поездку, чтобы удобно делить общие траты с друзьями в путешествии.</p>
                <Button size="lg" onClick={() => setShowAddTrip(true)} className="bg-primary hover:bg-primary/90 rounded-[2rem] px-14 h-16 text-xl font-bold shadow-2xl shadow-primary/30">
                  <Plus className="h-6 w-6 mr-3" /> Новая поездка
                </Button>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      {/* Диалоги и формы (все кнопки кликабельны и увеличены под пальцы) */}
      <Dialog open={showProfileSettings} onOpenChange={setShowProfileSettings}>
        <DialogContent className="max-w-md rounded-[2.5rem] p-8">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-2xl font-headline font-black text-primary">
              <User className="h-6 w-6" />
              Ваш профиль
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateProfile} className="space-y-8 py-4">
            <div className="space-y-3">
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-2">Имя в приложении</Label>
              <Input 
                value={editingUserName} 
                onChange={(e) => setEditingUserName(e.target.value)} 
                required 
                className="h-14 rounded-2xl px-6 text-lg font-bold bg-muted/20"
              />
            </div>
            <div className="space-y-3">
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-2">Email (ID)</Label>
              <Input value={currentUser.email} disabled className="h-14 rounded-2xl px-6 bg-muted/50 opacity-60 font-medium" />
            </div>
            <DialogFooter className="gap-3">
              <Button type="button" variant="ghost" onClick={() => setShowProfileSettings(false)} className="h-14 rounded-2xl flex-1 font-bold">Отмена</Button>
              <Button type="submit" className="bg-primary h-14 rounded-2xl flex-1 font-bold shadow-lg shadow-primary/20">Сохранить</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showManageParticipants} onOpenChange={setShowManageParticipants}>
        <DialogContent className="max-w-md rounded-[2.5rem] p-8">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-2xl font-headline font-black text-accent">
              <Users className="h-6 w-6" />
              Команда
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-8">
            {isOwner ? (
              <form onSubmit={handleAddParticipant} className="space-y-3">
                <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-2">Добавить участника</Label>
                <div className="flex gap-2">
                  <Input 
                    placeholder="Имя друга" 
                    value={newParticipantName}
                    onChange={(e) => setNewParticipantName(e.target.value)}
                    required
                    className="h-14 rounded-2xl px-6 text-lg"
                  />
                  <Button type="submit" className="bg-accent hover:bg-accent/90 h-14 w-14 rounded-2xl shrink-0 p-0 shadow-lg shadow-accent/20">
                    <UserPlus className="h-6 w-6" />
                  </Button>
                </div>
              </form>
            ) : (
              <p className="text-sm text-muted-foreground bg-muted/40 p-5 rounded-2xl font-medium text-center">Только админ может добавлять людей.</p>
            )}

            <div className="space-y-4">
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-2">В поездке ({activeTrip?.participants.length})</Label>
              <ScrollArea className="h-[280px] -mx-2 px-2">
                <div className="space-y-3">
                  {activeTrip?.participants.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-4 bg-muted/20 rounded-[1.5rem] border hover:bg-white transition-all shadow-sm">
                      <div className="flex items-center gap-4 overflow-hidden">
                        <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-white font-black shrink-0 text-sm">
                          {p.name[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-black truncate">
                            {p.name} {p.id === currentUser.id ? '(Вы)' : ''}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate uppercase font-bold">{p.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {p.id === activeTrip.ownerId && <Badge className="bg-primary/10 text-primary border-none text-[8px] font-black uppercase px-2 py-0.5">Админ</Badge>}
                        {isOwner && p.id !== currentUser.id && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-10 w-10 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full"
                            onClick={() => handleRemoveParticipant(p.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button onClick={() => setShowManageParticipants(false)} className="w-full rounded-2xl h-14 font-black shadow-lg">Готово</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditTrip} onOpenChange={setShowEditTrip}>
        <DialogContent className="max-w-md rounded-[2.5rem] p-8">
          <DialogHeader>
            <DialogTitle className="font-headline text-2xl font-black">Настройки поездки</DialogTitle>
          </DialogHeader>
          {activeTrip && (
            <form onSubmit={handleUpdateTrip} className="space-y-6 py-4">
              <div className="space-y-3">
                <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-2">Название путешествия</Label>
                <Input name="name" defaultValue={activeTrip.name} required className="h-14 rounded-2xl px-6 text-lg font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                  <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-2">Начало</Label>
                  <Input name="start" type="date" defaultValue={activeTrip.startDate} required className="h-14 rounded-2xl px-4 font-bold" />
                </div>
                <div className="space-y-3">
                  <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-2">Конец</Label>
                  <Input name="end" type="date" defaultValue={activeTrip.endDate} required className="h-14 rounded-2xl px-4 font-bold" />
                </div>
              </div>
              
              <div className="pt-8 border-t mt-6">
                <div className="bg-destructive/5 p-6 rounded-[2rem] border border-destructive/20 text-center">
                  <Label className="text-destructive font-black flex items-center justify-center gap-2 mb-2 uppercase text-xs tracking-widest">
                    <AlertTriangle className="h-4 w-4" /> Опасная зона
                  </Label>
                  <p className="text-[10px] text-muted-foreground mb-6 font-medium">Удаление поездки приведет к потере всех данных безвозвратно.</p>
                  <Button 
                    type="button" 
                    variant="destructive" 
                    className="w-full h-12 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-destructive/10"
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    Удалить поездку
                  </Button>
                </div>
              </div>

              <DialogFooter className="pt-6 gap-3">
                <Button type="button" variant="ghost" onClick={() => setShowEditTrip(false)} className="h-14 rounded-2xl flex-1 font-bold">Отмена</Button>
                <Button type="submit" className="bg-primary h-14 rounded-2xl flex-1 font-bold shadow-xl shadow-primary/20">Сохранить</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent className="rounded-[2.5rem] p-10 max-w-sm">
          <AlertDialogHeader className="items-center text-center">
            <div className="h-20 w-20 bg-destructive/10 rounded-full flex items-center justify-center mb-6 text-destructive">
              <AlertTriangle className="h-10 w-10" />
            </div>
            <AlertDialogTitle className="text-2xl font-black">Удаляем?</AlertDialogTitle>
            <AlertDialogDescription className="text-lg leading-relaxed font-medium">
              Поездка <strong>{activeTrip?.name}</strong> будет стерта вместе со всеми чеками.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col gap-3 mt-8">
            <AlertDialogAction onClick={handleDeleteTrip} className="bg-destructive hover:bg-destructive/90 rounded-2xl h-14 text-lg font-black w-full">
              Да, удалить
            </AlertDialogAction>
            <AlertDialogCancel className="rounded-2xl h-14 text-lg font-bold w-full border-none bg-muted/50">Отмена</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Полноэкранные формы для мобильного взаимодействия */}
      {(showAddExpense || editingExpense) && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="w-full max-w-2xl animate-in slide-in-from-bottom-1/2 duration-500 h-[95vh] sm:h-auto overflow-y-auto no-scrollbar rounded-t-[3rem] sm:rounded-[3rem] bg-white">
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
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xl animate-in fade-in duration-300">
          <Card className="w-full max-w-xl animate-in slide-in-from-bottom-1/2 duration-500 h-[95vh] sm:h-auto overflow-y-auto no-scrollbar rounded-t-[3rem] sm:rounded-[3rem] bg-white border-none shadow-2xl">
            <form onSubmit={handleAddTrip} className="flex flex-col h-full">
              <div className="p-8 sm:p-10 flex-1">
                <div className="flex items-center justify-between mb-10">
                  <h3 className="text-4xl font-headline font-black text-primary">Новая поездка</h3>
                  <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50" onClick={() => setShowAddTrip(false)}>
                    <X className="h-6 w-6" />
                  </Button>
                </div>
                
                <div className="space-y-10">
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <Label className="text-xs font-black uppercase text-muted-foreground tracking-widest ml-4">Как назовем?</Label>
                      <Input name="name" placeholder="Напр. Отпуск на Бали" required className="h-16 rounded-[1.5rem] text-xl font-bold px-8 shadow-sm border-muted/50 focus:border-primary" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-3">
                        <Label className="text-xs font-black uppercase text-muted-foreground tracking-widest ml-4">Начало</Label>
                        <Input name="start" type="date" required className="h-16 rounded-[1.5rem] px-6 font-bold shadow-sm" />
                      </div>
                      <div className="space-y-3">
                        <Label className="text-xs font-black uppercase text-muted-foreground tracking-widest ml-4">Конец</Label>
                        <Input name="end" type="date" required className="h-16 rounded-[1.5rem] px-6 font-bold shadow-sm" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <Label className="text-xs font-black uppercase text-muted-foreground tracking-widest ml-4">Кто едет с вами?</Label>
                    <div className="flex gap-3">
                      <Input 
                        placeholder="Имя друга" 
                        value={tempPartName}
                        onChange={(e) => setTempPartName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTempParticipant())}
                        className="h-16 rounded-[1.5rem] px-8 text-lg font-bold"
                      />
                      <Button type="button" onClick={addTempParticipant} className="h-16 w-16 rounded-[1.5rem] shrink-0 bg-accent shadow-xl shadow-accent/20">
                        <Plus className="h-8 w-8" />
                      </Button>
                    </div>

                    <ScrollArea className="max-h-[200px] border-2 border-dashed rounded-[2rem] bg-muted/10 p-3">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-primary/20">
                          <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-full bg-primary text-white text-sm flex items-center justify-center font-black shadow-lg">
                              {currentUser.name[0]}
                            </div>
                            <span className="text-base font-black">{currentUser.name} (Вы)</span>
                          </div>
                          <ShieldCheck className="h-6 w-6 text-primary" />
                        </div>

                        {newTripParticipants.map(p => (
                          <div key={p.id} className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border animate-in slide-in-from-right-4 duration-300">
                            <div className="flex items-center gap-4">
                              <div className="h-10 w-10 rounded-full bg-accent text-white text-sm flex items-center justify-center font-black shadow-lg">
                                {p.name[0]}
                              </div>
                              <span className="text-base font-black">{p.name}</span>
                            </div>
                            <Button 
                              type="button" 
                              variant="ghost" 
                              size="icon" 
                              className="h-10 w-10 text-muted-foreground hover:text-destructive bg-muted/20 rounded-full"
                              onClick={() => removeTempParticipant(p.id)}
                            >
                              <X className="h-5 w-5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>

                  <div className="space-y-4">
                    <Label className="text-xs font-black uppercase text-muted-foreground tracking-widest ml-4">Главный администратор</Label>
                    <RadioGroup 
                      value={tempAdminId} 
                      onValueChange={setTempAdminId}
                      className="grid grid-cols-1 xs:grid-cols-2 gap-3"
                    >
                      <div className={`flex items-center space-x-3 p-4 rounded-2xl cursor-pointer border-2 transition-all ${tempAdminId === currentUser.id ? 'bg-primary/5 border-primary shadow-inner' : 'bg-white border-muted'}`}>
                        <RadioGroupItem value={currentUser.id} id={`new-admin-${currentUser.id}`} className="h-5 w-5" />
                        <Label htmlFor={`new-admin-${currentUser.id}`} className="flex-1 cursor-pointer truncate text-sm font-black">{currentUser.name}</Label>
                      </div>
                      {newTripParticipants.map(p => (
                        <div key={p.id} className={`flex items-center space-x-3 p-4 rounded-2xl cursor-pointer border-2 transition-all ${tempAdminId === p.id ? 'bg-primary/5 border-primary shadow-inner' : 'bg-white border-muted'}`}>
                          <RadioGroupItem value={p.id} id={`new-admin-${p.id}`} className="h-5 w-5" />
                          <Label htmlFor={`new-admin-${p.id}`} className="flex-1 cursor-pointer truncate text-sm font-black">{p.name}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                </div>
              </div>

              <div className="p-10 bg-muted/30 flex flex-col xs:flex-row justify-end gap-4 sticky bottom-0">
                <Button type="button" variant="ghost" onClick={() => setShowAddTrip(false)} className="h-16 rounded-[1.5rem] text-xl font-bold order-2 xs:order-1 px-10">Отмена</Button>
                <Button type="submit" className="bg-primary h-16 rounded-[1.5rem] text-xl font-black px-14 shadow-2xl shadow-primary/30 order-1 xs:order-2">Создать</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
