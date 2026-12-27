"use client";

import React from "react";

/**
 * 箇条書きマーカー（◇・①②③・行頭の「・」「-」）で区切られた文章を、
 * 項目ごとに改行し、頭が縦に揃うようインデントして表示する共通部品。
 * マーカーが無い文章はそのまま（改行保持で）表示する。
 */

const MARKER_SPLIT = /(?=[◇①②③④⑤⑥⑦⑧⑨⑩])/;
const HAS_MARKER = /[◇①②③④⑤⑥⑦⑧⑨⑩]/;

export type BulletParts = { lead: string; items: string[] };

export function splitBullets(text: string): BulletParts | null {
  if (!text || !HAS_MARKER.test(text)) return null;
  // ①②③ が1つだけなら箇条書きとみなさない（◇は1つでも項目化する）
  const circled = (text.match(/[①②③④⑤⑥⑦⑧⑨⑩]/g) || []).length;
  if (!text.includes("◇") && circled < 2) return null;
  const parts = text.split(MARKER_SPLIT);
  const lead = (parts[0] || "").trim();
  const items = parts
    .slice(1)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  if (items.length === 0) return null;
  return { lead, items };
}

const itemStyle: React.CSSProperties = {
  display: "block",
  paddingLeft: "1.2em",
  textIndent: "-1.2em",
  whiteSpace: "pre-wrap",
  marginBottom: 2,
};

export default function BulletText({ text }: { text: string }) {
  const parsed = splitBullets(text || "");
  if (!parsed) {
    return <span style={{ whiteSpace: "pre-wrap" }}>{text}</span>;
  }
  return (
    <span style={{ display: "block" }}>
      {parsed.lead && (
        <span style={{ display: "block", whiteSpace: "pre-wrap", marginBottom: 4 }}>
          {parsed.lead}
        </span>
      )}
      {parsed.items.map((item, i) => (
        <span key={i} style={itemStyle}>
          {item}
        </span>
      ))}
    </span>
  );
}

/** PDF用HTML文字列（escape済みテキストを受け取る） */
export function bulletHtml(escapedText: string): string {
  const parsed = splitBullets(escapedText || "");
  if (!parsed) return escapedText;
  const leadHtml = parsed.lead
    ? `<span style="display:block; margin-bottom:4px;">${parsed.lead}</span>`
    : "";
  const itemsHtml = parsed.items
    .map(
      (item) =>
        `<span style="display:block; padding-left:1.2em; text-indent:-1.2em; margin-bottom:2px;">${item}</span>`
    )
    .join("");
  return leadHtml + itemsHtml;
}
