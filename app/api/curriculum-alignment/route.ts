import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getOpenAI, OpenAIConfigError, OPENAI_CONFIG_ERROR_MESSAGE } from "@/lib/openai";
import { selectCurriculumAlignment } from "@/lib/curriculum";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * 手動モード等、AI生成を通らない授業案について、
 * 単元の目標から学習指導要領（国語）の該当指導事項の目安を返す。
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "入力が不正です" }, { status: 400 });
  }

  const grade = String(body?.grade ?? "").slice(0, 20);
  const genre = String(body?.genre ?? "").slice(0, 50);
  const unitGoal = String(body?.unitGoal ?? "").slice(0, 2000);
  if (!unitGoal.trim()) {
    return NextResponse.json({ error: "単元の目標が必要です" }, { status: 400 });
  }

  let openai;
  try {
    openai = getOpenAI();
  } catch (e) {
    if (e instanceof OpenAIConfigError) {
      return NextResponse.json({ error: OPENAI_CONFIG_ERROR_MESSAGE }, { status: 503 });
    }
    throw e;
  }

  const model =
    (process.env.OPENAI_MODEL || "").trim() ||
    (process.env.OPENAI_BASE_MODEL || "").trim() ||
    "gpt-4o-2024-08-06";

  try {
    const items = await selectCurriculumAlignment(openai, model, {
      grade,
      genre,
      unitGoal,
    });
    return NextResponse.json({
      "学習指導要領との対応": items.length > 0 ? items : ["該当は要確認"],
    });
  } catch (e: any) {
    console.error("[curriculum-alignment] failed:", {
      name: e?.name,
      status: e?.status,
      code: e?.code,
    });
    return NextResponse.json(
      { error: "学習指導要領との対応付けに失敗しました" },
      { status: 502 }
    );
  }
}
