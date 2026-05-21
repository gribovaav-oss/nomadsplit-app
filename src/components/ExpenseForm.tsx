'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Participant, Expense, Receipt } from '@/lib/types';
import { FileText, Loader2, Sparkles, Upload, ShieldCheck, Calendar as CalendarIcon, Tag, Wallet, User, Shield } from 'lucide-react';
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
    <Card className="w-full max-w-md mx-auto border-none shadow-2xl bg-white overflow-hidden rounded-[2rem]">
      <CardHeader className="bg-primary/5 pb-6 pt-6">
        <CardTitle className="flex items-center gap-3 text-xl font-headline font-bold text-primary">
          <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate">{initialData ? 'Изменить расход' : 'Новый расход'}</p>
          </div>
          {isParsing && <Loader2 className="animate-spin h-4 w-4 text-primary ml-auto" />}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="desc" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-1.5">
                <Tag className="h-3 w-3" /> Что купили?
              </Label>
              <Input 
                id="desc" 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                required 
                disabled={isReadOnly || isParsing}
                placeholder="Напр. Билеты"
                className="h-14 rounded-2xl px-4 text-base font-medium border-muted bg-muted/5 focus:bg-white transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="amount" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-1.5">
                <Wallet className="h-3 w-3" /> Сумма
              </Label>
              <div className="flex gap-1.5">
                <Input 
                  id="amount" 
                  type="number" 
                  step="0.01" 
                  value={amount} 
                  onChange={e => setAmount(e.target.value)} 
                  required 
                  disabled={isReadOnly || isParsing}
                  className="flex-1 h-14 rounded-2xl px-4 text-base font-bold border-muted bg-muted/5 focus:bg-white transition-all"
                  placeholder="0.00"
                />
                <Select value={currency} onValueChange={setCurrency} disabled={isReadOnly || isParsing}>
                  <SelectTrigger className="w-24 h-14 rounded-2xl font-black text-primary border-muted bg-muted/5 text-xs">
                    <SelectValue placeholder="RUB" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectItem value="RUB" className="font-bold">RUB</SelectItem>
                    <SelectItem value="USD" className="font-bold">USD</SelectItem>
                    <SelectItem value="EUR" className="font-bold">EUR</SelectItem>
                    <SelectItem value="THB" className="font-bold">THB</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-1.5">
                <User className="h-3 w-3" /> Кто оплатил?
              </Label>
              <Select value={paidBy} onValueChange={setPaidBy} disabled={isReadOnly || isParsing}>
                <SelectTrigger className="h-14 rounded-2xl px-4 border-primary/20 bg-primary/5 font-bold text-primary flex items-center gap-2">
                  {selectedPayer ? (
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center text-white text-[8px] font-black shrink-0">
                        {selectedPayer.name[0]}
                      </div>
                      <span className="truncate text-sm">{selectedPayer.name}</span>
                    </div>
                  ) : (
                    <SelectValue placeholder="Кто?" />
                  )}
                </SelectTrigger>
                <SelectContent className="rounded-xl max-h-[300px] border-none shadow-2xl p-2">
                  {participants.map(p => (
                    <SelectItem key={p.id} value={p.id} className="h-12 rounded-lg cursor-pointer mb-1 last:mb-0">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-black text-primary shrink-0">
                          {p.name[0]}
                        </div>
                        <div className="flex flex-col text-left overflow-hidden">
                          <span className="font-bold text-xs truncate">
                            {p.name} {p.id === currentUser.id ? '(Вы)' : ''}
                          </span>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="date" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-1.5">
                <CalendarIcon className="h-3 w-3" /> Когда?
              </Label>
              <Input 
                id="date" 
                type="date" 
                value={date} 
                onChange={e => setDate(e.target.value)} 
                disabled={isReadOnly || isParsing}
                className="h-14 rounded-2xl px-4 font-medium border-muted bg-muted/5 focus:bg-white transition-all text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
               На кого разделить?
            </Label>
            <div className="grid grid-cols-2 gap-2 p-3 bg-muted/30 rounded-2xl border border-dashed border-muted">
              {participants.map(p => (
                <div 
                  key={p.id} 
                  className={`flex items-center space-x-2 p-2 rounded-xl border transition-all cursor-pointer ${splitWith.includes(p.id) ? 'bg-white border-primary shadow-sm' : 'bg-transparent border-transparent opacity-60'}`}
                  onClick={() => !isReadOnly && !isParsing && toggleParticipant(p.id)}
                >
                  <Checkbox 
                    id={`p-${p.id}`} 
                    checked={splitWith.includes(p.id)} 
                    onCheckedChange={() => toggleParticipant(p.id)}
                    disabled={isReadOnly || isParsing}
                    className="h-4 w-4 rounded-md"
                  />
                  <Label 
                    htmlFor={`p-${p.id}`} 
                    className="cursor-pointer flex-1 text-xs font-bold truncate"
                  >
                    {p.name}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Скан чека (ИИ)</Label>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => document.getElementById('receipt-upload')?.click()}
              disabled={isReadOnly || isParsing}
              className="w-full h-16 border-dashed border-2 rounded-2xl flex flex-row gap-2 items-center justify-center hover:bg-white hover:border-primary transition-all bg-muted/20"
            >
              {receipt ? (
                <>
                  <FileText className="h-6 w-6 text-primary" />
                  <span className="text-xs truncate max-w-[200px] font-bold text-primary">{receipt.fileName}</span>
                </>
              ) : (
                <>
                  <Upload className="h-5 w-5 text-muted-foreground opacity-50" />
                  <span className="text-xs font-bold text-muted-foreground">Загрузить чек</span>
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

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="ghost" onClick={onCancel} className="h-14 rounded-2xl text-base font-bold px-6">Отмена</Button>
            {(!isReadOnly || isOwner) && (
              <Button type="submit" className="bg-primary hover:bg-primary/90 h-14 rounded-2xl text-base font-bold px-8 shadow-lg shadow-primary/20 text-white">
                Готово
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
