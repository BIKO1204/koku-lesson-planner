"use client";
import { getFirebaseAuth } from "@/lib/firebase";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "./contexts/AuthContext";
import { onAuthStateChanged, signInWithCustomToken } from "firebase/auth";
import Landing from "@/components/Landing";
import { signOut } from "next-auth/react";
import Icon, { IconChip, type IconName } from "@/components/Icons";

/* =========================================================
 * トップ: 未ログイン時はランディング、ログイン後はホーム
 * ======================================================= */
export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) {
    return <p style={{ textAlign: "center", marginTop: 100 }}>読み込み中…</p>;
  }
  if (!user) return <Landing />;
  return <Dashboard />;
}

/* =========================================================
 * Dashboard（ホーム）
 * ======================================================= */

type MenuItem = { href: string; label: string; mark: string; icon: IconName };

function buildMenu(isAdmin: boolean): MenuItem[] {
  const base: MenuItem[] = [
    { href: "/plan", label: "授業案を作成する", mark: "var(--shu)", icon: "plan" },
    { href: "/plan/history", label: "保存された授業案を見る", mark: "var(--ai)", icon: "saved" },
    { href: "/practice/history", label: "授業実践の記録を見る", mark: "var(--ai)", icon: "practice" },
    { href: "/practice/share", label: "共有版実践記録を見る", mark: "var(--wakatake)", icon: "share" },
    { href: "/models/create", label: "新しい教育観モデルを作成する", mark: "var(--wakatake)", icon: "modelCreate" },
    { href: "/models", label: "教育観モデルを一覧で見る", mark: "var(--wakatake)", icon: "modelList" },
    { href: "/models/history", label: "教育観モデル履歴を見る", mark: "var(--ai)", icon: "history" },
  ];
  return isAdmin
    ? [...base, { href: "/admin/users", label: "管理者ページ", mark: "var(--ai)", icon: "admin" }]
    : base;
}

function Dashboard() {
  const [isAdmin, setIsAdmin] = useState(false);

  // NextAuth → Firebase ブリッジ（未ログインなら custom token サインイン）
  useEffect(() => {
    (async () => {
      const auth = getFirebaseAuth();
      if (auth.currentUser) return;
      try {
        const res = await fetch("/api/firebase/custom-token", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json(); const token = json?.customToken ?? json?.token;
        if (!token) return;
        await signInWithCustomToken(auth, token);
      } catch { /* noop */ }
    })();
  }, []);

  // Firebase claimsで管理者判定
  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) return setIsAdmin(false);
      try {
        await u.getIdToken(true);
        const { claims } = await u.getIdTokenResult();
        setIsAdmin(claims.admin === true || claims.role === "admin");
      } catch {
        setIsAdmin(false);
      }
    });
    return () => unsub();
  }, []);

  const items = buildMenu(isAdmin);
  const [primary, ...rest] = items;

  return (
    <main style={{ padding: "24px 16px 48px", maxWidth: 760, margin: "0 auto" }}>
      <header style={{ margin: "8px 0 24px" }}>
        <h1
          className="font-mincho"
          style={{ fontSize: "clamp(28px, 7vw, 40px)", lineHeight: 1.4, margin: 0, color: "var(--sumi)", fontWeight: 700 }}
        >
          国語授業プランナーへ
          <br />
          <span style={{ color: "var(--shu)" }}>ようこそ</span>
        </h1>
        <p style={{ margin: "8px 0 0", fontSize: 15, lineHeight: 1.8, color: "var(--sumi-soft)" }}>
          授業案の作成・実践記録の共有・教育観の蓄積をこの1画面から。
        </p>
      </header>

      {/* 主CTA（塗りは1つ） */}
      <Link
        href={primary.href}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          minHeight: 80,
          padding: "18px 20px",
          background: "var(--shu)",
          color: "var(--kinari)",
          borderRadius: 6,
          textDecoration: "none",
          marginBottom: 20,
        }}
      >
        <Icon name={primary.icon} size={30} />
        <span style={{ minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 19, fontWeight: 700, lineHeight: 1.45 }}>
            {primary.label}
          </span>
          <span style={{ display: "block", fontSize: 13.5, lineHeight: 1.6, marginTop: 2 }}>
            {hintText(primary.href)}
          </span>
        </span>
        <span aria-hidden style={{ marginLeft: "auto", fontSize: 24, lineHeight: 1 }}>›</span>
      </Link>

      {/* メニュー一覧 */}
      <nav style={{ display: "grid", gap: 12, gridAutoRows: "1fr" }} aria-label="メニュー">
        {rest.map((it) => (
          <Link key={it.href} href={it.href} className="koku-menu-item">
            <IconChip name={it.icon} color={it.mark} />
            <span style={{ minWidth: 0 }}>
              <span className="koku-menu-label" style={{ display: "block" }}>{it.label}</span>
              <span className="koku-menu-desc" style={{ display: "block" }}>{hintText(it.href)}</span>
            </span>
            <span aria-hidden className="koku-menu-chevron">›</span>
          </Link>
        ))}
      </nav>

      <button
        onClick={() => signOut({ callbackUrl: "/" })}
        style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 28, minHeight: 52, padding: "12px 20px", background: "transparent", color: "var(--sumi)", border: "1px solid var(--keisen)", borderRadius: 6, fontSize: 16, fontWeight: 700, cursor: "pointer" }}
      >
        <Icon name="logout" size={20} />
        ログアウト
      </button>
    </main>
  );
}

/* 小さな説明文（ヒント） */
function hintText(href: string): string {
  switch (true) {
    case href.startsWith("/plan?") || href === "/plan":
      return "授業づくりをAIが手伝うこともできます。";
    case href === "/plan/history":
      return "保存済みの授業案を再編集・PDF化できます。";
    case href === "/practice/history":
      return "自分の実践記録を一覧で確認。";
    case href === "/practice/share":
      return "他の先生の板書・振り返りからヒントを得ましょう。";
    case href === "/models/create":
      return "あなたの教育観を言語化し、土台に。";
    case href === "/models":
      return "みんなの教育観を参照。授業案の出発点に。";
    case href === "/models/history":
      return "教育観の変更履歴を確認。";
    case href.startsWith("/admin"):
      return "ユーザー管理などの管理者向け機能。";
    default:
      return "";
  }
}
