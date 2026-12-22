'use client';
import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Store,
  UserRound,
} from 'lucide-react';
import { useForm, UseFormRegister, FieldErrors } from 'react-hook-form';
import GoogleLoginBtn from '@/components/UI/GoogleLoginBtn';
import axiosInstance from '@/Hooks/axiosInstance';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDispatch } from 'react-redux';
import { setLoading, setUser } from '@/redux/features/auth/authSlice';
import Link from 'next/link';
import { toast } from 'react-hot-toast';

// form type
type FormData = {
  email: string;
  password: string;
};

type DemoRole = 'ADMIN' | 'SELLER' | 'USER';

const demoAccounts = [
  {
    role: 'ADMIN',
    label: 'Admin',
    description: 'Platform view',
    Icon: ShieldCheck,
  },
  {
    role: 'SELLER',
    label: 'Seller',
    description: 'Store view',
    Icon: Store,
  },
  {
    role: 'USER',
    label: 'Customer',
    description: 'Shopping view',
    Icon: UserRound,
  },
] as const;

type CustomInputProps = {
  label: string;
  name: keyof FormData; // specific name type defined for strict typescript safety
  type?: string;
  placeholder: string;
  required?: boolean;
  register: UseFormRegister<FormData>;
  errors?: FieldErrors<FormData>;
};

// Custom Input Component
const CustomInput = ({
  label,
  name,
  type = 'text',
  placeholder,
  required = false,
  register,
  errors,
}: CustomInputProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-base-content">
        {label} {required && <span className="text-error">*</span>}
      </label>
      <div className="relative">
        <input
          type={isPassword ? (showPassword ? 'text' : 'password') : type}
          placeholder={placeholder}
          {...register(name, {
            required: required ? `${label} is required` : false,
            ...(name === 'email' && {
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: 'Invalid email address',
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
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Show Error Message */}
      {errors && errors[name] && (
        <p className="text-xs text-error font-medium">
          {errors[name]?.message as string}
        </p>
      )}
    </div>
  );
};

const LoginForm = () => {
 
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>();

  const params = useSearchParams();
  const router = useRouter();
  const callbackUrl = params.get("callbackUrl") || "/";
  const dispatch = useDispatch();
  const [btnLoading, setBtnLoading] = useState(false);
  const [loadingDemoRole, setLoadingDemoRole] = useState<DemoRole | null>(null);
  const isBusy = btnLoading || loadingDemoRole !== null;


  // login handler
  const handleFormSubmit = async (data: FormData) => {
    if (isBusy) return;

    try {
      setBtnLoading(true)
      await axiosInstance.post(`/auth/login`, data)
      // Login হওয়ার পর current user আনো
      const response = await axiosInstance.get("/auth/me");
      
      dispatch(setUser(response.data.data));
      dispatch(setLoading(false));
      router.push(callbackUrl)
    } catch {
      setBtnLoading(false)
      toast.error("Invalid email or password");
    } finally { 
      setBtnLoading(false)
    }
     
  
      
  };

  const handleDemoLogin = async (role: DemoRole) => {
    try {
      setLoadingDemoRole(role);
      await axiosInstance.post("/auth/demo-login", { role });
      const response = await axiosInstance.get("/auth/me");

      dispatch(setUser(response.data.data));
      dispatch(setLoading(false));
      router.push(callbackUrl);
    } catch {
      toast.error("Demo account is unavailable. Please try again.");
    } finally {
      setLoadingDemoRole(null);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-base-100 p-8 rounded-3xl border border-base-300 shadow-xl">
        {/* Header */}
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-extrabold text-base-content">Welcome Back</h2>
          <p className="text-sm text-base-content/60">
            Sign in to your <span className="text-secondary font-semibold">ClickMart</span> account
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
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

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 text-base-content/80 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-primary border-base-300"
              />
              Remember me
            </label>
            <a href="#" className="font-medium text-secondary hover:text-base-content transition-colors">
              Forgot password?
            </a>
          </div>

          {/* Submit Button */}
          {/* Submit Button */}
          <button
            type="submit"
            className={`btn btn-primary w-full flex items-center justify-center gap-2 py-3 px-4 font-semibold rounded-xl shadow-lg transition-all duration-200 ${isBusy ? "opacity-50 cursor-not-allowed" : ""}`}
            disabled={isBusy}
          >
            {isBusy ? <p>Signing In </p> : <p>Sign In</p>}
            {isBusy ? <span className="loading loading-bars loading-xs"></span> : <ArrowRight className="h-4 w-4" />}
           
          </button>
        </form>

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-base-300" />
            <span className="text-xs font-medium text-base-content/50">OR TRY A DEMO</span>
            <span className="h-px flex-1 bg-base-300" />
          </div>
          <p className="text-center text-xs text-base-content/60">
            Quick, read-only access for recruiters and reviewers
          </p>
          <div className="grid grid-cols-3 gap-2">
            {demoAccounts.map(({ role, label, description, Icon }) => (
              <button
                key={role}
                type="button"
                className="btn btn-outline h-auto min-h-24 flex-col gap-1 px-2 py-3"
                disabled={isBusy}
                onClick={() => void handleDemoLogin(role)}
                aria-label={`Continue as demo ${label}`}
              >
                {loadingDemoRole === role ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : (
                  <Icon className="h-5 w-5" />
                )}
                <span className="text-sm">{label}</span>
                <span className="text-[10px] font-normal opacity-70">{description}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Footer Link */}
        <p className="text-center text-sm text-base-content/60">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-semibold text-secondary hover:text-base-content transition-colors">
            Create one now
          </Link>
        </p>

        <GoogleLoginBtn callbackUrl={callbackUrl} />
      </div>
    </div>
  );
};

export default LoginForm;