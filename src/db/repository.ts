/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from './index.ts';
import { materials, duplicates, purchaseRequisitions, auditLogs, appSettings, belsungRecords } from './schema.ts';
import { eq, desc } from 'drizzle-orm';
import { Material, DuplicatePair, PurchaseRequisition, AuditLog, BelsungRecord } from '../types.ts';
import { INITIAL_MATERIALS, INITIAL_DUPLICATES, INITIAL_PRS, INITIAL_AUDIT_LOGS } from '../mockData.ts';

// In-memory fallback state to ensure zero-downtime and ultra-fast preview availability
let memoryMaterials: Material[] = JSON.parse(JSON.stringify(INITIAL_MATERIALS));
let memoryDuplicates: DuplicatePair[] = JSON.parse(JSON.stringify(INITIAL_DUPLICATES));
let memoryPRs: PurchaseRequisition[] = JSON.parse(JSON.stringify(INITIAL_PRS));
let memoryAuditLogs: AuditLog[] = JSON.parse(JSON.stringify(INITIAL_AUDIT_LOGS));
let memoryBelsungRecords: BelsungRecord[] = [];
let memoryServiceLevel: number = 98.4;

// Cache layer for high throughput and storage efficiency
let materialsCache: Material[] | null = null;
let materialsCacheTime = 0;
const MATERIALS_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes cache

export function invalidateMaterialsCache() {
  materialsCache = null;
  materialsCacheTime = 0;
}

export function getRepositoryMemoryStats() {
  return {
    materialsCount: (materialsCache || memoryMaterials).length,
    duplicatesCount: memoryDuplicates.length,
    prsCount: memoryPRs.length,
    auditLogsCount: memoryAuditLogs.length,
    isCached: materialsCache !== null,
    cacheAgeSeconds: materialsCacheTime > 0 ? Math.round((Date.now() - materialsCacheTime) / 1000) : 0,
  };
}

let isDbAvailable = Boolean(db);
let hasSeeded = false;

/**
 * Initialize / Seed standard benchmark dataset if database tables are empty
 */
export async function ensureDatabaseSeeded() {
  if (hasSeeded || !db || !isDbAvailable) return;
  hasSeeded = true;
  try {
    const existingMaterials = await db.select({ id: materials.id }).from(materials).limit(1);
    if (existingMaterials.length === 0) {
      // Seed missing materials in bulk or single transaction
      for (const mat of INITIAL_MATERIALS) {
        await db.insert(materials).values({
          id: mat.id,
          sapCode: mat.sapCode,
          name: mat.name,
          description: mat.description,
          category: mat.category,
          manufacturer: mat.manufacturer,
          partNumber: mat.partNumber,
          uom: mat.uom,
          criticalSpare: mat.criticalSpare,
          classification: mat.classification,
          stocks: mat.stocks as any,
          lastUsedDate: mat.lastUsedDate || null,
        }).onConflictDoNothing();
      }
    }

    const existingDuplicates = await db.select({ id: duplicates.id }).from(duplicates).limit(1);
    if (existingDuplicates.length === 0) {
      // Seed duplicates
      for (const dup of INITIAL_DUPLICATES) {
        await db.insert(duplicates).values({
          id: dup.id,
          m1Id: dup.materials.m1.id,
          m2Id: dup.materials.m2.id,
          m1Data: dup.materials.m1 as any,
          m2Data: dup.materials.m2 as any,
          confidence: dup.confidence,
          reason: dup.reason,
          reasonId: dup.reasonId,
          status: dup.status,
          suggestedStandardDescription: dup.suggestedStandardDescription,
          suggestedManufacturer: dup.suggestedManufacturer,
          suggestedPartNumber: dup.suggestedPartNumber,
        }).onConflictDoNothing();
      }

      // Seed PRs
      for (const pr of INITIAL_PRS) {
        await db.insert(purchaseRequisitions).values({
          id: pr.id,
          prNumber: pr.prNumber,
          itemDescription: pr.itemDescription,
          quantity: pr.quantity,
          uom: pr.uom,
          requestorPlantId: pr.requestorPlantId,
          estimatedPrice: pr.estimatedPrice,
          status: pr.status,
          createdDate: pr.createdDate,
        }).onConflictDoNothing();
      }

      // Seed Audit Logs
      for (const log of INITIAL_AUDIT_LOGS) {
        await db.insert(auditLogs).values({
          id: log.id,
          timestamp: log.timestamp,
          user: log.user,
          persona: log.persona,
          action: log.action,
          module: log.module,
          details: log.details,
          status: log.status,
        }).onConflictDoNothing();
      }

      // Seed App Settings
      await db.insert(appSettings).values({
        key: 'targetServiceLevel',
        value: '98.4',
      }).onConflictDoNothing();
    }
  } catch (error) {
    isDbAvailable = false;
    console.warn('Database seeding deferred or offline, using resilient in-memory store:', (error as any)?.message || error);
  }
}

