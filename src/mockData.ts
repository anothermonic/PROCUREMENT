/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Material, DuplicatePair, PurchaseRequisition, UserPersona, AuditLog, InventoryMetrics } from './types';

export const PLANTS = [
  { id: 'PL-01', name: 'Pusri PIB', location: 'Palembang, South Sumatra' },
  { id: 'PL-02', name: 'Pusri PIIB', location: 'Palembang, South Sumatra' },
  { id: 'PL-03', name: 'Pusri PIII', location: 'Palembang, South Sumatra' },
  { id: 'PL-04', name: 'Pusri PIV', location: 'Palembang, South Sumatra' },
  { id: 'PL-05', name: 'Pusri PPU', location: 'Palembang, South Sumatra' },
  { id: 'PL-06', name: 'Pusri NPK1', location: 'Palembang, South Sumatra' },
  { id: 'PL-07', name: 'Pusri NPK2', location: 'Palembang, South Sumatra' },
  { id: 'PL-08', name: 'General', location: 'Palembang, South Sumatra' },
];

export const INITIAL_MATERIALS: Material[] = [
  {
    id: '100421',
    sapCode: 'MRO-100421',
    name: 'Fisher Control Valve 2 inch 150# RF',
    description: 'Fisher Control Valve 2 inch 150# RF Globe Valve, Model 667-EZ with Digital Valve Controller DVC6200.',
    category: 'Valves & Actuators',
    manufacturer: 'Fisher Controls',
    partNumber: '667-EZ-2',
    uom: 'PCS',
    criticalSpare: true,
    classification: 'A (Fast Moving)',
    stocks: [
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 1, reserved: 0, unitPrice: 15400 },
      { plantId: 'PL-03', plantName: 'Pusri PIII', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 1, openPO: 0, reserved: 0, unitPrice: 15400 },
      { plantId: 'PL-06', plantName: 'Pusri NPK1', location: 'Palembang', onHand: 2, blocked: 1, inTransit: 0, openPO: 0, reserved: 1, unitPrice: 15400 },
      { plantId: 'PL-02', plantName: 'Pusri PIIB', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 15400 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 15400 },
    ],
  },
  {
    id: '100422',
    sapCode: 'MRO-100422',
    name: 'FISHER CTRL VALVE 2\" 150RF (EZ-667)',
    description: 'FISHER S/667 EZ ACTUATOR GLOBE VALVE SIZE 2 INCH FLANGED ANSI 150 RF WITH POSITIONER.',
    category: 'Valves & Actuators',
    manufacturer: 'Fisher (Emerson)',
    partNumber: '667-EZ-2',
    uom: 'PCS',
    criticalSpare: true,
    classification: 'A (Fast Moving)',
    stocks: [
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 15200 },
      { plantId: 'PL-02', plantName: 'Pusri PIIB', location: 'Palembang', onHand: 2, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 15200 },
      { plantId: 'PL-04', plantName: 'Pusri PIV', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 1, unitPrice: 15200 },
      { plantId: 'PL-03', plantName: 'Pusri PIII', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 1, reserved: 0, unitPrice: 15200 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 15200 },
    ],
  },
  {
    id: '200854',
    sapCode: 'MRO-200854',
    name: 'SKF Deep Groove Ball Bearing 6312-2Z',
    description: 'SKF Deep Groove Ball Bearing pre-lubricated with metal shield on both sides. Clearance C3, inner 60mm.',
    category: 'Power Transmission / Bearings',
    manufacturer: 'SKF',
    partNumber: '6312-2Z/C3',
    uom: 'PCS',
    criticalSpare: false,
    classification: 'A (Fast Moving)',
    stocks: [
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 12, blocked: 0, inTransit: 2, openPO: 5, reserved: 4, unitPrice: 85 },
      { plantId: 'PL-02', plantName: 'Pusri PIIB', location: 'Palembang', onHand: 8, blocked: 0, inTransit: 0, openPO: 0, reserved: 1, unitPrice: 85 },
      { plantId: 'PL-03', plantName: 'Pusri PIII', location: 'Palembang', onHand: 15, blocked: 0, inTransit: 0, openPO: 0, reserved: 8, unitPrice: 85 },
      { plantId: 'PL-06', plantName: 'Pusri NPK1', location: 'Palembang', onHand: 24, blocked: 2, inTransit: 10, openPO: 20, reserved: 12, unitPrice: 85 },
      { plantId: 'PL-07', plantName: 'Pusri NPK2', location: 'Palembang', onHand: 6, blocked: 0, inTransit: 0, openPO: 0, reserved: 2, unitPrice: 85 },
      { plantId: 'PL-04', plantName: 'Pusri PIV', location: 'Palembang', onHand: 18, blocked: 0, inTransit: 4, openPO: 0, reserved: 5, unitPrice: 85 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 5, blocked: 0, inTransit: 1, openPO: 0, reserved: 2, unitPrice: 85 },
    ],
  },
  {
    id: '200855',
    sapCode: 'MRO-200855',
    name: 'BEARING BALL DEEP GROOVE SKF 6312 2Z C3',
    description: 'BEARING BALL SKF EXPLORER DEEP GROOVE SHIELDED INNER 60MM OUT 130MM WIDTH 31MM.',
    category: 'Power Transmission / Bearings',
    manufacturer: 'SKF Bearings',
    partNumber: '6312-2Z/C3',
    uom: 'PCS',
    criticalSpare: false,
    classification: 'A (Fast Moving)',
    stocks: [
      { plantId: 'PL-03', plantName: 'Pusri PIII', location: 'Palembang', onHand: 4, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 88 },
      { plantId: 'PL-04', plantName: 'Pusri PIV', location: 'Palembang', onHand: 9, blocked: 0, inTransit: 0, openPO: 0, reserved: 2, unitPrice: 88 },
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 11, blocked: 0, inTransit: 2, openPO: 12, reserved: 3, unitPrice: 88 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 2, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 88 },
    ],
  },
  {
    id: '350109',
    sapCode: 'MRO-350109',
    name: 'Siemens S7-1500 PLC CPU 1515-2 PN',
    description: 'Siemens SIMATIC S7-1500 Controller CPU with work memory 500 KB code and 3 MB data, PROFINET interface.',
    category: 'Electrical & Instrumentation',
    manufacturer: 'Siemens',
    partNumber: '6ES7515-2AM02-0AB0',
    uom: 'SET',
    criticalSpare: true,
    classification: 'A (Fast Moving)',
    stocks: [
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 2, blocked: 0, inTransit: 0, openPO: 1, reserved: 0, unitPrice: 2890 },
      { plantId: 'PL-03', plantName: 'Pusri PIII', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 1, unitPrice: 2890 },
      { plantId: 'PL-04', plantName: 'Pusri PIV', location: 'Palembang', onHand: 3, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 2890 },
      { plantId: 'PL-07', plantName: 'Pusri NPK2', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 1, openPO: 1, reserved: 0, unitPrice: 2890 },
      { plantId: 'PL-02', plantName: 'Pusri PIIB', location: 'Palembang', onHand: 2, blocked: 1, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 2890 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 2890 },
    ],
  },
  {
    id: '400501',
    sapCode: 'MRO-400501',
    name: 'Sulzer Centrifugal Slurry Pump Impeller AHP',
    description: 'Impleller for Sulzer Centrifugal Slurry Pump, Model AHP-200. High chrome steel alloy casing, 4 vanes.',
    category: 'Pumping Systems & Parts',
    manufacturer: 'Sulzer Pumps',
    partNumber: 'AHP-200-IM',
    uom: 'PCS',
    criticalSpare: true,
    classification: 'A (Fast Moving)',
    stocks: [
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 1, reserved: 0, unitPrice: 7200 },
      { plantId: 'PL-03', plantName: 'Pusri PIII', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 7200 },
      { plantId: 'PL-06', plantName: 'Pusri NPK1', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 7200 },
      { plantId: 'PL-02', plantName: 'Pusri PIIB', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 1, unitPrice: 7200 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 7200 },
    ],
  },
  {
    id: '400502',
    sapCode: 'MRO-400502',
    name: 'Sulzer Pump Impeller 200-AHP',
    description: 'Sulzer replacement impeller for chemical slurry duty pump series. 4 vanes closed type high abrasive resistance casting.',
    category: 'Pumping Systems & Parts',
    manufacturer: 'Sulzer LLC',
    partNumber: 'AHP-200-IM',
    uom: 'PCS',
    criticalSpare: true,
    classification: 'A (Fast Moving)',
    stocks: [
      { plantId: 'PL-02', plantName: 'Pusri PIIB', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 6990 },
      { plantId: 'PL-04', plantName: 'Pusri PIV', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 6990 },
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 6990 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 6990 },
    ],
  },
  {
    id: '500122',
    sapCode: 'MRO-500122',
    name: 'Carbon Steel Heat Exchanger Tube Bundle 1998',
    description: 'Heat Exchanger Tube Bundle Carbon Steel 1.25\" OD, designed original ALSTOM reformer preheater - Boiler 1998.',
    category: 'Heat Transfer Equipment',
    manufacturer: 'Alstom',
    partNumber: 'HEX-TUB-98',
    uom: 'PCS',
    criticalSpare: false,
    classification: 'X (Obsolete)',
    lastUsedDate: '2016-11-20',
    stocks: [
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 56000 },
      { plantId: 'PL-04', plantName: 'Pusri PIV', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 56000 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 56000 },
    ],
  },
  {
    id: '601201',
    sapCode: 'MRO-601201',
    name: 'Rosemount Smart Pressure Transmitter 3051S',
    description: 'Coplanar smart pressure transmitter model 3051S1TG with advanced diagnostics and Hart 7 communication.',
    category: 'Electrical & Instrumentation',
    manufacturer: 'Rosemount (Emerson)',
    partNumber: '3051S1TG3A',
    uom: 'PCS',
    criticalSpare: true,
    classification: 'A (Fast Moving)',
    stocks: [
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 5, blocked: 0, inTransit: 1, openPO: 2, reserved: 1, unitPrice: 1650 },
      { plantId: 'PL-02', plantName: 'Pusri PIIB', location: 'Palembang', onHand: 3, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 1650 },
      { plantId: 'PL-03', plantName: 'Pusri PIII', location: 'Palembang', onHand: 8, blocked: 1, inTransit: 0, openPO: 0, reserved: 4, unitPrice: 1650 },
      { plantId: 'PL-04', plantName: 'Pusri PIV', location: 'Palembang', onHand: 4, blocked: 0, inTransit: 0, openPO: 0, reserved: 1, unitPrice: 1650 },
      { plantId: 'PL-06', plantName: 'Pusri NPK1', location: 'Palembang', onHand: 10, blocked: 0, inTransit: 2, openPO: 5, reserved: 3, unitPrice: 1650 },
      { plantId: 'PL-07', plantName: 'Pusri NPK2', location: 'Palembang', onHand: 2, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 1650 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 1650 },
    ],
  },
  {
    id: '702404',
    sapCode: 'MRO-702404',
    name: 'Yokogawa Magnetic Flowmeter AXF050G',
    description: 'Yokogawa dynamic electromagnetic flow detector AXF series DN50 flange PN16. PFA lining with polyurethane.',
    category: 'Electrical & Instrumentation',
    manufacturer: 'Yokogawa',
    partNumber: 'AXF050G',
    uom: 'PCS',
    criticalSpare: true,
    classification: 'B (Slow Moving)',
    lastUsedDate: '2024-05-10',
    stocks: [
      { plantId: 'PL-04', plantName: 'Pusri PIV', location: 'Palembang', onHand: 4, blocked: 0, inTransit: 0, openPO: 0, reserved: 1, unitPrice: 3800 },
      { plantId: 'PL-02', plantName: 'Pusri PIIB', location: 'Palembang', onHand: 2, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 3800 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 3800 },
    ],
  },
  {
    id: '800529',
    sapCode: 'MRO-800529',
    name: 'Velan Carbon Steel Gate Valve Flanged 4\" Cl300',
    description: 'High pressure forged cast gate valve flanged class 300, bolted bonnet, OS&Y design. Graphite packing.',
    category: 'Valves & Actuators',
    manufacturer: 'Velan',
    partNumber: 'F-CS-300-4',
    uom: 'PCS',
    criticalSpare: false,
    classification: 'C (Non Moving)',
    lastUsedDate: '2023-01-14',
    stocks: [
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 3, blocked: 2, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 4800 },
      { plantId: 'PL-03', plantName: 'Pusri PIII', location: 'Palembang', onHand: 2, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 4800 },
      { plantId: 'PL-06', plantName: 'Pusri NPK1', location: 'Palembang', onHand: 4, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 4800 },
      { plantId: 'PL-02', plantName: 'Pusri PIIB', location: 'Palembang', onHand: 1, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 4800 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 4800 },
    ],
  },
  {
    id: '900331',
    sapCode: 'MRO-900331',
    name: 'Garlock Blue-Gard 3000 Gasket Sheet 1.5mm',
    description: 'Aramid fiber with nitrile binder gasket sheet 1500mm x 1500m. Rated up to 370C and 1000 psi load.',
    category: 'Gaskets & Seals',
    manufacturer: 'Garlock',
    partNumber: 'BG-3000-15',
    uom: 'SET',
    criticalSpare: false,
    classification: 'A (Fast Moving)',
    stocks: [
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 85, blocked: 0, inTransit: 10, openPO: 50, reserved: 45, unitPrice: 45 },
      { plantId: 'PL-03', plantName: 'Pusri PIII', location: 'Palembang', onHand: 42, blocked: 0, inTransit: 0, openPO: 0, reserved: 10, unitPrice: 45 },
      { plantId: 'PL-06', plantName: 'Pusri NPK1', location: 'Palembang', onHand: 60, blocked: 5, inTransit: 15, openPO: 0, reserved: 20, unitPrice: 45 },
      { plantId: 'PL-02', plantName: 'Pusri PIIB', location: 'Palembang', onHand: 110, blocked: 0, inTransit: 0, openPO: 100, reserved: 80, unitPrice: 45 },
      { plantId: 'PL-05', plantName: 'Pusri PPU', location: 'Palembang', onHand: 10, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 45 },
    ],
  },
  {
    id: '6215326',
    sapCode: '6215326',
    name: 'GASKET,SPW:RD;FIL;514 X 540 X 4.5MM;PTFE',
    description: 'GASKET,SPW:RD;FIL;514 X 540 X 4.5MM;PTFE for Equipment F6U-GA204 MEKANIK AL UREA P-II (Agreement 4600001289 / No Order 800000015972).',
    category: 'Gaskets & Seals',
    manufacturer: 'Flexitallic / Garlock',
    partNumber: 'SPW-514X540X4.5-PTFE',
    uom: 'EA',
    criticalSpare: true,
    classification: 'E (New Item)',
    lastUsedDate: '2026-01-15',
    stocks: [
      { plantId: 'PL-02', plantName: 'Pusri PIIB (Mekanik AL Urea P-II)', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 420 },
      { plantId: 'PL-01', plantName: 'Pusri PIB', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 420 },
      { plantId: 'PL-03', plantName: 'Pusri PIII', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 420 },
      { plantId: 'PL-04', plantName: 'Pusri PIV', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 420 },
    ],
  },
  {
    id: '6093115',
    sapCode: '6093115',
    name: 'Solenoid Valve (20SV)',
    description: 'Solenoid Valve 20SV for Equipment GTG Central Area (No Order 800000014693).',
    category: 'Valves & Actuators',
    manufacturer: 'ASCO Numatics',
    partNumber: '20SV-SOL-VALVE',
    uom: 'EA',
    criticalSpare: true,
    classification: 'B (Slow Moving)',
    lastUsedDate: '2024-01-11',
    stocks: [
      { plantId: 'PL-01', plantName: 'Pusri PIB (GTG Area)', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 1250 },
      { plantId: 'PL-02', plantName: 'Pusri PIIB', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 1250 },
    ],
  },
  {
    id: '6214991',
    sapCode: '6214991',
    name: 'PULLEY,FLAT:DRIVE;626 X 1350MM;10MM',
    description: 'PULLEY,FLAT:DRIVE;626 X 1350MM;10MM for Equipment STG-BB BOILER & TURBINE STG (Agreement 4600001420 / No Order 800000014844).',
    category: 'Power Transmission / Bearings',
    manufacturer: 'Rexnord / Martin Sprocket',
    partNumber: 'PULL-626X1350-10',
    uom: 'EA',
    criticalSpare: true,
    classification: 'E (New Item)',
    lastUsedDate: '2024-01-12',
    stocks: [
      { plantId: 'PL-01', plantName: 'Pusri PIB (Boiler & Turbine)', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 3400 },
      { plantId: 'PL-03', plantName: 'Pusri PIII', location: 'Palembang', onHand: 0, blocked: 0, inTransit: 0, openPO: 0, reserved: 0, unitPrice: 3400 },
    ],
  }
];

