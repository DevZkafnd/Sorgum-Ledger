import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Supabase URL dan Anon Key harus diatur di file .env');
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
});

// ─── Database Helper Functions ─────────────────────────────────────────────

/**
 * Get all records from a table
 */
export async function getAll(table) {
  try {
    let query = supabase.from(table).select('*');
    
    // Only order by created_at if table has it (some tables don't)
    const tablesWithCreatedAt = ['coa', 'users', 'invitations', 'inventory', 'transactions', 'journal_entries', 'fixed_assets', 'depreciation_records', 'audit_logs'];
    if (tablesWithCreatedAt.includes(table)) {
      query = query.order('created_at', { ascending: false });
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error(`Error getting all from ${table}:`, error);
    return { data: [], error };
  }
}

/**
 * Get a single record by ID
 */
export async function getById(table, id) {
  try {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error(`Error getting ${table} by id:`, error);
    return { data: null, error };
  }
}

/**
 * Insert a new record
 */
export async function insert(table, record) {
  try {
    const { data, error } = await supabase
      .from(table)
      .insert(record)
      .select()
      .single();
    
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error(`Error inserting to ${table}:`, error);
    return { data: null, error };
  }
}

/**
 * Update a record by ID
 */
export async function update(table, id, updates) {
  try {
    const { data, error } = await supabase
      .from(table)
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error(`Error updating ${table}:`, error);
    return { data: null, error };
  }
}

/**
 * Delete a record by ID or by custom column
 */
export async function deleteRecord(table, idOrValue, columnName = 'id') {
  try {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq(columnName, idOrValue);
    
    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error(`Error deleting from ${table}:`, error);
    return { error };
  }
}

/**
 * Update inventory stock
 */
export async function updateStock(sku, newStock) {
  try {
    const { data, error } = await supabase
      .from('inventory')
      .update({ stock: newStock })
      .eq('sku', sku)
      .select()
      .single();
    
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error(`Error updating stock for ${sku}:`, error);
    return { data: null, error };
  }
}

/**
 * Get company settings (single record per user)
 */
export async function getSettings() {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return { data: null, error: new Error('Not authenticated') };
    }

    const { data, error } = await supabase
      .from('company_settings')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();
    
    if (error) throw error;
    
    // Return default settings if none exist
    if (!data) {
      return {
        data: {
          company_name: 'Sorgumology',
          address: '',
          npwp: '',
          logo_url: '',
          currency: 'IDR',
          depreciation_method: 'Straight-Line',
          fiscal_year_start: 1
        },
        error: null
      };
    }
    
    return { data, error: null };
  } catch (error) {
    console.error('Error getting settings:', error);
    return { data: null, error };
  }
}

/**
 * Upsert company settings
 */
export async function upsertSettings(settings) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('Not authenticated');
    }

    const { data, error } = await supabase
      .from('company_settings')
      .upsert({
        ...settings,
        user_id: user.id,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      })
      .select()
      .single();
    
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error upserting settings:', error);
    return { data: null, error };
  }
}

/**
 * Get journal items with entry details
 */
export async function getJournalItemsWithEntries() {
  try {
    const { data, error } = await supabase
      .from('journal_items')
      .select(`
        *,
        journal_entries (
          id,
          date,
          description,
          is_closed
        )
      `)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error getting journal items:', error);
    return { data: [], error };
  }
}

/**
 * Upload a logo file to Supabase Storage and return the public URL
 */
export async function uploadLogo(file) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const ext = file.name.split('.').pop();
    const filePath = `${user.id}/logo.${ext}`;

    // Upload (upsert to overwrite old logos)
    const { error: uploadError } = await supabase.storage
      .from('company-logos')
      .upload(filePath, file, { upsert: true });

    if (uploadError) throw uploadError;

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('company-logos')
      .getPublicUrl(filePath);

    return { url: urlData.publicUrl, error: null };
  } catch (error) {
    console.error('Error uploading logo:', error);
    return { url: null, error };
  }
}

/**
 * Authentication helpers
 */
export const auth = {
  async getSession() {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error getting session:', error);
      return { data: null, error };
    }
  },

  async getUser() {
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error getting user:', error);
      return { data: null, error };
    }
  },

  async signIn(email, password) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error signing in:', error);
      return { data: null, error };
    }
  },

  async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Error signing out:', error);
      return { error };
    }
  },

  onAuthStateChange(callback) {
    return supabase.auth.onAuthStateChange(callback);
  }
};

/**
 * Ensure COA accounts exist for given codes. Auto-creates missing entries.
 * This guarantees journal items always have valid account_code references.
 */
