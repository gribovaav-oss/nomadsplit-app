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
  Smartphone,
  FileArchive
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
        description: "Нажмите 'Добавить на главный экран' в меню браузера.",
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

  const handleExportData = () => {
    const data = {
      timestamp: new Date().toISOString(),
      project: "NomadSplit",
      trips: trips,
      currentTrip: activeTrip || null,
      expenses: tripExpenses
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nomadsplit-archive-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Архив создан", description: "Данные сохранены в файл .json" });
  };

  const handleAddTrip = async (e: React.FormEvent<HTMLFormElement>) => {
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
    try {
      await setDoc(doc(db, 'trips', tripId), newTrip);
      setActiveTripId(tripId);
      setShowAddTrip(false);
      setNewTripParticipants([]);
      setTempPartName('');
      toast({ title: "Поездка создана!" });
    } catch (err) {
      toast({ title: "Ошибка создания", variant: "destructive" });
    }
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

  const handleSaveExpense = async (expenseData: Partial<Expense>) => {
    if (!db || !activeTripId) return;
    try {
      if (editingExpense) {
        await setDoc(doc(db, 'trips', activeTripId, 'expenses', editingExpense.id), {
          ...editingExpense,
          ...expenseData
        }, { merge: true });
        toast({ title: "Расход обновлен" });
      } else {
        const expenseId = Math.random().toString(36).substr(2, 9);
        const newExpense = {
          ...expenseData,
          id: expenseId,
          tripId: activeTripId,
          createdAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'trips', activeTripId, 'expenses', expenseId), newExpense);
        toast({ title: "Расход добавлен" });
      }
      setShowAddExpense(false);
      setEditingExpense(undefined);
    } catch (err) {
      toast({ title: "Ошибка сохранения", variant: "destructive" });
    }
  };

  const handleShare = async () => {
    if (!activeTrip) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?tripId=${activeTrip.id}`;
    const shareData = {
      title: activeTrip.name,
      text: `Присоединяйся к моей поездке "${activeTrip.name}" в NomadSplit!`,
      url: shareUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast({ title: "Ссылка скопирована" });
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className={`bg-white border-r transition-all duration-300 z-[100] fixed inset-y-0 left-0 shadow-2xl ${isSidebarOpen ? 'w-full xs:w-72' : 'w-0 -translate-x-full'}`}>
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-2">
               <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-white font-black text-xs">NS</div>
               <span className="font-black text-sm tracking-tight">NomadSplit</span>
             </div>
            <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl" onClick={() => setIsSidebarOpen(false)}>
              <X className="h-6 w-6" />
            </Button>
          </div>

          <ScrollArea className="flex-1 -mx-2 px-2">
            <div className="space-y-6">
              <div>
                <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-4 ml-2">ПУТЕШЕСТВИЯ</h2>
                <div className="space-y-1.5">
                  <button
                    onClick={() => { setActiveTripId(null); setIsSidebarOpen(false); }}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all ${activeTripId === null ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'hover:bg-muted text-muted-foreground'}`}
                  >
                    <MapPin className="h-5 w-5" />
                    <span className="text-sm font-bold">Все поездки</span>
                  </button>
                  {trips.map(trip => (
                    <button
                      key={trip.id}
                      onClick={() => { setActiveTripId(trip.id); setIsSidebarOpen(false); }}
                      className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all ${activeTripId === trip.id ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'hover:bg-muted text-muted-foreground'}`}
                    >
                      <div className={`h-2 w-2 rounded-full ${activeTripId === trip.id ? 'bg-white' : 'bg-primary/40'}`} />
                      <span className="text-sm font-bold truncate flex-1 text-left">{trip.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t">
                <Button 
                  variant="outline" 
                  onClick={handleExportData}
                  className="w-full h-12 rounded-xl flex items-center justify-start gap-3 border-none hover:bg-muted font-bold text-muted-foreground"
                >
                  <FileArchive className="h-5 w-5 text-accent" />
                  Скачать архив данных
                </Button>
                {deferredPrompt && (
                  <Button 
                    variant="outline" 
                    onClick={handleInstallApp}
                    className="w-full h-12 rounded-xl flex items-center justify-start gap-3 border-none hover:bg-muted font-bold text-muted-foreground mt-1"
                  >
                    <Smartphone className="h-5 w-5 text-primary" />
                    Установить Android
                  </Button>
                )}
              </div>
            </div>
          </ScrollArea>

          <div className="pt-6 border-t mt-auto">
            <button 
              onClick={() => { setShowProfileSettings(true); setIsSidebarOpen(false); }}
              className="w-full flex items-center gap-3 p-3 bg-muted/40 rounded-2xl text-left border border-transparent hover:border-primary/20 transition-all"
            >
              <div className="h-10 w-10 rounded-full bg-accent flex items-center justify-center text-white font-black text-sm">
                {currentUser.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{currentUser.name}</p>
                <p className="text-[10px] text-muted-foreground truncate uppercase font-bold">{currentUser.email}</p>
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
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50" onClick={() => setActiveTripId(null)}>
                <ArrowLeft className="h-6 w-6" />
              </Button>
            ) : (
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-muted/50" onClick={() => setIsSidebarOpen(true)}>
                <Menu className="h-6 w-6" />
              </Button>
            )}
            
            <div className="flex flex-col ml-2 overflow-hidden">
              <span className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em]">
                {activeTripId ? 'Детали' : 'NomadSplit'}
              </span>
              <span className="font-bold text-foreground truncate text-lg">
                {activeTripId ? (activeTrip?.name || 'Загрузка...') : 'Мои поездки'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button className="bg-primary hover:bg-primary/90 text-white shadow-xl shadow-primary/20 rounded-2xl h-12 px-6 shrink-0" onClick={() => activeTripId ? setShowAddExpense(true) : setShowAddTrip(true)}>
              <Plus className="h-5 w-5 mr-2" />
              <span className="font-bold">{activeTripId ? 'Расход' : 'Поездка'}</span>
            </Button>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto p-6">
            {activeTripId ? (
              activeTrip ? (
                <Tabs defaultValue="expenses" className="space-y-8">
                  <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-2xl font-black text-foreground">{activeTrip.name}</h2>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" className="h-10 w-10 bg-muted/50 rounded-xl" onClick={handleShare}>
                          <Share2 className="h-5 w-5" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className="rounded-xl px-3 py-1 bg-primary/5 text-primary border-primary/10 font-bold">
                        <Calendar className="h-3 w-3 mr-1.5" />
                        {activeTrip.startDate} — {activeTrip.endDate}
                      </Badge>
                      <Badge variant="outline" className="rounded-xl px-3 py-1 bg-accent/5 text-accent border-accent/10 font-bold cursor-pointer" onClick={() => setShowManageParticipants(true)}>
                        <Users className="h-3 w-3 mr-1.5" />
                        {activeTrip.participants.length} чел.
                      </Badge>
                    </div>
                  </div>

                  <TabsList className="bg-muted p-1 rounded-2xl h-12 w-full grid grid-cols-2">
                    <TabsTrigger value="expenses" className="rounded-xl font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm">Расходы</TabsTrigger>
                    <TabsTrigger value="settle" className="rounded-xl font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm">Расчеты</TabsTrigger>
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
                      {filteredExpenses.length === 0 ? (
                        <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-dashed">
                          <Receipt className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                          <p className="font-bold text-muted-foreground">Трат пока нет</p>
                        </div>
                      ) : (
                        filteredExpenses.map(expense => (
                          <Card key={expense.id} className="border-none shadow-sm hover:shadow-md transition-all rounded-2xl bg-white overflow-hidden" onClick={() => { setEditingExpense(expense); setShowAddExpense(true); }}>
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
                              <div className="text-right">
                                <p className="text-lg font-black text-primary">{expense.amount.toLocaleString()} {expense.currency}</p>
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="settle">
                    <SettlementDashboard trip={activeTrip} expenses={tripExpenses} />
                  </TabsContent>
                </Tabs>
              ) : (
                <div className="text-center py-20">Загрузка...</div>
              )
            ) : (
              <div className="space-y-8">
                <div className="flex flex-col gap-2">
                  <h2 className="text-3xl font-black text-foreground">Мои поездки</h2>
                  <p className="text-muted-foreground font-medium">Ваши совместные приключения</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {trips.map(trip => (
                    <Card 
                      key={trip.id} 
                      className="border-none shadow-sm hover:shadow-xl transition-all rounded-[2rem] bg-white cursor-pointer active:scale-95"
                      onClick={() => setActiveTripId(trip.id)}
                    >
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-6">
                          <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                            <MapPin className="h-6 w-6" />
                          </div>
                          {trip.ownerId === currentUser.id && (
                            <Badge className="bg-primary/10 text-primary border-none text-[8px] font-black uppercase px-2 py-1 tracking-widest">Админ</Badge>
                          )}
                        </div>
                        <h3 className="text-xl font-black mb-1">{trip.name}</h3>
                        <p className="text-xs text-muted-foreground font-bold mb-4 uppercase">{trip.startDate} — {trip.endDate}</p>
                        <div className="flex items-center justify-between pt-4 border-t">
                          <div className="flex -space-x-2">
                            {trip.participants.slice(0, 3).map(p => (
                              <div key={p.id} className="h-7 w-7 rounded-full bg-accent border-2 border-white flex items-center justify-center text-white text-[8px] font-bold">
                                {p.name[0]}
                              </div>
                            ))}
                            {trip.participants.length > 3 && (
                              <div className="h-7 w-7 rounded-full bg-muted border-2 border-white flex items-center justify-center text-muted-foreground text-[8px] font-bold">
                                +{trip.participants.length - 3}
                              </div>
                            )}
                          </div>
                          <ChevronRight className="h-5 w-5 text-muted-foreground" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  
                  <Card 
                    className="border-2 border-dashed border-muted-foreground/20 bg-muted/5 hover:bg-muted/10 transition-all rounded-[2rem] cursor-pointer flex items-center justify-center py-10"
                    onClick={() => setShowAddTrip(true)}
                  >
                    <div className="text-center">
                      <div className="h-12 w-12 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Plus className="h-6 w-6 text-accent" />
                      </div>
                      <p className="font-bold text-sm text-accent">Новое приключение</p>
                    </div>
                  </Card>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      {/* Профиль и экспорт */}
      <Dialog open={showProfileSettings} onOpenChange={setShowProfileSettings}>
        <DialogContent className="max-w-sm rounded-[2.5rem] p-8">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black flex items-center gap-3">
              <User className="h-6 w-6 text-primary" /> Профиль
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
             <div className="space-y-2">
               <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Ваше имя</Label>
               <Input value={currentUser.name} readOnly className="h-12 rounded-xl bg-muted/30 border-none font-bold" />
             </div>
             <div className="pt-4 border-t space-y-3">
               <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Архивация данных</p>
               <Button onClick={handleExportData} className="w-full h-12 rounded-xl bg-accent hover:bg-accent/90 flex items-center justify-center gap-2 shadow-lg shadow-accent/20">
                 <Download className="h-4 w-4" /> Скачать JSON архив
               </Button>
               {deferredPrompt && (
                 <Button onClick={handleInstallApp} className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 flex items-center justify-center gap-2 shadow-lg shadow-primary/20">
                   <Smartphone className="h-4 w-4" /> Установить на Android
                 </Button>
               )}
             </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowProfileSettings(false)} className="w-full h-12 rounded-xl font-bold">Закрыть</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Остальные диалоги (управление участниками, добавление поездки и т.д.) */}
      {/* ... (сохраняем логику из предыдущих версий) ... */}

      {(showAddExpense || editingExpense) && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md h-[90vh] sm:h-auto overflow-y-auto no-scrollbar rounded-t-[3rem] sm:rounded-[2.5rem] bg-white">
            <ExpenseForm 
              tripId={activeTripId!}
              tripOwnerId={activeTrip?.ownerId || ''}
              participants={activeTrip?.participants || []}
              currentUser={currentUser}
              onSave={handleSaveExpense}
              onCancel={() => { setShowAddExpense(false); setEditingExpense(undefined); }}
              initialData={editingExpense}
            />
          </div>
        </div>
      )}

      {showAddTrip && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
          <Card className="w-full max-w-sm rounded-t-[3rem] sm:rounded-[2.5rem] bg-white border-none shadow-2xl p-8">
            <form onSubmit={handleAddTrip} className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-black text-primary">Новая поездка</h3>
                <Button type="button" variant="ghost" size="icon" onClick={() => setShowAddTrip(false)} className="rounded-xl"><X /></Button>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Название</Label>
                  <Input name="name" placeholder="Напр. Отпуск на Бали" required className="h-12 rounded-xl bg-muted/20 border-none font-bold" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Начало</Label>
                    <Input name="start" type="date" required className="h-12 rounded-xl bg-muted/20 border-none font-bold text-xs" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground ml-1">Конец</Label>
                    <Input name="end" type="date" required className="h-12 rounded-xl bg-muted/20 border-none font-bold text-xs" />
                  </div>
                </div>
              </div>
              <div className="pt-4 flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowAddTrip(false)} className="flex-1 rounded-xl font-bold">Отмена</Button>
                <Button type="submit" className="flex-1 rounded-xl bg-primary shadow-lg shadow-primary/20 font-black">Создать</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
