import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { teacherIdOf, RECORD_COLLECTIONS } from "@/lib/teacherId";
import { notifyRecordOwner } from "@/lib/notify";

export const runtime = "nodejs";

const MAX_BODY_LENGTH = 500;

function isAdmin(session: any): boolean {
  return session?.user?.admin === true || session?.user?.role === "admin";
}

function toComment(id: string, data: any) {
  return {
    id,
    collection: String(data?.collection ?? ""),
    recordId: String(data?.recordId ?? ""),
    teacherId: String(data?.teacherId ?? ""),
    authorName: String(data?.authorName ?? "匿名の先生"),
    icon: String(data?.icon ?? "cat"),
    body: String(data?.body ?? ""),
    createdAt: String(data?.createdAt ?? ""),
  };
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const myTeacherId = teacherIdOf(session!.user!.email!);
  const params = req.nextUrl.searchParams;

  // 件数だけをまとめて返す（共有ページの初期表示用。ベータ規模のため全件走査）
  if (params.get("counts") === "1") {
    const snap = await getAdminDb().collection("comments").get();
    const counts: Record<string, number> = {};
    snap.forEach((d) => {
      const data = d.data();
      const key = `${data.collection}:${data.recordId}`;
      counts[key] = (counts[key] ?? 0) + 1;
    });
    return NextResponse.json({ counts, myTeacherId, isAdmin: isAdmin(session) });
  }

  const collection = params.get("collection") ?? "";
  const recordId = (params.get("recordId") ?? "").slice(0, 200);
  if (!RECORD_COLLECTIONS.includes(collection) || !recordId) {
    return NextResponse.json({ error: "入力が不正です" }, { status: 400 });
  }
  const snap = await getAdminDb()
    .collection("comments")
    .where("collection", "==", collection)
    .where("recordId", "==", recordId)
    .get();
  const comments = snap.docs
    .map((d) => toComment(d.id, d.data()))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(0, 200);
  return NextResponse.json({ comments, myTeacherId, isAdmin: isAdmin(session) });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const collection = String(body?.collection ?? "");
  const recordId = String(body?.recordId ?? "").slice(0, 200);
  const text = String(body?.body ?? "").trim();
  if (!RECORD_COLLECTIONS.includes(collection) || !recordId) {
    return NextResponse.json({ error: "入力が不正です" }, { status: 400 });
  }
  if (!text) {
    return NextResponse.json({ error: "コメントを入力してください" }, { status: 400 });
  }
  if (text.length > MAX_BODY_LENGTH) {
    return NextResponse.json(
      { error: `コメントは${MAX_BODY_LENGTH}字以内で入力してください` },
      { status: 400 }
    );
  }

  const myTeacherId = teacherIdOf(session!.user!.email!);
  const profileSnap = await getAdminDb()
    .collection("teacherProfiles")
    .doc(myTeacherId)
    .get();
  const profile = profileSnap.exists ? profileSnap.data() : null;
  const authorName = String(profile?.nickname ?? "").trim() || "匿名の先生";
  const icon = String(profile?.icon ?? "cat");

  const data = {
    collection,
    recordId,
    teacherId: myTeacherId,
    authorName,
    icon,
    body: text,
    createdAt: new Date().toISOString(),
  };
  const ref = await getAdminDb().collection("comments").add(data);
  await notifyRecordOwner(getAdminDb(), { collection, recordId, type: "comment", actorTeacherId: myTeacherId, actorName: authorName });
  return NextResponse.json({ comment: toComment(ref.id, data) });
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;
  const id = (req.nextUrl.searchParams.get("id") ?? "").slice(0, 200);
  if (!id) {
    return NextResponse.json({ error: "入力が不正です" }, { status: 400 });
  }
  const ref = getAdminDb().collection("comments").doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return NextResponse.json({ error: "コメントが見つかりません" }, { status: 404 });
  }
  const myTeacherId = teacherIdOf(session!.user!.email!);
  if (snap.data()?.teacherId !== myTeacherId && !isAdmin(session)) {
    return NextResponse.json(
      { error: "自分のコメントのみ削除できます" },
      { status: 403 }
    );
  }
  await ref.delete();
  return NextResponse.json({ deleted: true });
}
