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
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error) {
    console.error("Ошибка при входе через Google:", error);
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
    toast({ title: "Добро пожаловать!" });
  } catch (error) {
    toast({ title: "Ошибка входа", variant: "destructive" });
  }
};

export const handleLogout = async (auth: Auth, toast: any, setShowProfileSettings: any, setActiveTripId: any) => {
  try {
    await logout(auth);
    setShowProfileSettings(false);
    setActiveTripId(null);
    toast({ title: "Вы вышли из аккаунта" });
  } catch (error) {
    toast({ title: "Ошибка выхода", variant: "destructive" });
  }
};
