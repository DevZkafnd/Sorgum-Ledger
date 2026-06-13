
import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { getCoaByRole } from '../App';

const ExcelUpload = ({ isOpen, onClose, onImport, coa = [] }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [progress, setProgress] = useState(0); // Tambahkan state untuk progress

  const parseExcel = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Cari sheet bernama "TRANSAKSI" (wajib ada)
        let sheetName = workbook.SheetNames.find(s => s === 'TRANSAKSI');
        if (!sheetName) {
          setError('Tidak menemukan sheet bernama "TRANSAKSI". Pastikan file Excel Anda memiliki sheet dengan nama tersebut!');
          setPreview([]);
          return;
        }
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert ke array of arrays tanpa parsing tanggal terlebih dahulu
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true });
        
        if (jsonData.length === 0) {
          setError('File Excel kosong atau format tidak sesuai');
          setPreview([]);
          return;
        }

        // Parse dan validasi data khusus format "TRANSAKSI"
        const parsed = [];
        const seenKeys = new Set(); // Untuk cek duplikat di dalam file Excel
        
        // Mulai dari baris 2 (karena baris 0 dan 1 adalah header)
        for (let i = 2; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!row || row.length === 0) continue;
          
          // Parse PEMASUKAN (kiri): index 1=tanggal, 2=keterangan, 3=nominal
          const [, tglMasuk, ketMasuk, nominalMasuk] = row;
          
          if (tglMasuk && ketMasuk && nominalMasuk) {
            const parsedTx1 = parseSingleTransaction({
              rowNumber: i + 1,
              type: 'Pemasukan',
              tglRaw: tglMasuk,
              keterangan: ketMasuk,
              nominal: nominalMasuk,
              kategori: 'Penjualan',
            });
            
            // Cek apakah sudah ada di dalam file Excel
            if (parsedTx1.valid && parsedTx1.uniqueKey) {
              if (seenKeys.has(parsedTx1.uniqueKey)) {
                parsedTx1.valid = false;
                parsedTx1.errors.push('Duplikat transaksi di dalam file Excel');
              } else {
                seenKeys.add(parsedTx1.uniqueKey);
              }
            }
            
            parsed.push(parsedTx1);
          }
          
          // Parse PENGELUARAN (kanan): index 6=tanggal, 7=keterangan, 8=nominal, 9=kategori
          const tglKeluar = row[6];
          const ketKeluar = row[7];
          const nominalKeluar = row[8];
          const kategoriKeluar = row[9];
          
          if (tglKeluar && ketKeluar && nominalKeluar) {
            const parsedTx2 = parseSingleTransaction({
              rowNumber: i + 1,
              type: 'Pengeluaran',
              tglRaw: tglKeluar,
              keterangan: ketKeluar,
              nominal: nominalKeluar,
              kategori: kategoriKeluar || 'Umum',
            });
            
            // Cek apakah sudah ada di dalam file Excel
            if (parsedTx2.valid && parsedTx2.uniqueKey) {
              if (seenKeys.has(parsedTx2.uniqueKey)) {
                parsedTx2.valid = false;
                parsedTx2.errors.push('Duplikat transaksi di dalam file Excel');
              } else {
                seenKeys.add(parsedTx2.uniqueKey);
              }
            }
            
            parsed.push(parsedTx2);
          }
        }
        
        const finalParsed = parsed.filter(tx => tx !== null);
        
        if (finalParsed.length === 0) {
          setError('Tidak ada data transaksi yang valid ditemukan');
          setPreview([]);
          return;
        }

        // Filter yang valid
        const valid = finalParsed.filter(p => p.valid);
        const invalid = finalParsed.filter(p => !p.valid);

        if (invalid.length > 0) {
          setError(`${invalid.length} baris memiliki error. Cek preview di bawah.`);
        } else {
          setError('');
        }

        setPreview(finalParsed);
      } catch (err) {
        console.error('Excel parse error:', err);
        setError('Gagal membaca file Excel: ' + err.message);
        setPreview([]);
      }
    };
    reader.readAsArrayBuffer(file);
  };
  
  const parseSingleTransaction = ({ rowNumber, type, tglRaw, keterangan, nominal, kategori }) => {
    const errors = [];
    let date = null;
    let cleanedNominal = 0;
    
    // Parse tanggal
    if (tglRaw instanceof Date) {
      const d = tglRaw;
      date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    } else if (typeof tglRaw === 'number') {
      const parsedDate = XLSX.SSF.parse_date_code(tglRaw);
      if (parsedDate) {
        date = `${parsedDate.y}-${String(parsedDate.m).padStart(2, '0')}-${String(parsedDate.d).padStart(2, '0')}`;
      }
    } else if (typeof tglRaw === 'string') {
      if (/^\d{4}-\d{2}-\d{2}$/.test(tglRaw)) {
        date = tglRaw;
      } else {
        const match = tglRaw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
        if (match) {
          const [, day, month, year] = match;
          date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
        } else {
          const dateWithYear = `${tglRaw} ${new Date().getFullYear()}`;
          const parsedDate = new Date(dateWithYear);
          if (!isNaN(parsedDate.getTime())) {
            date = `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}-${String(parsedDate.getDate()).padStart(2, '0')}`;
          }
        }
      }
    }
    
    if (!date) errors.push('Tanggal tidak valid');
    
    // Parse nominal
    if (nominal !== undefined && nominal !== null && nominal !== '') {
      const cleanNominal = String(nominal).replace(/[^0-9.,]/g, '').replace(',', '.');
      cleanedNominal = parseFloat(cleanNominal);
    }
    
    if (!cleanedNominal || isNaN(cleanedNominal)) {
      errors.push('Nominal tidak valid');
    }
    
    // Validasi keterangan
    if (!keterangan || String(keterangan).trim().length === 0) {
      errors.push('Keterangan tidak boleh kosong');
    }
    
    // Create journal items for double-entry with correct COA codes
    let journalItems = [];
    let categoryCoaCode = null;
    if (cleanedNominal > 0) {
      // Resolve COA codes: prefer system_role lookup, fallback to hardcoded defaults
      const cashCode = getCoaByRole(coa, 'default_cash_account') || '1010';
      const salesCode = getCoaByRole(coa, 'default_sales_account') || '4010';
      const inventoryRawCode = getCoaByRole(coa, 'default_inventory_raw_account') || '1060';
      const fixedAssetCode = getCoaByRole(coa, 'default_fixed_asset_account') || '1230';
      const cogsCode = getCoaByRole(coa, 'default_cogs_account') || '5010';
      const salaryCode = getCoaByRole(coa, 'default_salary_account') || '6110';
      const officeSuppliesCode = getCoaByRole(coa, 'default_office_supplies_account') || '6140';
      const rentCode = getCoaByRole(coa, 'default_rent_account') || '6130';

      if (type === 'Pemasukan') {
        categoryCoaCode = salesCode;
        journalItems = [
          { account_code: cashCode, debit: cleanedNominal, credit: 0 },
          { account_code: salesCode, debit: 0, credit: cleanedNominal },
        ];
      } else if (type === 'Pengeluaran') {
        let expenseAccountCode = cogsCode; // Default: HPP / Beban Umum
        if (kategori === 'Bahan baku') expenseAccountCode = inventoryRawCode;
        if (kategori === 'Operasional') expenseAccountCode = officeSuppliesCode;
        if (kategori === 'Alat') expenseAccountCode = fixedAssetCode;
        if (kategori === 'Komisi') expenseAccountCode = salaryCode;
        if (kategori === 'Sewa') expenseAccountCode = rentCode;
        categoryCoaCode = expenseAccountCode;
        
        journalItems = [
          { account_code: expenseAccountCode, debit: cleanedNominal, credit: 0 },
          { account_code: cashCode, debit: 0, credit: cleanedNominal },
        ];
      }
    }
    
    const trimmedDesc = String(keterangan).trim();
    return {
      rowNumber,
      valid: errors.length === 0,
      errors,
      date,
      type,
      category_code: categoryCoaCode, // Use COA code here!
      nominal: cleanedNominal,
      description: trimmedDesc,
      items: journalItems,
      journalItems: journalItems,
      uniqueKey: `${date}-${type}-${trimmedDesc}-${cleanedNominal}`, // Unique key to check duplicates
    };
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      parseExcel(selectedFile);
    }
  };

  const formatRp = (amount) => {
    return 'Rp ' + new Intl.NumberFormat('id-ID').format(amount);
  };

  const handleImport = async () => {
    if (!preview.length) {
      setError('Tidak ada data untuk diimport');
      return;
    }

    const validRows = preview.filter(p => p.valid);
    if (validRows.length === 0) {
      setError('Tidak ada data valid untuk diimport');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setProgress(0); // Reset progress

    try {
      // Kirim ke parent component dengan callback progress
      const result = await onImport(validRows, (current, total) => {
        setProgress(Math.round((current / total) * 100));
      });
      
      // If we got here, no critical errors! Show success with total processed
      setSuccess(result || `Import selesai!`);
      setTimeout(() => {
        onClose();
        setProgress(0); // Reset progress setelah selesai
      }, 2500);
    } catch (err) {
      // Check if the error contains "sukses" and "dilewati" (meaning some were skipped)
      if (err.message.includes('sukses') && err.message.includes('dilewati')) {
        // This is a partial success - show it as success message instead of error
        setSuccess(err.message);
        setTimeout(() => {
          onClose();
          setProgress(0);
        }, 3000);
      } else {
        // Real error - show as error
        console.error('Import error:', err);
        setError('Gagal mengimport transaksi: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Import Transaksi Excel</h3>
          <button
            onClick={onClose}
            className="btn-ghost btn-icon"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>

        <div className="modal-body">
          {error && (
            <div className="alert alert-danger">{error}</div>
          )}
          
          {success && (
            <div className="alert alert-success">{success}</div>
          )}
          
          <div className="form-group">
            <label>Pilih File Excel (.xlsx)</label>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileChange}
              className="form-control"
            />
          </div>
          
          {/* Progress Bar */}
          {loading && (
            <div className="mb-4">
              <div className="mb-2 text-sm font-medium">
                Memproses transaksi... {progress}%
              </div>
              <div style={{
                width: '100%',
                height: '10px',
                backgroundColor: '#e0e0e0',
                borderRadius: '5px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${progress}%`,
                  height: '100%',
                  backgroundColor: '#10b981',
                  transition: 'width 0.3s ease'
                }} />
              </div>
            </div>
          )}
          
          {preview.length > 0 && (
            <div>
              <h3 className="form-label mb-8">Preview Data</h3>
              <div className="table-responsive">
                <table>
                  <thead>
                    <tr>
                      <th>Baris</th>
                      <th>Status</th>
                      <th>Tanggal</th>
                      <th>Tipe</th>
                      <th>Kategori</th>
                      <th style={{textAlign: 'right'}}>Nominal</th>
                      <th>Deskripsi</th>
                      <th>Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((row, idx) => (
                      <tr key={idx}>
                        <td>{row.rowNumber}</td>
                        <td>
                          {row.valid ? (
                            <span className="badge badge-success">✓ Valid</span>
                          ) : (
                            <span className="badge badge-danger">✗ Invalid</span>
                          )}
                        </td>
                        <td>{row.date || '-'}</td>
                        <td>
                          <span className={`badge ${row.type === 'Pemasukan' ? 'badge-success' : 'badge-danger'}`}>
                            {row.type}
                          </span>
                        </td>
                        <td>{row.category_code || '-'}</td>
                        <td style={{textAlign: 'right', fontWeight: '600'}}>
                          {row.nominal ? formatRp(row.nominal) : '-'}
                        </td>
                        <td>{row.description || '-'}</td>
                        <td style={{color: 'var(--color-danger)', fontSize: '11px'}}>
                          {row.errors.join(', ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            onClick={onClose}
            className="btn btn-outline"
            disabled={loading}
          >
            Batal
          </button>
          <button
            onClick={handleImport}
            className="btn btn-primary"
            disabled={loading || preview.filter(p => p.valid).length === 0}
          >
            {loading ? (
              <>
                <div className="spinner" style={{width: '16px', height: '16px', borderWidth: '2px'}}></div>
                <span>Memproses...</span>
              </>
            ) : 'Import Data'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExcelUpload;
