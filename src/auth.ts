/**
 * Realistic `betterAuth()` config that yields a narrow `Auth<typeof options>` generic.
 * This is what triggers issue #2 — see ../README.md.
 */
import { betterAuth } from 'better-auth';

export const auth = betterAuth({
  baseURL: 'http://localhost:3000',
  basePath: '/api/auth',
  secret: 'dev-secret-32-bytes-replace-in-prod',
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => {
      console.log(`reset for ${user.email}: ${url}`);
    },
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      console.log(`verify for ${user.email}: ${url}`);
    },
    sendOnSignUp: true,
  },
  trustedOrigins: ['http://localhost:3001'],
});
