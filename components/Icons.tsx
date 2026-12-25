// 全ページ共通の線画アイコンセット（同じ機能には同じアイコンを使う）
// currentColor・24x24・stroke 1.8・fill none。色は呼び出し側で目印色を指定する。
import type { CSSProperties } from "react";

export type IconName =
  | "plan" | "saved" | "practice" | "share" | "modelCreate" | "modelList"
  | "history" | "admin" | "home" | "mail" | "doc" | "shield" | "question"
  | "chat" | "login" | "logout" | "menu" | "close" | "bell" | "users";

const paths: Record<IconName, React.ReactNode> = {
  // 鉛筆とノート
  plan: (<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></>),
  // フォルダ
  saved: (<><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /></>),
  // クリップボード＋チェック
  practice: (<><rect x="6" y="4" width="12" height="17" rx="2" /><path d="M9 4a3 3 0 0 1 6 0" /><path d="m9.5 13.5 2 2 3.5-4" /></>),
  // 人々
  share: (<><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S13.9 16 14.5 19" /><circle cx="17" cy="9" r="2.6" /><path d="M16.5 14.6c2.2.2 3.6 1.6 4 4" /></>),
  // 芽
  modelCreate: (<><path d="M12 21v-8" /><path d="M12 13C12 9.5 9.5 7 5.5 7c0 4 2.5 6 6.5 6Z" /><path d="M12 11c0-3 2-5 5.5-5 0 3.5-2 5.5-5.5 5Z" /></>),
  // 本
  modelList: (<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5Z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></>),
  // 時計
  history: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  // 鍵
  admin: (<><circle cx="8" cy="15" r="4.5" /><path d="m11.2 11.8 8.3-8.3" /><path d="M16 7l3 3" /></>),
  home: (<><path d="m4 11 8-7 8 7" /><path d="M6 9.5V20h12V9.5" /></>),
  mail: (<><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="m4 7 8 6 8-6" /></>),
  doc: (<><path d="M6 2.5h8L19 7v14.5H6Z" /><path d="M13.5 2.5V7.5H19" /><path d="M9 12h6M9 16h6" /></>),
  shield: (<><path d="M12 3 5 5.5v6c0 4.5 3 7.7 7 9.5 4-1.8 7-5 7-9.5v-6Z" /><path d="m9 11.5 2 2 4-4" /></>),
  question: (<><circle cx="12" cy="12" r="8.5" /><path d="M9.5 9.5A2.6 2.6 0 1 1 12 13v1.5" /><path d="M12 17.5h.01" /></>),
  chat: (<><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z" /></>),
  login: (<><path d="M14 4h5v16h-5" /><path d="m10 8-4 4 4 4" /><path d="M6 12h11" /></>),
  logout: (<><path d="M10 4H5v16h5" /><path d="m14 8 4 4-4 4" /><path d="M18 12H7" /></>),
  menu: (<><path d="M4 7h16M4 12h16M4 17h16" /></>),
  close: (<><path d="m6 6 12 12M18 6 6 18" /></>),
  bell: (<><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15Z" /><path d="M10 21a2.2 2.2 0 0 0 4 0" /></>),
  users: (<><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S13.9 16 14.5 19" /><circle cx="17" cy="9" r="2.6" /><path d="M16.5 14.6c2.2.2 3.6 1.6 4 4" /></>),
};

export default function Icon({
  name, size = 22, style,
}: { name: IconName; size?: number; style?: CSSProperties }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, verticalAlign: "-4px", ...style }}
    >
      {paths[name]}
    </svg>
  );
}

// アイコン＋色の目印チップ（ホーム/トップのカード用）
export function IconChip({ name, color }: { name: IconName; color: string }) {
  return (
    <span
      aria-hidden
      style={{
        flexShrink: 0, width: 44, height: 44, display: "grid", placeItems: "center",
        border: `1.5px solid ${color}`, color, borderRadius: 8,
      }}
    >
      <Icon name={name} size={24} />
    </span>
  );
}