// ----------------- MATERIALS REPOSITORY -----------------

export async function getMaterials(): Promise<Material[]> {
  const now = Date.now();
  if (materialsCache && (now - materialsCacheTime) < MATERIALS_CACHE_TTL_MS) {
    return materialsCache;
  }

  if (!db || !isDbAvailable) {
    materialsCache = memoryMaterials;
    materialsCacheTime = now;
    return memoryMaterials;
  }
  try {
    await ensureDatabaseSeeded();
    const rows = await db.select().from(materials);
    if (rows.length === 0 && memoryMaterials.length > 0) {
      materialsCache = memoryMaterials;
      materialsCacheTime = now;
      return memoryMaterials;
    }
    const mapped: Material[] = rows.map(r => ({
      id: r.id,
      sapCode: r.sapCode,
      name: r.name,
      description: r.description,
      category: r.category,
      manufacturer: r.manufacturer,
      partNumber: r.partNumber,
      uom: r.uom,
      criticalSpare: r.criticalSpare,
      classification: r.classification as Material['classification'],
      stocks: (r.stocks as any) || [],
      lastUsedDate: r.lastUsedDate || undefined,
    }));

    // Ensure all standard initial items (like 6215326) exist
    const mappedIds = new Set(mapped.map(m => m.id));
    for (const initMat of INITIAL_MATERIALS) {
      if (!mappedIds.has(initMat.id)) {
        mapped.push(initMat);
      }
    }

    memoryMaterials = mapped;
    materialsCache = mapped;
    materialsCacheTime = now;
    return mapped;
  } catch (error) {
    isDbAvailable = false;
    materialsCache = memoryMaterials;
    materialsCacheTime = now;
    return memoryMaterials;
  }
}

export async function replaceAllMaterials(newMaterials: Material[]) {
  invalidateMaterialsCache();
  memoryMaterials = [...newMaterials];
  if (!db || !isDbAvailable) return;
  try {
    await db.delete(materials);
    for (const mat of newMaterials) {
      await db.insert(materials).values({
        id: mat.id,
        sapCode: mat.sapCode,
        name: mat.name,
        description: mat.description,
        category: mat.category,
        manufacturer: mat.manufacturer,
        partNumber: mat.partNumber,
        uom: mat.uom,
        criticalSpare: mat.criticalSpare,
        classification: mat.classification,
        stocks: mat.stocks as any,
        lastUsedDate: mat.lastUsedDate || null,
      });
    }
  } catch (error) {
    isDbAvailable = false;
  }
}

export async function upsertMaterials(items: Material[]) {
  invalidateMaterialsCache();
  const existingMap = new Map<string, Material>(memoryMaterials.map(m => [m.sapCode, m]));
  for (const item of items) {
    existingMap.set(item.sapCode, item);
  }
  memoryMaterials = Array.from(existingMap.values());

  if (!db || !isDbAvailable) return;
  try {
    for (const item of items) {
      await db.insert(materials)
        .values({
          id: item.id,
          sapCode: item.sapCode,
          name: item.name,
          description: item.description,
          category: item.category,
          manufacturer: item.manufacturer,
          partNumber: item.partNumber,
          uom: item.uom,
          criticalSpare: item.criticalSpare,
          classification: item.classification,
          stocks: item.stocks as any,
          lastUsedDate: item.lastUsedDate || null,
        })
        .onConflictDoUpdate({
          target: materials.sapCode,
          set: {
            name: item.name,
            description: item.description,
            category: item.category,
            manufacturer: item.manufacturer,
            partNumber: item.partNumber,
            uom: item.uom,
            criticalSpare: item.criticalSpare,
            classification: item.classification,
            stocks: item.stocks as any,
            lastUsedDate: item.lastUsedDate || null,
            updatedAt: new Date(),
          },
        });
    }
  } catch (error) {
    isDbAvailable = false;
  }
}