export const INITIAL_DUPLICATES: DuplicatePair[] = [
  {
    id: 'dup-001',
    materials: {
      m1: INITIAL_MATERIALS[0], // Fisher Control Valve 100421
      m2: INITIAL_MATERIALS[1], // FISHER CTRL VALVE 100422
    },
    confidence: 0.96,
    reason: 'Identical manufacturer part numbers [667-EZ-2] and overlapping characteristics. Description variations arise from legacy manual typing (e.g. "Control Valve" vs "CTRL VALVE"). Merge recommended.',
    reasonId: 'Linguistic abbreviation matching with identical OEM part specifications',
    status: 'PENDING',
    suggestedStandardDescription: 'Fisher Control Valve 2 inch 150# RF Flanged Actuator s/667-EZ',
    suggestedManufacturer: 'Fisher Controls (Emerson)',
    suggestedPartNumber: '667-EZ-2',
  },
  {
    id: 'dup-002',
    materials: {
      m1: INITIAL_MATERIALS[2], // SKF Bearing 200854
      m2: INITIAL_MATERIALS[3], // BEARING BALL DEEP GROOVE SKF 200855
    },
    confidence: 0.98,
    reason: 'Both codes map to SKF 6312-2Z C3 shielded deep groove bearings. Descriptions are inverted but describe the exact same mechanical component.',
    reasonId: 'Structural text inversion with identical OEM part specs',
    status: 'PENDING',
    suggestedStandardDescription: 'SKF Deep Groove Ball Bearing 6312-2Z C3 Shielded',
    suggestedManufacturer: 'SKF',
    suggestedPartNumber: '6312-2Z/C3',
  },
  {
    id: 'dup-003',
    materials: {
      m1: INITIAL_MATERIALS[5], // Sulzer Impeller 400501
      m2: INITIAL_MATERIALS[6], // Sulzer Impeller 200-AHP 400502
    },
    confidence: 0.89,
    reason: 'Replacement impeller models overlap exactly on core slurry pump specification parameters for model AHP-200. SCM structures are mismatched in sister plants.',
    reasonId: 'Fuzzy branding differences and model number inversion',
    status: 'PENDING',
    suggestedStandardDescription: 'Sulzer Pump Centrifugal Slurry Closed Impeller AHP-200',
    suggestedManufacturer: 'Sulzer Pumps',
    suggestedPartNumber: 'AHP-200-IM',
  }
];

