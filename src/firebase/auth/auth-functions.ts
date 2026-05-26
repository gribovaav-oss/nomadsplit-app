
'use client';

import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  setPersistence,
  browserLocalPersistence,
  type Auth 
} from 'firebase/auth';

/**
 * Вход через Google через Popup для стабильной работы.
 */
export async function signInWithGoogle(auth: Auth) {
  try {
    await setPersistence(auth, browserLocalPersistence);
    
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({
      prompt: 'select_account'
    });
    
    const result = await signInWithPopup(auth, provider);
    return result.user;

  } catch (error: any) {
    if (error.code === 'auth/popup-closed-by-user') {
      return null;
    }

    if (error.code === 'auth/unauthorized-domain') {
      throw new Error('Этот домен не авторизован в консоли Firebase (Authorized Domains).');
    }
    
    if (error.code === 'auth/popup-blocked') {
      throw new Error('Всплывающее окно заблокировано браузером.');
    }

    throw new Error('Ошибка авторизации. Проверьте настройки доменов в Firebase.');
  }
}

export async function logout(auth: Auth) {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
}

export const handleLogin = async (auth: Auth, toast: any) => {
  try {
    await signInWithGoogle(auth);
    toast({ title: "Успешный вход!" });
  } catch (error: any) {
    toast({ 
      title: "Ошибка входа", 
      description: error.message,
      variant: "destructive" 
    });
  }
};

export const handleLogout = async (auth: Auth, toast: any) => {
  try {
    await logout(auth);
    toast({ title: "Вы вышли из системы" });
  } catch (error) {
    toast({ title: "Ошибка выхода", variant: "destructive" });
  }
};
