// pages/terms.tsx
import Icon from "@/components/Icons";
export default function TermsPage() {
  const VERSION = "2026-01-12.1";
  const EFFECTIVE_DATE = "2026年1月12日";
  return (
    <main style={{ maxWidth: 800, margin: "auto", padding: "2rem" }}>
      <h1 className="font-mincho">
        <Icon name="doc" size={26} />         利用規約（研究参加者向け）{" "}
        <small style={{ fontSize: 14, color: "var(--sumi-soft)" }}>
          v{VERSION}（施行日：{EFFECTIVE_DATE}）
        </small>
      </h1>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第1条（適用・目的・定義）</strong></h2>
        <p>
          本規約は、運営者が提供する「国語授業プランナー」（以下「本サービス」）を、教育研究（以下「本研究」）の目的で利用する条件を定めるものです。
          研究参加者（以下「参加者」）は、本規約に同意のうえ本サービスを利用します。
        </p>
        <p>
          用語の例：
          ①「ユーザーコンテンツ」…参加者が投稿・アップロード・入力する授業案、実践記録、画像、PDF、コメント、メタデータ等。
          ②「研究データ」…ユーザーコンテンツから個人識別性を除去し、本研究の分析・評価・成果公表に用いられるデータ（統計・傾向・匿名事例等）。
          ③「学習（モデル学習）」…本サービスの品質向上のため、運営者の管理環境内でモデルを更新する処理（fine-tune等）をいいます。
          ④「学習用データ」…参加者が画面上の設定等により<strong>学習提供を明示的にON</strong>にしたユーザーコンテンツを、個人識別性の除去等の加工を施して作成するデータをいいます。
          ⑤「解析」…本研究の評価・検証のための匿名化、集計、統計処理等をいいます。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第2条（研究参加とアカウント）</strong></h2>
        <p>
          本サービスの研究利用には、研究参加者としての登録および外部ID（例：Google）による認証が必要です。
          参加者は、所属組織の規程・指針を遵守し、虚偽の登録を行わないものとします。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第3条（共有範囲と公開・表示名の取扱い）</strong></h2>
        <ul>
          <li><strong>共有範囲は研究参加者（ログインユーザー）間に限定</strong>されます。<strong>一般公開は行いません</strong>。</li>
          <li>共有は任意です。参加者は自身の投稿を後から「共有から外す」ことができます（機能の提供状況は画面表示に従います）。</li>
          <li>本サービス上の表示名は<strong>ニックネームに統一</strong>します。<strong>実名表示や「匿名」表記は使用しません</strong>（「ニックネーム未設定」等のシステム表示を除く）。</li>
          <li>コメント投稿時は、<strong>ニックネーム（コメント者名）とコメント本文が必須</strong>です。</li>
          <li>研究成果の公表に際しては、<strong>個別投稿が特定されない統計・匿名の事例・傾向</strong>のみを用います。</li>
        </ul>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第4条（コンテンツの権利と研究・運営のための利用）</strong></h2>
        <ol>
          <li>ユーザーコンテンツの著作権は参加者に帰属します。</li>
          <li>
            参加者は、運営者に対し、本サービスの提供・運営・保守・表示・検索・PDF生成・画像縮小/サムネイル・バックアップ、
            および<strong>研究に必要な匿名化・集計・分析・成果公表</strong>のために相当範囲で利用する非独占的・無償の利用許諾を付与します。
          </li>
          <li>
            参加者が画面上の設定等により<strong>学習提供を明示的にON</strong>にした場合に限り、
            運営者は当該ユーザーコンテンツを、個人識別性の除去等の加工を施したうえで、
            <strong>本サービス品質向上のための学習（モデル学習：fine-tune等）</strong>に利用できます。
            <strong>学習提供をONにしていないユーザーコンテンツは、学習（モデル学習）には利用しません</strong>。
          </li>
          <li>運営者はユーザーコンテンツを、広告・広報等の無関係な二次利用に無断転用しません。</li>
          <li>
            参加者は第三者権利（著作権・肖像権等）を侵害しないことを保証します。
            第三者著作物を含む場合は引用要件の充足または権利者許諾が必要です。
          </li>
        </ol>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第5条（個人情報・機微情報の扱い）</strong></h2>
        <ul>
          <li>
            <strong>児童を特定できる情報（顔写真・氏名・学籍番号・連絡先等）や学校の内部情報（校章・押印・内部資料・人事情報等）を投稿しないでください。</strong>
            写り込みがある場合は、投稿前に参加者の責任で十分なマスキング・ぼかし等を行ってください。
          </li>
          <li><strong>画面上の教員名・コメント者名はニックネーム表示に統一</strong>します（実名は表示しません）。</li>
          <li>PDF/補足資料は<strong>匿名版（本文・ヘッダー/フッター・目次・ファイル名・プロパティ）</strong>でアップロードしてください。</li>
        </ul>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第6条（研究の解析・学習利用）</strong></h2>
        <ol>
          <li>
            運営者は、本研究の分析・評価・学術的成果作成のため、ユーザーコンテンツに対して
            <strong>個人識別性を除去し、統計化・匿名化等の加工</strong>を施したうえで、解析（集計・分析等）を行います。
          </li>
          <li>
            <strong>学習（モデル学習：fine-tune等）は任意（オプトイン）</strong>です。
            参加者が画面上の設定等により<strong>学習提供を明示的にON</strong>にしたユーザーコンテンツのみを、
            運営者の管理環境内で匿名化・加工したうえで学習に利用します。
            <strong>学習提供をONにしていないユーザーコンテンツは学習に利用しません</strong>。
          </li>
          <li>
            <strong>外部の会社に原データを提供して学習させることはしません</strong>（法令等に基づく場合を除く）。
            必要な委託（クラウド等）は守秘義務・安全管理契約の下で行います。
          </li>
          <li>
            参加者がコンテンツを削除した場合、以後に構築・更新される研究用データセットおよび学習用データセットからは除外します。
            ただし、既に構築・配布済みモデルの内部から個別データの影響を完全に除去することは技術的に困難な場合があります。
          </li>
        </ol>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第7条（成果の扱い）</strong></h2>
        <p>
          研究成果は、学会発表・論文・報告書等で公表されることがあります。
          公表は<strong>匿名化された統計・傾向・代表的だが個人を特定しない事例</strong>の範囲に限ります。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第8条（共有機能の任意性）</strong></h2>
        <p>
          共有は任意であり、共有しないまま利用することもできます。
          共有中の投稿は、作者が「共有から外す」ことで研究参加者向けの共有ページから非表示にできます（個人のマイページ等に残る場合があります）。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第9条（禁止事項）</strong></h2>
        <ul>
          <li>法令・学校規程違反、第三者権利侵害、児童個人情報の無加工アップロード、過度な転載、ライセンス条件違反、虚偽表示</li>
          <li>サービス妨害、不正アクセス、リバースエンジニアリング等</li>
          <li><strong>実名の公開投稿や「匿名」など誤認を招く表記、なりすまし、虚偽のニックネーム運用</strong></li>
        </ul>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第10条（同意の撤回・参加の中止）</strong></h2>
        <p>
          参加者は、アカウント削除やお問い合わせによって、以後の研究利用からの除外を求めることができます。
          また、参加者は画面上の設定等により、各投稿の学習提供（モデル学習）を<strong>いつでもON/OFF変更</strong>できます。
          OFF以降は、以後に構築・更新される学習用データセットから除外します。
          ただし、既公表の成果・既に構築されたモデル/統計から個別データの影響を完全に取り除くことは技術的に困難な場合があります。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第11条（生成物の取扱いと免責）</strong></h2>
        <p>
          AI出力は正確性・完全性を保証しません。教育的妥当性や権利関係の最終確認は参加者が行ってください。
          法令上許容される範囲で、間接損害・特別損害について運営者は責任を負いません（運営者の故意または重過失による場合を除きます）。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第12条（サービスの変更・中断・終了）</strong></h2>
        <p>やむを得ない事由により本サービスの全部又は一部を変更・中断・終了することがあります。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第13条（反社会的勢力の排除）</strong></h2>
        <p>
          参加者は反社会的勢力に該当せず、関与もしないことを表明し、違反が判明した場合は利用停止等の措置に同意します。
        </p>
      </section>

      {/* バックアップ・復旧（30日） */}
      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第14条（バックアップと復旧）</strong></h2>
        <ol>
          <li>システム障害・災害対策のため、暗号化バックアップ（スナップショット/ポイントインタイム）を<strong>最大30日</strong>保持します。</li>
          <li>復旧はベストエフォートであり、<strong>完全復旧を保証しません</strong>。復旧により一部データの巻き戻り・欠落が生じ得ます。</li>
          <li>参加者は重要データをPDF等で<strong>自己バックアップ</strong>してください。</li>
        </ol>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第15条（準拠法・管轄）</strong></h2>
        <p>本規約は日本法に準拠し、東京地方裁判所を第一審の専属的合意管轄とします。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第16条（規約の変更）</strong></h2>
        <p>本規約は変更されることがあります。重要な変更はアプリ内等で周知し、合理的な周知期間経過後に効力を生じます。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第17条（問い合わせ窓口）</strong></h2>
        <p>研究参加・データ取扱いに関するお問い合わせは、アプリ内「お問い合わせフォーム」よりご連絡ください。</p>
      </section>
    </main>
  );
}
