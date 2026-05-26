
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
 * Вход через Google через Popup для стабильной работы в веб-средах.
 */
export async function signInWithGoogle(auth: Auth) {
  try {
    await setPersistence(auth, browserLocalPersistence);
    
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({
      prompt: 'select_account'
    });
    
    // Используем signInWithPopup вместо signInWithRedirect для мгновенного результата без перезагрузки всей страницы
    const result = await signInWithPopup(auth, provider);
    return result.user;

  } catch (error: any) {
    if (error.code === 'auth/popup-closed-by-user') {
      return null;
    }

    console.error("Firebase Auth Error:", error.code, error.message);
    
    if (error.code === 'auth/unauthorized-domain') {
      throw new Error(`Этот домен не авторизован в консоли Firebase.`);
    }
    
    if (error.code === 'auth/popup-blocked') {
      throw new Error('Всплывающее окно заблокировано браузером. Пожалуйста, разрешите всплывающие окна для этого сайта.');
    }

    throw new Error('Ошибка авторизации. Попробуйте еще раз или используйте другой браузер.');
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
