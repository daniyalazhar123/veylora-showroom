import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/audit";
import { sanitizeString } from "@/lib/validations";
import { getCatalogVehicles } from "@/lib/db";

const CheckoutBookingSchema = z.object({
  full_name: z.string().min(2).max(100).transform(sanitizeString),
  phone: z.string().min(7).max(30).transform(sanitizeString),
  email: z.string().email().max(120).transform((v) => sanitizeString(v).toLowerCase()),
  car_name: z.string().min(2).max(120).default("Rolls-Royce Ghost Black Badge").transform(sanitizeString),
  car_price: z.number().int().default(462400),
  booking_date: z.string().min(4).max(30).transform(sanitizeString),
  time_slot: z.string().min(2).max(20).transform(sanitizeString),
  location: z.string().min(2).max(120).default("Beverly Hills Showroom").transform(sanitizeString),
  has_license: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  // Public route with Rate Limit 5/min on booking + Zod validation
  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(`checkout_${ip}`, 5, 60000);
  if (!rateLimit.success) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded (5/min). Please wait ${rateLimit.resetInSeconds}s.`,
        retryAfter: rateLimit.resetInSeconds,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.resetInSeconds) },
      }
    );
  }

  try {
    const body = await req.json();
    const parsed = CheckoutBookingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid booking payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey || secretKey.includes("YOUR_KEY_HERE")) {
      return NextResponse.json(
        { error: "STRIPE_SECRET_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    const data = parsed.data;

    // Authoritative Price Lookup from Neon Postgres vehicles_catalog (Never trust frontend price)
    let verifiedCarPrice = 462400;
    try {
      const catalog = await getCatalogVehicles();
      const matched = catalog.find(
        (v) => v.name.toLowerCase() === data.car_name.toLowerCase()
      );
      if (matched && matched.price > 0) {
        verifiedCarPrice = matched.price;
      }
    } catch {
      verifiedCarPrice = 462400;
    }

    const stripe = new Stripe(secretKey);
    const appUrl = process.env.APP_URL || "http://localhost:3001";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: data.email,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `VEYLORA VIP Test Drive Deposit — ${data.car_name}`,
              description: `Beverly Hills Showroom Reservation ($${verifiedCarPrice.toLocaleString()} DB-verified valuation) · ${data.booking_date} at ${data.time_slot}`,
            },
            unit_amount: 50000, // $500.00 VIP Test Drive Deposit in cents
          },
          quantity: 1,
        },
      ],
      metadata: {
        full_name: data.full_name,
        phone: data.phone,
        email: data.email,
        car_name: data.car_name,
        car_price: String(verifiedCarPrice),
        booking_date: data.booking_date,
        time_slot: data.time_slot,
        location: data.location,
        has_license: String(data.has_license),
      },
      success_url: `${appUrl}/test-drive?checkout=success`,
      cancel_url: `${appUrl}/test-drive?checkout=cancelled`,
    });

    return NextResponse.json({ url: session.url });
  } catch {
    return NextResponse.json(
      { error: "Failed to create Stripe checkout session" },
      { status: 500 }
    );
  }
}
