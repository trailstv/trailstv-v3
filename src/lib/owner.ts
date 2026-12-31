/**
 * Site owner: always an admin, and their admin role can't be removed from the dashboard.
 * Override with OWNER_EMAIL in Vercel if the owner address ever changes.
 */
export const OWNER_EMAIL = (process.env.OWNER_EMAIL || "trailstv@gmail.com").trim().toLowerCase();

export const isOwnerEmail = (email?: string | null) => !!email && email.trim().toLowerCase() === OWNER_EMAIL;

/** Owner + anyone listed in ADMIN_EMAILS (comma-separated) is an admin automatically. */
export const adminEmails = () => [OWNER_EMAIL, ...(process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)];

/**
 * Does this account earn admin from the email list? Only when the address is verified
 * (Google sign-in, or a confirmed email). Otherwise anyone could sign up with an admin
 * address they don't own. Accounts already marked admin in the database keep it.
 */
export const qualifiesAsAdminByEmail = (u: { email?: string | null; emailVerified?: boolean | null }) =>
  !!u.email && u.emailVerified === true && adminEmails().includes(u.email.trim().toLowerCase());
