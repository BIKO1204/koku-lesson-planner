// app/api/admin/practice-records/unshare/route.ts
// 管理者が共有版実践記録を共有から外す（isShared: false）。
// 個人の実践記録自体は削除しないため、誤操作でも復旧できる。
import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { getAdminDb } from "@/lib/firebaseAdmin";

export const runtime = "nodejs";

const ALLOWED_COLLECTIONS = new Set([
  "practiceRecords_reading",
  "practiceRecords_discussion",
  "practiceRecords_writing",
  "practiceRecords_language_activity",
]);

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
  }
  const isAdmin =
    (session.user as any).admin === true || (session.user as any).role === "admin";
  if (!isAdmin) {
    return NextResponse.json(
      { error: "管理者のみ実行できます" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const collectionName = typeof body?.collection === "string" ? body.collection : "";
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  if (!ALLOWED_COLLECTIONS.has(collectionName) || !id || id.includes("/")) {
    return NextResponse.json({ error: "対象が不正です" }, { status: 400 });
  }

  try {
    const ref = getAdminDb().collection(collectionName).doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "対象が見つかりません" }, { status: 404 });
    }
    await ref.update({ isShared: false });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("admin unshare failed", e);
    return NextResponse.json(
      { error: "共有解除に失敗しました" },
      { status: 500 }
    );
  }
}
