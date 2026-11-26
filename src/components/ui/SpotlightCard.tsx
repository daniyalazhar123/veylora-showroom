"use client";

import React, { useRef, useState } from "react";

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
}

export default function SpotlightCard({ children, className = "" }: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`relative overflow-hidden rounded-xl bg-[#080809] p-[1px] ${className}`}
    >
      {/* Border Beam with conic-gradient + @keyframes */}
      <div
        className="pointer-events-none absolute -inset-[100%] animate-[spin_6s_linear_infinite]"
        style={{
          background:
            "conic-gradient(from 0deg, transparent 0 300deg, #D4AF37 360deg)",
          opacity: hovered ? 1 : 0.35,
          transition: "opacity 0.3s ease",
        }}
      />

      {/* Inner surface */}
      <div className="relative h-full w-full rounded-[11px] bg-[#080809] p-6">
        {/* Spotlight cursor tracking overlay */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: hovered ? 1 : 0,
            background: `radial-gradient(350px circle at ${pos.x}px ${pos.y}px, rgba(212, 175, 55, 0.14), transparent 70%)`,
          }}
        />
        <div className="relative z-10 h-full flex flex-col justify-between">{children}</div>
      </div>
    </div>
  );
}
