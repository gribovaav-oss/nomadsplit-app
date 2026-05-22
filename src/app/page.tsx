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
  Download,
  Settings,
  Loader2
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  useFirestore, 
  useCollection, 
  useAuth, 
  handleLogin, 
  handleLogout, 
  handleAddTrip, 
  handleSaveExpense, 
  useFirebaseAuth 
} from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';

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
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [newTripParticipants, setNewTripParticipants] = useState<Participant[]>([]);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // PWA установка
  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) {
      toast({
        title: "Установка",
        description: "Используйте меню 'Добавить на главный экран' в вашем браузере Chrome.",
      });
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  // Загрузка поездок
  const tripsQuery = useMemo(() => db ? collection(db, 'trips') : null, [db]);
  const { data: trips = [] } = useCollection<Trip>(tripsQuery);

  // Загрузка трат для активной поездки
  const expensesQuery = useMemo(() => {
    if (!db || !activeTripId) return null;
    return query(collection(db, 'trips', activeTripId, 'expenses'), orderBy('date', 'desc'));
  }, [db, activeTripId]);
  const { data: tripExpenses = [] } = useCollection<Expense>(expensesQuery);

  const activeTrip = useMemo(() => trips.find((t: Trip) => t.id === activeTripId), [trips, activeTripId]);
  
  const currentUser = useMemo(() => {
    if (authUser) {
      return { 
        id: authUser.uid, 
        name: authUser.displayName || 'Пользователь', 
        email: authUser.email || '' 
      };
    }
    return null;
  }, [authUser]);

  const onSaveExpenseHandler = async (expenseData: Partial<Expense>) => {
    if (!activeTripId) return;
    await handleSaveExpense(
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

  const handleLoginClick = async () => {
    setIsLoggingIn(true);
    try {
      await handleLogin(auth, toast);
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (authLoading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-background gap-4">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
        <p className="font-black text-primary uppercase tracking-widest text-xs">Загрузка профиля...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm space-y-8 text-center animate-in fade-in zoom-in duration-700">
          <div className="space-y-4">
            <div className="h-24 w-24 bg-primary rounded-[2.5rem] flex items-center justify-center text-white font-black text-4xl mx-auto shadow-2xl shadow-primary/30">NS</div>
            <div className="space-y-1">
              <h1 className="text-4xl font-black tracking-tight">NomadSplit</h1>
              <p className="text-muted-foreground font-medium">Ваш умный попутчик в мире финансов</p>
            </div>
          </div>
          
          <Card className="border-none shadow-3xl rounded-[3rem] p-10 bg-white">
            <Button 
              onClick={handleLoginClick}
              disabled={isLoggingIn}
              className="w-full h-16 rounded-2xl bg-primary hover:bg-primary/90 text-white font-black text-lg shadow-xl shadow-primary/20 flex items-center justify-center gap-3 transition-all active:scale-95"
            >
              {isLoggingIn ? <Loader2 className="h-6 w-6 animate-spin" /> : <LogIn className="h-6 w-6" />}
              {isLoggingIn ? 'Вход...' : 'Войти через Google'}
            </Button>
            <div className="mt-8 space-y-2">
              <div className="flex items-center justify-center gap-2 opacity-50">
                <div className="h-1 w-1 bg-muted-foreground rounded-full"></div>
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Безопасная авторизация</p>
                <div className="h-1 w-1 bg-muted-foreground rounded-full"></div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className={`bg-white border-r transition-all duration-300 z-[100] fixed inset-y-0 left-0 shadow-2xl ${isSidebarOpen ? 'w-72' : 'w-0 -translate-x-full'}`}>
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-2">
               <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-white font-black text-xs">NS</div>
               <span className="font-black text-sm tracking-tight">NomadSplit</span>
             </div>
            <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => setIsSidebarOpen(false)}>
              <X />
            </Button>
          </div>

          <ScrollArea className="flex-1">
            <div className="space-y-6">
              <div>
                <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-4 ml-2">ПУТЕШЕСТВИЯ</h2>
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
              </div>
            </div>
          </ScrollArea>

          <div className="pt-6 border-t mt-auto">
            <button 
              onClick={() => { setShowProfileSettings(true); setIsSidebarOpen(false); }}
              className="w-full flex items-center gap-3 p-3 bg-muted/40 rounded-2xl text-left active:scale-95 transition-transform"
            >
              <div className="h-10 w-10 rounded-full bg-accent flex items-center justify-center text-white font-black text-sm shadow-md">
                {currentUser.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{currentUser.name}</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase">Настройки</p>
              </div>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full bg-background relative">
        <header className="h-20 bg-white/90 backdrop-blur-xl border-b flex items-center justify-between px-6 z-40 sticky top-0 safe-top">
          <div className="flex items-center gap-4">
            {activeTripId ? (
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50 transition-transform active:scale-90" onClick={() => setActiveTripId(null)}>
                <ArrowLeft />
              </Button>
            ) : (
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50 transition-transform active:scale-90" onClick={() => setIsSidebarOpen(true)}>
                <Menu />
              </Button>
            )}
            <div className="flex flex-col min-w-0">
              <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">
                {activeTripId ? 'ДЕТАЛИ ПОЕЗДКИ' : 'NOMADSPLIT'}
              </span>
              <span className="font-bold text-foreground truncate text-lg">
                {activeTripId ? (activeTrip?.name || 'Загрузка...') : 'Мои поездки'}
              </span>
            </div>
          </div>
          <Button 
            className="bg-primary hover:bg-primary/90 text-white rounded-2xl h-12 px-6 shadow-lg shadow-primary/20 transition-transform active:scale-95" 
            onClick={() => activeTripId ? setShowAddExpense(true) : setShowAddTrip(true)}
          >
            <Plus className="h-5 w-5 mr-2" />
            <span className="font-bold">{activeTripId ? 'Расход' : 'Поездка'}</span>
          </Button>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto p-6 space-y-6">
            {activeTripId && activeTrip ? (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <Tabs defaultValue="expenses" className="space-y-6">
                  <div className="bg-white p-6 rounded-[2.5rem] shadow-xl shadow-primary/5 border border-primary/5">
                    <h2 className="text-2xl font-black mb-4 text-primary">{activeTrip.name}</h2>
                    <Badge variant="outline" className="rounded-xl px-4 py-2 bg-primary/5 text-primary border-primary/10 font-bold text-xs">
                      <Calendar className="h-3 w-3 mr-2" />
                      {activeTrip.startDate} — {activeTrip.endDate}
                    </Badge>
                  </div>

                  <TabsList className="bg-muted/50 p-1.5 rounded-2xl h-14 w-full grid grid-cols-2 shadow-inner">
                    <TabsTrigger value="expenses" className="rounded-xl font-bold data-[state=active]:bg-white data-[state=active]:shadow-lg text-sm">Траты</TabsTrigger>
                    <TabsTrigger value="settle" className="rounded-xl font-bold data-[state=active]:bg-white data-[state=active]:shadow-lg text-sm">Расчеты</TabsTrigger>
                  </TabsList>

                  <TabsContent value="expenses" className="space-y-4 outline-none">
                    <div className="relative group">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input 
                        placeholder="Поиск трат..." 
                        className="pl-11 h-14 rounded-2xl border-none bg-white shadow-xl shadow-primary/5 font-medium"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <div className="grid gap-3">
                      {tripExpenses.filter((e: Expense) => e.description.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 ? (
                        <div className="text-center py-20 bg-white rounded-[2.5rem] border border-dashed">
                           <Sparkles className="h-12 w-12 text-muted/30 mx-auto mb-4" />
                           <p className="text-muted-foreground font-bold">Трат пока нет</p>
                        </div>
                      ) : (
                        tripExpenses
                          .filter((e: Expense) => e.description.toLowerCase().includes(searchQuery.toLowerCase()))
                          .map((expense: Expense) => (
                            <Card key={expense.id} className="border-none shadow-xl shadow-primary/5 hover:shadow-primary/10 transition-all rounded-3xl bg-white cursor-pointer active:scale-98" onClick={() => { setEditingExpense(expense); setShowAddExpense(true); }}>
                              <CardContent className="p-5 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="h-14 w-14 rounded-2xl bg-primary/5 flex items-center justify-center text-primary font-black text-xl shadow-inner">
                                    {expense.description[0].toUpperCase()}
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-base">{expense.description}</h4>
                                    <p className="text-[10px] text-muted-foreground font-black uppercase tracking-tighter">{expense.date}</p>
                                  </div>
                                </div>
                                <p className="text-xl font-black text-primary">{expense.amount.toLocaleString()} {expense.currency}</p>
                              </CardContent>
                            </Card>
                          ))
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
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {trips.length === 0 && (
                   <div className="col-span-full py-20 text-center space-y-4">
                      <div className="h-20 w-20 bg-muted/20 rounded-full flex items-center justify-center mx-auto">
                        <MapPin className="h-10 w-10 text-muted-foreground/30" />
                      </div>
                      <p className="font-bold text-muted-foreground">У вас пока нет активных поездок</p>
                   </div>
                )}
                {trips.map((trip: Trip) => (
                  <Card key={trip.id} className="border-none shadow-xl shadow-primary/5 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 rounded-[2.5rem] bg-white cursor-pointer group" onClick={() => setActiveTripId(trip.id)}>
                    <CardContent className="p-8">
                      <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-8 group-hover:scale-110 transition-transform">
                        <MapPin className="h-7 w-7" />
                      </div>
                      <h3 className="text-2xl font-black mb-2 text-primary">{trip.name}</h3>
                      <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">{trip.startDate} — {trip.endDate}</p>
                    </CardContent>
                  </Card>
                ))}
                <Card 
                  className="border-2 border-dashed border-primary/20 bg-primary/5 hover:bg-primary/10 transition-all rounded-[2.5rem] cursor-pointer flex flex-col items-center justify-center py-12 group"
                  onClick={() => setShowAddTrip(true)}
                >
                  <Plus className="h-10 w-10 text-primary mb-2 group-hover:rotate-90 transition-transform" />
                  <span className="font-black text-primary text-sm uppercase">Новая поездка</span>
                </Card>
              </div>
            )}
          </div>
          <div className="h-20" />
        </ScrollArea>
      </main>

      {/* Settings Modal */}
      <Dialog open={showProfileSettings} onOpenChange={setShowProfileSettings}>
        <DialogContent className="max-w-sm rounded-[3rem] p-10 border-none shadow-3xl">
          <DialogHeader><DialogTitle className="text-3xl font-black text-primary mb-6">Настройки</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
             <Button onClick={() => {
                const data = { trips, allExpenses: tripExpenses };
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `nomadsplit-backup.json`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                toast({ title: "Архив создан" });
             }} className="w-full h-16 rounded-2xl bg-accent hover:bg-accent/90 flex items-center justify-center gap-3 font-black text-white shadow-xl shadow-accent/20 transition-transform active:scale-95">
               <FileArchive className="h-6 w-6" /> Скачать JSON архив
             </Button>
             <Button onClick={handleInstallApp} className="w-full h-16 rounded-2xl bg-primary hover:bg-primary/90 flex items-center justify-center gap-3 font-black text-white shadow-xl shadow-primary/20 transition-transform active:scale-95">
               <Smartphone className="h-6 w-6" /> Установить на Android
             </Button>
             <div className="pt-6 border-t mt-6">
                <Button variant="destructive" onClick={() => handleLogout(auth, toast, setShowProfileSettings, setActiveTripId)} className="w-full h-16 rounded-2xl font-black shadow-xl shadow-destructive/20 transition-transform active:scale-95">
                  <LogOut className="h-6 w-6 mr-3" /> Выйти из аккаунта
                </Button>
             </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Expense Form Modal */}
      {(showAddExpense || editingExpense) && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-md h-[92vh] sm:h-auto overflow-y-auto rounded-t-[4rem] sm:rounded-[3rem] bg-white shadow-3xl transform animate-in slide-in-from-bottom-20 duration-500">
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

      {/* Add Trip Modal */}
      {showAddTrip && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-300">
          <Card className="w-full max-w-sm rounded-t-[4rem] sm:rounded-[3rem] bg-white border-none shadow-3xl p-10 transform animate-in slide-in-from-bottom-20 duration-500">
            <form onSubmit={(e: any) => handleAddTrip(e, db, currentUser, newTripParticipants, setActiveTripId, setShowAddTrip, setNewTripParticipants, toast)} className="space-y-8">
              <h3 className="text-3xl font-black text-primary">Новая поездка</h3>
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground ml-2 tracking-widest">Название</Label>
                  <Input name="name" placeholder="Напр. Отпуск на Пхукете" required className="h-14 rounded-2xl border-none bg-muted/30 font-bold px-6 text-base" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground ml-2 tracking-widest">Начало</Label>
                    <Input name="start" type="date" required className="h-14 rounded-2xl border-none bg-muted/30 font-bold px-4 text-xs" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground ml-2 tracking-widest">Конец</Label>
                    <Input name="end" type="date" required className="h-14 rounded-2xl border-none bg-muted/30 font-bold px-4 text-xs" />
                  </div>
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <Button type="button" variant="ghost" onClick={() => setShowAddTrip(false)} className="flex-1 h-14 rounded-2xl font-black text-sm transition-transform active:scale-95">Отмена</Button>
                <Button type="submit" className="flex-1 h-14 rounded-2xl bg-primary shadow-xl shadow-primary/20 font-black text-white transition-transform active:scale-95">Создать</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
