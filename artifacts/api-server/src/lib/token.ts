import jwt, { type Secret, type SignOptions } from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN: SignOptions["expiresIn"] = (process.env.JWT_EXPIRES_IN || "24h") as SignOptions["expiresIn"];

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required.");
}

const jwtSecret = JWT_SECRET as Secret;

export function generateToken(payload: { userId: number }): string {
  return jwt.sign(payload, jwtSecret, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): { userId: number } | null {
  try {
    const decoded = jwt.verify(token, jwtSecret);

    if (typeof decoded === "string" || typeof decoded !== "object" || typeof decoded.userId !== "number") {
      return null;
    }

    return { userId: decoded.userId };
  } catch {
    return null;
  }
}
