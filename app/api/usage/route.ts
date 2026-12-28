import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { createHash } from "crypto";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { getPlanForEmail, generateMonthlyLimitForPlan } from "@/lib/plan";

export const runtime = "nodejs";

/** 今月の生成回数と残り回数を返す（生成画面の残り回数表示用） */
export async function GET() {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;

  const email = session!.user!.email!;
  const isAdmin =
    (session!.user as any)?.admin === true ||
    (session!.user as any)?.role === "admin";
  if (isAdmin) {
    return NextResponse.json({ admin: true, used: 0, limit: null, remaining: null });
  }

  const plan = await getPlanForEmail(email);
  const limit = generateMonthlyLimitForPlan(plan);
  const monthJst = new Date(Date.now() + 9 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 7);
  const docId = `${createHash("sha256")
    .update(email.toLowerCase())
    .digest("hex")}_${monthJst}`;

  let used = 0;
  try {
    const snap = await getAdminDb().collection("usage").doc(docId).get();
    if (snap.exists) used = Number((snap.data() as any)?.generateCount ?? 0);
  } catch (e) {
    console.error("usage read failed", e);
  }

  return NextResponse.json({
    admin: false,
    plan,
    used,
    limit,
    remaining: Math.max(0, limit - used),
    month: monthJst,
  });
}
