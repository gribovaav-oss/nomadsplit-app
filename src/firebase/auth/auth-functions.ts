'use client';

import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  type Auth 
} from 'firebase/auth';

/**
 * Вход через Google с расширенной диагностикой
 */
export async function signInWithGoogle(auth: Auth) {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: 'select_account'
  });
  
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error: any) {
    // Если пользователь сам закрыл окно, просто возвращаем null без ошибки
    if (error.code === 'auth/popup-closed-by-user') {
      return null;
    }

    console.error("Firebase Auth Error:", error.code, error.message);
    
    const currentDomain = typeof window !== 'undefined' ? window.location.hostname : 'этот домен';

    if (error.code === 'auth/unauthorized-domain') {
      throw new Error(`Домен ${currentDomain} не авторизован в консоли Firebase (Authentication > Settings > Authorized Domains).`);
    }
    
    if (error.code === 'auth/popup-blocked') {
      throw new Error('Всплывающее окно заблокировано браузером. Пожалуйста, разрешите всплывающие окна для этого сайта.');
    }

    throw new Error(error.message || 'Ошибка авторизации.');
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
    const user = await signInWithGoogle(auth);
    if (user) {
      toast({ 
        title: "Успешный вход", 
        description: `Добро пожаловать, ${user.displayName}!` 
      });
    }
  } catch (error: any) {
    toast({ 
      title: "Ошибка входа", 
      description: error.message,
      variant: "destructive" 
    });
  }
};

export const handleLogout = async (auth: Auth, toast: any, setShowProfileSettings: any, setActiveTripId: any) => {
  try {
    await logout(auth);
    if (setShowProfileSettings) setShowProfileSettings(false);
    if (setActiveTripId) setActiveTripId(null);
    toast({ title: "Вы вышли из системы" });
  } catch (error) {
    toast({ title: "Ошибка выхода", variant: "destructive" });
  }
};
