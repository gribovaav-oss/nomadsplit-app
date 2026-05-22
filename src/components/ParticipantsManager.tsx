'use client';

import React, { useState } from 'react';
import { UserPlus, Users } from 'lucide-react';
import { Trip } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ParticipantsManagerProps {
  trip: Trip;
  onAddParticipant: (name: string) => void;
  className?: string;
}

export function ParticipantsManager({ trip, onAddParticipant, className }: ParticipantsManagerProps) {
  const [newParticipantName, setNewParticipantName] = useState('');

  const handleAddClick = () => {
    if (newParticipantName.trim()) {
      onAddParticipant(newParticipantName.trim());
      setNewParticipantName('');
    }
  };

  return (
    <Card className={`border-none shadow-lg bg-white ${className}`}>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          Участники
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex w-full items-center space-x-2 mb-4">
          <Input
            type="text"
            placeholder="Имя нового участника"
            value={newParticipantName}
            onChange={(e) => setNewParticipantName(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddClick()}
          />
          <Button type="submit" onClick={handleAddClick} disabled={!newParticipantName.trim()}>
            <UserPlus className="h-4 w-4 mr-2" />
            Добавить
          </Button>
        </div>
        <ScrollArea className="h-[240px] pr-4 mt-4">
            <div className="space-y-3">
              {trip.participants.map(p => (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/30">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full flex items-center justify-center font-bold text-white bg-muted-foreground">
                            {p.name[0]}
                        </div>
                        <div>
                            <p className="font-semibold truncate text-sm">{p.name}</p>
                            {p.email && <p className="text-xs text-muted-foreground">{p.email}</p>}
                        </div>
                    </div>
                  </div>
              ))}
                 {trip.participants.length === 0 && (
                    <div className="text-center text-muted-foreground py-10">
                        Пока нет ни одного участника.
                    </div>
                )}
            </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
