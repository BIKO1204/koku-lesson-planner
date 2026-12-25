import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { teacherIdOf } from "@/lib/teacherId";

export const runtime = "nodejs";
export const ICONS = ["cat","dog","rabbit","fox","owl","squirrel","panda","penguin","frog","bear","bird","turtle","sakura","leaf","star","circle","triangle","square","wave","book"];

export async function GET() {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const id = teacherIdOf(session!.user!.email!);
  const doc = await getAdminDb().collection("teacherProfiles").doc(id).get();
  return NextResponse.json({ id, profile: doc.exists ? doc.data() : null });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const nickname = String(body?.nickname ?? "").slice(0, 30).trim();
  const intro = String(body?.intro ?? "").slice(0, 300).trim();
  const grades = String(body?.grades ?? "").slice(0, 60).trim();
  const icon = ICONS.includes(body?.icon) ? body.icon : "cat";
  const id = teacherIdOf(session!.user!.email!);
  await getAdminDb().collection("teacherProfiles").doc(id)
    .set({ nickname, icon, intro, grades, updatedAt: new Date().toISOString() }, { merge: true });
  return NextResponse.json({ id, profile: { nickname, icon, intro, grades } });
}
