/**
 * OLHO Gestão Rural — Finance, Ledger & Custom Categories Domain Service
 * Strict TypeScript implementation for multi-tenant financial operations.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import type {
  FinancialEntry,
  FinancialEntryType,
  FinanceCategory,
  FinanceCategoryItem,
  FinancialSummary,
  FinancialFilter,
  CreateFinancialEntryDTO,
} from '@/types/finance.types';
import { CATEGORIAS_SISTEMA, sugerirCategoriaPorTexto } from '@/lib/constants/categories';

export class FinanceService {
  private client: SupabaseClient<Database>;

  constructor(client: any) {
    this.client = client;
  }

  /**
   * Loads all 27 standard rural categories combined with custom items for the specified farm.
   */
  async loadCategoriesAndCustomItems(farmId: string): Promise<FinanceCategory[]> {
    const [catRes, itemRes] = await Promise.all([
      this.client
        .from('finance_categories')
        .select('*')
        .or(`farm_id.is.null,farm_id.eq.${farmId}`)
        .is('deleted_at', null)
        .order('code', { ascending: true }),
      this.client
        .from('finance_category_items')
        .select('*')
        .or(`farm_id.is.null,farm_id.eq.${farmId}`)
        .is('deleted_at', null)
        .order('name', { ascending: true }),
    ]);

    if (catRes.error) {
      throw new Error(`Erro ao carregar categorias: ${catRes.error.message}`);
    }

    const dbCategories = catRes.data || [];
    const dbItems = itemRes.data || [];

    // Group items by category_id
    const itemsByCatId = new Map<string, FinanceCategoryItem[]>();
    for (const item of dbItems) {
      const list = itemsByCatId.get(item.category_id) || [];
      list.push({
        id: item.id,
        category_id: item.category_id,
        farm_id: item.farm_id,
        name: item.name,
        default_unit: item.default_unit,
        notes: item.notes,
        is_custom: item.is_custom,
        created_at: item.created_at,
        updated_at: item.updated_at,
        deleted_at: item.deleted_at,
      });
      itemsByCatId.set(item.category_id, list);
    }

    // Map db categories with their respective items
    const categories: FinanceCategory[] = dbCategories.map((cat) => ({
      id: cat.id,
      farm_id: cat.farm_id,
      code: cat.code,
      name: cat.name,
      is_system: cat.is_system,
      created_at: cat.created_at,
      updated_at: cat.updated_at,
      deleted_at: cat.deleted_at,
      items: itemsByCatId.get(cat.id) || [],
    }));

    return categories.sort((a, b) => {
      const aNumber = Number.parseFloat(a.code);
      const bNumber = Number.parseFloat(b.code);
      if (Number.isFinite(aNumber) && Number.isFinite(bNumber) && aNumber !== bNumber) return aNumber - bNumber;
      return a.code.localeCompare(b.code, 'pt-BR');
    });
  }

  /**
   * Persists a custom category item in `finance_category_items`.
   */
  async saveCustomItem(payload: {
    farmId: string;
    categoryId: string;
    name: string;
    defaultUnit?: string;
    notes?: string;
  }): Promise<FinanceCategoryItem> {
    const { farmId, categoryId, name, defaultUnit, notes } = payload;

    if (!farmId || !categoryId || !name.trim()) {
      throw new Error('Identificador da fazenda, categoria e nome do item são obrigatórios.');
    }

    const { data, error } = await this.client
      .from('finance_category_items')
      .insert({
        farm_id: farmId,
        category_id: categoryId,
        name: name.trim(),
        default_unit: defaultUnit?.trim() || null,
        notes: notes?.trim() || null,
        is_custom: true,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`Falha ao salvar item personalizado: ${error?.message || 'Erro desconhecido'}`);
    }

    return {
      id: data.id,
      category_id: data.category_id,
      farm_id: data.farm_id,
      name: data.name,
      default_unit: data.default_unit,
      notes: data.notes,
      is_custom: data.is_custom,
      created_at: data.created_at,
      updated_at: data.updated_at,
      deleted_at: data.deleted_at,
    };
  }

  /**
   * Soft-deletes a custom category item.
   */
  async deleteCustomItem(farmId: string, itemId: string): Promise<void> {
    const { data, error } = await this.client
      .from('finance_category_items')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', itemId)
      .eq('farm_id', farmId)
      .eq('is_custom', true)
      .select('id');

    if (error) {
      throw new Error(`Falha ao excluir item personalizado: ${error.message}`);
    }
    if (!data || data.length === 0) {
      throw new Error('Nenhum item atualizado. Verifique se o item existe e é customizado.');
    }
  }

  /**
   * Loads the financial entries ledger for a farm with optional filtering.
   */
  async loadFinancialLedger(
    farmId: string,
    filter: FinancialFilter = {}
  ): Promise<FinancialEntry[]> {
    let query = this.client
      .from('financial_entries')
      .select(`
        id,
        farm_id,
        entry_type,
        document_number,
        issue_date,
        party_id,
        description,
        total_amount,
        notes,
        source,
        created_by,
        created_at,
        updated_at,
        deleted_at,
        parties (
          id,
          name,
          tax_id
        ),
        financial_entry_items (
          id,
          category_id,
          category_item_id,
          description,
          quantity,
          unit,
          unit_amount,
          total_amount,
          finance_categories (
            id,
            code,
            name
          ),
          finance_category_items (
            id,
            name
          )
        )
      `)
      .eq('farm_id', farmId)
      .is('deleted_at', null)
      .order('issue_date', { ascending: false });

    if (filter.startDate) {
      query = query.gte('issue_date', filter.startDate);
    }
    if (filter.endDate) {
      query = query.lte('issue_date', filter.endDate);
    }
    if (filter.entryType && filter.entryType !== 'all') {
      query = query.eq('entry_type', filter.entryType);
    }
    if (filter.partyId) {
      query = query.eq('party_id', filter.partyId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Falha ao carregar lançamentos financeiros: ${error.message}`);
    }

    const entries: FinancialEntry[] = (data || []).map((row) => {
      const items = row.financial_entry_items || [];
      const firstItem = items[0] as unknown as {
        category_id?: string;
        description?: string;
        quantity?: number;
        unit?: string;
        finance_categories?: { id: string; code: string; name: string };
        finance_category_items?: { id: string; name: string };
      } | undefined;

      const partyData = row.parties as unknown as { id: string; name: string; tax_id?: string } | null;

      return {
        id: row.id,
        farm_id: row.farm_id,
        entry_type: row.entry_type as FinancialEntryType,
        document_number: row.document_number,
        issue_date: row.issue_date,
        party_id: row.party_id,
        party_name: partyData?.name,
        party: partyData ? {
          id: partyData.id,
          farm_id: row.farm_id,
          name: partyData.name,
          tax_id: partyData.tax_id || null,
          is_supplier: row.entry_type === 'expense',
          is_customer: row.entry_type === 'revenue',
          notes: null,
          created_at: row.created_at,
          updated_at: row.updated_at,
          deleted_at: null,
        } : undefined,
        description: row.description,
        total_amount: Number(row.total_amount),
        notes: row.notes,
        source: (row.source as FinancialEntry['source']) || 'manual',
        created_by: row.created_by,
        created_at: row.created_at,
        updated_at: row.updated_at,
        deleted_at: row.deleted_at,
        category_id: firstItem?.category_id,
        category_name: firstItem?.finance_categories?.name,
        category_item_name: firstItem?.description || firstItem?.finance_category_items?.name,
        quantity: firstItem?.quantity,
        unit: firstItem?.unit || undefined,
      };
    });

    // Client-side category and search term filtering if applicable
    let filtered = entries;
    if (filter.categoryId) {
      filtered = filtered.filter((e) => e.category_id === filter.categoryId);
    }
    if (filter.searchTerm) {
      const term = filter.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.document_number.toLowerCase().includes(term) ||
          (e.description && e.description.toLowerCase().includes(term)) ||
          (e.party_name && e.party_name.toLowerCase().includes(term)) ||
          (e.category_name && e.category_name.toLowerCase().includes(term)) ||
          (e.category_item_name && e.category_item_name.toLowerCase().includes(term))
      );
    }

    return filtered;
  }

  /**
   * Computes aggregate financial summary, monthly flows, and top spending categories.
   */
  async getFinancialSummary(
    farmId: string,
    filter: FinancialFilter = {}
  ): Promise<FinancialSummary> {
    const entries = await this.loadFinancialLedger(farmId, filter);

    let totalRevenue = 0;
    let totalExpenses = 0;
    const categoryTotals = new Map<string, { name: string; total: number }>();
    const monthlyMap = new Map<string, { revenue: number; expense: number }>();

    for (const entry of entries) {
      const val = Number(entry.total_amount) || 0;
      if (entry.entry_type === 'revenue') {
        totalRevenue += val;
      } else {
        totalExpenses += val;

        // Tally category expenses
        const catKey = entry.category_id || 'outros';
        const catName = entry.category_name || 'Despesas Gerais';
        const existing = categoryTotals.get(catKey) || { name: catName, total: 0 };
        existing.total += val;
        categoryTotals.set(catKey, existing);
      }

      // Group by month YYYY-MM
      if (entry.issue_date) {
        const monthKey = entry.issue_date.substring(0, 7); // e.g. "2026-08"
        const existingMonth = monthlyMap.get(monthKey) || { revenue: 0, expense: 0 };
        if (entry.entry_type === 'revenue') {
          existingMonth.revenue += val;
        } else {
          existingMonth.expense += val;
        }
        monthlyMap.set(monthKey, existingMonth);
      }
    }

    const netResult = totalRevenue - totalExpenses;

    // Build top categories list
    const topCategories = Array.from(categoryTotals.entries())
      .map(([catId, data]) => ({
        category_id: catId,
        category_name: data.name,
        total: data.total,
        percentage: totalExpenses > 0 ? (data.total / totalExpenses) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    // Build chronological monthly flow
    const sortedMonths = Array.from(monthlyMap.keys()).sort();
    const monthlyFlow = sortedMonths.map((mKey) => {
      const data = monthlyMap.get(mKey)!;
      const [year, month] = mKey.split('-');
      const d = new Date(Number(year), Number(month) - 1, 15);
      const monthName = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
      return {
        month: mKey,
        monthName: monthName.charAt(0).toUpperCase() + monthName.slice(1),
        revenue: data.revenue,
        expense: data.expense,
        net: data.revenue - data.expense,
      };
    });

    return {
      totalRevenue,
      totalExpenses,
      netResult,
      topCategories,
      monthlyFlow,
    };
  }

  /**
   * Registers a financial transaction with associated party and category allocation.
   */
  async createFinancialEntry(
    dto: CreateFinancialEntryDTO,
    userId: string
  ): Promise<FinancialEntry> {
    if (!dto.farm_id || !dto.document_number.trim() || !dto.issue_date) {
      throw new Error('Fazenda, número do documento e data de emissão são obrigatórios.');
    }

    let partyId: string | null = null;

    // 1. Resolve or create Party
    if (dto.party_name && dto.party_name.trim()) {
      const isExpense = dto.entry_type === 'expense';
      const cleanTaxId = dto.party_tax_id ? dto.party_tax_id.replace(/\D/g, '') : null;

      // Look for existing party
      const { data: existingParty } = await this.client
        .from('parties')
        .select('id')
        .eq('farm_id', dto.farm_id)
        .eq('name', dto.party_name.trim())
        .is('deleted_at', null)
        .maybeSingle();

      if (existingParty) {
        partyId = existingParty.id;
      } else {
        const { data: newParty, error: partyError } = await this.client
          .from('parties')
          .insert({
            farm_id: dto.farm_id,
            name: dto.party_name.trim(),
            tax_id: cleanTaxId,
            is_supplier: isExpense,
            is_customer: !isExpense,
          })
          .select('id')
          .single();

        if (partyError) {
          throw new Error(`Falha ao registrar fornecedor/cliente: ${partyError.message}`);
        }
        partyId = newParty.id;
      }
    }

    // 2. Insert main Financial Entry
    const { data: entry, error: entryError } = await this.client
      .from('financial_entries')
      .insert({
        farm_id: dto.farm_id,
        entry_type: dto.entry_type,
        document_number: dto.document_number.trim(),
        issue_date: dto.issue_date,
        party_id: partyId,
        description: dto.description?.trim() || null,
        total_amount: Number(dto.total_amount),
        notes: dto.notes?.trim() || null,
        source: dto.source || 'manual',
        created_by: userId,
      })
      .select('*')
      .single();

    if (entryError || !entry) {
      throw new Error(`Falha ao registrar lançamento financeiro: ${entryError?.message || 'Erro desconhecido'}`);
    }

    // 3. Insert items
    if (dto.items && dto.items.length > 0) {
      const itemInserts = dto.items.map((item) => ({
        financial_entry_id: entry.id,
        farm_id: dto.farm_id,
        category_id: item.category_id,
        category_item_id: item.category_item_id || null,
        description: item.description?.trim() || null,
        quantity: Number(item.quantity) || 1,
        unit: item.unit?.trim() || null,
        unit_amount: item.unit_amount != null ? Number(item.unit_amount) : Number(item.total_amount),
        total_amount: Number(item.total_amount),
      }));

      const { error: itemsError } = await this.client
        .from('financial_entry_items')
        .insert(itemInserts);

      if (itemsError) {
        // Rollback entry
        await this.client.from('financial_entries').delete().eq('id', entry.id);
        throw new Error(`Falha ao registrar itens do lançamento: ${itemsError.message}`);
      }
    }

    return {
      id: entry.id,
      farm_id: entry.farm_id,
      entry_type: entry.entry_type as FinancialEntryType,
      document_number: entry.document_number,
      issue_date: entry.issue_date,
      party_id: entry.party_id,
      party_name: dto.party_name,
      description: entry.description,
      total_amount: Number(entry.total_amount),
      notes: entry.notes,
      source: entry.source as FinancialEntry['source'],
      created_by: entry.created_by,
      created_at: entry.created_at,
      updated_at: entry.updated_at,
      deleted_at: entry.deleted_at,
    };
  }

  /**
   * Soft-deletes a financial ledger entry.
   */
  async deleteFinancialEntry(farmId: string, entryId: string): Promise<void> {
    const { error } = await this.client
      .from('financial_entries')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', entryId)
      .eq('farm_id', farmId);

    if (error) {
      throw new Error(`Falha ao excluir lançamento financeiro: ${error.message}`);
    }
  }

  /**
   * Heuristic category suggestion helper from text/item description.
   */
  suggestCategory(text: string) {
    const categoryUiId = sugerirCategoriaPorTexto(text);
    if (!categoryUiId) return null;

    const cat = CATEGORIAS_SISTEMA.find((c) => c.id === categoryUiId);
    if (!cat) return null;

    const lower = text.toLowerCase();
    const itemSug = cat.itens.find((i) => lower.includes(i.toLowerCase().slice(0, 6))) || null;

    return {
      categoryId: cat.id,
      categoryCode: cat.codigo,
      categoryName: cat.nome,
      itemSug,
    };
  }
}
