"use client";
import { getFirebaseAuth } from "@/lib/firebase";
import { useEffect } from "react";
import { signInWithCustomToken } from "firebase/auth";

export default function EnsureFirebaseLogin() {
  useEffect(() => {
    (async () => {
      const auth = getFirebaseAuth();
      if (auth.currentUser) return; // 既にログイン済みなら何もしない
      try {
        const res = await fetch("/api/firebase/custom-token", { cache: "no-store" });
        if (!res.ok) return; // 未ログイン(NextAuth)なら 401
        const json = await res.json();
        const token = json?.customToken ?? json?.token;
        if (!token) return;
        await signInWithCustomToken(auth, token);
      } catch {
        /* noop */
      }
    })();
  }, []);
  return null;
}
