import { parseFlowBlocks, sortFlowBlocks } from "@/lib/flowOrder";

const HEAD_LABELS = new Set(["ねらい", "発問"]);

/**
 * 1時間分の流れを「ねらい・発問」と「それ以外」に分ける。
 * どちらか一方が無い場合は null（折りたたまず全文表示する）。
 */
export function splitFlowHead(
  text: unknown
): { head: string; rest: string } | null {
  const blocks = sortFlowBlocks(parseFlowBlocks(String(text ?? "")));
  const head: string[] = [];
  const rest: string[] = [];
  for (const b of blocks) {
    if (b.label && HEAD_LABELS.has(b.label.trim())) head.push(...b.lines);
    else rest.push(...b.lines);
  }
  if (head.length === 0 || rest.length === 0) return null;
  return { head: head.join("\n"), rest: rest.join("\n") };
}
