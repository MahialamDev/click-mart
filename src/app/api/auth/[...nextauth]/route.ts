import { generateAccessToken, generateRefreshToken } from "@/lib/jwt";
import prisma from "@/lib/prisma";
import NextAuth, { type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { cookies } from "next/headers";

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET,
  debug: process.env.NODE_ENV === "development",

  // NextAuth-এর নিজস্ব সেশন মিনিমাল রাখা হলো, কারণ আপনার কাস্টম JWT কুকিই আসল অথেনটিকেশন
  session: {
    strategy: "jwt",
    maxAge: 60, // ১ মিনিট পর NextAuth-এর টেম্পোরারি সেশন এমনিতেই এক্সপায়ার হয়ে যাবে
  },

  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: "select_account",
        },
      },
    }),
  ],

  callbacks: {
    async signIn({ user, account }) {
      // শুধুমাত্র Google প্রোভাইডার এবং ভ্যালিড ইমেইল অ্যালাউ করবে
      if (account?.provider !== "google" || !user.email) {
        return false;
      }

      try {
        // ১. ডাটাবেসে ইউজার চেক করা
        let dbUser = await prisma.user.findUnique({
          where: {
            email: user.email,
          },
        });

        // ২. ইউজার না থাকলে নতুন অ্যাকাউন্ট তৈরি করা
        if (!dbUser) {
          dbUser = await prisma.user.create({
            data: {
              name: user.name || "Google User",
              email: user.email,
              password: null,
              imageUrl: user.image || null,
            },
          });
        }

        // ৩. আপনার নিজস্ব accessToken এবং refreshToken জেনারেট করা
        const tokenPayload = {
          userId: dbUser.id,
          email: dbUser.email,
          role: dbUser.role,
        };

        const accessToken = await generateAccessToken(tokenPayload);
        const refreshToken = await generateRefreshToken(tokenPayload);

        // ৪. আপনার নিজস্ব HTTP-Only কুকিতে টোকেন সেট করা (Email Login-এর মতো হুবহু এক)
        const cookieStore = await cookies();

        cookieStore.set("accessToken", accessToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 60 * 15, // 15 minutes
          path: "/",
        });

        cookieStore.set("refreshToken", refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 60 * 60 * 24 * 7, // 7 days
          path: "/",
        });

        return true;
      } catch (error) {
        console.error("Google Sign-In Error:", error);
        return false;
      }
    },
  },

  pages: {
    signIn: "/login", // কোনো এরর হলে বা লগইন লাগলে আপনার কাস্টম লগইন পেজে পাঠাবে
    error: "/login",
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
