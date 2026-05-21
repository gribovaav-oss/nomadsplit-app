'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Participant, Expense, Receipt } from '@/lib/types';
import { FileText, Loader2, Sparkles, Upload, User, Wallet, Tag, Calendar as CalendarIcon } from 'lucide-react';
import { parseReceipt } from '@/ai/flows/ai-receipt-parser';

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
  const [date, setDate] = useState(initialData?.date || '');
  const [receipt, setReceipt] = useState<Receipt | undefined>(initialData?.receipt);
  const [isParsing, setIsParsing] = useState(false);

  // Избегаем ошибок гидратации, устанавливая текущую дату только на клиенте
  useEffect(() => {
    if (!initialData && !date) {
      setDate(new Date().toISOString().split('T')[0]);
    }
    if (!initialData) {
      setPaidBy(currentUser.id);
      setSplitWith(participants.map(p => p.id));
    }
  }, [currentUser.id, initialData, participants, date]);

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
        console.error("Ошибка парсинга чека:", err);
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
      date: date || new Date().toISOString().split('T')[0],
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
    <Card className="w-full max-w-md mx-auto border-none shadow-2xl bg-white overflow-hidden rounded-[2rem]">
      <CardHeader className="bg-primary/5 pb-6 pt-6">
        <CardTitle className="flex items-center gap-3 text-xl font-headline font-bold text-primary">
          <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="truncate">{initialData ? 'Изменить расход' : 'Новый расход'}</p>
          {isParsing && <Loader2 className="animate-spin h-4 w-4 text-primary ml-auto" />}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-1.5">
                <Tag className="h-3 w-3" /> Что купили?
              </Label>
              <Input 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                required 
                disabled={isReadOnly || isParsing}
                placeholder="Напр. Обед в кафе"
                className="h-14 rounded-2xl px-4 text-base font-medium border-muted bg-muted/5 focus:bg-white"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-1.5">
                  <Wallet className="h-3 w-3" /> Сумма
                </Label>
                <div className="flex gap-1.5">
                  <Input 
                    type="number" 
                    step="0.01" 
                    value={amount} 
                    onChange={e => setAmount(e.target.value)} 
                    required 
                    disabled={isReadOnly || isParsing}
                    className="flex-1 h-14 rounded-2xl px-4 font-bold border-muted bg-muted/5"
                    placeholder="0.00"
                  />
                  <Select value={currency} onValueChange={setCurrency} disabled={isReadOnly || isParsing}>
                    <SelectTrigger className="w-20 h-14 rounded-2xl font-black text-primary border-muted bg-muted/5 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RUB">RUB</SelectItem>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                      <SelectItem value="THB">THB</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-1.5">
                  <CalendarIcon className="h-3 w-3" /> Когда?
                </Label>
                <Input 
                  type="date" 
                  value={date} 
                  onChange={e => setDate(e.target.value)} 
                  disabled={isReadOnly || isParsing}
                  className="h-14 rounded-2xl px-4 text-sm font-medium border-muted bg-muted/5"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-1.5">
              <User className="h-3 w-3" /> Кто оплатил?
            </Label>
            <Select value={paidBy} onValueChange={setPaidBy} disabled={isReadOnly || isParsing}>
              <SelectTrigger className="h-14 rounded-2xl px-4 border-primary/20 bg-primary/5 font-bold text-primary">
                {selectedPayer ? (
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center text-white text-[8px] font-black">
                      {selectedPayer.name[0]}
                    </div>
                    <span className="truncate text-sm">{selectedPayer.name}</span>
                  </div>
                ) : <SelectValue placeholder="Кто?" />}
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                {participants.map(p => (
                  <SelectItem key={p.id} value={p.id}>
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-black text-primary">
                        {p.name[0]}
                      </div>
                      <span className="text-xs font-bold">{p.name} {p.id === currentUser.id ? '(Вы)' : ''}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">На кого разделить?</Label>
            <div className="grid grid-cols-2 gap-2 p-3 bg-muted/30 rounded-2xl border border-dashed">
              {participants.map(p => (
                <div 
                  key={p.id} 
                  className={`flex items-center space-x-2 p-2 rounded-xl border transition-all cursor-pointer ${splitWith.includes(p.id) ? 'bg-white border-primary shadow-sm' : 'bg-transparent border-transparent opacity-60'}`}
                  onClick={() => !isReadOnly && !isParsing && toggleParticipant(p.id)}
                >
                  <Checkbox 
                    checked={splitWith.includes(p.id)} 
                    onCheckedChange={() => toggleParticipant(p.id)}
                    disabled={isReadOnly || isParsing}
                  />
                  <Label className="cursor-pointer flex-1 text-xs font-bold truncate">{p.name}</Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => document.getElementById('receipt-upload')?.click()}
              disabled={isReadOnly || isParsing}
              className="w-full h-16 border-dashed border-2 rounded-2xl flex items-center justify-center gap-2 hover:border-primary transition-all bg-muted/20"
            >
              {receipt ? (
                <>
                  <FileText className="h-5 w-5 text-primary" />
                  <span className="text-xs font-bold text-primary truncate max-w-[150px]">{receipt.fileName}</span>
                </>
              ) : (
                <>
                  <Upload className="h-5 w-5 text-muted-foreground opacity-50" />
                  <span className="text-xs font-bold text-muted-foreground">Сканировать чек (ИИ)</span>
                </>
              )}
            </Button>
            <input id="receipt-upload" type="file" className="hidden" accept="image/*,application/pdf" onChange={handleFileUpload} />
          </div>

          <div className="flex gap-2 pt-4 border-t">
            <Button type="button" variant="ghost" onClick={onCancel} className="h-14 rounded-2xl flex-1 font-bold">Отмена</Button>
            <Button type="submit" disabled={isParsing} className="bg-primary h-14 rounded-2xl flex-1 font-bold shadow-lg shadow-primary/20 text-white">Готово</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}