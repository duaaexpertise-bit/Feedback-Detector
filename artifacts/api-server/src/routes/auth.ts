import { Router } from "express";
import { db, users } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword, verifyPassword } from "../lib/crypto";
import { generateToken, verifyToken } from "../lib/token";
import { validateBody, registerSchema, loginSchema } from "../middlewares/validation";

const router = Router();

router.post("/register", validateBody(registerSchema), async (req, res) => {
  const { name, email, password } = req.body as {
    name: string;
    email: string;
    password: string;
  };

  const normalizedEmail = email.toLowerCase().trim();

  try {
    const existing = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Email already registered" });
      return;
    }

    const passwordHash = hashPassword(password);
    const [newUser] = await db.insert(users).values({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
    }).returning();

    if (!newUser) {
      res.status(500).json({ error: "Failed to create user" });
      return;
    }

    const token = generateToken({ userId: newUser.id });
    res.json({ token, user: { id: newUser.id, name: newUser.name, email: newUser.email } });
  } catch (_err) {
    req.log.error({ err: _err }, "Registration failed");
    res.status(500).json({ error: "Internal server error during registration" });
  }
});

router.post("/login", validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body as {
    email: string;
    password: string;
  };

  const normalizedEmail = email.toLowerCase().trim();

  try {
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const token = generateToken({ userId: user.id });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (_err) {
    req.log.error({ err: _err }, "Login failed");
    res.status(500).json({ error: "Internal server error during login" });
  }
});

router.get("/me", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const token = authHeader.split(" ")[1];
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  try {
    const [user] = await db.select().from(users).where(eq(users.id, payload.userId)).limit(1);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