const COA_DEFAULTS = {
  '1010': { name: 'Kas', account_class: 'asset', sub_classification: 'Current Asset', normal_balance: 'Debit', system_role: 'default_cash_account', account_purpose: 'operational', account_tag: 'cash', behaviors: { can_pay: true, affects_stock: false, default_payment: true, closing_account: false } },
  '1050': { name: 'Persediaan Barang Jadi', account_class: 'asset', sub_classification: 'Current Asset', normal_balance: 'Debit', system_role: 'default_inventory_finished_account', account_purpose: 'operational', account_tag: 'inventory', behaviors: { can_pay: false, affects_stock: true, default_payment: false, closing_account: false } },
  '1060': { name: 'Persediaan Bahan Baku', account_class: 'asset', sub_classification: 'Current Asset', normal_balance: 'Debit', system_role: 'default_inventory_raw_account', account_purpose: 'operational', account_tag: 'inventory', behaviors: { can_pay: false, affects_stock: true, default_payment: false, closing_account: false } },
  '1230': { name: 'Mesin & Peralatan', account_class: 'asset', sub_classification: 'Fixed Asset', normal_balance: 'Debit', system_role: 'default_fixed_asset_account', account_purpose: 'operational', account_tag: 'fixed_asset', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false } },
  '1260': { name: 'Akumulasi Penyusutan', account_class: 'asset', sub_classification: 'Contra Asset', normal_balance: 'Credit', system_role: 'default_accum_depr_account', account_purpose: 'adjustment', account_tag: 'contra_asset', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false } },
  '3020': { name: 'Laba Ditahan', account_class: 'equity', sub_classification: 'Equity', normal_balance: 'Credit', system_role: 'default_retained_earnings', account_purpose: 'closing', account_tag: 'equity', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false } },
  '3030': { name: 'Laba Tahun Berjalan', account_class: 'equity', sub_classification: 'Equity', normal_balance: 'Credit', system_role: 'default_income_summary', account_purpose: 'closing', account_tag: 'equity', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: true } },
  '4010': { name: 'Penjualan Produk', account_class: 'revenue', sub_classification: 'Revenue', normal_balance: 'Credit', system_role: 'default_sales_account', account_purpose: 'operational', account_tag: 'revenue', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false } },
  '5010': { name: 'HPP', account_class: 'expense', sub_classification: 'Cost of Goods Sold', normal_balance: 'Debit', system_role: 'default_cogs_account', account_purpose: 'operational', account_tag: 'cogs', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false } },
  '6010': { name: 'Beban Marketing', account_class: 'expense', sub_classification: 'Expense', normal_balance: 'Debit', system_role: null, account_purpose: 'operational', account_tag: 'expense', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false } },
  '6110': { name: 'Gaji Karyawan', account_class: 'expense', sub_classification: 'Expense', normal_balance: 'Debit', system_role: 'default_salary_account', account_purpose: 'operational', account_tag: 'expense', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false } },
  '6120': { name: 'Listrik, Air, Internet', account_class: 'expense', sub_classification: 'Expense', normal_balance: 'Debit', system_role: null, account_purpose: 'operational', account_tag: 'expense', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false } },
  '6130': { name: 'Sewa Kantor', account_class: 'expense', sub_classification: 'Expense', normal_balance: 'Debit', system_role: 'default_rent_account', account_purpose: 'operational', account_tag: 'expense', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false } },
  '6140': { name: 'ATK & Perlengkapan', account_class: 'expense', sub_classification: 'Expense', normal_balance: 'Debit', system_role: 'default_office_supplies_account', account_purpose: 'operational', account_tag: 'expense', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false } },
  '6150': { name: 'Beban Penyusutan', account_class: 'expense', sub_classification: 'Expense', normal_balance: 'Debit', system_role: 'default_depr_expense_account', account_purpose: 'adjustment', account_tag: 'expense', behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false } },
};

/** Auto-detect COA properties from code number */
function inferCoaFromCode(code) {
  const num = parseInt(code, 10);
  if (num >= 1000 && num < 2000) return { account_class: 'asset', sub_classification: num < 1200 ? 'Current Asset' : 'Fixed Asset', normal_balance: 'Debit' };
  if (num >= 2000 && num < 3000) return { account_class: 'liability', sub_classification: num < 2200 ? 'Current Liability' : 'Long-Term Liability', normal_balance: 'Credit' };
  if (num >= 3000 && num < 4000) return { account_class: 'equity', sub_classification: 'Equity', normal_balance: 'Credit' };
  if (num >= 4000 && num < 5000) return { account_class: 'revenue', sub_classification: 'Revenue', normal_balance: 'Credit' };
  if (num >= 5000 && num < 6000) return { account_class: 'expense', sub_classification: 'Cost of Goods Sold', normal_balance: 'Debit' };
  if (num >= 6000 && num < 7000) return { account_class: 'expense', sub_classification: 'Expense', normal_balance: 'Debit' };
  return { account_class: 'expense', sub_classification: 'Expense', normal_balance: 'Debit' };
}

export async function ensureCoaAccounts(codes) {
  if (!codes || codes.length === 0) return;
  
  // Filter out empty/null codes
  const validCodes = codes.filter(c => c && String(c).trim().length > 0);
  if (validCodes.length === 0) return;

  // Check which codes already exist
  const { data: existing } = await supabase
    .from('coa')
    .select('code')
    .in('code', validCodes);
  
  const existingCodes = new Set((existing || []).map(r => r.code));
  const missingCodes = validCodes.filter(c => !existingCodes.has(c));
  
  if (missingCodes.length === 0) return;
  
  // Create missing COA entries
  const newEntries = missingCodes.map(code => {
    const defaults = COA_DEFAULTS[code];
    if (defaults) {
      return { code, ...defaults };
    }
    // Infer from code number
    const inferred = inferCoaFromCode(code);
    return {
      code,
      name: `Akun ${code}`,
      ...inferred,
      system_role: null,
      account_purpose: 'operational',
      account_tag: null,
      behaviors: { can_pay: false, affects_stock: false, default_payment: false, closing_account: false },
    };
  });

  const { error } = await supabase.from('coa').upsert(newEntries, { onConflict: 'code' });
  if (error) {
    console.error('Error auto-creating COA accounts:', error);
  } else {
    console.log(`Auto-created ${newEntries.length} COA accounts:`, missingCodes.join(', '));
  }
}

// Export db object for backwards compatibility
export const db = {
  getAll,
  getById,
  insert,
  update,
  delete: deleteRecord,
  updateStock,
  getSettings,
  upsertSettings,
  getJournalItemsWithEntries,
  uploadLogo,
  ensureCoaAccounts,
  auth
};

export default db;
