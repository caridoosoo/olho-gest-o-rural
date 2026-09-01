/**
 * OLHO Finance, Ledger & Custom Category Items Service
 * Version: 2.0.0
 * Architecture: Supabase PostgREST Gateway for Financial Entries & Category Sync
 */

import { getSupabaseClient } from './supabase.service.js';
import { CATEGORIAS, KEYWORDS, EVENT_CHANNELS } from '../core/constants.js';
import { getState, setState } from '../core/state.js';
import { emit } from '../core/events.js';

/**
 * Loads all categories and category items for the active farm.
 * Syncs system categories and custom farm items from Supabase `finance_category_items`.
 * 
 * @param {string} farmId
 */
export async function loadCategoriesAndCustomItems(farmId) {
  const supabase = getSupabaseClient();

  const [catRes, itemRes] = await Promise.all([
    supabase
      .from('finance_categories')
      .select('id, code, name, farm_id')
      .is('deleted_at', null),
    supabase
      .from('finance_category_items')
      .select('id, category_id, farm_id, name, default_unit, notes, is_custom')
      .is('deleted_at', null)
  ]);

  if (catRes.error) throw catRes.error;
  if (itemRes.error) throw itemRes.error;

  const categoryIds = {};
  const itemIds = {};
  const customItems = {};

  const byCode = Object.fromEntries(CATEGORIAS.map(c => [c.codigo, c]));
  catRes.data.forEach(c => {
    const ui = byCode[c.code];
    if (ui) categoryIds[ui.id] = c.id;
  });

  const catUiByDb = Object.fromEntries(Object.entries(categoryIds).map(([u, d]) => [d, u]));

  itemRes.data.forEach(i => {
    const uiCatId = catUiByDb[i.category_id];
    if (!uiCatId) return;

    if (i.is_custom && i.farm_id === farmId) {
      if (!customItems[uiCatId]) customItems[uiCatId] = [];
      customItems[uiCatId].push({
        id: i.id,
        nome: i.name,
        unidade: i.default_unit || '',
        obs: i.notes || ''
      });
    }
    itemIds[`${uiCatId}:${i.name}`] = i.id;
  });

  if (getState().tenant?.activeFarmId === farmId) {
    setState(prev => ({
      finance: {
        ...prev.finance,
        categories: catRes.data,
        categoryIds,
        itemIds,
        customItems
      }
    }), 'LOAD_CATEGORIES_AND_ITEMS');
  }

  return {
    categories: catRes.data,
    customItems,
    categoryIds,
    itemIds
  };
}

/**
 * Persists a newly created custom category item to Supabase database (`finance_category_items`).
 * 
 * @param {Object} payload
 * @param {string} payload.farmId - Active farm UUID
 * @param {string} payload.categoryUiId - UI Category ID ('1'-'27')
 * @param {string} payload.name - Name of custom item
 * @param {string} [payload.defaultUnit='unid'] - Measurement unit
 * @param {string} [payload.notes=''] - Optional description
 * @returns {Promise<{ id: string, nome: string, unidade: string, obs: string }>}
 */
export async function saveCustomItem({ farmId, categoryUiId, name, defaultUnit = 'unid', notes = '' }) {
  if (!farmId || !categoryUiId || !name) {
    throw new Error('Parâmetros obrigatórios ausentes para criação de item personalizado.');
  }

  const { finance } = getState();
  const categoryDbId = finance.categoryIds[categoryUiId];

  if (!categoryDbId) {
    throw new Error(`Categoria ${categoryUiId} não encontrada no banco de dados.`);
  }

  const supabase = getSupabaseClient();
  const payload = {
    farm_id: farmId,
    category_id: categoryDbId,
    name: String(name).trim(),
    default_unit: defaultUnit || null,
    notes: notes ? String(notes).trim() : null,
    is_custom: true
  };

  const { data, error } = await supabase
    .from('finance_category_items')
    .insert(payload)
    .select('id, name, default_unit, notes')
    .single();

  if (error) {
    throw error;
  }

  const newItem = {
    id: data.id,
    nome: data.name,
    unidade: data.default_unit || '',
    obs: data.notes || ''
  };

  setState(prev => {
    const prevCustom = { ...(prev.finance.customItems || {}) };
    const list = [...(prevCustom[categoryUiId] || [])];
    list.push(newItem);
    prevCustom[categoryUiId] = list;

    const newItemIds = {
      ...(prev.finance.itemIds || {}),
      [`${categoryUiId}:${newItem.nome}`]: data.id
    };

    return {
      finance: {
        ...prev.finance,
        customItems: prevCustom,
        itemIds: newItemIds
      }
    };
  }, 'SAVE_CUSTOM_ITEM');

  emit(EVENT_CHANNELS.CUSTOM_ITEM_SAVED, { categoryUiId, item: newItem });
  return newItem;
}

