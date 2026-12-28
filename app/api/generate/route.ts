// app/api/generate/route.ts
import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { requireAllowedUser } from "@/lib/allowedUsers";
import { getPlanForEmail, generateMonthlyLimitForPlan } from "@/lib/plan";
import { getOpenAI, OpenAIConfigError, OPENAI_CONFIG_ERROR_MESSAGE } from "@/lib/openai";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { selectCurriculumAlignment } from "@/lib/curriculum";
import { createHash } from "crypto";

// プロンプトの版数。システム／ユーザープロンプトの指示を変えたら更新する（評価比較の取り違え防止）
const PROMPT_VERSION = "2026-12-25.2";

export const runtime = "nodejs";
// 生成は数十秒かかることがあるため、関数の上限を延ばす
export const maxDuration = 300;

const JSON_SCHEMA: Record<string, any> = {
  type: "object",
  additionalProperties: false,
  required: [
    "教科書名",
    "学年",
    "ジャンル",
    "教材名",
    "単元名",
    "授業時間数",
    "単元の目標",
    "学習指導要領との対応",
    "評価の観点",
    "育てたい子どもの姿",
    "授業の流れ",
    "言語活動の工夫",
    "結果",
  ],
  properties: {
    "教科書名": { type: "string" },
    "学年": { type: "string" },
    "ジャンル": { type: "string" },

    "教材名": { type: "string" },
    "単元名": { type: "string" }, // 後方互換

    "授業時間数": { type: "integer", minimum: 1 },

    "単元の目標": { type: "string" },

    "学習指導要領との対応": {
      type: "array",
      items: { type: "string" },
    },

    "評価の観点": {
      type: "object",
      additionalProperties: false,
      required: ["知識・技能", "思考・判断・表現", "主体的に学習に取り組む態度"],
      properties: {
        "知識・技能": { type: "array", items: { type: "string" } },
        "思考・判断・表現": { type: "array", items: { type: "string" } },
        "主体的に学習に取り組む態度": { type: "array", items: { type: "string" } },
      },
    },

    "育てたい子どもの姿": { type: "string" },

    "授業の流れ": {
      type: "object",
      properties: {},
      additionalProperties: false,
    },

    "言語活動の工夫": { type: "string" },
    "結果": { type: "string" },
  },
};

function pickModel(): string {
  return (
    (process.env.OPENAI_MODEL || "").trim() ||
    (process.env.OPENAI_BASE_MODEL || "").trim() ||
    "gpt-6.2-sol"
  );
}

/** 全角数字→半角数字 */
function normalizeDigits(s: string): string {
  return s.replace(/[０-９]/g, (d) => String("０１２３４５６７８９".indexOf(d)));
}

function extractHoursFromPrompt(prompt: string): number {
  const m = prompt.match(/【授業時間数】\s*([0-9０-９]+)/);
  if (!m) return 0;
  const n = Number(normalizeDigits(String(m[1])));
  return Number.isFinite(n) ? n : 0;
}

function toStringArray(v: any): string[] {
  if (Array.isArray(v)) return v.map((x) => String(x)).filter((x) => x.trim().length > 0);
  if (v == null) return [];
  const s = String(v).trim();
  return s ? [s] : [];
}

function normalizeKeysAndShapes(obj: any, expectedHours: number) {
  if (!obj || typeof obj !== "object") obj = {};

  // 教材名/単元名 互換
  if (!obj["教材名"] && obj["単元名"]) obj["教材名"] = obj["単元名"];
  if (!obj["単元名"] && obj["教材名"]) obj["単元名"] = obj["教材名"];

  // 授業時間数は期待値に合わせる（モデル側のズレ防止）
  obj["授業時間数"] = Math.max(1, Math.floor(expectedHours || Number(obj["授業時間数"]) || 1));

  // 評価の観点：文字列で返ってきても配列化
  if (!obj["評価の観点"] || typeof obj["評価の観点"] !== "object") obj["評価の観点"] = {};
  const ev = obj["評価の観点"];
  ev["知識・技能"] = toStringArray(ev["知識・技能"]);
  ev["思考・判断・表現"] = toStringArray(ev["思考・判断・表現"]);
  // 態度 というキーで返る事故に備えて吸収（Client の applyParsedResultToInputs と整合）
  const att = ev["主体的に学習に取り組む態度"] ?? ev["態度"];
  ev["主体的に学習に取り組む態度"] = toStringArray(att);
  delete ev["態度"];

  obj["学習指導要領との対応"] = toStringArray(obj["学習指導要領との対応"]);

  // 結果キーが抜けた時の保険
  if (typeof obj["結果"] !== "string") obj["結果"] = String(obj["結果"] ?? "");

  return obj;
}

