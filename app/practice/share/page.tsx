// app/practice/share/page.tsx
"use client";

import React, { useState, useEffect, CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/ConfirmModal";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  arrayUnion,
  increment,
  runTransaction,
} from "firebase/firestore";
import { getDb, getFirebaseAuth, getFirebaseStorage } from "@/lib/firebase";
import { useSession, signOut } from "next-auth/react";
import { reorderFlowText } from "@/lib/flowOrder";
import { ANIMAL_ICONS } from "@/lib/animalIcons";
import ReflectionText, { reflectionHtml } from "@/components/ReflectionText";
import BulletText, { bulletHtml } from "@/components/BulletText";
import { splitFlowHead } from "@/components/FlowFold";

import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";

/* =========================
 * 型
 * ======================= */
type BoardImage = { name: string; src: string };
type Comment = {
  userId: string;
  displayName: string;
  comment: string;
  createdAt: string;
};
type ApiComment = {
  id: string;
  collection: string;
  recordId: string;
  teacherId: string;
  authorName: string;
  icon: string;
  body: string;
  createdAt: string;
};
type PdfFile = {
  url: string;
  name: string;
};
type PracticeRecord = {
  lessonId: string;
  lessonTitle: string;
  practiceDate: string;
  reflection: string;
  boardImages: BoardImage[];
  likes?: number;
  likedUsers?: string[];
  comments?: Comment[];
  grade?: string;
  genre?: string;
  unitName?: string; // 表示は教材名
  author?: string; // 投稿者のID（メール）
  authorName?: string; // 投稿者の表示名（任意）
  pdfFiles?: PdfFile[];
  createdAt?: any;
  modelType?: string; // reading / writing / discussion / language_activity
  isShared?: boolean; // 共有ページに出すかどうか（true=共有中、未定義・false=非共有）
};
type LessonPlan = {
  id: string;
  result: any;
  modelType?: string; // reading / writing / discussion / language_activity
};

/* =========================
 * 新着ユーティリティ
 * ======================= */
const LAST_VISIT_KEY = "share:lastVisit";
const tsToMillis = (v: any): number => {
  if (!v) return 0;
  if (typeof v === "object" && v.seconds != null) {
    return v.seconds * 1000 + Math.floor((v.nanoseconds || 0) / 1e6);
  }
  if (typeof v?.toDate === "function") {
    try {
      return v.toDate().getTime();
    } catch {}
  }
  if (typeof v === "string") {
    const t = Date.parse(v);
    return isNaN(t) ? 0 : t;
  }
  if (typeof v === "number") return v;
  return 0;
};

// スマホ判定用フック
function useIsMobile(breakpoint = 768) {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    function onResize() {
      setIsMobile(window.innerWidth <= breakpoint);
    }
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [breakpoint]);
  return isMobile;
}

// 安全に配列化
const asArray = (v: any): string[] => {
  if (Array.isArray(v)) return v;
  if (typeof v === "string" && v.trim()) return [v];
  return [];
};

// HTMLエスケープ
const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// 表示・フィルタ用フォールバック
const norm = (v: any) => (v == null ? "" : String(v).trim());
const pickGrade = (r: PracticeRecord, plan?: LessonPlan) =>
  norm(r.grade ?? plan?.result?.["学年"]);
const pickGenre = (r: PracticeRecord, plan?: LessonPlan) =>
  norm(r.genre ?? plan?.result?.["ジャンル"]);
// ★ 教材名（unitName）の安全な取得：実践記録 → 授業案(教材名) → 授業案(単元名)
const pickUnitName = (r: PracticeRecord, plan?: LessonPlan) =>
  norm(r.unitName ?? plan?.result?.["教材名"] ?? plan?.result?.["単元名"]);

const CORE_GENRES = ["物語文", "説明文", "詩", "書くこと", "話すこと・聞くこと", "言葉"] as const;

