'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Participant, Expense, Receipt } from '@/lib/types';
import { Loader2, Sparkles, User, Wallet, Tag, Calendar as CalendarIcon, FileText, Camera, X, Trash2 } from 'lucide-react';
import { parseReceipt } from '@/ai/flows/ai-receipt-parser';
import { useToast } from '@/hooks/use-toast';

interface ExpenseFormProps {
  tripId: string;
  tripOwnerId: string;
  participants: Participant[];
  currentUser: Participant;
  onSave: (expense: Partial<Expense>) => void;
  onDelete?: (expenseId: string) => void;
  onCancel: () => void;
  initialData?: Expense;
}

export function ExpenseForm({ tripId, tripOwnerId, participants, currentUser, onSave, onDelete, onCancel, initialData }: ExpenseFormProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [description, setDescription] = useState(initialData?.description || '');
  const [amount, setAmount] = useState(initialData?.amount?.toString() || '');
  const [currency, setCurrency] = useState(initialData?.currency || 'RUB');
  const [paidBy, setPaidBy] = useState(initialData?.paidBy || currentUser.id);
  const [splitWith, setSplitWith] = useState<string[]>(initialData?.splitWith || participants.map(p => p.id));
  const [date, setDate] = useState(initialData?.date || '');
  const [receipt, setReceipt] = useState<Receipt | undefined>(initialData?.receipt);
  const [isParsing, setIsParsing] = useState(false);

  useEffect(() => {
    if (!initialData && !date) {
      setDate(new Date().toISOString().split('T')[0]);
    }
  }, [initialData, date]);

  useEffect(() => {
    if (!initialData && participants.length > 0 && splitWith.length === 0) {
      setSplitWith(participants.map(p => p.id));
    }
  }, [participants, initialData, splitWith.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paidBy) {
      toast({ title: "Выберите, кто оплатил", variant: "destructive" });
      return;
    }
    onSave({
      tripId,
      description: description || 'Расход',
      amount: parseFloat(amount) || 0,
      currency,
      paidBy,
      splitWith,
      date: date || new Date().toISOString().split('T')[0],
      receipt
    });
  };

  const handleDeleteClick = () => {
    if (initialData?.id && onDelete) {
      if (confirm('Удалить этот расход?')) {
        onDelete(initialData.id);
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf';
    
    if (isPdf) {
      toast({ title: "PDF добавлен", description: "Документ прикреплен к расходу." });
      const reader = new FileReader();
      reader.onload = (event) => {
        setReceipt({
          url: event.target?.result as string,
          name: file.name,
          type: 'pdf'
        });
      };
      reader.readAsDataURL(file);
      return;
    }

    setIsParsing(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;
        setReceipt({ url: base64, name: file.name, type: 'image' });
        
        try {
          const result = await parseReceipt({ photoDataUri: base64 });
          if (result) {
            setDescription(result.description);
            setAmount(result.amount.toString());
            setCurrency(result.currency);
            setDate(result.date);
            toast({ title: "Чек распознан!", description: "Данные заполнены автоматически." });
          }
        } catch (aiError) {
          console.error("AI Error:", aiError);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast({ title: "Ошибка чтения", variant: "destructive" });
    } finally {
      setIsParsing(false);
    }
  };

  const toggleParticipant = (id: string) => {
    setSplitWith(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  return (
    <Card className="w-full max-sm:max-w-md mx-auto border-none shadow-2xl bg-white overflow-hidden rounded-[2rem]">
      <CardHeader className="bg-primary/5 pb-6 pt-6 flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-3 text-xl font-headline font-bold text-primary">
          <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
            {isParsing ? <Loader2 className="animate-spin h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
          </div>
          <p className="truncate">{initialData ? 'Изменить' : 'Расход'}</p>
        </CardTitle>
        <div className="flex gap-2">
          {initialData && (
            <Button 
              type="button" 
              variant="ghost" 
              size="icon" 
              className="rounded-xl text-destructive hover:bg-destructive/10 h-10 w-10"
              onClick={handleDeleteClick}
            >
              <Trash2 className="h-5 w-5" />
            </Button>
          )}
          {!initialData && (
            <Button 
              type="button" 
              variant="outline" 
              size="icon" 
              className="rounded-xl border-primary/20 text-primary hover:bg-primary/5 h-10 w-10"
              onClick={() => fileInputRef.current?.click()}
              disabled={isParsing}
            >
              <Camera className="h-5 w-5" />
            </Button>
          )}
        </div>
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*,application/pdf" 
          onChange={handleFileUpload}
        />
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-1.5">
              <Tag className="h-3 w-3" /> Описание
            </Label>
            <Input 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              required 
              placeholder="Что купили?"
              className="h-14 rounded-2xl px-4 text-base font-medium border-muted bg-muted/5"
            />
          </div>

          {receipt && (
            <div className="p-3 bg-muted/20 rounded-xl flex items-center gap-3 border border-dashed animate-in slide-in-from-top-2">
              {receipt.type === 'pdf' ? <FileText className="h-6 w-6 text-primary" /> : <Camera className="h-6 w-6 text-primary" />}
              <span className="text-xs font-bold truncate flex-1">{receipt.name || 'Документ прикреплен'}</span>
              <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => setReceipt(undefined)}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}
          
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
                  className="flex-1 h-14 rounded-2xl px-4 font-bold border-muted bg-muted/5"
                  placeholder="0.00"
                />
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger className="w-20 h-14 rounded-2xl font-black text-primary border-muted bg-muted/5 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="z-[300]">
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
                <CalendarIcon className="h-3 w-3" /> Дата
              </Label>
              <Input 
                type="date" 
                value={date} 
                onChange={e => setDate(e.target.value)} 
                className="h-14 rounded-2xl px-4 text-sm font-medium border-muted bg-muted/5"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-1.5">
              <User className="h-3 w-3" /> Кто платил?
            </Label>
            <Select value={paidBy} onValueChange={setPaidBy}>
              <SelectTrigger className="h-14 rounded-2xl px-4 border-primary/20 bg-primary/5 font-bold text-primary">
                <SelectValue placeholder="Выберите плательщика" />
              </SelectTrigger>
              <SelectContent className="z-[300] rounded-xl max-h-[200px] overflow-y-auto bg-white border shadow-xl">
                {participants.map(p => (
                  <SelectItem key={p.id} value={p.id}>
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-primary/20 flex items-center justify-center text-primary text-[8px] font-black">
                        {p.name[0]}
                      </div>
                      <span className="text-xs font-bold">{p.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Разделить на:</Label>
            <div className="grid grid-cols-2 gap-2 p-3 bg-muted/30 rounded-2xl border border-dashed max-h-[120px] overflow-y-auto">
              {participants.map(p => (
                <div 
                  key={p.id} 
                  className={`flex items-center space-x-2 p-2 rounded-xl border transition-all cursor-pointer ${splitWith.includes(p.id) ? 'bg-white border-primary shadow-sm' : 'bg-transparent border-transparent opacity-60'}`}
                  onClick={() => toggleParticipant(p.id)}
                >
                  <Checkbox 
                    id={`check-${p.id}`}
                    checked={splitWith.includes(p.id)} 
                    onCheckedChange={() => toggleParticipant(p.id)}
                  />
                  <Label htmlFor={`check-${p.id}`} className="cursor-pointer flex-1 text-xs font-bold truncate">{p.name}</Label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-4 border-t">
            <Button type="button" variant="ghost" onClick={onCancel} className="h-14 rounded-2xl flex-1 font-bold">Отмена</Button>
            <Button type="submit" disabled={isParsing} className="bg-primary h-14 rounded-2xl flex-1 font-bold shadow-lg shadow-primary/20 text-white">Сохранить</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
