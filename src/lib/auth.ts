import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { captcha } from "better-auth/plugins";
import { botGuard } from "./bot-guard";
import { qualifiesAsAdminByEmail } from "./owner";
import { emailEnabled, resetPasswordEmail, sendEmail, verifyEmail } from "./email";
import { after } from "next/server";

/**
 * Send an email once the response has gone out. On Vercel a plain un-awaited send can be cut off
 * when the function finishes, so the email never leaves; after() keeps the function alive for it.
 */
function sendAfterResponse(kind: string, send: () => Promise<void>) {
  const run = () => send().catch((e) => console.error(`[email] ${kind} failed:`, e));
  try {
    after(run);
  } catch {
    void run(); // outside a request (scripts, tests)
  }
}
import { db, schema } from "./db";

/**
 * Addresses allowed to sign in. Covers your domain with and without "www", Vercel's own
 * *.vercel.app addresses (production, branch and preview deploys) and anything extra in
 * TRUSTED_ORIGINS (comma-separated). Without this, Better Auth answers "Invalid origin".
 */
export function trustedOrigins(): string[] {
  const out = new Set<string>();
  const add = (v?: string) => {
    for (const raw of (v ?? "").split(",")) {
      const t = raw.trim().replace(/\/+$/, "");
      if (!t) continue;
      try {
        const u = new URL(/^https?:\/\//.test(t) ? t : `https://${t}`);
        out.add(u.origin);
        const alt = u.hostname.startsWith("www.") ? u.hostname.slice(4) : `www.${u.hostname}`;
        if (!/^(localhost|\d+\.\d+\.\d+\.\d+)$/.test(u.hostname) && !u.hostname.endsWith(".vercel.app")) out.add(`${u.protocol}//${alt}${u.port ? `:${u.port}` : ""}`);
      } catch { /* ignore malformed entries */ }
    }
  };
  add(process.env.BETTER_AUTH_URL);
  add(process.env.NEXT_PUBLIC_SITE_URL);
  add(process.env.TRUSTED_ORIGINS);
  add(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  add(process.env.VERCEL_BRANCH_URL);
  add(process.env.VERCEL_URL);
  if (process.env.NODE_ENV !== "production") add("http://localhost:3000");
  return [...out];
}

function createAuth() {
  if (!db) throw new Error("DATABASE_URL not configured");
  const google =
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } }
      : {};

  return betterAuth({
    appName: "TrailsTV",
    trustedOrigins: trustedOrigins(),
    // BETTER_AUTH_SECRET and BETTER_AUTH_URL are read from the environment.
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification, rateLimit: schema.rateLimit },
      transaction: false, // Neon HTTP driver: no interactive transactions
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      // Password reset by email (needs RESEND_API_KEY). The link works for one hour,
      // and resetting signs the account out everywhere else.
      ...(emailEnabled()
        ? {
            resetPasswordTokenExpiresIn: 60 * 60,
            revokeSessionsOnPasswordReset: true,
            sendResetPassword: async ({ user, url }: { user: { email: string; name: string }; url: string }) => {
              // Sent after the response, so the answer takes the same time whether or not the account exists.
              sendAfterResponse("reset", () => sendEmail({ to: user.email, ...resetPasswordEmail(user.name, url) }));
            },
          }
        : {}),
    },
    // Email verification (needs RESEND_API_KEY): sent at sign-up; Google sign-ins are already verified.
    // Unverified accounts can still sign in, but can't post trip reports or receive admin access.
    ...(emailEnabled()
      ? {
          emailVerification: {
            sendOnSignUp: true,
            autoSignInAfterVerification: true,
            expiresIn: 60 * 60 * 24,
            sendVerificationEmail: async ({ user, url }: { user: { email: string; name: string }; url: string }) => {
              sendAfterResponse("verify", () => sendEmail({ to: user.email, ...verifyEmail(user.name, url) }));
            },
          },
        }
      : {}),
    user: {
      additionalFields: {
        // input:false → can never be set by the client at sign-up or profile update.
        role: { type: "string", defaultValue: "user", input: false },
      },
    },
    socialProviders: google,
    // The owner (and ADMIN_EMAILS) become admins when their account is created, but only with a
    // verified address (Google sign-in), so nobody can claim an admin address they don't own.
    databaseHooks: {
      user: {
        create: {
          before: async (u) => (qualifiesAsAdminByEmail(u) ? { data: { ...u, role: "admin" } } : undefined),
        },
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 30, cookieCache: { enabled: true, maxAge: 300 } },

    // --- Spam protection (see src/lib/bot-guard.ts) ---
    // 2. Rate limits per IP address, stored in Neon so every Vercel function shares the count.
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 }, // 5 password attempts a minute
        "/sign-up/email": { window: 60 * 60, max: 5 }, // 5 new accounts an hour
        "/sign-in/social": { window: 60, max: 10 },
        "/request-password-reset": { window: 60 * 60, max: 5 }, // 5 reset emails an hour
        "/send-verification-email": { window: 60 * 60, max: 5 },
      },
    },
    // 1. Hidden trap field + "filled in too fast" check on the email forms.
    hooks: { before: botGuard },
    plugins: [
      // 3. Cloudflare Turnstile, switched on by setting TURNSTILE_SECRET_KEY (+ TURNSTILE_SITE_KEY).
      ...(process.env.TURNSTILE_SECRET_KEY
        ? [captcha({ provider: "cloudflare-turnstile", secretKey: process.env.TURNSTILE_SECRET_KEY, endpoints: ["/sign-up/email", "/sign-in/email"] })]
        : []),
      nextCookies(), // must be last
    ],
  });
}

let _auth: ReturnType<typeof createAuth> | null = null;
/** Lazy so `next build` works without a database. */
export function getAuth() {
  return (_auth ??= createAuth());
}

export const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export type SessionUser = { id: string; name: string; email: string; image?: string | null; role: "user" | "admin"; emailVerified?: boolean };


/** Current signed-in user (deduped per request), or null. */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  // Read the request headers first, outside the try: this is what tells Next.js the page
  // depends on the visitor, so it's rendered per request instead of once at build time.
  const h = await headers();
  if (!db) return null;
  try {
    const s = await getAuth().api.getSession({ headers: h });
    if (!s?.user) return null;
    const u = s.user as typeof s.user & { role?: string };
    const role = u.role === "admin" || qualifiesAsAdminByEmail(u) ? "admin" : "user";
    return { id: u.id, name: u.name, email: u.email, image: u.image, role, emailVerified: u.emailVerified };
  } catch {
    return null;
  }
});
