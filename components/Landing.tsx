"use client";

// 未ログイン時のトップページ（ランディング）。
// 構成: TOP_PAGE.md v2。見本は SAMPLE_PLAN.md 最新版（全8時間、架空の授業案、教材本文の引用なし）。
import Link from "next/link";
import { signIn } from "next-auth/react";
import Icon, { IconChip, type IconName } from "@/components/Icons";

const sampleLabels: { label: string; body: string; color: string; tint: string; text: string }[] = [
  { label: "ねらい", body: "物語全体を読み、ごんと兵十の関係と、ごんのいたずらの場面を捉える", color: "var(--ai)", tint: "var(--ai-tint)", text: "var(--ai)" },
  { label: "発問", body: "「ごんは、どんなきつねだと思いますか。そう思った叙述はどこですか」", color: "var(--shu)", tint: "var(--shu-tint)", text: "var(--shu-dark)" },
  { label: "活動", body: "個人で通読して気になる叙述に線を引き、ペアで伝え合う。全体で人物像を板書に集める", color: "var(--wakatake)", tint: "var(--wakatake-tint)", text: "var(--wakatake-dark)" },
  { label: "予想される反応", body: "「いたずら好き」「さみしがり屋かもしれない」など、行動から性格を想像する発言", color: "var(--ai)", tint: "var(--ai-tint)", text: "var(--ai)" },
  { label: "支援", body: "叙述に線を引けない子には、行動を表す言葉を探すよう声をかける", color: "var(--wakatake)", tint: "var(--wakatake-tint)", text: "var(--wakatake-dark)" },
  { label: "評価", body: "思考・判断・表現：叙述をもとに人物像を想像できているか（発言・ワークシート）", color: "var(--shu)", tint: "var(--shu-tint)", text: "var(--shu-dark)" },
];

const restHours = [
  "2時間目：兵十のお母さんの葬式の場面から、ごんの後悔の始まりを読む",
  "3時間目：栗や松茸を届ける場面から、ごんの気持ちの変化を追う",
  "4時間目：兵十の誤解と、すれ違う二人の気持ちを比べる",
  "5時間目：最後の場面を読み、ごんの行動の意味を考える",
  "6時間目：場面ごとにごんの心情を整理し、変化の理由を叙述と結び付ける",
  "7時間目（言語活動）：「ごんの心情曲線」を描き、変化の理由を叙述と結び付けて説明し合う",
  "8時間目：単元を振り返り、自分の読みの変化を言葉にする",
];

