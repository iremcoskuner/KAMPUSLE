import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  confirmPasswordReset,
  getUserByToken,
  loginUser,
  logoutToken,
  registerUser,
  requestPasswordReset,
  resendUserOtp,
  verifyUserOtp,
} from "@/lib/local-auth.server";

export const authRegisterFn = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().email(), password: z.string().min(1).max(200) }))
  .handler(async ({ data }) => registerUser(data));

export const authVerifyOtpFn = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().email(), otpCode: z.string().min(4).max(12) }))
  .handler(async ({ data }) => verifyUserOtp(data));

export const authResendOtpFn = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().email() }))
  .handler(async ({ data }) => resendUserOtp(data.email));

export const authLoginFn = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().email(), password: z.string().min(1).max(200) }))
  .handler(async ({ data }) => loginUser(data));

export const authMeFn = createServerFn({ method: "POST" })
  .handler(async ({ context }) => {
    const user = getUserByToken(context.token);
    return { user };
  });

export const authLogoutFn = createServerFn({ method: "POST" })
  .handler(async ({ context }) => {
    logoutToken(context.token);
    return { ok: true };
  });

export const authRequestResetFn = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().email() }))
  .handler(async ({ data }) => requestPasswordReset(data.email));

export const authConfirmResetFn = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().min(1), password: z.string().min(1).max(200) }))
  .handler(async ({ data }) => confirmPasswordReset(data));
