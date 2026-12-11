import Link from 'next/link';

const plans = [
  { name: '無料プラン', price: '0円', features: ['基本的な授業案作成', '授業づくりの支援'] },
  { name: '個人向けPro（予定）', price: '月額980円（税込・予定）', features: ['高度な授業案生成', '実践記録の分析', '教材テンプレート'] },
  { name: '学校向け（予定）', price: '個別見積もり', features: ['校内研修', '授業実践の共有', '学校単位の導入支援'] },
];

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <p className="text-sm font-semibold">国語授業プランナー</p>
      <h1 className="mt-3 text-3xl font-bold">授業づくりを、もっと豊かに。</h1>
      <p className="mt-4">教員の教材研究と実践の振り返りを支えるサービスです。</p>
      <p className="mt-4 rounded-lg border p-4">有料プランは開発中です。価格・機能は予定であり、現在このページからの契約・課金は行われません。</p>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {plans.map(plan => (
          <section key={plan.name} className="rounded-xl border p-6">
            <h2 className="text-xl font-bold">{plan.name}</h2>
            <p className="my-4 text-lg font-semibold">{plan.price}</p>
            <ul className="list-disc space-y-2 pl-5">{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
            <Link className="mt-6 inline-block rounded border px-4 py-2" href={plan.name === '無料プラン' ? '/' : '/contact'}>{plan.name === '無料プラン' ? 'ホームへ' : 'お問い合わせ'}</Link>
          </section>
        ))}
      </div>
      <footer className="mt-10 flex flex-wrap gap-4"><Link href="/terms">利用規約</Link><Link href="/privacy">プライバシーポリシー</Link><Link href="/contact">お問い合わせ</Link></footer>
    </main>
  );
}
