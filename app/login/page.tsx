"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession, signIn } from "next-auth/react";

function LoginInner() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams?.get("error");

  useEffect(() => {
    if (status === "authenticated") {
      // アクセストークンをlocalStorageに安全に保存（存在チェックあり）
      if (session && typeof (session as any).accessToken === "string") {
        localStorage.setItem("googleAccessToken", (session as any).accessToken);
      }
      router.replace("/"); // ログイン成功後、トップページへ遷移
    }
  }, [session, status, router]);

  if (status === "loading") return null; // 読み込み中は何も表示しない

  return (
    <main
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "1.25rem",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        background: "var(--kinari)",
        padding: "2rem",
        boxSizing: "border-box",
        fontFamily: "var(--font-gothic)",
      }}
    >
      {error && (
        <p
          role="alert"
          style={{
            maxWidth: 520,
            margin: 0,
            padding: "1rem 1.25rem",
            background: "#FDF3F2",
            border: "1px solid var(--shu)",
            borderRadius: 8,
            color: "var(--sumi)",
            fontSize: "1rem",
            lineHeight: 1.7,
          }}
        >
          現在は招待制のため、このアカウントでは利用できません。
          招待されたメールアドレスのGoogleアカウントでログインしてください。
        </p>
      )}
      <button
        onClick={() => signIn("google")}
        style={{
          padding: "1rem 2rem",
          fontSize: "1.4rem",
          backgroundColor: "var(--ai)",
          color: "var(--kinari)",
          border: "none",
          borderRadius: 8,
          cursor: "pointer",
        }}
      >
        Googleアカウントで
        <br />
        ログイン
      </button>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}
