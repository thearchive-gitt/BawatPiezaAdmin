"use client";

import Link, { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";
import type { ReactNode } from "react";
import { LoadingTile } from "./loading-tile";

function NavigationLoadingOverlay() {
  const { pending } = useLinkStatus();

  if (!pending) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center bg-[#090909] px-5">
      <LoadingTile label="Loading dashboard" />
    </div>,
    document.body,
  );
}

export function BusinessNavigationLink({
  href,
  children,
  className,
  ariaCurrent,
}: {
  href: string;
  children: ReactNode;
  className: string;
  ariaCurrent?: "page";
}) {
  return (
    <Link
      aria-current={ariaCurrent}
      className={className}
      href={href}
    >
      {children}
      <NavigationLoadingOverlay />
    </Link>
  );
}
