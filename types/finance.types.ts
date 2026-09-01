/**
 * OLHO Gestão Rural — Finance Domain Types
 */

export type FinancialEntryType = 'expense' | 'revenue';

export type FinancialEntrySource = 'manual' | 'nfe_xml' | 'local_import';

export interface FinanceCategory {
  id: string;
  farm_id: string | null;
  code: string;
  name: string;
  is_system: boolean;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  items?: FinanceCategoryItem[];
}

export interface FinanceCategoryItem {
  id: string;
  category_id: string;
  farm_id: string | null;
  name: string;
  default_unit: string | null;
  notes: string | null;
  is_custom: boolean;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  total_spent?: number;
}

export interface Party {
  id: string;
  farm_id: string;
  name: string;
  tax_id: string | null;
  is_supplier: boolean;
  is_customer: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface FinancialEntryItem {
  id: string;
  financial_entry_id: string;
  farm_id: string;
  category_id: string;
  category_item_id: string | null;
  description: string | null;
  quantity: number;
  unit: string | null;
  unit_amount: number | null;
  total_amount: number;
  created_at: string;
  updated_at: string;
  category?: FinanceCategory;
  category_item?: FinanceCategoryItem;
}

export interface FinancialEntry {
  id: string;
  farm_id: string;
  entry_type: FinancialEntryType;
  document_number: string;
  issue_date: string | null;
  party_id: string | null;
  party?: Party;
  party_name?: string;
  description: string | null;
  total_amount: number;
  notes: string | null;
  source: FinancialEntrySource;
  created_by: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  items?: FinancialEntryItem[];
  // Flat helper fields for table rendering
  category_id?: string;
  category_name?: string;
  category_item_name?: string;
  quantity?: number;
  unit?: string;
}

export interface FinancialSummary {
  totalRevenue: number;
  totalExpenses: number;
  netResult: number;
  topCategories: {
    category_id: string;
    category_name: string;
    total: number;
    percentage: number;
  }[];
  monthlyFlow: {
    month: string;
    monthName: string;
    revenue: number;
    expense: number;
    net: number;
  }[];
}

export interface FinancialFilter {
  startDate?: string;
  endDate?: string;
  entryType?: FinancialEntryType | 'all';
  categoryId?: string;
  partyId?: string;
  searchTerm?: string;
}

export interface CreateFinancialEntryDTO {
  farm_id: string;
  entry_type: FinancialEntryType;
  document_number: string;
  issue_date: string;
  party_name?: string;
  party_tax_id?: string;
  description?: string;
  total_amount: number;
  notes?: string;
  source?: FinancialEntrySource;
  items: {
    category_id: string;
    category_item_id?: string | null;
    description?: string;
    quantity: number;
    unit?: string;
    unit_amount?: number;
    total_amount: number;
  }[];
}
