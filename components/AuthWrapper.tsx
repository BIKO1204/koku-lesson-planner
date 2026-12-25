"use client";

import React, { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";

type AuthWrapperProps = {
  children: ReactNode;
};

export default function AuthWrapper({ children }: AuthWrapperProps) {
  const { data: session, status } = useSession();
  const [isMobile, setIsMobile] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname() ?? ""; // nullの場合は空文字列を代入

  // 認証不要ページのパス（トップ・規約等は未ログインで閲覧可。本体機能は招待制のまま）
  const noAuthPaths = ["/", "/welcome", "/login", "/terms", "/privacy", "/faq", "/contact", "/chatbot"];

  useEffect(() => {
    if (status === "unauthenticated" && !noAuthPaths.includes(pathname)) {
      signIn();
    }

    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, [status, pathname]);

  if (status === "loading") {
    return <p>読み込み中...</p>;
  }

  // 認証不要ページなら認証スキップして即レンダー
  if (noAuthPaths.includes(pathname)) {
    return (
      <>
        {status === "authenticated" && (
          <header style={{ position: "fixed", top: 0, right: 0, padding: "8px", zIndex: 1000, background: "var(--paper)", borderBottomLeftRadius: 8, boxShadow: "0 0 8px rgba(0,0,0,0.1)" }}>
            <button onClick={() => signOut({ callbackUrl: "/" })} style={{ padding: "6px 12px", border: "1px solid var(--keisen)", borderRadius: 4, cursor: "pointer", fontSize: "0.9rem", color: "var(--sumi)", background: "transparent", whiteSpace: "nowrap", minHeight: 44 }}>
              ログアウト
            </button>
          </header>
        )}
        <main style={{ paddingTop: 48 }}>{children}</main>
      </>
    );
  }

  if (status === "authenticated") {
    return (
      <>
        {/* ヘッダーのメニュー */}
        <header
          style={{
            position: "fixed",
            top: 0,
            right: 0,
            padding: "8px",
            zIndex: 1000,
            background: "var(--paper)",
            borderBottomLeftRadius: 8,
            boxShadow: "0 0 8px rgba(0,0,0,0.1)",
          }}
        >
          {/* スマホはメニューボタン表示 */}
          {false ? (<></>) : (
            /* 全ページにログアウトボタンを直接表示 */
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              style={{
                padding: "6px 12px",
                border: "1px solid var(--keisen)",
                borderRadius: 4,
                cursor: "pointer",
                fontSize: "0.9rem",
                color: "var(--sumi)",
                background: "transparent",
              }}
            >
              ログアウト
            </button>
          )}
        </header>

        {/* 認証済みコンテンツ */}
        <main style={{ paddingTop: 48 }}>{children}</main>
      </>
    );
  }

  return null;
}
