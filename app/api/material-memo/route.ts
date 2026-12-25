import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getOpenAI, OpenAIConfigError, OPENAI_CONFIG_ERROR_MESSAGE } from "@/lib/openai";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * 教材メモの下調べ。教材名から、本文の引用をせずに
 * あらすじ・登場人物・場面構成などの公開情報レベルのメモを返す。
 * 先生が確認・修正してから生成に使う前提。
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;

  let body: any;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "入力が不正です" }, { status: 400 });
  }
  const subject = String(body?.subject ?? "").slice(0, 50);
  const grade = String(body?.grade ?? "").slice(0, 20);
  const genre = String(body?.genre ?? "").slice(0, 50);
  const unit = String(body?.unit ?? "").slice(0, 100).trim();
  if (!unit) return NextResponse.json({ error: "教材名が必要です" }, { status: 400 });

  let openai;
  try { openai = getOpenAI(); } catch (e) {
    if (e instanceof OpenAIConfigError)
      return NextResponse.json({ error: OPENAI_CONFIG_ERROR_MESSAGE }, { status: 503 });
    throw e;
  }
  const model = (process.env.OPENAI_MODEL || "").trim() || "gpt-6.2-sol";
  const isReasoning = /^gpt-(5|6)(\.|-|$)/.test(model);

  const system = `あなたは小学校国語の教材研究を手伝う助手です。指定された教材について、先生が授業案づくりの材料にできる「教材メモ」を作ってください。
厳守事項:
- 教材本文の引用・再現はしない。あらすじや場面の説明は自分の言葉で要約する。
- 確実でない情報（作者、登場人物名、場面の順序など）は断定せず「要確認」と明記する。知らない教材は知らないと書き、創作しない。
- 教科書会社や版によって扱いが違う場合はその旨を書く。
出力は次の見出しで、全体で600字程度:
【作者・出典】分かる範囲で。不明なら要確認
【あらすじ・内容の概要】
【中心人物・対人物】中心人物と、それと対になる人物（対人物）を分けて書く。物語文以外では題材の中心と対比されるものを書く
【はじめ・中・終わり】構成をはじめ／中／終わりに分け、クライマックス（山場）がどこかを明記する
【授業で扱いたいポイント】`;
  const user = `教科書名: ${subject}\n学年: ${grade}\nジャンル: ${genre}\n教材名: ${unit}`;

  try {
    const resp = await openai.chat.completions.create({
      model,
      ...(isReasoning
        ? { reasoning_effort: "low" as const, max_completion_tokens: 4000 }
        : { temperature: 0.3, max_tokens: 1500 }),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });
    const memo = resp.choices?.[0]?.message?.content?.trim() ?? "";
    if (!memo) return NextResponse.json({ error: "教材メモを作れませんでした" }, { status: 502 });
    return NextResponse.json({ memo });
  } catch (e: any) {
    console.error("[material-memo] failed:", { name: e?.name, status: e?.status, code: e?.code });
    return NextResponse.json({ error: "教材メモの下調べに失敗しました" }, { status: 502 });
  }
}