export const INITIAL_PRS: PurchaseRequisition[] = [
  {
    id: 'pr-101',
    prNumber: 'PR-2026-00918',
    itemDescription: 'Fisher Model 667-EZ control valve globe style 2 inch',
    quantity: 1,
    uom: 'PCS',
    requestorPlantId: 'PL-01',
    estimatedPrice: 15400,
    status: 'PENDING_APPROVAL',
    createdDate: '2026-05-28',
  },
  {
    id: 'pr-102',
    prNumber: 'PR-2026-00922',
    itemDescription: 'SIMATIC S7-1500 Controller CPU with 3MB memory',
    quantity: 1,
    uom: 'SET',
    requestorPlantId: 'PL-07',
    estimatedPrice: 2890,
    status: 'PENDING_APPROVAL',
    createdDate: '2026-05-29',
  },
  {
    id: 'pr-103',
    prNumber: 'PR-2026-00925',
    itemDescription: 'Deep groove ball bearing shielded manufacturer SKF 6312-2Z/C3',
    quantity: 10,
    uom: 'PCS',
    requestorPlantId: 'PL-02',
    estimatedPrice: 850,
    status: 'DRAFT',
    createdDate: '2026-05-30',
  }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'aud-001',
    timestamp: '2026-05-29T10:14:22Z',
    user: 'Andi Pratama',
    persona: 'Material Master Team',
    action: 'SYSTEM_DEDUPLICATION_TRIGGERED',
    module: 'Material Master Intelligence',
    details: 'Triggered global active catalog scan for duplicate analysis across 8 plant indices.',
    status: 'SUCCESS',
  },
  {
    id: 'aud-002',
    timestamp: '2026-05-29T14:48:10Z',
    user: 'Feri Susanto',
    persona: 'Inventory Controller',
    action: 'DUPLICATE_FLAG_DISMISSED',
    module: 'Material Master Intelligence',
    details: 'Dismissed potential duplicate flag between MRO-9831 and MRO-9892 due to pressure rating difference (Class 150 vs Class 300).',
    status: 'WARNING',
  },
  {
    id: 'aud-003',
    timestamp: '2026-05-30T01:10:05Z',
    user: 'Dian Wijaya',
    persona: 'Procurement Officer',
    action: 'PR_ROUTE_BLOCKED_SISTER_STOCK_TRANSFER',
    module: 'Procurement Intelligence',
    details: 'Blocked Purchase Requisition PR-2026-00912 for Pusri PIB Plant. Initiated inter-plant stock transfer from Pusri NPK1 (2 units stock on-hand surplus). Saved Rp 30,800.',
    status: 'SUCCESS',
  }
];

