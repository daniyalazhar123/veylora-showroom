"use client";

import React from "react";
import Link from "next/link";

interface SlideButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit" | "reset";
}

export default function SlideButton({
  children,
  href,
  onClick,
  className = "",
  type = "button",
}: SlideButtonProps) {
  const baseClass = `group relative inline-flex items-center justify-center overflow-hidden border border-[#D4AF37] bg-[#080809] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37] transition-colors duration-300 hover:text-[#080809] cursor-pointer ${className}`;

  const innerContent = (
    <>
      <span className="absolute inset-0 -translate-x-full bg-[#D4AF37] transition-transform duration-300 ease-out group-hover:translate-x-0" />
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={baseClass}>
        {innerContent}
      </Link>
    );
  }

  return (
    <button type={type} onClick={onClick} className={baseClass}>
      {innerContent}
    </button>
  );
}
