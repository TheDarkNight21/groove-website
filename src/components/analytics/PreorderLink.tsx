"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { track } from "@/lib/analytics/client";
import type { PreorderSource } from "@/lib/analytics/events";

// The pre-order button, saying which of the page's buttons was pressed.
export function PreorderLink({ from, className, children }: { from: PreorderSource; className?: string; children: ReactNode }) {
  return (
    <Link href="/preorder/" className={className} onClick={() => track({ kind: "preorder_clicked", from })}>
      {children}
    </Link>
  );
}
