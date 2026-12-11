import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(serverRoot, '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z
    .string({ required_error: 'MONGODB_URI is required' })
    .trim()
    .min(1, 'MONGODB_URI cannot be empty')
    .refine(
      (val) => val.startsWith('mongodb://') || val.startsWith('mongodb+srv://'),
      'MONGODB_URI must start with mongodb:// or mongodb+srv://'
    ),
  CORS_ORIGIN: z.string().trim().default('http://localhost:5173'),
  TZ: z.string().trim().default('Asia/Kolkata'),
  SERVE_CLIENT: z
    .enum(['true', 'false'])
    .default('false')
    .transform((val) => val === 'true'),
  ENABLE_BACKUP_RESTORE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((val) => val === 'true'),
  ADMIN_USERNAME: z.string().trim().min(1).default('tilak'),
  ADMIN_PASSWORD: z.string().min(1).default('tilakv'),
  AUTH_SECRET: z
    .string()
    .min(16)
    .default('prime-rope-dev-auth-secret-change-me'),
});

/**
 * Validates process.env against the required schema and returns typed config.
 * @param {Record<string, string | undefined>} rawEnv
 */
export function parseEnv(rawEnv = process.env) {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${formatted}`);
  }
  return {
    ...result.data,
    CORS_ORIGINS: result.data.CORS_ORIGIN.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
}

let env;
try {
  env = parseEnv(process.env);
  process.env.TZ = env.TZ;
} catch (error) {
  console.error(error.message);
  console.error('Hint: Copy server/.env.example to server/.env and configure required variables.');
  process.exit(1);
}

export default env;
