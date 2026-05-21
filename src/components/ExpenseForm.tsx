'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Participant, Expense, Receipt } from '@/lib/types';
import { FileText, Loader2, Sparkles, Upload, ShieldCheck, Calendar as CalendarIcon, Tag, Wallet, User } from 'lucide-react';
import { parseReceipt } from '@/ai/flows/ai-receipt-parser';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface ExpenseFormProps {
  tripId: string;
  tripOwnerId: string;
  participants: Participant[];
  currentUser: Participant;
  onSave: (expense: Partial<Expense>) => void;
  onCancel: () => void;
  initialData?: Expense;
}

export function ExpenseForm({ tripId, tripOwnerId, participants, currentUser, onSave, onCancel, initialData }: ExpenseFormProps) {
  const [description, setDescription] = useState(initialData?.description || '');
  const [amount, setAmount] = useState(initialData?.amount?.toString() || '');
  const [currency, setCurrency] = useState(initialData?.currency || 'RUB');
  const [paidBy, setPaidBy] = useState(initialData?.paidBy || currentUser.id);
  const [splitWith, setSplitWith] = useState<string[]>(initialData?.splitWith || participants.map(p => p.id));
  const [date, setDate] = useState(initialData?.date || new Date().toISOString().split('T')[0]);
  const [receipt, setReceipt] = useState<Receipt | undefined>(initialData?.receipt);
  const [isParsing, setIsParsing] = useState(false);

  useEffect(() => {
    if (!initialData) {
      setPaidBy(currentUser.id);
      setSplitWith(participants.map(p => p.id));
    }
  }, [currentUser.id, initialData, participants]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUri = event.target?.result as string;
      setReceipt({
        id: Math.random().toString(36).substr(2, 9),
        url: dataUri,
        fileName: file.name,
        fileType: file.type
      });

      setIsParsing(true);
      try {
        const result = await parseReceipt({ receiptDataUri: dataUri });
        if (result.merchant && result.merchant !== 'N/A') setDescription(result.merchant);
        if (result.amount > 0) setAmount(result.amount.toString());
        if (result.currency && result.currency.length === 3) setCurrency(result.currency);
        if (result.date && result.date !== 'N/A') setDate(result.date);
      } catch (err) {
        // Ошибка обрабатывается централизованно
      } finally {
        setIsParsing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      tripId,
      description,
      amount: parseFloat(amount) || 0,
      currency,
      paidBy,
      splitWith,
      date,
      receipt
    });
  };

  const toggleParticipant = (id: string) => {
    setSplitWith(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const isOwner = currentUser.id === tripOwnerId;
  const isPayer = initialData && initialData.paidBy === currentUser.id;
  const isReadOnly = initialData && !isOwner && !isPayer;

  const selectedPayer = participants.find(p => p.id === paidBy);

  return (
    <Card className="w-full max-w-xl mx-auto border-none shadow-2xl bg-white/95 backdrop-blur-md overflow-hidden rounded-[2.5rem]">
      <CardHeader className="bg-primary/5 pb-8 pt-8">
        <CardTitle className="flex items-center gap-3 text-2xl font-headline font-bold text-primary">
          <div className="h-12 w-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <p>{initialData ? 'Редактировать расход' : 'Новый расход'}</p>
            <p className="text-xs font-medium text-muted-foreground mt-1">Введите детали траты для всей группы</p>
          </div>
          {isParsing && <Loader2 className="animate-spin h-5 w-5 text-primary ml-auto" />}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {isOwner && (
            <Alert className="bg-primary/5 border-primary/20 rounded-2xl">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <AlertTitle className="font-bold text-primary">Режим администратора</AlertTitle>
              <AlertDescription className="text-xs text-primary/80">
                Вы можете указать любого участника в качестве плательщика и изменить любые детали расхода.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <Label htmlFor="desc" className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2">
                <Tag className="h-3 w-3" /> Что купили?
              </Label>
              <Input 
                id="desc" 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                required 
                disabled={isReadOnly || isParsing}
                placeholder="Напр. Билеты в музей"
                className="h-16 rounded-2xl px-5 text-lg font-medium border-muted bg-muted/5 focus:bg-white transition-all"
              />
            </div>
            <div className="space-y-3">
              <Label htmlFor="amount" className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2">
                <Wallet className="h-3 w-3" /> Сумма
              </Label>
              <div className="flex gap-2">
                <Input 
                  id="amount" 
                  type="number" 
                  step="0.01" 
                  value={amount} 
                  onChange={e => setAmount(e.target.value)} 
                  required 
                  disabled={isReadOnly || isParsing}
                  className="flex-1 h-16 rounded-2xl px-5 text-lg font-bold border-muted bg-muted/5 focus:bg-white transition-all"
                  placeholder="0.00"
                />
                <Select value={currency} onValueChange={setCurrency} disabled={isReadOnly || isParsing}>
                  <SelectTrigger className="w-28 h-16 rounded-2xl font-black text-primary border-muted bg-muted/5 hover:bg-white transition-all">
                    <SelectValue placeholder="RUB" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectItem value="RUB" className="font-bold rounded-xl">RUB</SelectItem>
                    <SelectItem value="USD" className="font-bold rounded-xl">USD</SelectItem>
                    <SelectItem value="EUR" className="font-bold rounded-xl">EUR</SelectItem>
                    <SelectItem value="THB" className="font-bold rounded-xl">THB</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2">
                <User className="h-3 w-3" /> Кто оплатил?
              </Label>
              <Select value={paidBy} onValueChange={setPaidBy} disabled={isReadOnly || isParsing}>
                <SelectTrigger className="h-16 rounded-2xl px-5 border-primary/20 bg-primary/5 hover:bg-white transition-all font-bold text-primary flex items-center gap-3">
                  {selectedPayer ? (
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white text-[10px] font-black shrink-0">
                        {selectedPayer.name[0]}
                      </div>
                      <span className="truncate">{selectedPayer.name}</span>
                    </div>
                  ) : (
                    <SelectValue placeholder="Выберите плательщика" />
                  )}
                </SelectTrigger>
                <SelectContent className="rounded-[1.5rem] max-h-[300px] border-none shadow-2xl p-2">
                  {participants.map(p => (
                    <SelectItem key={p.id} value={p.id} className="h-14 rounded-xl cursor-pointer hover:bg-muted mb-1 last:mb-0">
                      <div className="flex items-center gap-3 py-1">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-black text-primary shrink-0">
                          {p.name[0]}
                        </div>
                        <div className="flex flex-col text-left overflow-hidden">
                          <span className="font-bold text-sm truncate">
                            {p.name} {p.id === currentUser.id ? '(Вы)' : ''}
                          </span>
                          {p.id === tripOwnerId && (
                            <span className="text-[8px] text-primary font-black uppercase tracking-tighter">Админ</span>
                          )}
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-3">
              <Label htmlFor="date" className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2">
                <CalendarIcon className="h-3 w-3" /> Когда?
              </Label>
              <Input 
                id="date" 
                type="date" 
                value={date} 
                onChange={e => setDate(e.target.value)} 
                disabled={isReadOnly || isParsing}
                className="h-16 rounded-2xl px-5 font-medium border-muted bg-muted/5 focus:bg-white transition-all"
              />
            </div>
          </div>

          <div className="space-y-4">
            <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2">
              <Checkbox className="h-3 w-3 invisible" /> На кого разделить?
            </Label>
            <div className="grid grid-cols-2 gap-3 p-5 bg-muted/30 rounded-[2rem] border-2 border-dashed border-muted">
              {participants.map(p => (
                <div 
                  key={p.id} 
                  className={`flex items-center space-x-3 p-3 rounded-2xl border-2 transition-all cursor-pointer group ${splitWith.includes(p.id) ? 'bg-white border-primary shadow-sm' : 'bg-transparent border-transparent opacity-60'}`}
                  onClick={() => !isReadOnly && !isParsing && toggleParticipant(p.id)}
                >
                  <Checkbox 
                    id={`p-${p.id}`} 
                    checked={splitWith.includes(p.id)} 
                    onCheckedChange={() => toggleParticipant(p.id)}
                    disabled={isReadOnly || isParsing}
                    className="h-5 w-5 rounded-lg"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <Label 
                    htmlFor={`p-${p.id}`} 
                    className="cursor-pointer flex-1 text-sm font-bold truncate group-hover:text-primary transition-colors"
                  >
                    {p.name}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Скан чека (ИИ-распознавание)</Label>
            <div className="flex items-center gap-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => document.getElementById('receipt-upload')?.click()}
                disabled={isReadOnly || isParsing}
                className="w-full h-28 border-dashed border-2 rounded-3xl flex flex-col gap-3 hover:bg-white hover:border-primary transition-all bg-muted/20"
              >
                {receipt ? (
                  <>
                    <FileText className="h-10 w-10 text-primary" />
                    <span className="text-xs truncate max-w-[240px] font-bold text-primary">{receipt.fileName}</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-10 w-10 text-muted-foreground opacity-50" />
                    <span className="text-sm font-bold text-muted-foreground">Загрузить и просканировать</span>
                  </>
                )}
              </Button>
              <input 
                id="receipt-upload" 
                type="file" 
                className="hidden" 
                accept="image/*,application/pdf" 
                onChange={handleFileUpload}
              />
            </div>
          </div>

          <div className="flex flex-col xs:flex-row justify-end gap-3 pt-8 border-t">
            <Button type="button" variant="ghost" onClick={onCancel} className="h-16 rounded-2xl text-lg font-bold order-2 xs:order-1 px-10">Отмена</Button>
            {(!isReadOnly || isOwner) && (
              <Button type="submit" className="bg-primary hover:bg-primary/90 h-16 rounded-2xl text-lg font-bold px-14 shadow-xl shadow-primary/20 order-1 xs:order-2 text-white">
                {initialData ? 'Обновить данные' : 'Добавить расход'}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
