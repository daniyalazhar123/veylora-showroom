import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { getAllBookings } from "@/lib/db";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "JWT Authentication required for private CRM route." },
      { status: 401 }
    );
  }

  if (session.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden: Admin privileges required to access CRM records." },
      { status: 403 }
    );
  }

  const bookings = await getAllBookings();
  return NextResponse.json({
    success: true,
    count: bookings.length,
    leads: bookings,
  });
}
