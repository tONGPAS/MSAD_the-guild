"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

//Re-reads the page from the server every few seconds while the tab is visible, so a boss's HP
//drops live as classmates land hits. Typed text in forms is kept; only server data updates.
export function AutoRefresh({ every = 10_000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, every);
    return () => clearInterval(t);
  }, [router, every]);
  return null;
}
