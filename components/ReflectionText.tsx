"use client";

import React from "react";

/**
 * 実践記録の振り返り表示。
 * 「◇」で区切られた箇条書きは、◇ごとに改行し、
 * 折り返し行の頭も揃うようインデントして表示する。
 * ◇が無い文章はそのまま（改行保持で）表示する。
 */
export function splitReflection(text: string): { bullets: string[]; lead: string } | null {
  if (!text || !text.includes("◇")) return null;
  const parts = text.split("◇");
  const lead = (parts[0] || "").trim();
  const bullets = parts
    .slice(1)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  if (bullets.length === 0) return null;
  return { lead, bullets };
}

export default function ReflectionText({ text }: { text: string }) {
  const parsed = splitReflection(text || "");
  if (!parsed) {
    return <span style={{ whiteSpace: "pre-wrap" }}>{text || "－"}</span>;
  }
  return (
    <span style={{ display: "block" }}>
      {parsed.lead && (
        <span style={{ display: "block", whiteSpace: "pre-wrap", marginBottom: 4 }}>
          {parsed.lead}
        </span>
      )}
      {parsed.bullets.map((b, i) => (
        <span
          key={i}
          style={{
            display: "block",
            paddingLeft: "1.2em",
            textIndent: "-1.2em",
            whiteSpace: "pre-wrap",
            marginBottom: 2,
          }}
        >
          ◇{b}
        </span>
      ))}
    </span>
  );
}

/** PDF用HTML文字列（escape済みテキストを受け取る） */
export function reflectionHtml(escapedText: string): string {
  if (!escapedText || !escapedText.includes("◇")) return escapedText || "－";
  const parts = escapedText.split("◇");
  const lead = (parts[0] || "").trim();
  const bullets = parts
    .slice(1)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  if (bullets.length === 0) return escapedText;
  const leadHtml = lead
    ? `<span style="display:block; margin-bottom:4px;">${lead}</span>`
    : "";
  const bulletsHtml = bullets
    .map(
      (b) =>
        `<span style="display:block; padding-left:1.2em; text-indent:-1.2em; margin-bottom:2px;">◇${b}</span>`
    )
    .join("");
  return leadHtml + bulletsHtml;
}
