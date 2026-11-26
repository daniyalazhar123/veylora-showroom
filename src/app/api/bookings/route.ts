import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { BookingSchema } from "@/lib/validations";
import {
  getAllBookings,
  getBookingsByUserId,
  createBooking,
} from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { logAuditEvent, getClientIp } from "@/lib/audit";

// GET Bookings: User sees only own bookings; Admin sees all
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    if (session.role === "admin") {
      const all = await getAllBookings();
      return NextResponse.json({ bookings: all, count: all.length, role: "admin" });
    } else {
      const userBookings = await getBookingsByUserId(session.id, session.email);
      return NextResponse.json({ bookings: userBookings, count: userBookings.length, role: "user" });
    }
  } catch (error) {
    console.error("Fetch bookings error:", error);
    return NextResponse.json({ error: "Failed to load bookings" }, { status: 500 });
  }
}

// POST Booking: Creates new test drive reservation
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateLimitKey = `booking_${ip}`;

  // Rate Limiting: Max 5 booking attempts per minute
  const rateCheck = checkRateLimit(rateLimitKey, 5, 60000);
  if (!rateCheck.success) {
    await logAuditEvent(
      req,
      { email: "anonymous", role: "guest" },
      "RATE_LIMIT_BLOCKED",
      `Rate limit exceeded on test drive booking reservation form from IP ${ip}`,
      "WARNING"
    );
    return NextResponse.json(
      {
        error: `Concierge limit reached: Maximum reservations allowed per minute. Please wait ${rateCheck.resetInSeconds} seconds before submitting again.`,
        retryAfter: rateCheck.resetInSeconds,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.resetInSeconds) },
      }
    );
  }

  try {
    const body = await req.json();

    // Validate with Zod & Sanitize
    const parsed = BookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Support both logged-in members and VIP guest test drives
    const session = await getServerSession();
    const userId = session?.id || `guest_${Date.now()}`;
    const userEmail = session?.email || data.email;
    const userRole = session?.role || "guest";

    // Create booking in Neon Postgres
    const booking = await createBooking({
      userId,
      userEmail,
      userName: data.fullName,
      userPhone: data.phone,
      vehicleId: data.vehicleId,
      vehicleName: data.vehicleName,
      preferredDate: data.preferredDate,
      preferredTime: data.preferredTime,
      driverLicenseNumber: data.driverLicenseNumber,
      specialRequests: data.specialRequests,
    });

    // Record Audit Log in Neon Postgres Database (Mask PII: license last 4 chars only)
    const maskedLicense = data.driverLicenseNumber
      ? `***${data.driverLicenseNumber.slice(-4)}`
      : "REDACTED";
    await logAuditEvent(
      req,
      { email: userEmail, role: userRole },
      "BOOKING_CREATED",
      `New test drive scheduled for ${data.vehicleName} on ${data.preferredDate} at ${data.preferredTime} (License: ${maskedLicense})`,
      "SUCCESS"
    );

    return NextResponse.json({
      success: true,
      message: "Test drive booking submitted successfully. VIP Concierge will confirm your appointment.",
      booking,
    });
  } catch (error) {
    console.error("Booking submission error:", error);
    return NextResponse.json({ error: "Failed to submit reservation" }, { status: 500 });
  }
}
