import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sanitizeString } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/audit";

const WhatsAppNotificationSchema = z.object({
  to: z.string().min(7).max(30).transform(sanitizeString),
  full_name: z.string().min(2).max(100).transform(sanitizeString),
  car_name: z.string().min(2).max(120).default("Rolls-Royce Ghost Black Badge").transform(sanitizeString),
  booking_date: z.string().min(4).max(30).transform(sanitizeString),
  time_slot: z.string().min(2).max(20).transform(sanitizeString),
  booking_id: z.string().min(3).max(40).optional().transform((v) => (v ? sanitizeString(v) : "VEYLORA-VIP")),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(`whatsapp_${ip}`, 5, 60000);
  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Rate limit exceeded (5/min)." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = WhatsAppNotificationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid WhatsApp payload", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const token = process.env.WHATSAPP_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_ID;

    if (!token || !phoneId || token.includes("YOUR_KEY_HERE")) {
      return NextResponse.json(
        { error: "WHATSAPP_TOKEN or WHATSAPP_PHONE_ID not configured on server." },
        { status: 500 }
      );
    }

    const { to, full_name, car_name, booking_date, time_slot, booking_id } = parsed.data;
    const cleanPhone = to.replace(/[^0-9]/g, "");

    const cloudApiUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId)}/messages`;
    const messageBody = `Good evening ${full_name}, your VEYLORA Beverly Hills private test drive for the ${car_name} ($462,400) is confirmed for ${booking_date} at ${time_slot}. Reference: ${booking_id}. Location: 445 N Canon Drive, Beverly Hills, CA 90210.`;

    const response = await fetch(cloudApiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: cleanPhone,
        type: "text",
        text: {
          preview_url: false,
          body: messageBody,
        },
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { error: "WhatsApp Cloud API error", details: result },
        { status: response.status }
      );
    }

    return NextResponse.json({
      success: true,
      message: "WhatsApp confirmation dispatched via Cloud API.",
      data: result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to dispatch WhatsApp message";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
