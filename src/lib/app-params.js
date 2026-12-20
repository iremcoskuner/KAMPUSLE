import { getAccessToken } from "@/lib/auth-middleware";

export function getAppParams() {
  return {
    appId: "local",
    token: typeof window !== "undefined" ? getAccessToken() : null,
    functionsVersion: undefined,
    appBaseUrl: undefined,
  };
}
