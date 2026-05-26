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
  Settings2,
  ChevronRight,
  Globe
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
import { collection, query, orderBy, where, FirestoreDataConverter, DocumentData } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { Tabs as TabsUI, TabsContent as TabsContentUI, TabsList as TabsListUI, TabsTrigger as TabsTriggerUI } from '@/components/ui/tabs';

const APP_VERSION = "v3.1.1 Private";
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
  
  const [newParticipantsForEdit, setNewParticipantsForEdit] = useState<{name: string, email: string}[]>([]);
  const [editPName, setEditPName] = useState('');
  const [editPEmail, setEditPEmail] = useState('');

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlTripId = params.get('tripId');
      if (urlTripId) {
        setActiveTripId(urlTripId);
      }
    }
  }, []);

  const doLogout = async () => {
    await handleLogout(auth, toast);
    setShowProfileSettings(false);
    setActiveTripId(null);
  };

  // Оптимизированный запрос: выбираем только те поездки, где пользователь является участником
  const tripsQuery = useMemoFirebase(() => {
    if (!db || !authUser || !authUser.email) return null;
    const email = authUser.email.toLowerCase();
    return query(
      collection(db, 'trips'),
      where('participantEmails', 'array-contains', email)
    ).withConverter(getConverter<Trip>());
  }, [db, authUser?.uid, authUser?.email]);
  
  const { data: trips = [], loading: tripsLoading } = useCollection<Trip>(tripsQuery);

  const activeTrip = useMemo(() => trips.find((t: Trip) => t.id === activeTripId), [trips, activeTripId]);

  const expensesQuery = useMemoFirebase(() => {
    if (!db || !activeTripId || !authUser || !activeTrip) return null;
    return query(
      collection(db, 'trips', activeTripId, 'expenses'), 
      orderBy('date', 'desc')
    ).withConverter(getConverter<Expense>());
  }, [db, activeTripId, authUser?.uid, activeTrip]);
  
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
    const shareUrl = window.location.origin + window.location.pathname + '?tripId=' + trip.id;
    if (navigator.share) {
      navigator.share({ 
        title: 'Поездка: ' + trip.name, 
        text: 'Привет! Присоединяйся к моей поездке в Money & Travel.',
        url: shareUrl 
      }).catch(() => {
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

  if (!isMounted) return null;

  if (authLoading || (authUser && tripsLoading && trips.length === 0)) return (
    <div className="h-screen w-full flex items-center justify-center bg-background text-primary">
       <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 border-4 border-current border-t-transparent rounded-full animate-spin"></div>
        <p className="text-[10px] font-black uppercase tracking-widest">{APP_NAME} SYNCING</p>
      </div>
    </div>
  );

  if (!currentUser) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6">
        <div className="w-full max-sm:max-w-sm space-y-8 text-center animate-in fade-in zoom-in duration-700">
          <div className="mx-auto h-20 w-20 bg-primary/10 rounded-[2rem] flex items-center justify-center mb-6">
            <Globe className="h-10 w-10 text-primary" />
          </div>
          <div className="space-y-2">
            <h1 className="text-5xl font-black tracking-tighter text-foreground">{APP_NAME}</h1>
            <p className="text-muted-foreground font-medium">Ваш личный кабинет путешествий</p>
          </div>
          <Card className="border-none shadow-2xl rounded-[3rem] p-8 bg-white overflow-hidden">
            <Button onClick={() => handleLogin(auth, toast)} className="w-full h-16 rounded-2xl bg-primary font-bold text-lg hover:scale-[1.02] transition-transform">
              <LogIn className="h-6 w-6 mr-3" /> Войти через Google
            </Button>
          </Card>
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">{APP_VERSION}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {isSidebarOpen && <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[45] animate-in fade-in" onClick={() => setIsSidebarOpen(false)} />}
      
      <aside className={cn(
        "bg-white border-r transition-all duration-500 z-50 fixed inset-y-0 left-0 shadow-2xl flex flex-col overflow-hidden",
        isSidebarOpen ? 'w-72 translate-x-0' : 'w-0 -translate-x-full'
      )}>
        <div className="p-6 flex flex-col h-full w-72">
          <div className="flex items-center justify-between mb-8">
            <span className="font-black text-primary text-xl tracking-tight">{APP_NAME}</span>
            <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)} className="rounded-xl"><X className="h-6 w-6" /></Button>
          </div>
          <ScrollArea className="flex-1 -mx-2 px-2">
            <div className="space-y-2">
              <button 
                onClick={() => { setActiveTripId(null); setIsSidebarOpen(false); }} 
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-4 rounded-2xl transition-all font-bold text-sm",
                  activeTripId === null ? 'bg-primary text-white shadow-lg' : 'hover:bg-muted text-muted-foreground'
                )}
              >
                <MapPin className="h-5 w-5" />
                <span>Все поездки</span>
              </button>
              <div className="pt-4 pb-2 px-4">
                <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Список</p>
              </div>
              {trips.map((trip: Trip) => (
                <button 
                  key={trip.id} 
                  onClick={() => { setActiveTripId(trip.id); setIsSidebarOpen(false); }} 
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-4 rounded-2xl transition-all font-bold text-sm group text-left",
                    activeTripId === trip.id ? 'bg-primary text-white shadow-lg' : 'hover:bg-muted text-muted-foreground'
                  )}
                >
                  <div className={cn("h-2 w-2 rounded-full shrink-0", activeTripId === trip.id ? 'bg-white' : 'bg-primary/40')} />
                  <span className="truncate flex-1">{trip.name}</span>
                  <ChevronRight className={cn("h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity", activeTripId === trip.id && "hidden")} />
                </button>
              ))}
            </div>
          </ScrollArea>
          <div className="pt-6 border-t mt-auto space-y-4">
            <button 
              onClick={() => { setShowProfileSettings(true); setIsSidebarOpen(false); }} 
              className="w-full flex items-center gap-3 p-3 bg-muted/40 rounded-2xl text-left hover:bg-muted/60 transition-colors"
            >
              <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-white font-black text-lg shadow-inner">
                {currentUser.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{currentUser.name}</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase">Личный кабинет</p>
              </div>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </button>
            <p className="text-center text-[8px] text-muted-foreground font-black tracking-[0.2em] uppercase">{APP_VERSION}</p>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full bg-background relative overflow-hidden">
        <header className="h-16 bg-white/80 backdrop-blur-md border-b flex items-center px-4 sticky top-0 z-40 w-full shrink-0">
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
            <h1 className="font-black text-foreground truncate text-sm uppercase tracking-widest text-center">
              {activeTripId ? (activeTrip?.name || 'Поездка') : 'Мои Путешествия'}
            </h1>
          </div>
          
          <div className="w-12 flex items-center justify-end">
            <Button 
              size="icon" 
              className="bg-primary hover:bg-primary/90 text-white rounded-[1rem] h-10 w-10 shadow-lg shadow-primary/20 hover:scale-105 transition-all"
              onClick={() => activeTripId ? setShowAddExpense(true) : setShowAddTrip(true)}
            >
              <Plus className="h-5 w-5" />
            </Button>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto p-4 pb-24">
            {activeTripId && activeTrip ? (
              <div className="animate-in slide-in-from-bottom-4 duration-500">
                <TabsUI defaultValue="expenses" className="space-y-6">
                  <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-primary/5">
                    <div className="flex flex-col gap-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <h2 className="text-3xl font-black text-foreground truncate leading-tight tracking-tight">{activeTrip.name}</h2>
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <span className="text-xs font-bold uppercase tracking-wider">{activeTrip.startDate} — {activeTrip.endDate}</span>
                          </div>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <Button variant="ghost" size="icon" className="rounded-xl h-10 w-10" onClick={() => handleShareTrip(activeTrip)}>
                            <Share2 className="h-5 w-5 text-muted-foreground" />
                          </Button>
                          <Button variant="ghost" size="icon" className="rounded-xl h-10 w-10" onClick={() => { setTripToEdit(activeTrip); setShowEditTrip(true); }}>
                            <Settings2 className="h-5 w-5 text-muted-foreground" />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap gap-2 pt-4 border-t border-dashed">
                        {activeTrip.participants?.map((p: Participant) => (
                          <div key={p.id} className="flex items-center gap-1.5 px-3 py-1.5 bg-muted/40 rounded-full hover:bg-muted/60 transition-colors">
                            <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center text-white text-[9px] font-black">
                              {p.name[0]}
                            </div>
                            <span className="text-[10px] font-bold text-foreground">{p.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <TabsListUI className="bg-muted/50 p-1.5 rounded-[1.5rem] h-14 w-full grid grid-cols-2">
                    <TabsTriggerUI value="expenses" className="rounded-xl font-black uppercase text-[10px] tracking-widest h-full data-[state=active]:bg-white data-[state=active]:shadow-sm">Расходы</TabsTriggerUI>
                    <TabsTriggerUI value="settle" className="rounded-xl font-black uppercase text-[10px] tracking-widest h-full data-[state=active]:bg-white data-[state=active]:shadow-sm">Итоги</TabsTriggerUI>
                  </TabsListUI>

                  <TabsContentUI value="expenses" className="space-y-4 animate-in fade-in duration-300">
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Найти расход..." 
                        className="h-14 rounded-2xl bg-white shadow-sm border-none pl-12 pr-6 font-medium"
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
                            className="border-none shadow-sm rounded-3xl bg-white cursor-pointer hover:bg-muted/10 hover:translate-x-1 transition-all"
                            onClick={() => { setEditingExpense(expense); setShowAddExpense(true); }}
                          >
                            <CardContent className="p-5 flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="h-14 w-14 rounded-2xl bg-primary/5 flex items-center justify-center text-primary font-black text-xl">
                                  {expense.description[0].toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <h4 className="font-bold text-base truncate text-foreground">{expense.description}</h4>
                                  <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">{expense.date}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-xl font-black text-primary tracking-tight">{(Number(expense.amount) || 0).toLocaleString()} {expense.currency}</p>
                                <div className="flex items-center justify-end gap-1.5 mt-1">
                                  <div className="h-3.5 w-3.5 rounded-full bg-muted-foreground/20 flex items-center justify-center text-[7px] font-black text-muted-foreground">
                                    {activeTrip.participants?.find(p => p.id === expense.paidBy)?.name[0] || '?'}
                                  </div>
                                  <span className="text-[9px] text-muted-foreground font-black uppercase">
                                    {activeTrip.participants?.find(p => p.id === expense.paidBy)?.name || '?'}
                                  </span>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      {tripExpenses.length === 0 && (
                        <div className="py-24 text-center space-y-4">
                          <div className="mx-auto h-20 w-20 bg-muted rounded-full flex items-center justify-center text-muted-foreground/40">
                            <Plus className="h-10 w-10" />
                          </div>
                          <p className="font-black uppercase text-[10px] text-muted-foreground tracking-widest">Трат пока нет</p>
                          <Button onClick={() => setShowAddExpense(true)} variant="outline" className="rounded-full font-bold">Добавить первую</Button>
                        </div>
                      )}
                    </div>
                  </TabsContentUI>

                  <TabsContentUI value="settle" className="animate-in fade-in duration-300">
                    <SettlementDashboard 
                      trip={activeTrip} 
                      expenses={tripExpenses} 
                      currentUser={currentUser}
                      onEditExpense={(expense) => { setEditingExpense(expense); setShowAddExpense(true); }}
                    />
                  </TabsContentUI>
                </TabsUI>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
                {trips.length > 0 ? trips.map((trip: Trip) => (
                  <div key={trip.id} className="relative group hover:scale-[1.02] transition-transform duration-300">
                    <Card 
                      className="border-none shadow-xl rounded-[3rem] bg-white cursor-pointer hover:shadow-2xl transition-all overflow-hidden h-full" 
                      onClick={() => setActiveTripId(trip.id)}
                    >
                      <CardContent className="p-8">
                        <div className="flex justify-between items-start mb-6">
                          <div className="h-16 w-16 rounded-[1.5rem] bg-primary/5 flex items-center justify-center text-primary">
                            <MapPin className="h-8 w-8" />
                          </div>
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-10 w-10 rounded-xl bg-white/90 backdrop-blur shadow-sm hover:bg-primary hover:text-white"
                              onClick={(e) => { 
                                e.stopPropagation(); 
                                handleShareTrip(trip); 
                              }}
                            >
                              <Share2 className="h-5 w-5" />
                            </Button>
                          </div>
                        </div>
                        <h3 className="text-2xl font-black text-foreground truncate mb-2 tracking-tight">{trip.name}</h3>
                        <div className="flex items-center gap-2 text-muted-foreground text-[10px] font-black uppercase tracking-widest">
                          <Calendar className="h-3 w-3" /> 
                          <span>{trip.startDate} — {trip.endDate}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )) : (
                  <div className="col-span-full py-20 text-center space-y-4">
                    <div className="mx-auto h-24 w-24 bg-muted/50 rounded-full flex items-center justify-center text-muted-foreground">
                       <Globe className="h-12 w-12" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-black uppercase text-xs tracking-[0.2em]">Поездок пока нет</p>
                      <p className="text-xs text-muted-foreground">Создайте первую или попросите друга добавить вас по Email</p>
                    </div>
                  </div>
                )}
                <Card 
                  className="border-2 border-dashed border-primary/20 bg-primary/5 rounded-[3rem] cursor-pointer flex flex-col items-center justify-center py-20 group hover:bg-primary/[0.08] transition-all hover:scale-[1.02]"
                  onClick={() => setShowAddTrip(true)}
                >
                  <div className="h-16 w-16 rounded-full bg-white flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform text-primary">
                    <Plus className="h-8 w-8" />
                  </div>
                  <span className="font-black text-primary text-[10px] uppercase tracking-[0.2em]">Новая поездка</span>
                </Card>
              </div>
            )}
          </div>
        </ScrollArea>
        
        <div className="fixed bottom-6 left-6 z-[200]">
          <Badge variant="outline" className="bg-white/90 backdrop-blur-sm rounded-full px-4 py-1.5 text-[8px] font-black uppercase text-muted-foreground tracking-[0.2em] shadow-lg border-primary/10">
            {APP_VERSION}
          </Badge>
        </div>
      </main>

      <AlertDialog open={!!tripToDelete} onOpenChange={(open) => !open && setTripToDelete(null)}>
        <AlertDialogContent className="rounded-[3rem] z-[1000] border-none shadow-2xl p-10 max-w-sm">
          <AlertDialogHeader className="space-y-6">
            <div className="h-24 w-24 rounded-full bg-destructive/10 flex items-center justify-center text-destructive mx-auto">
              <Trash2 className="h-12 w-12" />
            </div>
            <div className="text-center space-y-2">
              <AlertDialogTitle className="font-black text-3xl">Удалить?</AlertDialogTitle>
              <AlertDialogDescription className="font-bold text-muted-foreground text-base px-2">
                Эта поездка исчезнет из вашего кабинета навсегда.
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-3 mt-10">
            <AlertDialogAction 
              onClick={confirmDeleteTrip}
              className="rounded-2xl h-16 bg-destructive text-white font-black text-lg hover:bg-destructive/90 w-full shadow-lg shadow-destructive/20"
            >
              Удалить
            </AlertDialogAction>
            <AlertDialogCancel className="rounded-2xl h-16 font-black text-lg border-none bg-muted hover:bg-muted/80 w-full">Отмена</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {showAddTrip && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in zoom-in duration-300">
          <Card className="w-full max-w-lg bg-white rounded-[3.5rem] p-10 shadow-2xl border-none">
            <form onSubmit={(e: any) => handleAddTrip(
              e, 
              db!, 
              currentUser!, 
              newTripParticipants.map(p => ({ id: 'p_' + Math.random().toString(36).substring(2, 9), ...p })), 
              () => setShowAddTrip(false), 
              setShowAddTrip, 
              setNewTripParticipants, 
              toast
            )} className="space-y-8">
              <div className="flex justify-between items-center">
                <h3 className="text-3xl font-black text-foreground tracking-tight">Новая поездка</h3>
                <Button variant="ghost" size="icon" type="button" onClick={() => setShowAddTrip(false)} className="rounded-full bg-muted/50"><X className="h-6 w-6" /></Button>
              </div>
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Название поездки</Label>
                  <Input name="name" placeholder="Например: Отпуск в Таиланде" required className="h-14 rounded-2xl bg-muted/30 border-none font-bold text-lg px-6" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Дата начала</Label>
                    <Input name="start" type="date" required className="h-14 rounded-2xl bg-muted/30 border-none font-bold px-6" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Дата конца</Label>
                    <Input name="end" type="date" required className="h-14 rounded-2xl bg-muted/30 border-none font-bold px-6" />
                  </div>
                </div>

                <div className="space-y-4 pt-6 border-t border-dashed">
                  <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Участники группы</Label>
                  <p className="text-[9px] text-muted-foreground leading-tight px-1">Добавьте Email друга, чтобы он увидел эту поездку в своем кабинете.</p>
                  <div className="flex flex-col gap-2">
                    <Input 
                      placeholder="Имя друга" 
                      value={pName} 
                      onChange={e => setPName(e.target.value)} 
                      className="h-12 rounded-xl bg-muted/20 border-none px-4 font-bold"
                    />
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Email друга (для доступа)" 
                        value={pEmail} 
                        onChange={e => setPEmail(e.target.value)} 
                        className="h-12 flex-1 rounded-xl bg-muted/20 border-none px-4 font-bold"
                      />
                      <Button 
                        type="button" 
                        onClick={() => { 
                          if(pName){ 
                            setNewTripParticipants([...newTripParticipants, {name: pName, email: pEmail}]); 
                            setPName(''); 
                            setPEmail(''); 
                          } 
                        }} 
                        className="h-12 w-12 rounded-xl bg-primary text-white shadow-md"
                      >
                        <Plus className="h-6 w-6" />
                      </Button>
                    </div>
                  </div>
                  
                  <ScrollArea className={cn("max-h-40 transition-all", newTripParticipants.length > 0 ? "h-auto" : "h-0")}>
                    <div className="grid grid-cols-1 gap-2">
                      {newTripParticipants.map((p, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-primary/5 rounded-2xl border border-primary/10">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-[10px] font-black">
                              {p.name[0]}
                            </div>
                            <div className="flex flex-col">
                              <span className="text-xs font-bold text-foreground">{p.name}</span>
                              <span className="text-[9px] text-muted-foreground truncate max-w-[150px]">{p.email}</span>
                            </div>
                          </div>
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setNewTripParticipants(newTripParticipants.filter((_, i) => i !== idx))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </div>
              
              <div className="flex gap-4 pt-4">
                <Button type="button" variant="ghost" onClick={() => setShowAddTrip(false)} className="flex-1 h-16 rounded-2xl font-black uppercase text-[10px] tracking-widest">Отмена</Button>
                <Button type="submit" className="flex-1 h-16 rounded-2xl bg-primary text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-primary/20">Создать</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {(showAddExpense || editingExpense) && (
        <div className="fixed inset-0 z-[160] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in slide-in-from-bottom-10 duration-500">
          <div className="w-full max-w-lg bg-white rounded-t-[3.5rem] sm:rounded-[3.5rem] p-3 shadow-2xl">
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
        <DialogContent className="max-w-sm rounded-[3.5rem] p-12 z-[200] border-none shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-3xl font-black text-center mb-10 tracking-tight">Профиль</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-8 mb-12">
            <div className="h-32 w-32 rounded-full bg-primary/10 flex items-center justify-center text-primary text-5xl font-black shadow-inner ring-4 ring-primary/5">
              {currentUser?.name[0] || 'U'}
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-2xl font-black text-foreground tracking-tight">{currentUser?.name}</h3>
              <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">{currentUser?.email}</p>
            </div>
          </div>
          <Button 
            variant="destructive" 
            onClick={doLogout} 
            className="w-full h-16 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-lg shadow-destructive/10"
          >
            <LogOut className="h-5 w-5 mr-3" /> Выйти
          </Button>
        </DialogContent>
      </Dialog>
      
      {showEditTrip && tripToEdit && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-in zoom-in duration-300">
          <Card className="w-full max-w-lg bg-white rounded-[3.5rem] p-10 shadow-2xl border-none">
            <form onSubmit={(e: any) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const updatedParticipants = [
                ...tripToEdit.participants,
                ...newParticipantsForEdit.map(p => ({ ...p, id: 'p_' + Math.random().toString(36).substring(2, 9) }))
              ];

              updateTrip(db!, tripToEdit.id, {
                name: fd.get('name') as string,
                startDate: fd.get('start') as string,
                endDate: fd.get('end') as string,
                participants: updatedParticipants,
              }).then(() => {
                setShowEditTrip(false);
                setNewParticipantsForEdit([]);
                toast({ title: "Обновлено" });
              }).catch(() => {
                toast({ title: "Ошибка", variant: "destructive" });
              });
            }} className="space-y-8">
              <div className="flex justify-between items-center">
                <h3 className="text-3xl font-black tracking-tight">Настройки</h3>
                <Button variant="ghost" size="icon" type="button" onClick={() => setShowEditTrip(false)} className="rounded-full bg-muted/50"><X className="h-5 w-5" /></Button>
              </div>
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Название поездки</Label>
                  <Input name="name" defaultValue={tripToEdit.name} required className="h-14 rounded-2xl bg-muted/30 border-none font-bold text-lg px-6" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Дата начала</Label>
                    <Input name="start" type="date" defaultValue={tripToEdit.startDate} required className="h-14 rounded-2xl bg-muted/30 border-none font-bold px-6" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Дата конца</Label>
                    <Input name="end" type="date" defaultValue={tripToEdit.endDate} required className="h-14 rounded-2xl bg-muted/30 border-none font-bold px-6" />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-6 border-t border-dashed">
                  <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Добавить участника</Label>
                   <div className="flex flex-col gap-2">
                    <Input 
                      placeholder="Имя" 
                      value={editPName} 
                      onChange={e => setEditPName(e.target.value)} 
                      className="h-12 rounded-xl bg-muted/20 border-none px-4 font-bold"
                    />
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Email (для доступа)" 
                        value={editPEmail} 
                        onChange={e => setEditPEmail(e.target.value)} 
                        className="h-12 flex-1 rounded-xl bg-muted/20 border-none px-4 font-bold"
                      />
                      <Button 
                        type="button" 
                        onClick={() => { 
                          if(editPName){ 
                            setNewParticipantsForEdit([...newParticipantsForEdit, {name: editPName, email: editPEmail}]); 
                            setEditPName(''); 
                            setEditPEmail(''); 
                          } 
                        }} 
                        className="h-12 w-12 rounded-xl bg-primary text-white shadow-md"
                      >
                        <Plus className="h-6 w-6" />
                      </Button>
                    </div>
                  </div>
                  
                  <ScrollArea className={cn("max-h-40 transition-all", newParticipantsForEdit.length > 0 ? "h-auto" : "h-0")}>
                    <div className="grid grid-cols-1 gap-2">
                      {newParticipantsForEdit.map((p, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-primary/5 rounded-2xl border border-primary/10">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-[10px] font-black">
                              {p.name[0]}
                            </div>
                            <div className="flex flex-col">
                              <span className="text-xs font-bold text-foreground">{p.name}</span>
                              <span className="text-[9px] text-muted-foreground truncate max-w-[150px]">{p.email}</span>
                            </div>
                          </div>
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setNewParticipantsForEdit(newParticipantsForEdit.filter((_, i) => i !== idx))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>

              <div className="space-y-4 pt-6">
                <Button type="submit" className="w-full h-16 rounded-2xl bg-primary text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-primary/20">Сохранить</Button>
                {tripToEdit.ownerId === currentUser.id && (
                  <Button 
                    type="button" 
                    variant="destructive"
                    className="w-full h-16 rounded-2xl font-black uppercase text-[10px] tracking-widest bg-destructive/10 text-destructive hover:bg-destructive hover:text-white transition-all" 
                    onClick={() => setTripToDelete(tripToEdit.id)}
                  >
                    <Trash2 className="h-4 w-4 mr-2" /> Удалить поездку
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