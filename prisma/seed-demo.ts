import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";

const demoAccounts = [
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
    for (const account of demoAccounts) {
      const password = await bcrypt.hash(account.password, 10);

      await prisma.user.upsert({
        where: { email: account.email },
        create: {
          name: account.name,
          email: account.email,
          password,
          role: account.role,
          isDemo: true,
        },
        update: {
          name: account.name,
          password,
          role: account.role,
          isDemo: true,
        },
      });
    }

    console.log("Demo accounts are ready:");
    for (const account of demoAccounts) {
      console.log(
        `${account.role}: ${account.email} / ${account.password}`,
      );
    }
  } catch (error) {
    console.error("Failed to prepare demo accounts:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void main();
