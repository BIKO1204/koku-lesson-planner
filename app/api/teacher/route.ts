import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { teacherIdOf, RECORD_COLLECTIONS } from "@/lib/teacherId";

export const runtime = "nodejs";

/** 先生の紹介: プロフィール・投稿数・いいね合計・共有授業案一覧 */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const id = (req.nextUrl.searchParams.get("id") || "").slice(0, 64);
  if (!id) return NextResponse.json({ error: "idが必要です" }, { status: 400 });
  const db = getAdminDb();
  const profileDoc = await db.collection("teacherProfiles").doc(id).get();
  const posts: any[] = [];
  for (const col of RECORD_COLLECTIONS) {
    const snap = await db.collection(col).get();
    snap.forEach((d) => {
      const v = d.data();
      if (v.isShared === false) return;
      if (!v.author || teacherIdOf(String(v.author)) !== id) return;
      posts.push({
        id: d.id, collection: col,
        title: v.lessonTitle || "無題",
        authorName: v.authorName || "",
        practiceDate: v.practiceDate || "",
        likes: Number(v.likes || 0),
      });
    });
  }
  const likeTotal = posts.reduce((sum, p) => sum + (p.likes || 0), 0);
  return NextResponse.json({
    id,
    profile: profileDoc.exists ? profileDoc.data() : null,
    postCount: posts.length,
    likeTotal,
    posts,
    isMe: teacherIdOf(session!.user!.email!) === id,
  });
}
