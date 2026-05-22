'use client';

import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  type Auth 
} from 'firebase/auth';

/**
 * Вход через Google с расширенной диагностикой домена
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
    console.error("Firebase Auth Error:", error.code, error.message);
    
    // Получаем текущий домен для подсказки пользователю
    const currentDomain = typeof window !== 'undefined' ? window.location.hostname : 'этот домен';

    if (error.code === 'auth/unauthorized-domain') {
      throw new Error(`Домен ${currentDomain} не авторизован. Скопируйте именно его и добавьте в консоль Firebase (Authentication > Settings > Authorized Domains).`);
    }
    
    if (error.code === 'auth/popup-blocked') {
      throw new Error('Всплывающее окно заблокировано. Пожалуйста, разрешите всплывающие окна для этого сайта.');
    }

    if (error.code === 'auth/cancelled-popup-request') {
      return null;
    }

    if (error.code === 'auth/operation-not-allowed') {
      throw new Error('Метод входа через Google не включен в консоли Firebase (Authentication > Sign-in method).');
    }
    
    throw new Error(error.message || 'Произошла ошибка при входе.');
  }
}

/**
 * Выход из системы
 */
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
    toast({ title: "Вы вышли из аккаунта" });
  } catch (error) {
    toast({ title: "Ошибка выхода", variant: "destructive" });
  }
};
