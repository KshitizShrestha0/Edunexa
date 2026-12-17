
import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 bytes"
  );

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().max(254),
  password: passwordSchema,
  role: z.enum(["student", "teacher"], {
    error: "Please select Student or Teacher",
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: passwordSchema,
});
