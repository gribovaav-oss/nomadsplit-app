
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
  Share2,
  FileArchive,
  Smartphone,
  Receipt as ReceiptIcon,
  LogIn,
  LogOut,
  Sparkles,
  Download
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
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useFirestore, useCollection, useAuth, handleLogin, handleLogout, handleAddTrip, handleSaveExpense, useFirebaseAuth } from '@/firebase';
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
        description: "Используйте меню 'Добавить на главный экран' в вашем браузере.",
      });
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const tripsQuery = useMemo(() => db ? collection(db, 'trips') : null, [db]);
  const { data: trips = [] } = useCollection<Trip>(tripsQuery);

  const expensesQuery = useMemo(() => {
    if (!db || !activeTripId) return null;
    return query(collection(db, 'trips', activeTripId, 'expenses'), orderBy('date', 'desc'));
  }, [db, activeTripId]);
  const { data: tripExpenses = [] } = useCollection<Expense>(expensesQuery);

  const activeTrip = trips.find((t: Trip) => t.id === activeTripId);
  const filteredExpenses = tripExpenses.filter((e: Expense) => 
    e.description.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const currentUser = useMemo(() => {
    if (authUser) {
      return { id: authUser.uid, name: authUser.displayName || 'Пользователь', email: authUser.email || '' };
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

  const handleExportData = () => {
    const data = {
      timestamp: new Date().toISOString(),
      project: "NomadSplit",
      trips: trips,
      allExpenses: tripExpenses
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nomadsplit-archive.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Архив создан", description: "Данные сохранены в JSON." });
  };

  if (authLoading) return <div className="h-screen flex items-center justify-center font-bold">Загрузка...</div>;

  if (!currentUser) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm space-y-8 text-center">
          <div className="space-y-2">
            <div className="h-20 w-20 bg-primary rounded-[2rem] flex items-center justify-center text-white font-black text-3xl mx-auto shadow-2xl">NS</div>
            <h1 className="text-4xl font-black tracking-tight">NomadSplit</h1>
            <p className="text-muted-foreground font-medium">Умный учет совместных расходов</p>
          </div>
          <Card className="border-none shadow-xl rounded-[2.5rem] p-8 bg-white">
            <Button 
              onClick={() => handleLogin(auth, toast)}
              className="w-full h-16 rounded-2xl bg-primary hover:bg-primary/90 text-white font-black text-lg shadow-xl shadow-primary/20 flex items-center justify-center gap-3"
            >
              <LogIn className="h-6 w-6" /> Войти через Google
            </Button>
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
               <span className="font-black text-sm">NomadSplit</span>
             </div>
            <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => setIsSidebarOpen(false)}>
              <X />
            </Button>
          </div>

          <ScrollArea className="flex-1">
            <div className="space-y-6">
              <div>
                <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-4">ПУТЕШЕСТВИЯ</h2>
                <div className="space-y-1">
                  <button
                    onClick={() => { setActiveTripId(null); setIsSidebarOpen(false); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${activeTripId === null ? 'bg-primary text-white' : 'hover:bg-muted text-muted-foreground'}`}
                  >
                    <MapPin className="h-5 w-5" />
                    <span className="text-sm font-bold">Все поездки</span>
                  </button>
                  {trips.map((trip: Trip) => (
                    <button
                      key={trip.id}
                      onClick={() => { setActiveTripId(trip.id); setIsSidebarOpen(false); }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${activeTripId === trip.id ? 'bg-primary text-white' : 'hover:bg-muted text-muted-foreground'}`}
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
              className="w-full flex items-center gap-3 p-3 bg-muted/40 rounded-2xl text-left"
            >
              <div className="h-10 w-10 rounded-full bg-accent flex items-center justify-center text-white font-black">
                {currentUser.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{currentUser.name}</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase">Настройки</p>
              </div>
              <Download className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full bg-background">
        <header className="h-20 bg-white/80 backdrop-blur-lg border-b flex items-center justify-between px-6 z-40 sticky top-0">
          <div className="flex items-center gap-4">
            {activeTripId ? (
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50" onClick={() => setActiveTripId(null)}>
                <ArrowLeft />
              </Button>
            ) : (
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50" onClick={() => setIsSidebarOpen(true)}>
                <Menu />
              </Button>
            )}
            <div className="flex flex-col">
              <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">
                {activeTripId ? 'Детали' : 'NomadSplit'}
              </span>
              <span className="font-bold text-foreground truncate text-lg">
                {activeTripId ? (activeTrip?.name || 'Загрузка...') : 'Мои поездки'}
              </span>
            </div>
          </div>
          <Button className="bg-primary hover:bg-primary/90 text-white rounded-2xl h-12 px-6" onClick={() => activeTripId ? setShowAddExpense(true) : setShowAddTrip(true)}>
            <Plus className="h-5 w-5 mr-2" />
            <span className="font-bold">{activeTripId ? 'Расход' : 'Поездка'}</span>
          </Button>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto p-6">
            {activeTripId && activeTrip ? (
              <Tabs defaultValue="expenses" className="space-y-6">
                <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border">
                  <h2 className="text-2xl font-black mb-4">{activeTrip.name}</h2>
                  <Badge variant="outline" className="rounded-xl px-3 py-1 bg-primary/5 text-primary border-primary/10 font-bold">
                    <Calendar className="h-3 w-3 mr-1.5" />
                    {activeTrip.startDate} — {activeTrip.endDate}
                  </Badge>
                </div>

                <TabsList className="bg-muted p-1 rounded-2xl h-12 w-full grid grid-cols-2">
                  <TabsTrigger value="expenses" className="rounded-xl font-bold">Расходы</TabsTrigger>
                  <TabsTrigger value="settle" className="rounded-xl font-bold">Расчеты</TabsTrigger>
                </TabsList>

                <TabsContent value="expenses" className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Поиск трат..." 
                      className="pl-11 h-12 rounded-2xl border-none bg-white shadow-sm"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-3">
                    {filteredExpenses.map((expense: Expense) => (
                      <Card key={expense.id} className="border-none shadow-sm hover:shadow-md transition-all rounded-2xl bg-white cursor-pointer" onClick={() => { setEditingExpense(expense); setShowAddExpense(true); }}>
                        <CardContent className="p-4 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-primary/5 flex items-center justify-center text-primary font-black">
                              {expense.description[0].toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-bold text-sm">{expense.description}</h4>
                              <p className="text-[10px] text-muted-foreground font-bold uppercase">{expense.date}</p>
                            </div>
                          </div>
                          <p className="text-lg font-black text-primary">{expense.amount.toLocaleString()} {expense.currency}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="settle">
                  <SettlementDashboard 
                    trip={activeTrip} 
                    expenses={tripExpenses} 
                    onEditExpense={(expense) => { setEditingExpense(expense); setShowAddExpense(true); }}
                  />
                </TabsContent>
              </Tabs>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {trips.map((trip: Trip) => (
                  <Card key={trip.id} className="border-none shadow-sm hover:shadow-xl transition-all rounded-[2rem] bg-white cursor-pointer" onClick={() => setActiveTripId(trip.id)}>
                    <CardContent className="p-6">
                      <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6">
                        <MapPin />
                      </div>
                      <h3 className="text-xl font-black mb-1">{trip.name}</h3>
                      <p className="text-xs text-muted-foreground font-bold uppercase">{trip.startDate} — {trip.endDate}</p>
                    </CardContent>
                  </Card>
                ))}
                <Card 
                  className="border-2 border-dashed border-muted-foreground/20 bg-muted/5 hover:bg-muted/10 transition-all rounded-[2rem] cursor-pointer flex items-center justify-center py-10"
                  onClick={() => setShowAddTrip(true)}
                >
                  <Plus className="h-6 w-6 text-accent" />
                </Card>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      <Dialog open={showProfileSettings} onOpenChange={setShowProfileSettings}>
        <DialogContent className="max-w-sm rounded-[2.5rem] p-8">
          <DialogHeader><DialogTitle className="text-2xl font-black">Настройки</DialogTitle></DialogHeader>
          <div className="space-y-3 py-4">
             <Button onClick={handleExportData} className="w-full h-12 rounded-xl bg-accent hover:bg-accent/90 flex items-center justify-center gap-2 font-bold text-white">
               <FileArchive className="h-4 w-4" /> Скачать JSON архив
             </Button>
             <Button onClick={handleInstallApp} className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 flex items-center justify-center gap-2 font-bold text-white">
               <Smartphone className="h-4 w-4" /> Установить на Android
             </Button>
             <Button variant="destructive" onClick={() => handleLogout(auth, toast, setShowProfileSettings, setActiveTripId)} className="w-full h-12 rounded-xl font-bold">
               <LogOut className="h-4 w-4 mr-2" /> Выйти
             </Button>
          </div>
        </DialogContent>
      </Dialog>

      {(showAddExpense || editingExpense) && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md h-[90vh] sm:h-auto overflow-y-auto rounded-t-[3rem] sm:rounded-[2.5rem] bg-white">
            <ExpenseForm 
              tripId={activeTripId!}
              tripOwnerId={activeTrip?.ownerId || ''}
              participants={activeTrip?.participants || []}
              currentUser={currentUser}
              onSave={onSaveExpenseHandler}
              onCancel={() => { setShowAddExpense(false); setEditingExpense(undefined); }}
              initialData={editingExpense}
            />
          </div>
        </div>
      )}

      {showAddTrip && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
          <Card className="w-full max-w-sm rounded-t-[3rem] sm:rounded-[2.5rem] bg-white border-none shadow-2xl p-8">
            <form onSubmit={(e: any) => handleAddTrip(e, db, currentUser, newTripParticipants, setActiveTripId, setShowAddTrip, setNewTripParticipants, toast)} className="space-y-6">
              <h3 className="text-2xl font-black text-primary">Новая поездка</h3>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Название</Label>
                  <Input name="name" placeholder="Напр. Отпуск на Бали" required className="h-12 rounded-xl border-none bg-muted/20 font-bold" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Начало</Label>
                    <Input name="start" type="date" required className="h-12 rounded-xl border-none bg-muted/20 font-bold text-xs" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Конец</Label>
                    <Input name="end" type="date" required className="h-12 rounded-xl border-none bg-muted/20 font-bold text-xs" />
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowAddTrip(false)} className="flex-1 rounded-xl font-bold">Отмена</Button>
                <Button type="submit" className="flex-1 rounded-xl bg-primary shadow-lg shadow-primary/20 font-black text-white">Создать</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
