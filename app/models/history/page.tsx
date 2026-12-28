"use client";

import React, { useEffect, useMemo, useState, CSSProperties } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import {
  collection,
  query,
  orderBy,
  where,
  onSnapshot,
  deleteDoc,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import BulletText from "@/components/BulletText";
import { useConfirm } from "@/components/ConfirmModal";

/* =========================
 * 型
 * ======================= */
type EducationHistory = {
  id: string;
  modelId: string;
  updatedAt: any; // Firestore Timestamp | string | Date
  name: string;
  philosophy: string;
  evaluationFocus: string;
  languageFocus: string;
  childFocus: string;
  note?: string;
  creatorId: string;

  // ▼ ポートフォリオ拡張（タグは廃止）
  triggerType?: string;
  triggerText?: string;
  reason?: string;
  reflection?: string;
  portfolioUpdatedAt?: any;
};

type GroupedHistory = {
  modelId: string;
  modelName: string;
  histories: EducationHistory[];
};

/* =========================
 * 小コンポーネント
 * ======================= */
function FieldWithDiff({
  current,
  previous,
  label,
}: {
  current: string;
  previous?: string;
  label: string;
}) {
  const isChanged = previous === undefined || current.trim() !== (previous ?? "").trim();
  return (
    <p
      style={{
        backgroundColor: isChanged ? "var(--shu-tint)" : undefined,
        position: "relative",
        cursor: isChanged ? "help" : undefined,
        whiteSpace: "pre-wrap",
        marginBottom: 6,
        padding: isChanged ? "4px 8px" : undefined,
        borderRadius: isChanged ? 4 : undefined,
        transition: "background-color 0.3s ease",
      }}
      title={isChanged && previous ? `${label}（前回）: ${previous}` : undefined}
    >
      <strong>{label}：</strong> {current || "—"}
    </p>
  );
}

function TimelineItem({ date, children }: { date: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        marginBottom: 16,
        flexWrap: "wrap",
        gap: 12,
      }}
    >
      <time
        style={{
          width: 140,
          color: "var(--sumi-soft)",
          whiteSpace: "nowrap",
          flexShrink: 0,
          fontSize: 14,
          fontFamily: "var(--font-gothic)",
        }}
      >
        {date}
      </time>
      <div
        style={{
          marginLeft: 12,
          borderLeft: "4px solid var(--ai)",
          paddingLeft: 12,
          flexGrow: 1,
          backgroundColor: "#FFFDF7",
          borderRadius: 8,
          paddingTop: 12,
          paddingBottom: 12,
          boxShadow: "0 2px 8px rgba(25, 118, 210, 0.1)",
          fontSize: 15,
          fontFamily: "var(--font-gothic)",
          minWidth: 0,
          wordBreak: "break-word",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/* =========================
 * ユーティリティ
 * ======================= */
function formatDateTime(anyDate: any): string {
  const d: Date =
    typeof anyDate?.toDate === "function"
      ? anyDate.toDate()
      : typeof anyDate === "string"
      ? new Date(anyDate)
      : anyDate instanceof Date
      ? anyDate
      : new Date(NaN);
  if (isNaN(d.getTime())) return "—";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${yyyy}/${mm}/${dd} ${hh}:${min}`;
}

const TRIGGER_OPTIONS = [
  "授業での気づき",
  "児童の反応",
  "同僚・管理職からの助言",
  "研修・書籍・研究",
  "評価の結果から",
  "失敗からの学び",
  "その他",
] as const;

const sanitizeFilename = (name: string) =>
  (name || "教育観ポートフォリオ").trim().replace(/[\\\/:*?"<>|]+/g, "_").slice(0, 120);

/* =========================
 * PDF出力（html2pdf.js）
 * ======================= */
async function exportPdf(rootId: string, filename: string) {
  const el = document.getElementById(rootId);
  if (!el) {
    alert("PDF化する要素が見つかりませんでした。");
    return;
  }

  // クリック直後にメニュー等が開いているとレイアウトが崩れるので少し待つ
  await new Promise((r) => setTimeout(r, 80));

  let html2pdf: any;
  try {
    // distを参照しない（TS型問題回避＆Nextで安定）
    const m: any = await import("html2pdf.js");
    html2pdf = m.default ?? m;
  } catch (e) {
    console.error("html2pdf.js の読み込みに失敗:", e);
    alert("PDF機能の読み込みに失敗しました。");
    return;
  }

  // A4縦・余白控えめ・ページ分割
  const opt = {
    margin: [10, 10, 10, 10], // top,left,bottom,right (mm換算として扱われる)
    filename: `${sanitizeFilename(filename)}.pdf`,
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#FFFDF7",
      scrollY: 0,
    },
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    pagebreak: { mode: ["css", "legacy", "avoid-all"] },
  };

  try {
    // html2pdf().from(el).set(opt).save()
    await html2pdf().set(opt).from(el).save();
  } catch (e) {
    console.error("PDF生成エラー:", e);
    alert("PDFの生成に失敗しました。");
  }
}

/* =========================
 * ポートフォリオ編集（タグUIは削除）
 * ======================= */
function PortfolioEditor({
  data,
  onCancel,
  onSaved,
}: {
  data: EducationHistory;
  onCancel: () => void;
  onSaved: (updated: Partial<EducationHistory>) => void;
}) {
  const [triggerType, setTriggerType] = useState<string>(data.triggerType ?? "");
  const [triggerText, setTriggerText] = useState<string>(data.triggerText ?? "");
  const [reason, setReason] = useState<string>(data.reason ?? "");
  const [reflection, setReflection] = useState<string>(data.reflection ?? "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Firestore は undefined を受け付けないため、未入力項目は送らない
      const payload: Partial<EducationHistory> = {
        portfolioUpdatedAt: serverTimestamp(),
      };
      if (triggerType) payload.triggerType = triggerType;
      if (triggerText) payload.triggerText = triggerText;
      if (reason) payload.reason = reason;
      if (reflection) payload.reflection = reflection;
      await updateDoc(doc(getDb(), "educationModelsHistory", data.id), payload as any);
      onSaved(payload);
    } catch (e) {
      console.error(e);
      alert("保存に失敗しました。");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={editorWrapStyle}>
      <div style={editorRowStyle}>
        <label style={labelStyle}>きっかけ（分類）</label>
        <select value={triggerType} onChange={(e) => setTriggerType(e.target.value)} style={inputStyle}>
          <option value="">（未選択）</option>
          {TRIGGER_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div style={editorRowStyle}>
        <label style={labelStyle}>きっかけ（具体）</label>
        <input
          type="text"
          value={triggerText}
          onChange={(e) => setTriggerText(e.target.value)}
          placeholder="例）第2時のディスカッションで『根拠』が弱かった"
          style={inputStyle}
        />
      </div>

      <div style={editorRowStyle}>
        <label style={labelStyle}>理由・背景</label>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          placeholder="なぜその変更をしたのか、意図や根拠・背景を記録"
          style={textareaStyle}
        />
      </div>

      <div style={editorRowStyle}>
        <label style={labelStyle}>振り返りメモ</label>
        <textarea
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          rows={4}
          placeholder="次回に活かす視点や児童の変化、自分の学び"
          style={textareaStyle}
        />
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button disabled={saving} onClick={handleSave} style={{ ...buttonBaseStyle, backgroundColor: "var(--wakatake-dark)" }}>
          {saving ? "保存中..." : "保存"}
        </button>
        <button disabled={saving} onClick={onCancel} style={{ ...buttonBaseStyle, backgroundColor: "var(--sumi-soft)" }}>
          キャンセル
        </button>
      </div>
    </div>
  );
}

/* =========================
 * メイン
 * ======================= */
export default function GroupedHistoryPage() {
  const { confirm, confirmModal } = useConfirm();
  const { data: session } = useSession();
  const userId = session?.user?.email || "";
  const [groupedHistories, setGroupedHistories] = useState<GroupedHistory[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // フィルタ／検索（タグ関連は削除）
  const [qText, setQText] = useState("");
  const [filterTrigger, setFilterTrigger] = useState<string>("");

  // 展開状態を永続化
  useEffect(() => {
    const saved = localStorage.getItem("expandedIds");
    if (saved) {
      try {
        setExpandedIds(new Set(JSON.parse(saved)));
      } catch {}
    }
  }, []);
  useEffect(() => {
    localStorage.setItem("expandedIds", JSON.stringify(Array.from(expandedIds)));
  }, [expandedIds]);

  // Firestore購読
  useEffect(() => {
    if (!userId) {
      setGroupedHistories([]);
      return;
    }
    const colRef = collection(getDb(), "educationModelsHistory");
    const qy = query(colRef, where("creatorId", "==", userId), orderBy("updatedAt", "desc"));

    const unsub = onSnapshot(
      qy,
      (snapshot) => {
        const rows = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EducationHistory, "id">),
        })) as EducationHistory[];

        // モデルIDでグループ
        const map = new Map<string, GroupedHistory>();
        rows.forEach((h) => {
          if (!map.has(h.modelId)) {
            map.set(h.modelId, { modelId: h.modelId, modelName: h.name, histories: [] });
          }
          map.get(h.modelId)!.histories.push(h);
        });

        setGroupedHistories(Array.from(map.values()));
      },
      (e) => {
        console.error("Firestore購読エラー", e);
        setGroupedHistories([]);
      }
    );
    return () => unsub();
  }, [userId]);

  const toggleExpand = (modelId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(modelId) ? next.delete(modelId) : next.add(modelId);
      return next;
    });
  };

  const expandAll = () => setExpandedIds(new Set(groupedHistories.map((g) => g.modelId)));
  const collapseAll = () => setExpandedIds(new Set());

  const deleteHistory = async (id: string) => {
    if (!await confirm("この履歴を削除しますか？")) return;
    try {
      await deleteDoc(doc(getDb(), "educationModelsHistory", id));
      setGroupedHistories((prev) =>
        prev
          .map((g) => ({ ...g, histories: g.histories.filter((h) => h.id !== id) }))
          .filter((g) => g.histories.length > 0)
      );
      alert("削除しました");
    } catch (error) {
      console.error(error);
      alert("削除に失敗しました");
    }
  };

  // 全きっかけ（分類）候補を算出（フィルタUI用）
  const allTriggers = useMemo(() => {
    const set = new Set<string>();
    groupedHistories.forEach((g) => g.histories.forEach((h) => h.triggerType && set.add(h.triggerType)));
    return Array.from(set);
  }, [groupedHistories]);

  // フィルタリング＆検索
  function matchFilters(h: EducationHistory) {
    if (filterTrigger && h.triggerType !== filterTrigger) return false;
    if (qText.trim()) {
      const hay = [
        h.name,
        h.philosophy,
        h.evaluationFocus,
        h.languageFocus,
        h.childFocus,
        h.note ?? "",
        h.reason ?? "",
        h.reflection ?? "",
        h.triggerText ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(qText.trim().toLowerCase())) return false;
    }
    return true;
  }

  // モデルごとのサマリー（注釈つき）
  function renderModelSummary(historiesDesc: EducationHistory[]) {
    if (historiesDesc.length === 0) return null;
    const latest = historiesDesc[0];
    const oldest = historiesDesc[historiesDesc.length - 1];

    const changedFields: string[] = [];
    if (latest.philosophy !== oldest.philosophy) changedFields.push("教育観");
    if (latest.evaluationFocus !== oldest.evaluationFocus) changedFields.push("評価観点");
    if (latest.languageFocus !== oldest.languageFocus) changedFields.push("言語活動");
    if (latest.childFocus !== oldest.childFocus) changedFields.push("育てたい子どもの姿");

    return (
      <div style={summaryCardStyle}>
        <div style={{ fontWeight: "bold", marginBottom: 6 }}>サマリー（このモデル内の変化の要約）</div>
        <p style={{ margin: 0, fontSize: 14 }}>
          変化した領域：{changedFields.length ? changedFields.join("・") : "（大きな変化なし）"}
        </p>
      </div>
    );
  }

  return (
    <>
      {confirmModal}
      {/* ナビバー */}
      <nav style={navBarStyle}>
        <div
          style={hamburgerStyle}
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={menuOpen ? "メニューを閉じる" : "メニューを開く"}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && setMenuOpen((v) => !v)}
        >
          <span style={barStyle} />
          <span style={barStyle} />
          <span style={barStyle} />
        </div>
        <h1 className="font-mincho" style={navTitleStyle}>国語授業プランナー</h1>
      </nav>

      {/* メニューオーバーレイ */}
      <div
        style={{
          ...overlayStyle,
          opacity: menuOpen ? 1 : 0,
          visibility: menuOpen ? "visible" : "hidden",
        }}
        onClick={() => setMenuOpen(false)}
        aria-hidden={!menuOpen}
      />

      {/* メニュー */}
      <div
        style={{
          ...menuWrapperStyle,
          transform: menuOpen ? "translateX(0)" : "translateX(-100%)",
        }}
        aria-hidden={!menuOpen}
      >
        <button
          onClick={() => {
            setMenuOpen(false);
            signOut();
          }}
          style={logoutButtonStyle}
        >
          ログアウト
        </button>
        <div style={menuScrollStyle}>
          <Link href="/" style={navLinkStyle} onClick={() => setMenuOpen(false)}>
            ホーム
          </Link>
          <Link href="/plan" style={navLinkStyle} onClick={() => setMenuOpen(false)}>
            授業作成
          </Link>
          <Link href="/plan/history" style={navLinkStyle} onClick={() => setMenuOpen(false)}>
            計画履歴
          </Link>
          <Link href="/practice/history" style={navLinkStyle} onClick={() => setMenuOpen(false)}>
            実践履歴
          </Link>
          <Link href="/practice/share" style={navLinkStyle} onClick={() => setMenuOpen(false)}>
            共有版実践記録
          </Link>
          <Link href="/models/create" style={navLinkStyle} onClick={() => setMenuOpen(false)}>
            教育観作成
          </Link>
          <Link href="/models" style={navLinkStyle} onClick={() => setMenuOpen(false)}>
            教育観一覧
          </Link>
          <Link href="/models/history" style={navLinkStyle} onClick={() => setMenuOpen(false)}>
            教育観履歴
          </Link>
        </div>
      </div>

      {/* メイン */}
      <main style={mainStyle} id="portfolio-root">
        <h1 className="font-mincho" style={titleStyle}>教育観履歴（教育観ポートフォリオ）</h1>

        {/* ページの価値（説明） */}
        <details style={valueNoteStyle}>
          <summary style={{ cursor: "pointer", fontWeight: 700, minHeight: 44, display: "flex", alignItems: "center" }}>このページの説明（タップで開閉）</summary>
          <p style={{ margin: 0 }}>
            ここでは、あなたの<strong>教育観の変化</strong>をモデルごとに時系列で見渡し、変更の
            <strong>きっかけ・理由・振り返り</strong>まで一緒に残せます。
            <br />
            授業改善の根拠が整理され、同僚への共有や校内研修、評価資料づくりにもそのまま使える「成長の記録」です。
          </p>
          <p style={{ margin: "6px 0 0" }}>
            サマリー（このモデル内の変化の要約）は、<strong>どの領域が変わってきたか</strong>をひと目で確認するための短いまとめです。
          </p>
        </details>

        {/* フィルタ＆操作バー */}
        <section style={filterBarStyle}>
          <input
            type="text"
            placeholder="キーワード検索（本文・メモなど）"
            value={qText}
            onChange={(e) => setQText(e.target.value)}
            style={filterInputStyle}
          />

          <select value={filterTrigger} onChange={(e) => setFilterTrigger(e.target.value)} style={filterSelectStyle}>
            <option value="">きっかけ（すべて）</option>
            {allTriggers.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <div style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
            <button onClick={expandAll} style={{ ...buttonBaseStyle, backgroundColor: "var(--sumi-soft)" }} title="すべて展開">
              すべて展開
            </button>
            <button
              onClick={collapseAll}
              style={{ ...buttonBaseStyle, backgroundColor: "var(--keisen)" }}
              title="すべて折りたたみ"
            >
              すべて折りたたみ
            </button>
            <button
              onClick={() => exportPdf("portfolio-root", "教育観ポートフォリオ_全体")}
              style={{ ...buttonBaseStyle, backgroundColor: "var(--shu)" }}
              title="このページ全体をPDF保存"
            >
              全体PDF
            </button>
          </div>
        </section>

        {groupedHistories.length === 0 ? (
          <p style={emptyStyle}>まだ履歴がありません。</p>
        ) : (
          groupedHistories.map(({ modelId, modelName, histories }) => {
            // Firestoreからは新→旧なので、表示は「古い→新しい」の時系列に
            const historiesAsc = [...histories].reverse();

            // フィルタ適用（モデルごと）
            const filteredAsc = historiesAsc.filter((h) => matchFilters(h));
            if (filteredAsc.length === 0) return null;

            // サマリー用：新→旧の並び
            const desc = [...histories];

            const sectionId = `model-${modelId}`;

            return (
              <section key={modelId} style={groupSectionStyle} id={sectionId}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <button
                    onClick={() => toggleExpand(modelId)}
                    style={groupToggleBtnStyle}
                    aria-expanded={expandedIds.has(modelId)}
                    aria-controls={`section-${modelId}`}
                  >
                    {expandedIds.has(modelId) ? "▼" : "▶"} {modelName}（履歴 {histories.length} 件）
                  </button>

                  <button
                    onClick={() => exportPdf(sectionId, `教育観_${modelName}`)}
                    style={{ ...buttonBaseStyle, backgroundColor: "var(--shu)" }}
                    title="このモデルだけPDF保存"
                  >
                    モデルPDF
                  </button>
                </div>

                {/* モデルサマリー */}
                <div style={{ marginTop: 8 }}>{renderModelSummary(desc)}</div>

                {expandedIds.has(modelId) && (
                  <div id={`section-${modelId}`} style={historyListStyle}>
                    {filteredAsc.map((h, i) => {
                      const prev = i > 0 ? filteredAsc[i - 1] : undefined;
                      const isEditing = editingId === h.id;

                      return (
                        <TimelineItem key={h.id} date={formatDateTime(h.updatedAt)}>
                          <h2 className="font-mincho" style={cardTitleStyle}>{h.name}</h2>

                          {/* 変化点（差分ハイライト） */}
                          <FieldWithDiff current={h.philosophy} previous={prev?.philosophy} label="教育観" />
                          <FieldWithDiff current={h.evaluationFocus} previous={prev?.evaluationFocus} label="評価観点" />
                          <FieldWithDiff current={h.languageFocus} previous={prev?.languageFocus} label="言語活動" />
                          <FieldWithDiff current={h.childFocus} previous={prev?.childFocus} label="育てたい子どもの姿" />

                          {/* ポートフォリオ領域 */}
                          {!isEditing ? (
                            <div style={portfolioViewStyle}>
                              <p style={rowP}>
                                <strong>きっかけ：</strong>
                                {h.triggerType || "—"}
                                {h.triggerText ? `｜${h.triggerText}` : ""}
                              </p>
                              <p style={rowP}>
                                <strong>理由・背景：</strong>
                                <BulletText text={h.reason || "—"} />
                              </p>
                              <p style={rowP}>
                                <strong>振り返りメモ：</strong>
                                <BulletText text={h.reflection || "—"} />
                              </p>

                              <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                                <button
                                  onClick={() => setEditingId(h.id)}
                                  style={{ ...buttonBaseStyle, backgroundColor: "var(--ai)" }}
                                >
                                  追記・編集
                                </button>
                                <button
                                  onClick={() => deleteHistory(h.id)}
                                  style={{ ...buttonBaseStyle, backgroundColor: "var(--shu)" }}
                                >
                                  削除
                                </button>
                              </div>
                            </div>
                          ) : (
                            <PortfolioEditor
                              data={h}
                              onCancel={() => setEditingId(null)}
                              onSaved={(updated) => {
                                setGroupedHistories((prev) =>
                                  prev.map((g) =>
                                    g.modelId !== h.modelId
                                      ? g
                                      : {
                                          ...g,
                                          histories: g.histories.map((x) => (x.id === h.id ? { ...x, ...updated } : x)),
                                        }
                                  )
                                );
                                setEditingId(null);
                              }}
                            />
                          )}
                        </TimelineItem>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })
        )}
      </main>
    </>
  );
}

/* =========================
 * スタイル
 * ======================= */

const navBarStyle: CSSProperties = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100%",
  height: 56,
  backgroundColor: "var(--ai)",
  display: "flex",
  alignItems: "center",
  padding: "0 1rem",
  zIndex: 1000,
};

const hamburgerStyle: CSSProperties = {
  cursor: "pointer",
  width: 30,
  height: 22,
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
};

const barStyle: CSSProperties = {
  height: 4,
  backgroundColor: "var(--paper)",
  borderRadius: 2,
};

const navTitleStyle: CSSProperties = {
  color: "var(--kinari)",
  marginLeft: 16,
  fontSize: "1.25rem",
  userSelect: "none",
};

const menuWrapperStyle: CSSProperties = {
  position: "fixed",
  top: 56,
  left: 0,
  width: "80vw",
  maxWidth: 280,
  height: "calc(100vh - 56px)",
  backgroundColor: "#FFFDF7",
  boxShadow: "2px 0 5px rgba(0,0,0,0.3)",
  transition: "transform 0.3s ease",
  zIndex: 999,
  display: "flex",
  flexDirection: "column",
};

const menuScrollStyle: CSSProperties = {
  padding: "1rem",
  paddingBottom: 80,
  overflowY: "auto",
  flexGrow: 1,
};

const logoutButtonStyle: CSSProperties = {
  margin: "1rem",
  padding: "0.75rem 1rem",
  backgroundColor: "var(--shu)",
  color: "var(--kinari)",
  fontWeight: "bold",
  borderRadius: 6,
  border: "none",
  cursor: "pointer",
  zIndex: 1000,
};

const overlayStyle: CSSProperties = {
  position: "fixed",
  top: 56,
  left: 0,
  width: "100vw",
  height: "100vh",
  backgroundColor: "rgba(0,0,0,0.3)",
  transition: "opacity 0.3s ease",
  zIndex: 998,
};

const navLinkStyle: CSSProperties = {
  display: "block",
  padding: "0.75rem 1rem",
  backgroundColor: "var(--ai)",
  color: "var(--kinari)",
  fontWeight: "bold",
  borderRadius: 6,
  textDecoration: "none",
  marginBottom: "0.5rem",
  fontSize: "1rem",
};

const mainStyle: CSSProperties = {
  padding: "1.5rem 1rem",
  maxWidth: 900,
  margin: "0 auto",
  fontFamily: "var(--font-gothic)",
  paddingTop: 80,
  boxSizing: "border-box",
};

const titleStyle: CSSProperties = {
  fontSize: "1.8rem",
  marginBottom: "0.75rem",
  textAlign: "center",
  userSelect: "none",
};

const valueNoteStyle: CSSProperties = {
  background: "var(--shu-tint)",
  border: "1px solid var(--shu-tint)",
  borderRadius: 8,
  padding: 10,
  color: "var(--sumi-soft)",
  marginBottom: 12,
  lineHeight: 1.6,
  fontSize: 14,
};

const emptyStyle: CSSProperties = {
  padding: "1.5rem",
  textAlign: "center",
  color: "var(--sumi-soft)",
  fontSize: "1.1rem",
};

const filterBarStyle: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
  alignItems: "center",
  margin: "0 0 16px",
  background: "var(--kinari)",
  border: "1px solid var(--keisen)",
  borderRadius: 8,
  padding: 8,
};

const filterInputStyle: CSSProperties = {
  flex: "1 1 240px",
  minWidth: 220,
  padding: "8px 10px",
  borderRadius: 6,
  border: "1px solid var(--keisen)",
  outline: "none",
};

const filterSelectStyle: CSSProperties = {
  flex: "0 0 auto",
  minWidth: 160,
  padding: "8px 10px",
  borderRadius: 6,
  border: "1px solid var(--keisen)",
  outline: "none",
  background: "var(--paper)",
};

const groupSectionStyle: CSSProperties = {
  marginBottom: "2rem",
};

const groupToggleBtnStyle: CSSProperties = {
  cursor: "pointer",
  textAlign: "left",
  padding: "0.75rem 1rem",
  fontSize: "1.05rem",
  fontWeight: "bold",
  backgroundColor: "var(--ai-tint)",
  border: "none",
  borderRadius: 6,
  boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
  userSelect: "none",
};

const historyListStyle: CSSProperties = {
  marginTop: "1rem",
};

const cardTitleStyle: CSSProperties = {
  fontSize: "1.2rem",
  margin: "0 0 0.5rem",
  wordBreak: "break-word",
};

const portfolioViewStyle: CSSProperties = {
  background: "var(--paper)",
  border: "1px solid var(--keisen)",
  borderRadius: 8,
  padding: 10,
  marginTop: 6,
};

const rowP: CSSProperties = {
  margin: "4px 0",
};

const editorWrapStyle: CSSProperties = {
  background: "var(--paper)",
  border: "1px solid var(--keisen)",
  borderRadius: 8,
  padding: 12,
  marginTop: 8,
};

const editorRowStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
  marginBottom: 8,
};

const labelStyle: CSSProperties = {
  fontSize: 13,
  color: "var(--sumi-soft)",
};

const inputStyle: CSSProperties = {
  padding: "8px 10px",
  borderRadius: 6,
  border: "1px solid var(--keisen)",
  outline: "none",
} as CSSProperties;

const textareaStyle: CSSProperties = {
  padding: "8px 10px",
  borderRadius: 6,
  border: "1px solid var(--keisen)",
  outline: "none",
  resize: "vertical",
} as CSSProperties;

const buttonBaseStyle: CSSProperties = {
  padding: "8px 12px",
  fontSize: "0.9rem",
  borderRadius: 6,
  cursor: "pointer",
  border: "none",
  color: "var(--kinari)",
};

const summaryCardStyle: CSSProperties = {
  background: "var(--kinari)",
  border: "1px solid var(--keisen)",
  borderRadius: 8,
  padding: 10,
  fontSize: 14,
};
