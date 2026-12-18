/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response, NextFunction } from 'express';
import { getAdminAuth } from '../lib/firebase-admin.ts';
import { DecodedIdToken } from 'firebase-admin/auth';

export interface AuthRequest extends Request {
  user?: Partial<DecodedIdToken>;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const adminAuth = getAdminAuth();
    if (adminAuth) {
      const decodedToken = await adminAuth.verifyIdToken(token);
      req.user = decodedToken;
      return next();
    }
    // Fallback if Admin SDK is in serverless/offline mode: parse payload
    const parts = token.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
      req.user = {
        uid: payload.user_id || payload.sub,
        email: payload.email,
        name: payload.name,
      } as any;
      return next();
    }
    return res.status(401).json({ error: 'Unauthorized: Invalid token format' });
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1];
    try {
      const adminAuth = getAdminAuth();
      if (adminAuth) {
        const decodedToken = await adminAuth.verifyIdToken(token);
        req.user = decodedToken;
      } else {
        const parts = token.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
          req.user = {
            uid: payload.user_id || payload.sub,
            email: payload.email,
            name: payload.name,
          } as any;
        }
      }
    } catch (error) {
      console.warn('Optional auth token verification failed, continuing as guest');
    }
  }
  next();
};
