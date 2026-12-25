import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getOpenAI, OpenAIConfigError, OPENAI_CONFIG_ERROR_MESSAGE } from "@/lib/openai";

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
    const completion = await openai.chat.completions.create({
      model,
      temperature: 0.2,
      max_tokens: 600,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "あなたは小学校国語の授業案を学習指導要領に対応付ける補助者です。JSONのみで答えてください。",
        },
        {
          role: "user",
          content: `次の単元の目標が、小学校学習指導要領（国語）のどの指導事項に該当するか、2〜4件をJSONで返してください。
形式: {"対応": ["〔知識及び技能〕…", "〔思考力、判断力、表現力等〕…"]}
- 指導事項の記号（例：C（1）エ）は確実に分かる場合のみ付ける。曖昧なら記号を書かず領域と内容の要約だけにする。
- 学習指導要領の文言を引用の形で捏造しない。要約であることが分かる書き方にする。
- 該当が曖昧で根拠が弱い場合は「該当は要確認」と明記する。

学年: ${grade}
ジャンル: ${genre}
単元の目標: ${unitGoal}`,
        },
      ],
    });

    const text = completion.choices[0]?.message?.content ?? "";
    let items: string[] = [];
    try {
      const parsed = JSON.parse(text);
      const arr = parsed?.["対応"];
      if (Array.isArray(arr)) items = arr.map((v: any) => String(v)).filter((v) => v.trim());
    } catch {
      items = [];
    }
    if (items.length === 0) items = ["該当は要確認"];
    return NextResponse.json({ "学習指導要領との対応": items.slice(0, 4) });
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
