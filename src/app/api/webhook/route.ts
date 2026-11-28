import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createBooking, recordAuditLog } from "@/lib/db";
import { sendBookingConfirmation } from "@/lib/email";

async function dispatchWhatsAppAfterPayment(params: {
  to: string;
  fullName: string;
  carName: string;
  bookingDate: string;
  timeSlot: string;
  bookingId: string;
}) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;
  if (!token || !phoneId || token.includes("YOUR_KEY_HERE")) {
    return;
  }

  const cleanPhone = params.to.replace(/[^0-9]/g, "");
  const cloudApiUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId)}/messages`;
  const messageBody = `Good evening ${params.fullName}, your $500 VIP deposit has been received and your VEYLORA Beverly Hills private test drive for the ${params.carName} ($462,400) is confirmed for ${params.bookingDate} at ${params.timeSlot}. Reference: ${params.bookingId}. Location: 445 N Canon Drive, Beverly Hills, CA 90210.`;

  await fetch(cloudApiUrl, {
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
}

export async function POST(req: NextRequest) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secretKey || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe secret or webhook secret not configured on server." },
      { status: 500 }
    );
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header." },
      { status: 400 }
    );
  }

  const rawBody = await req.text();
  const stripe = new Stripe(secretKey);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook signature verification failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    console.log("[CLI] Payment Received: $500");

    const session = event.data.object as Stripe.Checkout.Session;
    const meta = session.metadata || {};

    const fullName = meta.full_name || session.customer_details?.name || "VIP Client";
    const phone = meta.phone || session.customer_details?.phone || "+1 (310) 849-2000";
    const email = meta.email || session.customer_email || session.customer_details?.email || "vip@veylora.com";
    const carName = meta.car_name || "Rolls-Royce Ghost Black Badge";
    const bookingDate = meta.booking_date || new Date().toISOString().split("T")[0];
    const timeSlot = meta.time_slot || "2 PM";
    const location = meta.location || "Beverly Hills Showroom";
    const bookingId = `VEYLORA-${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Insert paid booking into Neon Postgres ONLY after verified Stripe payment
    const created = await createBooking({
      userId: email,
      userEmail: email,
      userName: fullName,
      userPhone: phone,
      vehicleId: "rolls-royce-ghost",
      vehicleName: carName,
      preferredDate: bookingDate,
      preferredTime: timeSlot,
      driverLicenseNumber: "VERIFIED-STRIPE-VIP",
      specialRequests: `Paid $500 Deposit (Stripe Session: ${session.id}) · Location: ${location}`,
      status: "APPROVED",
      bookingId,
      location,
    });

    await recordAuditLog({
      actorEmail: email,
      actorRole: "user",
      action: "BOOKING_CREATED",
      details: `[Stripe Webhook] $500 Deposit verified. Booking ${created.id} saved in Neon DB for ${carName} (${bookingDate} at ${timeSlot}).`,
      ipAddress: "stripe-webhook",
      status: "SUCCESS",
    });

    // 2. Dispatch Branded Resend Email Confirmation ONLY after payment & Neon DB insert
    try {
      await sendBookingConfirmation(
        email,
        fullName,
        carName,
        `${bookingDate} at ${timeSlot}`
      );
    } catch (emailErr) {
      console.error("Post-payment Resend email error:", emailErr);
    }

    // 3. Dispatch WhatsApp Cloud API notification ONLY after payment & Neon DB insert
    try {
      await dispatchWhatsAppAfterPayment({
        to: phone,
        fullName,
        carName,
        bookingDate,
        timeSlot,
        bookingId: created.id,
      });
    } catch (waErr) {
      console.error("Post-payment WhatsApp notification error:", waErr);
    }
  } else if (event.type === "payment_intent.succeeded") {
    console.log("[CLI] Payment Received: $500");
  }

  return NextResponse.json({ received: true, type: event.type });
}
