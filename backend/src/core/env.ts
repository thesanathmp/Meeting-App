import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string(),
  REDIS_URL: z.string().optional(),
  JWT_SECRET: z.string(),
  CORS_ORIGIN: z.string().default('*'),
  WEBRTC_API_KEY: z.string().optional(),
  WEBRTC_SECRET: z.string().optional(),
  WEBRTC_PROVIDER: z.enum(['agora', 'twilio', 'generic']).default('generic'),
  APPID: z.string(),
  APP_Certificate: z.string(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
});

// Use .parse() to guarantee that 'env' matches the schema exactly or throws an error.
// This ensures properties like JWT_SECRET are seen as 'string', not 'string | undefined'.
export const env = envSchema.parse(process.env);