export default function PracticeSharePage() {
  const { confirm, confirmModal } = useConfirm();
  const { data: session } = useSession();
  const userId = session?.user?.email || "";
  const isAdminUser =
    (session?.user as any)?.admin === true ||
    (session?.user as any)?.role === "admin";
  const router = useRouter();

  const [inputGrade, setInputGrade] = useState<string>("");
  const [inputGenre, setInputGenre] = useState<string>("");
  const [inputUnitName, setInputUnitName] = useState<string>("");
  const [inputAuthor, setInputAuthor] = useState<string>("");

  const [gradeFilter, setGradeFilter] = useState<string | null>(null);
  const [genreFilter, setGenreFilter] = useState<string | null>(null);
  const [unitNameFilter, setUnitNameFilter] = useState<string | null>(null);
  const [authorFilter, setAuthorFilter] = useState<string | null>(null);
  const [likes, setLikes] = useState<Record<string, { count: number; liked: boolean }>>({});
  const [teacherIds, setTeacherIds] = useState<Record<string, string>>({});
  const [sortOrder, setSortOrder] = useState<"new" | "likes">("new");
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  useEffect(() => {
    fetch("/api/favorites").then((r) => r.json()).then((d) => {
      if (d.items) setSavedKeys(new Set(d.items.map((f: any) => `${f.collection}:${f.recordId}`)));
    }).catch(() => {});
  }, []);

  const [records, setRecords] = useState<PracticeRecord[]>([]);
  const recordKeys = records.map((r) => `practiceRecords_${r.modelType}:${r.lessonId}`).join(",");
  useEffect(() => {
    if (!recordKeys) return;
    fetch("/api/comments?counts=1")
      .then((r) => r.json())
      .then((d) => {
        if (d.counts) setCommentCounts(d.counts);
        if (d.myTeacherId) setMyTeacherId(d.myTeacherId);
      })
      .catch(() => {});
  }, [recordKeys]);
  useEffect(() => {
    if (records.length === 0) return;
    const keys = records.map((r) => `practiceRecords_${r.modelType}:${r.lessonId}`).join(",");
    fetch(`/api/likes?keys=${encodeURIComponent(keys)}`)
      .then((res) => res.json())
      .then((data) => { if (data.likes) setLikes(data.likes); })
      .catch(() => {});
    (async () => {
      const map: Record<string, string> = {};
      for (const r of records) {
        if (!r.author || map[r.author]) continue;
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(r.author.trim().toLowerCase()));
        map[r.author] = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 24);
      }
      setTeacherIds(map);
    })();
  }, [records]);
  const [lessonPlans, setLessonPlans] = useState<LessonPlan[]>([]);

  const [newComments, setNewComments] = useState<Record<string, string>>({});
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [commentsByKey, setCommentsByKey] = useState<Record<string, ApiComment[]>>({});
  const [openCommentKeys, setOpenCommentKeys] = useState<Set<string>>(new Set());
  const [loadingCommentKeys, setLoadingCommentKeys] = useState<Set<string>>(new Set());
  const [postingCommentKeys, setPostingCommentKeys] = useState<Set<string>>(new Set());
  const [myTeacherId, setMyTeacherId] = useState<string>("");

  const [uploadingPdfIds, setUploadingPdfIds] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pdfGeneratingId, setPdfGeneratingId] = useState<string | null>(null);

  // ▼ 表示時の板書見やすさ補正ON/OFF
  const [enhanceBoards, setEnhanceBoards] = useState<boolean>(true);

  // ▼ 新着管理
  const [lastVisit, setLastVisit] = useState<number>(0);
  const [newIds, setNewIds] = useState<string[]>([]);
  const [showNewOnly, setShowNewOnly] = useState<boolean>(false);

  // ▼ PDF匿名化チェック状態（レッスンIDごと）
  const [pdfConfirm, setPdfConfirm] = useState<Record<string, boolean>>({});

  const isMobile = useIsMobile();

  // メニュー開閉
  const toggleMenu = () => setMenuOpen((prev) => !prev);

  /* =========================
   * データ購読
   * ======================= */
  useEffect(() => {
    const modelCollections = [
      "practiceRecords_reading",
      "practiceRecords_discussion",
      "practiceRecords_writing",
      "practiceRecords_language_activity",
    ];

    const unsubscribers: (() => void)[] = [];
    let allRecords: PracticeRecord[] = [];

    modelCollections.forEach((colName) => {
      const qy = query(collection(getDb(), colName), where("isShared", "==", true));
      const unsubscribe = onSnapshot(qy, (snapshot) => {
        const recs: PracticeRecord[] = snapshot.docs
          .map((docSnap) => {
            const d = docSnap.data() as any;
            return {
              ...(d as PracticeRecord),
              lessonId: docSnap.id,
              modelType: colName.replace("practiceRecords_", ""),
              likedUsers: d.likedUsers || [],
              author: d.author || "",
              authorName: d.authorName || "",
              pdfFiles: d.pdfFiles || [],
              createdAt: d.createdAt || "",
              boardImages: Array.isArray(d.boardImages) ? d.boardImages : [],
              isShared: d.isShared,
            };
          })
          .filter((r) => r.isShared === true);

        const typeKey = colName.replace("practiceRecords_", "");
        allRecords = [...allRecords.filter((r) => r.modelType !== typeKey), ...recs];
        allRecords.sort((a, b) =>
          (b.practiceDate || "").localeCompare(a.practiceDate || "")
        );
        setRecords([...allRecords]);
      });
      unsubscribers.push(unsubscribe);
    });

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, []);

  // 共有中の記録に紐づく授業案はAPI経由で取得する（授業案そのものは非公開のため）
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const r of records) {
        if (!r.modelType) continue;
        if (lessonPlans.some((p) => p.id === r.lessonId)) continue;
        try {
          const res = await fetch(
            `/api/practice-plan?type=${encodeURIComponent(r.modelType)}&id=${encodeURIComponent(r.lessonId)}`
          );
          if (!res.ok) continue;
          const data = await res.json();
          if (cancelled || !data.result) continue;
          setLessonPlans((prev) =>
            prev.some((p) => p.id === r.lessonId)
              ? prev
              : [...prev, { id: r.lessonId, result: data.result, modelType: r.modelType }]
          );
        } catch {}
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [records]);

  // 前回訪問時刻の初期化
  useEffect(() => {
    const v = Number(localStorage.getItem(LAST_VISIT_KEY) || "0");
    setLastVisit(isNaN(v) ? 0 : v);
  }, []);

  // 新着IDを算出
  useEffect(() => {
    const ids = records
      .filter((r) => {
        const created = tsToMillis(r.createdAt) || tsToMillis(r.practiceDate);
        return created > lastVisit;
      })
      .map((r) => r.lessonId);
    setNewIds(ids);
  }, [records, lastVisit]);

  // 既読化
  const markAllAsRead = () => {
    const now = Date.now();
    setLastVisit(now);
    try {
      localStorage.setItem(LAST_VISIT_KEY, String(now));
    } catch {}
  };

  /* =========================
   * フィルタ
   * ======================= */
  const handleSearch = () => {
    setGradeFilter(inputGrade || null);
    setGenreFilter(inputGenre || null);
    setUnitNameFilter(inputUnitName.trim() || null);
    setAuthorFilter(inputAuthor.trim() || null);
  };

  const filteredRecords = [...records].sort((a, b) => sortOrder === "likes" ? (b.likes || 0) - (a.likes || 0) : 0).filter((r) => {
    if (r.isShared !== true) return false;
    const plan = lessonPlans.find((p) => p.id === r.lessonId && p.modelType === r.modelType);
    const g = pickGrade(r, plan);
    const ge = pickGenre(r, plan);
    const unit = pickUnitName(r, plan);

    if (gradeFilter && g !== gradeFilter) return false;

    if (genreFilter) {
      if (genreFilter === "その他") {
        if ((CORE_GENRES as readonly string[]).includes(ge)) return false;
      } else {
        if (ge !== genreFilter) return false;
      }
    }

    if (unitNameFilter && !unit.includes(unitNameFilter)) return false;
    if (authorFilter && !r.authorName?.includes(authorFilter)) return false;

    const created = tsToMillis(r.createdAt) || tsToMillis(r.practiceDate);
    if (showNewOnly && !(created > lastVisit)) return false;

    return true;
  });

  /* =========================
   * いいね・コメント
   * ======================= */
  const isLikedByUser = (record: PracticeRecord) => {
    if (!userId) return false;
    return record.likedUsers?.includes(userId) ?? false;
  };

  const handleLike = async (lessonId: string) => {
    if (!session) {
      alert("ログインしてください");
      return;
    }
    if (!userId) {
      alert("ユーザー情報が取得できません");
      return;
    }

    const record = records.find((r) => r.lessonId === lessonId);
    if (!record || !record.modelType) {
      alert("モデルタイプが特定できません");
      return;
    }
    const collectionName = `practiceRecords_${record.modelType}`;
    const docRef = doc(getDb(), collectionName, lessonId);

    try {
      await runTransaction(getDb(), async (transaction) => {
        const snap = await transaction.get(docRef);
        if (!snap.exists()) throw new Error("該当データがありません");
        const data = snap.data() as any;
        const likedUsers: string[] = data.likedUsers || [];

        if (likedUsers.includes(userId)) {
          transaction.update(docRef, {
            likes: increment(-1),
            likedUsers: likedUsers.filter((id) => id !== userId),
          });
        } else {
          transaction.update(docRef, {
            likes: increment(1),
            likedUsers: arrayUnion(userId),
          });
        }
      });
    } catch (error) {
      console.error("いいね処理中にエラー", error);
      alert("いいね処理に失敗しました");
    }
  };

  const commentKeyOf = (r: PracticeRecord) => `practiceRecords_${r.modelType}:${r.lessonId}`;

  const toggleComments = async (r: PracticeRecord) => {
    const key = commentKeyOf(r);
    if (openCommentKeys.has(key)) {
      setOpenCommentKeys((prev) => { const next = new Set(prev); next.delete(key); return next; });
      return;
    }
    setOpenCommentKeys((prev) => new Set(prev).add(key));
    if (commentsByKey[key]) return;
    setLoadingCommentKeys((prev) => new Set(prev).add(key));
    try {
      const res = await fetch(
        `/api/comments?collection=${encodeURIComponent(`practiceRecords_${r.modelType}`)}&recordId=${encodeURIComponent(r.lessonId)}`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "コメントの取得に失敗しました");
      setCommentsByKey((prev) => ({ ...prev, [key]: data.comments || [] }));
      if (data.myTeacherId) setMyTeacherId(data.myTeacherId);
    } catch (e: any) {
      alert(e?.message || "コメントの取得に失敗しました");
    } finally {
      setLoadingCommentKeys((prev) => { const next = new Set(prev); next.delete(key); return next; });
    }
  };

  const handlePostComment = async (r: PracticeRecord) => {
    const key = commentKeyOf(r);
    const text = (newComments[key] || "").trim();
    if (!text) return alert("コメントを入力してください");
    setPostingCommentKeys((prev) => new Set(prev).add(key));
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection: `practiceRecords_${r.modelType}`, recordId: r.lessonId, body: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "コメントの投稿に失敗しました");
      setCommentsByKey((prev) => ({ ...prev, [key]: [...(prev[key] || []), data.comment] }));
      setCommentCounts((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
      setNewComments((prev) => ({ ...prev, [key]: "" }));
    } catch (e: any) {
      alert(e?.message || "コメントの投稿に失敗しました");
    } finally {
      setPostingCommentKeys((prev) => { const next = new Set(prev); next.delete(key); return next; });
    }
  };

  const handleDeleteApiComment = async (r: PracticeRecord, commentId: string) => {
    if (!await confirm("このコメントを削除しますか？")) return;
    const key = commentKeyOf(r);
    try {
      const res = await fetch(`/api/comments?id=${encodeURIComponent(commentId)}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "コメントの削除に失敗しました");
      setCommentsByKey((prev) => ({ ...prev, [key]: (prev[key] || []).filter((c) => c.id !== commentId) }));
      setCommentCounts((prev) => ({ ...prev, [key]: Math.max(0, (prev[key] || 0) - 1) }));
    } catch (e: any) {
      alert(e?.message || "コメントの削除に失敗しました");
    }
  };

  /* =========================
   * PDF アップロード/削除
   * ======================= */
  const handlePdfUpload = async (lessonId: string, file: File) => {
    if (!session) {
      alert("ログインしてください");
      return;
    }
    const record = records.find((r) => r.lessonId === lessonId);
    if (!record || !record.modelType) {
      alert("対象の実践案またはモデルタイプが見つかりません");
      return;
    }
    if (record.author !== userId) {
      alert("PDFのアップロードは投稿者のみ可能です");
      return;
    }

    // 匿名化チェック（ダブルチェック）
    if (!pdfConfirm[lessonId]) {
      alert("アップロード前に、匿名化チェックに同意してください。");
      return;
    }

    setUploadingPdfIds((prev) => [...prev, lessonId]);
    try {
      const fbUid = getFirebaseAuth().currentUser?.uid;
      if (!fbUid) throw new Error("Not logged in");
      const pdfPath = `practiceRecords/${fbUid}/${lessonId}/${file.name}`;
      const pdfRef = storageRef(getFirebaseStorage(), pdfPath);
      await uploadBytes(pdfRef, file);
      const url = await getDownloadURL(pdfRef);
      const collectionName = `practiceRecords_${record.modelType}`;
      const docRef = doc(getDb(), collectionName, lessonId);

      const newPdfFiles = record.pdfFiles ? [...record.pdfFiles] : [];
      newPdfFiles.push({ url, name: file.name, path: pdfPath } as any);

      await updateDoc(docRef, { pdfFiles: newPdfFiles });
      alert("PDFをアップロードしました");
    } catch (error) {
      console.error("PDFアップロード失敗", error);
      alert("PDFアップロードに失敗しました");
    } finally {
      setUploadingPdfIds((prev) => prev.filter((id) => id !== lessonId));
    }
  };

  const handleDeletePdf = async (lessonId: string, pdfName: string) => {
    if (!session) {
      alert("ログインしてください");
      return;
    }
    const record = records.find((r) => r.lessonId === lessonId);
    if (!record || !record.modelType) {
      alert("対象の実践案またはモデルタイプが見つかりません");
      return;
    }
    if (record.author !== userId) {
      alert("PDFの削除は投稿者のみ可能です");
      return;
    }
    if (!pdfName) {
      alert("PDFファイル名がありません");
      return;
    }
    if (!await confirm("本当にPDFファイルを削除しますか？")) return;

    setUploadingPdfIds((prev) => [...prev, lessonId]);
    try {
      const fbUid = getFirebaseAuth().currentUser?.uid;
      const stored = (record.pdfFiles || []).find((p: any) => p.name === pdfName) as any;
      const pdfPath = stored?.path || (fbUid ? `practiceRecords/${fbUid}/${lessonId}/${pdfName}` : `practiceRecords/${lessonId}/${pdfName}`);
      const pdfRef = storageRef(getFirebaseStorage(), pdfPath);
      await deleteObject(pdfRef);

      const collectionName = `practiceRecords_${record.modelType}`;
      const docRef = doc(getDb(), collectionName, lessonId);
      const newPdfFiles = (record.pdfFiles || []).filter((p) => p.name !== pdfName);

      await updateDoc(docRef, { pdfFiles: newPdfFiles });
      alert("PDFを削除しました");
    } catch (error) {
      console.error("PDF削除失敗", error);
      alert("PDF削除に失敗しました");
    } finally {
      setUploadingPdfIds((prev) => prev.filter((id) => id !== lessonId));
    }
  };

  // 投稿者のみ編集可能。modelType をクエリで渡す
  const handleEdit = (lessonId: string) => {
    const record = records.find((r) => r.lessonId === lessonId);
    const isAuthor = !!(record && record.author && userId && record.author === userId);
    if (!isAuthor) {
      alert("この実践記録の編集は投稿者のみ可能です。");
      return;
    }
    const mt = record?.modelType ? `lesson_plans_${record.modelType}` : "";
    router.push(`/practice/add/${lessonId}${mt ? `?modelType=${encodeURIComponent(mt)}` : ""}`);
  };

  /* =========================
   * PDF生成
   * ======================= */
  const loadImage = (url: string, timeout = 12000): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      let tid: any = null;
      img.onload = () => {
        if (tid) clearTimeout(tid);
        resolve(img);
      };
      img.onerror = () => {
        if (tid) clearTimeout(tid);
        reject(new Error("画像読み込み失敗"));
      };
      tid = setTimeout(() => {
        try {
          img.src = "";
        } catch {}
        reject(new Error("画像読み込みタイムアウト"));
      }, timeout);
      img.src = url;
    });

  type EnhanceOpts = {
    maxWidth?: number;
    maxHeight?: number;
    jpegQuality?: number;
    contrast?: number;
    brightness?: number;
    saturate?: number;
  };

  const toBase64Enhanced = async (url: string, opts: EnhanceOpts = {}): Promise<string> => {
    const {
      maxWidth = 1800,
      maxHeight = 1800,
      jpegQuality = 0.93,
      contrast = 1.12,
      brightness = 1.03,
      saturate = 1.05,
    } = opts;

    const img = await loadImage(url);
    let tw = img.naturalWidth;
    let th = img.naturalHeight;
    const wScale = maxWidth ? maxWidth / tw : 1;
    const hScale = maxHeight ? maxHeight / th : 1;
    const scale = Math.min(1, wScale, hScale);
    tw = Math.max(1, Math.round(tw * scale));
    th = Math.max(1, Math.round(th * scale));

    const canvas = document.createElement("canvas");
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvasコンテキスト取得失敗");

    ctx.imageSmoothingEnabled = true;
    (ctx as any).imageSmoothingQuality = "high";
    ctx.filter = `contrast(${contrast}) brightness(${brightness}) saturate(${saturate})`;
    ctx.drawImage(img, 0, 0, tw, th);
    return canvas.toDataURL("image/jpeg", jpegQuality);
  };

  // 横長の板書写真を左右2枚に割り、PDFで大きく読めるようにする
  const splitWideImage = async (dataUrl: string): Promise<string[]> => {
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("load"));
        img.src = dataUrl;
      });
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!w || !h || w / h < 1.5) return [dataUrl];
      const overlap = Math.floor(w * 0.08);
      const half = Math.floor(w / 2);
      const parts: string[] = [];
      for (const [sx, sw] of [
        [0, half + overlap],
        [half - overlap, w - half + overlap],
      ] as const) {
        const c = document.createElement("canvas");
        c.width = sw;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) return [dataUrl];
        ctx.drawImage(img, sx, 0, sw, h, 0, 0, sw, h);
        parts.push(c.toDataURL("image/jpeg", 0.92));
      }
      return parts;
    } catch {
      return [dataUrl];
    }
  };

  const convertImagesToBase64 = async (
    images: BoardImage[],
    opts?: EnhanceOpts,
    maxCount?: number
  ): Promise<string[]> => {
    const target = typeof maxCount === "number" ? images.slice(0, maxCount) : images;
    const result: string[] = [];
    for (let i = 0; i < target.length; i++) {
      await new Promise((r) => setTimeout(r, 50));
      try {
        const base64 = await toBase64Enhanced(target[i].src, opts);
        result.push(base64);
      } catch {
        result.push("");
      }
    }
    return result;
  };

  const generatePdfFromRecord = async (record: PracticeRecord) => {
    if (!record) return;
    if (pdfGeneratingId) {
      alert("PDF生成処理が既に進行中です。しばらくお待ちください。");
      return;
    }

    const isSmallDevice =
      typeof window !== "undefined" &&
      (window.innerWidth <= 820 || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent));

    try {
      setPdfGeneratingId(record.lessonId);
      const html2pdf = (await import("html2pdf.js")).default;

      const tempDiv = document.createElement("div");
      tempDiv.className = "h2pdf-root";
      tempDiv.style.padding = "12px";
      tempDiv.style.fontFamily = "'Yu Gothic','YuGothic','Meiryo',sans-serif";
      tempDiv.style.backgroundColor = "var(--paper)";
      tempDiv.style.color = "var(--sumi)";
      tempDiv.style.lineHeight = "1.35";
      tempDiv.style.fontSize = "12px";

      const style = document.createElement("style");
      style.textContent = `
        .h2pdf-avoid{ page-break-inside: avoid; break-inside: avoid; -webkit-page-break-inside: avoid; }
        .h2pdf-root img{ page-break-inside: avoid; break-inside: avoid; }
        .h2pdf-img{ display:block; width:100%; max-width:600px; height:auto; border:1px solid #D8CFBC; border-radius:8px; margin:0 auto; }
        .h2pdf-section{ margin-bottom:12px; }
        .h2pdf-title{ border-bottom:2px solid #3F5D45; padding-bottom:8px; margin:0 0 12px; font-size:20px; }
      `;
      tempDiv.appendChild(style);

      const plan = lessonPlans.find(
        (p) => p.id === record.lessonId && p.modelType === record.modelType
      );

      const unitForTitle = pickUnitName(record, plan) || "無題教材";
      const safeUnitName = unitForTitle.replace(/[\\\/:*?"<>|]/g, "_");
      const safeAuthor = (record.authorName || "匿名").replace(/[\\\/:*?"<>|]/g, "_");
      const filename = `${safeUnitName}_実践記録_${safeAuthor}.pdf`;

      let lessonPlanHtml = "";
      if (plan && typeof plan.result === "object") {
        const ar = (v: any) =>
          Array.isArray(v) ? v : typeof v === "string" && v.trim() ? [v] : [];
        lessonPlanHtml += `
          <h2 class="h2pdf-section h2pdf-avoid" style="color:#3F5D45; margin-top:8px; margin-bottom:8px;">授業案</h2>
          <div class="h2pdf-section h2pdf-avoid">
            <p style="margin:4px 0;"><strong>教科書名：</strong> ${escapeHtml(
              plan.result["教科書名"] || "－"
            )}</p>
            <p style="margin:4px 0;"><strong>教材名：</strong> ${escapeHtml(
              plan.result["教材名"] ?? plan.result["単元名"] ?? "－"
            )}</p>
            <p style="margin:4px 0;"><strong>授業時間数：</strong> ${escapeHtml(
              String(plan.result["授業時間数"] || "－")
            )}時間</p>
            <p style="margin:4px 0;"><strong>単元の目標：</strong> ${escapeHtml(
              plan.result["単元の目標"] || "－"
            )}</p>
        `;
        const curriculum = ar(plan.result["学習指導要領との対応"]);
        if (curriculum.length > 0) {
          lessonPlanHtml += `
            <div class="h2pdf-avoid" style="margin-top:8px;">
              <strong>学習指導要領との対応：</strong>
              <ul style="margin:0 0 4px; padding-left:16px;">
                ${curriculum
                  .map((v: string) => `<li style="margin-bottom:2px;">${escapeHtml(v)}</li>`)
                  .join("")}
              </ul>
            </div>
          `;
        }
        if (plan.result["評価の観点"]) {
          const knowledge = ar(plan.result["評価の観点"]?.["知識・技能"]);
          const thinking = ar(plan.result["評価の観点"]?.["思考・判断・表現"]);
          const attitude = ar(
            plan.result["評価の観点"]?.["主体的に学習に取り組む態度"] ??
              plan.result["評価の観点"]?.["態度"]
          );
          lessonPlanHtml += `
            <div class="h2pdf-avoid" style="margin-top:8px;">
              <strong>評価の観点：</strong>
              <p style="margin:4px 0;"><strong>知識・技能</strong></p>
              <ul style="margin:0 0 4px; padding-left:16px;">
                ${knowledge
                  .map((v: string) => `<li style="margin-bottom:2px;">${escapeHtml(v)}</li>`)
                  .join("")}
              </ul>
              <p style="margin:4px 0;"><strong>思考・判断・表現</strong></p>
              <ul style="margin:0 0 4px; padding-left:16px;">
                ${thinking
                  .map((v: string) => `<li style="margin-bottom:2px;">${escapeHtml(v)}</li>`)
                  .join("")}
              </ul>
              <p style="margin:4px 0;"><strong>主体的に学習に取り組む態度</strong></p>
              <ul style="margin:0 0 4px; padding-left:16px;">
                ${attitude
                  .map((v: string) => `<li style="margin-bottom:2px;">${escapeHtml(v)}</li>`)
                  .join("")}
              </ul>
            </div>
          `;
        }
        lessonPlanHtml += `
            <p style="margin:4px 0;"><strong>育てたい子どもの姿：</strong> ${escapeHtml(
              plan.result["育てたい子どもの姿"] || "－"
            )}</p>
            <p style="margin:4px 0;"><strong>言語活動の工夫：</strong> ${escapeHtml(
              plan.result["言語活動の工夫"] || "－"
            )}</p>
        `;
        if (plan.result["授業の流れ"]) {
          const flow = plan.result["授業の流れ"];
          lessonPlanHtml += `<p style="margin:4px 0;"><strong>授業の流れ：</strong></p>`;
          if (typeof flow === "string") {
            lessonPlanHtml += `<div class="h2pdf-avoid" style="white-space:pre-wrap;">${bulletHtml(
              escapeHtml(reorderFlowText(flow))
            )}</div>`;
          } else if (Array.isArray(flow)) {
            lessonPlanHtml += `<ul class="h2pdf-avoid" style="margin:0 0 4px; padding-left:16px;">
              ${flow
                .map((it: any) =>
                  `<li style="margin-bottom:2px;"><span style="white-space:pre-wrap;">${
                    typeof it === "string" ? bulletHtml(escapeHtml(reorderFlowText(it))) : escapeHtml(JSON.stringify(it))
                  }</span></li>`
                )
                .join("")}
            </ul>`;
          } else if (typeof flow === "object") {
            const entries = Object.entries(flow).sort((a, b) => {
              const A = parseInt(a[0].match(/\d+/)?.[0] ?? "0", 10);
              const B = parseInt(b[0].match(/\d+/)?.[0] ?? "0", 10);
              return A - B;
            });
            lessonPlanHtml += `<ul class="h2pdf-avoid" style="margin:0 0 4px; padding-left:16px;">
              ${entries
                .map(
                  ([k, v]) =>
                    `<li style="margin-bottom:2px;"><strong>${escapeHtml(k)}:</strong> <span style="white-space:pre-wrap;">${
                      typeof v === "string" ? bulletHtml(escapeHtml(reorderFlowText(v))) : escapeHtml(JSON.stringify(v))
                    }</span></li>`
                )
                .join("")}
            </ul>`;
          }
        }
        lessonPlanHtml += `</div>`;
      }

      const imgOpts = isSmallDevice
        ? {
            maxWidth: 1400,
            maxHeight: 1400,
            jpegQuality: 0.9,
            contrast: 1.11,
            brightness: 1.03,
            saturate: 1.05,
          }
        : {
            maxWidth: 1800,
            maxHeight: 1800,
            jpegQuality: 0.93,
            contrast: 1.12,
            brightness: 1.03,
            saturate: 1.05,
          };

      let boardImagesHtml = "";
      if (record.boardImages.length > 0) {
        const base64Images = await convertImagesToBase64(record.boardImages, imgOpts);
        boardImagesHtml += `<h2 class="h2pdf-section h2pdf-avoid" style="color:#3F5D45; margin-top:16px; margin-bottom:12px;">板書画像</h2>`;
        let blockNo = 0;
        for (let idx = 0; idx < base64Images.length; idx++) {
          const original = record.boardImages[idx];
          const src = base64Images[idx] || original.src;
          const parts = await splitWideImage(src);
          parts.forEach((part, pi) => {
            const label =
              parts.length > 1 ? `板書${idx + 1}（${pi === 0 ? "左" : "右"}）` : `板書${idx + 1}`;
            boardImagesHtml += `
            <div class="h2pdf-section h2pdf-avoid" style="margin-bottom:12px; ${blockNo > 0 ? "page-break-before: always; break-before: page;" : ""}">
              <p style="margin:4px 0 6px; font-weight:bold;">${label}</p>
              <img src="${part}" crossorigin="anonymous" class="h2pdf-img" style="filter: contrast(1.10) brightness(1.03) saturate(1.05);" />
            </div>
          `;
            blockNo++;
          });
        }
      }

      let commentsHtml = "";
      if (Array.isArray(record.comments) && record.comments.length > 0) {
        commentsHtml += `<h2 class="h2pdf-section h2pdf-avoid" style="color:#3F5D45; margin-top:16px; margin-bottom:8px;">コメント</h2>`;
        commentsHtml += `<ul class="h2pdf-avoid" style="margin:0; padding-left:16px;">`;
        record.comments.forEach((c) => {
          const dateStr = c.createdAt ? new Date(c.createdAt).toLocaleString("ja-JP") : "";
          commentsHtml += `<li style="margin-bottom:6px;"><strong>${escapeHtml(
            c.displayName || "匿名"
          )}</strong> <small style="color:#4A4A44;">${escapeHtml(dateStr)}</small><br/>${escapeHtml(
            c.comment || ""
          ).replace(/\n/g, "<br/>")}</li>`;
        });
        commentsHtml += `</ul>`;
      }

      tempDiv.innerHTML = `
        <h1 class="h2pdf-title h2pdf-avoid">
          ${escapeHtml(record.lessonTitle || unitForTitle)}
        </h1>
        <div class="h2pdf-section h2pdf-avoid">
          <p style="margin:4px 0;"><strong>実践開始日：</strong> ${escapeHtml(
            record.practiceDate || "－"
          )}</p>
          <p style="margin:4px 0 12px;"><strong>作成者：</strong> ${escapeHtml(
            record.authorName || "匿名"
          )}</p>
        </div>
        ${lessonPlanHtml}
        <h2 class="h2pdf-section h2pdf-avoid" style="color:#3F5D45; margin-top:16px; margin-bottom:8px;">振り返り</h2>
        <div class="h2pdf-section h2pdf-avoid" style="white-space: pre-wrap; margin:4px 0 12px;">${reflectionHtml(
          escapeHtml(record.reflection || "－")
        )}</div>
        ${boardImagesHtml}
        ${commentsHtml}
      `;

      document.body.appendChild(tempDiv);

      const scale = 2;

      await html2pdf()
        .from(tempDiv)
        .set({
          margin: 10,
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          html2canvas: { scale, useCORS: true, backgroundColor: "#FFFDF7", logging: false },
          pagebreak: { mode: ["css", "legacy", "avoid-all"], avoid: [".h2pdf-avoid", "img"] },
        })
        .save(filename);

      document.body.removeChild(tempDiv);
    } catch (e) {
      alert("PDF生成に失敗しました");
      console.error(e);
    } finally {
      setPdfGeneratingId(null);
    }
  };

  /* =========================
   * PDFアップロードUI（匿名化チェックを内包）
   * ======================= */
  const PdfFileInput = ({
    lessonId,
    uploading,
    onUpload,
  }: {
    lessonId: string;
    uploading: boolean;
    onUpload: (lessonId: string, file: File) => void;
  }) => {
    const confirmed = pdfConfirm[lessonId] === true;

    return (
      <div style={{ display: "grid", gap: 8 }}>
        <label style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) =>
              setPdfConfirm((p) => ({ ...p, [lessonId]: e.target.checked }))
            }
            disabled={uploading}
          />
          <span style={{ fontSize: 14, lineHeight: 1.5 }}>
            <strong>匿名化の確認：</strong>
            PDF/資料から<strong>校名・個人名・内部情報</strong>を除去し、
            <u>ファイル名／プロパティ／ヘッダー・フッター／画像内文字</u>も匿名化しました。
            児童を特定できる情報は含みません。
          </span>
        </label>

        <label
          htmlFor={`pdf-upload-${lessonId}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            cursor: uploading || !confirmed ? "not-allowed" : "pointer",
            color: confirmed ? "var(--ai)" : "var(--sumi-soft)",
            fontWeight: "bold",
            border: `1px solid ${confirmed ? "var(--ai)" : "var(--keisen)"}`,
            padding: "6px 12px",
            borderRadius: 6,
            userSelect: "none",
            opacity: uploading || !confirmed ? 0.6 : 1,
          }}
          aria-disabled={uploading || !confirmed}
          title={
            confirmed
              ? "匿名化に同意済みです。PDFを選択できます。"
              : "匿名化に同意してください。"
          }
        >
          指導案・補足資料を選択（PDF）
          <input
            id={`pdf-upload-${lessonId}`}
            type="file"
            accept="application/pdf"
            disabled={uploading || !confirmed}
            style={{ display: "none" }}
            onChange={(e) => {
              if (e.target.files && e.target.files[0] && confirmed) {
                onUpload(lessonId, e.target.files[0]);
                (e.target as HTMLInputElement).value = "";
              }
            }}
          />
        </label>
      </div>
    );
  };

  /* =========================
   * UI
   * ======================= */
  return (
    <>
      {confirmModal}
      {/* ナビバー */}
      <nav style={navBarStyle}>
        <div
          style={hamburgerStyle}
          onClick={toggleMenu}
          aria-label={menuOpen ? "メニューを閉じる" : "メニューを開く"}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && toggleMenu()}
        >
          <span style={barStyle}></span>
          <span style={barStyle}></span>
          <span style={barStyle}></span>
        </div>
        <h1 className="font-mincho" style={{ color: "var(--kinari)", marginLeft: "1rem", fontSize: "1.25rem" }}>
          国語授業プランナー
        </h1>
      </nav>

      {/* メニューオーバーレイ */}
      <div
        style={getOverlayStyle(menuOpen)}
        onClick={() => setMenuOpen(false)}
        aria-hidden={!menuOpen}
      />

      {/* サイドメニュー */}
      <div style={getMenuWrapperStyle(menuOpen)} aria-hidden={!menuOpen}>
        <button
          onClick={() => {
            signOut();
            setMenuOpen(false);
          }}
          style={logoutButtonStyle}
        >
          ログアウト
        </button>

        <div style={menuScrollStyle}>
          <Link href="/" onClick={() => setMenuOpen(false)} style={navLinkStyle}>
            ホーム
          </Link>
          <Link href="/plan" onClick={() => setMenuOpen(false)} style={navLinkStyle}>
            授業作成
          </Link>
          <Link href="/plan/history" onClick={() => setMenuOpen(false)} style={navLinkStyle}>
            計画履歴
          </Link>
          <Link href="/practice/history" onClick={() => setMenuOpen(false)} style={navLinkStyle}>
            実践履歴
          </Link>
          <Link href="/practice/share" onClick={() => setMenuOpen(false)} style={navLinkStyle}>
            共有版実践記録
          </Link>
          <Link href="/models/create" onClick={() => setMenuOpen(false)} style={navLinkStyle}>
            教育観作成
          </Link>
          <Link href="/models" onClick={() => setMenuOpen(false)} style={navLinkStyle}>
            教育観一覧
          </Link>
          <Link href="/models/history" onClick={() => setMenuOpen(false)} style={navLinkStyle}>
            教育観履歴
          </Link>
        </div>
      </div>

      {/* ▼ 利用者向けの説明 */}
      <section
        style={{
          margin: "12px auto 16px",
          padding: "12px",
          maxWidth: 1200,
          background: "var(--kinari)",
          border: "1px solid var(--keisen)",
          borderRadius: 8,
        }}
      >
        <details>
          <summary className="font-mincho" style={{ fontSize: "1.1rem", fontWeight: 700, cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center" }}>このページについて（タップで開閉）</summary>
        <ul style={{ margin: "8px 0 0 1.2em" }}>
          <li>
            <strong>共有範囲はログインユーザーのみ。</strong>一般公開はされません。
          </li>
          <li>
            <strong>共有の教育的意義：</strong>相互に授業案を閲覧・学び合うことで、国語の授業についての新しい気付きが得られます。
          </li>
          <li>
            <strong>共有は任意</strong>です。公開したくない場合は「共有から外す」で当ページから非表示にできます。
          </li>
          <li>
            <strong>ニックネーム運用に統一：</strong>作成者名・コメント者名とも<strong>必ずニックネーム</strong>を入力してください。実名や匿名表記は使用しません。
          </li>
          <li>
            <strong>PDF/補足資料は必ず匿名化</strong>してください（本文・目次・ヘッダー/フッター・
            <u>ファイル名とドキュメントのプロパティ</u>・画像内の校名/個人名を削除/マスキング）。
            児童を特定できる情報や学校の内部資料はアップロード禁止です。
          </li>
          <li>
            保存データは<strong>運営者の管理環境内</strong>で匿名化・統計化のうえ品質改善・統計分析のために匿名化して利用される場合があります。
            <strong>外部の会社に原データを渡して学習させることはありません。</strong>
          </li>
          <li>
            バックアップの保持期間は運用により異なり、復旧はベストエフォートです（完全復旧は保証されません）。
            重要資料はPDF等で<strong>自己バックアップ</strong>してください。
          </li>
        </ul>
        <p style={{ fontSize: 13, marginTop: 8 }}>
          詳細：<a href="/terms">利用規約</a> ／ <a href="/privacy">プライバシーポリシー</a> ／{" "}
          <a href="/faq">FAQ</a>
        </p>
        </details>
      </section>

      {/* ▼ 新着バナー */}
      {newIds.length > 0 && (
        <div style={newBannerStyle}>
          新着の実践記録が <b>{newIds.length}</b> 件あります
          <div style={{ display: "inline-flex", gap: 8, marginLeft: 12 }}>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              style={bannerBtnStyle}
            >
              先頭へ
            </button>
            <button onClick={markAllAsRead} style={bannerBtnStyle}>
              既読にする
            </button>
          </div>
        </div>
      )}

      {/* レイアウト */}
      <div
        style={{
          ...wrapperResponsiveStyle,
          flexDirection: isMobile ? "column" : "row",
        }}
      >
        {/* 左：フィルタ */}
        <aside
          style={{
            ...sidebarResponsiveStyle,
            width: isMobile ? "100%" : 280,
            height: isMobile ? "auto" : "calc(100vh - 72px)",
            marginBottom: isMobile ? 16 : 0,
            position: isMobile ? "relative" : "sticky",
            top: isMobile ? undefined : 72,
          }}
        >
          <p style={{ margin: "0 0 16px" }}><a href="/ranking" style={{ fontWeight: "bold", fontSize: 17 }}>ランキングを見る</a>（授業案・いいね順／先生・いいね合計／投稿数）</p>
          <label style={{ display: "block", marginBottom: 16 }}>
            並び替え：
            <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as "new" | "likes")}
              style={{ minHeight: 44, marginLeft: 8, padding: "0 10px" }}>
              <option value="new">新着順</option>
              <option value="likes">いいね順</option>
            </select>
          </label>
          <h2 className="font-mincho" style={{ fontSize: "1.3rem", marginBottom: 16 }}>絞り込み</h2>

          <div>
            <div style={filterSectionTitleStyle}>学年</div>
            <select
              value={inputGrade}
              onChange={(e) => setInputGrade(e.target.value)}
              style={selectInputStyle}
            >
              <option value="">すべて</option>
              <option value="1年">1年</option>
              <option value="2年">2年</option>
              <option value="3年">3年</option>
              <option value="4年">4年</option>
              <option value="5年">5年</option>
              <option value="6年">6年</option>
            </select>
          </div>

          <div>
            <div style={filterSectionTitleStyle}>ジャンル</div>
            <select
              value={inputGenre}
              onChange={(e) => setInputGenre(e.target.value)}
              style={selectInputStyle}
            >
              <option value="">すべて</option>
              <option value="物語文">物語文</option>
              <option value="説明文">説明文</option>
              <option value="詩">詩</option>
              <option value="書くこと">書くこと</option>
              <option value="話すこと・聞くこと">話すこと・聞くこと</option>
              <option value="言葉">言葉（言語事項）</option>
              <option value="その他">その他</option>
            </select>
          </div>

          <div>
            <div style={filterSectionTitleStyle}>教材名</div>
            <input
              type="text"
              placeholder="教材名を入力"
              value={inputUnitName}
              onChange={(e) => setInputUnitName(e.target.value)}
              style={textInputStyle}
            />
          </div>

          <div>
            <div style={filterSectionTitleStyle}>作成者名</div>
            <input
              type="text"
              placeholder="作成者名で検索"
              value={inputAuthor}
              onChange={(e) => setInputAuthor(e.target.value)}
              style={textInputStyle}
            />
          </div>

          {/* 新着のみ表示 */}
          <div style={{ marginTop: 8 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                checked={showNewOnly}
                onChange={(e) => setShowNewOnly(e.target.checked)}
              />
              <span>新着のみ表示（前回訪問以降）</span>
            </label>
          </div>

          <button onClick={handleSearch} style={applyBtnStyle}>
            表示
          </button>
        </aside>

        {/* 右：一覧 */}
        <main
          style={{
            ...mainContentResponsiveStyle,
            width: isMobile ? "100%" : "auto",
            marginTop: isMobile ? 0 : undefined,
          }}
        >
          {filteredRecords.length === 0 ? (
            <p>条件に合う実践記録がありません。</p>
          ) : (
            filteredRecords.map((r) => {
              const plan = lessonPlans.find(
                (p) => p.id === r.lessonId && p.modelType === r.modelType
              );
              const isAuthor = !!(r.author && userId && r.author === userId);

              const g = pickGrade(r, plan);
              const ge = pickGenre(r, plan);
              const isNew = newIds.includes(r.lessonId);

              return (
                <article
                  key={r.lessonId}
                  style={{
                    ...cardStyle,
                    border: isNew ? "2px solid var(--shu)" : "2px solid var(--keisen)",
                    boxShadow: isNew ? "0 0 0 3px rgba(255,112,67,0.15)" : undefined,
                  }}
                >
                  <h2 className="font-mincho" style={{ marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
                    <span>{r.lessonTitle}</span>
                    <small style={{ fontSize: "0.85rem", color: "var(--sumi-soft)" }}>
                      [{r.modelType || "不明なモデル"}]
                    </small>
                    {isNew && <span style={newBadgeStyle}>NEW</span>}
                  </h2>

                  <p style={{ fontSize: "0.95rem", color: "var(--sumi-soft)", margin: "4px 0 8px" }}>
                    学年：{g || "－"}　ジャンル：{ge || "－"}
                  </p>

                  <p style={practiceDateStyle}>
                    実践開始日: {r.practiceDate ? r.practiceDate.substring(0, 10) : "－"}
                  </p>
                  <p style={authorNameStyle}>
                    作成者: {r.authorName?.trim() ? r.authorName : "匿名"}{" "}
                    {r.author && teacherIds[r.author] ? (
                      <a href={`/teacher?id=${teacherIds[r.author]}`} style={authorChipStyle}
                        aria-label={`${r.authorName?.trim() ? r.authorName : "匿名"}の紹介ページへ`}>
                        紹介を見る ›
                      </a>
                    ) : null}
                  </p>

                  {isAuthor && (
                    <button onClick={() => handleEdit(r.lessonId)} style={editBtnStyle} title="投稿者のみ編集できます">
                      編集
                    </button>
                  )}

                  <button
                    onClick={() => generatePdfFromRecord(r)}
                    style={{
                      ...actionBtnStyle,
                      backgroundColor: "var(--shu)",
                      cursor: pdfGeneratingId === r.lessonId ? "not-allowed" : "pointer",
                      marginLeft: isAuthor ? 8 : 0,
                      opacity: pdfGeneratingId === r.lessonId ? 0.6 : 1,
                    }}
                    disabled={pdfGeneratingId === r.lessonId}
                  >
                    {pdfGeneratingId === r.lessonId ? "PDF生成中..." : "PDF保存"}
                  </button>

                  {/* 見やすさ補正ON/OFF */}
                  <button
                    onClick={() => setEnhanceBoards((v) => !v)}
                    style={{
                      ...actionBtnStyle,
                      backgroundColor: enhanceBoards ? "var(--wakatake-dark)" : "var(--sumi-soft)",
                      marginLeft: 8,
                    }}
                    title="板書の表示に軽いコントラスト補正をかけます"
                  >
                    {enhanceBoards ? "見やすさ補正：ON" : "見やすさ補正：OFF"}
                  </button>

                  {plan && typeof plan.result === "object" && (
                    <section style={lessonPlanSectionStyle}>
                      <strong>授業案</strong>
                      <p>
                        <strong>教科書名：</strong> {plan.result["教科書名"] || "－"}
                      </p>
                      <p>
                        <strong>教材名：</strong>{" "}
                        {plan.result["教材名"] ?? plan.result["単元名"] ?? "－"}
                      </p>
                      <p>
                        <strong>授業時間数：</strong> {plan.result["授業時間数"] || "－"}時間
                      </p>
                      <p>
                        <strong>単元の目標：</strong> {plan.result["単元の目標"] || "－"}
                      </p>
                      {asArray(plan.result["学習指導要領との対応"]).length > 0 && (
                        <div style={{ marginTop: 8 }}>
                          <strong>学習指導要領との対応：</strong>
                          <ul style={{ margin: "4px 0", paddingLeft: "1.2em", lineHeight: 1.8 }}>
                            {asArray(plan.result["学習指導要領との対応"]).map((v, i) => (
                              <li key={`curriculum-${i}`}>{v}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {plan.result["評価の観点"] && (
                        <div style={{ marginTop: 8 }}>
                          <strong>評価の観点：</strong>

                          <strong>知識・技能</strong>
                          <ul style={{ marginTop: 4, paddingLeft: 16 }}>
                            {asArray(plan.result["評価の観点"]?.["知識・技能"]).map((v, i) => (
                              <li key={`知識技能-${i}`}>{v}</li>
                            ))}
                          </ul>

                          <strong>思考・判断・表現</strong>
                          <ul style={{ marginTop: 4, paddingLeft: 16 }}>
                            {asArray(plan.result["評価の観点"]?.["思考・判断・表現"]).map(
                              (v, i) => (
                                <li key={`思考判断-${i}`}>{v}</li>
                              )
                            )}
                          </ul>

                          <strong>主体的に学習に取り組む態度</strong>
                          <ul style={{ marginTop: 4, paddingLeft: 16 }}>
                            {asArray(
                              plan.result["評価の観点"]?.["主体的に学習に取り組む態度"] ??
                                plan.result["評価の観点"]?.["態度"]
                            ).map((v, i) => (
                              <li key={`主体的-${i}`}>{v}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <p>
                        <strong>育てたい子どもの姿：</strong>{" "}
                        {plan.result["育てたい子どもの姿"] || "－"}
                      </p>
                      <p>
                        <strong>言語活動の工夫：</strong>{" "}
                        {plan.result["言語活動の工夫"] || "－"}
                      </p>

                      {plan.result["授業の流れ"] && (
                        <div>
                          <strong>授業の流れ：</strong>
                          {typeof plan.result["授業の流れ"] === "string" && (
                            <div>
                              <BulletText text={reorderFlowText(plan.result["授業の流れ"])} />
                            </div>
                          )}

                          {Array.isArray(plan.result["授業の流れ"]) && (
                            <ul>
                              {plan.result["授業の流れ"].map((item: any, i: number) => (
                                <li key={`flow-${r.lessonId}-${i}`}>
                                  {typeof item === "string" ? <BulletText text={reorderFlowText(item)} /> : JSON.stringify(item)}
                                </li>
                              ))}
                            </ul>
                          )}

                          {typeof plan.result["授業の流れ"] === "object" &&
                            !Array.isArray(plan.result["授業の流れ"]) && (
                              <ul>
                                {Object.entries(plan.result["授業の流れ"])
                                  .sort((a, b) => {
                                    const numA = parseInt(a[0].match(/\d+/)?.[0] ?? "0", 10);
                                    const numB = parseInt(b[0].match(/\d+/)?.[0] ?? "0", 10);
                                    return numA - numB;
                                  })
                                  .map(([key, val]) => {
                                    return (
                                      <li key={key}>
                                        <strong>{key}:</strong>{" "}
                                        {typeof val === "string" ? (
                                          (() => {
                                            const split = splitFlowHead(val);
                                            if (!split)
                                              return (
                                                <BulletText text={reorderFlowText(val)} />
                                              );
                                            return (
                                              <>
                                                <BulletText text={split.head} />
                                                <details style={{ marginTop: 6 }}>
                                                  <summary
                                                    style={{
                                                      cursor: "pointer",
                                                      color: "var(--ai)",
                                                      fontWeight: 600,
                                                      fontSize: 14,
                                                    }}
                                                  >
                                                    活動・反応・支援・評価を見る
                                                  </summary>
                                                  <div style={{ marginTop: 6 }}>
                                                    <BulletText text={split.rest} />
                                                  </div>
                                                </details>
                                              </>
                                            );
                                          })()
                                        ) : (
                                          JSON.stringify(val)
                                        )}
                                      </li>
                                    );
                                  })}
                              </ul>
                            )}
                        </div>
                      )}
                    </section>
                  )}

                  <div>
                    <strong>振り返り：</strong>
                    <ReflectionText text={r.reflection || "－"} />
                  </div>

                  {r.boardImages.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                        marginTop: 12,
                      }}
                    >
                      {r.boardImages.map((img, i) => (
                        <div key={`${img.name || "img"}-${i}`} style={boardImageContainerStyle}>
                          <div style={{ fontWeight: "bold", marginBottom: 6 }}>
                            板書（写真）{i + 1}
                          </div>
                          <img
                            src={img.src}
                            alt={img.name}
                            style={{
                              width: "100%",
                              height: "auto",
                              maxWidth: 900,
                              borderRadius: 8,
                              border: "1px solid var(--keisen)",
                              objectFit: "contain",
                              imageRendering: "auto",
                              display: "block",
                              filter: enhanceBoards
                                ? "contrast(1.12) brightness(1.03) saturate(1.05)"
                                : "none",
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* PDF リスト & アップロード/削除 */}
                  <div style={{ marginTop: 12 }}>
                    {(r.pdfFiles || []).map((pdf, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: "flex",
                          gap: 8,
                          alignItems: "center",
                          marginBottom: 8,
                        }}
                      >
                        <a
                          href={pdf.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "var(--ai)", textDecoration: "underline" }}
                        >
                          {pdf.name}
                        </a>
                        {isAuthor && (
                          <button
                            onClick={() => handleDeletePdf(r.lessonId, pdf.name)}
                            style={{
                              ...commentBtnStyle,
                              backgroundColor: "var(--shu)",
                              padding: "6px 10px",
                              fontSize: 13,
                            }}
                            disabled={uploadingPdfIds.includes(r.lessonId)}
                            title="このPDFを削除します"
                          >
                            削除
                          </button>
                        )}
                      </div>
                    ))}

                    {isAuthor && (
                      <PdfFileInput
                        lessonId={r.lessonId}
                        uploading={uploadingPdfIds.includes(r.lessonId)}
                        onUpload={handlePdfUpload}
                      />
                    )}
                  </div>

                  {/* 共有から外す */}
                  {isAuthor && (
                    <div style={{ marginTop: 12 }}>
                      <button
                        onClick={async () => {
                          if (!session) return alert("ログインしてください");
                          const record = records.find((x) => x.lessonId === r.lessonId);
                          if (!record || !record.modelType)
                            return alert("対象の実践案が見つかりません");
                          if (record.author !== userId)
                            return alert("共有解除は投稿者のみ可能です");
                          if (
                            !await confirm(
                              "この実践記録を共有版から外します（個人の実践記録は残ります）。よろしいですか？",
                              "共有から外す"
                            )
                          )
                            return;

                          const collectionName = `practiceRecords_${record.modelType}`;
                          const docRef = doc(getDb(), collectionName, r.lessonId);
                          updateDoc(docRef, { isShared: false })
                            .then(() =>
                              alert("共有を解除しました（個人の実践記録は残っています）")
                            )
                            .catch((e) => {
                              console.error("共有解除失敗", e);
                              alert("共有解除に失敗しました");
                            });
                        }}
                        style={{ ...commentBtnStyle, backgroundColor: "var(--sumi-soft)" }}
                        disabled={uploadingPdfIds.includes(r.lessonId)}
                        title="共有ページからだけ非表示にします（個人の実践記録は残ります）"
                      >
                        共有から外す
                      </button>
                    </div>
                  )}

                  {/* 管理者による共有解除（他人の記録も対象） */}
                  {isAdminUser && !isAuthor && (
                    <div style={{ marginTop: 12 }}>
                      <button
                        onClick={async () => {
                          if (!r.modelType)
                            return alert("対象の実践案が見つかりません");
                          if (
                            !await confirm(
                              "管理者として、この実践記録を共有版から外します（個人の実践記録は残ります）。よろしいですか？",
                              "共有から外す"
                            )
                          )
                            return;
                          try {
                            const res = await fetch(
                              "/api/admin/practice-records/unshare",
                              {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  collection: `practiceRecords_${r.modelType}`,
                                  id: r.lessonId,
                                }),
                              }
                            );
                            if (!res.ok) {
                              const data = await res.json().catch(() => null);
                              throw new Error(data?.error || "共有解除に失敗しました");
                            }
                            alert("共有を解除しました（個人の実践記録は残っています）");
                          } catch (e: any) {
                            console.error("管理者共有解除失敗", e);
                            alert(e?.message || "共有解除に失敗しました");
                          }
                        }}
                        style={{ ...commentBtnStyle, backgroundColor: "var(--shu)" }}
                        title="管理者として共有ページから非表示にします（個人の実践記録は残ります）"
                      >
                        管理者：共有から外す
                      </button>
                    </div>
                  )}

                  {/* いいね */}
                  <div style={{ marginTop: 12 }}>
                    <button
                      style={isLikedByUser(r) ? likeBtnDisabledStyle : likeBtnStyle}
                      onClick={() => handleLike(r.lessonId)}
                      title={!session ? "ログインしてください" : undefined}
                    >
                      いいね {r.likes || 0}
                    </button>
                    <button
                      style={{ ...likeBtnStyle, marginLeft: 8 }}
                      aria-pressed={savedKeys.has(`practiceRecords_${r.modelType}:${r.lessonId}`)}
                      onClick={async () => {
                        const res = await fetch("/api/favorites", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ collection: `practiceRecords_${r.modelType}`, recordId: r.lessonId, title: r.lessonTitle }),
                        });
                        const data = await res.json().catch(() => ({}));
                        if (res.ok) setSavedKeys((prev) => {
                          const next = new Set(prev);
                          const k = `practiceRecords_${r.modelType}:${r.lessonId}`;
                          if (data.saved) next.add(k); else next.delete(k);
                          return next;
                        });
                      }}
                    >
                      {savedKeys.has(`practiceRecords_${r.modelType}:${r.lessonId}`) ? "保存済み" : "保存"}
                    </button>
                  </div>

                  {/* コメント */}
                  {(() => {
                    const key = commentKeyOf(r);
                    const legacy = r.comments || [];
                    const total = (commentCounts[key] || 0) + legacy.length;
                    const isOpen = openCommentKeys.has(key);
                    return (
                      <div style={{ marginTop: 12 }}>
                        <button
                          type="button"
                          onClick={() => toggleComments(r)}
                          aria-expanded={isOpen}
                          style={{ ...commentBtnStyle, minHeight: 44, padding: "10px 16px", fontSize: 15 }}
                        >
                          コメント {total}件 {isOpen ? "▲" : "▼"}
                        </button>
                        {isOpen && (
                          <div style={commentListStyle}>
                            {legacy.map((c, i) => (
                              <div key={`legacy-${i}`} style={{ marginBottom: 12 }}>
                                <b>{c.displayName}</b>{" "}
                                <small>{c.createdAt ? `(${new Date(c.createdAt).toLocaleDateString()})` : ""}</small>
                                <p style={{ whiteSpace: "pre-wrap", margin: "4px 0" }}>{c.comment}</p>
                                <hr />
                              </div>
                            ))}
                            {(commentsByKey[key] || []).map((c) => {
                              const animal = ANIMAL_ICONS[c.icon] || ANIMAL_ICONS.cat;
                              const canDelete = c.teacherId === myTeacherId || isAdminUser;
                              return (
                                <div key={c.id} style={{ marginBottom: 12 }}>
                                  <a
                                    href={`/teacher?id=${c.teacherId}`}
                                    aria-label={`${c.authorName}の紹介ページへ`}
                                    style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, fontWeight: "bold", color: "var(--ai)", textDecoration: "none" }}
                                  >
                                    <span
                                      aria-hidden="true"
                                      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, borderRadius: "50%", background: animal.color, fontSize: 18 }}
                                    >
                                      {animal.emoji}
                                    </span>
                                    {c.authorName}
                                  </a>{" "}
                                  <small>{c.createdAt ? `(${new Date(c.createdAt).toLocaleDateString()})` : ""}</small>
                                  <p style={{ whiteSpace: "pre-wrap", margin: "4px 0" }}>{c.body}</p>
                                  {canDelete && (
                                    <button
                                      type="button"
                                      style={{ ...commentBtnStyle, backgroundColor: "var(--shu)", padding: "8px 12px", fontSize: 14, minHeight: 44 }}
                                      onClick={() => handleDeleteApiComment(r, c.id)}
                                    >
                                      削除
                                    </button>
                                  )}
                                  <hr />
                                </div>
                              );
                            })}
                            {loadingCommentKeys.has(key) && <p>読み込み中…</p>}
                            {!loadingCommentKeys.has(key) && total === 0 && (
                              <p style={{ margin: "4px 0" }}>まだコメントはありません。</p>
                            )}
                            <p style={{ fontSize: 13, lineHeight: 1.6, margin: "8px 0 0" }}>
                              ※児童・学校を特定できる情報（児童名・校名など）は入力しないでください。
                            </p>
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handlePostComment(r);
                              }}
                            >
                              <textarea
                                rows={3}
                                maxLength={500}
                                placeholder="コメントを入力（500字以内）"
                                value={newComments[key] || ""}
                                onChange={(e) => setNewComments((prev) => ({ ...prev, [key]: e.target.value }))}
                                style={{ ...commentInputStyle, boxSizing: "border-box" }}
                                disabled={!session}
                                required
                                title={session ? undefined : "ログインしてください"}
                              />
                              <button
                                type="submit"
                                style={{ ...commentBtnStyle, minHeight: 44, padding: "10px 16px" }}
                                disabled={!session || postingCommentKeys.has(key)}
                                title={session ? undefined : "ログインしてください"}
                              >
                                {postingCommentKeys.has(key) ? "投稿中…" : "コメント投稿"}
                              </button>
                            </form>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </article>
              );
            })
          )}
        </main>
      </div>
    </>
  );
}

/* =========================
 * CSSスタイル群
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
const menuScrollStyle: CSSProperties = {
  padding: "1rem",
  paddingBottom: 80,
  overflowY: "auto",
  flexGrow: 1,
};
const logoutButtonStyle: CSSProperties = {
  padding: "0.75rem 1rem",
  backgroundColor: "var(--shu)",
  color: "var(--kinari)",
  fontWeight: "bold",
  borderRadius: 6,
  border: "none",
  cursor: "pointer",
  flexShrink: 0,
  margin: "1rem",
  position: "relative",
  zIndex: 1000,
};
const navLinkStyle: CSSProperties = {
  display: "block",
  padding: "0.5rem 1rem",
  backgroundColor: "var(--ai)",
  color: "var(--kinari)",
  fontWeight: "bold",
  borderRadius: 6,
  textDecoration: "none",
  marginBottom: "0.5rem",
};
const wrapperResponsiveStyle: CSSProperties = {
  display: "flex",
  maxWidth: 1200,
  margin: "auto",
  paddingTop: 72,
  gap: 24,
  flexDirection: "row",
};
const sidebarResponsiveStyle: CSSProperties = {
  width: 280,
  maxWidth: "100%",
  padding: 12,
  backgroundColor: "var(--kinari)",
  borderRadius: 8,
  boxShadow: "0 0 6px rgba(0,0,0,0.1)",
  height: "calc(100vh - 72px)",
  overflowY: "auto",
  position: "sticky",
  top: 72,
  marginBottom: 0,
  boxSizing: "border-box",
};
const mainContentResponsiveStyle: CSSProperties = {
  flex: 1,
  fontFamily: "var(--font-gothic)",
  width: "auto",
  padding: "0",
  overflowWrap: "break-word",
  wordBreak: "break-word",
};
const cardStyle: CSSProperties = {
  border: "2px solid var(--keisen)",
  borderRadius: 12,
  padding: 16,
  marginBottom: 24,
  backgroundColor: "var(--kinari)",
  wordBreak: "break-word",
};
const boardImageContainerStyle: CSSProperties = {
  width: "100%",
  marginBottom: 12,
  pageBreakInside: "avoid",
};
const likeBtnStyle: CSSProperties = {
  marginRight: 12,
  cursor: "pointer",
  color: "var(--ai)",
  fontSize: "1rem",
  opacity: 1,
};
const likeBtnDisabledStyle: CSSProperties = {
  ...likeBtnStyle,
  cursor: "pointer",
  opacity: 0.6,
};
const commentListStyle: CSSProperties = {
  marginTop: 8,
  border: "1px solid var(--keisen)",
  padding: 8,
  borderRadius: 6,
  backgroundColor: "var(--paper)",
};
const commentInputStyle: CSSProperties = {
  width: "100%",
  padding: 8,
  marginTop: 8,
  borderRadius: 4,
  border: "1px solid var(--keisen)",
};
const commentBtnStyle: CSSProperties = {
  marginTop: 8,
  padding: "8px 12px",
  backgroundColor: "var(--wakatake-dark)",
  color: "var(--kinari)",
  border: "none",
  borderRadius: 6,
  cursor: "pointer",
  fontSize: 14,
};
const commentAuthorInputStyle: CSSProperties = {
  width: "100%",
  padding: 6,
  marginTop: 8,
  borderRadius: 4,
  border: "1px solid var(--sumi-soft)",
};
const filterSectionTitleStyle: CSSProperties = {
  fontWeight: "bold",
  marginTop: 12,
  marginBottom: 8,
  fontSize: "1.1rem",
};
const lessonPlanSectionStyle: CSSProperties = {
  backgroundColor: "var(--kinari)",
  padding: 12,
  borderRadius: 6,
  marginBottom: 16,
  wordBreak: "break-word",
  fontSize: "1rem",
  lineHeight: 1.5,
};
const practiceDateStyle: CSSProperties = {
  fontSize: "0.9rem",
  color: "var(--sumi-soft)",
  fontStyle: "italic",
  marginTop: 4,
  marginBottom: 8,
};
const authorChipStyle: CSSProperties = {
  display: "inline-flex", alignItems: "center", minHeight: 44,
  padding: "0 16px", borderRadius: 999, border: "1px solid var(--keisen)",
  background: "var(--ai, #274156)", color: "#FAF6EE", boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
  fontWeight: "bold", fontSize: "1rem", textDecoration: "none",
};
const authorNameStyle: CSSProperties = {
  fontSize: "0.95rem",
  color: "var(--sumi-soft)",
  fontWeight: "bold",
  marginBottom: 12,
};
const editBtnStyle: CSSProperties = {
  backgroundColor: "var(--ai)",
  color: "var(--kinari)",
  border: "none",
  borderRadius: 8,
  padding: "10px 14px",
  cursor: "pointer",
  marginBottom: 8,
  fontSize: "0.95rem",
};
const actionBtnStyle: CSSProperties = {
  color: "var(--kinari)",
  border: "none",
  borderRadius: 8,
  padding: "10px 14px",
  cursor: "pointer",
  marginBottom: 12,
  fontSize: "0.95rem",
};

/* サイドメニュー */
const getMenuWrapperStyle = (open: boolean): CSSProperties => ({
  position: "fixed",
  top: 56,
  left: 0,
  width: 250,
  height: "100vh",
  backgroundColor: "var(--kinari)",
  boxShadow: "2px 0 5px rgba(0,0,0,0.3)",
  transform: open ? "translateX(0)" : "translateX(-100%)",
  transition: "transform 0.3s ease",
  zIndex: 999,
  display: "flex",
  flexDirection: "column",
});
const getOverlayStyle = (open: boolean): CSSProperties => ({
  position: "fixed",
  top: 56,
  left: 0,
  width: "100vw",
  height: "100vh",
  backgroundColor: "rgba(0,0,0,0.3)",
  opacity: open ? 1 : 0,
  visibility: open ? "visible" : "hidden",
  transition: "opacity 0.3s ease",
  zIndex: 998,
});

/* 新着バッジ/バナー */
const newBadgeStyle: CSSProperties = {
  backgroundColor: "var(--shu)",
  color: "var(--kinari)",
  fontWeight: 700,
  fontSize: "0.75rem",
  padding: "2px 8px",
  borderRadius: 999,
  lineHeight: 1.6,
};
const newBannerStyle: CSSProperties = {
  position: "sticky",
  top: 56,
  zIndex: 900,
  background: "var(--shu-tint)",
  color: "var(--sumi-soft)",
  border: "1px solid var(--shu-tint)",
  borderLeft: "6px solid var(--shu)",
  padding: "8px 12px",
  margin: "0 auto",
  maxWidth: 1200,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
};
const bannerBtnStyle: CSSProperties = {
  backgroundColor: "var(--shu)",
  color: "var(--kinari)",
  border: "none",
  borderRadius: 6,
  padding: "6px 10px",
  cursor: "pointer",
  fontSize: 13,
};

/* 入力UI */
const selectInputStyle: CSSProperties = {
  width: "100%",
  padding: "6px 8px",
  borderRadius: 4,
  border: "1px solid var(--keisen)",
  marginBottom: 12,
  boxSizing: "border-box",
};
const textInputStyle: CSSProperties = {
  width: "100%",
  padding: "6px 8px",
  borderRadius: 4,
  border: "1px solid var(--keisen)",
  marginBottom: 12,
  boxSizing: "border-box",
};
const applyBtnStyle: CSSProperties = {
  marginTop: 12,
  width: "100%",
  padding: "8px 0",
  backgroundColor: "var(--ai)",
  color: "var(--kinari)",
  border: "none",
  borderRadius: 6,
  cursor: "pointer",
  fontWeight: "bold",
};
