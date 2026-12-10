import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: typeof users.$inferSelect;
}

const ADMIN_EMAILS = new Set(['shreyk239@gmail.com']);

export async function syncFirebaseUser(decoded: DecodedIdToken) {
  const email = decoded.email ?? `${decoded.uid}@agriindia.local`;
  const fullName =
    (typeof decoded.name === 'string' && decoded.name.trim()) ||
    email.split('@')[0] ||
    'AgriIndia Member';
  const isInitialAdmin = ADMIN_EMAILS.has(email.toLowerCase());

  const existing = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);
  if (existing[0]) {
    if (isInitialAdmin && !existing[0].roles.includes('admin')) {
      const updatedRoles = Array.from(new Set([...existing[0].roles, 'admin']));
      const [updated] = await db
        .update(users)
        .set({ roles: updatedRoles, updatedAt: new Date() })
        .where(eq(users.id, existing[0].id))
        .returning();
      return updated;
    }
    return existing[0];
  }

  const defaultRoles = isInitialAdmin ? ['consumer', 'admin'] : ['consumer'];
  const [inserted] = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email,
      fullName,
      activeRole: isInitialAdmin ? 'admin' : 'consumer',
      roles: defaultRoles,
      verificationStatus: isInitialAdmin ? 'verified' : 'not_submitted',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { email, updatedAt: new Date() },
    })
    .returning();
  return inserted;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Please sign in first.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty session token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.dbUser = await syncFirebaseUser(decoded);
    if (req.dbUser.isSuspended) {
      res.status(403).json({ error: 'Account suspended by platform administration.' });
      return;
    }
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session.' });
  }
};

export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const dbUser = req.dbUser;
    if (!dbUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const hasRole =
      allowedRoles.includes(dbUser.activeRole) ||
      dbUser.roles.some((r) => allowedRoles.includes(r));
    if (!hasRole) {
      res.status(403).json({ error: 'Forbidden: Insufficient permissions for this action.' });
      return;
    }
    next();
  };
};
