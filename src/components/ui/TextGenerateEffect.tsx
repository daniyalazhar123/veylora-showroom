"use client";

import React, { useEffect, useState } from "react";

interface TextGenerateEffectProps {
  words: string;
  className?: string;
}

export default function TextGenerateEffect({
  words,
  className = "",
}: TextGenerateEffectProps) {
  const [visibleCount, setVisibleCount] = useState(0);
  const tokens = words.split(" ");

  useEffect(() => {
    setVisibleCount(0);
    if (tokens.length === 0) return;

    const interval = setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= tokens.length) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 30);

    return () => clearInterval(interval);
  }, [words, tokens.length]);

  return (
    <span className={`inline ${className}`}>
      {tokens.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          style={{
            opacity: idx < visibleCount ? 1 : 0,
            transition: "opacity 0.25s ease-out",
          }}
          className="inline-block mr-1"
        >
          {word}
        </span>
      ))}
    </span>
  );
}