export function computeMetrics(materials: Material[] = [], duplicates: DuplicatePair[] = []): InventoryMetrics {
  const safeMaterials = Array.isArray(materials) ? materials : [];
  const safeDuplicates = Array.isArray(duplicates) ? duplicates : [];

  let totalVal = 0;
  let deadstockVal = 0;
  let safetyStockVal = 0;
  let emergencyPurchases = 3; // Static dynamic anchor
  
  safeMaterials.forEach(m => {
    const itemTotalStockOnHand = (m.stocks || []).reduce((acc, curr) => acc + (curr.onHand || 0), 0);
    const itemUnitPrice = m.stocks?.[0]?.unitPrice || 0;
    const itemValue = itemTotalStockOnHand * itemUnitPrice;
    
    totalVal += itemValue;
    if (m.classification === 'C (Non Moving)' || m.classification === 'X (Obsolete)') {
      deadstockVal += itemValue;
    }
    if (m.criticalSpare) {
      safetyStockVal += Math.ceil(itemTotalStockOnHand * 0.4) * itemUnitPrice;
    }
  });

  const remainingPendingDuplicates = safeDuplicates.filter(d => d && d.status === 'PENDING').length;
  // Combined 2024 (Rp 9.077.033.610) + 2025 (Rp 3.838.876.935) = Rp 12.915.910.545
  const potentialSavings = 12915910545;

  return {
    totalInventoryValue: Math.round(totalVal),
    deadstockValue: Math.round(deadstockVal),
    safetyStockValue: Math.round(safetyStockVal),
    serviceLevel: 98.4, // Industry standard target: 98.0%+
    availabilityFastMoving: 61.98,
    emergencyPurchases,
    potentialSavings: Math.round(potentialSavings)
  };
}