export async function updateMaterial(id: string, updates: Partial<Material>) {
  invalidateMaterialsCache();
  const idx = memoryMaterials.findIndex(m => m.id === id);
  if (idx !== -1) {
    memoryMaterials[idx] = { ...memoryMaterials[idx], ...updates };
  }

  if (!db || !isDbAvailable) return;
  try {
    const updateData: any = { updatedAt: new Date() };
    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.manufacturer !== undefined) updateData.manufacturer = updates.manufacturer;
    if (updates.partNumber !== undefined) updateData.partNumber = updates.partNumber;
    if (updates.uom !== undefined) updateData.uom = updates.uom;
    if (updates.criticalSpare !== undefined) updateData.criticalSpare = updates.criticalSpare;
    if (updates.classification !== undefined) updateData.classification = updates.classification;
    if (updates.stocks !== undefined) updateData.stocks = updates.stocks as any;
    if (updates.lastUsedDate !== undefined) updateData.lastUsedDate = updates.lastUsedDate;

    await db.update(materials).set(updateData).where(eq(materials.id, id));
  } catch (error) {
    isDbAvailable = false;
  }
}

// ----------------- DUPLICATES REPOSITORY -----------------

export async function getDuplicates(): Promise<DuplicatePair[]> {
  if (!db || !isDbAvailable) {
    return memoryDuplicates.slice(0, 50);
  }
  try {
    await ensureDatabaseSeeded();
    const rows = await db.select().from(duplicates).limit(50);
    if (rows.length === 0 && memoryDuplicates.length > 0) {
      return memoryDuplicates.slice(0, 50);
    }
    const mapped = rows.map(r => ({
      id: r.id,
      materials: {
        m1: r.m1Data as any,
        m2: r.m2Data as any,
      },
      confidence: r.confidence,
      reason: r.reason,
      reasonId: r.reasonId,
      status: r.status as DuplicatePair['status'],
      suggestedStandardDescription: r.suggestedStandardDescription || '',
      suggestedManufacturer: r.suggestedManufacturer || '',
      suggestedPartNumber: r.suggestedPartNumber || '',
    }));
    memoryDuplicates = mapped;
    return mapped;
  } catch (error) {
    isDbAvailable = false;
    return memoryDuplicates.slice(0, 50);
  }
}

export async function replaceAllDuplicates(pairs: DuplicatePair[]) {
  const cappedPairs = (Array.isArray(pairs) ? pairs : []).slice(0, 50);
  memoryDuplicates = [...cappedPairs];
  if (!db || !isDbAvailable) return;
  try {
    await db.delete(duplicates);
    for (const dup of cappedPairs) {
      await db.insert(duplicates).values({
        id: dup.id,
        m1Id: dup.materials.m1.id,
        m2Id: dup.materials.m2.id,
        m1Data: dup.materials.m1 as any,
        m2Data: dup.materials.m2 as any,
        confidence: dup.confidence,
        reason: dup.reason,
        reasonId: dup.reasonId,
        status: dup.status,
        suggestedStandardDescription: dup.suggestedStandardDescription,
        suggestedManufacturer: dup.suggestedManufacturer,
        suggestedPartNumber: dup.suggestedPartNumber,
      });
    }
  } catch (error) {
    isDbAvailable = false;
  }
}

