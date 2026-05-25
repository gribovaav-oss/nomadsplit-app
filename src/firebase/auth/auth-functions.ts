'use client';

import { 
  GoogleAuthProvider, 
  signInWithRedirect, 
  signOut, 
  setPersistence,
  browserLocalPersistence,
  type Auth 
} from 'firebase/auth';

/**
 * Вход через Google с настройкой сохранения сессии для предотвращения ошибок состояния
 */
export async function signInWithGoogle(auth: Auth) {
  try {
    // Устанавливаем сохранение в local storage, чтобы избежать проблем с сессией в некоторых браузерах
    await setPersistence(auth, browserLocalPersistence);
    
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({
      prompt: 'select_account'
    });
    
    // Используем signInWithRedirect вместо signInWithPopup
    await signInWithRedirect(auth, provider);
    // signInWithRedirect перенаправляет страницу, поэтому код ниже не будет выполнен в этот раз.
    // Результат будет получен после перенаправления обратно в ваше приложение.
    // Вам нужно будет обработать это в `getRedirectResult`.

  } catch (error: any) {
    if (error.code === 'auth/popup-closed-by-user') {
      return null;
    }

    console.error("Firebase Auth Error:", error.code, error.message);
    
    const currentDomain = typeof window !== 'undefined' ? window.location.hostname : 'этот домен';

    if (error.code === 'auth/unauthorized-domain') {
      throw new Error(`Домен ${currentDomain} не авторизован в консоли Firebase.`);
    }
    
    if (error.code === 'auth/popup-blocked') {
      // Этот блок больше не нужен, но оставляю его для информации
      throw new Error('Всплывающее окно заблокировано. Пожалуйста, разрешите всплывающие окна.');
    }

    throw new Error('Ошибка авторизации. Попробуйте обновить страницу или использовать другой браузер.');
  }
}

export async function logout(auth: Auth) {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Logout Error:", error);
    throw error;
  }
}

export const handleLogin = async (auth: Auth, toast: any) => {
  try {
    await signInWithGoogle(auth);
    // так как происходит редирект, тост здесь не сработает
    // нужно обрабатывать результат после редиректа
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