export default function Landing() {
  return (
    <main style={{ maxWidth: 860, margin: "0 auto", padding: "24px 16px 48px" }}>
      {/* ヘッダー: アプリ名2行組み＋ログイン横一行 */}
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span aria-hidden className="font-mincho" style={{ background: "var(--shu)", color: "var(--paper)", borderRadius: 4, width: 36, height: 36, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>国</span>
          <span className="font-mincho" style={{ lineHeight: 1.3, fontSize: 16, color: "var(--sumi)" }}>
            国語授業
            <br />
            プランナー
          </span>
        </div>
        <button
          onClick={() => signIn("google", { callbackUrl: "/" })}
          style={{ whiteSpace: "nowrap", padding: "8px 16px", border: "1px solid var(--ai)", borderRadius: 6, background: "transparent", color: "var(--ai)", fontSize: 15, cursor: "pointer", minHeight: 44 }}
        >
          <Icon name="login" size={18} /> ログイン
        </button>
      </header>
      {/* ヒーロー */}
      <section
        style={{
          textAlign: "center",
          padding: "40px 16px 32px",
          backgroundImage:
            "linear-gradient(var(--keisen-faint) 1px, transparent 1px), linear-gradient(90deg, var(--keisen-faint) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          backgroundPosition: "center",
          borderRadius: 6,
        }}
      >
        <div
          className="font-mincho"
          style={{ fontSize: 15, letterSpacing: "0.3em", color: "var(--ai)", marginBottom: 16 }}
        >
          国語授業プランナー
        </div>
        <h1
          className="font-mincho"
          style={{ fontSize: "clamp(22px, 6.2vw, 38px)", lineHeight: 1.5, margin: "0 0 16px", color: "var(--sumi)" }}
        >
          <span style={{ display: "block", whiteSpace: "nowrap" }}>先生同士で</span>
          <span style={{ display: "block", whiteSpace: "nowrap" }}>授業実践記録を共有し、</span>
          <span style={{ display: "block", whiteSpace: "nowrap" }}>面白い国語授業を</span>
          <span style={{ display: "block", whiteSpace: "nowrap" }}>探究する場所</span>
        </h1>
        <p style={{ fontSize: 16, lineHeight: 1.85, color: "var(--sumi-soft)", margin: "0 auto 8px", maxWidth: 560 }}>
          先生同士で授業実践記録を見合い、より面白く、言葉の力が身に付く国語授業を創造していく、先生たちの話し合いの場です。
        </p>
        <p style={{ fontSize: 13.5, lineHeight: 1.8, color: "var(--sumi-soft)", margin: "0 auto 24px", maxWidth: 560 }}>
          ※授業案づくりのたたき台は、AIに下ごしらえしてもらっても、自分で入力しても、どちらでもできます。
        </p>
        <button className="koku-cta" onClick={() => signIn("google", { callbackUrl: "/" })}>
          <Icon name="login" size={20} /> 招待された方はログイン
        </button>
        <p style={{ fontSize: 13.5, color: "var(--sumi-soft)", marginTop: 12 }}>
          現在は招待制ベータです。招待された先生のGoogleアカウントでログインできます。
        </p>
      </section>

      {/* できること3点 */}
      <section style={{ marginTop: 40 }}>
        <h2 className="koku-section-title">できること</h2>
        <div style={{ display: "grid", gap: 12, gridAutoRows: "1fr" }}>
          {([
            ["plan", "var(--ai)", "授業案や実践記録を作成する", "授業づくりをAIが手伝うこともできます。自分で入力しても作成できます"],
            ["share", "var(--wakatake)", "授業実践記録を共有する", "自分の授業実践記録を残し、他の先生の実践記録から学べます"],
            ["modelCreate", "var(--shu)", "教育観を見直す", "自分の授業観を言葉にして、授業づくりの土台にします"],
          ] as [IconName, string, string, string][]).map(([icon, color, title, desc]) => (
            <div key={title} className="koku-card" style={{ display: "flex", gap: 14, padding: 16, alignItems: "center", height: "100%", boxSizing: "border-box" }}>
              <IconChip name={icon} color={color} />
              <div>
                <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>{title}</div>
                <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.8, color: "var(--sumi-soft)" }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 授業案の見本 */}
      <section style={{ marginTop: 40 }}>
        <h2 className="koku-section-title">授業案の見本</h2>
        <p style={{ fontSize: 13.5, color: "var(--sumi-soft)", margin: "0 0 12px" }}>
          見本用に作成した架空の授業案です（教材本文の引用は含みません）。
        </p>
        <div className="koku-card" style={{ padding: "20px 16px", fontSize: 16, lineHeight: 1.85 }}>
          <div className="font-mincho" style={{ fontSize: 20, fontWeight: 700, color: "var(--ai)", marginBottom: 8 }}>
            ごんぎつね（光村図書・4年・物語文・全8時間）
          </div>
          <p style={{ margin: "0 0 4px" }}>
            <strong>単元の目標：</strong>
            中心人物ごんの心情の変化を、場面の移り変わりと結び付けて読み取り、対人物兵十との関わりの中でごんの行動の意味を考えることができる。
          </p>
          <div style={{ marginTop: 12 }}>
            <strong>学習指導要領との対応</strong>
            <ul style={{ margin: "4px 0", paddingLeft: "1.2em", lineHeight: 1.85 }}>
              <li>知識及び技能（1）言葉の特徴や使い方：様子や行動、気持ちを表す語句の働きに気付くこと</li>
              <li>C 読むこと（1）エ：登場人物の気持ちの変化や性格、情景について、場面の移り変わりと結び付けて具体的に想像すること</li>
            </ul>
            <p style={{ fontSize: 13.5, color: "var(--sumi-soft)", margin: 0 }}>
              ※AIによる目安です。最終確認は先生ご自身でお願いします。
            </p>
          </div>
          <div style={{ marginTop: 12 }}>
            <strong>評価の観点</strong>
            <ul style={{ margin: "4px 0", paddingLeft: "1.2em", lineHeight: 1.85 }}>
              <li>知識・技能：心情を表す言葉や行動の叙述に着目して読んでいる</li>
              <li>思考・判断・表現：ごんの心情の変化を、叙述を根拠に説明している</li>
              <li>主体的に学習に取り組む態度：自分の読みを友達と比べ、考えを深めようとしている</li>
            </ul>
          </div>
          <p style={{ margin: "12px 0 0" }}>
            <strong>言語活動の工夫：</strong>
            単元の最後に「ごんの心情曲線」を描き、変化の理由を叙述と結び付けて説明し合う活動を置く。
          </p>
          <div style={{ marginTop: 16, borderLeft: "4px solid var(--shu)", background: "var(--kinari)", borderRadius: 6, padding: "14px 16px" }}>
            <div className="font-mincho" style={{ fontWeight: 700, fontSize: 18, color: "var(--ai)", marginBottom: 10 }}>
              1時間目
            </div>
            {sampleLabels.map((row) => (
              <p key={row.label} className="koku-label-row">
                <span
                  className="koku-label"
                  style={{ borderLeftColor: row.color, background: row.tint, color: row.text }}
                >
                  {row.label}
                </span>
                <span className="koku-label-body">{row.body}</span>
              </p>
            ))}
          </div>
          <details style={{ marginTop: 14 }}>
            <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: 15, color: "var(--ai)", minHeight: 44, display: "flex", alignItems: "center" }}>
              2時間目から8時間目のねらいを見る
            </summary>
            <ul style={{ margin: "4px 0", paddingLeft: "1.2em", lineHeight: 1.85 }}>
              {restHours.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </details>
        </div>
      </section>

      {/* 安心材料 */}
      <section style={{ marginTop: 40 }}>
        <h2 className="koku-section-title">安心してお使いいただくために</h2>
        <ul style={{ margin: 0, paddingLeft: "1.2em", fontSize: 15, lineHeight: 1.9 }}>
          <li>共有はログインした先生同士の間だけです。</li>
          <li>児童の名前など、個人が特定できる情報は入力しないでください。</li>
          <li>表示名はニックネームです。</li>
        </ul>
        <div style={{ marginTop: 20, display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href="/terms" className="koku-btn-sub">利用規約</Link>
          <Link href="/privacy" className="koku-btn-sub">プライバシーポリシー</Link>
          <Link href="/faq" className="koku-btn-sub">よくある質問（FAQ）</Link>
          <Link href="/contact" className="koku-btn-sub">お問い合わせ</Link>
        </div>
      </section>
    </main>
  );
}
