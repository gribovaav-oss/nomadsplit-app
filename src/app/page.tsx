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
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Состояния для профиля
  const [editingUserName, setEditingUserName] = useState('');

  // Состояния для формы создания поездки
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
      {/* Боковая панель */}
      <aside className={`bg-white border-r transition-all duration-300 z-50 fixed inset-y-0 lg:relative ${isSidebarOpen ? 'w-72 translate-x-0' : 'w-0 -translate-x-full lg:w-20 lg:translate-x-0'}`}>
        <div className="flex flex-col h-full p-4">
          <div className="flex items-center gap-3 mb-8 px-2 overflow-hidden">
            <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Plane className="text-white h-6 w-6" />
            </div>
            {isSidebarOpen && <h1 className="text-xl font-headline font-bold text-primary tracking-tight">NomadSplit</h1>}
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto no-scrollbar">
            <div>
              {isSidebarOpen && <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest px-2 mb-3">ВАШИ ПОЕЗДКИ</h2>}
              <div className="space-y-1">
                {trips.map(trip => (
                  <button
                    key={trip.id}
                    onClick={() => {
                      setActiveTripId(trip.id);
                      if (window.innerWidth < 1024) setIsSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${activeTripId === trip.id ? 'bg-primary/10 text-primary shadow-sm' : 'hover:bg-muted text-muted-foreground'}`}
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
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-accent hover:bg-accent/10 transition-all font-semibold"
                >
                  <Plus className="h-5 w-5 shrink-0" />
                  {isSidebarOpen && <span className="text-sm">Новая поездка</span>}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t">
            <button 
              onClick={() => {
                setEditingUserName(currentUser.name);
                setShowProfileSettings(true);
              }}
              className="w-full flex items-center gap-3 px-3 py-3 mb-2 bg-muted/40 hover:bg-muted/60 transition-colors rounded-xl text-left group"
            >
              <div className="h-8 w-8 rounded-full bg-accent flex items-center justify-center text-white shrink-0 font-bold">
                {currentUser.name[0]}
              </div>
              {isSidebarOpen && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate flex items-center justify-between">
                    {currentUser.name}
                    <Settings className="h-3 w-3 text-muted-foreground opacity-60 group-hover:opacity-100 transition-opacity" />
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate uppercase">{currentUser.email}</p>
                </div>
              )}
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full relative overflow-hidden">
        <header className="h-16 border-b bg-white flex items-center justify-between px-6 shrink-0 z-10 shadow-sm">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
              <Menu className="h-5 w-5" />
            </Button>
            <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground">
              <span>Поездки</span>
              <ChevronRight className="h-4 w-4" />
              <span className="font-bold text-foreground truncate max-w-[200px]">{activeTrip?.name || 'Загрузка...'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-muted rounded-full text-xs font-medium">
              <UserCircle className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">Я как:</span>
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
              <Button className="bg-primary hover:bg-primary/90 text-white shadow-lg rounded-xl h-10 px-4" onClick={() => {setEditingExpense(undefined); setShowAddExpense(true)}}>
                <Plus className="h-4 w-4 mr-2" /> <span className="hidden xs:inline">Добавить</span> расход
              </Button>
            )}
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-6xl mx-auto p-4 md:p-8">
            {activeTrip ? (
              <Tabs defaultValue="expenses" className="space-y-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="text-3xl font-headline font-bold text-foreground">{activeTrip.name}</h2>
                      {isOwner && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-muted-foreground hover:text-primary rounded-full"
                          onClick={() => setShowEditTrip(true)}
                        >
                          <Settings className="h-5 w-5" />
                        </Button>
                      )}
                    </div>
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
                  <TabsList className="bg-muted p-1 rounded-xl h-12 w-full md:w-auto">
                    <TabsTrigger value="expenses" className="rounded-lg px-6 flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all">
                      <Receipt className="h-4 w-4" /> Расходы
                    </TabsTrigger>
                    <TabsTrigger value="settle" className="rounded-lg px-6 flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all">
                      <LayoutDashboard className="h-4 w-4" /> Расчеты
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="expenses" className="space-y-6 m-0 animate-in fade-in duration-300">
                  <div className="flex items-center gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Поиск по названию..." 
                        className="pl-10 bg-white border-none shadow-sm h-12 rounded-xl"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {filteredExpenses.length === 0 ? (
                      <Card className="border-none shadow-sm py-20 text-center bg-white/50 backdrop-blur-sm rounded-3xl">
                        <CardContent>
                          <div className="mx-auto h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
                            <Receipt className="h-8 w-8 text-muted-foreground" />
                          </div>
                          <h3 className="text-lg font-bold mb-2 font-headline">Ничего не найдено</h3>
                          <p className="text-muted-foreground mb-6">Попробуйте изменить поисковый запрос или добавьте новый расход</p>
                          <Button onClick={() => setShowAddExpense(true)} className="bg-accent hover:bg-accent/90 rounded-xl px-8">Добавить расход</Button>
                        </CardContent>
                      </Card>
                    ) : (
                      filteredExpenses.map(expense => (
                        <Card key={expense.id} className="group border-none shadow-sm hover:shadow-md transition-all rounded-2xl bg-white overflow-hidden">
                          <CardContent className="p-4 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4 flex-1">
                              <div className="h-12 w-12 rounded-xl bg-primary/5 flex items-center justify-center text-primary font-black text-xl">
                                {expense.description[0].toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-bold text-foreground truncate">{expense.description}</h4>
                                <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 mt-0.5">
                                  <span>{expense.date}</span>
                                  <span className="hidden xs:inline">•</span>
                                  <span className="truncate">Оплатил: {activeTrip.participants.find(p => p.id === expense.paidBy)?.name}</span>
                                </p>
                              </div>
                            </div>
                            
                            <div className="text-right flex items-center gap-4 md:gap-8">
                              <div className="hidden lg:block">
                                <p className="text-[10px] font-bold text-muted-foreground mb-1 uppercase tracking-tighter">Разделено с</p>
                                <div className="flex -space-x-2">
                                  {expense.splitWith.map(pid => (
                                    <div key={pid} className="h-6 w-6 rounded-full border-2 border-white bg-secondary flex items-center justify-center text-[10px] font-black" title={activeTrip.participants.find(p => p.id === pid)?.name}>
                                      {activeTrip.participants.find(p => p.id === pid)?.name[0] || '?'}
                                    </div>
                                  ))}
                                </div>
                              </div>
                              <div className="shrink-0">
                                <div className="text-lg font-black text-primary leading-tight">{expense.amount.toLocaleString()} {expense.currency}</div>
                                <div className="flex items-center justify-end gap-3 mt-1 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                                  {(isOwner || expense.paidBy === currentUser.id) && (
                                    <>
                                      <button onClick={() => {setEditingExpense(expense); setShowAddExpense(true)}} className="text-xs text-muted-foreground hover:text-accent font-bold uppercase tracking-tighter">Ред.</button>
                                      <button onClick={() => handleDeleteExpense(expense.id)} className="text-xs text-muted-foreground hover:text-destructive font-bold uppercase tracking-tighter">Удалить</button>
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

                <TabsContent value="settle" className="m-0 animate-in fade-in duration-300">
                  <SettlementDashboard trip={activeTrip} expenses={tripExpenses} />
                </TabsContent>
              </Tabs>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="h-24 w-24 bg-primary/10 rounded-full flex items-center justify-center mb-8 animate-bounce">
                  <Plane className="h-12 w-12 text-primary" />
                </div>
                <h2 className="text-3xl font-headline font-bold mb-3">Ваши путешествия начинаются здесь</h2>
                <p className="text-muted-foreground mb-8 max-w-md mx-auto">Создайте свою первую поездку, чтобы удобно учитывать общие расходы с друзьями и коллегами.</p>
                <Button size="lg" onClick={() => setShowAddTrip(true)} className="bg-primary hover:bg-primary/90 rounded-2xl px-12 h-14 text-lg shadow-xl shadow-primary/20">
                  <Plus className="h-5 w-5 mr-2" /> Начать приключение
                </Button>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      {/* Диалоги (все кнопки внутри них кликабельны) */}
      <Dialog open={showProfileSettings} onOpenChange={setShowProfileSettings}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-headline">
              <User className="h-5 w-5 text-primary" />
              Настройки профиля
            </DialogTitle>
            <DialogDescription>Измените данные вашего аккаунта.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateProfile} className="space-y-6 py-4">
            <div className="space-y-2">
              <Label htmlFor="profile-name" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Ваше имя</Label>
              <Input 
                id="profile-name" 
                value={editingUserName} 
                onChange={(e) => setEditingUserName(e.target.value)} 
                required 
                className="h-12 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-email" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Электронная почта</Label>
              <Input id="profile-email" value={currentUser.email} disabled className="bg-muted/50 h-12 rounded-xl" />
              <p className="text-[10px] text-muted-foreground">Email нельзя изменить в этой версии приложения.</p>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="ghost" onClick={() => setShowProfileSettings(false)} className="rounded-xl">Отмена</Button>
              <Button type="submit" className="bg-primary rounded-xl px-8">Сохранить</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showManageParticipants} onOpenChange={setShowManageParticipants}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-headline">
              <Users className="h-5 w-5 text-primary" />
              Участники поездки
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {isOwner ? (
              <form onSubmit={handleAddParticipant} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="part-name" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Добавить нового друга</Label>
                  <div className="flex gap-2">
                    <Input 
                      id="part-name" 
                      placeholder="Имя" 
                      value={newParticipantName}
                      onChange={(e) => setNewParticipantName(e.target.value)}
                      required
                      className="h-12 rounded-xl"
                    />
                    <Button type="submit" className="bg-accent hover:bg-accent/90 h-12 rounded-xl shrink-0 px-6">
                      <UserPlus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </form>
            ) : (
              <p className="text-sm text-muted-foreground bg-muted/50 p-4 rounded-xl italic">Только администратор может добавлять новых участников.</p>
            )}

            <div className="space-y-3">
              <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Текущий состав</Label>
              <ScrollArea className="h-[250px] pr-4">
                <div className="space-y-2">
                  {activeTrip?.participants.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-2xl hover:bg-muted/50 transition-colors border">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black shrink-0">
                          {p.name[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">
                            {p.name} {p.id === currentUser.id ? '(Вы)' : ''}
                            {p.id === activeTrip.ownerId && <Badge variant="secondary" className="ml-2 bg-primary/10 text-primary border-none text-[8px] font-black uppercase">Админ</Badge>}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate uppercase">{p.email}</p>
                        </div>
                      </div>
                      {isOwner && p.id !== currentUser.id && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full"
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
            <Button onClick={() => setShowManageParticipants(false)} className="w-full rounded-xl h-12 mt-2">Закрыть</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditTrip} onOpenChange={setShowEditTrip}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-headline text-xl">Настройки поездки</DialogTitle>
            <DialogDescription>Отредактируйте основную информацию о путешествии.</DialogDescription>
          </DialogHeader>
          {activeTrip && (
            <form onSubmit={handleUpdateTrip} className="space-y-6 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-trip-name" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Название</Label>
                <Input id="edit-trip-name" name="name" defaultValue={activeTrip.name} required className="h-12 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-trip-start" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Начало</Label>
                  <Input id="edit-trip-start" name="start" type="date" defaultValue={activeTrip.startDate} required className="h-12 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-trip-end" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Конец</Label>
                  <Input id="edit-trip-end" name="end" type="date" defaultValue={activeTrip.endDate} required className="h-12 rounded-xl" />
                </div>
              </div>
              
              <div className="pt-6 border-t mt-4">
                <div className="bg-destructive/5 p-4 rounded-2xl border border-destructive/10">
                  <Label className="text-destructive font-bold flex items-center gap-2 mb-1 uppercase text-xs tracking-tighter">
                    <AlertTriangle className="h-3 w-3" /> Опасная зона
                  </Label>
                  <p className="text-[10px] text-muted-foreground mb-4">Удаление поездки приведет к полной потере всех расходов участников.</p>
                  <Button 
                    type="button" 
                    variant="destructive" 
                    className="w-full rounded-xl font-bold uppercase tracking-widest text-[10px]"
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    Удалить поездку навсегда
                  </Button>
                </div>
              </div>

              <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={() => setShowEditTrip(false)} className="rounded-xl">Отмена</Button>
                <Button type="submit" className="bg-primary rounded-xl px-8">Сохранить</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Подтверждаете удаление?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Это действие необратимо. Поездка <strong>{activeTrip?.name}</strong> и все связанные с ней траты будут удалены.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex gap-2">
            <AlertDialogCancel className="rounded-xl flex-1">Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTrip} className="bg-destructive hover:bg-destructive/90 rounded-xl flex-1">
              Да, удалить всё
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Формы во весь экран для мобилок (все кнопки кликабельны) */}
      {(showAddExpense || editingExpense) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
          <Card className="w-full max-w-lg border-none shadow-2xl bg-white animate-in zoom-in-95 duration-300 overflow-hidden rounded-[2.5rem]">
            <form onSubmit={handleAddTrip}>
              <div className="p-8">
                <h3 className="text-3xl font-headline font-bold mb-8 text-primary">Новая поездка</h3>
                
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="trip-name" className="text-xs font-black uppercase text-muted-foreground tracking-widest">Название</Label>
                      <Input id="trip-name" name="name" placeholder="Напр. Зимние каникулы" required className="h-14 rounded-2xl text-lg px-6" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="trip-start" className="text-xs font-black uppercase text-muted-foreground tracking-widest">Дата начала</Label>
                        <Input id="trip-start" name="start" type="date" required className="h-14 rounded-2xl px-4" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="trip-end" className="text-xs font-black uppercase text-muted-foreground tracking-widest">Дата конца</Label>
                        <Input id="trip-end" name="end" type="date" required className="h-14 rounded-2xl px-4" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <Label className="text-xs font-black uppercase text-muted-foreground tracking-widest">Кто с вами?</Label>
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Имя друга" 
                        value={tempPartName}
                        onChange={(e) => setTempPartName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTempParticipant())}
                        className="h-14 rounded-2xl px-6"
                      />
                      <Button type="button" variant="secondary" onClick={addTempParticipant} className="h-14 rounded-2xl px-6">
                        <Plus className="h-5 w-5" />
                      </Button>
                    </div>

                    <ScrollArea className="max-h-[140px] border rounded-2xl bg-muted/20 p-2">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between p-3 bg-white rounded-xl shadow-sm border">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-primary text-white text-xs flex items-center justify-center font-black">
                              {currentUser.name[0]}
                            </div>
                            <span className="text-sm font-bold">{currentUser.name} (Вы)</span>
                          </div>
                          <Shield className="h-4 w-4 text-primary" />
                        </div>

                        {newTripParticipants.map(p => (
                          <div key={p.id} className="flex items-center justify-between p-3 bg-white rounded-xl shadow-sm border animate-in slide-in-from-right-2">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-accent text-white text-xs flex items-center justify-center font-black">
                                {p.name[0]}
                              </div>
                              <span className="text-sm font-bold">{p.name}</span>
                            </div>
                            <Button 
                              type="button" 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={() => removeTempParticipant(p.id)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-xs font-black uppercase text-muted-foreground tracking-widest">Администратор (права контроля)</Label>
                    <RadioGroup 
                      value={tempAdminId} 
                      onValueChange={setTempAdminId}
                      className="grid grid-cols-2 gap-2"
                    >
                      <div className="flex items-center space-x-2 border p-3 rounded-2xl cursor-pointer hover:bg-muted/30 transition-colors bg-white">
                        <RadioGroupItem value={currentUser.id} id={`new-admin-${currentUser.id}`} />
                        <Label htmlFor={`new-admin-${currentUser.id}`} className="flex-1 cursor-pointer truncate text-sm font-bold">{currentUser.name}</Label>
                      </div>
                      {newTripParticipants.map(p => (
                        <div key={p.id} className="flex items-center space-x-2 border p-3 rounded-2xl cursor-pointer hover:bg-muted/30 transition-colors bg-white">
                          <RadioGroupItem value={p.id} id={`new-admin-${p.id}`} />
                          <Label htmlFor={`new-admin-${p.id}`} className="flex-1 cursor-pointer truncate text-sm font-bold">{p.name}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                </div>
              </div>

              <div className="p-8 bg-muted/20 flex flex-col xs:flex-row justify-end gap-3">
                <Button type="button" variant="ghost" onClick={() => { setShowAddTrip(false); setNewTripParticipants([]); setTempPartName(''); }} className="h-14 rounded-2xl text-lg font-bold order-2 xs:order-1">Отмена</Button>
                <Button type="submit" className="bg-primary h-14 rounded-2xl text-lg font-bold px-12 shadow-xl shadow-primary/20 order-1 xs:order-2">Создать поездку</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
