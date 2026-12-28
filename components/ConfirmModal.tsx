"use client";

import React, { useCallback, useState } from "react";

/**
 * アプリ内の確認モーダル（window.confirm の置き換え）。
 * const { confirm, confirmModal } = useConfirm();
 * if (!(await confirm("削除しますか？"))) return;
 * …JSXのどこかに {confirmModal} を置く。
 */
export function useConfirm() {
  const [state, setState] = useState<{
    message: string;
    confirmLabel: string;
    resolve: (v: boolean) => void;
  } | null>(null);

  const confirm = useCallback((message: string, confirmLabel = "削除する") => {
    return new Promise<boolean>((resolve) => {
      setState({ message, confirmLabel, resolve });
    });
  }, []);

  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };

  const confirmModal = state ? (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(43,43,40,0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: 16,
      }}
      onClick={() => close(false)}
    >
      <div
        style={{
          background: "var(--paper, #FFFDF7)",
          color: "var(--sumi, #2B2B28)",
          borderRadius: 12,
          padding: "20px 20px 16px",
          maxWidth: 420,
          width: "100%",
          boxShadow: "0 8px 32px rgba(0,0,0,0.25)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <p style={{ margin: "0 0 16px", whiteSpace: "pre-wrap", lineHeight: 1.7 }}>
          {state.message}
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button
            type="button"
            onClick={() => close(false)}
            style={{
              minHeight: 44,
              padding: "10px 18px",
              borderRadius: 8,
              border: "1px solid var(--keisen, #D8CFBC)",
              background: "transparent",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            やめる
          </button>
          <button
            type="button"
            onClick={() => close(true)}
            style={{
              minHeight: 44,
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              background: "var(--shu, #C73E2E)",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {state.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return { confirm, confirmModal };
}
