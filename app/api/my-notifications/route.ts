import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { teacherIdOf } from "@/lib/teacherId";

export const runtime = "nodejs";

/** 自分宛のお知らせ（自分の実践記録へのいいね・コメント） */
export async function GET() {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const myId = teacherIdOf(session!.user!.email!);
  const snap = await getAdminDb()
    .collection("userNotifications")
    .where("teacherId", "==", myId)
    .get();
  const items: any[] = [];
  snap.forEach((d) => items.push({ id: d.id, ...(d.data() as any) }));
  items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return NextResponse.json({ items: items.slice(0, 50) });
}

/** 全部を既読にする */
export async function POST() {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const myId = teacherIdOf(session!.user!.email!);
  const db = getAdminDb();
  const snap = await db
    .collection("userNotifications")
    .where("teacherId", "==", myId)
    .where("read", "==", false)
    .get();
  const batch = db.batch();
  snap.forEach((d) => batch.update(d.ref, { read: true }));
  await batch.commit();
  return NextResponse.json({ updated: snap.size });
}
