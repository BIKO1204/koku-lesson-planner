"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { getFirebaseAuth, FirebaseConfigError } from "@/lib/firebase";
import {
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  User,
  createUserWithEmailAndPassword,
} from "firebase/auth";

export type AuthContextType = {
  user: User | null;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;  // 追加
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (currentUser) => {
        setUser(currentUser);
        setLoading(false);
      });
      return () => unsubscribe();
    } catch (e) {
      // 環境変数不足のまま公開された場合に、白画面ではなく設定不足と分かる表示にする
      setConfigError(
        e instanceof FirebaseConfigError
          ? e.message
          : "認証の初期化に失敗しました。管理者に連絡してください。"
      );
      setLoading(false);
      return undefined;
    }
  }, []);

  // Googleログイン関数
  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(getFirebaseAuth(), provider);
  };

  // メール・パスワード登録関数
  const signup = async (email: string, password: string) => {
    await createUserWithEmailAndPassword(getFirebaseAuth(), email, password);
  };

  const logout = async () => {
    await signOut(getFirebaseAuth());
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, loginWithGoogle, logout, signup }}
    >
      {loading ? (
        <div>認証中...</div>
      ) : configError ? (
        <div style={{ padding: 24, lineHeight: 1.7 }}>
          <p>アプリの設定が不足しているため、現在ご利用いただけません。</p>
          <p>{configError}</p>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
