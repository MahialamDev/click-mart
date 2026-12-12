"use client";

import { logout } from "@/redux/features/auth/authSlice";
import { useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { toast } from "react-hot-toast";
import { logoutUser } from "@/lib/client-auth";

interface Props {
  className: string;
  onStart?: () => void;
}

export default function DashboardLogoutButton({ className, onStart }: Props) {
  const dispatch = useDispatch();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleLogout = async () => {
    if (busy) return;
    onStart?.();
    setBusy(true);
    try {
      await logoutUser();
      dispatch(logout());
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("Dashboard logout failed:", error);
      toast.error("Unable to log out. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleLogout()}
      disabled={busy}
      className={className}
    >
      {busy ? (
        <span className="loading loading-spinner loading-sm" />
      ) : (
        <LogOut className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{busy ? "Signing Out..." : "Sign Out"}</span>
    </button>
  );
}