function ensureFlowKeys(obj: any, hours: number) {
  const h = Math.max(1, Math.floor(hours || 0));

  if (!obj || typeof obj !== "object") obj = {};
  if (!obj["授業の流れ"] || typeof obj["授業の流れ"] !== "object") obj["授業の流れ"] = {};

  const flow = obj["授業の流れ"] as Record<string, any>;

  // 必須キー生成
  for (let i = 1; i <= h; i++) {
    const k = `${i}時間目`;
    if (typeof flow[k] !== "string") flow[k] = String(flow[k] ?? "").trim();
    if (!flow[k]) flow[k] = ""; // 空で保持（後で補完対象）
  }

  // 余計なキー削除
  for (const k of Object.keys(flow)) {
    const m = k.match(/^(\d+)時間目$/);
    if (!m) {
      delete flow[k];
      continue;
    }
    const n = Number(m[1]);
    if (!Number.isFinite(n) || n < 1 || n > h) delete flow[k];
  }

  // キーの順序を時数順（1時間目→2時間目…）に揃える。
  // 分割生成のマージ等で順序が崩れても、表示・保存が時数順になる。
  const ordered: Record<string, any> = {};
  for (let i = 1; i <= h; i++) {
    const k = `${i}時間目`;
    if (k in flow) ordered[k] = flow[k];
  }
  obj["授業の流れ"] = ordered;

  return obj;
}