export async function saveDuplicates(pairs: DuplicatePair[]) {
  const existingMap = new Map<string, DuplicatePair>(memoryDuplicates.map(d => [d.id, d]));
  for (const p of pairs) {
    if (p && p.id) {
      existingMap.set(p.id, p);
    }
  }
  memoryDuplicates = Array.from(existingMap.values()).slice(0, 50);

  if (!db || !isDbAvailable) return;
  try {
    for (const dup of pairs.slice(0, 50)) {
      await db.insert(duplicates)
        .values({
          id: dup.id,
          m1Id: dup.materials.m1.id,
          m2Id: dup.materials.m2.id,
          m1Data: dup.materials.m1 as any,
          m2Data: dup.materials.m2 as any,
          confidence: dup.confidence,
          reason: dup.reason,
          reasonId: dup.reasonId,
          status: dup.status,
          suggestedStandardDescription: dup.suggestedStandardDescription,
          suggestedManufacturer: dup.suggestedManufacturer,
          suggestedPartNumber: dup.suggestedPartNumber,
        })
        .onConflictDoUpdate({
          target: duplicates.id,
          set: {
            m1Data: dup.materials.m1 as any,
            m2Data: dup.materials.m2 as any,
            confidence: dup.confidence,
            reason: dup.reason,
            reasonId: dup.reasonId,
            status: dup.status,
            suggestedStandardDescription: dup.suggestedStandardDescription,
            suggestedManufacturer: dup.suggestedManufacturer,
            suggestedPartNumber: dup.suggestedPartNumber,
            updatedAt: new Date(),
          },
        });
    }
  } catch (error) {
    isDbAvailable = false;
  }
}

export async function updateDuplicateStatus(id: string, status: DuplicatePair['status']) {
  const idx = memoryDuplicates.findIndex(d => d.id === id);
  if (idx !== -1) {
    memoryDuplicates[idx] = { ...memoryDuplicates[idx], status };
  }

  if (!db || !isDbAvailable) return;
  try {
    await db.update(duplicates).set({ status, updatedAt: new Date() }).where(eq(duplicates.id, id));
  } catch (error) {
    isDbAvailable = false;
  }
}

// ----------------- PURCHASE REQUISITIONS REPOSITORY -----------------

export async function getPurchaseRequisitions(): Promise<PurchaseRequisition[]> {
  if (!db) {
    return memoryPRs;
  }
  try {
    await ensureDatabaseSeeded();
    const rows = await db.select().from(purchaseRequisitions).orderBy(desc(purchaseRequisitions.createdAt));
    if (rows.length === 0 && memoryPRs.length > 0) {
      return memoryPRs;
    }
    const mapped = rows.map(r => ({
      id: r.id,
      prNumber: r.prNumber,
      itemDescription: r.itemDescription,
      quantity: r.quantity,
      uom: r.uom,
      requestorPlantId: r.requestorPlantId,
      estimatedPrice: r.estimatedPrice,
      status: r.status as PurchaseRequisition['status'],
      createdDate: r.createdDate,
    }));
    memoryPRs = mapped;
    return mapped;
  } catch (error) {
    console.warn('Falling back to memory PRs store:', error);
    return memoryPRs;
  }
}

export async function createPurchaseRequisition(pr: PurchaseRequisition) {
  memoryPRs = [pr, ...memoryPRs];
  if (!db) return;
  try {
    await db.insert(purchaseRequisitions).values({
      id: pr.id,
      prNumber: pr.prNumber,
      itemDescription: pr.itemDescription,
      quantity: pr.quantity,
      uom: pr.uom,
      requestorPlantId: pr.requestorPlantId,
      estimatedPrice: pr.estimatedPrice,
      status: pr.status,
      createdDate: pr.createdDate,
    });
  } catch (error) {
    console.warn('Failed to create PR in SQL; cached in memory:', error);
  }
}

export async function updatePurchaseRequisitionStatus(id: string, status: PurchaseRequisition['status']) {
  const idx = memoryPRs.findIndex(p => p.id === id);
  if (idx !== -1) {
    memoryPRs[idx] = { ...memoryPRs[idx], status };
  }
  if (!db) return;
  try {
    await db.update(purchaseRequisitions).set({ status, updatedAt: new Date() }).where(eq(purchaseRequisitions.id, id));
  } catch (error) {
    console.warn('Failed to update PR status in SQL; updated in memory:', error);
  }
}

