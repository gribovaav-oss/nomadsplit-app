'use client';

import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  type Auth 
} from 'firebase/auth';

/**
 * Вход через Google с расширенной обработкой ошибок для доменов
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
    
    if (error.code === 'auth/unauthorized-domain') {
      throw new Error('Домен не авторизован в Firebase Console. Пожалуйста, убедитесь, что текущий URL добавлен в раздел Authentication > Settings > Authorized Domains.');
    }
    
    if (error.code === 'auth/popup-blocked') {
      throw new Error('Всплывающее окно заблокировано. Пожалуйста, разрешите всплывающие окна в браузере.');
    }

    if (error.code === 'auth/cancelled-popup-request') {
      return null; // Пользователь просто закрыл окно
    }
    
    throw error;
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
