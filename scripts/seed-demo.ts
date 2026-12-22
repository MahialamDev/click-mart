// npx tsx scripts/seed-demo.ts ----------scripct run

import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../src/lib/prisma";

const demoUsers = [
  {
    name: "Demo Admin",
    email: "admin@demo.com",
    password: "DemoAdmin123!",
    role: "ADMIN",
  },
  {
    name: "Demo Seller",
    email: "seller@demo.com",
    password: "DemoSeller123!",
    role: "SELLER",
  },
  {
    name: "Demo User",
    email: "user@demo.com",
    password: "DemoUser123!",
    role: "USER",
  },
] as const;

async function main(): Promise<void> {
  try {
    for (const user of demoUsers) {
      const password = await bcrypt.hash(user.password, 10);

      await prisma.user.upsert({
        where: { email: user.email },
        create: {
          name: user.name,
          email: user.email,
          password,
          role: user.role,
          isDemo: true,
        },
        update: {
          name: user.name,
          password,
          role: user.role,
          isDemo: true,
        },
      });
    }

    console.log("Demo users are ready (isDemo: true):");
    for (const user of demoUsers) {
      console.log(`${user.email} / ${user.password}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error("Failed to seed demo users:", error);
  process.exitCode = 1;
});