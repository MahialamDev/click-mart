"use client";

import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import { setUser } from "@/redux/features/auth/authSlice";
import axiosInstance from "@/Hooks/axiosInstance";
import { toast } from "react-hot-toast";
import DeviceInfo from "@/components/DeviceInfo";
import Image from "next/image";
import {
  Mail,
  ShieldCheck,
  Calendar,
  Pencil,
  X,
  User as UserIcon,
  Camera,
  Sparkles,
  UserCheck,
} from "lucide-react";

const ProfilePage = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch();

  // Edit Modal State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Edit Form Inputs State
  const [formData, setFormData] = useState({
    name: user?.name || "",
    imageUrl: user?.imageUrl || "",
  });

  const handleOpenProfile = () => {
    setFormData({
      name: user?.name || "",
      imageUrl: user?.imageUrl || "",
    });
    setIsEditOpen(true);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Sign in to update your profile.");
      return;
    }

    try {
      setIsSaving(true);
      const response = await axiosInstance.patch(`/users/${user.id}`, {
        name: formData.name.trim(),
        imageUrl: formData.imageUrl.trim() || null,
      });
      const updatedUser = response.data?.data;
      if (!updatedUser) {
        throw new Error("The updated profile was not returned.");
      }

      dispatch(setUser(updatedUser));
      setIsEditOpen(false);
      toast.success("Profile updated.");
    } catch (error) {
      console.error("Profile update failed:", error);
      toast.error("Unable to update your profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  // Date Formatting
  const formattedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        timeZone: "UTC",
      })
    : "N/A";

  return (
    <div className="min-h-screen bg-base-200 py-6 font-sans text-base-content sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto space-y-6 sm:space-y-8">
        {/* Main Profile Header Card */}
        <div className="relative overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-xl sm:rounded-3xl">
          {/* Gradient Cover Banner */}
          <div className="relative h-32 overflow-hidden bg-gradient-to-r from-secondary via-neutral to-secondary sm:h-60">
            {/* Background Decorative Element */}
            <div className="absolute inset-0 bg-[radial-gradient(var(--color-primary)_1px,transparent_1px)] opacity-15 [background-size:16px_16px]"></div>

            {/* Edit Button */}
            <button
              type="button"
              onClick={handleOpenProfile}
              className="absolute right-3 top-3 flex items-center gap-2 rounded-xl border border-secondary-content/20 bg-base-100/15 px-3 py-2 text-xs font-semibold text-secondary-content shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-base-100/30 active:scale-95 sm:right-5 sm:top-5 sm:rounded-2xl sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Pencil className="h-4 w-4 text-primary" />
              Edit Profile
            </button>
          </div>

          {/* Profile Details Bar */}
          <div className="relative px-4 pb-6 pt-0 sm:px-10 sm:pb-8">
            <div className="-mt-14 mb-4 flex flex-col items-center justify-between gap-4 sm:-mt-24 sm:mb-6 sm:flex-row sm:items-end sm:gap-6">
              {/* Profile Image Avatar */}
              <div className="group relative">
                <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border-4 border-base-100 bg-secondary text-secondary-content shadow-2xl transition-all duration-300 group-hover:scale-[1.02] sm:h-40 sm:w-40 sm:rounded-3xl">
                  {user?.imageUrl ? (
                    <Image
                      src={user.imageUrl}
                      alt={user?.name || "User Avatar"}
                      fill
                      sizes="(min-width: 640px) 160px, 112px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-secondary to-neutral">
                      <span className="text-4xl font-extrabold tracking-wider text-primary sm:text-5xl">
                        {user?.name?.charAt(0) || "U"}
                      </span>
                    </div>
                  )}
                </div>

                {/* Camera Overlay Icon */}
                <button
                  type="button"
                  onClick={handleOpenProfile}
                  className="absolute bottom-1.5 right-1.5 rounded-xl border-2 border-base-100 bg-primary p-2 text-primary-content shadow-lg transition-transform hover:scale-110 hover:bg-primary/90 active:scale-95 sm:bottom-2 sm:right-2 sm:rounded-2xl sm:p-2.5"
                  title="Change Avatar"
                  aria-label="Change avatar"
                >
                  <Camera className="h-4 w-4" />
                </button>
              </div>

              {/* Badges Stack */}
              <div className="flex flex-wrap items-center justify-center gap-2 sm:self-end">
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-content shadow-md shadow-primary/20 sm:rounded-2xl sm:px-4">
                  <ShieldCheck className="h-4 w-4" />
                  {user?.role || "USER"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-success/30 bg-success/15 px-3 py-1.5 text-xs font-semibold text-success sm:rounded-2xl">
                  <UserCheck className="h-3.5 w-3.5" />
                  Verified Account
                </span>
              </div>
            </div>

            {/* Name & Basic Info */}
            <div className="space-y-1.5 text-center sm:space-y-2 sm:text-left">
              <div className="flex items-center justify-center gap-2 sm:justify-start">
                <h1 className="break-words text-2xl font-black tracking-tight text-base-content sm:text-4xl">
                  {user?.name || "User Name"}
                </h1>
                <Sparkles className="h-5 w-5 shrink-0 animate-pulse text-base-content/70" />
              </div>
              <p className="flex items-center justify-center gap-2 text-sm font-medium text-base-content/70 sm:justify-start">
                <Mail className="h-4 w-4 shrink-0 text-base-content/70" />
                <span className="min-w-0 break-all">
                  {user?.email || "email@example.com"}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Content Layout Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
          {/* Account Overview Card (Left 2 Columns) */}
          <div className="lg:col-span-2">
            <div className="space-y-4 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-xl sm:space-y-6 sm:rounded-3xl sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 pb-3 sm:pb-4">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-base-content sm:text-xl">
                  <span className="inline-block h-6 w-2.5 rounded-full bg-primary"></span>
                  Account Information
                </h2>
                <span className="rounded-xl border border-base-300 bg-base-200 px-3 py-1 text-xs font-semibold text-base-content/70">
                  Electbox Member
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5">
                {/* Full Name */}
                <div className="space-y-1.5 rounded-2xl border border-base-300 bg-base-200/60 p-4 transition-colors hover:border-primary/40 sm:p-5">
                  <span className="text-xs font-bold uppercase tracking-wider text-base-content/50">
                    Full Name
                  </span>
                  <p className="break-words text-base font-bold text-base-content">
                    {user?.name || "N/A"}
                  </p>
                </div>

                {/* Email Address */}
                <div className="space-y-1.5 rounded-2xl border border-base-300 bg-base-200/60 p-4 transition-colors hover:border-primary/40 sm:p-5">
                  <span className="text-xs font-bold uppercase tracking-wider text-base-content/50">
                    Email Address
                  </span>
                  <p className="break-all text-base font-bold text-base-content">
                    {user?.email || "N/A"}
                  </p>
                </div>

                {/* Account Role */}
                <div className="space-y-1.5 rounded-2xl border border-base-300 bg-base-200/60 p-4 transition-colors hover:border-primary/40 sm:p-5">
                  <span className="text-xs font-bold uppercase tracking-wider text-base-content/50">
                    Account Role
                  </span>
                  <div className="pt-0.5">
                    <span className="inline-block rounded-xl bg-secondary px-3 py-1 text-xs font-bold text-secondary-content shadow-sm">
                      {user?.role || "USER"}
                    </span>
                  </div>
                </div>

                {/* Joined Date */}
                <div className="space-y-1.5 rounded-2xl border border-base-300 bg-base-200/60 p-4 transition-colors hover:border-primary/40 sm:p-5">
                  <span className="text-xs font-bold uppercase tracking-wider text-base-content/50">
                    Joined Date
                  </span>
                  <p className="flex items-center gap-2 text-base font-bold text-base-content">
                    <Calendar className="h-4 w-4 shrink-0 text-base-content/70" />
                    {formattedDate}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Device Information Card (Right 1 Column) */}
          <div className="lg:col-span-1">
            <DeviceInfo />
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit profile"
          className="animate-fadeIn fixed inset-0 z-50 flex items-center justify-center bg-secondary/80 p-4 backdrop-blur-md"
        >
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-5 overflow-y-auto rounded-2xl border border-base-300 bg-base-100 p-5 shadow-2xl sm:space-y-6 sm:rounded-3xl sm:p-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-base-300 pb-4">
              <h3 className="flex items-center gap-2 text-lg font-bold text-base-content sm:text-xl">
                <Pencil className="h-5 w-5 text-base-content/70" />
                Edit Profile
              </h3>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                aria-label="Close"
                className="rounded-xl p-2 text-base-content/50 transition-colors hover:bg-base-200 hover:text-base-content"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveProfile} className="space-y-4 sm:space-y-5">
              {/* Name Field */}
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-2 block text-xs font-bold uppercase tracking-wider text-base-content/70"
                >
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-3.5 h-5 w-5 text-base-content/40" />
                  <input
                    id="profile-name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full rounded-2xl border border-base-300 bg-base-200 py-3 pl-11 pr-4 text-sm font-semibold text-base-content transition-all placeholder:text-base-content/40 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Enter your name"
                    required
                  />
                </div>
              </div>

              {/* Image URL Field */}
              <div>
                <label
                  htmlFor="profile-image"
                  className="mb-2 block text-xs font-bold uppercase tracking-wider text-base-content/70"
                >
                  Profile Image URL
                </label>
                <div className="relative">
                  <Camera className="absolute left-3.5 top-3.5 h-5 w-5 text-base-content/40" />
                  <input
                    id="profile-image"
                    type="text"
                    name="imageUrl"
                    value={formData.imageUrl}
                    onChange={handleInputChange}
                    className="w-full rounded-2xl border border-base-300 bg-base-200 py-3 pl-11 pr-4 text-sm font-semibold text-base-content transition-all placeholder:text-base-content/40 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3 border-t border-base-300 pt-4 sm:flex sm:items-center sm:justify-end sm:pt-5">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  disabled={isSaving}
                  className="rounded-2xl px-5 py-2.5 text-xs font-bold text-base-content/70 transition-colors hover:bg-base-200 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-2xl border-none bg-primary px-6 py-2.5 text-xs font-bold text-primary-content shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 active:scale-95 disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;