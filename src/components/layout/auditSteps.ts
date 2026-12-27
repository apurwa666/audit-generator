import {
  Banknote,
  BookOpen,
  Building,
  Calculator,
  FileCheck,
  FileSpreadsheet,
  FileText,
  History,
  Layers,
  LucideIcon,
  Receipt,
  Scale,
  ShoppingCart,
} from 'lucide-react';
import { AuditTab } from '../../types/audit';

export interface AuditStep {
  id: AuditTab;
  english: string;
  nepali: string;
  icon: LucideIcon;
  /** Shown only for these report formats (all formats when left out). */
  formats?: ('D2' | 'NFRS')[];
}

/** The workspace steps, in the order the Previous / Next buttons follow. */
export const AUDIT_STEPS: AuditStep[] = [
  { id: 'profile', english: 'Firm & Client', nepali: 'फर्म र ग्राहक', icon: Building },
  { id: 'trading', english: 'Trading & COGS', nepali: 'खरिद-बिक्री मौज्दात', icon: ShoppingCart },
  { id: 'daybook', english: 'Daily Daybook', nepali: 'दैनिक कारोबार खाता', icon: BookOpen },
  { id: 'expenses', english: 'P&L Expenses', nepali: 'प्रशासनिक खर्च', icon: Receipt },
  { id: 'fixedAssets', english: 'Fixed Assets', nepali: 'स्थिर सम्पत्ति ह्रास', icon: Layers },
  { id: 'balanceSheet', english: 'Balance Sheet', nepali: 'वासलात तथा पूँजी', icon: Scale },
  { id: 'previousYear', english: 'Previous Year', nepali: 'अघिल्लो वर्षका रकम', icon: History },
  { id: 'd3Notes', english: 'NFRS Notes', nepali: 'NFRS टिप्पणी', icon: FileText, formats: ['NFRS'] },
  { id: 'vat', english: 'VAT Rec', nepali: '१२ महिनाको भ्याट', icon: FileSpreadsheet },
  { id: 'tax', english: 'Tax Calc', nepali: 'आयकर हिसाब', icon: Calculator },
  { id: 'cashFlow', english: 'Cash Flow', nepali: 'नगद प्रवाह', icon: Banknote },
  { id: 'report', english: 'Final Report', nepali: 'अन्तिम अडिट प्रतिवेदन', icon: FileCheck },
];

export const AUDIT_TAB_ORDER: AuditTab[] = AUDIT_STEPS.map((s) => s.id);

/** The steps shown for a report format, in order. */
export const stepsFor = (format: 'D2' | 'NFRS' | undefined): AuditStep[] =>
  AUDIT_STEPS.filter((s) => !s.formats || s.formats.includes(format || 'D2'));

export const stepFor = (tab: AuditTab) => AUDIT_STEPS.find((s) => s.id === tab) ?? AUDIT_STEPS[0];
