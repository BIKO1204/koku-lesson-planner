"use client";

import { useRef, useState } from "react";
import { EVALUATION_CASES } from "@/lib/evaluationCases";

type ResultLine = {
  case_id: string;
  output?: unknown;
  seconds?: number;
  model?: string;
  error?: string;
};

// 管理者専用: 生成品質の基準値測定（60ケースを順に生成しJSONLをダウンロード）
// 生成物は共有・履歴に保存しない。
export default function EvaluationPage() {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState("");
  const [summary, setSummary] = useState("");
  const stopRef = useRef(false);

  async function run() {
    if (running) return;
    if (!window.confirm("60ケースを生成します（費用見込み 数百円〜1,000円程度）。実行しますか？")) return;
    setRunning(true);
    setSummary("");
    stopRef.current = false;
    const out: ResultLine[] = [];
    let stopped = "";
    for (const c of EVALUATION_CASES) {
      if (stopRef.current) { stopped = "手動で停止"; break; }
      let done = false;
      for (let attempt = 0; attempt < 2 && !done; attempt++) {
        const t0 = performance.now();
        try {
          const res = await fetch("/api/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: c.prompt, hours: c.hours }),
          });
          const seconds = (performance.now() - t0) / 1000;
          if ([401, 402, 403].includes(res.status)) {
            stopped = `認証/請求エラー HTTP ${res.status}（${c.case_id}）で停止`;
            done = true;
            break;
          }
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          out.push({
            case_id: c.case_id,
            output: data,
            seconds,
            model: res.headers.get("x-openai-model-used") || "unknown",
          });
          done = true;
        } catch (e) {
          if (attempt === 1) {
            out.push({ case_id: c.case_id, error: e instanceof Error ? e.message : "error" });
          }
        }
      }
      setProgress(`${out.length} / ${EVALUATION_CASES.length}（${c.case_id}）`);
      if (stopped) break;
    }
    const blob = new Blob([out.map((o) => JSON.stringify(o)).join("\n") + "\n"], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "results-baseline-v1.jsonl";
    a.click();
    URL.revokeObjectURL(a.href);
    const ok = out.filter((o) => o.output).length;
    const ng = out.filter((o) => o.error).length;
    const model = out.find((o) => o.model)?.model ?? "unknown";
    setSummary(`完了: 成功 ${ok} / 失敗 ${ng} / モデル ${model}${stopped ? ` / ${stopped}` : ""}`);
    setRunning(false);
  }

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: 24, lineHeight: 1.8 }}>
      <h1 style={{ fontSize: 22 }}>生成品質の基準値測定</h1>
      <p>
        評価ケース60件（架空の教材のみ）を本番と同じ条件で1回ずつ生成し、
        結果を results-baseline-v1.jsonl としてダウンロードします。
        生成物は共有・履歴に保存されません。費用見込みは数百円〜1,000円程度です。
      </p>
      <button
        onClick={run}
        disabled={running}
        style={{
          padding: "12px 24px",
          fontSize: 16,
          fontWeight: 700,
          borderRadius: 8,
          border: "none",
          background: running ? "#999" : "#274156",
          color: "#FAF6EE",
          cursor: running ? "default" : "pointer",
          minHeight: 48,
        }}
      >
        {running ? "生成中…" : "60ケースを生成する"}
      </button>
      {running && (
        <button
          onClick={() => { stopRef.current = true; }}
          style={{ marginLeft: 12, padding: "12px 20px", fontSize: 16, borderRadius: 8, minHeight: 48 }}
        >
          停止
        </button>
      )}
      {progress && <p>進捗: {progress}</p>}
      {summary && <p style={{ fontWeight: 700 }}>{summary}</p>}
    </div>
  );
}
