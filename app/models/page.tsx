"use client";

import React, { useState, useEffect, useRef, CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import html2pdf from "html2pdf.js";
import BulletText from "@/components/BulletText";

/* =========================
 * 型
 * ======================= */
type EducationModel = {
  id: string;
  name: string;
  philosophy: string;
  evaluationFocus: string;
  languageFocus: string;
  childFocus: string;
  updatedAt: string;
  creatorId: string;
  creatorName: string;
  // 共有フラグ（未設定は共有中とみなす）
  isShared?: boolean;
};

export default function EducationModelsPage() {
  const router = useRouter();
  const { data: session } = useSession();

  const userId = session?.user?.email || "";

  const [models, setModels] = useState<EducationModel[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    philosophy: "",
    evaluationFocus: "",
    languageFocus: "",
    childFocus: "",
    creatorName: "",
  });
  const [sortOrder, setSortOrder] = useState<"newest" | "nameAsc">("newest");
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");

  const [windowWidth, setWindowWidth] = useState<number>(
    typeof window !== "undefined" ? window.innerWidth : 1000
  );

  // PDF用 refs
  const pdfRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // リサイズ監視
  useEffect(() => {
    function handleResize() {
      setWindowWidth(window.innerWidth);
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  /* =========================
   * 新着検知/通知関連（UIからの許可ボタンは削除）
   * ======================= */
  const LAST_SEEN_KEY = "eduModels:lastSeen";

  const [lastSeen, setLastSeen] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    const v = localStorage.getItem(LAST_SEEN_KEY);
    return v ? parseInt(v, 10) : 0;
  });
  const [newCount, setNewCount] = useState(0);
  const [showNewBanner, setShowNewBanner] = useState(false);
  const [onlyNew, setOnlyNew] = useState(false);

  const isNewItem = (m: EducationModel) => {
    const t = Date.parse(m.updatedAt || "");
    return !Number.isNaN(t) && t > lastSeen;
  };

  const markAllRead = () => {
    const now = Date.now();
    setLastSeen(now);
    if (typeof window !== "undefined") {
      localStorage.setItem(LAST_SEEN_KEY, String(now));
    }
    setNewCount(0);
    setShowNewBanner(false);
  };

  // 一覧取得（共有=true か、自分のモデルは常に表示）＋ 新着カウント／通知（許可済みのみ）
  useEffect(() => {
    const colRef = collection(getDb(), "educationModels");
    // 未共有の他人のモデルがあると全体が権限エラーになるため、
    // 共有ONと自分のものを分けて取得して統合する
    let sharedModels: EducationModel[] = [];
    let ownModels: EducationModel[] = [];
    const applyMerged = () => {
      const byId = new Map<string, EducationModel>();
      [...sharedModels, ...ownModels].forEach((m) => byId.set(m.id, m));
      const raw = [...byId.values()].sort((a, b) =>
        sortOrder === "newest"
          ? String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))
          : String(a.name || "").localeCompare(String(b.name || ""), "ja")
      );

      // 共有ON(isShared===true)のものと自分のものだけ表示。未設定は非共有扱い
      const list = raw.filter((m) => m.isShared === true || m.creatorId === userId);
      setModels(list);

      // 新着件数（最終既読以降）
      const newly = list.filter(isNewItem);
      setNewCount(newly.length);
      setShowNewBanner(newly.length > 0);

      // 通知（ブラウザが既に許可している場合のみ）
      if (
        newly.length > 0 &&
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        try {
          const title = `教育観モデルに新着 ${newly.length}件`;
          const body = newly[0]?.name ? `${newly[0].name} ほか` : "";
          new Notification(title, { body });
        } catch {}
      }
    };

    const toModels = (snapshot: any): EducationModel[] =>
      snapshot.docs.map((d: any) => ({
        id: d.id,
        ...(d.data() as Omit<EducationModel, "id">),
      })) as EducationModel[];

    const unsubShared = onSnapshot(
      query(colRef, where("isShared", "==", true)),
      (snapshot) => {
        sharedModels = toModels(snapshot);
        applyMerged();
      }
    );
    const unsubOwn = userId
      ? onSnapshot(query(colRef, where("creatorId", "==", userId)), (snapshot) => {
          ownModels = toModels(snapshot);
          applyMerged();
        })
      : () => {};

    return () => {
      unsubShared();
      unsubOwn();
    };
  }, [sortOrder, userId, lastSeen]);

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const startEdit = (m: EducationModel) => {
    if (m.creatorId !== userId) {
      alert("編集は作成者本人のみ可能です");
      return;
    }
    setEditId(m.id);
    setForm({
      name: m.name,
      philosophy: m.philosophy,
      evaluationFocus: m.evaluationFocus,
      languageFocus: m.languageFocus,
      childFocus: m.childFocus,
      creatorName: m.creatorName,
    });
    setError("");
    setMenuOpen(false);
  };

  const cancelEdit = () => {
    setEditId(null);
    setForm({
      name: "",
      philosophy: "",
      evaluationFocus: "",
      languageFocus: "",
      childFocus: "",
      creatorName: "",
    });
    setError("");
  };

  const saveModel = async () => {
    if (
      !form.name.trim() ||
      !form.philosophy.trim() ||
      !form.evaluationFocus.trim() ||
      !form.languageFocus.trim() ||
      !form.childFocus.trim() ||
      !form.creatorName.trim()
    ) {
      setError("必須項目をすべて入力してください。");
      return false;
    }
    if (!userId) {
      setError("ログイン状態が不明です。再ログインしてください。");
      return false;
    }

    const now = new Date().toISOString();

    try {
      let newModel: EducationModel;

      if (editId) {
        const target = models.find((m) => m.id === editId);
        if (!target || target.creatorId !== userId) {
          alert("編集は作成者本人のみ可能です");
          return false;
        }
        const docRef = doc(getDb(), "educationModels", editId);
        await updateDoc(docRef, {
          name: form.name.trim(),
          philosophy: form.philosophy.trim(),
          evaluationFocus: form.evaluationFocus.trim(),
          languageFocus: form.languageFocus.trim(),
          childFocus: form.childFocus.trim(),
          creatorName: form.creatorName.trim(),
          creatorId: userId,
          // 作成画面経由の旧データには isShared が無い場合がある。
          // 更新時に補わないとルール側の必須チェックで保存が弾かれるため、明示する。
          isShared: target.isShared ?? false,
          updatedAt: now,
        });

        await addDoc(collection(getDb(), "educationModelsHistory"), {
          modelId: editId,
          name: form.name.trim(),
          philosophy: form.philosophy.trim(),
          evaluationFocus: form.evaluationFocus.trim(),
          languageFocus: form.languageFocus.trim(),
          childFocus: form.childFocus.trim(),
          creatorName: form.creatorName.trim(),
          creatorId: userId,
          updatedAt: now,
          note: "編集",
        });

        newModel = {
          id: editId,
          name: form.name.trim(),
          philosophy: form.philosophy.trim(),
          evaluationFocus: form.evaluationFocus.trim(),
          languageFocus: form.languageFocus.trim(),
          childFocus: form.childFocus.trim(),
          creatorName: form.creatorName.trim(),
          creatorId: userId,
          updatedAt: now,
          isShared: target.isShared,
        };
      } else {
        const colRef = collection(getDb(), "educationModels");
        const docRef = await addDoc(colRef, {
          name: form.name.trim(),
          philosophy: form.philosophy.trim(),
          evaluationFocus: form.evaluationFocus.trim(),
          languageFocus: form.languageFocus.trim(),
          childFocus: form.childFocus.trim(),
          creatorName: form.creatorName.trim(),
          creatorId: userId,
          updatedAt: now,
          isShared: false,
        });

        await addDoc(collection(getDb(), "educationModelsHistory"), {
          modelId: docRef.id,
          name: form.name.trim(),
          philosophy: form.philosophy.trim(),
          evaluationFocus: form.evaluationFocus.trim(),
          languageFocus: form.languageFocus.trim(),
          childFocus: form.childFocus.trim(),
          creatorName: form.creatorName.trim(),
          creatorId: userId,
          updatedAt: now,
          note: "新規作成",
        });

        newModel = {
          id: docRef.id,
          name: form.name.trim(),
          philosophy: form.philosophy.trim(),
          evaluationFocus: form.evaluationFocus.trim(),
          languageFocus: form.languageFocus.trim(),
          childFocus: form.childFocus.trim(),
          creatorName: form.creatorName.trim(),
          creatorId: userId,
          updatedAt: now,
          isShared: false,
        };
      }

      const updated = editId
        ? models.map((m) => (m.id === editId ? newModel : m))
        : [newModel, ...models];

      setModels(updated);
      cancelEdit();
      setError("");
      setMenuOpen(false);

      if (editId) {
        router.push("/models/history");
      }
      return true;
    } catch (e) {
      console.error("Firestore保存エラー", e);
      setError(`保存に失敗しました。（${(e as any)?.code || "不明なエラー"}）`);
      return false;
    }
  };

  // 共有ON/OFF切り替え（削除の代わり）
  const toggleShare = async (m: EducationModel) => {
    if (m.creatorId !== userId) {
      alert("変更は作成者本人のみ可能です");
      return;
    }
    const now = new Date().toISOString();
    const currentShared = m.isShared === true; // 未設定は非共有扱い
    const next = !currentShared;

    try {
      await updateDoc(doc(getDb(), "educationModels", m.id), {
        isShared: next,
        updatedAt: now,
      });

      setModels((prev) =>
        prev.map((x) => (x.id === m.id ? { ...x, isShared: next, updatedAt: now } : x))
      );
    } catch (e) {
      console.error(e);
      alert("共有設定の更新に失敗しました。");
    }
  };

  const handlePdfSave = async (id: string) => {
    const element = pdfRefs.current.get(id);
    if (!element) return alert("PDF生成対象が見つかりません。");
    const model = models.find((m) => m.id === id);
    if (!model) return alert("モデル情報が見つかりません。");

    const original = element.style.cssText;

    element.style.position = "static";
    element.style.left = "auto";
    element.style.width = "210mm";
    element.style.maxWidth = "100%";
    element.style.padding = "20mm 15mm";
    element.style.backgroundColor = "#FFFDF7";
    element.style.color = "var(--sumi)";
    element.style.fontFamily = "'Yu Gothic','游ゴシック','Noto Sans JP',sans-serif";
    element.style.fontSize = "14px";
    element.style.lineHeight = "1.7";
    element.style.boxSizing = "border-box";
    element.style.wordBreak = "break-word";
    element.style.whiteSpace = "pre-wrap";

    const sanitize = (s: string) => s.replace(/[\\/:"*?<>|]+/g, "_");
    const filename = `教育観モデル_${sanitize(model.name)}_${sanitize(model.creatorName)}.pdf`;

    try {
      await html2pdf()
        .from(element)
        .set({
          margin: 15,
          filename,
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          pagebreak: { mode: ["css", "legacy", "avoid-all"] },
        })
        .save();
    } catch (e) {
      console.error(e);
      alert("PDFの生成に失敗しました。");
    } finally {
      element.style.cssText = original;
    }
  };

  /* =========================
   * スタイル（ページ固有）
   * ======================= */
  const isMobile = windowWidth < 480;

  const mainStyle: React.CSSProperties = {
    padding: isMobile ? "72px 12px 12px" : "72px 24px 24px",
    maxWidth: 900,
    margin: "0 auto",
    fontFamily: "var(--font-gothic)",
    boxSizing: "border-box",
  };

  const titleStyle: React.CSSProperties = {
    fontSize: isMobile ? "1.6rem" : "1.8rem",
    marginBottom: 10,
    textAlign: "center",
    userSelect: "none",
  };

  const valueNoteStyle: React.CSSProperties = {
    background: "var(--shu-tint)",
    border: "1px solid var(--shu-tint)",
    borderRadius: 8,
    padding: 10,
    color: "var(--sumi-soft)",
    marginBottom: 12,
    lineHeight: 1.6,
    fontSize: 14,
  };

  const controlRowStyle: React.CSSProperties = {
    display: "flex",
    gap: 8,
    alignItems: "center",
    marginBottom: 16,
    flexWrap: "wrap",
  };

  const selectStyle: React.CSSProperties = {
    padding: "8px 10px",
    borderRadius: 6,
    border: "1px solid var(--keisen)",
    outline: "none",
    background: "var(--paper)",
  };

  const cardStyle: React.CSSProperties = {
    border: "1px solid var(--keisen)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    backgroundColor: "var(--paper)",
    boxShadow: "0 2px 6px rgba(25,118,210,0.08)",
    position: "relative",
  };

  const buttonBase: React.CSSProperties = {
    backgroundColor: "var(--ai)",
    color: "var(--kinari)",
    padding: isMobile ? "10px 16px" : "8px 14px",
    border: "none",
    borderRadius: 6,
    cursor: "pointer",
    fontWeight: 600,
    fontSize: isMobile ? "1.05rem" : "0.95rem",
  };

  const statusChip: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "2px 8px",
    borderRadius: 999,
    border: "1px solid var(--keisen)",
    background: "var(--kinari)",
    color: "var(--ai)",
    fontSize: 12,
    marginLeft: 8,
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: isMobile ? 10 : 8,
    marginBottom: 12,
    fontSize: isMobile ? "1.05rem" : "1rem",
    borderRadius: 6,
    border: "1px solid var(--keisen)",
    boxSizing: "border-box",
  };

  /* ===== 新着UIスタイル（重複定義しない） ===== */
  const newBannerStyle: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 10,
    padding: "6px 10px",
    borderRadius: 999,
    background: "var(--wakatake-tint)",
    border: "1px solid var(--wakatake-tint)",
    color: "#1B5E20",
    fontWeight: 700,
  };
  const bannerBtnStyle: React.CSSProperties = {
    background: "var(--wakatake-dark)",
    color: "var(--kinari)",
    border: "none",
    borderRadius: 6,
    padding: "6px 10px",
    cursor: "pointer",
    fontWeight: 700,
  };
  const chipToggleStyle: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "4px 8px",
    borderRadius: 999,
    border: "1px solid var(--keisen)",
    background: "var(--kinari)",
    color: "var(--ai)",
    fontSize: 12,
  };
  const newChip: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    marginLeft: 8,
    padding: "2px 8px",
    borderRadius: 999,
    background: "var(--shu-tint)",
    border: "1px solid var(--shu-tint)",
    color: "var(--shu)",
    fontSize: 11,
    fontWeight: 800,
  };

  /* =========================
   * UI
   * ======================= */
  const visibleModels = onlyNew ? models.filter(isNewItem) : models;

  return (
    <>
      {/* ナビバー（教育観履歴と完全一致） */}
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

      {/* メニューオーバーレイ（教育観履歴と完全一致） */}
      <div
        style={{
          ...overlayStyle,
          opacity: menuOpen ? 1 : 0,
          visibility: menuOpen ? "visible" : "hidden",
        }}
        onClick={() => setMenuOpen(false)}
        aria-hidden={!menuOpen}
      />

      {/* メニュー（教育観履歴と完全一致） */}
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
          <button style={navLinkStyle} onClick={() => { setMenuOpen(false); router.push("/"); }}>
            ホーム
          </button>
          <button style={navLinkStyle} onClick={() => { setMenuOpen(false); router.push("/plan"); }}>
            授業作成
          </button>
          <button style={navLinkStyle} onClick={() => { setMenuOpen(false); router.push("/plan/history"); }}>
            計画履歴
          </button>
          <button style={navLinkStyle} onClick={() => { setMenuOpen(false); router.push("/practice/history"); }}>
            実践履歴
          </button>
          <button style={navLinkStyle} onClick={() => { setMenuOpen(false); router.push("/practice/share"); }}>
            共有版実践記録
          </button>
          <button style={navLinkStyle} onClick={() => { setMenuOpen(false); router.push("/models/create"); }}>
            教育観作成
          </button>
          <button style={navLinkStyle} onClick={() => { setMenuOpen(false); router.push("/models"); }}>
            教育観一覧
          </button>
          <button style={navLinkStyle} onClick={() => { setMenuOpen(false); router.push("/models/history"); }}>
            教育観履歴
          </button>
        </div>
      </div>

      {/* メイン */}
      <main style={mainStyle}>
        <h1 className="font-mincho" style={titleStyle}>教育観一覧（参照ページ）</h1>

        {/* ページの意義（注釈） */}
        <details style={valueNoteStyle}>
          <summary style={{ cursor: "pointer", fontWeight: 700, minHeight: 44, display: "flex", alignItems: "center" }}>このページの説明（タップで開閉）</summary>
          <p style={{ margin: 0 }}>
            ここは<strong>教育観モデルを参照</strong>するページです。授業案作成では、ここで選んだ
            <strong>ベースとなる教育観</strong>からスタートできます。
          </p>
          <ul style={{ margin: "8px 0 0 1.2em" }}>
            <li style={{ margin: "4px 0" }}>
              できれば<strong>他の方と同じモデル名</strong>で、あなたの思いや考えを共有してください。
              同名のデータが集まるほど、比較・分析や将来の検索・生成（RAG など）に活かせます。
            </li>
            <li style={{ margin: "4px 0" }}>
              個人情報や<strong>特定の児童名</strong>は記載しないでください。
            </li>
            <li style={{ margin: "4px 0" }}>
              「共有から外す」は<strong>削除ではありません</strong>（データは残り、作成者は引き続き利用できます）。
              後で「共有にする」を押せば再公開できます。
            </li>
          </ul>
        </details>

        {/* 並び替え */}
        <div style={controlRowStyle}>
          <label>
            並び替え：
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as any)}
              style={{ ...selectStyle, marginLeft: 8 }}
            >
              <option value="newest">新着順</option>
              <option value="nameAsc">名前順</option>
            </select>
          </label>
        </div>

        {/* 新着操作（通知許可ボタンは無し） */}
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
          {showNewBanner && (
            <div style={newBannerStyle}>
              <span>新着 {newCount} 件</span>
              <button onClick={markAllRead} style={bannerBtnStyle}>
                すべて既読にする
              </button>
            </div>
          )}

          <label style={chipToggleStyle}>
            <input
              type="checkbox"
              checked={onlyNew}
              onChange={(e) => setOnlyNew(e.target.checked)}
              style={{ marginRight: 6 }}
            />
            新着のみ
          </label>
        </div>

        {/* エラー */}
        {error && (
          <p style={{ color: "var(--shu)", marginBottom: 12, fontWeight: 700 }}>{error}</p>
        )}

        {/* 一覧 */}
        {visibleModels.length === 0 ? (
          <p style={{ color: "var(--sumi-soft)" }}>{onlyNew ? "新着はありません。" : "表示できるモデルがありません。"}</p>
        ) : (
          visibleModels.map((m) => {
            const shared = m.isShared === true; // 未設定は非共有
            return (
              <div key={m.id} style={cardStyle}>
                <h3 style={{ marginTop: 0, fontSize: isMobile ? 18 : 20 }}>
                  {m.name}
                  <span style={statusChip} title={shared ? "共有中" : "非公開"}>
                    {shared ? "公開中" : "非公開"}
                  </span>
                  {isNewItem(m) && <span style={newChip}>NEW</span>}
                </h3>

                <p><strong>作成者：</strong> {m.creatorName}</p>
                <p><strong>教育観：</strong> {m.philosophy}</p>
                <p><strong>評価観点：</strong> {m.evaluationFocus}</p>
                <p><strong>言語活動：</strong> {m.languageFocus}</p>
                <p><strong>育てたい子どもの姿：</strong> {m.childFocus}</p>
                <p style={{ fontSize: 12, color: "var(--sumi-soft)" }}>
                  更新日時：{new Date(m.updatedAt).toLocaleString()}
                </p>

                {/* PDF保存用（非表示DOM） */}
                <div
                  ref={(el) => {
                    if (el) pdfRefs.current.set(m.id, el);
                    else pdfRefs.current.delete(m.id);
                  }}
                  style={{
                    position: "absolute",
                    left: "-9999px",
                    width: "210mm",
                    maxWidth: "100%",
                    padding: "20mm 15mm",
                    backgroundColor: "var(--paper)",
                    color: "var(--sumi)",
                    fontFamily: "var(--font-gothic)",
                    fontSize: 14,
                    lineHeight: 1.7,
                    boxSizing: "border-box",
                    wordBreak: "break-word",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  <h1
                    style={{
                      fontSize: 28,
                      fontWeight: "bold",
                      marginBottom: 24,
                      borderBottom: "2px solid var(--ai)",
                      paddingBottom: 8,
                      color: "var(--ai)",
                    }}
                  >
                    {m.name}
                  </h1>
                  <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: "var(--sumi-soft)" }}>
                    作成者：{m.creatorName}
                  </p>
                  <section style={{ marginBottom: 24 }}>
                    <h2 className="font-mincho" style={pdfH2}>教育観</h2>
                    <div><BulletText text={m.philosophy || ""} /></div>
                  </section>
                  <section style={{ marginBottom: 24 }}>
                    <h2 className="font-mincho" style={pdfH2}>評価観点の重視点</h2>
                    <div><BulletText text={m.evaluationFocus || ""} /></div>
                  </section>
                  <section style={{ marginBottom: 24 }}>
                    <h2 className="font-mincho" style={pdfH2}>言語活動の重視点</h2>
                    <div><BulletText text={m.languageFocus || ""} /></div>
                  </section>
                  <section style={{ marginBottom: 24 }}>
                    <h2 className="font-mincho" style={pdfH2}>育てたい子どもの姿</h2>
                    <div><BulletText text={m.childFocus || ""} /></div>
                  </section>
                </div>

                {/* ボタン群 */}
                <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                  {m.creatorId === userId && (
                    <>
                      <button onClick={() => startEdit(m)} style={buttonBase}>
                        編集
                      </button>
                      <button
                        onClick={() => toggleShare(m)}
                        style={{
                          ...buttonBase,
                          backgroundColor: shared ? "var(--sumi-soft)" : "var(--wakatake-dark)",
                        }}
                        title={shared ? "共有をオフにします" : "共有をオンにします"}
                      >
                        {shared ? "共有から外す" : "共有にする"}
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => handlePdfSave(m.id)}
                    style={{ ...buttonBase, backgroundColor: "var(--shu)" }}
                  >
                    PDF保存
                  </button>
                  <button
                    onClick={() => router.push(`/plan?styleId=${m.id}`)}
                    style={{ ...buttonBase, backgroundColor: "var(--ai)" }}
                  >
                    このモデルで授業案を作成
                  </button>
                </div>

                {/* 編集フォーム */}
                {editId === m.id && (
                  <section
                    style={{
                      border: "1px solid var(--keisen)",
                      borderRadius: 10,
                      padding: 12,
                      marginTop: 12,
                      background: "var(--kinari)",
                    }}
                  >
                    <h4 style={{ marginTop: 0 }}>編集モード</h4>

                    <label style={labelEdit}>作成者名（必須）</label>
                    <input
                      placeholder="作成者名"
                      value={form.creatorName}
                      onChange={(e) => handleChange("creatorName", e.target.value)}
                      style={inputStyle}
                    />

                    <label style={labelEdit}>モデル名（必須）</label>
                    <input
                      placeholder="モデル名"
                      value={form.name}
                      onChange={(e) => handleChange("name", e.target.value)}
                      style={inputStyle}
                    />

                    <label style={labelEdit}>教育観（必須）</label>
                    <textarea
                      placeholder="教育観"
                      rows={3}
                      value={form.philosophy}
                      onChange={(e) => handleChange("philosophy", e.target.value)}
                      style={inputStyle}
                    />

                    <label style={labelEdit}>評価観点の重視点（必須）</label>
                    <textarea
                      placeholder="評価観点の重視点"
                      rows={3}
                      value={form.evaluationFocus}
                      onChange={(e) => handleChange("evaluationFocus", e.target.value)}
                      style={inputStyle}
                    />

                    <label style={labelEdit}>言語活動の重視点（必須）</label>
                    <textarea
                      placeholder="言語活動の重視点"
                      rows={3}
                      value={form.languageFocus}
                      onChange={(e) => handleChange("languageFocus", e.target.value)}
                      style={inputStyle}
                    />

                    <label style={labelEdit}>育てたい子どもの姿（必須）</label>
                    <textarea
                      placeholder="育てたい子どもの姿"
                      rows={3}
                      value={form.childFocus}
                      onChange={(e) => handleChange("childFocus", e.target.value)}
                      style={inputStyle}
                    />

                    <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
                      <button
                        onClick={async () => {
                          const ok = await saveModel();
                          if (ok) setError("");
                        }}
                        style={{ ...buttonBase, backgroundColor: "var(--wakatake-dark)" }}
                      >
                        保存
                      </button>
                      <button
                        onClick={cancelEdit}
                        style={{ ...buttonBase, backgroundColor: "var(--sumi-soft)" }}
                      >
                        キャンセル
                      </button>
                    </div>
                  </section>
                )}
              </div>
            );
          })
        )}
      </main>
    </>
  );
}

/* ===== PDF見出しスタイルだけ共通化 ===== */
const pdfH2: React.CSSProperties = {
  fontSize: 20,
  fontWeight: "bold",
  marginBottom: 12,
  borderBottom: "1px solid var(--keisen)",
  paddingBottom: 6,
  color: "var(--ai)",
};

const labelEdit: React.CSSProperties = {
  display: "block",
  margin: "8px 0 4px",
  fontWeight: 600,
  color: "var(--sumi-soft)",
};

/* =========================
 * ここから下：教育観履歴と完全一致のメニュー用スタイル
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
  backgroundColor: "var(--kinari)",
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
  border: "none",
  width: "100%",
  textAlign: "left",
  cursor: "pointer",
};
