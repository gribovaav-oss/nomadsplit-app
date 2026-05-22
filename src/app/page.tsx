
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  Calendar, 
  Search,
  Menu,
  X,
  ArrowLeft,
  MapPin,
  FileArchive,
  LogOut,
  Settings,
  Trash2,
  LogIn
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
  updateTrip,
} from '@/firebase';
import { collection, query, orderBy, doc, deleteDoc } from 'firebase/firestore';
import { cn } from '@/lib/utils';

export default function NomadSplitApp() {
  const { toast } = useToast();
  const db = useFirestore();
  const auth = useFirebaseAuth();
  const { user: authUser, loading: authLoading } = useAuth();
  
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddTrip, setShowAddTrip] = useState(false);
  const [showEditTrip, setShowEditTrip] = useState(false);
  const [tripToEdit, setTripToEdit] = useState<Trip | null>(null);
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [tripToDelete, setTripToDelete] = useState<string | null>(null);
  
  // Swipe logic
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const [swipingTripId, setSwipingTripId] = useState<string | null>(null);

  const tripsQuery = useMemo(() => db ? collection(db, 'trips') : null, [db]);
  const { data: trips = [] } = useCollection<Trip>(tripsQuery);

  const activeTrip = useMemo(() => trips.find((t: Trip) => t.id === activeTripId), [trips, activeTripId]);

  const expensesQuery = useMemo(() => {
    if (!db || !activeTripId) return null;
    return query(collection(db, 'trips', activeTripId, 'expenses'), orderBy('date', 'desc'));
  }, [db, activeTripId]);
  const { data: tripExpenses = [] } = useCollection<Expense>(expensesQuery);
  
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

  const handleTouchStart = (e: React.TouchEvent, tripId: string) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
    setSwipingTripId(tripId);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = (trip: Trip) => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 70;
    if (isLeftSwipe && trip.ownerId === currentUser?.id) {
      setTripToEdit(trip);
      setTripToDelete(trip.id);
    }
    setTouchStart(null);
    setTouchEnd(null);
    setSwipingTripId(null);
  };

  const confirmDeleteTrip = () => {
    if (!db || !tripToDelete) return;
    handleDeleteTrip(db, tripToDelete, toast, () => {
      if (activeTripId === tripToDelete) setActiveTripId(null);
      setTripToDelete(null);
      setShowEditTrip(false);
      setTripToEdit(null);
    });
  };

  if (authLoading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-background gap-4 text-center">
        <div className="h-10 w-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="font-bold text-primary text-xs uppercase tracking-widest">Загрузка...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm space-y-8 text-center">
          <div className="space-y-4">
            <h1 className="text-4xl font-black tracking-tighter text-primary">NomadSplit</h1>
            <p className="text-muted-foreground font-medium">Умный учет совместных расходов</p>
          </div>
          <Card className="border-none shadow-2xl rounded-[3rem] p-10 bg-white overflow-hidden">
            <Button 
              onClick={() => handleLogin(auth, toast)}
              className="w-full h-16 rounded-2xl bg-primary hover:bg-primary/90 text-white font-bold text-lg flex items-center justify-center"
            >
              <LogIn className="h-6 w-6 mr-3" />
              Войти через Google
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className={`bg-white border-r transition-all duration-300 z-50 fixed inset-y-0 left-0 shadow-2xl ${isSidebarOpen ? 'w-72' : 'w-0 -translate-x-full'}`}>
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center justify-end mb-8">
            <Button variant="ghost" size="icon" className="rounded-xl h-10 w-10" onClick={() => setIsSidebarOpen(false)}><X className="h-6 w-6" /></Button>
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
              <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-white font-black shadow-inner shadow-black/10">
                {currentUser.name ? currentUser.name[0] : 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{currentUser.name}</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Профиль</p>
              </div>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full bg-background relative">
        <header className="h-16 bg-white border-b flex items-center px-4 sticky top-0 safe-top z-40">
          <div className="w-12 flex justify-start">
            {activeTripId ? (
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl p-0" onClick={() => setActiveTripId(null)}>
                <ArrowLeft className="h-6 w-6" />
              </Button>
            ) : (
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl p-0" onClick={() => setIsSidebarOpen(true)}>
                <Menu className="h-6 w-6" />
              </Button>
            )}
          </div>
          
          <div className="flex-1 text-center min-w-0 px-2 flex justify-center">
            <h1 className="font-black text-foreground truncate text-sm uppercase tracking-tight text-center">
              {activeTripId ? (activeTrip?.name || 'Поездка') : 'Мои поездки'}
            </h1>
          </div>

          <div className="w-12 flex justify-end">
            <Button 
              size="icon"
              className="bg-primary hover:bg-primary/90 text-white rounded-xl h-10 w-10 p-0 shadow-lg shadow-primary/20" 
              onClick={() => activeTripId ? setShowAddExpense(true) : setShowAddTrip(true)}
            >
              <Plus className="h-6 w-6" />
            </Button>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto p-6 pb-24">
            {activeTripId && activeTrip ? (
              <Tabs defaultValue="expenses" className="space-y-6">
                <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-primary/5">
                  <div className="flex flex-col gap-2 text-center sm:text-left">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-black text-primary leading-tight truncate mr-2">{activeTrip.name}</h2>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="rounded-xl h-10 w-10 shrink-0"
                        onClick={() => {
                          setTripToEdit(activeTrip);
                          setShowEditTrip(true);
                        }}
                      >
                        <Settings className="h-5 w-5 text-muted-foreground" />
                      </Button>
                    </div>
                    <div className="flex items-center justify-center sm:justify-start gap-2">
                      <Badge variant="outline" className="rounded-xl px-4 py-1.5 bg-primary/5 text-primary border-primary/10 font-bold">
                        <Calendar className="h-3 w-3 mr-2" />
                        {activeTrip.startDate} — {activeTrip.endDate}
                      </Badge>
                      {activeTrip.ownerId === currentUser.id && (
                        <Badge variant="secondary" className="bg-accent/10 text-accent">Админ</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <TabsList className="bg-muted/50 p-1.5 rounded-2xl h-14 w-full grid grid-cols-2">
                  <TabsTrigger value="expenses" className="rounded-xl font-bold h-full">Траты</TabsTrigger>
                  <TabsTrigger value="settle" className="rounded-xl font-bold h-full">Расчеты</TabsTrigger>
                </TabsList>
                <TabsContent value="expenses" className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Поиск по тратам..." 
                      className="h-12 rounded-2xl bg-white shadow-sm border-none pl-12 pr-6"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-3">
                    {tripExpenses.filter(e => e.description.toLowerCase().includes(searchQuery.toLowerCase())).map(expense => (
                      <Card 
                        key={expense.id} 
                        className="border-none shadow-sm rounded-3xl bg-white cursor-pointer hover:bg-muted/10 transition-colors" 
                        onClick={() => { setEditingExpense(expense); setShowAddExpense(true); }}
                      >
                        <CardContent className="p-5 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-primary/5 flex items-center justify-center text-primary font-black">
                              {expense.description ? expense.description[0].toUpperCase() : '?'}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-bold text-sm truncate">{expense.description}</h4>
                              <p className="text-[10px] text-muted-foreground font-bold uppercase">{expense.date}</p>
                            </div>
                          </div>
                          <div className="text-right ml-4">
                            <p className="text-lg font-black text-primary whitespace-nowrap">{(Number(expense.amount) || 0).toLocaleString()} {expense.currency}</p>
                            <p className="text-[9px] text-muted-foreground font-bold uppercase truncate max-w-[80px]">
                              {activeTrip.participants?.find(p => p.id === expense.paidBy)?.name || '?'}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {tripExpenses.length === 0 && (
                      <div className="text-center py-12 text-muted-foreground font-bold text-sm">
                        Расходов пока нет. Нажмите +, чтобы добавить.
                      </div>
                    )}
                  </div>
                </TabsContent>
                <TabsContent value="settle">
                  <SettlementDashboard 
                    trip={activeTrip} 
                    expenses={tripExpenses} 
                    currentUser={currentUser}
                    onEditExpense={(expense) => { setEditingExpense(expense); setShowAddExpense(true); }}
                  />
                </TabsContent>
              </Tabs>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {trips.map((trip: Trip) => (
                  <Card 
                    key={trip.id}
                    className={cn(
                      "border-none shadow-xl rounded-[2.5rem] bg-white cursor-pointer group relative overflow-hidden transition-all duration-300 hover:shadow-2xl",
                      swipingTripId === trip.id && "scale-[0.98]"
                    )}
                    onTouchStart={(e) => handleTouchStart(e, trip.id)}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={() => handleTouchEnd(trip)}
                    onClick={() => setActiveTripId(trip.id)}
                  >
                    <CardContent className="p-8">
                      <div className="flex justify-between items-start mb-4">
                        <div className="h-16 w-16 rounded-2xl bg-primary/5 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300">
                          <MapPin className="h-8 w-8" />
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="rounded-xl h-10 w-10 text-muted-foreground hover:text-primary hover:bg-primary/5"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTripToEdit(trip);
                            setShowEditTrip(true);
                          }}
                        >
                          <Settings className="h-6 w-6" />
                        </Button>
                      </div>
                      <h3 className="text-2xl font-black text-primary mb-2 truncate">{trip.name}</h3>
                      <div className="flex items-center gap-2 text-muted-foreground text-xs font-bold">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{trip.startDate} — {trip.endDate}</span>
                      </div>
                      <div className="mt-6 flex -space-x-2">
                        {trip.participants?.slice(0, 4).map((p, i) => (
                          <div key={i} title={p.name} className="h-8 w-8 rounded-full border-2 border-white bg-primary/20 flex items-center justify-center text-[8px] font-black text-primary">
                            {p.name ? p.name[0] : '?'}
                          </div>
                        ))}
                        {(trip.participants?.length || 0) > 4 && (
                          <div className="h-8 w-8 rounded-full border-2 border-white bg-muted flex items-center justify-center text-[8px] font-black text-muted-foreground">
                            +{(trip.participants?.length || 0) - 4}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <Card 
                  className="border-2 border-dashed border-primary/20 bg-primary/5 rounded-[2.5rem] cursor-pointer flex flex-col items-center justify-center py-16 group hover:bg-primary/[0.08] transition-all" 
                  onClick={() => setShowAddTrip(true)}
                >
                  <div className="h-16 w-16 rounded-full bg-white flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform">
                    <Plus className="h-8 w-8 text-primary" />
                  </div>
                  <span className="font-black text-primary text-sm uppercase tracking-widest">Новая поездка</span>
                </Card>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      <AlertDialog open={!!tripToDelete} onOpenChange={(open) => !open && setTripToDelete(null)}>
        <AlertDialogContent className="rounded-[2.5rem] p-8 border-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black text-center">Удалить поездку?</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground font-medium text-center">
              Это действие необратимо. Все расходы будут удалены навсегда.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 mt-4 flex-row sm:justify-center">
            <AlertDialogAction 
              onClick={confirmDeleteTrip}
              className="rounded-2xl h-12 flex-1 font-bold bg-destructive text-white hover:bg-destructive/90"
            >
              Да, уверен
            </AlertDialogAction>
            <AlertDialogCancel className="rounded-2xl h-12 flex-1 font-bold bg-muted border-none">Отмена</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={showProfileSettings} onOpenChange={setShowProfileSettings}>
        <DialogContent className="max-w-sm rounded-[3rem] p-10 border-none">
          <DialogHeader><DialogTitle className="text-2xl font-black text-primary mb-6 text-center">Профиль</DialogTitle></DialogHeader>
          <div className="space-y-4">
             <Button onClick={() => {
                const archiveData = { exportDate: new Date().toISOString(), trips: trips };
                const blob = new Blob([JSON.stringify(archiveData, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `nomadsplit-backup.json`;
                link.click();
                toast({ title: "Архив создан" });
             }} className="w-full h-14 rounded-2xl bg-accent text-white font-bold"><FileArchive className="h-5 w-5 mr-3" /> Скачать архив</Button>
             <Button variant="destructive" onClick={() => handleLogout(auth, toast, setShowProfileSettings, setActiveTripId)} className="w-full h-14 rounded-2xl font-bold"><LogOut className="h-5 w-5 mr-3" /> Выйти</Button>
          </div>
        </DialogContent>
      </Dialog>

      {(showAddExpense || editingExpense) && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 overflow-hidden">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <Card className="w-full max-w-md bg-white rounded-[3rem] p-8 border-none shadow-2xl">
            <form onSubmit={(e: any) => {
              handleAddTrip(e, db!, currentUser, [], currentUser.id, (id) => {
                 setActiveTripId(id);
                 setShowAddTrip(false);
              }, setShowAddTrip, () => {}, toast);
            }} className="space-y-6">
              <h3 className="text-2xl font-black text-primary text-center">Создать поездку</h3>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-muted-foreground uppercase ml-1">Название</Label>
                  <Input name="name" placeholder="Например: Отпуск в Таиланде" required className="h-12 rounded-xl bg-muted/40 border-none font-bold" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground uppercase ml-1">Начало</Label>
                    <Input name="start" type="date" required className="h-12 rounded-xl bg-muted/40 border-none font-bold" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground uppercase ml-1">Конец</Label>
                    <Input name="end" type="date" required className="h-12 rounded-xl bg-muted/40 border-none font-bold" />
                  </div>
                </div>
              </div>
              <div className="flex gap-4 pt-4 border-t">
                <Button type="button" variant="ghost" onClick={() => setShowAddTrip(false)} className="flex-1 h-12 rounded-xl font-bold">Отмена</Button>
                <Button type="submit" className="flex-1 h-12 rounded-xl bg-primary text-white font-bold shadow-lg shadow-primary/20">Создать</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {showEditTrip && tripToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <Card className="w-full max-w-md bg-white rounded-[3rem] p-8 border-none shadow-2xl">
            <form onSubmit={(e: any) => {
               e.preventDefault();
               if (!db) return;
               const formData = new FormData(e.currentTarget);
               updateTrip(db, tripToEdit.id, {
                 name: formData.get('name') as string,
                 startDate: formData.get('start') as string,
                 endDate: formData.get('end') as string
               }).then(() => {
                 setShowEditTrip(false);
                 toast({ title: "Поездка обновлена" });
               });
            }} className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-black text-primary">Настройки поездки</h3>
                <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setShowEditTrip(false)}><X className="h-5 w-5" /></Button>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-muted-foreground uppercase ml-1">Название</Label>
                  <Input name="name" defaultValue={tripToEdit.name} required className="h-12 rounded-xl bg-muted/40 border-none font-bold" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground uppercase ml-1">Начало</Label>
                    <Input name="start" type="date" defaultValue={tripToEdit.startDate} required className="h-12 rounded-xl bg-muted/40 border-none font-bold" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground uppercase ml-1">Конец</Label>
                    <Input name="end" type="date" defaultValue={tripToEdit.endDate} required className="h-12 rounded-xl bg-muted/40 border-none font-bold" />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-6 border-t">
                <Button type="submit" className="w-full h-12 rounded-xl bg-primary text-white font-bold shadow-lg shadow-primary/20">Сохранить</Button>
                
                {tripToEdit.ownerId === currentUser.id && (
                  <Button 
                    type="button" 
                    variant="ghost" 
                    className="w-full h-12 rounded-xl text-destructive hover:bg-destructive/5 font-bold"
                    onClick={() => {
                      setTripToDelete(tripToEdit.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Удалить поездку
                  </Button>
                )}
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
