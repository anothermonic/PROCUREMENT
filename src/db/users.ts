/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from './index.ts';
import { users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, displayName?: string, photoUrl?: string) {
  if (!db) {
    return {
      id: uid,
      uid,
      email,
      displayName: displayName || null,
      photoUrl: photoUrl || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }
  try {
    const result = await db.insert(users)
      .values({
        uid,
        email,
        displayName: displayName || null,
        photoUrl: photoUrl || null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName || null,
          photoUrl: photoUrl || null,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.warn('Failed to sync user with Cloud SQL database; returning memory session user:', error);
    return {
      id: uid,
      uid,
      email,
      displayName: displayName || null,
      photoUrl: photoUrl || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }
}
