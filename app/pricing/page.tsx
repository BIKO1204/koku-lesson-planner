// app/pricing/page.tsx
// 料金プラン（有料プランは準備中。課金開始前につき申込ボタンは無効）
import Icon from "@/components/Icons";

const ROWS: { label: string; free: string; paid: string }[] = [
  { label: "月額料金", free: "0円", paid: "490円" },
  { label: "AIによる授業案生成", free: "月10回まで", paid: "月30回まで" },
  { label: "共有された実践記録の閲覧", free: "一覧・概要を閲覧できます", paid: "全文を閲覧できます" },
  { label: "詳細検索", free: "―", paid: "利用できます" },
  { label: "コメント", free: "閲覧のみ", paid: "投稿できます" },
  { label: "お気に入り（保存）", free: "利用できます", paid: "無制限" },
];

export default function PricingPage() {
  return (
    <main style={{ maxWidth: 800, margin: "auto", padding: "2rem" }}>
      <h1 className="font-mincho">
        <Icon name="doc" size={26} /> 料金プラン
      </h1>
      <p style={{ lineHeight: 1.85 }}>
        現在は招待制ベータとして、無料プランでご利用いただけます。
        <strong>有料プランは準備中です。開始時期はお知らせします。</strong>
      </p>

      <div style={{ overflowX: "auto", margin: "1.5rem 0" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: 15,
            lineHeight: 1.7,
          }}
        >
          <thead>
            <tr>
              <th style={thStyle} aria-label="項目" />
              <th style={thStyle}>無料プラン</th>
              <th style={{ ...thStyle, background: "var(--ai-tint)" }}>
                有料プラン（準備中）
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label}>
                <th scope="row" style={{ ...tdStyle, textAlign: "left", fontWeight: "bold" }}>
                  {row.label}
                </th>
                <td style={tdStyle}>{row.free}</td>
                <td style={{ ...tdStyle, background: "var(--ai-tint)" }}>{row.paid}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p style={{ lineHeight: 1.85 }}>
        有料プランの内容・料金は、開始時に変更される場合があります。
        生成回数は毎月1日にリセットされ、生成の試行ごとに1回消費されます（失敗した場合も消費されます）。
      </p>

      <button
        type="button"
        disabled
        aria-disabled="true"
        style={{
          display: "block",
          width: "100%",
          maxWidth: 360,
          minHeight: 52,
          margin: "1.5rem auto 0",
          border: "1px solid var(--keisen)",
          borderRadius: 4,
          background: "var(--keisen-faint)",
          color: "var(--sumi-soft)",
          fontSize: 16,
          cursor: "not-allowed",
        }}
      >
        有料プランに申し込む（準備中）
      </button>

      <p style={{ marginTop: "1.5rem", lineHeight: 1.85 }}>
        有料プランの開始にあたっては、<a href="/tokushoho">特定商取引法に基づく表示</a>を確定のうえ掲載します。
        ご質問は<a href="/contact">お問い合わせフォーム</a>からご連絡ください。
      </p>
    </main>
  );
}

const thStyle: React.CSSProperties = {
  border: "1px solid var(--keisen)",
  padding: "10px 12px",
  textAlign: "left",
  fontSize: 16,
};

const tdStyle: React.CSSProperties = {
  border: "1px solid var(--keisen)",
  padding: "10px 12px",
  verticalAlign: "top",
};
