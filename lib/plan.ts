// lib/plan.ts
// 有料プラン準備（課金開始前の土台）。サーバー側でのみ使う。
// プランは Firestore teacherProfiles/{teacherId}.plan に "paid" が入っている場合のみ有料。
// 未設定・取得失敗時は free（安全側）。課金開始時は決済webhookで plan を更新する想定。
import { getAdminDb } from "@/lib/firebaseAdmin";
import { teacherIdOf } from "@/lib/teacherId";

export type Plan = "free" | "paid";

export const PLAN_LIMITS: Record<Plan, { generateMonthly: number }> = {
  free: { generateMonthly: 10 },
  paid: { generateMonthly: 30 },
};

export const PAID_PLAN_PRICE_YEN = 490;

function isAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .includes(normalized);
}

/**
 * メールアドレスからプランを判定する。
 * 管理者は paid 扱い。それ以外は teacherProfiles の plan フィールドを見る。
 * ドキュメントが無い・plan が "paid" でない・取得に失敗した場合は free。
 */
export async function getPlanForEmail(
  email: string | null | undefined
): Promise<Plan> {
  if (!email) return "free";
  if (isAdminEmail(email)) return "paid";
  try {
    const doc = await getAdminDb()
      .collection("teacherProfiles")
      .doc(teacherIdOf(email))
      .get();
    return doc.exists && doc.data()?.plan === "paid" ? "paid" : "free";
  } catch (e) {
    console.error("getPlanForEmail failed", e);
    return "free";
  }
}

/**
 * プラン別の月間生成上限。
 * GENERATE_MONTHLY_LIMIT（env）は free 側の上書きとして適用する。
 * paid は PLAN_LIMITS.paid.generateMonthly（30回）。
 */
export function generateMonthlyLimitForPlan(plan: Plan): number {
  if (plan === "paid") return PLAN_LIMITS.paid.generateMonthly;
  const envLimit = Number(process.env.GENERATE_MONTHLY_LIMIT ?? NaN);
  return Number.isFinite(envLimit) ? envLimit : PLAN_LIMITS.free.generateMonthly;
}
