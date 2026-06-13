import { useState } from 'react';
import { formatDate } from '../App';
import { uploadLogo } from '../supabaseClient';
import { Settings as SettingsIcon, List, Save, Search, Upload, X, Edit2, Trash2 } from 'lucide-react';

export default function Settings({ state, actions }) {
  const { companySettings, auditLogs, user, coa, journalItems } = state;
  const { updateCompanySettings, addCoaAccount, editCoaAccount, deleteCoaAccount } = actions;

  const [activeSubTab, setActiveSubTab] = useState(() => localStorage.getItem('sl_sub_tab_settings') || 'profile');

  // Profile Form State
  const [companyName, setCompanyName] = useState(companySettings.company_name || '');
  const [address, setAddress] = useState(companySettings.address || '');
  const [npwp, setNpwp] = useState(companySettings.npwp || '');
  const [logoUrl, setLogoUrl] = useState(companySettings.logo_url || '');
  const [logoPreview, setLogoPreview] = useState(companySettings.logo_url || '');
  const [logoUploading, setLogoUploading] = useState(false);
  const [currency, setCurrency] = useState(companySettings.currency || 'IDR');
  const [depreciationMethod, setDepreciationMethod] = useState(companySettings.depreciation_method || 'Straight-Line');

  // COA Form State
  const [coaCode, setCoaCode] = useState('');
  const [coaName, setCoaName] = useState('');
  const [coaClass, setCoaClass] = useState('expense');
  const [coaSubClass, setCoaSubClass] = useState('Expense');
  const [coaNormalBalance, setCoaNormalBalance] = useState('Debit');
  const [coaSuccess, setCoaSuccess] = useState('');
  const [coaError, setCoaError] = useState('');
  const [coaSearch, setCoaSearch] = useState('');

  // COA Edit Modal
  const [editingCoa, setEditingCoa] = useState(null); // null = not editing, object = editing
  const [editCode, setEditCode] = useState('');
  const [editName, setEditName] = useState('');
  const [editClass, setEditClass] = useState('');
  const [editSubClass, setEditSubClass] = useState('');
  const [editNormal, setEditNormal] = useState('');
  const [editError, setEditError] = useState('');
  const [deletingCoa, setDeletingCoa] = useState(null); // null = not deleting, object = confirming
  const [deleteError, setDeleteError] = useState('');

  // Audit Log Search
  const [searchQuery, setSearchQuery] = useState('');

  // Messages
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleLogoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Format file harus PNG, JPEG, SVG, atau WebP.');
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran file maksimal 2MB.');
      return;
    }

    // Show local preview immediately
    const previewUrl = URL.createObjectURL(file);
    setLogoPreview(previewUrl);
    setLogoUploading(true);
    setError('');

    const { url, error: uploadError } = await uploadLogo(file);

    setLogoUploading(false);
    URL.revokeObjectURL(previewUrl);

    if (uploadError) {
      setLogoPreview(logoUrl); // revert to old logo
      setError('Gagal mengupload logo: ' + uploadError.message);
      return;
    }

    setLogoUrl(url);
    setLogoPreview(url);
  };

  const handleRemoveLogo = () => {
    setLogoUrl('');
    setLogoPreview('');
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSuccess('');
    setError('');

    try {
      await updateCompanySettings({
        company_name: companyName.trim(),
        address: address.trim(),
        npwp: npwp.trim(),
        logo_url: logoUrl,
        currency,
        depreciation_method: depreciationMethod,
      });
      setSuccess('Profil perusahaan berhasil diperbarui!');
    } catch (err) {
      setError(err.message || 'Gagal menyimpan konfigurasi.');
    }
  };

  const handleAddCoaAccount = async (e) => {
    e.preventDefault();
    setCoaSuccess('');
    setCoaError('');

    try {
      await addCoaAccount({
        code: coaCode.trim(),
        name: coaName.trim(),
        account_class: coaClass,
        sub_classification: coaSubClass,
        normal_balance: coaNormalBalance,
        system_role: null,
        account_purpose: 'operational',
        account_tag: null,
        behaviors: {
          can_pay: false,
          affects_stock: false,
          default_payment: false,
          closing_account: false
        }
      });
      setCoaSuccess(`Akun ${coaCode} - ${coaName} berhasil ditambahkan!`);
      setCoaCode('');
      setCoaName('');
      setCoaClass('expense');
      setCoaSubClass('Expense');
      setCoaNormalBalance('Debit');
    } catch (err) {
      setCoaError(err.message || 'Gagal menambahkan akun.');
    }
  };

  // Track which accounts are used in journal items
  const usedAccountCodes = [...new Set(journalItems.map(ji => ji.account_code))];

  const openEditModal = (acc) => {
    setEditingCoa(acc);
    setEditCode(acc.code);
    setEditName(acc.name);
    setEditClass(acc.account_class);
    setEditSubClass(acc.sub_classification);
    setEditNormal(acc.normal_balance);
    setEditError('');
  };

  const handleEditCoa = async (e) => {
    e.preventDefault();
    setEditError('');
    try {
      await editCoaAccount(editingCoa.code, {
        code: editCode.trim(),
        name: editName.trim(),
        account_class: editClass,
        sub_classification: editSubClass,
        normal_balance: editNormal,
      });
      setCoaSuccess(`Akun ${editCode} berhasil diperbarui!`);
      setEditingCoa(null);
    } catch (err) {
      setEditError(err.message || 'Gagal mengedit akun.');
    }
  };

  const handleDeleteCoa = async () => {
    setDeleteError('');
    try {
      await deleteCoaAccount(deletingCoa.code);
      setCoaSuccess(`Akun ${deletingCoa.code} - ${deletingCoa.name} berhasil dihapus!`);
      setDeletingCoa(null);
    } catch (err) {
      setDeleteError(err.message || 'Gagal menghapus akun.');
    }
  };

  const renderAuditValue = (val) => {
    if (!val) return '-';
    try {
      const obj = typeof val === 'string' ? JSON.parse(val) : val;
      return (
        <div style={{ fontSize: '11px', maxWidth: '200px' }}>
          {Object.entries(obj).map(([key, value]) => (
            <div key={key} style={{ marginBottom: '2px' }}>
              <strong>{key}:</strong> {String(value)}
            </div>
          ))}
        </div>
      );
    } catch {
      return <span style={{ fontSize: '11px' }}>{String(val)}</span>;
    }
  };

  const filteredCoa = coa.filter(acc => {
    if (!coaSearch) return true;
    const query = coaSearch.toLowerCase();
    return (
      acc.code.toLowerCase().includes(query) ||
      acc.name.toLowerCase().includes(query)
    );
  });

  const filteredLogs = auditLogs.filter(log => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      log.action.toLowerCase().includes(query) ||
      (log.user_email && log.user_email.toLowerCase().includes(query)) ||
      (log.table_name && log.table_name.toLowerCase().includes(query))
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Pengaturan Sistem</h2>
          <p style={{ color: 'var(--color-text-muted)', margin: '0.25rem 0 0 0' }}>
            Konfigurasi profil perusahaan, chart of accounts, dan log audit
          </p>
        </div>

        <div className="tab-group" style={{ display: 'flex', gap: '0.5rem', background: 'rgba(255,255,255,0.02)', padding: '4px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
          <button
            className={`btn ${activeSubTab === 'profile' ? 'btn-primary' : 'btn-outline'}`}
            style={{ padding: '6px 14px', fontSize: '13px' }}
            onClick={() => { setActiveSubTab('profile'); localStorage.setItem('sl_sub_tab_settings', 'profile'); }}
          >
            <SettingsIcon size={14} style={{ marginRight: '6px' }} /> Profil Perusahaan
          </button>
          <button
            className={`btn ${activeSubTab === 'coa' ? 'btn-primary' : 'btn-outline'}`}
            style={{ padding: '6px 14px', fontSize: '13px' }}
            onClick={() => { setActiveSubTab('coa'); localStorage.setItem('sl_sub_tab_settings', 'coa'); }}
          >
            <List size={14} style={{ marginRight: '6px' }} /> Chart of Accounts
          </button>
          <button
            className={`btn ${activeSubTab === 'audit' ? 'btn-primary' : 'btn-outline'}`}
            style={{ padding: '6px 14px', fontSize: '13px' }}
            onClick={() => { setActiveSubTab('audit'); localStorage.setItem('sl_sub_tab_settings', 'audit'); }}
          >
            <List size={14} style={{ marginRight: '6px' }} /> Log Audit
          </button>
        </div>
      </div>

      {activeSubTab === 'profile' && (
        <div className="card glass-panel" style={{ padding: '1.5rem', maxWidth: '700px' }}>
          <h4 style={{ margin: '0 0 1.25rem 0' }}>Profil & Preferensi Akuntansi</h4>
          
          {error && <div className="alert alert-danger">⚠️ {error}</div>}
          {success && <div className="alert alert-success">✅ {success}</div>}

          <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="form-group">
              <label>Nama Perusahaan / UMKM</label>
              <input 
                type="text" 
                value={companyName} 
                onChange={(e) => setCompanyName(e.target.value)} 
                required 
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>Nomor NPWP</label>
                <input 
                  type="text" 
                  value={npwp} 
                  onChange={(e) => setNpwp(e.target.value)} 
                />
              </div>
              <div className="form-group">
                <label>Mata Uang</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  <option value="IDR">Rupiah (IDR)</option>
                  <option value="USD">Dollar (USD)</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Alamat Lengkap</label>
              <textarea 
                value={address} 
                onChange={(e) => setAddress(e.target.value)} 
                rows={3} 
                required
              />
            </div>

            <div className="form-group">
              <label>Logo Perusahaan</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                {logoPreview && (
                  <div style={{ position: 'relative', display: 'inline-block' }}>
                    <img
                      src={logoPreview}
                      alt="Logo Preview"
                      style={{
                        width: '64px',
                        height: '64px',
                        objectFit: 'contain',
                        borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        background: 'rgba(255,255,255,0.05)',
                        padding: '4px'
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      style={{
                        position: 'absolute',
                        top: '-6px',
                        right: '-6px',
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        border: 'none',
                        background: 'var(--color-danger, #e53e3e)',
                        color: '#fff',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 0
                      }}
                      title="Hapus logo"
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}
                <label
                  htmlFor="logo-upload"
                  className="btn btn-outline"
                  style={{
                    cursor: logoUploading ? 'wait' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    fontSize: '13px',
                    opacity: logoUploading ? 0.7 : 1
                  }}
                >
                  <Upload size={14} />
                  {logoUploading ? 'Mengupload...' : logoPreview ? 'Ganti Logo' : 'Upload Logo'}
                </label>
                <input
                  id="logo-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
                  onChange={handleLogoChange}
                  style={{ display: 'none' }}
                  disabled={logoUploading}
                />
              </div>
              <small style={{ color: 'var(--color-text-muted)', fontSize: '11px', marginTop: '4px', display: 'block' }}>
                Format: PNG, JPEG, SVG, atau WebP. Maksimal 2MB.
              </small>
            </div>

            <div className="form-group">
              <label>Metode Penyusutan Aset</label>
              <select value={depreciationMethod} onChange={(e) => setDepreciationMethod(e.target.value)}>
                <option value="Straight-Line">Straight Line (Garis Lurus)</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <Save size={16} /> Simpan Pengaturan
            </button>
          </form>
        </div>
      )}

      {activeSubTab === 'coa' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card glass-panel" style={{ padding: '1.5rem', maxWidth: '700px' }}>
            <h4 style={{ margin: '0 0 1rem 0' }}>Tambah Akun Baru</h4>
            
            {coaError && <div className="alert alert-danger">⚠️ {coaError}</div>}
            {coaSuccess && <div className="alert alert-success">✅ {coaSuccess}</div>}

            <form onSubmit={handleAddCoaAccount} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Kode Akun</label>
                  <input 
                    type="text" 
                    value={coaCode} 
                    onChange={(e) => setCoaCode(e.target.value)} 
                    placeholder="8010"
                    required 
                  />
                </div>
                <div className="form-group">
                  <label>Nama Akun</label>
                  <input 
                    type="text" 
                    value={coaName} 
                    onChange={(e) => setCoaName(e.target.value)} 
                    placeholder="Beban Iklan"
                    required 
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Klasifikasi</label>
                  <select value={coaClass} onChange={(e) => setCoaClass(e.target.value)}>
                    <option value="asset">Aset</option>
                    <option value="liability">Kewajiban</option>
                    <option value="equity">Ekuitas</option>
                    <option value="revenue">Pendapatan</option>
                    <option value="expense">Beban</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Sub-Klasifikasi</label>
                  <select value={coaSubClass} onChange={(e) => setCoaSubClass(e.target.value)}>
                    <option value="Current Asset">Current Asset</option>
                    <option value="Fixed Asset">Fixed Asset</option>
                    <option value="Current Liability">Current Liability</option>
                    <option value="Long-Term Liability">Long-Term Liability</option>
                    <option value="Equity">Equity</option>
                    <option value="Revenue">Revenue</option>
                    <option value="Cost of Goods Sold">Cost of Goods Sold</option>
                    <option value="Expense">Expense</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Normal Balance</label>
                  <select value={coaNormalBalance} onChange={(e) => setCoaNormalBalance(e.target.value)}>
                    <option value="Debit">Debit</option>
                    <option value="Credit">Credit</option>
                  </select>
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                Tambah Akun
              </button>
            </form>
          </div>

          <div className="card glass-panel" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h4 style={{ margin: 0 }}>Daftar Akun ({filteredCoa.length})</h4>
              <div className="form-group" style={{ margin: 0, position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                <input
                  type="text"
                  placeholder="Cari kode atau nama..."
                  value={coaSearch}
                  onChange={(e) => setCoaSearch(e.target.value)}
                  style={{ paddingLeft: '30px', fontSize: '12px', width: '220px', margin: 0 }}
                />
              </div>
            </div>

            <div className="table-responsive">
              <table className="table" style={{ fontSize: '13px' }}>
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Nama Akun</th>
                    <th>Klasifikasi</th>
                    <th>Sub-Klasifikasi</th>
                    <th>Normal Balance</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCoa.length > 0 ? filteredCoa.map(acc => {
                    const isUsed = usedAccountCodes.includes(acc.code);
                    const isSystem = !!acc.system_role;
                    return (
                    <tr key={acc.code}>
                      <td style={{ fontFamily: 'monospace', fontWeight: '600' }}>{acc.code}</td>
                      <td style={{ fontWeight: '500' }}>{acc.name}</td>
                      <td>{acc.account_class}</td>
                      <td>{acc.sub_classification}</td>
                      <td>{acc.normal_balance}</td>
                      <td>
                        {isSystem ? (
                          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Sistem</span>
                        ) : isUsed ? (
                          <span style={{ fontSize: '11px', color: 'var(--color-primary)' }}>Digunakan</span>
                        ) : (
                          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Tersedia</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="btn btn-outline"
                          style={{ padding: '4px 8px', marginRight: '4px' }}
                          onClick={() => openEditModal(acc)}
                          title="Edit akun"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          className="btn btn-outline"
                          style={{ padding: '4px 8px', color: 'var(--color-danger)' }}
                          onClick={() => { setDeletingCoa(acc); setDeleteError(''); }}
                          disabled={isUsed || isSystem}
                          title={isUsed ? 'Akun digunakan dalam jurnal' : isSystem ? 'Akun sistem tidak bisa dihapus' : 'Hapus akun'}
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>
                        {coa.length === 0 ? 'Belum ada data COA di database.' : 'Tidak ada akun yang cocok dengan pencarian.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'audit' && (
        <div className="card glass-panel" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h4 style={{ margin: 0 }}>Log Audit Aktivitas</h4>
            <div className="form-group" style={{ margin: 0, position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
              <input
                type="text"
                placeholder="Cari aktivitas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '30px', fontSize: '12px', width: '220px', margin: 0 }}
              />
            </div>
          </div>

          <div className="table-responsive">
            <table className="table" style={{ fontSize: '12px' }}>
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Email</th>
                  <th>Aktivitas</th>
                  <th>Tabel</th>
                  <th>Record ID</th>
                  <th>Nilai Lama</th>
                  <th>Nilai Baru</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.length > 0 ? (
                  filteredLogs.map(log => (
                    <tr key={log.id}>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--color-text-muted)' }}>
                        {new Date(log.created_at).toLocaleString('id-ID')}
                      </td>
                      <td>{log.user_email}</td>
                      <td>{log.action}</td>
                      <td style={{ fontFamily: 'monospace' }}>{log.table_name || '-'}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: '10px' }}>
                        {log.record_id ? log.record_id.substring(0, 8) : '-'}
                      </td>
                      <td>{renderAuditValue(log.old_value)}</td>
                      <td>{renderAuditValue(log.new_value)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>
                      Tidak ada log aktivitas
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit COA Modal */}
      {editingCoa && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0 }}>Edit Akun COA</h4>
              <button onClick={() => setEditingCoa(null)} style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            {editError && <div className="alert alert-danger" style={{ fontSize: '12px' }}>⚠️ {editError}</div>}

            <form onSubmit={handleEditCoa} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Kode Akun</label>
                  <input type="text" value={editCode} onChange={(e) => setEditCode(e.target.value)} required />
                  {usedAccountCodes.includes(editingCoa.code) && editCode !== editingCoa.code && (
                    <small style={{ color: 'var(--color-danger)', fontSize: '11px' }}>Akun digunakan di jurnal, kode tidak dapat diubah</small>
                  )}
                </div>
                <div className="form-group">
                  <label>Nama Akun</label>
                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Klasifikasi</label>
                  <select value={editClass} onChange={(e) => setEditClass(e.target.value)}>
                    <option value="asset">Aset</option>
                    <option value="liability">Kewajiban</option>
                    <option value="equity">Ekuitas</option>
                    <option value="revenue">Pendapatan</option>
                    <option value="expense">Beban</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Sub-Klasifikasi</label>
                  <select value={editSubClass} onChange={(e) => setEditSubClass(e.target.value)}>
                    <option value="Current Asset">Current Asset</option>
                    <option value="Fixed Asset">Fixed Asset</option>
                    <option value="Current Liability">Current Liability</option>
                    <option value="Long-Term Liability">Long-Term Liability</option>
                    <option value="Equity">Equity</option>
                    <option value="Revenue">Revenue</option>
                    <option value="Cost of Goods Sold">Cost of Goods Sold</option>
                    <option value="Expense">Expense</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Normal Balance</label>
                  <select value={editNormal} onChange={(e) => setEditNormal(e.target.value)}>
                    <option value="Debit">Debit</option>
                    <option value="Credit">Credit</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setEditingCoa(null)}>Batal</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>Simpan Perubahan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete COA Confirmation Modal */}
      {deletingCoa && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card glass-panel" style={{ width: '100%', maxWidth: '400px', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, color: 'var(--color-danger)' }}>Hapus Akun</h4>
              <button onClick={() => setDeletingCoa(null)} style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            {deleteError && <div className="alert alert-danger" style={{ fontSize: '12px' }}>⚠️ {deleteError}</div>}

            <p style={{ margin: 0 }}>
              Apakah Anda yakin ingin menghapus akun <strong>{deletingCoa.code} - {deletingCoa.name}</strong>?
            </p>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>
              Tindakan ini tidak dapat dibatalkan. Akun yang sudah digunakan dalam jurnal tidak dapat dihapus.
            </p>

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setDeletingCoa(null)}>Batal</button>
              <button type="button" className="btn btn-primary" style={{ flex: 1, background: 'var(--color-danger)' }} onClick={handleDeleteCoa}>Ya, Hapus</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
