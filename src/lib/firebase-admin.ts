/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let adminAuthInstance: ReturnType<typeof getAuth> | null = null;

export function getAdminAuth() {
  if (adminAuthInstance) return adminAuthInstance;
  try {
    if (!getApps().length) {
      initializeApp({
        projectId: firebaseConfig.projectId,
      });
    }
    adminAuthInstance = getAuth();
    return adminAuthInstance;
  } catch (err) {
    console.warn('Firebase Admin SDK initialization skipped or failed:', err);
    return null;
  }
}
