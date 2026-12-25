"use client";
import { useState } from "react";

const UNIT_PLAN = [
  "分母が違う分数は、そのままでは計算できないことに気づく",
  "大きさの等しい分数のつくり方を考える",
  "約分の意味と方法を知る",
  "通分の意味と方法を考える",
  "異分母分数のたし算・ひき算を計算する",
  "3つの分数や、計算の工夫を考える",
  "帯分数のたし算・ひき算を考える",
  "分数と小数の混じった計算を考える",
  "分数で表す時間など、生活場面へ広げる",
  "まとめと習熟、振り返り",
];

export default function MathPlannerPage() {
  const [grade, setGrade] = useState("5年");
  const [publisher, setPublisher] = useState("学校図書");
  const [unit, setUnit] = useState("分数のたし算とひき算");
  const [hours, setHours] = useState(10);
  const [shown, setShown] = useState(false);
  const input = { width: "100%", minHeight: 44, padding: "0 10px", marginTop: 4 } as const;
  return (
    <main style={{ maxWidth: 860, margin: "0 auto", padding: "88px 16px 48px", lineHeight: 1.8 }}>
      <h1 className="font-mincho" style={{ fontSize: 28 }}>算数授業プランナー（試作）</h1>
      <p>国語授業プランナーの土台を流用した試作です。教科書本文は転載せず、単元名と既習事項から授業案のたたき台を作ります。</p>
      <section style={{ border: "1px solid var(--keisen)", borderRadius: 14, padding: 18, display: "grid", gap: 14 }}>
        <label>学年<input style={input} value={grade} onChange={(e) => setGrade(e.target.value)} /></label>
        <label>教科書会社<input style={input} value={publisher} onChange={(e) => setPublisher(e.target.value)} /></label>
        <label>単元名<input style={input} value={unit} onChange={(e) => setUnit(e.target.value)} /></label>
        <label>時数<input style={input} type="number" min={1} max={20} value={hours}
          onChange={(e) => setHours(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} /></label>
        <button onClick={() => setShown(true)}
          style={{ minHeight: 52, borderRadius: 12, border: "none", background: "var(--shu)", color: "#fff", fontWeight: "bold", fontSize: 17 }}>
          授業案のたたき台を作る
        </button>
      </section>
      {shown && (
        <section style={{ marginTop: 28 }}>
          <h2 className="font-mincho">{grade}「{unit}」（{publisher}・全{hours}時間）</h2>
          <h3>単元のねらい</h3>
          <ul>
            <li>分母の異なる分数の加法・減法では、単位分数をそろえる必要があることを理解する。</li>
            <li>大きさの等しい分数、約分、通分の意味と方法を理解する。</li>
            <li>図、数直線、式を用いて計算方法を説明する。</li>
          </ul>
          <h3>学習指導要領との対応</h3>
          <p>第5学年 A 数と計算（4）分数の加法・減法、約分・通分。</p>
          <h3>単元計画</h3>
          <ol>{UNIT_PLAN.slice(0, hours).map((t, i) => <li key={i}>第{i + 1}時：{t}</li>)}</ol>
          <h3>本時案（第1時）</h3>
          <p><b>目標：</b>分母の異なる分数の加法について、単位分数の大きさが違うため、そのまま分子同士を足せないことに気づき、分母をそろえる必要性を図や言葉で説明できる。</p>
          <p><b>中心問題：</b>ジュースが 1/2 L と 1/3 L あります。合わせると何Lでしょう。</p>
          <p><b>中心発問：</b>分母が違う分数のたし算は、どう考えればよいだろう。</p>
          <ul>
            <li>導入（5分）：式を立てる。同分母なら計算できることを確認する。</li>
            <li>見通し（5分）：分母が違うと何が困るか話し合う。</li>
            <li>自力解決（12分）：テープ図、面積図、数直線、分数カードなどで考える。</li>
            <li>練り上げ（15分）：1/2=3/6、1/3=2/6 と表す考えを取り上げ、単位分数を 1/6 にそろえたことを確認する。</li>
            <li>まとめ（5分）：分母をそろえると、同じ大きさの単位分数の個数として計算できる。</li>
            <li>振り返り（3分）：次に知りたいことを書く。</li>
          </ul>
          <h3>予想される反応と支援</h3>
          <ul>
            <li>分子同士、分母同士を足して 2/5 とする → 図で大きさを比べ、1/2 より小さくなる矛盾に気づかせる。</li>
            <li>小数に直して考える → よさを認め、分数のまま表す方法も問う。</li>
            <li>図で6等分する → なぜ6等分したのかを全体で共有する。</li>
            <li>通分を知っている → 単位分数をそろえる意味を説明させる。</li>
          </ul>
          <h3>板書計画</h3>
          <p>左：問題と式　中央：子どもの図と比較　右：まとめ「単位分数の大きさをそろえる」</p>
          <h3>評価</h3>
          <p>思考・判断・表現：図や式を用いて、分母をそろえる必要性を説明している。A：単位分数に着目し、最小公倍数でそろえるよさまで説明できる。B：図を用いて、同じ大きさの分数に直せば計算できることを説明できる。Cへの支援：テープ図を重ね、共通の目盛りを探すヒントを渡す。</p>
        </section>
      )}
    </main>
  );
}
