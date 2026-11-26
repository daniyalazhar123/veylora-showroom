"use client";

import React from "react";
import { MessageCircle } from "lucide-react";

export default function WhatsAppFloat() {
  const whatsappNumber = "18008395672";
  const defaultMessage = encodeURIComponent(
    "Good evening VEYLORA Beverly Hills Concierge, I would like to inquire about commissioning a private test drive."
  );

  return (
    <a
      href={`https://wa.me/${whatsappNumber}?text=${defaultMessage}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact VEYLORA Beverly Hills on WhatsApp"
      style={{ zIndex: 2147483646 }}
      className="fixed bottom-6 right-48 sm:right-56 w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white flex items-center justify-center shadow-lg transition-transform duration-200 hover:scale-105 border-2 border-[#080809] pointer-events-auto"
    >
      <MessageCircle className="w-6 h-6 fill-current" />
    </a>
  );
}
