import { teacherIdOf } from "@/lib/teacherId";

/**
 * 実践記録の所有者へ「いいね・コメント」のお知らせを1件作る。
 * 所有者本人の操作では作らない。失敗しても呼び出し元の処理は止めない。
 */
export async function notifyRecordOwner(
  db: FirebaseFirestore.Firestore,
  args: {
    collection: string;
    recordId: string;
    type: "like" | "comment";
    actorTeacherId: string;
    actorName: string;
  }
): Promise<void> {
  try {
    const snap = await db.collection(args.collection).doc(args.recordId).get();
    if (!snap.exists) return;
    const data = snap.data() as any;
    const ownerEmail = String(data?.author ?? data?.creatorId ?? "").trim();
    if (!ownerEmail || !ownerEmail.includes("@")) return;
    const ownerId = teacherIdOf(ownerEmail);
    if (ownerId === args.actorTeacherId) return;
    await db.collection("userNotifications").add({
      teacherId: ownerId,
      type: args.type,
      collection: args.collection,
      recordId: args.recordId,
      title: String(data?.unitName ?? data?.title ?? "実践記録"),
      actorName: args.actorName || "先生",
      createdAt: new Date().toISOString(),
      read: false,
    });
  } catch (e) {
    console.error("notifyRecordOwner failed", e);
  }
}