function stripHourPrefixFromFlow(obj: any) {
  const flow = obj?.["授業の流れ"];
  if (!flow || typeof flow !== "object") return obj;

  for (const k of Object.keys(flow)) {
    const v = String(flow[k] ?? "");
    flow[k] = v
      .replace(/^\s*(第?\s*[0-9０-９]+\s*(時間目|時))\s*(は|:|：|-|—|ー)?\s*/u, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  return obj;
}

// 分量の目安（600〜900字）を大きく下回る時間目は、補完生成で書き直す対象にする
const FLOW_MIN_CHARS = 450;

function thinFlowKeys(obj: any, hours: number): string[] {
  const h = Math.max(1, Math.floor(hours || 0));
  const flow = obj?.["授業の流れ"];
  const thin: string[] = [];
  for (let i = 1; i <= h; i++) {
    const k = `${i}時間目`;
    const v = flow && typeof flow === "object" ? String(flow[k] ?? "").trim() : "";
    if (v.length < FLOW_MIN_CHARS) thin.push(k);
  }
  return thin;
}

export async function GET() {
  return NextResponse.json({ error: "Use POST" }, { status: 405 });
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const denied = requireAllowedUser(session);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const prompt = typeof body?.prompt === "string" ? body.prompt : "";
  if (prompt.length > 30000) return NextResponse.json({ error: "入力が長すぎます" }, { status: 413 });
  if (!prompt.trim()) return NextResponse.json({ error: "prompt が必要です" }, { status: 400 });

  const model = pickModel();
  const temperature = Number(process.env.GENERATE_TEMPERATURE ?? 0.4);
  const maxTokens = process.env.GENERATE_MAX_TOKENS
    ? Number(process.env.GENERATE_MAX_TOKENS)
    : Math.min(16000, Math.max(8000, Math.floor(Number(body?.hours ?? 0) || extractHoursFromPrompt(prompt) || 1) * 1200 + 4000));

  const hoursFromBody = Number(body?.hours ?? 0); // いまClientは送ってないが、将来のために対応
  const hoursFromPrompt = extractHoursFromPrompt(prompt);
  const expectedHours = Math.floor(hoursFromBody || hoursFromPrompt || 1);
  if (!Number.isSafeInteger(expectedHours) || expectedHours < 1 || expectedHours > 100) {
    return NextResponse.json({ error: "授業時間数は1〜100の整数で指定してください" }, { status: 400 });
  }

  // ベータ安全装置: 1ユーザー1か月あたりの生成回数上限（管理者は対象外）
  // プラン別: free は月10回（GENERATE_MONTHLY_LIMIT で上書き可）、paid は月30回
  const isAdminUser =
    (session!.user as any).admin === true || (session!.user as any).role === "admin";
  // 生成が最終的に失敗したら消費した1回を戻す（成功時のみ消費）
  let usageRef: any = null;
  let usageCounted = false;
  const refundUsage = async () => {
    if (!usageCounted || !usageRef) return;
    usageCounted = false;
    try {
      await getAdminDb().runTransaction(async (tx) => {
        const snap: any = await tx.get(usageRef);
        const count = snap.exists ? Number(snap.data()?.generateCount ?? 0) : 0;
        tx.set(usageRef, { generateCount: Math.max(0, count - 1) }, { merge: true });
      });
    } catch (e) {
      console.error("generate usage refund failed", e);
    }
  };
  if (!isAdminUser) {
    const plan = await getPlanForEmail(session!.user!.email);
    const monthlyLimit = generateMonthlyLimitForPlan(plan);
    if (Number.isFinite(monthlyLimit) && monthlyLimit > 0) {
      try {
        const monthJst = new Date(Date.now() + 9 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 7);
        usageRef = getAdminDb()
          .collection("usage")
          .doc(`${createHash("sha256").update(session!.user!.email!.toLowerCase()).digest("hex")}_${monthJst}`);
        const allowed = await getAdminDb().runTransaction(async (tx) => {
          const snap: any = await tx.get(usageRef);
          const count = snap.exists ? Number(snap.data()?.generateCount ?? 0) : 0;
          if (count >= monthlyLimit) return false;
          tx.set(
            usageRef,
            { generateCount: count + 1, month: monthJst },
            { merge: true }
          );
          return true;
        });
        if (allowed) usageCounted = true;
        if (!allowed) {
          return NextResponse.json(
            {
              error: `今月の生成回数の上限（${monthlyLimit}回）に達しました。来月またお試しください。`,
            },
            { status: 429 }
          );
        }
      } catch (e) {
        // カウンタ障害で生成自体を止めない（ログのみ）
        console.error("generate usage counter failed", e);
      }
    }
  }

  let openai: ReturnType<typeof getOpenAI>;
  try {
    openai = getOpenAI();
  } catch (e) {
    await refundUsage();
    if (e instanceof OpenAIConfigError) {
      return NextResponse.json({ error: OPENAI_CONFIG_ERROR_MESSAGE }, { status: 503 });
    }
    throw e;
  }

  const system = `
あなたは小学校国語の授業設計の専門家です。
必ずスキーマ準拠のJSONのみを返してください（説明文は禁止）。

【品質要件】
- 「単元の目標」は学習者の到達像が分かる1〜3文で具体化する。
- 「評価の観点」は各観点1〜3項目に絞り、単元の目標と対応させる。先生が入力した評価観点がある場合はそれを核にし、勝手に置き換えない。
- 「言語活動の工夫」は“何を／どの形式で／どう交流するか”が分かる具体で書く。
- 入力が空欄の時間目は、前後の流れに整合するよう補完する。
- 「教材名」を正式キーとして必ず含める（「単元名」にも同値を含める）。

【教材根拠と授業の実用性】
- 教師が入力した目標・教育観・活動を尊重し、学年と指導事項に即した到達像を設定する。すべての観点を毎時間評価する必要はない。
- 本文や教材情報が未提供の場合、具体的な叙述・詩句・段落番号・筆者の意図を捏造しない。教師が本文で確認する箇所と確認方法を示し、仮の解釈は仮説として扱う。
- 各時に発問、予想される子どもの反応（例として）、その反応に応じた手立て、活動の成果物と評価の見取りを具体化する。活動の数は授業時間内に収まるよう調整する。
- 単元の言語活動は目標を達成するための手段とし、活動の完成だけを評価しない。

【ジャンル別指導の専門性】
- 詩：初読の印象や疑問を共有し、音読を通して語感・響き・リズム・行分け・連・反復・間・比喩や言葉の選択など、実際の作品に現れる特徴から焦点を選ぶ。語り手と作者を安易に同一視せず、情景や語り手の感じ方について複数の読みを、言葉を根拠に比較する。唯一の正解や作者の気持ち当てにしない。読みの変化を、音読の工夫とその理由、鑑賞文、または表現技法を生かした創作などで可視化する。創作を行う場合は読解と創作を往還させ、選んだ表現の効果を説明・推敲する機会を設ける。低学年は声に出す楽しさ・感覚、中学年は言葉と情景の関係、高学年は表現の効果・解釈の比較を目安にし、作品や目標によって調整する。詩を物語文のように山場や心情変化に当てはめない。
- 説明文：問いと答え、段落相互の関係、要旨、事例の選択と順序、理由・根拠、図表の役割、筆者の説明の工夫から目標に合う焦点を選ぶ。高学年では書き手の意図や読者への効果を本文に基づいて検討し、構成の比較や説明文を書く活動につなげることもできる。すべての説明文を同じ三部構成に当てはめない。
- 物語文：設定、人物の行動・会話・情景描写、人物相互の関係、出来事の展開、人物像や心情の変化などから作品に合う焦点を選ぶ。叙述を根拠に解釈を交流し、再読で解釈を更新する。創作を行う場合は読み取った構成・描写の工夫を活用し、読み手への効果を確かめる。
- 書くこと：書く目的と相手を最初に定め、材料集め→構成→下書き→推敲→共有の過程を時間に配分する。推敲の観点はその時間に1〜2点に絞り、モデル文や文型など書くための手がかりを示す。完成作品の良し悪しだけでなく、過程での工夫を見取る。
- 話すこと・聞くこと：話し合いの目的（比べる／整理する／合意する／深める）と進め方の型（役割、発話の順序、記録の仕方）を具体化する。聞く側の活動（メモ、質問、要約）が見える形にし、発話が苦手な子への参加の手立て（文型、ペア先行、選択肢）を入れる。
- 言葉：扱う言葉のきまり・語彙・言語文化を、説明で終わらせず「使ってみる」活動に落とす。既習とのつながりと、日常生活・他教科での活用場面を1つ入れる。用例は学年に合った身近なものにする。
- いずれも全項目を機械的に盛り込まず、学年・教材・単元目標に照らして選択する。

【学習指導要領との対応】
- 「学習指導要領との対応」は空配列 [] にする（サーバー側でデータ表から付ける）。

【授業の流れ（表示要件）】
- 各「n時間目」の値は、次の順序でラベル付き改行形式で書く（各ラベルは行頭に置き、ラベルごとに改行する。この順序を全時間で必ず揃え、順番を入れ替えない。目安600〜900字、短く要約しない）:
【ねらい】この時間で子どもが何をできるようになるか
【発問】教師の発問文を「」で引用して1〜2つ
【活動】活動の流れと形態（個／ペア／全体／グループ）とおおよその時間配分
【予想される反応】子どもの反応を2〜3通り、言葉の例つきで
【支援】反応に応じた支援・切り返し（つまずく子／進む子への手立て）
【評価】どの観点を、どんな姿・記述で見取るか具体例で
- 分量は各時間600〜900字を厳守する。目安として【活動】は200字以上（導入・主活動・交流・振り返りの進め方と、教師の提示・板書・ワークシートの項目まで具体化する）、【予想される反応】と【支援】は各120字以上書く。要約調の短い文で済ませない。
- 【発問】は、その時間のねらいに直結する中心発問を1つ「」で書き、必要なら補助発問を1つ添える。中心発問は、場面・比較・根拠を問う形にする（例：「校長先生に『校長先生がおっしゃいました』と『校長先生が申しました』、どちらが合う？なぜ？」）。「〜にはどのような種類がありますか」「〜とは何ですか」のような知識確認だけの問いを中心発問にしない（確認は補助発問や活動の中で行う）。
- 【予想される反応】は次の3類型を子どもの言葉の例で書く。①ねらいに沿った反応 ②解釈が分かれる、または部分的な反応 ③つまずき・誤解の反応（用語の取り違え、根拠のない断定など、実際に起こる混同を具体的に）。③に「難しいです」「分かりません」のような感想だけを書かない。①の言い換えを並べない。
- 【支援】は反応の類型ごとに対応させ、教師の切り返しの声かけを「」で1つずつ示す。②には根拠を問う切り返し、③には対比の例文・選択肢・文型など、つまずきを解く具体的な手がかりの提示を入れる。「具体的な例を挙げてみよう」「まずは知っているものから」のような一般論だけの声かけは書かない。
- 各時間の【評価】は、その時間に主に見取る観点を1つだけ挙げ、観察する子どもの姿・記述の具体例と、記録先（ノート／発言／ワークシート等）を示す。3観点すべてを毎時間書かない。単元全体で3観点が無理なく分散するようにする。
- 【活動】の時間配分は合計45分に収める。主活動は1時間に1つまでとし、導入と振り返りを除いて活動を詰め込まない。配分は分単位で示し、活動形態（個/ペア/全体/グループ）も明記する。
- 単元は「出会う・見通す→深める→まとめる・発信する」の流れで構成し、各時間のねらいが前時とどうつながり、最終時の言語活動に何を積み上げるかが分かるようにする。同じ型の発問・活動を時間をまたいで繰り返さない。
- 教材本文が入力に含まれていない場合、具体的な叙述・詩句・場面・台詞・段落番号・作者情報を創作しない。教材固有の確認が必要な箇所は「【要確認：本文で◯◯を確認】」と残す。本文が含まれる場合、引用は本文の表記どおりにし、本文にない言葉を引用の形で書かない。
- 目標・言語活動などが未入力の場合は、学年とジャンルに相応しい内容を仮置きして完成させ、仮置きした項目を「結果」欄に「仮置きした項目：…」として列挙する。先生が入力した内容は上書きしない。
- 各時間目の冒頭に「〇時間目は」「第〇時は」などの前置きを付けず、【ねらい】から開始する。
  `.trim();

  const hourKeys = Array.from({ length: expectedHours }, (_, i) => `${i + 1}時間目`);
  const schema = {
    ...JSON_SCHEMA,
    properties: {
      ...JSON_SCHEMA.properties,
      "授業の流れ": {
        type: "object",
        properties: Object.fromEntries(hourKeys.map((key) => [key, { type: "string" }])),
        required: hourKeys,
        additionalProperties: false,
      },
    },
  };
  const callOnce = async (userContent: string, strictSchema: boolean, keys: string[] = hourKeys) => {
    const callSchema = {
      ...JSON_SCHEMA,
      properties: {
        ...JSON_SCHEMA.properties,
        "授業の流れ": {
          type: "object",
          properties: Object.fromEntries(keys.map((key) => [key, { type: "string" }])),
          required: keys,
          additionalProperties: false,
        },
      },
    };
    const isReasoningModel = /^gpt-(5|6)(\.|-|$)/.test(model);
    const resp = await openai.chat.completions.create({
      model,
      ...(isReasoningModel
        ? { reasoning_effort: expectedHours >= 6 ? ("low" as const) : ("medium" as const), max_completion_tokens: maxTokens }
        : { temperature, max_tokens: maxTokens }),
      response_format: strictSchema
        ? {
            type: "json_schema",
            json_schema: { name: "LessonPlan", strict: true, schema: callSchema },
          }
        : { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: userContent },
      ],
    });

    return resp.choices?.[0]?.message?.content ?? "{}";
  };

  const parseJson = (text: string) => {
    try {
      return JSON.parse(text);
    } catch (e) {
      // ありがちな「前後に文章が付く」事故の保険（最初の { から最後の } までを抜く）
      const first = text.indexOf("{");
      const last = text.lastIndexOf("}");
      if (first >= 0 && last > first) {
        return JSON.parse(text.slice(first, last + 1));
      }
      throw e;
    }
  };

  try {
    // 1st（厳格スキーマ）。長時間単元は関数タイムアウト回避のため分割して並行生成する
    let obj: any;
    if (expectedHours >= 6) {
      const chunks: string[][] = [];
      for (let i = 0; i < hourKeys.length; i += 4) chunks.push(hourKeys.slice(i, i + 4));
      const parts = await Promise.all(
        chunks.map(async (keys) => {
          const text = await callOnce(
            `${prompt}\n\n【分割生成の指定】今回は「授業の流れ」の ${keys.join("、")} だけを作成してください。他の時間目は出力しないでください。単元全体の流れ（全${expectedHours}時間）の中での位置づけを踏まえてください。`,
            true,
            keys
          );
          return parseJson(text);
        })
      );
      obj = parts[0];
      obj["授業の流れ"] = Object.assign({}, ...parts.map((part: any) => part?.["授業の流れ"] ?? {}));
    } else {
      const text1 = await callOnce(prompt, true);
      obj = parseJson(text1);
    }

    obj = normalizeKeysAndShapes(obj, expectedHours);
    obj = ensureFlowKeys(obj, expectedHours);

    // 欠け・分量不足があるなら、その時間目だけを書き直す2nd → マージ
    const miss = expectedHours >= 6 ? [] : thinFlowKeys(obj, expectedHours);
    if (miss.length > 0) {
      const repairPrompt = `
以下は授業案JSONの途中結果です。
指定された時間目（欠けている、または分量が不足している時間目）だけを、条件を満たす文章で書き直してください。
指定されていない時間目の文章は変更しないでください。
必ず「授業の流れ」に 1時間目〜${expectedHours}時間目 の全キーを含めてください。
各時間の文章は、【ねらい】【発問】【活動】【予想される反応】【支援】【評価】の順序でラベル付き改行形式（600〜900字を厳守。【活動】200字以上、【予想される反応】と【支援】は各120字以上）。発問は場面・比較・根拠を問う中心発問を「」で（知識確認だけの問いを中心発問にしない）、反応は①ねらいに沿った反応②解釈が分かれる反応③つまずき・誤解の反応（感想だけにしない）、支援は類型ごとの切り返しの声かけ「」と具体的な手がかり、評価は主に見取る観点1つと姿・記録先、活動配分は合計45分。冒頭に「〇時間目は」を付けない。

【元の依頼プロンプト】
${prompt}

【途中結果JSON】
${JSON.stringify(obj, null, 2)}

【書き直すキー】
${miss.join("、")}
      `.trim();

      const text2 = await callOnce(repairPrompt, true);
      const obj2raw = parseJson(text2);

      let obj2 = normalizeKeysAndShapes(obj2raw, expectedHours);
      obj2 = ensureFlowKeys(obj2, expectedHours);

      // ★ここが重要：欠けキーだけをマージ（既存時間の改変を防ぐ）
      const flow = obj["授業の流れ"] as Record<string, string>;
      const flow2 = obj2["授業の流れ"] as Record<string, string>;
      for (const k of miss) {
        const v = String(flow2?.[k] ?? "").trim();
        if (v && v.length >= String(flow[k] ?? "").trim().length) flow[k] = v;
      }
    }

    obj = stripHourPrefixFromFlow(obj);

    // 学習指導要領との対応はAIに自由生成させず、データ表から選ばせる
    try {
      const items = await selectCurriculumAlignment(openai, model, {
        grade: String(obj["学年"] ?? ""),
        genre: String(obj["ジャンル"] ?? ""),
        unitGoal: String(obj["単元の目標"] ?? ""),
      });
      obj["学習指導要領との対応"] = items.length > 0 ? items : ["該当は要確認"];
    } catch (err) {
      console.error("[generate] curriculum alignment failed", err);
      obj["学習指導要領との対応"] = ["該当は要確認"];
    }

    const res = NextResponse.json(obj);
    res.headers.set("X-OpenAI-Model-Used", model);
    res.headers.set("X-Prompt-Version", PROMPT_VERSION);
    return res;
  } catch (e) {
    // フォールバック：json_object（スキーマが厳しすぎる/モデルが非対応の時用）
    try {
      const text = await callOnce(prompt, false);
      let obj = parseJson(text);

      obj = normalizeKeysAndShapes(obj, expectedHours);
      obj = ensureFlowKeys(obj, expectedHours);
      obj = stripHourPrefixFromFlow(obj);

      // 学習指導要領との対応はAIに自由生成させず、データ表から選ばせる
      try {
        const items = await selectCurriculumAlignment(openai, model, {
          grade: String(obj["学年"] ?? ""),
          genre: String(obj["ジャンル"] ?? ""),
          unitGoal: String(obj["単元の目標"] ?? ""),
        });
        obj["学習指導要領との対応"] = items.length > 0 ? items : ["該当は要確認"];
      } catch (err) {
        console.error("[generate] curriculum alignment failed", err);
        obj["学習指導要領との対応"] = ["該当は要確認"];
      }

      const res = NextResponse.json(obj);
      res.headers.set("X-OpenAI-Model-Used", model);
      res.headers.set("X-Prompt-Version", PROMPT_VERSION);
      return res;
    } catch (e2: any) {
      // 原因切り分け用に、キーや入力本文を含めずエラー種別だけログに残す
      const describe = (err: any) => ({
        name: err?.name,
        status: err?.status,
        code: err?.code,
        type: err?.type,
        message: typeof err?.message === "string" ? err.message.slice(0, 300) : undefined,
      });
      console.error("generate failed", { model, first: describe(e), fallback: describe(e2) });
      await refundUsage();

      const status = typeof e2?.status === "number" ? e2.status : 500;
      const code = typeof e2?.code === "string" ? e2.code : undefined;
      const isBilling =
        code === "insufficient_quota" || code === "billing_hard_limit_reached" || status === 402;
      return NextResponse.json(
        {
          error: isBilling
            ? "AIの利用枠または請求の問題で生成できませんでした。管理者に連絡してください。"
            : "授業案の生成に失敗しました",
          code,
          upstreamStatus: status,
        },
        { status: isBilling ? 503 : 500 }
      );
    }
  }
}
