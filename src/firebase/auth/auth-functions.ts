'use client';

import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  type Auth 
} from 'firebase/auth';

/**
 * Вход через Google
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
    console.error("Ошибка при входе через Google:", error);
    
    if (error.code === 'auth/unauthorized-domain') {
      throw new Error('Этот домен не разрешен для авторизации. Пожалуйста, добавьте текущий URL в Firebase Console > Authentication > Settings > Authorized Domains.');
    }
    
    if (error.code === 'auth/popup-blocked') {
      throw new Error('Всплывающее окно заблокировано. Пожалуйста, разрешите всплывающие окна для этого сайта.');
    }
    
    throw error;
  }
}

/**
 * Выход из аккаунта
 */
export async function logout(auth: Auth) {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Ошибка при выходе:", error);
    throw error;
  }
}

export const handleLogin = async (auth: Auth, toast: any) => {
  try {
    await signInWithGoogle(auth);
    toast({ 
      title: "Успешный вход", 
      description: "Добро пожаловать в NomadSplit!" 
    });
  } catch (error: any) {
    toast({ 
      title: "Ошибка входа", 
      description: error.message || "Не удалось войти через Google",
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
