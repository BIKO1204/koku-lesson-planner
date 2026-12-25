"use client";
import { useEffect, useState } from "react";
import { ANIMAL_ICONS } from "@/lib/animalIcons";

export default function RankingPage() {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<"posts" | "likes" | "count">("posts");
  useEffect(() => { fetch("/api/ranking").then((r) => r.json()).then(setData).catch(() => setData({})); }, []);
  const medal = (i: number) => (i === 0 ? "1位" : i === 1 ? "2位" : i === 2 ? "3位" : `${i + 1}位`);
  const rows = !data ? [] : tab === "posts" ? data.posts || [] : tab === "likes" ? data.teachersByLikes || [] : data.teachersByPosts || [];
  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: "88px 16px 40px" }}>
      <h1 className="font-mincho" style={{ fontSize: 28 }}>ランキング</h1>
      <p style={{ lineHeight: 1.8 }}>先生同士で学び合うための目安です。順位より、気になる授業案を見つける入口として使ってください。</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "16px 0" }}>
        {([["posts", "授業案・いいね順"], ["likes", "先生・いいね合計"], ["count", "先生・投稿数"]] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} aria-pressed={tab === key}
            style={{ minHeight: 44, padding: "0 16px", borderRadius: 999, fontWeight: "bold",
              border: "1px solid var(--keisen)", background: tab === key ? "var(--shu)" : "#fff",
              color: tab === key ? "#fff" : "inherit" }}>{label}</button>
        ))}
      </div>
      {!data ? <p>読み込み中…</p> : rows.length === 0 ? <p>まだデータがありません。</p> : (
        <ol style={{ listStyle: "none", padding: 0, display: "grid", gap: 10 }}>
          {rows.map((r: any, i: number) => (
            <li key={r.id + (r.collection || "")} style={{ display: "flex", alignItems: "center", gap: 14,
              border: "1px solid var(--keisen)", borderRadius: 14, padding: "14px 16px",
              background: i < 3 ? "var(--kinari, #FAF6EE)" : "#fff" }}>
              <span style={{ fontWeight: "bold", fontSize: i < 3 ? 20 : 16, minWidth: 52,
                color: i === 0 ? "var(--shu)" : "inherit" }}>{medal(i)}</span>
              {tab !== "posts" && <span aria-hidden style={{ fontSize: 30 }}>{ANIMAL_ICONS[r.icon]?.emoji || "🐱"}</span>}
              <span style={{ flex: 1 }}>
                {tab === "posts" ? (
                  <><a href="/practice/share" style={{ fontWeight: "bold", fontSize: 17 }}>{r.title}</a><br />
                  <a href={`/teacher?id=${r.teacherId}`} style={{ fontWeight: "bold" }}>🐱 {r.authorName}の紹介 ›</a></>
                ) : (
                  <a href={`/teacher?id=${r.id}`} style={{ fontWeight: "bold", fontSize: 17 }}>{r.name}の紹介 ›</a>
                )}
              </span>
              <span style={{ fontWeight: "bold", whiteSpace: "nowrap" }}>
                {tab === "count" ? `投稿 ${r.postCount}件` : `いいね ${tab === "posts" ? r.likes : r.likeTotal}`}
              </span>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
