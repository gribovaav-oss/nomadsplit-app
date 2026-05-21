'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Participant, Expense, Receipt } from '@/lib/types';
import { FileText, Loader2, Sparkles, Upload, AlertCircle, User } from 'lucide-react';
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

  // Синхронизируем выбор плательщика, если текущий пользователь изменился или это новый расход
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
        console.error("AI Parse failed", err);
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
      amount: parseFloat(amount),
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
    <Card className="w-full max-w-xl mx-auto border-none shadow-2xl bg-white/95 backdrop-blur-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {initialData ? 'Редактировать расход' : 'Новый расход'}
          {isParsing && <Loader2 className="animate-spin h-5 w-5 text-primary" />}
          {!isParsing && !initialData && <Sparkles className="h-5 w-5 text-accent" />}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {isOwner && initialData && !isPayer && (
            <Alert className="bg-primary/5 border-primary/20">
              <AlertCircle className="h-4 w-4 text-primary" />
              <AlertTitle>Права администратора</AlertTitle>
              <AlertDescription>
                Вы редактируете этот расход, так как являетесь создателем поездки.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="desc">Что купили?</Label>
              <Input 
                id="desc" 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                required 
                disabled={isReadOnly || isParsing}
                placeholder="Напр. Билеты в музей"
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Сколько стоит?</Label>
              <div className="flex gap-2">
                <Input 
                  id="amount" 
                  type="number" 
                  step="0.01" 
                  value={amount} 
                  onChange={e => setAmount(e.target.value)} 
                  required 
                  disabled={isReadOnly || isParsing}
                  className="flex-1 rounded-xl"
                  placeholder="0.00"
                />
                <Select value={currency} onValueChange={setCurrency} disabled={isReadOnly || isParsing}>
                  <SelectTrigger className="w-24 rounded-xl">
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Кто оплатил?</Label>
              <Select value={paidBy} onValueChange={setPaidBy} disabled={isReadOnly || isParsing}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Выберите плательщика" />
                </SelectTrigger>
                <SelectContent>
                  {participants.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      <div className="flex items-center gap-2">
                        <User className="h-3 w-3" />
                        <span>{p.name} {p.id === currentUser.id ? '(Вы)' : ''}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Когда?</Label>
              <Input 
                id="date" 
                type="date" 
                value={date} 
                onChange={e => setDate(e.target.value)} 
                disabled={isReadOnly || isParsing}
                className="rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>На кого разделить?</Label>
            <div className="grid grid-cols-2 gap-3 p-4 bg-muted/30 rounded-xl border">
              {participants.map(p => (
                <div key={p.id} className="flex items-center space-x-3 bg-white/50 p-2 rounded-lg border border-transparent hover:border-primary/20 transition-colors">
                  <Checkbox 
                    id={`p-${p.id}`} 
                    checked={splitWith.includes(p.id)} 
                    onCheckedChange={() => toggleParticipant(p.id)}
                    disabled={isReadOnly || isParsing}
                  />
                  <Label htmlFor={`p-${p.id}`} className="cursor-pointer flex-1 text-sm font-medium">{p.name}</Label>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground italic px-1">
              * Сумма будет разделена поровну между выбранными участниками.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Добавить чек (фото или PDF)</Label>
            <div className="flex items-center gap-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => document.getElementById('receipt-upload')?.click()}
                disabled={isReadOnly || isParsing}
                className="w-full h-24 border-dashed border-2 rounded-2xl flex flex-col gap-2 hover:bg-muted/50 transition-all"
              >
                {receipt ? (
                  <>
                    <FileText className="h-8 w-8 text-primary" />
                    <span className="text-xs truncate max-w-[200px] font-medium">{receipt.fileName}</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-8 w-8 text-muted-foreground" />
                    <span className="text-sm">Загрузить и распознать через ИИ</span>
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

          {isReadOnly && (
            <p className="text-xs text-destructive font-semibold bg-destructive/5 p-3 rounded-lg border border-destructive/20">
              Этот расход был создан другим пользователем. Только плательщик или администратор поездки могут внести изменения.
            </p>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="ghost" onClick={onCancel} className="rounded-xl">Отмена</Button>
            {!isReadOnly && (
              <Button type="submit" className="bg-primary hover:bg-primary/90 min-w-[140px] rounded-xl shadow-lg">
                {initialData ? 'Обновить данные' : 'Сохранить расход'}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}