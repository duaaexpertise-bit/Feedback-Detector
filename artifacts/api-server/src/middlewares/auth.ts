import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../lib/token";

export interface AuthenticatedRequest extends Request {
  userId?: number;
}

export function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    const payload = token ? verifyToken(token) : null;
    if (payload) {
      req.userId = payload.userId;
    }
  }
  next();
}
