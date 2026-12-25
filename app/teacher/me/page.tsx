"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function MyTeacherPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => {
        if (data.id) router.replace(`/teacher?id=${data.id}`);
        else setError("ログインが必要です。");
      })
      .catch(() => setError("読み込めませんでした。"));
  }, [router]);
  return <main style={{ padding: "88px 16px" }}>{error || "自分の紹介ページを開いています…"}</main>;
}
