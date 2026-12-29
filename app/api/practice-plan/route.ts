import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getAdminDb } from "@/lib/firebaseAdmin";

export const runtime = "nodejs";

const TYPES = ["reading", "writing", "discussion", "language_activity"];

/** 共有版実践記録に紐づく授業案（共有中の記録のみ返す） */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;

  const type = req.nextUrl.searchParams.get("type") || "";
  const id = (req.nextUrl.searchParams.get("id") || "").slice(0, 128);
  if (!TYPES.includes(type) || !id) {
    return NextResponse.json({ error: "パラメータが不正です" }, { status: 400 });
  }

  const db = getAdminDb();
  const recSnap = await db.collection(`practiceRecords_${type}`).doc(id).get();
  if (!recSnap.exists) {
    return NextResponse.json({ error: "記録がありません" }, { status: 404 });
  }
  const rec = recSnap.data() as any;
  if (rec.isShared !== true && rec.shared !== true) {
    return NextResponse.json({ error: "共有されていません" }, { status: 404 });
  }

  const planId = typeof rec.lessonId === "string" && rec.lessonId ? rec.lessonId : id;
  const planSnap = await db.collection(`lesson_plans_${type}`).doc(planId).get();
  if (!planSnap.exists) {
    return NextResponse.json({ result: null });
  }
  return NextResponse.json({ result: (planSnap.data() as any).result ?? null });
}