/**
 * Soft-deletes a custom category item from Supabase (`finance_category_items`).
 * 
 * @param {string} farmId
 * @param {string} categoryUiId
 * @param {string} itemId
 */
export async function deleteCustomItem(farmId, categoryUiId, itemId) {
  if (!farmId || !itemId) {
    throw new Error('Identificadores ausentes para exclusão.');
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('finance_category_items')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', itemId)
    .eq('farm_id', farmId);

  if (error) {
    throw error;
  }

  setState(prev => {
    const prevCustom = { ...(prev.finance.customItems || {}) };
    if (prevCustom[categoryUiId]) {
      prevCustom[categoryUiId] = prevCustom[categoryUiId].filter(i => i.id !== itemId);
      if (!prevCustom[categoryUiId].length) {
        delete prevCustom[categoryUiId];
      }
    }
    return {
      finance: {
        ...prev.finance,
        customItems: prevCustom
      }
    };
  }, 'DELETE_CUSTOM_ITEM');

  emit(EVENT_CHANNELS.CUSTOM_ITEM_DELETED, { categoryUiId, itemId });
}

/**
 * Loads active financial ledger entries for farm with items and party relations.
 * 
 * @param {string} farmId
 */
export async function loadFinancialLedger(farmId) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('financial_entries')
    .select(`
      id,
      entry_type,
      document_number,
      issue_date,
      description,
      total_amount,
      notes,
      party:parties(name),
      items:financial_entry_items(
        id,
        category_id,
        category_item_id,
        quantity,
        unit,
        unit_amount,
        total_amount,
        description
      )
    `)
    .eq('farm_id', farmId)
    .is('deleted_at', null)
    .order('issue_date', { ascending: false });

  if (error) {
    throw error;
  }

  const { finance } = getState();
  const catUiByDb = Object.fromEntries(Object.entries(finance.categoryIds).map(([u, d]) => [d, u]));

  const mappedEntries = (data || []).map(e => {
    const it = e.items?.[0] || {};
    const cid = catUiByDb[it.category_id] || '';
    const cat = CATEGORIAS.find(c => c.id === cid);
    const issueDate = e.issue_date || '';
    let monthName = '';
    if (issueDate) {
      const d = new Date(issueDate + 'T12:00:00');
      monthName = d.toLocaleString('pt-BR', { month: 'long' });
      monthName = monthName.charAt(0).toUpperCase() + monthName.slice(1);
    }

    return {
      id: e.id,
      tipo: e.entry_type === 'revenue' ? 'receita' : 'despesa',
      numero: e.document_number,
      data: issueDate,
      fornecedor: e.party?.name || '',
      descricao: e.description || '',
      valor: Number(e.total_amount),
      qtd: it.quantity || 1,
      unidade: it.unit || '',
      categoriaId: cid,
      categoriaNome: cat?.nome || '',
      subitem: it.description || '',
      mes: monthName,
      obs: e.notes || ''
    };
  });

  if (getState().tenant?.activeFarmId === farmId) {
    setState(prev => ({
      finance: {
        ...prev.finance,
        entries: mappedEntries
      }
    }), 'LOAD_FINANCIAL_LEDGER');
  }

  return mappedEntries;
}

/**
 * Creates a financial entry with party and item relation.
 * 
 * @param {Object} payload
 */
