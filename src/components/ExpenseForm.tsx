'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Participant, Expense, Receipt } from '@/lib/types';
import { FileText, Loader2, Sparkles, Upload, AlertCircle, ShieldCheck } from 'lucide-react';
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
    }
  }, [currentUser.id, initialData]);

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

  return (
    <Card className="w-full max-w-xl mx-auto border-none shadow-2xl bg-white/95 backdrop-blur-md overflow-hidden rounded-[2rem]">
      <CardHeader className="bg-primary/5 pb-8">
        <CardTitle className="flex items-center gap-3 text-2xl font-headline">
          <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          {initialData ? 'Редактировать расход' : 'Новый расход'}
          {isParsing && <Loader2 className="animate-spin h-5 w-5 text-primary ml-auto" />}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {isOwner && (
            <Alert className="bg-primary/5 border-primary/20 rounded-2xl">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <AlertTitle className="font-bold text-primary">Вы администратор</AlertTitle>
              <AlertDescription className="text-xs text-primary/80">
                У вас есть полные права на корректировку этого расхода, включая выбор плательщика и суммы.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="desc" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Что купили?</Label>
              <Input 
                id="desc" 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                required 
                disabled={isReadOnly || isParsing}
                placeholder="Напр. Обед в кафе"
                className="h-14 rounded-2xl px-4 text-lg"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Сумма</Label>
              <div className="flex gap-2">
                <Input 
                  id="amount" 
                  type="number" 
                  step="0.01" 
                  value={amount} 
                  onChange={e => setAmount(e.target.value)} 
                  required 
                  disabled={isReadOnly || isParsing}
                  className="flex-1 h-14 rounded-2xl px-4 text-lg"
                  placeholder="0.00"
                />
                <Select value={currency} onValueChange={setCurrency} disabled={isReadOnly || isParsing}>
                  <SelectTrigger className="w-24 h-14 rounded-2xl font-bold">
                    <SelectValue placeholder="RUB" />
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Кто оплатил?</Label>
              <Select value={paidBy} onValueChange={setPaidBy} disabled={isReadOnly || isParsing}>
                <SelectTrigger className="h-14 rounded-2xl px-4">
                  <SelectValue placeholder="Выберите из списка" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl max-h-[300px]">
                  {participants.map(p => (
                    <SelectItem key={p.id} value={p.id} className="h-12 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                          {p.name[0]}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-medium text-sm">
                            {p.name} {p.id === currentUser.id ? '(Вы)' : ''}
                          </span>
                          {p.id === tripOwnerId && (
                            <span className="text-[9px] text-primary font-bold uppercase flex items-center gap-0.5">
                              <ShieldCheck className="h-2 w-2" /> Админ
                            </span>
                          )}
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="date" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Дата</Label>
              <Input 
                id="date" 
                type="date" 
                value={date} 
                onChange={e => setDate(e.target.value)} 
                disabled={isReadOnly || isParsing}
                className="h-14 rounded-2xl px-4"
              />
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">На кого разделить?</Label>
            <div className="grid grid-cols-2 gap-3 p-4 bg-muted/20 rounded-2xl border border-dashed">
              {participants.map(p => (
                <div 
                  key={p.id} 
                  className="flex items-center space-x-3 bg-white p-3 rounded-xl border shadow-sm hover:border-primary/50 transition-all cursor-pointer group"
                  onClick={() => !isReadOnly && !isParsing && toggleParticipant(p.id)}
                >
                  <Checkbox 
                    id={`p-${p.id}`} 
                    checked={splitWith.includes(p.id)} 
                    onCheckedChange={() => toggleParticipant(p.id)}
                    disabled={isReadOnly || isParsing}
                    className="h-5 w-5 rounded-md"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <Label 
                    htmlFor={`p-${p.id}`} 
                    className="cursor-pointer flex-1 text-sm font-bold group-hover:text-primary transition-colors"
                  >
                    {p.name}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Чек (необязательно)</Label>
            <div className="flex items-center gap-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => document.getElementById('receipt-upload')?.click()}
                disabled={isReadOnly || isParsing}
                className="w-full h-24 border-dashed border-2 rounded-2xl flex flex-col gap-2 hover:bg-muted/50 hover:border-primary/50 transition-all bg-muted/5"
              >
                {receipt ? (
                  <>
                    <FileText className="h-8 w-8 text-primary" />
                    <span className="text-xs truncate max-w-[200px] font-bold text-primary">{receipt.fileName}</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-8 w-8 text-muted-foreground" />
                    <span className="text-sm font-medium">Загрузить и распознать через ИИ</span>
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

          {isReadOnly && !isOwner && (
            <p className="text-xs text-destructive font-bold bg-destructive/5 p-4 rounded-2xl border border-destructive/20 text-center">
              Только плательщик или администратор могут вносить изменения.
            </p>
          )}

          <div className="flex flex-col xs:flex-row justify-end gap-3 pt-6 border-t">
            <Button type="button" variant="ghost" onClick={onCancel} className="h-14 rounded-2xl text-lg font-bold order-2 xs:order-1 px-8">Отмена</Button>
            {(!isReadOnly || isOwner) && (
              <Button type="submit" className="bg-primary hover:bg-primary/90 h-14 rounded-2xl text-lg font-bold px-12 shadow-xl shadow-primary/20 order-1 xs:order-2">
                {initialData ? 'Обновить данные' : 'Сохранить расход'}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}