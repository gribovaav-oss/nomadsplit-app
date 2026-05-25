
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
  LogOut,
  Settings,
  Trash2,
  LogIn,
  Share2,
  UserPlus,
  Settings2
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
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  useFirestore, 
  useCollection, 
  handleLogin, 
  handleLogout, 
  handleAddTrip, 
  handleSaveExpense, 
  handleDeleteExpense,
  useFirebaseAuth,
  updateTrip,
  useAuth,
  handleDeleteTrip,
  useMemoFirebase
} from '@/firebase';
import { collection, query, orderBy, FirestoreDataConverter, DocumentData } from 'firebase/firestore';
import { cn } from '@/lib/utils';

// Diagnostic Release v1.9.0 (Full Fix)
const APP_VERSION = "v1.9.0";
const APP_NAME = "Money & Travel";

const getConverter = <T,>(): FirestoreDataConverter<T> => ({
  toFirestore: (data: T) => data as DocumentData,
  fromFirestore: (snapshot, options) => {
    const data = snapshot.data(options);
    return { ...data, id: snapshot.id } as T;
  }
});

export default function MoneyTravelApp() {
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

  const [newTripParticipants, setNewTripParticipants] = useState<{name: string, email: string}[]>([]);
  const [pName, setPName] = useState('');
  const [pEmail, setPEmail] = useState('');

  // STABILIZED QUERY: Only trigger when authUser is fully loaded and defined
  const tripsQuery = useMemoFirebase(() => {
    if (!db || !authUser) return null;
    return collection(db, 'trips').withConverter(getConverter<Trip>());
  }, [db, authUser]);
  
  const { data: allTrips = [], loading: tripsLoading } = useCollection<Trip>(tripsQuery);

  const trips = useMemo(() => {
    if (!authUser) return [];
    return allTrips.filter(t => 
      t.ownerId === authUser.uid || 
      t.participants?.some(p => p.email === authUser.email || p.id === authUser.uid)
    );
  }, [allTrips, authUser]);

  const activeTrip = useMemo(() => trips.find((t: Trip) => t.id === activeTripId), [trips, activeTripId]);

  // STABILIZED QUERY: Only trigger when trip is selected AND auth is confirmed
  const expensesQuery = useMemoFirebase(() => {
    if (!db || !activeTripId || !authUser) return null;
    return query(
      collection(db, 'trips', activeTripId, 'expenses'), 
      orderBy('date', 'desc')
    ).withConverter(getConverter<Expense>());
  }, [db, activeTripId, authUser]);
  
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

  const handleShareTrip = (trip: Trip) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?tripId=${trip.id}`;
    if (navigator.share) {
      navigator.share({ title: `Поездка: ${trip.name}`, url: shareUrl }).catch(() => {
        navigator.clipboard.writeText(shareUrl).then(() => toast({ title: "Ссылка скопирована" }));
      });
    } else {
      navigator.clipboard.writeText(shareUrl).then(() => toast({ title: "Ссылка скопирована" }));
    }
  };

  const confirmDeleteTrip = () => {
    if (!db || !tripToDelete) return;
    handleDeleteTrip(db, tripToDelete, toast, () => {
      if (activeTripId === tripToDelete) {
        setActiveTripId(null);
      }
      setTripToDelete(null);
      setShowEditTrip(false);
    });
  };

  // 404 Prevention: Clear non-existent trip IDs from URL if needed
  useEffect(() => {
    if (activeTripId && !tripsLoading && trips.length > 0) {
      const exists = trips.some(t => t.id === activeTripId);
      if (!exists && !tripsLoading) {
        setActiveTripId(null);
      }
    }
  }, [activeTripId, trips, tripsLoading]);

  if (authLoading) return (
    <div className="h-screen w-full flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-[10px] font-black uppercase text-primary animate-pulse">{APP_VERSION} SYNCING</p>
      </div>
    </div>
  );

  if (!currentUser) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6">
        <div className="w-full max-w-xs space-y-8 text-center">
          <h1 className="text-4xl font-black tracking-tighter text-primary">{APP_NAME}</h1>
          <Card className="border-none shadow-2xl rounded-[3rem] p-8 bg-white overflow-hidden">
            <Button onClick={() => handleLogin(auth, toast)} className="w-full h-16 rounded-2xl bg-primary font-bold text-lg">
              <LogIn className="h-6 w-6 mr-3" /> Войти через Google
            </Button>
          </Card>
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">{APP_VERSION} (STABLE)</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {isSidebarOpen && <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[45]" onClick={() => setIsSidebarOpen(false)} />}
      
      <aside className={cn(
        "bg-white border-r transition-all duration-300 z-50 fixed inset-y-0 left-0 shadow-2xl flex flex-col overflow-hidden",
        isSidebarOpen ? 'w-72 translate-x-0' : 'w-0 -translate-x-full'
      )}>
        <div className="p-6 flex flex-col h-full w-72">
          <div className="flex items-center justify-between mb-8">
            <span className="font-black text-primary text-xl tracking-tight">{APP_NAME}</span>
            <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)} className="rounded-xl"><X className="h-6 w-6" /></Button>
          </div>
          <ScrollArea className="flex-1">
            <div className="space-y-1">
              <button 
                onClick={() => { setActiveTripId(null); setIsSidebarOpen(false); }} 
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all",
                  activeTripId === null ? 'bg-primary text-white shadow-lg' : 'hover:bg-muted text-muted-foreground'
                )}
              >
                <MapPin className="h-5 w-5" />
                <span className="text-sm font-bold">Все поездки</span>
              </button>
              {trips.map((trip: Trip) => (
                <button 
                  key={trip.id} 
                  onClick={() => { setActiveTripId(trip.id); setIsSidebarOpen(false); }} 
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all",
                    activeTripId === trip.id ? 'bg-primary text-white shadow-lg' : 'hover:bg-muted text-muted-foreground'
                  )}
                >
                  <div className={cn("h-2 w-2 rounded-full", activeTripId === trip.id ? 'bg-white' : 'bg-primary/40')} />
                  <span className="text-sm font-bold truncate">{trip.name}</span>
                </button>
              ))}
            </div>
          </ScrollArea>
          <div className="pt-6 border-t mt-auto space-y-4">
            <button 
              onClick={() => { setShowProfileSettings(true); setIsSidebarOpen(false); }} 
              className="w-full flex items-center gap-3 p-3 bg-muted/40 rounded-2xl text-left hover:bg-muted/60 transition-colors"
            >
              <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-white font-black">
                {currentUser.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{currentUser.name}</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase">Профиль</p>
              </div>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </button>
            <p className="text-center text-[8px] text-muted-foreground font-black tracking-[0.2em] uppercase">{APP_VERSION}</p>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full bg-background relative overflow-hidden">
        <header className="h-16 bg-white border-b flex items-center px-4 sticky top-0 z-40 w-full shrink-0">
          <div className="w-12 flex items-center">
            {activeTripId ? (
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl" onClick={() => setActiveTripId(null)}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
            ) : (
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl" onClick={() => setIsSidebarOpen(true)}>
                <Menu className="h-5 w-5" />
              </Button>
            )}
          </div>
          
          <div className="flex-1 flex justify-center items-center overflow-hidden px-2">
            <h1 className="font-black text-foreground truncate text-sm uppercase tracking-tight text-center">
              {activeTripId ? (activeTrip?.name || 'Поездка') : 'Мои поездки'}
            </h1>
          </div>
          
          <div className="w-12 flex items-center justify-end">
            <Button 
              size="icon" 
              className="bg-primary hover:bg-primary/90 text-white rounded-xl h-10 w-10 shadow-lg"
              onClick={() => activeTripId ? setShowAddExpense(true) : setShowAddTrip(true)}
            >
              <Plus className="h-5 w-5" />
            </Button>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto p-4 pb-24">
            {activeTripId && activeTrip ? (
              <Tabs defaultValue="expenses" className="space-y-6">
                <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-primary/5">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-black text-primary truncate leading-tight">{activeTrip.name}</h2>
                      <div className="flex gap-1 shrink-0">
                        <Button variant="ghost" size="icon" className="rounded-xl h-10 w-10" onClick={() => handleShareTrip(activeTrip)}>
                          <Share2 className="h-5 w-5 text-muted-foreground" />
                        </Button>
                        <Button variant="ghost" size="icon" className="rounded-xl h-10 w-10" onClick={() => { setTripToEdit(activeTrip); setShowEditTrip(true); }}>
                          <Settings2 className="h-5 w-5 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <Badge variant="outline" className="rounded-xl px-4 py-1.5 bg-primary/5 text-primary border-primary/10 font-bold">
                        <Calendar className="h-3.3 w-3 mr-2" /> {activeTrip.startDate} — {activeTrip.endDate}
                      </Badge>
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-dashed">
                        {activeTrip.participants?.map((p: Participant) => (
                          <div key={p.id} className="flex items-center gap-1.5 px-3 py-1 bg-muted/40 rounded-full">
                            <div className="h-4 w-4 rounded-full bg-primary/10 flex items-center justify-center text-primary text-[8px] font-black">
                              {p.name[0]}
                            </div>
                            <span className="text-[10px] font-bold text-muted-foreground">{p.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <TabsList className="bg-muted/50 p-1 rounded-2xl h-14 w-full grid grid-cols-2">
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
                    {tripExpenses
                      .filter(e => e.description.toLowerCase().includes(searchQuery.toLowerCase()))
                      .map(expense => (
                        <Card 
                          key={expense.id} 
                          className="border-none shadow-sm rounded-3xl bg-white cursor-pointer hover:bg-muted/10 transition-colors"
                          onClick={() => { setEditingExpense(expense); setShowAddExpense(true); }}
                        >
                          <CardContent className="p-5 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="h-12 w-12 rounded-xl bg-primary/5 flex items-center justify-center text-primary font-black">
                                {expense.description[0].toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-bold text-sm truncate">{expense.description}</h4>
                                <p className="text-[10px] text-muted-foreground font-bold uppercase">{expense.date}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-black text-primary">{(Number(expense.amount) || 0).toLocaleString()} {expense.currency}</p>
                              <p className="text-[9px] text-muted-foreground font-bold uppercase">
                                {activeTrip.participants?.find(p => p.id === expense.paidBy)?.name || '?'}
                              </p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    {tripExpenses.length === 0 && (
                      <div className="py-20 text-center text-muted-foreground">
                        <p className="font-bold uppercase text-xs tracking-widest">Трат пока нет</p>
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
                  <div key={trip.id} className="relative group">
                    <Card 
                      className="border-none shadow-xl rounded-[2.5rem] bg-white cursor-pointer hover:shadow-2xl transition-all overflow-hidden h-full" 
                      onClick={() => setActiveTripId(trip.id)}
                    >
                      <CardContent className="p-8">
                        <div className="flex justify-between items-start mb-4">
                          <div className="h-14 w-14 rounded-2xl bg-primary/5 flex items-center justify-center text-primary">
                            <MapPin className="h-7 w-7" />
                          </div>
                        </div>
                        <h3 className="text-2xl font-black text-primary truncate mb-2">{trip.name}</h3>
                        <div className="flex items-center gap-2 text-muted-foreground text-xs font-bold">
                          <Calendar className="h-3.5 w-3.5" /> 
                          <span>{trip.startDate} — {trip.endDate}</span>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <div className="absolute top-4 right-4 flex gap-2 z-[60]">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-10 w-10 rounded-xl bg-white/90 backdrop-blur shadow-sm hover:bg-primary hover:text-white"
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          e.preventDefault();
                          handleShareTrip(trip); 
                        }}
                      >
                        <Share2 className="h-5 w-5" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-10 w-10 rounded-xl bg-white/90 backdrop-blur shadow-sm hover:bg-destructive hover:text-white"
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          e.preventDefault();
                          setTripToDelete(trip.id); 
                        }}
                      >
                        <Trash2 className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                ))}
                <Card 
                  className="border-2 border-dashed border-primary/20 bg-primary/5 rounded-[2.5rem] cursor-pointer flex flex-col items-center justify-center py-16 group hover:bg-primary/[0.08] transition-colors"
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
        
        <div className="fixed bottom-4 left-4 z-[200]">
          <Badge variant="outline" className="bg-white/80 backdrop-blur-sm rounded-full px-3 py-1 text-[9px] font-black uppercase text-muted-foreground tracking-widest shadow-sm border-primary/10">
            {APP_VERSION} SYNCED
          </Badge>
        </div>
      </main>

      <AlertDialog open={!!tripToDelete} onOpenChange={(open) => !open && setTripToDelete(null)}>
        <AlertDialogContent className="rounded-[3rem] z-[1000] border-none shadow-2xl p-8 max-w-sm">
          <AlertDialogHeader className="space-y-4">
            <div className="h-20 w-20 rounded-full bg-destructive/10 flex items-center justify-center text-destructive mx-auto">
              <Trash2 className="h-10 w-10" />
            </div>
            <AlertDialogTitle className="font-black text-2xl text-center">Удалить?</AlertDialogTitle>
            <AlertDialogDescription className="font-bold text-muted-foreground text-center text-base">
              Все расходы и данные этой поездки будут удалены навсегда.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-3 mt-8">
            <AlertDialogAction 
              onClick={confirmDeleteTrip}
              className="rounded-2xl h-14 bg-destructive text-white font-black hover:bg-destructive/90 w-full"
            >
              Удалить навсегда
            </AlertDialogAction>
            <AlertDialogCancel className="rounded-2xl h-14 font-black border-none bg-muted hover:bg-muted/80 w-full">Отмена</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {showAddTrip && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <Card className="w-full max-md:max-w-md bg-white rounded-[3rem] p-8 shadow-2xl">
            <form onSubmit={(e: any) => handleAddTrip(
              e, 
              db!, 
              currentUser!, 
              newTripParticipants.map(p => ({ id: `p_${Math.random().toString(36).substring(2, 9)}`, ...p })), 
              currentUser!.id, 
              (id) => setActiveTripId(id), 
              setShowAddTrip, 
              setNewTripParticipants, 
              toast
            )} className="space-y-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-2xl font-black text-primary">Создать поездку</h3>
                <Button variant="ghost" size="icon" type="button" onClick={() => setShowAddTrip(false)} className="rounded-full"><X className="h-6 w-6" /></Button>
              </div>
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

                <div className="space-y-3 pt-4 border-t border-dashed">
                  <Label className="text-xs font-bold text-muted-foreground uppercase ml-1">Добавить участников</Label>
                  <div className="flex gap-2">
                    <div className="flex-1 space-y-2">
                      <Input 
                        placeholder="Имя" 
                        value={pName} 
                        onChange={e => setPName(e.target.value)} 
                        className="h-10 rounded-xl bg-muted/20 border-none"
                      />
                      <Input 
                        placeholder="Email (необязательно)" 
                        value={pEmail} 
                        onChange={e => setPEmail(e.target.value)} 
                        className="h-10 rounded-xl bg-muted/20 border-none"
                      />
                    </div>
                    <Button 
                      type="button" 
                      onClick={() => { 
                        if(pName){ 
                          setNewTripParticipants([...newTripParticipants, {name: pName, email: pEmail}]); 
                          setPName(''); 
                          setPEmail(''); 
                        } 
                      }} 
                      className="h-auto self-stretch rounded-xl bg-primary text-white"
                    >
                      <UserPlus className="h-5 w-5" />
                    </Button>
                  </div>
                  
                  <ScrollArea className="max-h-32 mt-2">
                    <div className="space-y-2">
                      {newTripParticipants.map((p, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-primary/5 rounded-lg border border-primary/10">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-primary">{p.name}</span>
                            {p.email && <span className="text-[10px] text-muted-foreground">{p.email}</span>}
                          </div>
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 rounded-full"
                            onClick={() => setNewTripParticipants(newTripParticipants.filter((_, i) => i !== idx))}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </div>
              
              <div className="flex gap-4 pt-4 border-t">
                <Button type="button" variant="ghost" onClick={() => setShowAddTrip(false)} className="flex-1 h-12 rounded-xl font-bold">Отмена</Button>
                <Button type="submit" className="flex-1 h-12 rounded-xl bg-primary text-white font-bold shadow-lg">Создать</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {(showAddExpense || editingExpense) && (
        <div className="fixed inset-0 z-[160] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-[3rem] sm:rounded-[3rem] p-2">
            <ExpenseForm 
              tripId={activeTripId!} 
              tripOwnerId={activeTrip?.ownerId || ''} 
              participants={activeTrip?.participants || []} 
              currentUser={currentUser!}
              onSave={(data) => handleSaveExpense(data, db!, activeTripId!, editingExpense?.id, toast, () => { setShowAddExpense(false); setEditingExpense(undefined); })}
              onDelete={(expenseId) => handleDeleteExpense(db!, activeTripId!, expenseId, toast, () => { setShowAddExpense(false); setEditingExpense(undefined); })}
              onCancel={() => { setShowAddExpense(false); setEditingExpense(undefined); }}
              initialData={editingExpense}
            />
          </div>
        </div>
      )}

      <Dialog open={showProfileSettings} onOpenChange={setShowProfileSettings}>
        <DialogContent className="max-w-sm rounded-[3rem] p-10 z-[200]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-primary text-center mb-6">Профиль</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-6 mb-8">
            <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center text-primary text-4xl font-black">
              {currentUser?.name[0] || 'U'}
            </div>
            <div className="text-center">
              <h3 className="text-xl font-bold">{currentUser?.name}</h3>
              <p className="text-sm text-muted-foreground">{currentUser?.email}</p>
            </div>
          </div>
          <Button 
            variant="destructive" 
            onClick={() => handleLogout(auth, toast, setShowProfileSettings, setActiveTripId)} 
            className="w-full h-14 rounded-2xl font-bold"
          >
            <LogOut className="h-5 w-5 mr-3" /> Выйти
          </Button>
        </DialogContent>
      </Dialog>
      
      {showEditTrip && tripToEdit && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <Card className="w-full max-md:max-w-md bg-white rounded-[3rem] p-8 shadow-2xl">
            <form onSubmit={(e: any) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              updateTrip(db!, tripToEdit.id, {
                name: fd.get('name') as string,
                startDate: fd.get('start') as string,
                endDate: fd.get('end') as string
              }).then(() => {
                setShowEditTrip(false);
                toast({ title: "Поездка обновлена" });
              });
            }} className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-black text-primary">Настройки</h3>
                <Button variant="ghost" size="icon" type="button" onClick={() => setShowEditTrip(false)} className="rounded-xl"><X className="h-5 w-5" /></Button>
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
                <Button type="submit" className="w-full h-12 rounded-xl bg-primary text-white font-bold">Сохранить</Button>
                <Button 
                  type="button" 
                  variant="destructive"
                  className="w-full h-12 rounded-xl font-bold" 
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setTripToDelete(tripToEdit.id);
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-2" /> Удалить поездку
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
