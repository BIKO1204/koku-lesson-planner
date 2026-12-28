// pages/privacy.tsx
import Icon from "@/components/Icons";
export default function PrivacyPage() {
  const VERSION = "2026-12-28.1";
  const EFFECTIVE_DATE = "2026年12月28日";
  return (
    <main style={{ maxWidth: 800, margin: "auto", padding: "2rem" }}>
      <h1 className="font-mincho">
        <Icon name="shield" size={26} />         プライバシーポリシー{" "}
        <small style={{ fontSize: 14, color: "var(--sumi-soft)" }}>
          v{VERSION}（施行日：{EFFECTIVE_DATE}）
        </small>
      </h1>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第1条（目的・管理者・適用範囲）</strong></h2>
        <p>
          本ポリシーは、本サービスの利用における個人情報等の取扱いを定めます。
          管理者：あびちゃん（ニックネーム）。連絡先：<a href="/contact">お問い合わせフォーム</a>。
        </p>
        <p><strong>共有の範囲は利用者（ログインユーザー）間に限定</strong>され、<strong>一般公開は行いません</strong>。<strong>画面表示の氏名はニックネームに統一</strong>します。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第2条（取得する情報）</strong></h2>
        <ul>
          <li>アカウント情報：メールアドレス等の認証識別子、<strong>ニックネーム</strong>、担当学年・自己紹介等のプロフィール情報</li>
          <li>コンテンツ情報：授業案・実践記録・教育観モデル・画像・PDF・コメント（<strong>コメントはニックネームと本文が必須</strong>）・公開/共有設定・出典/ライセンス</li>
          <li>問い合わせ情報：お問い合わせフォームに入力された内容</li>
          <li>利用メタデータ：アクセスログ、端末/ブラウザ情報、Cookie等の識別子、利用状況の統計</li>
        </ul>
        <p style={{ fontSize: 13 }}>
          <strong>注意：</strong>児童・学校を特定できる情報（顔写真・氏名・学籍番号・連絡先・学校の内部情報等）は入力・投稿しないでください。必要な場合でも投稿前に十分なマスキング・ぼかし等を行ってください。PDF/Officeの<strong>ファイル名・プロパティ</strong>も匿名化してください。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第3条（利用目的）</strong></h2>
        <ul>
          <li>本人認証、アカウント管理、本サービスの提供・保守</li>
          <li>授業データの保存・表示・検索・PDF生成・共有等の機能提供（<strong>画面表示はニックネームに統一</strong>）</li>
          <li>利便性向上、不正防止、問い合わせ対応</li>
          <li><strong>品質改善・統計的分析</strong>（匿名化・統計化等の加工を実施したうえでの評価・検証を含む）</li>
          <li><strong>学習（モデル学習）</strong>：現在、モデル学習へのデータ提供は受け付けていません。ユーザーコンテンツをモデル学習（fine-tune等）に利用することはありません。将来モデル学習への提供を開始する場合は、事前にあらためて同意を取り直します。</li>
        </ul>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第4条（外部サービスへの送信）</strong></h2>
        <p>
          <strong>授業案生成のため、入力内容（学年・単元・教材素材・教育観モデル等）をOpenAI社のAPIへ送信します。送信データは生成目的にのみ使用されます。</strong>
        </p>
        <p>
          このため、入力内容に児童・学校を特定できる情報や、権利処理の済んでいない第三者の著作物を含めないでください。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第5条（第三者提供・委託）</strong></h2>
        <p>法令に基づく場合等を除き、本人の同意なく個人情報を第三者に提供しません。運用のためのクラウド等への委託は、守秘義務と安全管理措置を契約上義務付け、運営者が適切に監督します。<strong>外部の会社に原データを渡して学習させることはしません</strong>。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第6条（統計・事例の公表）</strong></h2>
        <p>統計や事例を公表する場合は、<strong>個人・学校・投稿が特定されない匿名化された統計・傾向・事例</strong>に限ります。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第7条（安全管理措置）</strong></h2>
        <p>通信・保存の暗号化、アクセス権限の最小化、ログ監査、バックアップ等、合理的な安全管理措置を講じます。<strong>画面表示名はニックネームに統一</strong>します。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第8条（利用者の権利）</strong></h2>
        <ul>
          <li>利用者は自身の個人情報の開示・訂正・利用停止・削除を求められます（<a href="/contact">お問い合わせフォーム</a>から申請）。本人確認のうえ、アカウントと関連データを削除します。</li>
          <li>コンテンツ削除後は、以後に構築・更新される分析用データセットから除外します。既に構築・公表済みの統計・モデルから個別影響を完全に除去することは技術的に困難な場合があります。</li>
          <li>現在、モデル学習へのデータ提供は受け付けていません。ユーザーコンテンツをモデル学習（fine-tune等）に利用することはありません。将来モデル学習への提供を開始する場合は、事前にあらためて同意を取り直します。</li>
        </ul>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第9条（Cookie等）</strong></h2>
        <p>認証や利便性向上のため、必要な範囲でCookie等を使用します。ブラウザで無効化できますが、一部機能に影響する場合があります。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第10条（保有期間・バックアップ）</strong></h2>
        <p>個人情報は、サービス提供の達成に必要な期間、法令で定められた期間、又は利用者がアカウント削除を行うまで保有します。不要となった情報は合理的期間内に削除又は匿名化します。</p>
        <p>障害・災害対策としてバックアップを作成する場合があります。保持期間は運用状況により変動します。復旧はベストエフォートであり、完全復旧は保証されません。重要な資料はPDF等で自己保管してください。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第11条（改定）</strong></h2>
        <p>本ポリシーは改定されることがあります。重要な変更はアプリ内で周知します。改定後も利用を継続する場合は、変更に同意したものとみなします。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第12条（問い合わせ窓口）</strong></h2>
        <p>
          管理者：あびちゃん（ニックネーム）。データ取扱いに関するお問い合わせは、
          <a href="/contact">お問い合わせフォーム</a>からご連絡ください。
        </p>
      </section>
    </main>
  );
}
