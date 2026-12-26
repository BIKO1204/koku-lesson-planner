// app/tokushoho/page.tsx
// 特定商取引法に基づく表示（下書き。有料プラン開始時に確定項目を埋めて掲載する）
import Icon from "@/components/Icons";

const ITEMS: { label: string; body: React.ReactNode }[] = [
  {
    label: "販売事業者",
    body: "あびちゃん（ニックネーム）※開始時に正式な表示を確定します",
  },
  {
    label: "所在地・電話番号",
    body: "請求があった場合に、遅滞なく開示します。※開始時に確定します",
  },
  {
    label: "お問い合わせ先",
    body: (
      <>
        <a href="/contact">お問い合わせフォーム</a>からご連絡ください。
      </>
    ),
  },
  {
    label: "販売価格",
    body: "有料プラン：月額490円（税込）※開始時に確定します",
  },
  {
    label: "商品代金以外の必要料金",
    body: "インターネット接続にかかる通信料等は利用者の負担となります。",
  },
  {
    label: "支払方法",
    body: "開始時に明記します（クレジットカード決済を予定）。",
  },
  {
    label: "支払時期",
    body: "開始時に明記します（申込時および毎月の更新日を予定）。",
  },
  {
    label: "サービスの提供時期",
    body: "決済完了後、直ちに利用できます。※開始時に確定します",
  },
  {
    label: "解約について",
    body: "いつでも解約できます。解約後も、支払済み期間の終了までは有料プランを利用できます。※開始時に手続き方法を明記します",
  },
  {
    label: "返金について",
    body: "サービスの性質上、支払済み料金の返金は原則として行いません。運営者の責に帰すべき事由によりサービスを提供できなかった場合は、個別に対応します。※開始時に確定します",
  },
  {
    label: "動作環境",
    body: "最新のWebブラウザ（Googleアカウントによるログインが必要です）。",
  },
];

export default function TokushohoPage() {
  return (
    <main style={{ maxWidth: 800, margin: "auto", padding: "2rem" }}>
      <h1 className="font-mincho">
        <Icon name="doc" size={26} /> 特定商取引法に基づく表示
      </h1>
      <p style={{ lineHeight: 1.85 }}>
        <strong>有料プランは準備中です。</strong>
        本ページは下書きであり、開始時に確定した内容を掲載します。
      </p>

      <dl style={{ margin: "1.5rem 0", lineHeight: 1.85 }}>
        {ITEMS.map((item) => (
          <div
            key={item.label}
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(120px, 180px) 1fr",
              gap: "0.5rem 1rem",
              padding: "0.75rem 0",
              borderBottom: "1px solid var(--keisen)",
            }}
          >
            <dt style={{ fontWeight: "bold" }}>{item.label}</dt>
            <dd style={{ margin: 0 }}>{item.body}</dd>
          </div>
        ))}
      </dl>

      <p style={{ lineHeight: 1.85 }}>
        <a href="/pricing">料金プラン</a>もあわせてご覧ください。
      </p>
    </main>
  );
}
