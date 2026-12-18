/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Language = 'en' | 'id';

export type UserPersona =
  | 'Inventory Controller'
  | 'Warehouse Manager'
  | 'Procurement Officer'
  | 'Maintenance Planner'
  | 'Material Master Team'
  | 'Management';

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  persona: UserPersona;
  action: string;
  module: string;
  details: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED';
}

export interface PlantStock {
  plantId: string;
  plantName: string;
  location: string;
  onHand: number;
  blocked: number;
  inTransit: number;
  openPO: number;
  reserved: number;
  unitPrice: number;
}

export interface Material {
  id: string; // SAP Material Number
  sapCode: string; // e.g., MRO-10042
  name: string;
  description: string;
  category: string;
  manufacturer: string;
  partNumber: string;
  uom: string; // Unit of Measure, e.g., PCS, Set
  stocks: PlantStock[];
  criticalSpare: boolean;
  classification: 'A (Fast Moving)' | 'B (Slow Moving)' | 'C (Non Moving)' | 'D (SCP)' | 'E (New Item)' | 'X (Obsolete)';
  lastUsedDate?: string;
}

export interface DuplicatePair {
  id: string;
  materials: {
    m1: Material;
    m2: Material;
  };
  confidence: number; // 0.0 - 1.0
  reason: string;
  reasonId: string;
  status: 'PENDING' | 'MERGED' | 'RESOLVED_REJECTED' | 'REVIEWING';
  suggestedStandardDescription: string;
  suggestedManufacturer: string;
  suggestedPartNumber: string;
}

export interface PurchaseRequisition {
  id: string;
  prNumber: string;
  itemDescription: string;
  quantity: number;
  uom: string;
  requestorPlantId: string;
  estimatedPrice: number;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CONSOLIDATED';
  createdDate: string;
}

export interface R18FastMovingRecord {
  row: number;
  matcode: string;
  desc: string;
  qoh: number;
  uom: string;
  rop: number;
  max: number;
  mrpType: string;
  category: string;
  minVal?: number;
  openPO?: number;
  contractNo?: string;
  vendorInfo?: string;
  specification: string;
}

export interface PRValidationResult {
  hasExistingStock: boolean;
  r18Match?: R18FastMovingRecord;
  sisterPlantMatches: {
    material: Material;
    plantId: string;
    onHand: number;
  }[];
  similarPendingPRs: {
    pr: PurchaseRequisition;
    similarity: number;
    reason: string;
  }[];
  interchangeableParts: {
    partNumber: string;
    manufacturer: string;
    relation: 'Exact Match' | 'Equivalent' | 'Alternative' | 'Substitute';
    description: string;
    source: string;
  }[];
  recommendation: string; // Block PR, Consolidate PR, Use Sister Plant, Direct Purchase
  recommenderConfidence: number;
  explanation: string;
}

export interface InventoryMetrics {
  totalInventoryValue: number;
  deadstockValue: number;
  safetyStockValue: number;
  serviceLevel: number; // in %
  availabilityFastMoving: number; // in %, e.g. 61.98
  emergencyPurchases?: number; // count
  potentialSavings: number;
}

export interface BelsungRecord {
  id: string;
  matcode: string;
  description: string;
  quantity: number;
  plant: string;
  noAlat: string;
  uom: string;
  noPrBelsung: string;
  tglPr: string;
  noPoBelsung: string;
  tglPoBelsung: string;
  possibleDuplicatePr: string;
  noOrder: string;
  updatedAt?: string;
}