// ----------------- AUDIT LOGS REPOSITORY -----------------

export async function getAuditLogs(): Promise<AuditLog[]> {
  if (!db) {
    return memoryAuditLogs;
  }
  try {
    await ensureDatabaseSeeded();
    const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt));
    if (rows.length === 0 && memoryAuditLogs.length > 0) {
      return memoryAuditLogs;
    }
    const mapped = rows.map(r => ({
      id: r.id,
      timestamp: r.timestamp,
      user: r.user,
      persona: r.persona as AuditLog['persona'],
      action: r.action,
      module: r.module,
      details: r.details,
      status: r.status as AuditLog['status'],
    }));
    memoryAuditLogs = mapped;
    return mapped;
  } catch (error) {
    console.warn('Falling back to memory audit logs store:', error);
    return memoryAuditLogs;
  }
}

export async function addAuditLog(log: AuditLog) {
  memoryAuditLogs = [log, ...memoryAuditLogs];
  if (!db) return;
  try {
    await db.insert(auditLogs).values({
      id: log.id,
      timestamp: log.timestamp,
      user: log.user,
      persona: log.persona,
      action: log.action,
      module: log.module,
      details: log.details,
      status: log.status,
    });
  } catch (error) {
    console.warn('Failed to add audit log to SQL:', error);
  }
}

// ----------------- SETTINGS & RESET REPOSITORY -----------------

export async function getServiceLevel(): Promise<number> {
  if (!db) {
    return memoryServiceLevel;
  }
  try {
    const row = await db.select().from(appSettings).where(eq(appSettings.key, 'targetServiceLevel')).limit(1);
    if (row.length > 0 && row[0].value) {
      memoryServiceLevel = parseFloat(row[0].value) || 98.4;
      return memoryServiceLevel;
    }
    return memoryServiceLevel;
  } catch (error) {
    return memoryServiceLevel;
  }
}

export async function setServiceLevel(level: number) {
  memoryServiceLevel = level;
  if (!db) return;
  try {
    await db.insert(appSettings)
      .values({
        key: 'targetServiceLevel',
        value: String(level),
      })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: {
          value: String(level),
          updatedAt: new Date(),
        },
      });
  } catch (error) {
    console.warn('Failed to set service level in SQL:', error);
  }
}

export async function resetDatabaseToBenchmark() {
  invalidateMaterialsCache();
  memoryMaterials = JSON.parse(JSON.stringify(INITIAL_MATERIALS));
  memoryDuplicates = JSON.parse(JSON.stringify(INITIAL_DUPLICATES));
  memoryPRs = JSON.parse(JSON.stringify(INITIAL_PRS));
  memoryAuditLogs = JSON.parse(JSON.stringify(INITIAL_AUDIT_LOGS));
  memoryServiceLevel = 98.4;

  if (!db) return;
  try {
    await db.delete(materials);
    await db.delete(duplicates);
    await db.delete(purchaseRequisitions);
    await db.delete(auditLogs);
    await ensureDatabaseSeeded();
  } catch (error) {
    console.warn('Failed to reset SQL tables:', error);
  }
}

// ----------------- MONITORING BELSUNG REPOSITORY -----------------

function normalizeBelsungKey(rec: Partial<BelsungRecord>): string {
  const mat = (rec.matcode || '').trim().toLowerCase();
  const pr = (rec.noPrBelsung || '').trim().toLowerCase();
  const order = (rec.noOrder || '').trim().toLowerCase();
  const alat = (rec.noAlat || '').trim().toLowerCase();
  const plant = (rec.plant || '').trim().toLowerCase();
  if (pr) {
    return `pr::${pr}::${mat}::${order}`;
  }
  return `mat::${mat}::${order}::${alat}::${plant}`;
}

