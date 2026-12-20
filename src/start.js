import { createStart } from "@tanstack/react-start";
import { authMiddleware, localRequestMiddleware } from "@/lib/auth-middleware";

export const startInstance = createStart(() => ({
  requestMiddleware: [localRequestMiddleware],
  functionMiddleware: [authMiddleware],
}));
