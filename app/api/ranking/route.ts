import { NextResponse } from "next/server";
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
  const db = getAdminDb();
  const posts: any[] = [];
  const teachers = new Map<string, any>();
  for (const collection of RECORD_COLLECTIONS) {
    const snap = await db.collection(collection).get();
    snap.forEach((d) => {
      const v = d.data();
      if (v.isShared === false || !v.author) return;
      const tid = teacherIdOf(String(v.author));
      const likes = Number(v.likes || 0);
      posts.push({ id: d.id, collection, title: v.lessonTitle || "無題", authorName: v.authorName || "匿名の先生", teacherId: tid, likes, genre: v.genre || "", grade: v.grade || "" });
      const t = teachers.get(tid) || { id: tid, name: v.authorName || "匿名の先生", postCount: 0, likeTotal: 0 };
      t.postCount += 1; t.likeTotal += likes; teachers.set(tid, t);
    });
  }
  const profiles = await db.collection("teacherProfiles").get();
  profiles.forEach((d) => {
    const t = teachers.get(d.id); if (!t) return;
    const v = d.data();
    if (v.nickname) t.name = v.nickname;
    t.icon = v.icon || "";
  });
  posts.sort((a, b) => b.likes - a.likes);
  return NextResponse.json({
    posts: posts.slice(0, 30),
    teachersByLikes: [...teachers.values()].sort((a, b) => b.likeTotal - a.likeTotal).slice(0, 30),
    teachersByPosts: [...teachers.values()].sort((a, b) => b.postCount - a.postCount).slice(0, 30),
  });
}
