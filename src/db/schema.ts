/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  pgTable,
  serial,
  text,
  timestamp,
  boolean,
  doublePrecision,
  jsonb,
  integer,
} from 'drizzle-orm/pg-core';

// Users table authenticated via Firebase Auth
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  displayName: text('display_name'),
  photoUrl: text('photo_url'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Materials catalog table
export const materials = pgTable('materials', {
  id: text('id').primaryKey(), // e.g. "100421" or "MRO-100421"
  sapCode: text('sap_code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(),
  manufacturer: text('manufacturer').notNull(),
  partNumber: text('part_number').notNull(),
  uom: text('uom').notNull(),
  criticalSpare: boolean('critical_spare').notNull().default(false),
  classification: text('classification').notNull(),
  stocks: jsonb('stocks').notNull(), // Array of PlantStock objects
  lastUsedDate: text('last_used_date'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Duplicates detection and governance table
export const duplicates = pgTable('duplicates', {
  id: text('id').primaryKey(),
  m1Id: text('m1_id').notNull(),
  m2Id: text('m2_id').notNull(),
  m1Data: jsonb('m1_data').notNull(),
  m2Data: jsonb('m2_data').notNull(),
  confidence: doublePrecision('confidence').notNull(),
  reason: text('reason').notNull(),
  reasonId: text('reason_id').notNull(),
  status: text('status').notNull().default('PENDING'),
  suggestedStandardDescription: text('suggested_standard_description'),
  suggestedManufacturer: text('suggested_manufacturer'),
  suggestedPartNumber: text('suggested_part_number'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Purchase Requisitions simulation table
export const purchaseRequisitions = pgTable('purchase_requisitions', {
  id: text('id').primaryKey(),
  prNumber: text('pr_number').notNull(),
  itemDescription: text('item_description').notNull(),
  quantity: integer('quantity').notNull().default(1),
  uom: text('uom').notNull().default('PCS'),
  requestorPlantId: text('requestor_plant_id').notNull().default('PL-01'),
  estimatedPrice: doublePrecision('estimated_price').notNull().default(0),
  status: text('status').notNull().default('PENDING_APPROVAL'),
  createdDate: text('created_date').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Audit and governance log trail table
export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  timestamp: text('timestamp').notNull(),
  user: text('user').notNull(),
  persona: text('persona').notNull(),
  action: text('action').notNull(),
  module: text('module').notNull(),
  details: text('details').notNull(),
  status: text('status').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// Key-value settings table
export const appSettings = pgTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Monitoring Belsung (Pembelian Langsung) records table
export const belsungRecords = pgTable('belsung_records', {
  id: text('id').primaryKey(),
  matcode: text('matcode').notNull(),
  description: text('description').notNull().default(''),
  quantity: doublePrecision('quantity').notNull().default(0),
  plant: text('plant').notNull().default(''),
  noAlat: text('no_alat').notNull().default(''),
  uom: text('uom').notNull().default('EA'),
  noPrBelsung: text('no_pr_belsung').notNull().default(''),
  tglPr: text('tgl_pr').notNull().default(''),
  noPoBelsung: text('no_po_belsung').notNull().default(''),
  tglPoBelsung: text('tgl_po_belsung').notNull().default(''),
  possibleDuplicatePr: text('possible_duplicate_pr').notNull().default(''),
  noOrder: text('no_order').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

