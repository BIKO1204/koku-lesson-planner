import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { teacherIdOf } from "@/lib/teacherId";

export const runtime = "nodejs";

async function enrich(
  db: FirebaseFirestore.Firestore,
  items: { collection: string; recordId: string; title?: string; createdAt?: string }[]
) {
  const out: any[] = [];
  for (const it of items.slice(0, 100)) {
    let title = it.title || "";
    let authorName = "";
    let isShared = false;
    try {
      const snap = await db.collection(it.collection).doc(it.recordId).get();
      if (snap.exists) {
        const d = snap.data() as any;
        title = String(d?.unitName ?? d?.title ?? title ?? "実践記録");
        authorName = String(d?.authorName ?? "");
        isShared = d?.isShared === true || d?.shared === true;
      }
    } catch {}
    out.push({
      collection: it.collection,
      recordId: it.recordId,
      title: title || "実践記録",
      authorName,
      isShared,
      createdAt: it.createdAt ?? "",
    });
  }
  return out;
}

/** 自分が保存した実践記録と、いいねした実践記録の一覧 */
export async function GET() {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const myId = teacherIdOf(session!.user!.email!);
  const db = getAdminDb();

  const favSnap = await db
    .collection("favorites")
    .where("teacherId", "==", myId)
    .get();
  const favorites: any[] = [];
  favSnap.forEach((d) => favorites.push(d.data()));

  const likeSnap = await db
    .collection("likes")
    .where("teacherId", "==", myId)
    .get();
  const likes: any[] = [];
  likeSnap.forEach((d) => likes.push(d.data()));

  return NextResponse.json({
    favorites: await enrich(db, favorites),
    likes: await enrich(db, likes),
  });
}
