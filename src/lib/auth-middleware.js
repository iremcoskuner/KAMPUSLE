import { createMiddleware } from "@tanstack/react-start";
import { getRequest, setResponseStatus } from "@tanstack/react-start/server";

const TOKEN_KEY = "kampusle_access_token";

export function getAccessToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function setAccessToken(token) {
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // yoksay
  }
}

function readBearerToken(request) {
  const header = request?.headers?.get("authorization") || "";
  if (header.toLowerCase().startsWith("bearer ")) {
    return header.slice(7).trim() || null;
  }
  return null;
}

async function withLocalContext(next, request = getRequest()) {
  const token = readBearerToken(request);
  const [{ getLocalEntities }, { getUserByToken }] = await Promise.all([
    import("@/lib/db.server"),
    import("@/lib/local-auth.server"),
  ]);
  let client;
  const getBase44 = () => {
    if (!client) {
      const entities = getLocalEntities();
      client = {
        entities,
        asServiceRole: { entities },
        auth: {
          me: async () => {
            const user = getUserByToken(token);
            if (!user) {
              const err = new Error("Unauthorized");
              err.status = 401;
              throw err;
            }
            return user;
          },
        },
      };
    }
    return client;
  };
  return next({ context: { token, getBase44 } });
}

export const authMiddleware = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    const token = getAccessToken();
    return next({ headers: token ? { Authorization: `Bearer ${token}` } : {} });
  })
  .server(({ next }) => withLocalContext(next));

export const localRequestMiddleware = createMiddleware({ type: "request" }).server(({ next, request }) =>
  withLocalContext(next, request),
);

export const requireUser = createMiddleware({ type: "function" }).server(async ({ next, context }) => {
  const { getUserByToken } = await import("@/lib/local-auth.server");
  const user = getUserByToken(context.token);
  if (!user) {
    setResponseStatus(401);
    throw Object.assign(new Error("Unauthorized"), { status: 401, code: "UNAUTHORIZED" });
  }
  return next({ context: { user } });
});

export const requireUserRoute = createMiddleware({ type: "request" }).server(async ({ next, context }) => {
  const { getUserByToken } = await import("@/lib/local-auth.server");
  const user = getUserByToken(context.token);
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return next({ context: { user } });
});
