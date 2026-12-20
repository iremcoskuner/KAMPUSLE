import { getAccessToken, setAccessToken } from "@/lib/auth-middleware";
import {
  authConfirmResetFn,
  authLoginFn,
  authLogoutFn,
  authMeFn,
  authRegisterFn,
  authRequestResetFn,
  authResendOtpFn,
  authVerifyOtpFn,
} from "@/lib/local-auth-fns";

export const base44 = {
  auth: {
    hasToken: () => Boolean(getAccessToken()),
    getToken: () => getAccessToken(),
    setToken: (token) => setAccessToken(token),
    me: async () => {
      const res = await authMeFn();
      if (!res?.user) {
        const err = new Error("Unauthorized");
        err.status = 401;
        throw err;
      }
      return res.user;
    },
    register: ({ email, password }) => authRegisterFn({ data: { email, password } }),
    verifyOtp: ({ email, otpCode }) => authVerifyOtpFn({ data: { email, otpCode } }),
    resendOtp: (email) => authResendOtpFn({ data: { email } }),
    loginViaEmailPassword: async (email, password) => {
      const res = await authLoginFn({ data: { email, password } });
      if (res?.access_token) setAccessToken(res.access_token);
      return res;
    },
    logout: async (redirectTo = "/login") => {
      try {
        await authLogoutFn();
      } catch {
        // yoksay
      }
      setAccessToken(null);
      if (typeof window !== "undefined" && redirectTo) {
        window.location.href = redirectTo;
      }
    },
    redirectToLogin: (returnTo) => {
      if (typeof window === "undefined") return;
      const target = returnTo ? `/login?returnTo=${encodeURIComponent(returnTo)}` : "/login";
      window.location.href = target;
    },
    requestPasswordReset: (email) => authRequestResetFn({ data: { email } }),
    resetPassword: (token, password) => authConfirmResetFn({ data: { token, password } }),
  },
  entities: {},
};
