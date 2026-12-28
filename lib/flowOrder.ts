// 授業の流れの項目順を全時間・全表示で揃えるための共通関数。
// 正規の順序: 【ねらい】→【発問】→【学習活動】（活動）→【予想される反応】→【支援】→【評価】
// ラベル付きブロック（後続のラベル無し行はそのブロックの続きとして一緒に移動）を
// 安定ソートする。未知のラベル・ラベル無しの文章は壊さず後ろに元の順序で残す。

export const FLOW_LABEL_ORDER = [
  "ねらい",
  "発問",
  "学習活動",
  "予想される反応",
  "支援",
  "評価",
] as const;

const LABEL_RANK: Record<string, number> = {
  "ねらい": 0,
  "発問": 1,
  "学習活動": 2,
  "活動": 2,
  "予想される反応": 3,
  "予想される子どもの反応": 3,
  "子どもの反応": 3,
  "反応": 3,
  "支援": 4,
  "手立て": 4,
  "評価": 5,
};

const KNOWN_LABELS = Object.keys(LABEL_RANK).join("|");
// 行頭の【ラベル】または「ラベル：」形式
const LABEL_LINE = new RegExp(`^【([^】]+)】|^(${KNOWN_LABELS})[：:]`);

function rankOf(label: string | null): number {
  if (label === null) return 7; // ラベル無しは一番後ろ
  return LABEL_RANK[label.trim()] ?? 6; // 未知ラベルは正規ラベルの後ろ
}

export type FlowBlock = { label: string | null; lines: string[] };

/** 1時間分の流れテキストをラベル付きブロックに分ける */
export function parseFlowBlocks(text: string): FlowBlock[] {
  // 【ねらい】…【発問】…のように1行に並んでいる場合はラベルの前で改行する
  const normalized = String(text ?? "").replace(
    new RegExp(`(?<!^|\\n)(【(?:${KNOWN_LABELS})】)`, "g"),
    "\n$1"
  );
  const blocks: FlowBlock[] = [];
  for (const raw of normalized.split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(LABEL_LINE);
    if (m) {
      blocks.push({ label: (m[1] ?? m[2]).trim(), lines: [line] });
    } else if (blocks.length > 0 && blocks[blocks.length - 1].label !== null) {
      // ラベル付きブロックの続きの行は一緒に移動する
      blocks[blocks.length - 1].lines.push(line);
    } else {
      blocks.push({ label: null, lines: [line] });
    }
  }
  return blocks;
}

/** ブロックを正規の順序に安定ソートする */
export function sortFlowBlocks(blocks: FlowBlock[]): FlowBlock[] {
  return blocks
    .map((block, index) => ({ block, index }))
    .sort((a, b) => rankOf(a.block.label) - rankOf(b.block.label) || a.index - b.index)
    .map(({ block }) => block);
}

/** 並べ替え済みの行配列（ラベル行レンダリング用） */
export function flowLinesInOrder(text: unknown): string[] {
  return sortFlowBlocks(parseFlowBlocks(String(text ?? ""))).flatMap((b) => b.lines);
}

/** 並べ替え済みテキスト（そのまま表示・PDF/印刷HTML用） */
export function reorderFlowText(text: unknown): string {
  return flowLinesInOrder(text).join("\n");
}

/** 「1時間目」「2時間目」…のキーから時数を取り出す（無ければ大きな数） */
export function hourNumberOf(key: string): number {
  const m = String(key).match(/(\d+)\s*時間目/) || String(key).match(/^(\d+)/);
  return m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
}

/** 授業の流れのエントリを時数順（1時間目→2時間目…）に並べる */
export function sortedHourEntries<T>(flow: Record<string, T>): [string, T][] {
  return Object.entries(flow).sort(
    (a, b) => hourNumberOf(a[0]) - hourNumberOf(b[0]) || a[0].localeCompare(b[0], "ja")
  );
}