function sanitizeBelsungRecord(input: Partial<BelsungRecord>, idx = 0): BelsungRecord {
  const nowIso = new Date().toISOString();
  const id = (input.id && String(input.id).trim()) || `bls-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`;
  const qtyNum = Number(input.quantity);
  return {
    id,
    matcode: String(input.matcode ?? '').trim(),
    description: String(input.description ?? '').trim(),
    quantity: Number.isFinite(qtyNum) ? qtyNum : 0,
    plant: String(input.plant ?? '').trim(),
    noAlat: String(input.noAlat ?? '').trim(),
    uom: String(input.uom ?? 'EA').trim() || 'EA',
    noPrBelsung: String(input.noPrBelsung ?? '').trim(),
    tglPr: String(input.tglPr ?? '').trim(),
    noPoBelsung: String(input.noPoBelsung ?? '').trim(),
    tglPoBelsung: String(input.tglPoBelsung ?? '').trim(),
    possibleDuplicatePr: String(input.possibleDuplicatePr ?? '').trim(),
    noOrder: String(input.noOrder ?? '').trim(),
    updatedAt: input.updatedAt || nowIso,
  };
}

export async function getBelsungRecords(): Promise<BelsungRecord[]> {
  if (!db) {
    return memoryBelsungRecords;
  }
  try {
    const rows = await db.select().from(belsungRecords).orderBy(desc(belsungRecords.updatedAt), desc(belsungRecords.createdAt));
    const mapped: BelsungRecord[] = rows.map(r => ({
      id: r.id,
      matcode: r.matcode,
      description: r.description,
      quantity: r.quantity,
      plant: r.plant,
      noAlat: r.noAlat,
      uom: r.uom,
      noPrBelsung: r.noPrBelsung,
      tglPr: r.tglPr,
      noPoBelsung: r.noPoBelsung,
      tglPoBelsung: r.tglPoBelsung,
      possibleDuplicatePr: r.possibleDuplicatePr,
      noOrder: r.noOrder,
      updatedAt: r.updatedAt ? r.updatedAt.toISOString() : undefined,
    }));
    memoryBelsungRecords = mapped;
    return mapped;
  } catch (error) {
    console.warn('Failed to fetch belsung records from SQL; using memory store:', error);
    return memoryBelsungRecords;
  }
}

export async function replaceAllBelsungRecords(records: Partial<BelsungRecord>[]): Promise<BelsungRecord[]> {
  const sanitized = records.map((r, idx) => sanitizeBelsungRecord(r, idx));
  memoryBelsungRecords = sanitized;

  if (!db) return sanitized;
  try {
    await db.delete(belsungRecords);
    const chunkSize = 200;
    for (let i = 0; i < sanitized.length; i += chunkSize) {
      const chunk = sanitized.slice(i, i + chunkSize);
      if (chunk.length > 0) {
        await db.insert(belsungRecords).values(
          chunk.map(r => ({
            id: r.id,
            matcode: r.matcode,
            description: r.description,
            quantity: r.quantity,
            plant: r.plant,
            noAlat: r.noAlat,
            uom: r.uom,
            noPrBelsung: r.noPrBelsung,
            tglPr: r.tglPr,
            noPoBelsung: r.noPoBelsung,
            tglPoBelsung: r.tglPoBelsung,
            possibleDuplicatePr: r.possibleDuplicatePr,
            noOrder: r.noOrder,
            updatedAt: new Date(),
          }))
        );
      }
    }
  } catch (error) {
    console.warn('Failed to replace belsung records in SQL; saved in memory:', error);
  }
  return memoryBelsungRecords;
}

