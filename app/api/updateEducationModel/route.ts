import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

import { getOpenAI, OpenAIConfigError, OPENAI_CONFIG_ERROR_MESSAGE } from "@/lib/openai";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
  }
  try {
    const { feedbackText, currentModel } = await req.json();

    const prompt = `
あなたは教育の専門家です。以下は現在の教育観モデルと授業振り返りです。
このフィードバックを踏まえて教育観モデルをどう更新すべきか、具体的に箇条書きで教えてください。

【現在の教育観モデル】
教育哲学：${currentModel.philosophy}
評価観点の重点：${currentModel.evaluationFocus}
言語活動の重点：${currentModel.languageFocus}
育てたい子どもの姿：${currentModel.childFocus}

【授業振り返り】
${feedbackText}

【更新案】
`;

    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    });

    const result = completion.choices[0].message?.content ?? "";

    return NextResponse.json({ result });
  } catch (error) {
    if (error instanceof OpenAIConfigError) {
      return NextResponse.json({ error: OPENAI_CONFIG_ERROR_MESSAGE }, { status: 503 });
    }
    console.error("updateEducationModel API error:", error);
    return NextResponse.json({ error: "APIエラーが発生しました。" }, { status: 500 });
  }
}
