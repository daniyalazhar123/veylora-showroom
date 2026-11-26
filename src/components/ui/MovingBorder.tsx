"use client";

import React from "react";

interface MovingBorderProps {
  children: React.ReactNode;
  className?: string;
  containerClassName?: string;
  duration?: string;
}

export default function MovingBorder({
  children,
  className = "",
  containerClassName = "",
  duration = "6s",
}: MovingBorderProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-[#080809] p-[1px] ${containerClassName}`}
    >
      {/* Pure CSS rotating border beam */}
      <div
        className="pointer-events-none absolute -inset-[100%]"
        style={{
          background:
            "conic-gradient(from 0deg, transparent 0 300deg, #D4AF37 360deg)",
          animation: `spin ${duration} linear infinite`,
        }}
      />
      <div
        className={`relative z-10 h-full w-full rounded-[11px] bg-[#080809] ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
