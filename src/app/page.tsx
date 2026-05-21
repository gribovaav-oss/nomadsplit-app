'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  ChevronRight,
  Calendar, 
  Users, 
  Search,
  LayoutDashboard,
  Receipt,
  Menu,
  UserPlus,
  Trash2,
  ShieldCheck,
  Settings,
  AlertTriangle,
  X,
  User,
  ArrowLeft,
  MapPin,
  Share2,
  Download,
  Smartphone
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
import { useToast } from "@/hooks/use-toast";
import { useFirestore, useCollection, useUser } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, query, orderBy, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function NomadSplitApp() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user: authUser } = useUser();
  
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddTrip, setShowAddTrip] = useState(false);
  const [showEditTrip, setShowEditTrip] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showManageParticipants, setShowManageParticipants] = useState(false);
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  const [editingUserName, setEditingUserName] = useState('');
  const [newTripParticipants, setNewTripParticipants] = useState<Participant[]>([]);
  const [tempPartName, setTempPartName] = useState('');
  const [tempAdminId, setTempAdminId] = useState<string>('');
  const [newParticipantName, setNewParticipantName] = useState('');
  const [newParticipantEmail, setNewParticipantEmail] = useState('');

  // PWA Install Prompt handling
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
        description: "Нажмите на три точки в браузере и выберите 'Установить приложение'.",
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

  const activeTrip = trips.find(t => t.id === activeTripId);
  const filteredExpenses = tripExpenses.filter(e => 
    e.description.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const currentUser = useMemo(() => {
    if (authUser) {
      return { id: authUser.uid, name: authUser.displayName || 'Пользователь', email: authUser.email || '' };
    }
    return { id: 'temp-user', name: 'Гость', email: 'guest@example.com' };
  }, [authUser]);

  useEffect(() => {
    if (currentUser && !tempAdminId) {
      setTempAdminId(currentUser.id);
    }
  }, [currentUser, tempAdminId]);

  const isOwner = activeTrip && activeTrip.ownerId === currentUser.id;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedTripId = params.get('tripId');
    if (sharedTripId) {
      setActiveTripId(sharedTripId);
    }
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowProfileSettings(false);
  };

  const handleExportData = () => {
    const data = {
      trips,
      activeTrip: activeTrip || null,
      expenses: tripExpenses
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nomadsplit-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({
      title: "Данные экспортированы",
      description: "Файл JSON сохранен на ваше устройство.",
    });
  };

  const handleAddTrip = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!db) return;

    const formData = new FormData(e.currentTarget);
    const tripId = Math.random().toString(36).substr(2, 9);
    const newTrip: Trip = {
      id: tripId,
      name: formData.get('name') as string,
      startDate: formData.get('start') as string,
      endDate: formData.get('end') as string,
      participants: [currentUser, ...newTripParticipants],
      ownerId: tempAdminId || currentUser.id
    };
    
    setDoc(doc(db, 'trips', tripId), newTrip)
      .catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `trips/${tripId}`,
          operation: 'create',
          requestResourceData: newTrip
        }));
      });

    setActiveTripId(tripId);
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
    setNewTripParticipants(prev => prev.filter(p => p.id !== id));
  };

  const handleUpdateTrip = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeTrip || !db) return;
    const formData = new FormData(e.currentTarget);
    const updatedData = {
      name: formData.get('name') as string,
      startDate: formData.get('start') as string,
      endDate: formData.get('end') as string,
    };
    
    updateDoc(doc(db, 'trips', activeTrip.id), updatedData)
      .catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `trips/${activeTrip.id}`,
          operation: 'update',
          requestResourceData: updatedData
        }));
      });
    setShowEditTrip(false);
  };

  const handleDeleteTrip = () => {
    if (!activeTripId || !db) return;
    deleteDoc(doc(db, 'trips', activeTripId))
      .catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `trips/${activeTripId}`,
          operation: 'delete'
        }));
      });
    setActiveTripId(null);
    setShowDeleteConfirm(false);
    setShowEditTrip(false);
  };

  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || !newParticipantName || !db) return;

    const newParticipant: Participant = {
      id: Math.random().toString(36).substr(2, 9),
      name: newParticipantName,
      email: newParticipantEmail || `${newParticipantName.toLowerCase().replace(/\s+/g, '.')}@example.com`
    };

    updateDoc(doc(db, 'trips', activeTrip.id), {
      participants: arrayUnion(newParticipant)
    }).catch(err => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: `trips/${activeTrip.id}`,
        operation: 'update',
        requestResourceData: { participants: 'arrayUnion' }
      }));
    });

    setNewParticipantName('');
    setNewParticipantEmail('');
  };

  const handleRemoveParticipant = (participantId: string) => {
    if (!activeTrip || participantId === currentUser?.id || !db) return;
    
    const participantToRemove = activeTrip.participants.find(p => p.id === participantId);
    if (!participantToRemove) return;

    updateDoc(doc(db, 'trips', activeTrip.id), {
      participants: arrayRemove(participantToRemove)
    }).catch(err => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: `trips/${activeTrip.id}`,
        operation: 'update',
        requestResourceData: { participants: 'arrayRemove' }
      }));
    });
  };

  const handleSaveExpense = (expenseData: Partial<Expense>) => {
    if (!db || !activeTripId) return;

    if (editingExpense) {
      setDoc(doc(db, 'trips', activeTripId, 'expenses', editingExpense.id), {
        ...editingExpense,
        ...expenseData
      }, { merge: true }).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `trips/${activeTripId}/expenses/${editingExpense.id}`,
          operation: 'update',
          requestResourceData: expenseData
        }));
      });
    } else {
      const expenseId = Math.random().toString(36).substr(2, 9);
      const newExpense = {
        ...expenseData,
        id: expenseId,
        tripId: activeTripId,
        createdAt: new Date().toISOString()
      };
      setDoc(doc(db, 'trips', activeTripId, 'expenses', expenseId), newExpense)
        .catch(err => {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: `trips/${activeTripId}/expenses/${expenseId}`,
            operation: 'create',
            requestResourceData: newExpense
          }));
        });
    }
    setShowAddExpense(false);
    setEditingExpense(undefined);
  };

  const handleDeleteExpense = (id: string) => {
    if (!db || !activeTripId) return;
    deleteDoc(doc(db, 'trips', activeTripId, 'expenses', id))
      .catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: `trips/${activeTripId}/expenses/${id}`,
          operation: 'delete'
        }));
      });
  };

  const handleShare = async () => {
    if (!activeTrip) return;
    
    const shareUrl = `${window.location.origin}${window.location.pathname}?tripId=${activeTrip.id}`;
    
    const shareData = {
      title: activeTrip.name,
      text: `Присоединяйся к моей поездке "${activeTrip.name}"!`,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast({
          title: "Ссылка скопирована",
          description: "Отправьте её друзьям!",
        });
      }
    } catch (err) {
      console.error('Ошибка при попытке поделиться:', err);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className={`bg-white border-r transition-all duration-300 z-[100] fixed inset-y-0 left-0 shadow-2xl ${isSidebarOpen ? 'w-full xs:w-72' : 'w-0 -translate-x-full'}`}>
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center justify-end mb-8">
            <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl" onClick={() => setIsSidebarOpen(false)}>
              <X className="h-6 w-6" />
            </Button>
          </div>

          <ScrollArea className="flex-1 -mx-2 px-2">
            <div className="space-y-6">
              <div>
                <h2 className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-4 ml-2">ВАШИ ПОЕЗДКИ</h2>
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      setActiveTripId(null);
                      setIsSidebarOpen(false);
                      window.history.pushState({}, '', window.location.pathname);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-4 rounded-2xl transition-all ${activeTripId === null ? 'bg-primary/10 text-primary shadow-sm' : 'hover:bg-muted text-muted-foreground'}`}
                  >
                    <MapPin className={`h-5 w-5 ${activeTripId === null ? 'text-primary' : 'text-muted-foreground/50'}`} />
                    <span className="text-sm font-bold truncate flex-1 text-left">Все путешествия</span>
                  </button>
                  {trips.map(trip => (
                    <button
                      key={trip.id}
                      onClick={() => {
                        setActiveTripId(trip.id);
                        setIsSidebarOpen(false);
                        window.history.pushState({}, '', `?tripId=${trip.id}`);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-4 rounded-2xl transition-all ${activeTripId === trip.id ? 'bg-primary/10 text-primary shadow-sm' : 'hover:bg-muted text-muted-foreground'}`}
                    >
                      <div className={`h-2.5 w-2.5 rounded-full ${activeTripId === trip.id ? 'bg-primary' : 'bg-muted-foreground/30'}`} />
                      <span className="text-sm font-bold truncate flex-1 text-left">{trip.name}</span>
                      {trip.ownerId === currentUser.id && <ShieldCheck className="h-4 w-4 text-primary" />}
                    </button>
                  ))}
                  <button 
                    onClick={() => {setShowAddTrip(true); setIsSidebarOpen(false)}}
                    className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl text-accent hover:bg-accent/10 transition-all font-black text-sm"
                  >
                    <Plus className="h-5 w-5" />
                    Новая поездка
                  </button>
                </div>
              </div>

              {deferredPrompt && (
                <div className="pt-6 border-t">
                  <Button 
                    variant="outline" 
                    onClick={handleInstallApp}
                    className="w-full h-14 rounded-2xl flex items-center justify-center gap-2 border-dashed border-primary/40 text-primary font-bold"
                  >
                    <Smartphone className="h-5 w-5" />
                    Установить на телефон
                  </Button>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="pt-6 border-t mt-auto">
            <button 
              onClick={() => {
                setEditingUserName(currentUser.name);
                setShowProfileSettings(true);
                setIsSidebarOpen(false);
              }}
              className="w-full flex items-center gap-4 p-4 bg-muted/40 rounded-3xl text-left border border-transparent hover:border-primary/20 transition-all"
            >
              <div className="h-12 w-12 rounded-full bg-accent flex items-center justify-center text-white font-black shadow-md">
                {currentUser.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black truncate">{currentUser.name}</p>
                <p className="text-[10px] text-muted-foreground truncate uppercase font-bold tracking-tight">{currentUser.email}</p>
              </div>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full bg-background relative">
        <header className="h-20 bg-white/80 backdrop-blur-lg border-b flex items-center justify-between px-6 shrink-0 z-40 sticky top-0">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            {activeTripId ? (
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50 hover:bg-muted" onClick={() => {setActiveTripId(null); window.history.pushState({}, '', window.location.pathname)}}>
                <ArrowLeft className="h-6 w-6" />
              </Button>
            ) : (
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50 hover:bg-muted" onClick={() => setIsSidebarOpen(true)}>
                <Menu className="h-6 w-6" />
              </Button>
            )}
            
            <div className="flex flex-col ml-2 overflow-hidden">
              <span className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-0.5">
                {activeTripId ? 'Путешествие' : 'Главная'}
              </span>
              <span className="font-bold text-foreground truncate text-lg">
                {activeTripId ? (activeTrip?.name || 'Загрузка...') : 'Мои поездки'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeTripId ? (
              <Button className="bg-primary hover:bg-primary/90 text-white shadow-xl shadow-primary/20 rounded-2xl h-12 w-12 sm:w-auto sm:px-6 shrink-0" onClick={() => {setEditingExpense(undefined); setShowAddExpense(true)}}>
                <Plus className="h-6 w-6 sm:mr-2" />
                <span className="hidden sm:inline font-bold">Расход</span>
              </Button>
            ) : (
              <Button className="bg-primary hover:bg-primary/90 text-white shadow-xl shadow-primary/20 rounded-2xl h-12 w-12 sm:w-auto sm:px-6 shrink-0" onClick={() => setShowAddTrip(true)}>
                <Plus className="h-6 w-6 sm:mr-2" />
                <span className="hidden sm:inline font-bold">Новая поездка</span>
              </Button>
            )}
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto p-6 md:p-10">
            {activeTripId ? (
              activeTrip ? (
                <Tabs defaultValue="expenses" className="space-y-10">
                  <div className="flex flex-col gap-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <h2 className="text-3xl font-headline font-black text-foreground">{activeTrip.name}</h2>
                          <div className="flex gap-2">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-10 w-10 text-muted-foreground hover:text-primary bg-white shadow-sm border rounded-2xl"
                              onClick={handleShare}
                            >
                              <Share2 className="h-5 w-5" />
                            </Button>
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
                      <TabsTrigger value="expenses" className="rounded-[1.2rem] flex items-center justify-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-xl font-bold transition-all h-full">
                        <Receipt className="h-5 w-5" /> Расходы
                      </TabsTrigger>
                      <TabsTrigger value="settle" className="rounded-[1.2rem] flex items-center justify-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-xl font-bold transition-all h-full">
                        <LayoutDashboard className="h-5 w-5" /> Расчеты
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent value="expenses" className="space-y-6 m-0 animate-in fade-in duration-300">
                    <div className="relative">
                      <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input 
                        placeholder="Найти по названию..." 
                        className="pl-14 bg-white border-none shadow-sm h-16 rounded-2xl text-lg font-medium"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      {filteredExpenses.length === 0 ? (
                        <Card className="border-none shadow-sm py-20 text-center bg-white/50 backdrop-blur-sm rounded-[3rem]">
                          <CardContent>
                            <div className="mx-auto h-24 w-24 bg-muted rounded-full flex items-center justify-center mb-6">
                              <Receipt className="h-12 w-12 text-muted-foreground/50" />
                            </div>
                            <h3 className="text-2xl font-black mb-3 font-headline">Расходов пока нет</h3>
                            <p className="text-muted-foreground mb-10 max-w-xs mx-auto">Нажмите кнопку «Добавить», чтобы зафиксировать вашу первую трату.</p>
                            <Button onClick={() => setShowAddExpense(true)} className="bg-accent hover:bg-accent/90 rounded-2xl px-12 h-16 text-lg font-bold shadow-xl shadow-accent/20">Добавить расход</Button>
                          </CardContent>
                        </Card>
                      ) : (
                        filteredExpenses.map(expense => (
                          <Card key={expense.id} className="group border-none shadow-sm hover:shadow-xl transition-all rounded-[2rem] bg-white overflow-hidden cursor-pointer" onClick={() => {setEditingExpense(expense); setShowAddExpense(true)}}>
                            <CardContent className="p-6 flex items-center justify-between gap-4">
                              <div className="flex items-center gap-5 flex-1 min-w-0">
                                <div className="h-16 w-16 rounded-2xl bg-primary/5 flex items-center justify-center text-primary font-black text-2xl shrink-0">
                                  {expense.description[0].toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <h4 className="font-black text-foreground truncate text-xl">{expense.description}</h4>
                                  <p className="text-xs text-muted-foreground flex items-center gap-2 mt-1.5 font-bold">
                                    <span>{expense.date}</span>
                                    <span>•</span>
                                    <span className="truncate">Платил: {activeTrip.participants.find(p => p.id === expense.paidBy)?.name}</span>
                                  </p>
                                </div>
                              </div>
                              
                              <div className="text-right shrink-0">
                                <div className="text-2xl font-black text-primary leading-tight">{expense.amount.toLocaleString()} {expense.currency}</div>
                                <div className="flex items-center justify-end gap-3 mt-3">
                                  {(isOwner || expense.paidBy === currentUser.id) && (
                                    <>
                                      <button onClick={(e) => {e.stopPropagation(); setEditingExpense(expense); setShowAddExpense(true)}} className="h-10 w-10 flex items-center justify-center text-muted-foreground hover:text-accent bg-muted/40 rounded-full"><Settings className="h-4 w-4" /></button>
                                      <button onClick={(e) => {e.stopPropagation(); handleDeleteExpense(expense.id)}} className="h-10 w-10 flex items-center justify-center text-muted-foreground hover:text-destructive bg-muted/40 rounded-full"><Trash2 className="h-4 w-4" /></button>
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
                <div className="flex flex-col items-center justify-center py-20">
                   <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                   <p className="font-bold">Загружаем путешествие...</p>
                </div>
              )
            ) : (
              <div className="space-y-10 animate-in fade-in duration-700">
                <div className="flex flex-col items-start gap-4 mb-10">
                  <h2 className="text-4xl font-headline font-black text-foreground">Мои путешествия</h2>
                  <p className="text-muted-foreground text-lg font-medium">Куда отправимся в следующий раз?</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {trips.length > 0 ? (
                    trips.map(trip => (
                      <Card 
                        key={trip.id} 
                        className="group border-none shadow-sm hover:shadow-2xl transition-all rounded-[2.5rem] bg-white overflow-hidden cursor-pointer active:scale-[0.98] border-2 border-transparent hover:border-primary/10"
                        onClick={() => {setActiveTripId(trip.id); window.history.pushState({}, '', `?tripId=${trip.id}`)}}
                      >
                        <CardContent className="p-8">
                          <div className="flex justify-between items-start mb-6">
                            <div className="h-16 w-16 rounded-[1.5rem] bg-primary/5 flex items-center justify-center text-primary shadow-inner">
                              <MapPin className="h-8 w-8" />
                            </div>
                            {trip.ownerId === currentUser.id && (
                              <Badge className="bg-primary/10 text-primary border-none text-[8px] font-black uppercase px-3 py-1.5 tracking-[0.2em] rounded-full">Админ</Badge>
                            )}
                          </div>
                          <h3 className="text-2xl font-black mb-2 truncate font-headline">{trip.name}</h3>
                          <div className="flex flex-col gap-3 text-sm font-bold text-muted-foreground">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-primary/60" />
                              {trip.startDate} — {trip.endDate}
                            </div>
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-accent/60" />
                              {trip.participants.length} участников
                            </div>
                          </div>
                          <div className="mt-8 pt-6 border-t flex items-center justify-between">
                            <span className="text-xs font-black text-primary uppercase tracking-widest">Открыть детали</span>
                            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all">
                              <ChevronRight className="h-5 w-5" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  ) : null}

                  <Card 
                    className="group border-2 border-dashed border-muted-foreground/20 hover:border-accent/40 transition-all rounded-[2.5rem] bg-muted/5 cursor-pointer flex items-center justify-center py-12"
                    onClick={() => setShowAddTrip(true)}
                  >
                    <CardContent className="text-center p-8">
                      <div className="mx-auto h-20 w-20 bg-accent/10 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                        <Plus className="h-10 w-10 text-accent" />
                      </div>
                      <h3 className="text-xl font-black mb-2 font-headline">Новая поездка</h3>
                      <p className="text-muted-foreground text-sm font-medium">Добавьте свое новое приключение</p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      {/* Диалоги */}
      <Dialog open={showProfileSettings} onOpenChange={setShowProfileSettings}>
        <DialogContent className="max-w-md rounded-[3rem] p-10">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-4 text-3xl font-headline font-black text-primary mb-4">
              <User className="h-8 w-8" />
              Ваш профиль
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateProfile} className="space-y-6 py-4">
            <div className="space-y-4">
              <Label className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground ml-4">Имя в приложении</Label>
              <Input 
                value={editingUserName} 
                onChange={(e) => setEditingUserName(e.target.value)} 
                required 
                className="h-16 rounded-[1.5rem] px-8 text-xl font-bold bg-muted/20 border-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="space-y-4">
              <Label className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground ml-4">Email (ID)</Label>
              <Input value={currentUser.email} disabled className="h-16 rounded-[1.5rem] px-8 bg-muted/50 opacity-60 font-medium border-none" />
            </div>

            <div className="pt-4 space-y-4">
               <Label className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground ml-4">Инструменты</Label>
               <div className="grid grid-cols-1 gap-3">
                 <Button 
                   type="button" 
                   variant="outline" 
                   onClick={handleExportData} 
                   className="w-full h-14 rounded-2xl flex items-center justify-center gap-2 border-dashed"
                 >
                   <Download className="h-5 w-5" />
                   Скачать данные (JSON)
                 </Button>
                 {deferredPrompt && (
                   <Button 
                     type="button" 
                     onClick={handleInstallApp} 
                     className="w-full h-14 rounded-2xl flex items-center justify-center gap-2 bg-accent shadow-lg shadow-accent/20"
                   >
                     <Smartphone className="h-5 w-5" />
                     Установить как приложение
                   </Button>
                 )}
               </div>
            </div>

            <DialogFooter className="gap-4 pt-6">
              <Button type="button" variant="ghost" onClick={() => setShowProfileSettings(false)} className="h-16 rounded-[1.5rem] flex-1 text-lg font-bold">Отмена</Button>
              <Button type="submit" className="bg-primary h-16 rounded-[1.5rem] flex-1 text-lg font-black shadow-xl shadow-primary/20">Сохранить</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showManageParticipants} onOpenChange={setShowManageParticipants}>
        <DialogContent className="max-w-md rounded-[3rem] p-10">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-4 text-3xl font-headline font-black text-accent mb-4">
              <Users className="h-8 w-8" />
              Команда
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-10">
            {isOwner ? (
              <form onSubmit={handleAddParticipant} className="space-y-4">
                <Label className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground ml-4">Добавить участника</Label>
                <div className="flex gap-3">
                  <Input 
                    placeholder="Имя друга" 
                    value={newParticipantName}
                    onChange={(e) => setNewParticipantName(e.target.value)}
                    required
                    className="h-16 rounded-[1.5rem] px-8 text-xl font-bold border-none bg-muted/20"
                  />
                  <Button type="submit" className="bg-accent hover:bg-accent/90 h-16 w-16 rounded-[1.5rem] shrink-0 p-0 shadow-xl shadow-accent/20">
                    <UserPlus className="h-8 w-8" />
                  </Button>
                </div>
              </form>
            ) : (
              <div className="bg-muted/40 p-6 rounded-[2rem] text-center border-2 border-dashed border-muted">
                <p className="text-sm font-bold text-muted-foreground">Только администратор может добавлять новых людей.</p>
              </div>
            )}

            <div className="space-y-5">
              <Label className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground ml-4">Участники ({activeTrip?.participants.length})</Label>
              <ScrollArea className="h-[320px] -mx-2 px-2">
                <div className="space-y-4">
                  {activeTrip?.participants.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-5 bg-white rounded-[2rem] border-2 border-muted/50 hover:border-primary/20 transition-all shadow-sm">
                      <div className="flex items-center gap-5 overflow-hidden">
                        <div className="h-12 w-12 rounded-full bg-primary flex items-center justify-center text-white font-black shrink-0 text-sm shadow-md">
                          {p.name[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="text-base font-black truncate">
                            {p.name} {p.id === currentUser.id ? '(Вы)' : ''}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate uppercase font-black tracking-tight">{p.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {p.id === activeTrip.ownerId && <Badge className="bg-primary/10 text-primary border-none text-[8px] font-black uppercase px-2 py-1 tracking-widest">Админ</Badge>}
                        {isOwner && p.id !== currentUser.id && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-10 w-10 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full"
                            onClick={() => handleRemoveParticipant(p.id)}
                          >
                            <Trash2 className="h-5 w-5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>
          <DialogFooter className="pt-6">
            <Button onClick={() => setShowManageParticipants(false)} className="w-full rounded-[1.5rem] h-16 text-lg font-black shadow-2xl">Готово</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditTrip} onOpenChange={setShowEditTrip}>
        <DialogContent className="max-w-md rounded-[3rem] p-10">
          <DialogHeader>
            <DialogTitle className="font-headline text-3xl font-black mb-4">Настройки поездки</DialogTitle>
          </DialogHeader>
          {activeTrip && (
            <form onSubmit={handleUpdateTrip} className="space-y-10 py-4">
              <div className="space-y-4">
                <Label className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground ml-4">Название путешествия</Label>
                <Input name="name" defaultValue={activeTrip.name} required className="h-16 rounded-[1.5rem] px-8 text-xl font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  <Label className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground ml-4">Начало</Label>
                  <Input name="start" type="date" defaultValue={activeTrip.startDate} required className="h-16 rounded-[1.5rem] px-6 font-bold" />
                </div>
                <div className="space-y-4">
                  <Label className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground ml-4">Конец</Label>
                  <Input name="end" type="date" defaultValue={activeTrip.endDate} required className="h-16 rounded-[1.5rem] px-6 font-bold" />
                </div>
              </div>
              
              <div className="pt-10 border-t mt-6">
                <div className="bg-destructive/5 p-8 rounded-[2.5rem] border-2 border-dashed border-destructive/20 text-center">
                  <Label className="text-destructive font-black flex items-center justify-center gap-3 mb-3 uppercase text-xs tracking-[0.2em]">
                    <AlertTriangle className="h-5 w-5" /> Опасная зона
                  </Label>
                  <p className="text-[11px] text-muted-foreground mb-8 font-bold leading-relaxed">Удаление поездки приведет к потере всех данных безвозвратно.</p>
                  <Button 
                    type="button" 
                    variant="destructive" 
                    className="w-full h-14 rounded-[1.5rem] font-black uppercase tracking-widest text-xs shadow-xl shadow-destructive/10"
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    Удалить поездку
                  </Button>
                </div>
              </div>

              <DialogFooter className="pt-6 gap-4">
                <Button type="button" variant="ghost" onClick={() => setShowEditTrip(false)} className="h-16 rounded-[1.5rem] flex-1 text-lg font-bold">Отмена</Button>
                <Button type="submit" className="bg-primary h-16 rounded-[1.5rem] flex-1 text-lg font-black shadow-xl shadow-primary/20">Сохранить</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent className="rounded-[3rem] p-12 max-w-sm">
          <AlertDialogHeader className="items-center text-center">
            <div className="h-24 w-24 bg-destructive/10 rounded-full flex items-center justify-center mb-8 text-destructive">
              <AlertTriangle className="h-12 w-12" />
            </div>
            <AlertDialogTitle className="text-3xl font-black mb-2">Удаляем?</AlertDialogTitle>
            <AlertDialogAction className="sr-only" onClick={handleDeleteTrip}>Да, удалить</AlertDialogAction>
            <AlertDialogDescription className="text-lg leading-relaxed font-bold">
              Поездка <strong>{activeTrip?.name}</strong> будет стерта навсегда.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col gap-4 mt-10">
            <Button onClick={handleDeleteTrip} className="bg-destructive hover:bg-destructive/90 rounded-[1.5rem] h-16 text-xl font-black w-full">
              Да, удалить
            </Button>
            <AlertDialogCancel className="rounded-[1.5rem] h-16 text-xl font-bold w-full border-none bg-muted/50">Отмена</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {(showAddExpense || editingExpense) && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="w-full max-w-lg animate-in slide-in-from-bottom-1/2 duration-500 h-[95vh] sm:h-auto overflow-y-auto no-scrollbar rounded-t-[3.5rem] sm:rounded-[3rem] bg-white">
            <ExpenseForm 
              tripId={activeTripId!}
              tripOwnerId={activeTrip?.ownerId || ''}
              participants={activeTrip?.participants || []}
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
          <Card className="w-full max-w-md animate-in slide-in-from-bottom-1/2 duration-500 h-[95vh] sm:h-auto overflow-y-auto no-scrollbar rounded-t-[3rem] sm:rounded-[3rem] bg-white border-none shadow-2xl">
            <form onSubmit={handleAddTrip} className="flex flex-col h-full">
              <div className="p-6 sm:p-8 flex-1">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-3xl font-headline font-black text-primary">Новая поездка</h3>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl bg-muted/50" onClick={() => setShowAddTrip(false)}>
                    <X className="h-6 w-6" />
                  </Button>
                </div>
                
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-4">Как назовем?</Label>
                      <Input name="name" placeholder="Напр. Отпуск на Бали" required className="h-14 rounded-2xl text-lg font-black px-6 shadow-sm border-none bg-muted/20 focus:bg-white" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-4">Начало</Label>
                        <Input name="start" type="date" required className="h-14 rounded-2xl px-4 font-black shadow-sm border-none bg-muted/20" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-4">Конец</Label>
                        <Input name="end" type="date" required className="h-14 rounded-2xl px-4 font-black shadow-sm border-none bg-muted/20" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-4">Кто едет с вами?</Label>
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Имя друга" 
                        value={tempPartName}
                        onChange={(e) => setTempPartName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTempParticipant())}
                        className="h-14 rounded-2xl px-6 text-lg font-bold border-none bg-muted/20"
                      />
                      <Button type="button" onClick={addTempParticipant} className="h-14 w-14 rounded-2xl shrink-0 bg-accent shadow-lg shadow-accent/20">
                        <Plus className="h-6 w-6" />
                      </Button>
                    </div>

                    <ScrollArea className="max-h-[160px] border-2 border-dashed rounded-[2rem] bg-muted/10 p-2">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between p-3 bg-white rounded-xl shadow-sm border border-primary/20">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-primary text-white text-[10px] flex items-center justify-center font-black">
                              {currentUser.name[0]}
                            </div>
                            <span className="text-sm font-black">{currentUser.name} (Вы)</span>
                          </div>
                          <ShieldCheck className="h-5 w-5 text-primary" />
                        </div>

                        {newTripParticipants.map(p => (
                          <div key={p.id} className="flex items-center justify-between p-3 bg-white rounded-xl shadow-sm border animate-in slide-in-from-right-4 duration-300">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-accent text-white text-[10px] flex items-center justify-center font-black">
                                {p.name[0]}
                              </div>
                              <span className="text-sm font-black">{p.name}</span>
                            </div>
                            <Button 
                              type="button" 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-muted-foreground hover:text-destructive bg-muted/30 rounded-full"
                              onClick={() => removeTempParticipant(p.id)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>

                  <div className="space-y-4">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-4">Администратор</Label>
                    <RadioGroup 
                      value={tempAdminId} 
                      onValueChange={setTempAdminId}
                      className="grid grid-cols-2 gap-2"
                    >
                      <div className={`flex items-center space-x-2 p-3 rounded-xl cursor-pointer border-2 transition-all ${tempAdminId === currentUser.id ? 'bg-primary/5 border-primary shadow-inner' : 'bg-white border-muted'}`}>
                        <RadioGroupItem value={currentUser.id} id={`new-admin-${currentUser.id}`} className="h-4 w-4" />
                        <Label htmlFor={`new-admin-${currentUser.id}`} className="flex-1 cursor-pointer truncate text-xs font-black">{currentUser.name}</Label>
                      </div>
                      {newTripParticipants.map(p => (
                        <div key={p.id} className={`flex items-center space-x-2 p-3 rounded-xl cursor-pointer border-2 transition-all ${tempAdminId === p.id ? 'bg-primary/5 border-primary shadow-inner' : 'bg-white border-muted'}`}>
                          <RadioGroupItem value={p.id} id={`new-admin-${p.id}`} className="h-4 w-4" />
                          <Label htmlFor={`new-admin-${p.id}`} className="flex-1 cursor-pointer truncate text-xs font-black">{p.name}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-muted/30 flex justify-end gap-3 sticky bottom-0">
                <Button type="button" variant="ghost" onClick={() => setShowAddTrip(false)} className="h-14 rounded-2xl text-lg font-bold px-8">Отмена</Button>
                <Button type="submit" className="bg-primary h-14 rounded-2xl text-lg font-black px-12 shadow-xl shadow-primary/30">Создать</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

const Loader2 = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </svg>
);
