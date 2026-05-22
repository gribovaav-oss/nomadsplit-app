'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Loader2,
  Trash2,
  Check,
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
} from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { cn } from '@/lib/utils';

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
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>('');

  // Состояние для свайпа
  const [swipingTripId, setSwipingTripId] = useState<string | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const touchStartX = useRef(0);
  const isSwiping = useRef(false);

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

  useEffect(() => {
    if (currentUser && !selectedOwnerId && showAddTrip) {
      setSelectedOwnerId(currentUser.id);
    }
  }, [currentUser, showAddTrip, selectedOwnerId]);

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

  const confirmDeleteTrip = () => {
    if (!db || !tripToDelete) return;
    handleDeleteTrip(db, tripToDelete, toast, () => {
      if (activeTripId === tripToDelete) setActiveTripId(null);
      setTripToDelete(null);
      setSwipingTripId(null);
      setSwipeOffset(0);
    });
  };

  const addTempParticipant = () => {
    if (!tempParticipantName.trim()) return;
    const newP: Participant = {
      id: `p_${Math.random().toString(36).substr(2, 9)}`,
      name: tempParticipantName.trim()
    };
    setNewTripParticipants([...newTripParticipants, newP]);
    setTempParticipantName('');
  };

  const removeTempParticipant = (id: string) => {
    setNewTripParticipants(newTripParticipants.filter(p => p.id !== id));
    if (selectedOwnerId === id) setSelectedOwnerId(currentUser?.id || '');
  };

  const allPossibleAdmins = useMemo(() => {
    if (!currentUser) return [];
    return [currentUser, ...newTripParticipants];
  }, [currentUser, newTripParticipants]);

  // Обработчики свайпа
  const handleTouchStart = (e: React.TouchEvent, trip: Trip) => {
    if (trip.ownerId !== currentUser?.id) return;
    touchStartX.current = e.touches[0].clientX;
    setSwipingTripId(trip.id);
    isSwiping.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!swipingTripId) return;
    const currentX = e.touches[0].clientX;
    const diff = currentX - touchStartX.current;
    
    // Если сдвиг больше 10px, считаем это началом свайпа
    if (Math.abs(diff) > 10) {
      isSwiping.current = true;
    }

    if (diff < 0) {
      // Свайп влево (макс 100px)
      setSwipeOffset(Math.max(diff, -100));
    } else {
      // Сброс при свайпе вправо
      setSwipeOffset(0);
    }
  };

  const handleTouchEnd = () => {
    if (swipeOffset < -50) {
      setSwipeOffset(-80); // Фиксируем открытую кнопку
    } else {
      setSwipeOffset(0);
      setSwipingTripId(null);
    }
  };

  const handleCardClick = (trip: Trip) => {
    // Если мы свайпали или кнопка открыта, не открываем поездку
    if (isSwiping.current || swipeOffset !== 0) {
      if (swipeOffset === 0) setSwipingTripId(null);
      return;
    }
    setActiveTripId(trip.id);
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
                <p className="text-[10px] text-muted-foreground font-bold">Настройки</p>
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
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl" onClick={() => setActiveTripId(null)}>
                <ArrowLeft className="h-6 w-6" />
              </Button>
            ) : (
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl" onClick={() => setIsSidebarOpen(true)}>
                <Menu className="h-6 w-6" />
              </Button>
            )}
          </div>
          
          <h1 className="flex-1 font-black text-foreground truncate text-sm uppercase tracking-tight text-center px-2">
            {activeTripId ? (activeTrip?.name || 'Поездка') : 'Мои поездки'}
          </h1>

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
                    <h2 className="text-2xl font-black text-primary leading-tight">{activeTrip.name}</h2>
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
                      <div className="text-center py-12">
                        <p className="text-muted-foreground font-bold">Список трат пуст</p>
                      </div>
                    )}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {trips.map((trip: Trip) => (
                  <div key={trip.id} className="relative overflow-hidden rounded-[2.5rem] touch-pan-y">
                    {/* Кнопка удаления (фон для свайпа) */}
                    {trip.ownerId === currentUser.id && (
                      <div className="absolute inset-y-0 right-0 w-24 flex items-center justify-center bg-destructive text-white z-0">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-full w-full text-white hover:bg-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTripToDelete(trip.id);
                          }}
                        >
                          <Trash2 className="h-8 w-8" />
                        </Button>
                      </div>
                    )}
                    
                    {/* Сама карточка */}
                    <Card 
                      className={cn(
                        "border-none shadow-xl rounded-[2.5rem] bg-white cursor-pointer group relative overflow-hidden z-10",
                        swipingTripId === trip.id ? "transition-none" : "transition-transform duration-300"
                      )}
                      style={{ 
                        transform: swipingTripId === trip.id ? `translateX(${swipeOffset}px)` : 'translateX(0px)' 
                      }}
                      onTouchStart={(e) => handleTouchStart(e, trip)}
                      onTouchMove={handleTouchMove}
                      onTouchEnd={handleTouchEnd}
                      onClick={() => handleCardClick(trip)}
                    >
                      <CardContent className="p-8">
                        <div className="h-16 w-16 rounded-2xl bg-primary/5 flex items-center justify-center text-primary mb-6 group-hover:bg-primary group-hover:text-white transition-all duration-300">
                          <MapPin className="h-8 w-8" />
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
                  </div>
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
              Это действие необратимо. Все расходы и данные этой поездки будут навсегда удалены.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 mt-4 flex-row sm:justify-center">
            <AlertDialogCancel className="rounded-2xl h-12 flex-1 font-bold bg-muted border-none">Отмена</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDeleteTrip}
              className="rounded-2xl h-12 flex-1 font-bold bg-destructive text-white"
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={showProfileSettings} onOpenChange={setShowProfileSettings}>
        <DialogContent className="max-w-sm rounded-[3rem] p-10 border-none">
          <DialogHeader><DialogTitle className="text-2xl font-black text-primary mb-6 text-center">Настройки</DialogTitle></DialogHeader>
          <div className="space-y-4">
             <Button onClick={() => {
                const archiveData = { 
                  exportDate: new Date().toISOString(),
                  trips: trips,
                };
                const blob = new Blob([JSON.stringify(archiveData, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `nomadsplit-backup.json`;
                link.click();
                toast({ title: "Архив создан" });
             }} className="w-full h-14 rounded-2xl bg-accent text-white font-bold"><FileArchive className="h-5 w-5 mr-3" /> Скачать JSON архив</Button>
             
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
              handleAddTrip(e, db!, currentUser, newTripParticipants, selectedOwnerId, (id) => {
                 setActiveTripId(id);
                 setShowAddTrip(false);
                 setNewTripParticipants([]);
              }, setShowAddTrip, setNewTripParticipants, toast);
            }} className="space-y-6">
              <h3 className="text-2xl font-black text-primary text-center">Новая поездка</h3>
              
              <div className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Название</Label>
                  <Input name="name" placeholder="Куда едем?" required className="h-12 rounded-xl bg-muted/40 border-none font-bold" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Начало</Label>
                    <Input name="start" type="date" required className="h-12 rounded-xl bg-muted/40 border-none font-bold" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Конец</Label>
                    <Input name="end" type="date" required className="h-12 rounded-xl bg-muted/40 border-none font-bold" />
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Участники</Label>
                  
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Input 
                        placeholder="Имя" 
                        value={tempParticipantName} 
                        onChange={(e) => setTempParticipantName(e.target.value)}
                        className="h-10 rounded-lg bg-muted/20 border-none"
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

                  <div className="max-h-40 overflow-y-auto space-y-2 pr-1">
                    <div className={`flex items-center gap-3 p-3 rounded-xl border ${selectedOwnerId === currentUser.id ? 'bg-primary/10 border-primary' : 'bg-muted/40 border-transparent'}`}>
                      <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white text-[10px] font-black">{currentUser.name ? currentUser.name[0] : 'U'}</div>
                      <div className="flex-1">
                        <p className="text-xs font-bold">{currentUser.name} (Вы)</p>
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
                        <div className="h-8 w-8 rounded-full bg-muted-foreground flex items-center justify-center text-white text-[10px] font-black">{p.name ? p.name[0] : '?'}</div>
                        <div className="flex-1">
                          <p className="text-xs font-bold">{p.name}</p>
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
                      <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Кто Админ?</Label>
                      <Select value={selectedOwnerId} onValueChange={setSelectedOwnerId}>
                        <SelectTrigger className="h-10 rounded-xl mt-1">
                          <SelectValue placeholder="Выберите админа" />
                        </SelectTrigger>
                        <SelectContent className="z-[300]">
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
                <Button type="button" variant="ghost" onClick={() => setShowAddTrip(false)} className="flex-1 h-12 rounded-xl font-bold">Отмена</Button>
                <Button type="submit" className="flex-1 h-12 rounded-xl bg-primary text-white font-bold">Создать</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
