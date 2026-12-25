// lib/allowedUsers.ts
// 招待制ベータの許可リスト判定（サーバー側）。
// ALLOWED_EMAILS（カンマ区切り）に載っているメールと管理者だけが利用できる。
// 未設定の場合は管理者のみ許可（安全側）。
import { NextResponse } from "next/server";

function parseEmails(value: string | undefined): Set<string> {
  return new Set(
    (value ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (parseEmails(process.env.ADMIN_EMAILS).has(normalized)) return true;
  return parseEmails(process.env.ALLOWED_EMAILS).has(normalized);
}

/**
 * 主要API用チェック。セッションが無ければ401、許可リスト外なら403の
 * NextResponseを返し、許可されていればnullを返す。
 */
export function requireAllowedUser(session: any): NextResponse | null {
  const email = session?.user?.email;
  if (!email) {
    return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
  }
  const isAdmin = session.user.admin === true || session.user.role === "admin";
  if (!isAdmin && !isAllowedEmail(email)) {
    return NextResponse.json(
      { error: "現在は招待制のため、このアカウントでは利用できません" },
      { status: 403 }
    );
  }
  return null;
}
