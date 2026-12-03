import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import { DEFAULT_CATEGORIES } from "./default-categories";
import { env } from "./env";
import { prisma } from "./prisma";

/**
 * Better Auth server instance.
 *
 * - Passwords are hashed by Better Auth with scrypt and stored in
 *   `account.password`. Plain-text passwords never reach our code or logs.
 * - `nextCookies()` must stay the last plugin: it copies the Set-Cookie header
 *   from auth responses into Next.js cookies, which is required because we call
 *   `auth.api.*` from Server Actions instead of from the browser.
 * - Email verification is disabled for v1: there is no mail server.
 * - Google sign-in is enabled only when GOOGLE_CLIENT_ID and
 *   GOOGLE_CLIENT_SECRET are present. Better Auth keeps one `account` row per
 *   provider, so password and Google sign-in can coexist.
 * - Implicit account linking keeps its secure default: an existing local user
 *   must have a verified email before a Google identity is linked to it.
 */
const socialProviders =
  env.googleClientId && env.googleClientSecret
    ? {
        google: {
          clientId: env.googleClientId,
          clientSecret: env.googleClientSecret,
        },
      }
    : {};

export const auth = betterAuth({
  appName: "SpendWise",
  baseURL: env.appUrl,
  secret: env.authSecret,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  socialProviders,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: false,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // extend at most once per day
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          // Every new account starts with a usable set of categories.
          // If this fails the account still exists; `npm run db:seed`
          // backfills categories for users that have none.
          try {
            await prisma.category.createMany({
              data: DEFAULT_CATEGORIES.map((category) => ({
                ...category,
                userId: user.id,
              })),
              skipDuplicates: true,
            });
          } catch (error) {
            console.error(
              "Failed to create default categories for user",
              user.id,
              error instanceof Error ? error.message : "unknown error",
            );
          }
        },
      },
    },
  },
  plugins: [nextCookies()],
});
