import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { sanitizeString } from "@/lib/validations";
import {
  getCatalogVehicles,
  addCatalogVehicle,
  updateCatalogVehiclePrice,
  deleteCatalogVehicle,
} from "@/lib/db";
import { logAuditEvent } from "@/lib/audit";

const CreateVehicleSchema = z.object({
  name: z.string().min(2).max(120).transform(sanitizeString),
  type: z.enum(["car", "bike"]).default("car"),
  price: z.coerce.number().int().min(500).max(50000000),
  engine: z.string().min(2).max(120).default("Twin-Turbo V8").transform(sanitizeString),
  horsepower: z.string().min(2).max(60).default("600 HP").transform(sanitizeString),
  image: z.string().max(300).optional(),
});

const UpdateVehiclePriceSchema = z.object({
  id: z.string().min(1).max(120).transform(sanitizeString),
  price: z.coerce.number().int().min(500).max(50000000),
  name: z.string().min(2).max(120).optional().transform((v) => (v ? sanitizeString(v) : undefined)),
});

// Public GET: returns live Neon DB fleet (Cars + Bikes)
export async function GET(req: NextRequest) {
  try {
    const typeParam = req.nextUrl.searchParams.get("type");
    const typeFilter =
      typeParam === "car" || typeParam === "bike" ? typeParam : undefined;
    const vehicles = await getCatalogVehicles(typeFilter);

    return NextResponse.json({
      success: true,
      count: vehicles.length,
      vehicles,
    });
  } catch (error) {
    console.error("Failed to load vehicles:", error);
    return NextResponse.json(
      { error: "Failed to load vehicles from Neon database." },
      { status: 500 }
    );
  }
}

// Admin-Only POST: manually add a new Car or Bike to Neon DB
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json(
        { error: "Admin privilege required to add vehicles." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = CreateVehicleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const created = await addCatalogVehicle(parsed.data);

    await logAuditEvent(
      req,
      { email: session.email, role: session.role },
      "BOOKING_APPROVED",
      `[Fleet Manager] Admin added new ${created.type}: ${created.name} ($${created.price.toLocaleString()})`,
      "SUCCESS"
    );

    return NextResponse.json({
      success: true,
      message: `${created.name} added to showroom fleet.`,
      vehicle: created,
    });
  } catch (error) {
    console.error("Add vehicle error:", error);
    return NextResponse.json({ error: "Failed to add vehicle." }, { status: 500 });
  }
}

// Admin-Only PATCH: manually change vehicle price (or name) in Neon DB
export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json(
        { error: "Admin privilege required to change vehicle prices." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = UpdateVehiclePriceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid price update payload", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const ok = await updateCatalogVehiclePrice(
      parsed.data.id,
      parsed.data.price,
      parsed.data.name
    );

    if (!ok) {
      return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
    }

    await logAuditEvent(
      req,
      { email: session.email, role: session.role },
      "BOOKING_APPROVED",
      `[Fleet Manager] Admin updated price for ${parsed.data.id} to $${parsed.data.price.toLocaleString()} USD`,
      "SUCCESS"
    );

    return NextResponse.json({
      success: true,
      message: "Vehicle price updated in Neon Postgres.",
    });
  } catch (error) {
    console.error("Update vehicle price error:", error);
    return NextResponse.json({ error: "Failed to update vehicle price." }, { status: 500 });
  }
}

// Admin-Only DELETE: remove vehicle from showroom fleet
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json(
        { error: "Admin privilege required to delete vehicles." },
        { status: 403 }
      );
    }

    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Vehicle ID is required." }, { status: 400 });
    }

    await deleteCatalogVehicle(sanitizeString(id));

    await logAuditEvent(
      req,
      { email: session.email, role: session.role },
      "BOOKING_REJECTED",
      `[Fleet Manager] Admin deleted vehicle ${id} from showroom fleet.`,
      "WARNING"
    );

    return NextResponse.json({
      success: true,
      message: "Vehicle removed from showroom fleet.",
    });
  } catch (error) {
    console.error("Delete vehicle error:", error);
    return NextResponse.json({ error: "Failed to delete vehicle." }, { status: 500 });
  }
}
