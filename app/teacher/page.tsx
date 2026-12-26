"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ANIMAL_ICONS } from "@/lib/animalIcons";

const ICON_LABELS: Record<string, string> = {
  sakura: "桜", leaf: "若葉", star: "星", circle: "丸",
  triangle: "三角", square: "四角", wave: "波", book: "本",
};
const ICON_COLORS: Record<string, string> = {
  sakura: "#C73E2E", leaf: "#6A8F71", star: "#B8860B", circle: "#274156",
  triangle: "#7A4E2D", square: "#4E5D6C", wave: "#2E6E8E", book: "#5B3A6E",
};

function TeacherInner() {
  const params = useSearchParams();
  const id = params?.get("id") || "";
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [nickname, setNickname] = useState("");
  const [icon, setIcon] = useState("cat");
  const [intro, setIntro] = useState("");
  const [grades, setGrades] = useState("");
  const [favorites, setFavorites] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await fetch(`/api/teacher?id=${encodeURIComponent(id)}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setError(json.error || "読み込めませんでした"); return; }
    setData(json);
    setNickname(json.profile?.nickname || "");
    setIcon(json.profile?.icon || "cat");
    setIntro(json.profile?.intro || "");
    setGrades(json.profile?.grades || "");
    if (json.isMe) {
      fetch("/api/favorites").then((r) => r.json()).then((d) => setFavorites(d.items || [])).catch(() => {});
    }
  };
  useEffect(() => { if (id) load(); }, [id]);

  if (!id) return <main style={{ padding: 24 }}>先生が指定されていません。</main>;
  if (error) return <main style={{ padding: 24 }}>{error}</main>;
  if (!data) return <main style={{ padding: 24 }}>読み込み中…</main>;

  const displayName = data.profile?.nickname || data.posts?.[0]?.authorName || "匿名の先生";
  const currentIcon = data.profile?.icon || "cat";

  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: "88px 16px 40px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div aria-hidden style={{
          width: 72, height: 72, borderRadius: "50%", flexShrink: 0,
          background: ANIMAL_ICONS[currentIcon]?.color || ICON_COLORS[currentIcon] || "#274156", color: "#FAF6EE",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: ANIMAL_ICONS[currentIcon] ? 38 : 20, fontWeight: "bold",
        }}>{ANIMAL_ICONS[currentIcon]?.emoji || ICON_LABELS[currentIcon] || "🐱"}</div>
        <div>
          <h1 className="font-mincho" style={{ margin: 0, fontSize: 26 }}>{displayName}</h1>
          <p style={{ margin: "6px 0 0", color: "var(--sumi-soft)" }}>
            共有した授業案 {data.postCount}件　いいね合計 {data.likeTotal}
          </p>
          {data.profile?.grades && <p style={{ margin: "4px 0 0" }}>担当・得意な学年：{data.profile.grades}</p>}
          {data.profile?.intro && <p style={{ margin: "4px 0 0", lineHeight: 1.8 }}>{data.profile.intro}</p>}
          <p style={{ margin: "12px 0 0", fontWeight: "bold" }}>バッジ</p>
          <p style={{ margin: "2px 0 0", fontSize: 14, lineHeight: 1.7 }}>
            投稿やいいねの節目でもらえる称号です。初投稿（共有1件）、投稿5件、投稿10件、いいね合計10・50・100で表示されます。
          </p>
          <p style={{ margin: "8px 0 0", display: "flex", gap: 6, flexWrap: "wrap" }}>
            <span style={data.postCount >= 1 ? badgeStyle : badgeLockedStyle}>初投稿{data.postCount >= 1 ? "" : "（あと1件）"}</span>
            <span style={data.postCount >= 5 ? badgeStyle : badgeLockedStyle}>投稿5件{data.postCount >= 5 ? "" : `（あと${5 - data.postCount}件）`}</span>
            <span style={data.postCount >= 10 ? badgeStyle : badgeLockedStyle}>投稿10件{data.postCount >= 10 ? "" : `（あと${10 - data.postCount}件）`}</span>
            <span style={data.likeTotal >= 10 ? badgeStyle : badgeLockedStyle}>いいね10{data.likeTotal >= 10 ? "" : `（あと${10 - data.likeTotal}）`}</span>
            <span style={data.likeTotal >= 50 ? badgeStyle : badgeLockedStyle}>いいね50{data.likeTotal >= 50 ? "" : `（あと${50 - data.likeTotal}）`}</span>
            <span style={data.likeTotal >= 100 ? badgeStyle : badgeLockedStyle}>いいね100{data.likeTotal >= 100 ? "" : `（あと${100 - data.likeTotal}）`}</span>
          </p>
        </div>
      </div>

      {!data.isMe && (
        <p style={{ marginTop: 20 }}>
          アイコンやニックネームは、自分の紹介ページで選べます。
          <a href="/teacher/me" style={{ marginLeft: 8 }}>自分の紹介ページへ</a>
        </p>
      )}
      {data.isMe && (
        <section style={{ marginTop: 28, border: "1px solid var(--keisen)", borderRadius: 12, padding: 16 }}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>自分の紹介を編集</h2>
          <label style={{ display: "block", marginBottom: 12 }}>
            ニックネーム<br />
            <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={30}
              style={{ width: "100%", minHeight: 44, padding: "0 10px", marginTop: 4 }} />
          </label>
          <label style={{ display: "block", marginBottom: 12 }}>
            担当・得意な学年<br />
            <input value={grades} onChange={(e) => setGrades(e.target.value)} maxLength={60}
              placeholder="例：4年・物語文が得意です"
              style={{ width: "100%", minHeight: 44, padding: "0 10px", marginTop: 4 }} />
          </label>
          <label style={{ display: "block", marginBottom: 12 }}>
            自己紹介・教育観<br />
            <textarea value={intro} onChange={(e) => setIntro(e.target.value)} maxLength={300} rows={3}
              placeholder="大事にしている授業の考え方など"
              style={{ width: "100%", padding: "8px 10px", marginTop: 4 }} />
          </label>
          <div style={{ marginBottom: 12 }}>
            アイコン（動物から選べます）<br />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
              {Object.keys(ANIMAL_ICONS).map((k) => (
                <button key={k} type="button" onClick={() => setIcon(k)} aria-pressed={icon === k}
                  style={{
                    width: 52, height: 52, borderRadius: "50%", cursor: "pointer",
                    background: ANIMAL_ICONS[k].color, color: "#FAF6EE", fontWeight: "bold", fontSize: 26,
                    border: icon === k ? "3px solid var(--sumi)" : "3px solid transparent",
                  }} aria-label={ANIMAL_ICONS[k].label} title={ANIMAL_ICONS[k].label}>{ANIMAL_ICONS[k].emoji}</button>
              ))}
            </div>
          </div>
          <button type="button" disabled={saving} onClick={async () => {
            setSaving(true);
            await fetch("/api/profile", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ nickname, icon, intro, grades }),
            });
            setSaving(false);
            load();
          }} style={{ minHeight: 44, padding: "0 20px", borderRadius: 8, cursor: "pointer" }}>
            {saving ? "保存中…" : "保存する"}
          </button>
        </section>
      )}

      <h2 className="font-mincho" style={{ marginTop: 32 }}>共有している授業案</h2>
      {data.posts.length === 0 ? <p>まだ共有された授業案はありません。</p> : (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 12 }}>
          {data.posts.map((p: any) => (
            <li key={`${p.collection}:${p.id}`} style={{ border: "1px solid var(--keisen)", borderRadius: 12, padding: 14 }}>
              <div style={{ fontWeight: "bold", fontSize: 17 }}>{p.title}</div>
              <div style={{ color: "var(--sumi-soft)", marginTop: 4 }}>
                {p.practiceDate ? `実践開始日 ${String(p.practiceDate).substring(0, 10)}　` : ""}いいね {p.likes}
              </div>
            </li>
          ))}
        </ul>
      )}
      {data.isMe && (
        <>
          <h2 className="font-mincho" style={{ marginTop: 32 }}>保存した授業案</h2>
          {favorites.length === 0 ? <p>まだ保存した授業案はありません。共有ページの「保存」から追加できます。</p> : (
            <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 12 }}>
              {favorites.map((f: any) => (
                <li key={`${f.collection}:${f.recordId}`} style={{ border: "1px solid var(--keisen)", borderRadius: 12, padding: 14 }}>
                  <a href="/practice/share" style={{ fontWeight: "bold", fontSize: 17 }}>{f.title || "無題"}</a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <p style={{ marginTop: 24 }}><a href="/practice/share">共有実践記録へ戻る</a></p>
    </main>
  );
}

export default function TeacherPage() {
  return <Suspense fallback={<main style={{ padding: 24 }}>読み込み中…</main>}><TeacherInner /></Suspense>;
}

const badgeStyle: React.CSSProperties = {
  border: "1px solid var(--keisen)", borderRadius: 999, padding: "2px 10px",
  fontSize: 13, background: "var(--kinari, #FAF6EE)", fontWeight: "bold",
};

const badgeLockedStyle: React.CSSProperties = {
  border: "1px dashed var(--keisen)", borderRadius: 999, padding: "2px 10px",
  fontSize: 13, color: "var(--sumi-soft)", background: "transparent",
};
