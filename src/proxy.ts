import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "./lib/auth";

const protectedRoutes = ["/dashboard"];
const authRoutes = ["/login", "/register"];
const blockedDemoMethods = ["DELETE"]; // চাইলে "PATCH", "PUT" ও যোগ করতে পারেন

export async function proxy(request: NextRequest) {
  const user = await getCurrentUser();
  const pathname = request.nextUrl.pathname;
  const method = request.method;

  // ১. Demo ইউজারদের জন্য গ্লোবাল API প্রোটেকশন (DELETE ব্লক)
  if (
    pathname.startsWith("/api/") &&
    !pathname.startsWith("/api/auth") &&
    user?.isDemo &&
    blockedDemoMethods.includes(method)
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "Action disabled in demo mode. Recruiter accounts are read-only.",
      },
      { status: 403 }
    );
  }

  // ২. লগইন না করা থাকলে ড্যাশবোর্ড প্রোটেক্ট করা
  if (protectedRoutes.some((route) => pathname.startsWith(route))) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set(
        "callbackUrl",
        request.nextUrl.pathname + request.nextUrl.search
      );
      return NextResponse.redirect(loginUrl);
    }
  }

  // ৩. আগে থেকেই লগইন করা থাকলে login/register পেজ থেকে dashboard-এ পাঠানো
  if (user && authRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/login/:path*",
    "/register/:path*",
    "/api/:path*", // Demo DELETE ব্লক করার জন্য এটি জরুরি
  ],
};