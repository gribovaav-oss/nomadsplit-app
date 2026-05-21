'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Participant, Expense, Receipt } from '@/lib/types';
import { FileText, Loader2, Sparkles, Upload, AlertCircle } from 'lucide-react';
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

  // Administrator (trip owner) or the person who paid can edit
  const isOwner = currentUser.id === tripOwnerId;
  const isPayer = initialData && initialData.paidBy === currentUser.id;
  const isReadOnly = initialData && !isOwner && !isPayer;

  return (
    <Card className="w-full max-w-xl mx-auto border-none shadow-2xl bg-white/90 backdrop-blur-md">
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
                Вы редактируете чужой расход как создатель поездки.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="desc">Описание</Label>
              <Input 
                id="desc" 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                required 
                disabled={isReadOnly || isParsing}
                placeholder="Напр. Ужин в ресторане"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Сумма</Label>
              <div className="flex gap-2">
                <Input 
                  id="amount" 
                  type="number" 
                  step="0.01" 
                  value={amount} 
                  onChange={e => setAmount(e.target.value)} 
                  required 
                  disabled={isReadOnly || isParsing}
                  className="flex-1"
                />
                <Select value={currency} onValueChange={setCurrency} disabled={isReadOnly || isParsing}>
                  <SelectTrigger className="w-24">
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
              <Label>Кто платит</Label>
              <Select value={paidBy} onValueChange={setPaidBy} disabled={isReadOnly || isParsing}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {participants.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name} {p.id === currentUser.id ? '(Вы)' : ''}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Дата</Label>
              <Input 
                id="date" 
                type="date" 
                value={date} 
                onChange={e => setDate(e.target.value)} 
                disabled={isReadOnly || isParsing}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Разделить с</Label>
            <div className="grid grid-cols-2 gap-3 p-4 bg-muted/30 rounded-lg">
              {participants.map(p => (
                <div key={p.id} className="flex items-center space-x-2">
                  <Checkbox 
                    id={`p-${p.id}`} 
                    checked={splitWith.includes(p.id)} 
                    onCheckedChange={() => toggleParticipant(p.id)}
                    disabled={isReadOnly || isParsing}
                  />
                  <Label htmlFor={`p-${p.id}`} className="cursor-pointer">{p.name}</Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Чек (PDF или Изображение)</Label>
            <div className="flex items-center gap-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => document.getElementById('receipt-upload')?.click()}
                disabled={isReadOnly || isParsing}
                className="w-full h-24 border-dashed flex flex-col gap-2"
              >
                {receipt ? (
                  <>
                    <FileText className="h-8 w-8 text-primary" />
                    <span className="text-xs truncate max-w-[200px]">{receipt.fileName}</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-8 w-8 text-muted-foreground" />
                    <span>Загрузить и сканировать AI</span>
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
            <p className="text-sm text-destructive font-medium">Только плательщик или администратор могут изменить этот расход.</p>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="ghost" onClick={onCancel}>Отмена</Button>
            {!isReadOnly && (
              <Button type="submit" className="bg-primary hover:bg-primary/90 min-w-[120px]">
                {initialData ? 'Обновить' : 'Сохранить'}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
