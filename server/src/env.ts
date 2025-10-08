import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default("3000"),
  HIBOB_API_KEY: z.string().min(1, "HIBOB_API_KEY is required"),
  HIBOB_SERVICE_USER_ID: z.string().min(1, "HIBOB_SERVICE_USER_ID is required"),
  DATABASE_PATH: z.string().default("./punch-in-glow.db"),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