export async function upsertBelsungRecords(incoming: Partial<BelsungRecord>[]): Promise<{ records: BelsungRecord[]; inserted: number; updated: number }> {
  const current = await getBelsungRecords();
  const byId = new Map<string, BelsungRecord>(current.map(r => [r.id, r]));
  const byComposite = new Map<string, BelsungRecord>();
  for (const rec of current) {
    const k = normalizeBelsungKey(rec);
    if (!byComposite.has(k)) {
      byComposite.set(k, rec);
    }
  }

  let inserted = 0;
  let updated = 0;
  const toPersist: BelsungRecord[] = [];
  const nowIso = new Date().toISOString();

  incoming.forEach((raw, idx) => {
    const clean = sanitizeBelsungRecord(raw, idx);
    const existingById = raw.id ? byId.get(String(raw.id)) : undefined;
    const compKey = normalizeBelsungKey(clean);
    const existingByComp = compKey ? byComposite.get(compKey) : undefined;
    const existing = existingById || existingByComp;

    if (existing) {
      const merged: BelsungRecord = {
        ...existing,
        matcode: clean.matcode || existing.matcode,
        description: clean.description || existing.description,
        quantity: raw.quantity !== undefined && raw.quantity !== null && String(raw.quantity) !== '' ? clean.quantity : existing.quantity,
        plant: clean.plant || existing.plant,
        noAlat: clean.noAlat || existing.noAlat,
        uom: clean.uom || existing.uom,
        noPrBelsung: clean.noPrBelsung || existing.noPrBelsung,
        tglPr: clean.tglPr || existing.tglPr,
        noPoBelsung: clean.noPoBelsung || existing.noPoBelsung,
        tglPoBelsung: clean.tglPoBelsung || existing.tglPoBelsung,
        possibleDuplicatePr: clean.possibleDuplicatePr !== undefined && raw.possibleDuplicatePr !== undefined ? clean.possibleDuplicatePr : existing.possibleDuplicatePr,
        noOrder: clean.noOrder || existing.noOrder,
        updatedAt: nowIso,
      };
      byId.set(existing.id, merged);
      byComposite.set(normalizeBelsungKey(merged), merged);
      toPersist.push(merged);
      updated += 1;
    } else {
      byId.set(clean.id, clean);
      byComposite.set(compKey, clean);
      toPersist.push(clean);
      inserted += 1;
    }
  });

  const mergedList = Array.from(byId.values());
  memoryBelsungRecords = mergedList;

  if (db) {
    try {
      for (const r of toPersist) {
        await db.insert(belsungRecords)
          .values({
            id: r.id,
            matcode: r.matcode,
            description: r.description,
            quantity: r.quantity,
            plant: r.plant,
            noAlat: r.noAlat,
            uom: r.uom,
            noPrBelsung: r.noPrBelsung,
            tglPr: r.tglPr,
            noPoBelsung: r.noPoBelsung,
            tglPoBelsung: r.tglPoBelsung,
            possibleDuplicatePr: r.possibleDuplicatePr,
            noOrder: r.noOrder,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: belsungRecords.id,
            set: {
              matcode: r.matcode,
              description: r.description,
              quantity: r.quantity,
              plant: r.plant,
              noAlat: r.noAlat,
              uom: r.uom,
              noPrBelsung: r.noPrBelsung,
              tglPr: r.tglPr,
              noPoBelsung: r.noPoBelsung,
              tglPoBelsung: r.tglPoBelsung,
              possibleDuplicatePr: r.possibleDuplicatePr,
              noOrder: r.noOrder,
              updatedAt: new Date(),
            },
          });
      }
    } catch (error) {
      console.warn('Failed to upsert belsung records in SQL; saved in memory:', error);
    }
  }

  return { records: memoryBelsungRecords, inserted, updated };
}

export async function updateBelsungRecord(id: string, patch: Partial<BelsungRecord>): Promise<BelsungRecord | null> {
  const current = await getBelsungRecords();
  const idx = current.findIndex(r => r.id === id);
  if (idx === -1) return null;

  const updatedRecord: BelsungRecord = {
    ...current[idx],
    ...patch,
    id,
    quantity: patch.quantity !== undefined ? (Number.isFinite(Number(patch.quantity)) ? Number(patch.quantity) : current[idx].quantity) : current[idx].quantity,
    updatedAt: new Date().toISOString(),
  };

  memoryBelsungRecords = current.map(r => (r.id === id ? updatedRecord : r));

  if (db) {
    try {
      await db.update(belsungRecords)
        .set({
          matcode: updatedRecord.matcode,
          description: updatedRecord.description,
          quantity: updatedRecord.quantity,
          plant: updatedRecord.plant,
          noAlat: updatedRecord.noAlat,
          uom: updatedRecord.uom,
          noPrBelsung: updatedRecord.noPrBelsung,
          tglPr: updatedRecord.tglPr,
          noPoBelsung: updatedRecord.noPoBelsung,
          tglPoBelsung: updatedRecord.tglPoBelsung,
          possibleDuplicatePr: updatedRecord.possibleDuplicatePr,
          noOrder: updatedRecord.noOrder,
          updatedAt: new Date(),
        })
        .where(eq(belsungRecords.id, id));
    } catch (error) {
      console.warn('Failed to update belsung record in SQL:', error);
    }
  }

  return updatedRecord;
}

