'use client';

import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const handleInstallApp = async (deferredPrompt: any, toast: (options: any) => void, setDeferredPrompt: (prompt: any) => void) => {
  if (!deferredPrompt) {
    toast({
      title: "Установка",
      description: "Нажмите 'Добавить на главный экран' в меню вашего браузера Chrome.",
    });
    return;
  }
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  if (outcome === 'accepted') {
    setDeferredPrompt(null);
  }
};
