"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookingRecord, AuditLogRecord } from "@/lib/db";
import { Vehicle, formatPrice } from "@/lib/vehicles";
import {
  ShieldCheck,
  Calendar,
  Clock,
  User,
  CheckCircle,
  XCircle,
  RefreshCw,
  LogOut,
  Activity,
  Phone,
  Mail,
  Shield,
  Search,
  Car,
  Plus,
  Trash2,
  DollarSign,
} from "lucide-react";

export default function AdminDashboardPage() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    name: string;
    email: string;
    role: string;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"bookings" | "fleet" | "audit">("bookings");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionProcessingId, setActionProcessingId] = useState<string | null>(null);

  // Add Vehicle Form State
  const [newVehicleName, setNewVehicleName] = useState("");
  const [newVehicleType, setNewVehicleType] = useState<"car" | "bike">("car");
  const [newVehiclePrice, setNewVehiclePrice] = useState("");
  const [newVehicleEngine, setNewVehicleEngine] = useState("");
  const [newVehicleHp, setNewVehicleHp] = useState("");
  const [newVehicleImage, setNewVehicleImage] = useState("");
  const [addingVehicle, setAddingVehicle] = useState(false);

  // Edit Price State (vehicleId -> price input string)
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});
  const [fleetBusyId, setFleetBusyId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const router = useRouter();

  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Current User
      const userRes = await fetch("/api/auth/me", { cache: "no-store" });
      const userData = await userRes.json();
      if (!userData.authenticated || userData.user?.role !== "admin") {
        router.push("/dashboard/user?error=admin_required");
        return;
      }
      setCurrentUser(userData.user);

      // 2. All Bookings
      const bkgRes = await fetch("/api/bookings", { cache: "no-store" });
      const bkgData = await bkgRes.json();
      if (bkgData.bookings) {
        setBookings(bkgData.bookings);
      }

      // 3. Audit Logs
      const logsRes = await fetch("/api/logs", { cache: "no-store" });
      const logsData = await logsRes.json();
      if (logsData.logs) {
        setLogs(logsData.logs);
      }

      // 4. Live Showroom Vehicles Fleet
      const vehRes = await fetch("/api/vehicles", { cache: "no-store" });
      const vehData = await vehRes.json();
      if (Array.isArray(vehData.vehicles)) {
        setVehicles(vehData.vehicles);
        const initialPrices: Record<string, string> = {};
        for (const v of vehData.vehicles) {
          initialPrices[v.id] = String(v.price);
        }
        setPriceEdits(initialPrices);
      }
    } catch (err) {
      console.error("Admin dashboard load failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateStatus = async (
    bookingId: string,
    newStatus: "APPROVED" | "REJECTED" | "COMPLETED",
    notes: string
  ) => {
    setActionProcessingId(bookingId);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          adminNotes: notes,
        }),
      });

      if (res.ok) {
        setStatusMessage({
          type: "success",
          text: `Reservation ${bookingId} updated to ${newStatus}.`,
        });
        await loadData();
      } else {
        const data = await res.json();
        setStatusMessage({
          type: "error",
          text: data.error || "Failed to update booking status.",
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error updating booking.",
      });
    } finally {
      setActionProcessingId(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVehicleName.trim() || !newVehiclePrice) return;
    setAddingVehicle(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newVehicleName.trim(),
          type: newVehicleType,
          price: Number(newVehiclePrice),
          engine: newVehicleEngine.trim() || "Twin-Turbo V8",
          horsepower: newVehicleHp.trim() || "650 HP",
          image: newVehicleImage.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setNewVehicleName("");
        setNewVehiclePrice("");
        setNewVehicleEngine("");
        setNewVehicleHp("");
        setNewVehicleImage("");
        setStatusMessage({
          type: "success",
          text: `${data.vehicle?.name || "Vehicle"} added to Neon DB fleet.`,
        });
        await loadData();
      } else {
        setStatusMessage({
          type: "error",
          text: data.error || "Failed to add vehicle.",
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error adding vehicle.",
      });
    } finally {
      setAddingVehicle(false);
    }
  };

  const handleUpdatePrice = async (id: string) => {
    const newPrice = Number(priceEdits[id]);
    if (!newPrice || newPrice < 500) {
      setStatusMessage({
        type: "error",
        text: "Please enter a valid price ($500+).",
      });
      return;
    }
    setFleetBusyId(id);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/vehicles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, price: newPrice }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMessage({
          type: "success",
          text: `Price for ${id} updated to $${newPrice.toLocaleString()} USD.`,
        });
        await loadData();
      } else {
        setStatusMessage({
          type: "error",
          text: data.error || "Failed to update price.",
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error updating price.",
      });
    } finally {
      setFleetBusyId(null);
    }
  };

  const handleDeleteVehicle = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const confirmDeleteVehicle = async () => {
    if (!deleteTarget) return;
    const { id, name } = deleteTarget;
    setDeleteTarget(null);
    setFleetBusyId(id);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/vehicles?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setStatusMessage({
          type: "success",
          text: `${name} removed from showroom fleet.`,
        });
        await loadData();
      } else {
        const data = await res.json();
        setStatusMessage({
          type: "error",
          text: data.error || "Failed to delete vehicle.",
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error deleting vehicle.",
      });
    } finally {
      setFleetBusyId(null);
    }
  };

  // Filter Bookings
  const filteredBookings = bookings.filter((b) => {
    const matchesStatus = statusFilter === "ALL" || b.status === statusFilter;
    const matchesSearch =
      b.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.vehicleName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.userEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const pendingCount = bookings.filter((b) => b.status === "PENDING").length;
  const approvedCount = bookings.filter((b) => b.status === "APPROVED").length;
  const completedCount = bookings.filter((b) => b.status === "COMPLETED").length;

  return (
    <div className="w-full min-h-screen py-12 bg-[#080809] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Admin Header */}
        <div className="luxury-card rounded-2xl p-6 sm:p-8 mb-10 border border-borderGold/40 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full border-2 border-gold-500/80 bg-gold-500/15 flex items-center justify-center shrink-0 shadow-gold">
              <ShieldCheck className="w-7 h-7 text-gold-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Executive Admin Portal
                </h1>
                <span className="bg-gold-500 text-black text-[10px] font-mono tracking-widest uppercase px-2.5 py-0.5 rounded-full font-bold">
                  DIRECTOR ACCESS
                </span>
              </div>
              <p className="text-xs text-neutral-400 font-mono mt-1">
                Active Administrator: <span className="text-gold-300 font-medium">{currentUser?.name}</span> ({currentUser?.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadData}
              title="Refresh Showroom Ledger"
              className="p-2.5 rounded-lg border border-borderGold/30 text-neutral-300 hover:text-gold-300 hover:bg-surface-raised transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button
              onClick={handleLogout}
              className="px-3.5 py-2.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs uppercase font-mono tracking-wider flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Status Feedback Banner */}
        {statusMessage && (
          <div
            className={`mb-6 p-4 rounded-xl border text-xs font-mono flex items-center justify-between ${
              statusMessage.type === "success"
                ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-300"
                : "bg-red-950/60 border-red-500/50 text-red-300"
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-neutral-400 hover:text-white ml-4"
            >
              ✕
            </button>
          </div>
        )}

        {/* Custom Delete Vehicle Confirm Modal */}
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
            <div className="w-full max-w-md rounded-2xl bg-[#0F1012] border border-[#D4AF37] p-6 space-y-4">
              <h3 className="font-display text-xl font-bold text-white">
                Confirm Fleet Removal
              </h3>
              <p className="text-xs text-neutral-300 leading-relaxed">
                Are you sure you want to remove{" "}
                <span className="text-[#D4AF37] font-semibold">{deleteTarget.name}</span> from
                the VEYLORA showroom fleet?
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-700 text-neutral-300 hover:text-white text-xs font-mono uppercase"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteVehicle}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-mono font-bold uppercase"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <div className="luxury-card rounded-xl p-5 border border-borderGold/30">
            <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block mb-1">
              Total Reservations
            </span>
            <span className="font-display text-3xl font-bold text-white">
              {bookings.length}
            </span>
          </div>

          <div className="luxury-card rounded-xl p-5 border border-amber-500/40 bg-amber-950/20">
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 block mb-1">
              Pending Review
            </span>
            <span className="font-display text-3xl font-bold text-amber-300">
              {pendingCount}
            </span>
          </div>

          <div className="luxury-card rounded-xl p-5 border border-emerald-500/40 bg-emerald-950/20">
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 block mb-1">
              Confirmed Drives
            </span>
            <span className="font-display text-3xl font-bold text-emerald-300">
              {approvedCount}
            </span>
          </div>

          <div className="luxury-card rounded-xl p-5 border border-borderGold/30">
            <span className="text-[10px] font-mono uppercase tracking-wider text-gold-400 block mb-1">
              Completed Drives
            </span>
            <span className="font-display text-3xl font-bold text-white">
              {completedCount}
            </span>
          </div>
        </div>

        {/* View Tabs: Bookings vs Fleet Manager vs Audit Logs */}
        <div className="flex flex-wrap items-center gap-4 border-b border-borderGold/30 mb-8">
          <button
            onClick={() => setActiveTab("bookings")}
            className={`pb-3 text-sm font-display uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "bookings"
                ? "border-gold-400 text-gold-300 font-bold"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Showroom Reservations ({bookings.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("fleet")}
            className={`pb-3 text-sm font-display uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "fleet"
                ? "border-gold-400 text-gold-300 font-bold"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Car className="w-4 h-4" />
            <span>Manage Fleet &amp; Prices ({vehicles.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("audit")}
            className={`pb-3 text-sm font-display uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "audit"
                ? "border-gold-400 text-gold-300 font-bold"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Security Audit Log Ledger ({logs.length})</span>
          </button>
        </div>

        {/* TAB 1: SHOWROOM RESERVATIONS */}
        {activeTab === "bookings" && (
          <div className="space-y-6">
            {/* Search and Status Filters */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search client, vehicle, ref..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg bg-surface border border-borderGold/30 text-xs text-white focus:outline-none focus:border-gold-400"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
                {["ALL", "PENDING", "APPROVED", "REJECTED", "COMPLETED", "CANCELLED"].map(
                  (status) => (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={`px-3 py-1.5 rounded text-[11px] font-mono uppercase tracking-wider transition-all ${
                        statusFilter === status
                          ? "bg-gold-500 text-black font-bold"
                          : "border border-borderGold/30 text-neutral-400 hover:text-white"
                      }`}
                    >
                      {status}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Bookings List */}
            {filteredBookings.length === 0 ? (
              <div className="luxury-card rounded-2xl p-12 text-center text-neutral-400 text-sm border border-borderGold/30">
                No reservations match the specified filter criteria.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBookings.map((bkg) => (
                  <div
                    key={bkg.id}
                    className="luxury-card rounded-2xl p-6 border border-borderGold/30 hover:border-borderGold/60 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                  >
                    {/* Details */}
                    <div className="space-y-3 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-xs font-mono text-gold-400 font-bold uppercase">
                          REF: {bkg.id}
                        </span>
                        <span
                          className={`text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full border ${
                            bkg.status === "APPROVED"
                              ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-300"
                              : bkg.status === "PENDING"
                              ? "bg-amber-950/80 border-amber-500/50 text-amber-300"
                              : bkg.status === "REJECTED" || bkg.status === "CANCELLED"
                              ? "bg-red-950/80 border-red-500/50 text-red-300"
                              : "bg-blue-950/80 border-blue-500/50 text-blue-300"
                          }`}
                        >
                          {bkg.status}
                        </span>
                        <span className="text-[11px] font-mono text-neutral-400">
                          Booked: {new Date(bkg.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h3 className="font-display text-lg font-bold text-white">
                            {bkg.vehicleName}
                          </h3>
                          <div className="flex items-center gap-4 text-xs font-mono text-neutral-300 mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-gold-400" />
                              {bkg.preferredDate}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-gold-400" />
                              {bkg.preferredTime}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1 text-xs font-mono text-neutral-300 border-l border-borderGold/20 pl-4">
                          <div className="flex items-center gap-1.5 text-white font-semibold">
                            <User className="w-3.5 h-3.5 text-gold-400" />
                            {bkg.userName}
                          </div>
                          <div className="flex items-center gap-1.5 text-neutral-400">
                            <Mail className="w-3 h-3 text-neutral-500" />
                            {bkg.userEmail}
                          </div>
                          <div className="flex items-center gap-1.5 text-neutral-400">
                            <Phone className="w-3 h-3 text-neutral-500" />
                            {bkg.userPhone}
                          </div>
                          <div className="text-[11px] text-neutral-400 pt-0.5">
                            License / CNIC: <span className="text-gold-300">{bkg.driverLicenseNumber}</span>
                          </div>
                        </div>
                      </div>

                      {bkg.specialRequests && (
                        <p className="text-xs text-neutral-400 italic bg-surface p-2 rounded border border-borderGold/20">
                          Special Request: &ldquo;{bkg.specialRequests}&rdquo;
                        </p>
                      )}

                      {bkg.adminNotes && (
                        <div className="text-xs text-gold-300/90 font-mono">
                          Admin Dispatch Note: {bkg.adminNotes}
                        </div>
                      )}
                    </div>

                    {/* Admin Action Buttons (Approve / Reject) */}
                    <div className="flex flex-row lg:flex-col items-center justify-end gap-2.5 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-borderGold/20">
                      {bkg.status === "PENDING" && (
                        <>
                          <button
                            onClick={() =>
                              handleUpdateStatus(
                                bkg.id,
                                "APPROVED",
                                "VIP Test Drive Approved by Executive Director"
                              )
                            }
                            disabled={actionProcessingId === bkg.id}
                            className="btn-gold px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-gold w-full justify-center"
                          >
                            <CheckCircle className="w-4 h-4 text-black" />
                            <span>Approve Drive</span>
                          </button>

                          <button
                            onClick={() =>
                              handleUpdateStatus(
                                bkg.id,
                                "REJECTED",
                                "Bay schedule conflicts or invalid credentials"
                              )
                            }
                            disabled={actionProcessingId === bkg.id}
                            className="px-4 py-2 rounded-lg text-xs font-mono uppercase tracking-wider border border-red-500/50 text-red-400 hover:bg-red-500/10 w-full justify-center"
                          >
                            <XCircle className="w-4 h-4 inline mr-1" />
                            Reject
                          </button>
                        </>
                      )}

                      {bkg.status === "APPROVED" && (
                        <button
                          onClick={() =>
                            handleUpdateStatus(
                              bkg.id,
                              "COMPLETED",
                              "Test drive completed successfully"
                            )
                          }
                          disabled={actionProcessingId === bkg.id}
                          className="px-4 py-2 rounded-lg text-xs font-mono uppercase tracking-wider border border-blue-500/50 text-blue-300 hover:bg-blue-500/10 w-full justify-center"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MANAGE FLEET & PRICES (Admin Manual Add, Edit Price, Delete) */}
        {activeTab === "fleet" && (
          <div className="space-y-8">
            {/* Add New Car / Bike Form */}
            <div className="luxury-card rounded-2xl p-6 sm:p-8 border border-[#D4AF37]/50">
              <div className="flex items-center gap-3 mb-5 pb-3 border-b border-[#D4AF37]/25">
                <div className="w-9 h-9 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37] flex items-center justify-center">
                  <Plus className="w-4 h-4 text-[#D4AF37]" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-white">
                    Add New Vehicle to Showroom Fleet
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Manually add any luxury car or superbike directly into Neon Postgres. It appears immediately on /cars, /bikes, and in the AI Concierge.
                  </p>
                </div>
              </div>

              <form onSubmit={handleAddVehicle} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-300 mb-1">
                    Vehicle Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bugatti Tourbillon V16"
                    value={newVehicleName}
                    onChange={(e) => setNewVehicleName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/30 text-white text-xs focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-300 mb-1">
                    Category *
                  </label>
                  <select
                    value={newVehicleType}
                    onChange={(e) => setNewVehicleType(e.target.value as "car" | "bike")}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/30 text-white text-xs focus:outline-none focus:border-[#D4AF37]"
                  >
                    <option value="car">Luxury Car (/cars)</option>
                    <option value="bike">Superbike / Motorcycle (/bikes)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-300 mb-1">
                    Price in USD ($) *
                  </label>
                  <input
                    type="number"
                    required
                    min={500}
                    placeholder="e.g. 462400"
                    value={newVehiclePrice}
                    onChange={(e) => setNewVehiclePrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/30 text-white text-xs focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-300 mb-1">
                    Engine Spec
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 8.3L Naturally Aspirated V16"
                    value={newVehicleEngine}
                    onChange={(e) => setNewVehicleEngine(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/30 text-white text-xs focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-300 mb-1">
                    Horsepower
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 1,800 HP"
                    value={newVehicleHp}
                    onChange={(e) => setNewVehicleHp(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#080809] border border-[#D4AF37]/30 text-white text-xs focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={addingVehicle}
                    className="w-full py-2.5 px-5 rounded-lg bg-[#D4AF37] hover:bg-[#e5c247] text-[#080809] font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4 text-[#080809]" />
                    <span>{addingVehicle ? "Saving to Neon DB..." : "Add Vehicle to Showroom"}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Existing Vehicles List — Edit Price or Delete */}
            <div className="space-y-4">
              {vehicles.map((v) => (
                <div
                  key={v.id}
                  className="luxury-card rounded-xl p-5 border border-[#D4AF37]/30 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37]">
                        {v.type.toUpperCase()}
                      </span>
                      <span className="text-xs font-mono text-neutral-400">ID: {v.id}</span>
                    </div>
                    <h4 className="font-display text-xl font-bold text-white">{v.name}</h4>
                    <p className="text-xs text-neutral-400 font-mono">
                      {v.specs?.engine} • {v.specs?.horsepower} • Current Price:{" "}
                      <span className="text-[#D4AF37] font-bold">{formatPrice(v.price)}</span>
                    </p>
                  </div>

                  {/* Manual Price Edit + Delete Controls */}
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <DollarSign className="w-3.5 h-3.5 text-[#D4AF37] absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="number"
                          min={500}
                          value={priceEdits[v.id] ?? String(v.price)}
                          onChange={(e) =>
                            setPriceEdits((prev) => ({ ...prev, [v.id]: e.target.value }))
                          }
                          className="w-32 pl-7 pr-2.5 py-2 rounded-lg bg-[#080809] border border-[#D4AF37]/40 text-white text-xs font-mono focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={fleetBusyId === v.id}
                        onClick={() => handleUpdatePrice(v.id)}
                        className="px-3.5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#e5c247] text-[#080809] text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        {fleetBusyId === v.id ? "Saving..." : "Update Price"}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={fleetBusyId === v.id}
                      onClick={() => handleDeleteVehicle(v.id, v.name)}
                      className="px-3.5 py-2 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: AUDIT LOG MONITOR (Prompt Requirement 8) */}
        {activeTab === "audit" && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-surface border border-borderGold/40 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-gold-400" />
                  Immutable Security Audit Ledger
                </h3>
                <p className="text-xs text-neutral-400">
                  Every sign-in, sign-out, test drive reservation, rate limit block, and administrative approval/rejection is stored persistently in the database ledger.
                </p>
              </div>
              <span className="text-xs font-mono text-gold-400">{logs.length} Entries Logged</span>
            </div>

            <div className="luxury-card rounded-2xl overflow-hidden border border-borderGold/30">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-[#111215] text-gold-400 uppercase tracking-wider text-[10px] border-b border-borderGold/30">
                    <tr>
                      <th className="p-4">Timestamp</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Actor</th>
                      <th className="p-4">Details</th>
                      <th className="p-4">IP Address</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderGold/20 text-neutral-300">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-surface-raised transition-colors">
                        <td className="p-4 whitespace-nowrap text-neutral-400">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="p-4 font-bold text-white whitespace-nowrap">
                          {log.action}
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          <span className="text-gold-300">{log.actorEmail}</span>
                          <span className="text-[10px] text-neutral-400 block uppercase">
                            [{log.actorRole}]
                          </span>
                        </td>
                        <td className="p-4 max-w-md text-neutral-300">
                          {log.details}
                        </td>
                        <td className="p-4 text-neutral-400 whitespace-nowrap">
                          {log.ipAddress}
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              log.status === "SUCCESS"
                                ? "bg-emerald-950 text-emerald-400 border border-emerald-500/40"
                                : log.status === "WARNING"
                                ? "bg-amber-950 text-amber-400 border border-amber-500/40"
                                : "bg-red-950 text-red-400 border border-red-500/40"
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
