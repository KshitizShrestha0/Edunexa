
import { doubleCsrf } from "csrf-csrf";

if (!process.env.CSRF_SECRET) {
  throw new Error("CSRF_SECRET is missing from environment variables");
}

export const {
  generateCsrfToken,
  doubleCsrfProtection
} = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET,

  // Bind CSRF token to the authenticated JWT.
  getSessionIdentifier: (req) => req.cookies?.token || "anonymous",

  cookieName:
    process.env.NODE_ENV === "production"
      ? "__Host-edunexa.csrf"
      : "edunexa.csrf",

  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/"
  },

  ignoredMethods: ["GET", "HEAD", "OPTIONS"],

  getCsrfTokenFromRequest: (req) => req.headers["x-csrf-token"]
});