export async function deleteBelsungRecord(id: string): Promise<void> {
  memoryBelsungRecords = memoryBelsungRecords.filter(r => r.id !== id);
  if (!db) return;
  try {
    await db.delete(belsungRecords).where(eq(belsungRecords.id, id));
  } catch (error) {
    console.warn('Failed to delete belsung record in SQL:', error);
  }
}

export async function clearBelsungRecords(): Promise<void> {
  memoryBelsungRecords = [];
  if (!db) return;
  try {
    await db.delete(belsungRecords);
  } catch (error) {
    console.warn('Failed to clear belsung records in SQL:', error);
  }
}

// ----------------- SAP DATASETS (MB52, ME54/ME5A, ME2N, MB25) -----------------

export type SapDatasetType = 'mb52' | 'me54' | 'me2n' | 'mb25';

export interface SapDatasetsPayload {
  mb52: any[];
  me54: any[];
  me2n: any[];
  mb25: any[];
  updatedAt: Record<SapDatasetType, string | null>;
}

const memorySapDatasets: SapDatasetsPayload = {
  mb52: [],
  me54: [],
  me2n: [],
  mb25: [],
  updatedAt: {
    mb52: null,
    me54: null,
    me2n: null,
    mb25: null,
  },
};

const SAP_DATASET_KEYS: Record<SapDatasetType, string> = {
  mb52: 'sap_dataset_mb52',
  me54: 'sap_dataset_me54',
  me2n: 'sap_dataset_me2n',
  mb25: 'sap_dataset_mb25',
};

export async function getSapDatasets(): Promise<SapDatasetsPayload> {
  if (!db) {
    return memorySapDatasets;
  }
  try {
    const types: SapDatasetType[] = ['mb52', 'me54', 'me2n', 'mb25'];
    for (const type of types) {
      const key = SAP_DATASET_KEYS[type];
      const rows = await db.select().from(appSettings).where(eq(appSettings.key, key)).limit(1);
      if (rows.length > 0 && rows[0].value) {
        try {
          const parsed = JSON.parse(rows[0].value);
          if (Array.isArray(parsed)) {
            memorySapDatasets[type] = parsed;
            memorySapDatasets.updatedAt[type] = rows[0].updatedAt ? rows[0].updatedAt.toISOString() : new Date().toISOString();
          }
        } catch (_) {}
      }
    }
    return {
      mb52: [...memorySapDatasets.mb52],
      me54: [...memorySapDatasets.me54],
      me2n: [...memorySapDatasets.me2n],
      mb25: [...memorySapDatasets.mb25],
      updatedAt: { ...memorySapDatasets.updatedAt },
    };
  } catch (error) {
    console.warn('Failed to fetch SAP datasets from SQL; using memory store:', error);
    return memorySapDatasets;
  }
}

export async function saveSapDataset(type: SapDatasetType, records: any[]): Promise<SapDatasetsPayload> {
  const cleanList = Array.isArray(records) ? records : [];
  const nowIso = new Date().toISOString();
  memorySapDatasets[type] = cleanList;
  memorySapDatasets.updatedAt[type] = nowIso;

  if (db) {
    try {
      const key = SAP_DATASET_KEYS[type];
      await db.insert(appSettings)
        .values({
          key,
          value: JSON.stringify(cleanList),
        })
        .onConflictDoUpdate({
          target: appSettings.key,
          set: {
            value: JSON.stringify(cleanList),
            updatedAt: new Date(),
          },
        });
    } catch (error) {
      console.warn(`Failed to save SAP dataset ${type} in SQL:`, error);
    }
  }

  return getSapDatasets();
}
