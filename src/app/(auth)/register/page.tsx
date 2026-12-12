"use client";
import React, { useState, ChangeEvent } from "react";
import { useEffect } from "react";
import Image from "next/image";
import { Eye, EyeOff, ArrowRight, Camera, User } from "lucide-react";
import { useForm, UseFormRegister, FieldErrors } from "react-hook-form";
import GoogleLoginBtn from "@/components/UI/GoogleLoginBtn";
import axios from "axios";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import axiosInstance from "@/Hooks/axiosInstance";
import Link from "next/link";



type RegisterFormData = {
  name: string;
  email: string;
  password: string;
  profileImage?: FileList;
};

type CustomInputProps = {
  label: string;
  name: keyof RegisterFormData;
  type?: string;
  placeholder: string;
  required?: boolean;
  register: UseFormRegister<RegisterFormData>;
  errors?: FieldErrors<RegisterFormData>;
};

// Simple Single-purpose Custom Input
const CustomInput = ({
  label,
  name,
  type = "text",
  placeholder,
  required = false,
  register,
  errors,
}: CustomInputProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-base-content">
        {label} {required && <span className="text-error">*</span>}
      </label>
      <div className="relative">
        <input
          type={isPassword ? (showPassword ? "text" : "password") : type}
          placeholder={placeholder}
          {...register(name, {
            required: required ? `${label} is required` : false,
            ...(type === "email" && {
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: "Invalid email address",
              },
            }),
            ...(type === "password" && {
              minLength: {
                value: 6,
                message: "Password must be at least 6 characters",
              },
            }),
          })}
          className="w-full px-4 py-2.5 bg-base-200 border border-base-300 rounded-xl text-base-content placeholder:text-base-content/50 text-sm focus:bg-base-100 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-3 text-base-content/50 hover:text-base-content focus:outline-none"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {errors && errors[name] && (
        <p className="text-xs text-error font-medium">
          {errors[name]?.message as string}
        </p>
      )}
    </div>
  );
};

const RegisterPage = () => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false); // State to manage loading
  const router = useRouter()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RegisterFormData>();

  // Image Upload Preview Handler
  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImagePreview(URL.createObjectURL(file));
    }
  };

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleFormSubmit = async (data: RegisterFormData) => {
    try {
      setLoading(true);
      let imageUrl: string | undefined;

      if (data.profileImage?.[0]) {
        const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
        const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
        if (!cloudName || !uploadPreset) {
          throw new Error("Profile image uploads are not configured.");
        }

        const formData = new FormData();
        formData.append("file", data.profileImage[0]);
        formData.append("upload_preset", uploadPreset);

        const imageRes = await axios.post(
          `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
          formData,
        );
        imageUrl = imageRes.data.secure_url;
      }

      const response = await axiosInstance.post("/auth/register", {
        name: data.name,
        email: data.email,
        password: data.password,
        imageUrl,
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Failed to create account.");
      }

      toast.success("Account created successfully!");
      reset();
      setImagePreview(null);
      router.push("/login");
    } catch (error) {
      console.error("Account registration failed:", error);
      toast.error(
        axios.isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message || "Failed to create account."
          : error instanceof Error
            ? error.message
            : "Failed to create account.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-base-100 p-8 rounded-3xl border border-base-300 shadow-xl">
        {/* Header */}
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-extrabold text-base-content">
            Create Account
          </h2>
          <p className="text-sm text-base-content/60">
            Join <span className="text-secondary font-semibold">ClickMart</span>{" "}
            and start shopping
          </p>
        </div>

        {/* Register Form */}
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
          {/* Profile Image Select Option */}
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="relative w-24 h-24 rounded-full border-2 border-dashed border-base-300 flex items-center justify-center bg-base-200 overflow-hidden group hover:border-primary transition-colors">
              {imagePreview ? (
                <Image
                  src={imagePreview}
                  alt="Profile Preview"
                  width={96}
                  height={96}
                  unoptimized
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-10 h-10 text-base-content/50" />
              )}

              {/* Overlay Icon */}
              <label
                htmlFor="profileImage"
                className="absolute inset-0 bg-secondary/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-secondary-content cursor-pointer transition-opacity"
              >
                <Camera className="w-6 h-6" />
              </label>
            </div>

            <label
              htmlFor="profileImage"
              className="text-xs font-semibold text-secondary hover:text-base-content cursor-pointer"
            >
              {imagePreview
                ? "Change Profile Picture"
                : "Upload Profile Picture"}
            </label>

            <input
              id="profileImage"
              type="file"
              accept="image/*"
              className="hidden"
              {...register("profileImage", {
                onChange: handleImageChange,
              })}
            />
          </div>

          <CustomInput
            label="Full Name"
            name="name"
            type="text"
            placeholder="John Doe"
            required
            register={register}
            errors={errors}
          />

          <CustomInput
            label="Email Address"
            name="email"
            type="email"
            placeholder="name@example.com"
            required
            register={register}
            errors={errors}
          />

          <CustomInput
            label="Password"
            name="password"
            type="password"
            placeholder="••••••••"
            required
            register={register}
            errors={errors}
          />

          {/* Terms & Conditions */}
          <div className="flex items-center text-sm">
            <label className="flex items-center gap-2 text-base-content/80 cursor-pointer">
              <input
                type="checkbox"
                required
                className="checkbox checkbox-sm checkbox-primary border-base-300"
              />
              <span>
                I agree to the{" "}
                <a href="#" className="text-secondary hover:text-base-content hover:underline">
                  Terms of Service
                </a>
              </span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className={`btn btn-primary w-full flex items-center justify-center gap-2 py-3 px-4 font-semibold rounded-xl shadow-lg transition-all duration-200 ${loading ? "opacity-50 cursor-not-allowed" : ""}`}
            disabled={loading}
          >
            {loading ? <p>Creating Account </p> : <p>Create Account</p>}
            {loading ? <span className="loading loading-bars loading-xs"></span> : <ArrowRight className="h-4 w-4" />}
           
          </button>
        </form>

        {/* Footer Link */}
        <p className="text-center text-sm text-base-content/60">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-secondary hover:text-base-content transition-colors"
          >
            Sign in
          </Link>
        </p>

        <div>
          <GoogleLoginBtn callbackUrl='/' className="w-full" />
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
