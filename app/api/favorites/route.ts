import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { teacherIdOf, RECORD_COLLECTIONS } from "@/lib/teacherId";
export const runtime = "nodejs";
export async function GET() {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const myId = teacherIdOf(session!.user!.email!);
  const snap = await getAdminDb().collection("favorites").where("teacherId", "==", myId).get();
  const items: any[] = [];
  snap.forEach((d) => items.push(d.data()));
  return NextResponse.json({ items });
}
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const collection = String(body?.collection ?? "");
  const recordId = String(body?.recordId ?? "").slice(0, 200);
  const title = String(body?.title ?? "").slice(0, 200);
  if (!RECORD_COLLECTIONS.includes(collection) || !recordId)
    return NextResponse.json({ error: "入力が不正です" }, { status: 400 });
  const myId = teacherIdOf(session!.user!.email!);
  const ref = getAdminDb().collection("favorites").doc(`${myId}__${collection}__${recordId}`);
  const existing = await ref.get();
  if (existing.exists) { await ref.delete(); return NextResponse.json({ saved: false }); }
  await ref.set({ teacherId: myId, collection, recordId, title, createdAt: new Date().toISOString() });
  return NextResponse.json({ saved: true });
}
