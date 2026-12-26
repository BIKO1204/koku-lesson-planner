"use client";

import React, { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useSession, signIn, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "@/components/Icons";

type AuthWrapperProps = {
  children: ReactNode;
};

// ハンバーガーメニューの主要リンク（全ページ共通・共通アイコン）
const MENU_LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "ホーム", icon: "home" },
  { href: "/plan", label: "授業案を作成する", icon: "plan" },
  { href: "/plan/history", label: "保存された授業案を見る", icon: "saved" },
  { href: "/practice/history", label: "授業実践の記録を見る", icon: "practice" },
  { href: "/practice/share", label: "共有版実践記録を見る", icon: "share" },
  { href: "/teacher/me", label: "自分の紹介ページ", icon: "users" },
  { href: "/ranking", label: "ランキング", icon: "bell" },
  { href: "/models/create", label: "新しい教育観モデルを作成する", icon: "modelCreate" },
  { href: "/models", label: "教育観モデルを一覧で見る", icon: "modelList" },
  { href: "/models/history", label: "教育観モデル履歴を見る", icon: "history" },
  { href: "/pricing", label: "料金プラン", icon: "doc" },
  { href: "/contact", label: "お問い合わせ", icon: "mail" },
  { href: "/terms", label: "利用規約", icon: "doc" },
  { href: "/privacy", label: "プライバシーポリシー", icon: "shield" },
  { href: "/faq", label: "よくある質問（FAQ）", icon: "question" },
  { href: "/admin/users", label: "管理者ページ", icon: "admin" },
];

const headerButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  padding: "6px 12px",
  border: "1px solid var(--keisen)",
  borderRadius: 4,
  cursor: "pointer",
  fontSize: "0.9rem",
  color: "var(--sumi)",
  background: "transparent",
  whiteSpace: "nowrap",
  minHeight: 44,
  minWidth: 44,
  justifyContent: "center",
};

export default function AuthWrapper({ children }: AuthWrapperProps) {
  const { status } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname() ?? ""; // nullの場合は空文字列を代入

  // 認証不要ページのパス（トップ・規約等は未ログインで閲覧可。本体機能は招待制のまま）
  const noAuthPaths = ["/", "/welcome", "/login", "/terms", "/privacy", "/faq", "/contact", "/chatbot", "/pricing", "/tokushoho"];

  useEffect(() => {
    if (status === "unauthenticated" && !noAuthPaths.includes(pathname)) {
      signIn();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, pathname]);

  // ページが変わったらメニューを閉じる
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  if (status === "loading") {
    return <p>読み込み中...</p>;
  }

  const isNoAuthPage = noAuthPaths.includes(pathname);
  if (!isNoAuthPage && status !== "authenticated") {
    return null;
  }

  // 全ページ共通ヘッダー: ログアウト直接表示（ログイン中）＋ハンバーガーメニュー
  return (
    <>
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
          display: "flex",
          gap: 8,
          alignItems: "flex-start",
        }}
      >
        {status === "authenticated" ? (
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            style={headerButtonStyle}
          >
            <Icon name="logout" size={18} />
            ログアウト
          </button>
        ) : (
          <button onClick={() => signIn()} style={headerButtonStyle}>
            <Icon name="login" size={18} />
            ログイン
          </button>
        )}
        <button
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "メニューを閉じる" : "メニューを開く"}
          aria-expanded={menuOpen}
          style={headerButtonStyle}
        >
          <Icon name={menuOpen ? "close" : "menu"} size={22} />
        </button>
      </header>

      {menuOpen && (
        <nav
          aria-label="メインメニュー"
          style={{
            position: "fixed",
            top: 64,
            right: 8,
            zIndex: 1000,
            width: "min(320px, calc(100vw - 16px))",
            maxHeight: "calc(100dvh - 80px)",
            overflowY: "auto",
            background: "var(--paper)",
            border: "1px solid var(--keisen)",
            borderRadius: 8,
            boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
            padding: 8,
          }}
        >
          {MENU_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                minHeight: 44,
                padding: "8px 10px",
                borderRadius: 6,
                color: "var(--sumi)",
                textDecoration: "none",
                fontSize: "0.95rem",
                background: pathname === link.href ? "var(--kinari)" : "transparent",
              }}
            >
              <Icon name={link.icon} size={20} style={{ color: "var(--ai)" }} />
              {link.label}
            </Link>
          ))}
          {status === "authenticated" ? (
            <button
              onClick={() => {
                setMenuOpen(false);
                signOut({ callbackUrl: "/" });
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                minHeight: 44,
                padding: "8px 10px",
                border: "none",
                borderTop: "1px solid var(--keisen)",
                borderRadius: 0,
                background: "transparent",
                color: "var(--sumi)",
                cursor: "pointer",
                fontSize: "0.95rem",
                textAlign: "left",
              }}
            >
              <Icon name="logout" size={20} style={{ color: "var(--shu)" }} />
              ログアウト
            </button>
          ) : (
            <button
              onClick={() => {
                setMenuOpen(false);
                signIn();
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                minHeight: 44,
                padding: "8px 10px",
                border: "none",
                borderTop: "1px solid var(--keisen)",
                borderRadius: 0,
                background: "transparent",
                color: "var(--sumi)",
                cursor: "pointer",
                fontSize: "0.95rem",
                textAlign: "left",
              }}
            >
              <Icon name="login" size={20} style={{ color: "var(--shu)" }} />
              ログイン
            </button>
          )}
        </nav>
      )}

      <main style={{ paddingTop: 72 }}>{children}</main>
    </>
  );
}
