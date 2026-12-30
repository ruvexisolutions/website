"use client";

import React from "react";
import { RuvexiApi } from "@/lib/api-client";
import { CheckCircle2, LogOut, MapPin, Navigation } from "lucide-react";

export function StaffCheckInBanner() {
  const [geoStatus, setGeoStatus] = React.useState<any>(null);
  const [geoBusy, setGeoBusy] = React.useState(false);
  const [geoMsg, setGeoMsg] = React.useState("");

  const readBrowserGps = () =>
    new Promise<{ latitude: number; longitude: number; accuracyMeters?: number }>((resolve, reject) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        reject(new Error("Location access is unavailable in this browser."));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracyMeters: pos.coords.accuracy,
          }),
        (err) => reject(new Error(err.message || "Please enable GPS location.")),
        { enableHighAccuracy: true, timeout: 12000 }
      );
    });

  const syncStaffLocation = React.useCallback(async (withGps: boolean) => {
    try {
      const statusRes = await RuvexiApi.getMyGeofenceStatus();
      setGeoStatus(statusRes);
      if (withGps && statusRes?.geofence?.active && statusRes?.isClockedIn) {
        const coords = await readBrowserGps();
        const pingRes = await RuvexiApi.staffLocationPing(coords);
        setGeoStatus((prev: any) => ({ ...(prev || {}), ...pingRes }));
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  React.useEffect(() => {
    syncStaffLocation(true);
    const timer = setInterval(() => syncStaffLocation(true), 45000);
    return () => clearInterval(timer);
  }, [syncStaffLocation]);

  const handleCheckInOut = async () => {
    setGeoBusy(true);
    setGeoMsg("");
    try {
      const coords = await readBrowserGps().catch(() => null);
      if (geoStatus?.isClockedIn) {
        const res = await RuvexiApi.staffCheckOut(coords || undefined);
        setGeoStatus((prev: any) => ({ ...(prev || {}), ...res }));
        setGeoMsg("Checked out successfully.");
      } else {
        const res = await RuvexiApi.staffCheckIn(coords || undefined);
        setGeoStatus((prev: any) => ({ ...(prev || {}), ...res }));
        setGeoMsg("Checked in inside salon radius.");
      }
    } catch (err: any) {
      setGeoMsg(err?.message || "Location verification failed.");
    } finally {
      setGeoBusy(false);
    }
  };

  if (!geoStatus?.linkedStaff) return null;

  return (
    <div
      className={`mb-5 p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
        geoStatus.isOnline
          ? "bg-emerald-500/10 border-emerald-500/30"
          : geoStatus.outOfBounds
          ? "bg-red-500/10 border-red-500/30"
          : "bg-[#FBF8F2] border-[#D9C8B3]"
      }`}
    >
      <div className="space-y-0.5">
        <p
          className={`text-xs font-bold flex items-center gap-1.5 ${
            geoStatus.isOnline
              ? "text-emerald-800"
              : geoStatus.outOfBounds
              ? "text-red-700"
              : "text-[#36251D]"
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          {geoStatus.isOnline
            ? `Online in Salon${
                geoStatus.lastDistanceMeters != null
                  ? ` (${Math.round(geoStatus.lastDistanceMeters)}m from pin)`
                  : ""
              }`
            : geoStatus.outOfBounds
            ? `Offline — Out of bounds (Left at ${geoStatus.leftGeofenceLabel || "unknown"}${
                geoStatus.lastDistanceMeters != null
                  ? `, ${Math.round(geoStatus.lastDistanceMeters)}m away`
                  : ""
              })`
            : geoStatus.isClockedIn
            ? geoStatus.presenceReason || "Location verification required"
            : "Offline — Checked Out"}
        </p>
        <p className="text-[11px] font-mono text-[#756257]">
          {geoStatus?.geofence?.active
            ? `Allowed radius: ${geoStatus.geofence.radiusMeters || 100}m • Attendance verified inside the salon.`
            : "Salon GPS pin not set yet — check in/out is still logged for attendance."}
          {geoMsg ? ` • ${geoMsg}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {geoStatus.isClockedIn && (
          <button
            type="button"
            onClick={() => syncStaffLocation(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#36251D]/30 bg-[#FBF8F2] text-[#36251D] text-xs font-bold cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" /> Verify GPS
          </button>
        )}
        <button
          type="button"
          disabled={geoBusy}
          onClick={handleCheckInOut}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 ${
            geoStatus.isClockedIn
              ? "bg-red-600 text-white hover:bg-red-700"
              : "bg-[#36251D] text-[#F2E7D5] hover:bg-[#241710]"
          }`}
        >
          {geoStatus.isClockedIn ? (
            <LogOut className="w-3.5 h-3.5" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5" />
          )}
          {geoBusy ? "Checking..." : geoStatus.isClockedIn ? "Check Out" : "Check In"}
        </button>
      </div>
    </div>
  );
}
