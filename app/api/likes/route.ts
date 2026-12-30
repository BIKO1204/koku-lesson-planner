import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { teacherIdOf, RECORD_COLLECTIONS } from "@/lib/teacherId";
import { notifyRecordOwner } from "@/lib/notify";

export const runtime = "nodejs";

/** いいね一覧取得: ?keys=collection:recordId,collection:recordId */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const myId = teacherIdOf(session!.user!.email!);
  const keys = (req.nextUrl.searchParams.get("keys") || "").split(",").filter(Boolean).slice(0, 200);
  const db = getAdminDb();
  const snap = await db.collection("likes").get();
  const result: Record<string, { count: number; liked: boolean }> = {};
  for (const k of keys) result[k] = { count: 0, liked: false };
  snap.forEach((d) => {
    const v = d.data();
    const k = `${v.collection}:${v.recordId}`;
    if (result[k]) {
      result[k].count += 1;
      if (v.teacherId === myId) result[k].liked = true;
    }
  });
  return NextResponse.json({ likes: result });
}

/** いいね切替 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const collection = String(body?.collection ?? "");
  const recordId = String(body?.recordId ?? "").slice(0, 200);
  if (!RECORD_COLLECTIONS.includes(collection) || !recordId)
    return NextResponse.json({ error: "入力が不正です" }, { status: 400 });
  const myId = teacherIdOf(session!.user!.email!);
  const db = getAdminDb();
  // 共有版のいいね（Firestore直接更新）からのお知らせ専用呼び出し
  if (body?.notifyOnly === true) {
    const profileSnap = await db.collection("teacherProfiles").doc(myId).get();
    const actorName = String(profileSnap.exists ? profileSnap.data()?.nickname ?? "" : "").trim() || "先生";
    await notifyRecordOwner(db, { collection, recordId, type: "like", actorTeacherId: myId, actorName });
    return NextResponse.json({ ok: true });
  }
  const ref = db.collection("likes").doc(`${collection}__${recordId}__${myId}`);
  const existing = await ref.get();
  let liked: boolean;
  if (existing.exists) { await ref.delete(); liked = false; }
  else {
    await ref.set({ collection, recordId, teacherId: myId, createdAt: new Date().toISOString() });
    liked = true;
  }
  if (liked) {
    const profileSnap = await db.collection("teacherProfiles").doc(myId).get();
    const actorName = String(profileSnap.exists ? profileSnap.data()?.nickname ?? "" : "").trim() || "先生";
    await notifyRecordOwner(db, { collection, recordId, type: "like", actorTeacherId: myId, actorName });
  }
  const snap = await db.collection("likes")
    .where("collection", "==", collection).where("recordId", "==", recordId).get();
  return NextResponse.json({ liked, count: snap.size });
}
