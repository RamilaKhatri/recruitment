
import net from "node:net";
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.ts";

net.setDefaultAutoSelectFamily(false);


// Read the database connection string from backend/.env
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing. Check your backend/.env file.");
}

// Create the PostgreSQL adapter required by Prisma 7
const adapter = new PrismaPg({ connectionString });

// Create one Prisma Client instance for the application
const prisma = new PrismaClient({ adapter });

export { prisma };
