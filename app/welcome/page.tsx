// app/welcome/page.tsx
"use client";

import { signIn, signOut, useSession } from "next-auth/react";

export default function WelcomePage() {
  const { data: session, status } = useSession();
  const isAdmin = (session?.user as any)?.admin === true;
  const role = (session?.user as any)?.role ?? "unknown";

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", fontFamily: "var(--font-gothic)" }}>
      <div className="koku-card" style={{ width: "min(720px, 95vw)", padding: 20 }}>
        <h1 className="font-mincho" style={{ marginTop: 0 }}>ようこそ</h1>

        <div style={{ lineHeight: 1.7, fontSize: 14, background: "var(--kinari)", padding: 12, borderRadius: 10 }}>
          <div><b>status</b>: {status}</div>
          <div><b>email</b>: {session?.user?.email ?? "(none)"}</div>
          <div><b>admin</b>: {String(isAdmin)}</div>
          <div><b>role</b>: {String(role)}</div>
        </div>

        <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
          {status !== "authenticated" ? (
            <button className="koku-cta" onClick={() => signIn("google", { callbackUrl: "/admin" })}>
              Googleでログイン（/adminへ）
            </button>
          ) : (
            <>
              <button className="koku-btn-sub" onClick={() => (window.location.href = "/admin")} disabled={!isAdmin}>
                管理者ページへ
              </button>
              <button className="koku-btn-sub" onClick={() => signOut({ callbackUrl: "/welcome" })}>
                ログアウト
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
