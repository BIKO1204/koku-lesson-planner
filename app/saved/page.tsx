"use client";

import { useEffect, useState } from "react";

type Item = {
  collection: string;
  recordId: string;
  title: string;
  authorName?: string;
  isShared?: boolean;
  createdAt?: string;
};

type Notice = {
  id: string;
  type: "like" | "comment";
  title: string;
  actorName: string;
  createdAt: string;
  read: boolean;
};

const sectionStyle: React.CSSProperties = {
  background: "#FFFDF7",
  border: "1px solid var(--keisen)",
  borderRadius: 12,
  padding: 16,
  marginBottom: 20,
};

const itemStyle: React.CSSProperties = {
  display: "block",
  padding: "10px 4px",
  borderBottom: "1px solid var(--keisen)",
  fontSize: 16,
};

export default function SavedPage() {
  const [favorites, setFavorites] = useState<Item[]>([]);
  const [likes, setLikes] = useState<Item[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [a, n] = await Promise.all([
          fetch("/api/my-activity").then((r) => (r.ok ? r.json() : null)),
          fetch("/api/my-notifications").then((r) => (r.ok ? r.json() : null)),
        ]);
        if (a) {
          setFavorites(a.favorites ?? []);
          setLikes(a.likes ?? []);
        }
        if (n) setNotices(n.items ?? []);
      } finally {
        setLoaded(true);
      }
      // 開いたら既読にする
      fetch("/api/my-notifications", { method: "POST" }).catch(() => {});
    })();
  }, []);

  const renderItem = (it: Item, i: number) => (
    <a key={`${it.collection}-${it.recordId}-${i}`} href="/practice/share" style={itemStyle}>
      <strong>{it.title}</strong>
      {it.authorName ? (
        <span style={{ color: "var(--sumi)", fontSize: 13 }}>　{it.authorName}</span>
      ) : null}
      {!it.isShared ? (
        <span style={{ color: "var(--shu-dark)", fontSize: 13 }}>（現在は共有されていません）</span>
      ) : null}
    </a>
  );

  return (
    <main style={{ maxWidth: 880, margin: "0 auto", padding: "88px 16px 48px" }}>
      <h1 className="font-mincho" style={{ fontSize: 24, marginBottom: 16 }}>
        保存・いいね・お知らせ
      </h1>

      <section style={sectionStyle}>
        <h2 style={{ fontSize: 18, margin: "0 0 8px" }}>お知らせ</h2>
        {!loaded ? (
          <p>読み込んでいます…</p>
        ) : notices.length === 0 ? (
          <p style={{ fontSize: 14 }}>自分の実践記録へのコメントやいいねが付くと、ここに表示されます。</p>
        ) : (
          notices.map((n) => (
            <div key={n.id} style={itemStyle}>
              {n.type === "comment" ? "💬" : "👍"} {n.actorName}さんが「{n.title}」に
              {n.type === "comment" ? "コメント" : "いいね"}しました
              <span style={{ fontSize: 13, color: "var(--sumi)" }}>
                {"　"}
                {String(n.createdAt).slice(0, 10)}
              </span>
              {!n.read ? <span style={{ color: "var(--shu-dark)", fontSize: 13 }}>（新着）</span> : null}
            </div>
          ))
        )}
      </section>

      <section style={sectionStyle}>
        <h2 style={{ fontSize: 18, margin: "0 0 8px" }}>保存した実践記録</h2>
        {!loaded ? (
          <p>読み込んでいます…</p>
        ) : favorites.length === 0 ? (
          <p style={{ fontSize: 14 }}>共有版で「保存」を押した実践記録がここに並びます。</p>
        ) : (
          favorites.map(renderItem)
        )}
      </section>

      <section style={sectionStyle}>
        <h2 style={{ fontSize: 18, margin: "0 0 8px" }}>いいねした実践記録</h2>
        {!loaded ? (
          <p>読み込んでいます…</p>
        ) : likes.length === 0 ? (
          <p style={{ fontSize: 14 }}>共有版で「いいね」を押した実践記録がここに並びます。</p>
        ) : (
          likes.map(renderItem)
        )}
      </section>
    </main>
  );
}