export async function createFinancialEntry(payload) {
  const { farmId, entryType, documentNumber, issueDate, partyName, totalAmount, notes, categoryUiId, subitemName, quantity, unit, description } = payload;
  const { auth, finance } = getState();

  const categoryDbId = finance.categoryIds[categoryUiId];
  if (!categoryDbId) {
    throw new Error('Categoria contábil não encontrada.');
  }

  const supabase = getSupabaseClient();
  let partyId = null;
  let entryId = null;

  try {
    // 1. Find or create party if name provided
    if (partyName && partyName.trim()) {
      const isSupplier = entryType === 'expense';
      const { data: partyData, error: partyError } = await supabase
        .from('parties')
        .insert({
          farm_id: farmId,
          name: partyName.trim(),
          is_supplier: isSupplier,
          is_customer: !isSupplier
        })
        .select('id')
        .single();

      if (partyError) throw partyError;
      partyId = partyData.id;
    }

    // 2. Insert financial entry
    const entryPayload = {
      farm_id: farmId,
      entry_type: entryType === 'receita' ? 'revenue' : 'expense',
      document_number: documentNumber,
      issue_date: issueDate || null,
      party_id: partyId,
      description: description ? description.trim() : null,
      total_amount: Number(totalAmount),
      notes: notes ? notes.trim() : null,
      created_by: auth.user?.id || null
    };

    const { data: entryData, error: entryError } = await supabase
      .from('financial_entries')
      .insert(entryPayload)
      .select('id')
      .single();

    if (entryError) throw entryError;
    entryId = entryData.id;

    // 3. Insert financial entry item
    const categoryItemId = finance.itemIds[`${categoryUiId}:${subitemName}`] || null;
    const itemPayload = {
      financial_entry_id: entryId,
      farm_id: farmId,
      category_id: categoryDbId,
      category_item_id: categoryItemId,
      description: subitemName || null,
      quantity: Number(quantity) || 1,
      unit: unit || null,
      unit_amount: Number(totalAmount),
      total_amount: Number(totalAmount)
    };

    const { error: itemError } = await supabase
      .from('financial_entry_items')
      .insert(itemPayload);

    if (itemError) throw itemError;

    // 4. Reload ledger
    await loadFinancialLedger(farmId);
    emit(EVENT_CHANNELS.ENTRY_CREATED, { entryId });
    return { id: entryId };
  } catch (err) {
    if (entryId) {
      await supabase
        .from('financial_entries')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', entryId)
        .eq('farm_id', farmId);
    }
    throw err;
  }
}

/**
 * Soft-deletes a financial ledger entry.
 * @param {string} farmId
 * @param {string} entryId
 */
export async function deleteFinancialEntry(farmId, entryId) {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('financial_entries')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', entryId)
    .eq('farm_id', farmId);

  if (error) {
    throw error;
  }

  setState(prev => ({
    finance: {
      ...prev.finance,
      entries: prev.finance.entries.filter(e => e.id !== entryId)
    }
  }), 'DELETE_FINANCIAL_ENTRY');

  emit(EVENT_CHANNELS.ENTRY_DELETED, { entryId });
}

/**
 * Suggests category and subitem from invoice text.
 * @param {string} text
 * @returns {{ categoryId: string, itemSug: string | null } | null}
 */
export function suggestCategory(text) {
  if (!text || !text.trim()) return null;
  const desc = text.toLowerCase();
  let melhorCat = null;
  let melhorScore = 0;

  Object.entries(KEYWORDS).forEach(([id, words]) => {
    let score = 0;
    words.forEach(w => {
      if (desc.includes(w)) score++;
    });
    if (score > melhorScore) {
      melhorScore = score;
      melhorCat = id;
    }
  });

  if (melhorCat && melhorScore > 0) {
    const cat = CATEGORIAS.find(c => c.id === melhorCat);
    const itemSug = cat?.itens.find(i => desc.includes(i.toLowerCase().substring(0, 6))) || null;
    return {
      categoryId: melhorCat,
      categoryName: cat?.nome || '',
      categoryCode: cat?.codigo || '',
      itemSug
    };
  }

  return null;
}
