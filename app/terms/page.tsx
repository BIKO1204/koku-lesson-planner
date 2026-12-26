// pages/terms.tsx
import Icon from "@/components/Icons";
export default function TermsPage() {
  const VERSION = "2026-12-26.1";
  const EFFECTIVE_DATE = "2026年12月26日";
  return (
    <main style={{ maxWidth: 800, margin: "auto", padding: "2rem" }}>
      <h1 className="font-mincho">
        <Icon name="doc" size={26} />         利用規約{" "}
        <small style={{ fontSize: 14, color: "var(--sumi-soft)" }}>
          v{VERSION}（施行日：{EFFECTIVE_DATE}）
        </small>
      </h1>
      <p>
        運営者：あびちゃん（ニックネーム）。お問い合わせは
        <a href="/contact">お問い合わせフォーム</a>からご連絡ください。
      </p>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第1条（適用・目的・定義）</strong></h2>
        <p>
          本規約は、運営者が提供する「国語授業プランナー」（以下「本サービス」）の利用条件を定めるものです。
          利用者は、本規約に同意のうえ本サービスを利用します。
        </p>
        <p>
          用語の例：
          ①「ユーザーコンテンツ」…利用者が投稿・アップロード・入力する授業案、実践記録、教育観モデル、画像、PDF、コメント、メタデータ等。
          ②「匿名化データ」…ユーザーコンテンツから個人識別性を除去し、品質改善・統計的分析に用いられるデータ（統計・傾向・匿名事例等）。
          ③「学習（モデル学習）」…本サービスの品質向上のため、運営者の管理環境内でモデルを更新する処理（fine-tune等）をいいます。
          ④「学習用データ」…利用者が画面上の設定等により<strong>学習提供を明示的にON</strong>にしたユーザーコンテンツを、個人識別性の除去等の加工を施して作成するデータをいいます。
          ⑤「解析」…品質改善・統計的分析のための匿名化、集計、統計処理等をいいます。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第2条（アカウント）</strong></h2>
        <p>
          本サービスの利用には、外部ID（例：Google）による認証が必要です。現在は招待制のため、招待を受けた利用者のみ利用できます。
          利用者は、所属組織の規程・指針を遵守し、虚偽の登録を行わないものとします。他人のアカウントを利用することはできません。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第3条（ベータ提供について）</strong></h2>
        <ul>
          <li>本サービスは現在ベータ提供中です。ベータ期間中は、<strong>機能や生成回数の上限等が予告なく変更される</strong>ことがあります。</li>
          <li>運営者は、<strong>データの保全を保証しません</strong>。障害や仕様変更等により、保存した授業案等が失われる場合があります。</li>
          <li>重要な資料は、PDF等に書き出して<strong>利用者自身で保管</strong>してください。</li>
        </ul>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第4条（共有範囲と公開・表示名の取扱い）</strong></h2>
        <ul>
          <li><strong>共有範囲は利用者（ログインユーザー）間に限定</strong>されます。<strong>一般公開は行いません</strong>。</li>
          <li>共有は任意です。利用者は自身の投稿を後から「共有から外す」ことができます（機能の提供状況は画面表示に従います）。</li>
          <li>本サービス上の表示名は<strong>ニックネームに統一</strong>します。<strong>実名表示や「匿名」表記は使用しません</strong>（「ニックネーム未設定」等のシステム表示を除く）。</li>
          <li>コメント投稿時は、<strong>ニックネーム（コメント者名）とコメント本文が必須</strong>です。</li>
          <li>統計や事例を公表する場合は、<strong>個別投稿が特定されない統計・匿名の事例・傾向</strong>のみを用います。</li>
        </ul>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第5条（コンテンツの権利と運営のための利用）</strong></h2>
        <ol>
          <li>ユーザーコンテンツの著作権は利用者に帰属します。</li>
          <li>
            利用者は、運営者に対し、本サービスの提供・運営・保守・表示・検索・PDF生成・画像縮小/サムネイル・バックアップ、
            および<strong>品質改善・統計的分析のための匿名化・集計・分析</strong>のために相当範囲で利用する非独占的・無償の利用許諾を付与します。
          </li>
          <li>
            <strong>学習（モデル学習）への提供は任意（オプトイン）</strong>です。初期設定はOFFであり、切り替えは本人のみが行えます。
            利用者が画面上の設定等により<strong>学習提供を明示的にON</strong>にした場合に限り、
            運営者は当該ユーザーコンテンツを、個人識別性の除去等の加工を施したうえで、
            <strong>本サービス品質向上のための学習（モデル学習：fine-tune等）</strong>に利用できます。
            <strong>学習提供をONにしていないユーザーコンテンツは、学習（モデル学習）には利用しません</strong>。
          </li>
          <li>運営者はユーザーコンテンツを、広告・広報等の無関係な二次利用に無断転用しません。</li>
          <li>
            利用者は第三者権利（著作権・肖像権等）を侵害しないことを保証します。
            第三者著作物を含む場合は引用要件の充足または権利者許諾が必要です。
          </li>
        </ol>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第6条（個人情報・機微情報の扱い）</strong></h2>
        <ul>
          <li>
            <strong>児童・学校を特定できる情報（顔写真・氏名・学籍番号・連絡先・校章・内部資料等）を入力・投稿しないでください。</strong>
            写り込みがある場合は、投稿前に利用者の責任で十分なマスキング・ぼかし等を行ってください。
          </li>
          <li><strong>画面上の教員名・コメント者名はニックネーム表示に統一</strong>します（実名は表示しません）。</li>
          <li>PDF/補足資料は<strong>匿名版（本文・ヘッダー/フッター・目次・ファイル名・プロパティ）</strong>でアップロードしてください。</li>
        </ul>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第7条（教材本文等の著作権）</strong></h2>
        <ol>
          <li>
            教科書の本文等の第三者の著作物を本サービスに入力する場合は、<strong>利用者自身が権利処理の責任を負います</strong>。
            引用要件を満たす範囲、または権利者の許諾を得た範囲でのみ入力してください。
          </li>
          <li><strong>第三者の著作物を無断で大量に貼り付けること</strong>（教科書本文の丸写し等）は禁止します。</li>
        </ol>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第8条（AI生成と回数上限）</strong></h2>
        <ol>
          <li>AIによる授業案生成は、無料プランでは<strong>月10回まで</strong>利用できます（ベータ期間中は予告なく変更される場合があります）。</li>
          <li>回数は<strong>生成が成功したときに1回消費</strong>されます。生成に失敗した場合は消費されません。</li>
          <li>
            AI生成物は授業づくりの<strong>たたき台</strong>であり、運営者はその<strong>正確性・完全性・教育的適合性を保証しません</strong>。
            内容の確認と最終判断は利用者が行ってください。
          </li>
          <li>生成物の利用権は利用者に帰属します。ただし、生成物に第三者の著作物が含まれる場合は、その権利関係の確認は利用者の責任とします。</li>
        </ol>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第9条（解析・学習利用）</strong></h2>
        <ol>
          <li>
            運営者は、品質改善・統計的分析のため、ユーザーコンテンツに対して
            <strong>個人識別性を除去し、統計化・匿名化等の加工</strong>を施したうえで、解析（集計・分析等）を行います。
          </li>
          <li>
            <strong>学習（モデル学習：fine-tune等）は任意（オプトイン、初期OFF、本人のみ切替）</strong>です。
            利用者が学習提供を明示的にONにしたユーザーコンテンツのみを、
            運営者の管理環境内で匿名化・加工したうえで学習に利用します。
            <strong>学習提供をONにしていないユーザーコンテンツは学習に利用しません</strong>。
          </li>
          <li>
            <strong>外部の会社に原データを提供して学習させることはしません</strong>（法令等に基づく場合を除く）。
            必要な委託（クラウド等）は守秘義務・安全管理契約の下で行います。
          </li>
          <li>
            利用者がコンテンツを削除した場合、以後に構築・更新される分析用データセットおよび学習用データセットからは除外します。
            ただし、既に構築・配布済みモデルの内部から個別データの影響を完全に除去することは技術的に困難な場合があります。
          </li>
        </ol>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第10条（共有機能の任意性）</strong></h2>
        <p>
          共有は任意であり、共有しないまま利用することもできます。
          共有中の投稿は、作者が「共有から外す」ことで利用者向けの共有ページから非表示にできます（個人のマイページ等に残る場合があります）。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第11条（禁止事項）</strong></h2>
        <ul>
          <li>法令・学校規程違反、第三者権利侵害、過度な転載、ライセンス条件違反、虚偽表示</li>
          <li><strong>児童・学校を特定できる情報の入力・投稿</strong></li>
          <li><strong>他人のアカウントの利用</strong>、なりすまし、実名の公開投稿や「匿名」など誤認を招く表記</li>
          <li><strong>生成APIの濫用</strong>（自動化による大量生成、回数上限の回避等）</li>
          <li>サービス妨害、不正アクセス、リバースエンジニアリング等</li>
        </ul>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第12条（同意の撤回・利用の中止）</strong></h2>
        <p>
          利用者は、アカウント削除やお問い合わせによって、以後の利用・分析からの除外を求めることができます。
          また、利用者は画面上の設定等により、各投稿の学習提供（モデル学習）を<strong>いつでもON/OFF変更</strong>できます。
          OFF以降は、以後に構築・更新される学習用データセットから除外します。
          ただし、既公表の統計・既に構築されたモデル/統計から個別データの影響を完全に取り除くことは技術的に困難な場合があります。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第13条（免責）</strong></h2>
        <p>
          AI出力は正確性・完全性を保証しません。教育的妥当性や権利関係の最終確認は利用者が行ってください。
          法令上許容される範囲で、間接損害・特別損害について運営者は責任を負いません（運営者の故意または重過失による場合を除きます）。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第14条（サービスの変更・中断・終了）</strong></h2>
        <p>やむを得ない事由により本サービスの全部又は一部を変更・中断・終了することがあります。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第15条（反社会的勢力の排除）</strong></h2>
        <p>
          利用者は反社会的勢力に該当せず、関与もしないことを表明し、違反が判明した場合は利用停止等の措置に同意します。
        </p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第16条（バックアップと復旧）</strong></h2>
        <ol>
          <li>システム障害・災害対策のため、バックアップを作成する場合があります。保持期間は運用状況により変動します。</li>
          <li>復旧はベストエフォートであり、<strong>完全復旧を保証しません</strong>。復旧により一部データの巻き戻り・欠落が生じ得ます。</li>
          <li>利用者は重要データをPDF等で<strong>自己保管</strong>してください。</li>
        </ol>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第17条（準拠法・管轄）</strong></h2>
        <p>本規約は日本法に準拠し、東京地方裁判所を第一審の専属的合意管轄とします。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第18条（規約の変更）</strong></h2>
        <p>本規約は変更されることがあります。重要な変更はアプリ内等で周知し、合理的な周知期間経過後に効力を生じます。</p>
      </section>

      <section style={{ margin: "2rem 0" }}>
        <h2 className="font-mincho"><strong>第19条（問い合わせ窓口）</strong></h2>
        <p>
          運営者：あびちゃん（ニックネーム）。本サービスに関するお問い合わせは、
          <a href="/contact">お問い合わせフォーム</a>よりご連絡ください。
        </p>
      </section>
    </main>
  );
}
