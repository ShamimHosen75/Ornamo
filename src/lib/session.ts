import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "ornamo_session";

export type SessionPayload = { uid: string; sid: string };

const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-only-insecure-secret-change-me");

export const signSession = (payload: SessionPayload) =>
  new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("14d").sign(key());

export const verifySession = async (token: string | undefined): Promise<SessionPayload | null> => {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (typeof payload.uid !== "string" || typeof payload.sid !== "string") return null;
    return { uid: payload.uid, sid: payload.sid };
  } catch {
    return null;
  }
};
