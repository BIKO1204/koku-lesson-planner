"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { onIdTokenChanged } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import Icon from "@/components/Icons";

export default function AdminLink() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    let revision = 0;
    const unsubscribe = onIdTokenChanged(getFirebaseAuth(), async (user) => {
      const current = ++revision;
      setIsAdmin(false);
      if (!user) return;
      try {
        const { claims } = await user.getIdTokenResult();
        if (active && current === revision) {
          setIsAdmin(claims.admin === true || claims.role === "admin");
        }
      } catch {
        if (active && current === revision) setIsAdmin(false);
      }
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  if (!isAdmin) return null;

  return (
    <li>
      <Link href="/admin"><Icon name="admin" size={18} /> 管理者ページ</Link>
    </li>
  );
}
