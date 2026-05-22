'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  ChevronRight,
  Calendar, 
  Search,
  Menu,
  X,
  User,
  ArrowLeft,
  MapPin,
  FileArchive,
  Smartphone,
  LogIn,
  LogOut,
  Sparkles,
  Settings,
  Loader2,
  Trash2,
  UserPlus,
  Mail,
  ShieldCheck,
  Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Trip, Expense, Participant } from '@/lib/types';
import { ExpenseForm } from '@/components/ExpenseForm';
import { SettlementDashboard } from '@/components/SettlementDashboard';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { useToast } from "@/hooks/use-toast";
import { 
  useFirestore, 
  useCollection, 
  useAuth, 
  handleLogin, 
  handleLogout, 
  handleAddTrip, 
  handleSaveExpense, 
  handleDeleteTrip,
  useFirebaseAuth,
  handleDeleteExpense
} from '@/firebase';
import { collection, query, orderBy, doc, deleteDoc } from 'firebase/firestore';

export default function NomadSplitApp() {
  const { toast } = useToast();
  const db = useFirestore();
  const auth = useFirebaseAuth();
  const { user: authUser, loading: authLoading } = useAuth();
  
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddTrip, setShowAddTrip] = useState(false);
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [tripToDelete, setTripToDelete] = useState<string | null>(null);
  
  const [newTripParticipants, setNewTripParticipants] = useState<Participant[]>([]);
  const [tempParticipantName, setTempParticipantName] = useState('');
  const [tempParticipantEmail, setTempParticipantEmail] = useState('');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>('');

  const tripsQuery = useMemo(() => db ? collection(db, 'trips') : null, [db]);
  const { data: trips = [] } = useCollection<Trip>(tripsQuery);

  const expensesQuery = useMemo(() => {
    if (!db || !activeTripId) return null;
    return query(collection(db, 'trips', activeTripId, 'expenses'), orderBy('date', 'desc'));
  }, [db, activeTripId]);
  const { data: tripExpenses = [] } = useCollection<Expense>(expensesQuery);

  const activeTrip = useMemo(() => trips.find((t: Trip) => t.id === activeTripId), [trips, activeTripId]);
  
  const currentUser = useMemo(() => {
    if (authUser) {
      const user = { 
        id: authUser.uid, 
        name: authUser.displayName || 'Пользователь', 
        email: authUser.email || '' 
      };
      if (!selectedOwnerId && showAddTrip) setSelectedOwnerId(user.id);
      return user;
    }
    return null;
  }, [authUser, showAddTrip, selectedOwnerId]);

  const onSaveExpenseHandler = (expenseData: Partial<Expense>) => {
    if (!activeTripId || !db) return;
    handleSaveExpense(
      expenseData, 
      db, 
      activeTripId, 
      editingExpense?.id, 
      toast, 
      () => {
        setShowAddExpense(false);
        setEditingExpense(undefined);
      }
    );
  };

  const onDeleteExpenseHandler = (expenseId: string) => {
    if (!activeTripId || !db) return;
    handleDeleteExpense(db, activeTripId, expenseId, toast, () => {
      setShowAddExpense(false);
      setEditingExpense(undefined);
    });
  };

  const confirmDeleteTrip = () => {
    if (!db || !tripToDelete) return;
    handleDeleteTrip(db, tripToDelete, toast, () => {
      if (activeTripId === tripToDelete) setActiveTripId(null);
      setTripToDelete(null);
    });
  };

  const addTempParticipant = () => {
    if (!tempParticipantName.trim()) return;
    const newP: Participant = {
      id: Math.random().toString(36).substr(2, 9),
      name: tempParticipantName.trim(),
      email: tempParticipantEmail.trim()
    };
    setNewTripParticipants([...newTripParticipants, newP]);
    setTempParticipantName('');
    setTempParticipantEmail('');
  };

  const removeTempParticipant = (id: string) => {
    setNewTripParticipants(newTripParticipants.filter(p => p.id !== id));
    if (selectedOwnerId === id) setSelectedOwnerId(currentUser?.id || '');
  };

  const allPossibleAdmins = useMemo(() => {
    if (!currentUser) return [];
    return [currentUser, ...newTripParticipants];
  }, [currentUser, newTripParticipants]);

  if (authLoading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-background gap-4">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
        <p className="font-black text-primary uppercase tracking-widest text-[10px]">Загрузка...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm space-y-8 text-center">
          <div className="space-y-4">
            <div className="h-20 w-20 bg-primary rounded-[2.2rem] flex items-center justify-center text-white font-black text-4xl shadow-2xl shadow-primary/30 mx-auto">NS</div>
            <h1 className="text-4xl font-black tracking-tighter">NomadSplit</h1>
            <p className="text-muted-foreground font-medium">Умный учет совместных расходов в путешествиях</p>
          </div>
          <Card className="border-none shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-[3rem] p-10 bg-white">
            <Button 
              onClick={() => handleLogin(auth, toast)}
              className="w-full h-16 rounded-2xl bg-primary hover:bg-primary/90 text-white font-black shadow-xl shadow-primary/20 text-lg transition-transform active:scale-95"
            >
              <LogIn className="h-6 w-6 mr-3" />
              Войти через Google
            </Button>
            <p className="mt-6 text-[10px] text-muted-foreground font-black uppercase tracking-widest">Безопасная синхронизация через облако</p>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className={`bg-white border-r transition-all duration-300 z-[100] fixed inset-y-0 left-0 shadow-2xl ${isSidebarOpen ? 'w-72' : 'w-0 -translate-x-full'}`}>
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-2">
               <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-white font-black text-xs">NS</div>
               <span className="font-black text-sm tracking-tight">NomadSplit</span>
             </div>
            <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => setIsSidebarOpen(false)}><X /></Button>
          </div>
          <ScrollArea className="flex-1">
            <div className="space-y-1">
              <button
                onClick={() => { setActiveTripId(null); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${activeTripId === null ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'hover:bg-muted text-muted-foreground'}`}
              >
                <MapPin className="h-5 w-5" />
                <span className="text-sm font-bold">Все поездки</span>
              </button>
              {trips.map((trip: Trip) => (
                <button
                  key={trip.id}
                  onClick={() => { setActiveTripId(trip.id); setIsSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${activeTripId === trip.id ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'hover:bg-muted text-muted-foreground'}`}
                >
                  <div className={`h-2 w-2 rounded-full ${activeTripId === trip.id ? 'bg-white' : 'bg-primary/40'}`} />
                  <span className="text-sm font-bold truncate">{trip.name}</span>
                </button>
              ))}
            </div>
          </ScrollArea>
          <div className="pt-6 border-t mt-auto">
            <button 
              onClick={() => { setShowProfileSettings(true); setIsSidebarOpen(false); }}
              className="w-full flex items-center gap-3 p-3 bg-muted/40 rounded-2xl text-left hover:bg-muted/60 transition-colors"
            >
              <div className="h-10 w-10 rounded-full bg-accent flex items-center justify-center text-white font-black shadow-inner shadow-black/10">{currentUser.name[0]}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{currentUser.name}</p>
                <p className="text-[10px] text-muted-foreground font-black uppercase tracking-tight">Настройки профиля</p>
              </div>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full bg-background relative">
        <header className="h-20 bg-white border-b flex items-center justify-between px-6 sticky top-0 safe-top z-10">
          <div className="flex-none flex items-center justify-start w-20">
            {activeTripId ? (
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50 hover:bg-muted" onClick={() => setActiveTripId(null)}><ArrowLeft /></Button>
            ) : (
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50 hover:bg-muted" onClick={() => setIsSidebarOpen(true)}><Menu /></Button>
            )}
          </div>
          
          <div className="flex-1 flex flex-col items-center justify-center min-w-0 px-2 text-center">
            <h1 className="font-bold text-foreground truncate text-lg leading-tight w-full">
              {activeTripId ? activeTrip?.name : 'Мои поездки'}
            </h1>
          </div>

          <div className="flex-none flex items-center justify-end w-20">
            <Button 
              className="bg-primary hover:bg-primary/90 text-white rounded-2xl h-12 w-12 p-0 shadow-lg shadow-primary/20 active:scale-95 transition-transform" 
              onClick={() => activeTripId ? setShowAddExpense(true) : setShowAddTrip(true)}
            >
              <Plus className="h-5 w-5" />
            </Button>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto p-6 pb-24">
            {activeTripId && activeTrip ? (
              <Tabs defaultValue="expenses" className="space-y-6">
                <div className="bg-white p-6 rounded-[2.5rem] shadow-xl shadow-black/[0.03] border border-primary/5">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-2xl font-black text-primary mb-2 leading-tight">{activeTrip.name}</h2>
                      <Badge variant="outline" className="rounded-xl px-4 py-2 bg-primary/5 text-primary border-primary/10 font-bold">
                        <Calendar className="h-3 w-3 mr-2" />
                        {activeTrip.startDate} — {activeTrip.endDate}
                      </Badge>
                    </div>
                    <Badge variant="secondary" className="rounded-lg px-3 py-1 bg-accent/10 text-accent border-accent/20">
                      <ShieldCheck className="h-3 w-3 mr-1.5" />
                      Админ: {activeTrip.participants.find(p => p.id === activeTrip.ownerId)?.name || 'Вы'}
                    </Badge>
                  </div>
                </div>
                <TabsList className="bg-muted/50 p-1.5 rounded-2xl h-16 w-full grid grid-cols-2">
                  <TabsTrigger value="expenses" className="rounded-xl font-bold h-full data-[state=active]:shadow-lg">Траты</TabsTrigger>
                  <TabsTrigger value="settle" className="rounded-xl font-bold h-full data-[state=active]:shadow-lg">Расчеты</TabsTrigger>
                </TabsList>
                <TabsContent value="expenses" className="space-y-4 outline-none">
                  <div className="relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <Input 
                      placeholder="Поиск по тратам..." 
                      className="h-14 rounded-2xl bg-white shadow-xl shadow-black/[0.02] border-none pl-12 pr-6"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-3">
                    {tripExpenses.filter(e => e.description.toLowerCase().includes(searchQuery.toLowerCase())).map(expense => (
                      <Card 
                        key={expense.id} 
                        className="border-none shadow-lg shadow-black/[0.02] rounded-3xl bg-white cursor-pointer active:scale-[0.98] transition-all hover:bg-muted/10" 
                        onClick={() => { setEditingExpense(expense); setShowAddExpense(true); }}
                      >
                        <CardContent className="p-5 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-primary/5 flex items-center justify-center text-primary font-black shadow-inner shadow-primary/5">
                              {expense.description[0].toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-bold text-sm">{expense.description}</h4>
                              <p className="text-[10px] text-muted-foreground font-black uppercase tracking-tight">{expense.date}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-black text-primary leading-none">{expense.amount.toLocaleString()} {expense.currency}</p>
                            <p className="text-[9px] text-muted-foreground font-bold mt-1 uppercase">Оплатил: {activeTrip.participants.find(p => p.id === expense.paidBy)?.name || '?'}</p>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {tripExpenses.length === 0 && (
                      <div className="text-center py-12 space-y-3">
                        <div className="h-16 w-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto">
                          <Plus className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <p className="text-muted-foreground font-bold">Список трат пуст</p>
                      </div>
                    )}
                  </div>
                </TabsContent>
                <TabsContent value="settle" className="outline-none">
                  <SettlementDashboard 
                    trip={activeTrip} 
                    expenses={tripExpenses} 
                    onEditExpense={(expense) => { setEditingExpense(expense); setShowAddExpense(true); }}
                  />
                </TabsContent>
              </Tabs>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {trips.map((trip: Trip) => (
                  <Card key={trip.id} className="border-none shadow-xl shadow-black/[0.03] rounded-[2.5rem] bg-white cursor-pointer active:scale-[0.98] transition-all group overflow-hidden relative" onClick={() => setActiveTripId(trip.id)}>
                    <CardContent className="p-8 relative">
                      <div className="absolute top-0 right-0 p-6 flex gap-2">
                        {trip.ownerId === currentUser.id && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-10 w-10 rounded-xl text-destructive hover:bg-destructive/10 z-20"
                            onClick={(e) => {
                              e.stopPropagation();
                              setTripToDelete(trip.id);
                            }}
                          >
                            <Trash2 className="h-5 w-5" />
                          </Button>
                        )}
                        <ChevronRight className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                      <div className="h-16 w-16 rounded-2xl bg-primary/5 flex items-center justify-center text-primary mb-8 shadow-inner shadow-primary/5 group-hover:bg-primary group-hover:text-white transition-all duration-300">
                        <MapPin className="h-8 w-8" />
                      </div>
                      <h3 className="text-2xl font-black text-primary mb-2 leading-tight group-hover:translate-x-1 transition-transform">{trip.name}</h3>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5" />
                        <span className="text-[10px] font-black uppercase tracking-tighter">{trip.startDate} — {trip.endDate}</span>
                      </div>
                      <div className="mt-4 flex -space-x-2">
                        {trip.participants.slice(0, 4).map((p, i) => (
                          <div key={i} className="h-8 w-8 rounded-full border-2 border-white bg-accent flex items-center justify-center text-[8px] font-black text-white shadow-sm">
                            {p.name[0]}
                          </div>
                        ))}
                        {trip.participants.length > 4 && (
                          <div className="h-8 w-8 rounded-full border-2 border-white bg-muted flex items-center justify-center text-[8px] font-black text-muted-foreground shadow-sm">
                            +{trip.participants.length - 4}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <Card 
                  className="border-2 border-dashed border-primary/20 bg-primary/5 rounded-[2.5rem] cursor-pointer flex flex-col items-center justify-center py-16 group active:scale-[0.98] transition-all hover:bg-primary/[0.08]" 
                  onClick={() => setShowAddTrip(true)}
                >
                  <div className="h-16 w-16 rounded-full bg-white flex items-center justify-center mb-4 shadow-lg shadow-primary/10 group-hover:scale-110 transition-transform">
                    <Plus className="h-8 w-8 text-primary" />
                  </div>
                  <span className="font-black text-primary text-sm uppercase tracking-widest">Новая поездка</span>
                </Card>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      {/* Confirmation Dialog for Deletion */}
      <AlertDialog open={!!tripToDelete} onOpenChange={(open) => !open && setTripToDelete(null)}>
        <AlertDialogContent className="rounded-[2.5rem] p-8 border-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black">Удалить поездку?</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground font-medium">
              Это действие необратимо. Все расходы и данные этой поездки будут навсегда удалены.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 mt-4">
            <AlertDialogCancel className="rounded-2xl h-12 font-bold border-none bg-muted hover:bg-muted/80">Отмена</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDeleteTrip}
              className="rounded-2xl h-12 font-bold bg-destructive text-white hover:bg-destructive/90"
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={showProfileSettings} onOpenChange={setShowProfileSettings}>
        <DialogContent className="max-w-sm rounded-[3rem] p-10 border-none shadow-2xl">
          <DialogHeader><DialogTitle className="text-2xl font-black text-primary mb-6 text-center">Настройки</DialogTitle></DialogHeader>
          <div className="space-y-4">
             <Button onClick={() => {
                const blob = new Blob([JSON.stringify({ trips, expenses: tripExpenses }, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `nomadsplit-archive-${new Date().toISOString().split('T')[0]}.json`;
                link.click();
                toast({ title: "Архив создан", description: "Ваши данные сохранены в файл JSON" });
             }} className="w-full h-14 rounded-2xl bg-accent text-white font-black shadow-lg shadow-accent/20 active:scale-95 transition-transform"><FileArchive className="h-5 w-5 mr-3" /> Скачать JSON архив</Button>
             
             <Button onClick={() => toast({ title: "Установка", description: "Нажмите 'Поделиться' и 'Добавить на экран Домой' в Safari (iOS) или в меню Chrome (Android)" })} className="w-full h-14 rounded-2xl bg-primary text-white font-black shadow-lg shadow-primary/20 active:scale-95 transition-transform"><Smartphone className="h-5 w-5 mr-3" /> Установить на Android</Button>
             
             <Button variant="destructive" onClick={() => handleLogout(auth, toast, setShowProfileSettings, setActiveTripId)} className="w-full h-14 rounded-2xl font-black shadow-lg shadow-destructive/20 active:scale-95 transition-transform"><LogOut className="h-5 w-5 mr-3" /> Выйти из аккаунта</Button>
          </div>
        </DialogContent>
      </Dialog>

      {(showAddExpense || editingExpense) && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-[3rem] sm:rounded-[3rem] p-2 animate-in slide-in-from-bottom duration-300">
            <ExpenseForm 
              tripId={activeTripId!}
              tripOwnerId={activeTrip?.ownerId || ''}
              participants={activeTrip?.participants || []}
              currentUser={currentUser!}
              onSave={onSaveExpenseHandler}
              onCancel={() => { setShowAddExpense(false); setEditingExpense(undefined); }}
              initialData={editingExpense}
            />
          </div>
        </div>
      )}

      {showAddTrip && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto">
          <Card className="w-full max-w-md bg-white rounded-t-[3rem] sm:rounded-[3rem] p-8 animate-in slide-in-from-bottom duration-300 border-none shadow-2xl my-auto">
            <form onSubmit={(e: any) => {
              handleAddTrip(e, db, currentUser, newTripParticipants, selectedOwnerId, setActiveTripId, setShowAddTrip, setNewTripParticipants, toast);
            }} className="space-y-6">
              <h3 className="text-2xl font-black text-primary text-center">Новая поездка</h3>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Название путешествия</Label>
                  <Input name="name" placeholder="Напр. Отпуск на Бали" required className="h-14 rounded-2xl bg-muted/40 border-none font-bold text-base" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Дата начала</Label>
                    <Input name="start" type="date" required className="h-14 rounded-2xl bg-muted/40 border-none font-bold text-sm" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Дата конца</Label>
                    <Input name="end" type="date" required className="h-14 rounded-2xl bg-muted/40 border-none font-bold text-sm" />
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Участники</Label>
                  
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <div className="flex-1 space-y-1">
                        <Input 
                          placeholder="Имя" 
                          value={tempParticipantName} 
                          onChange={(e) => setTempParticipantName(e.target.value)}
                          className="h-12 rounded-xl bg-muted/20 border-none"
                        />
                        <Input 
                          placeholder="Email (необяз.)" 
                          value={tempParticipantEmail} 
                          onChange={(e) => setTempParticipantEmail(e.target.value)}
                          className="h-12 rounded-xl bg-muted/20 border-none"
                        />
                      </div>
                      <Button 
                        type="button" 
                        onClick={addTempParticipant}
                        className="h-auto px-4 bg-primary rounded-xl"
                      >
                        <Plus className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>

                  <div className="max-h-32 overflow-y-auto space-y-2 pr-2">
                    <div className={`flex items-center gap-3 p-3 rounded-xl border ${selectedOwnerId === currentUser.id ? 'bg-primary/10 border-primary' : 'bg-primary/5 border-primary/10'}`}>
                      <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white text-[10px] font-black">
                        {currentUser.name[0]}
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-bold">{currentUser.name} (Вы)</p>
                        <p className="text-[9px] text-muted-foreground font-black uppercase">Админ</p>
                      </div>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="icon" 
                        className={`h-8 w-8 rounded-full ${selectedOwnerId === currentUser.id ? 'text-primary' : 'text-muted-foreground'}`}
                        onClick={() => setSelectedOwnerId(currentUser.id)}
                      >
                        <Check className={`h-4 w-4 ${selectedOwnerId === currentUser.id ? 'opacity-100' : 'opacity-20'}`} />
                      </Button>
                    </div>
                    {newTripParticipants.map((p) => (
                      <div key={p.id} className={`flex items-center gap-3 p-3 rounded-xl border ${selectedOwnerId === p.id ? 'bg-primary/10 border-primary' : 'bg-muted/40 border-transparent'}`}>
                        <div className="h-8 w-8 rounded-full bg-muted-foreground flex items-center justify-center text-white text-[10px] font-black">
                          {p.name[0]}
                        </div>
                        <div className="flex-1">
                          <p className="text-xs font-bold">{p.name}</p>
                          {p.email && <p className="text-[9px] text-muted-foreground">{p.email}</p>}
                        </div>
                        <div className="flex gap-1">
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            className={`h-8 w-8 rounded-full ${selectedOwnerId === p.id ? 'text-primary' : 'text-muted-foreground'}`}
                            onClick={() => setSelectedOwnerId(p.id)}
                          >
                            <Check className={`h-4 w-4 ${selectedOwnerId === p.id ? 'opacity-100' : 'opacity-20'}`} />
                          </Button>
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-destructive"
                            onClick={() => removeTempParticipant(p.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {allPossibleAdmins.length > 0 && (
                    <div className="pt-2">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Назначить админа</Label>
                      <Select value={selectedOwnerId} onValueChange={setSelectedOwnerId}>
                        <SelectTrigger className="h-12 rounded-xl mt-1">
                          <SelectValue placeholder="Выберите админа" />
                        </SelectTrigger>
                        <SelectContent>
                          {allPossibleAdmins.map((p) => (
                            <SelectItem key={p.id} value={p.id}>{p.name} {p.id === currentUser.id ? '(Вы)' : ''}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-4 pt-4 border-t">
                <Button type="button" variant="ghost" onClick={() => setShowAddTrip(false)} className="flex-1 h-14 rounded-2xl font-black">Отмена</Button>
                <Button type="submit" className="flex-1 h-14 rounded-2xl bg-primary text-white font-black shadow-xl shadow-primary/20 active:scale-95 transition-transform">Создать</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}