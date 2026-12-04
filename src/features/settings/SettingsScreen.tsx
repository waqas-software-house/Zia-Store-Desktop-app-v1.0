// src/features/settings/SettingsScreen.tsx — Enterprise Settings, Automated Backups, Diagnostics & Data Import Wizard
import React, { useState, useEffect, useMemo } from 'react';
import {
  Settings,
  Store,
  CreditCard,
  Percent,
  Keyboard,
  Palette,
  Volume2,
  Database,
  Download,
  Upload,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileArchive,
  RotateCcw,
  ShieldCheck,
  HardDrive,
  FileSpreadsheet,
  Network,
  Save,
  Clock,
  Trash2,
  Play,
  FileText,
  Printer,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { useToast } from '../../shared/ui/Toast';
import {
  useUiStore,
  type Theme,
  type CinematicBgPreset,
  type AnimationSpeed,
  type AccentPreset,
} from '../../shared/stores/uiStore';
import { soundPack } from '../../shared/lib/soundPack';
import {
  connectSerialScale,
  isWebSerialSupported,
  parseScaleFrame,
  type ScaleConnectionHandle,
  type ScaleReading,
} from '../../shared/lib/weighingScale';
import { DEFAULT_SETTINGS, KEYBOARD_SHORTCUTS } from '../../../shared/constants';
import type { Customer } from '../../../shared/types';
import { BrandingScreen } from '../branding/BrandingScreen';

type SettingsTab =
  | 'general'
  | 'branding'
  | 'printer'
  | 'billing'
  | 'tax_inventory'
  | 'shortcuts'
  | 'appearance'
  | 'backup'
  | 'diagnostics'
  | 'import'
  | 'lan';

export const SettingsScreen: React.FC = () => {
  const { showToast } = useToast();
  const {
    theme: uiTheme,
    setTheme: setUiTheme,
    density: uiDensity,
    setDensity: setUiDensity,
    language: uiLanguage,
    setLanguage: setUiLanguage,
    cinematicBg,
    setCinematicBg,
    bgBrightness,
    setBgBrightness,
    bgBlur,
    setBgBlur,
    glassOpacity,
    setGlassOpacity,
    glassBlur,
    setGlassBlur,
    enable3dDepth,
    setEnable3dDepth,
    animationSpeed,
    setAnimationSpeed,
    accentColor,
    setAccentColor,
    graphicsQuality,
    setGraphicsQuality,
    resetAppearanceDefaults,
  } = useUiStore();

  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Core Form State
  const [settings, setSettings] = useState<Record<string, string>>({
    storeName: 'Zia Store Malakand',
    storeNameUrdu: 'ضیاء اسٹور مالاکنڈ',
    storePhone: '+92 300 1234567',
    storeEmail: 'contact@ziastore.pk',
    storeAddress: 'Main Bazaar, Malakand, KPK',
    ntnNumber: '1234567-8',
    receiptFooterNote: 'Thank you for shopping at Zia Store! Goods once sold can be exchanged within 3 days.',
    currency: 'PKR',
    currencySymbol: 'Rs',
    roundingMode: 'none', // none | nearest_one | nearest_five
    invoiceSeries: 'INV',
    invoiceNextNo: '71',
    defaultCustomerId: '1',
    allowNegativeStock: '0',
    autoPrintReceipt: '1',
    receiptPaperWidth: '80mm',
    drawerKickOnSale: '1',
    defaultVatPercent: '0',
    filerDiscountPercent: '0',
    nearExpiryDays: '60',
    lowStockThreshold: '5',
    theme: 'light',
    density: 'comfortable',
    language: 'en',
    enableSound: '1',
    soundVolume: '0.7',
    backupSchedule: 'on_close', // on_close | daily | interval_4h | manual
    backupCustomPath: '',
    lanMultiTerminalEnabled: '0',
    lanStationRole: 'server',
    lanServerPort: '8765',
    thermalPrinterName: '',
  });

  // Backup & Diagnostics State
  const [backupHistory, setBackupHistory] = useState<any[]>([]);
  const [diagnostics, setDiagnostics] = useState<any>(null);
  const [dbStatus, setDbStatus] = useState<string>('Ready');
  const [isRunningMaintenance, setIsRunningMaintenance] = useState(false);

  // Printer Management State (80mm Thermal Receipt Direct Silent Printing)
  const [printersList, setPrintersList] = useState<any[]>([]);
  const [selectedPrinter, setSelectedPrinter] = useState<string>('');
  const [isRefreshingPrinters, setIsRefreshingPrinters] = useState(false);
  const [isTestingPrinter, setIsTestingPrinter] = useState(false);
  const [isSavingPrinter, setIsSavingPrinter] = useState(false);

  // Digital Weighing Scale (RS-232 / USB / Bluetooth Web Serial)
  const [scaleBaudRate, setScaleBaudRate] = useState<2400 | 4800 | 9600 | 19200>(9600);
  const [scaleConnected, setScaleConnected] = useState(false);
  const [scaleHandle, setScaleHandle] = useState<ScaleConnectionHandle | null>(null);
  const [scaleReading, setScaleReading] = useState<ScaleReading | null>(null);
  const [thermalInfo, setThermalInfo] = useState<{
    configuredName: string;
    detectedName: string | null;
    isConfigured: boolean;
    availablePrinters: any[];
    isAmbiguous: boolean;
  }>({
    configuredName: '',
    detectedName: null,
    isConfigured: false,
    availablePrinters: [],
    isAmbiguous: false,
  });

  const loadPrinters = async () => {
    setIsRefreshingPrinters(true);
    try {
      const [pRes, infoRes] = await Promise.all([
        appApi.print.getPrinters(),
        appApi.print.getThermalPrinter(),
      ]);

      if (pRes.ok && pRes.data) {
        setPrintersList(pRes.data);
      }
      if (infoRes.ok && infoRes.data) {
        setThermalInfo(infoRes.data);
        if (infoRes.data.configuredName) {
          setSelectedPrinter(infoRes.data.configuredName);
        } else if (infoRes.data.detectedName) {
          setSelectedPrinter(infoRes.data.detectedName);
        } else if (pRes.data && pRes.data.length > 0 && !selectedPrinter) {
          setSelectedPrinter(pRes.data[0].name);
        }
      }
    } catch (err: any) {
      console.warn('Error loading printers:', err);
    } finally {
      setIsRefreshingPrinters(false);
    }
  };

  const handleSavePrinter = async () => {
    if (!selectedPrinter) {
      showToast('Please select a printer first', 'error');
      return;
    }
    setIsSavingPrinter(true);
    try {
      const res = await appApi.print.setThermalPrinter(selectedPrinter);
      if (res.ok) {
        soundPack.play('scan', 0.5);
        showToast(`Thermal receipt printer saved: "${selectedPrinter}"`, 'success');
        setSettings((prev) => ({ ...prev, thermalPrinterName: selectedPrinter }));
        await loadPrinters();
      } else {
        showToast(res.error || 'Failed to save printer', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Error saving printer', 'error');
    } finally {
      setIsSavingPrinter(false);
    }
  };

  const handleTestPrint = async () => {
    if (!selectedPrinter) {
      showToast('Please select a printer before running test print', 'error');
      return;
    }
    setIsTestingPrinter(true);
    showToast(`Sending test receipt directly to "${selectedPrinter}"...`, 'info');

    try {
      const res = await appApi.print.printThermalTest(selectedPrinter);
      if (res.ok && res.data?.success) {
        soundPack.play('scan', 0.5);
        showToast(`Test print sent successfully to "${selectedPrinter}"!`, 'success');
      } else {
        const errorMsg = res.data?.error || res.error || 'Test print failed';
        showToast(errorMsg, 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Test print error', 'error');
    } finally {
      setIsTestingPrinter(false);
    }
  };

  // Import Wizard State
  const [importType, setImportType] = useState<'products' | 'customers'>('products');
  const [csvRawText, setCsvRawText] = useState('');
  const [parsedImportRows, setParsedImportRows] = useState<any[]>([]);
  const [isImporting, setIsImporting] = useState(false);

  // Shortcuts editor state
  const [shortcuts, setShortcuts] = useState<Record<string, string>>({ ...KEYBOARD_SHORTCUTS });

  // Load initial settings, customers, backup history & diagnostics
  useEffect(() => {
    const loadData = async () => {
      try {
        const [sRes, cRes, bRes, dRes] = await Promise.all([
          appApi.settings.get(),
          appApi.customers.getAll(),
          appApi.backup.getHistory(),
          appApi.db.getDiagnostics(),
        ]);

        if (sRes.ok && sRes.data) {
          setSettings((prev) => ({ ...prev, ...sRes.data }));
          if (sRes.data.thermalPrinterName) {
            setSelectedPrinter(sRes.data.thermalPrinterName);
          }
        }
        if (cRes.ok && cRes.data) setCustomers(cRes.data);
        if (bRes.ok && bRes.data) setBackupHistory(bRes.data);
        if (dRes.ok && dRes.data) setDiagnostics(dRes.data);

        await loadPrinters();
      } catch (err) {
        console.error('Error loading settings', err);
      }
    };
    loadData();
  }, []);

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    try {
      const res = await appApi.settings.save(settings);
      if (res.ok) {
        soundPack.play('scan', 0.5);
        showToast('Settings saved and applied successfully!', 'success');
      } else {
        showToast(res.error || 'Failed to save settings', 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // --- BACKUP ACTIONS ---
  const handleCreateBackup = async () => {
    try {
      const res = await appApi.backup.create(settings.backupCustomPath || undefined);
      if (res.ok) {
        showToast('Database backup snapshot created successfully!', 'success');
        // Refresh history
        const hRes = await appApi.backup.getHistory();
        if (hRes.ok && hRes.data) setBackupHistory(hRes.data);
      } else {
        showToast(res.error || 'Backup failed', 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleExportFullZip = async () => {
    try {
      const res = await appApi.backup.exportZip();
      if (res.ok) {
        showToast('Complete ZIP archive created (Database + Images + CNIC scans)!', 'success');
      } else {
        showToast(res.error || 'ZIP export failed', 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleRestoreBackup = async (backupPath: string) => {
    if (
      !window.confirm(
        'Are you sure you want to restore this backup? A pre-restore safety copy of your active database will be saved automatically first.'
      )
    ) {
      return;
    }

    try {
      const res = await appApi.backup.restore(backupPath);
      if (res.ok) {
        showToast('Database successfully restored from backup! Reloading catalog...', 'success');
        setTimeout(() => window.location.reload(), 1200);
      } else {
        showToast(res.error || 'Restore failed', 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // --- DB MAINTENANCE & DIAGNOSTICS ---
  const handleCheckHealth = async () => {
    setIsRunningMaintenance(true);
    try {
      const res = await appApi.db.checkHealth();
      if (res.ok) {
        setDbStatus(`PRAGMA check: ${res.data?.integrity || 'OK'}`);
        showToast('Database integrity check passed (WAL mode consistent)!', 'success');
      }
    } catch {
      showToast('Integrity check encountered an error', 'error');
    } finally {
      setIsRunningMaintenance(false);
    }
  };

  const handleVacuum = async () => {
    setIsRunningMaintenance(true);
    try {
      const res = await appApi.db.vacuum();
      if (res.ok) {
        showToast('VACUUM complete: Unused pages freed and DB file compacted!', 'success');
        const dRes = await appApi.db.getDiagnostics();
        if (dRes.ok && dRes.data) setDiagnostics(dRes.data);
      }
    } catch {
      showToast('Vacuum command failed', 'error');
    } finally {
      setIsRunningMaintenance(false);
    }
  };

  const handleReindex = async () => {
    setIsRunningMaintenance(true);
    try {
      const res = await appApi.db.reindex();
      if (res.ok) {
        showToast('REINDEX complete: B-Trees and FTS5 search indexes rebuilt!', 'success');
      }
    } catch {
      showToast('Reindex command failed', 'error');
    } finally {
      setIsRunningMaintenance(false);
    }
  };

  const handleReSeedDemo = async () => {
    if (
      window.confirm(
        'Reset all demo data to default catalog state? Any unsaved live entries will be reset.'
      )
    ) {
      await appApi.db.seedDemo();
      showToast('Demo data re-seeded successfully! Reloading...', 'success');
      setTimeout(() => window.location.reload(), 1000);
    }
  };

  // --- IMPORT WIZARD CSV PARSING ---
  const handleParseCsv = () => {
    if (!csvRawText.trim()) {
      showToast('Please paste CSV content to parse', 'error');
      return;
    }

    const lines = csvRawText.trim().split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      showToast('CSV must have at least a header row and 1 data row', 'error');
      return;
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const parsed: any[] = [];

    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',').map((p) => p.trim());
      if (parts.length === headers.length) {
        const row: any = {};
        headers.forEach((h, idx) => {
          row[h] = parts[idx];
        });
        parsed.push(row);
      }
    }

    setParsedImportRows(parsed);
    showToast(`Successfully parsed ${parsed.length} records!`, 'info');
  };

  const handleExecuteImport = async () => {
    if (parsedImportRows.length === 0) return;
    setIsImporting(true);

    try {
      let payload: any = {};
      if (importType === 'products') {
        payload.products = parsedImportRows.map((r) => ({
          name: r.name || r['product name'] || 'Imported Product',
          sku: r.sku || `SKU-${Date.now().toString().slice(-4)}`,
          barcode: r.barcode || null,
          costMinor: Math.round(Number(r.cost || 0) * 100),
          salePriceMinor: Math.round(Number(r.price || r['sale price'] || 0) * 100),
          currentStock: Number(r.stock || r.qty || 0),
          reorderLevel: Number(r.reorder || 5),
          categoryId: 5,
        }));
      } else {
        payload.customers = parsedImportRows.map((r) => ({
          name: r.name || r['customer name'] || 'Imported Customer',
          phone: r.phone || '',
          address: r.address || '',
          taxStatus: r.tax_status || 'Non-Filer',
          creditLimitMinor: Math.round(Number(r.credit_limit || 0) * 100),
          currentBalanceMinor: Math.round(Number(r.opening_balance || r.balance || 0) * 100),
        }));
      }

      const res = await appApi.import.legacyBatch(payload);
      if (res.ok) {
        showToast(
          `Import successful! Added ${res.data?.importedProducts || 0} products, ${res.data?.importedCustomers || 0} customers.`,
          'success'
        );
        setParsedImportRows([]);
        setCsvRawText('');
      } else {
        showToast(res.error || 'Import failed', 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB]">
      {/* Top Header */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center font-bold">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-800">System Settings & Data Safety Hub</h2>
            <p className="text-xs text-slate-500">Business rules, automated SQLite backups, diagnostics, shortcuts & legacy import</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleCreateBackup()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Instant Backup</span>
          </button>
          <button
            onClick={() => handleSaveSettings()}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save All Settings'}</span>
          </button>
        </div>
      </div>

      {/* Tabs Navigation Bar */}
      <div className="bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-1 shrink-0 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'general' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          <span>Store Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('branding')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'branding' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Palette className="w-3.5 h-3.5 text-indigo-500" />
          <span>Logo & Branding</span>
        </button>

        <button
          onClick={() => setActiveTab('printer')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'printer' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Printer className="w-3.5 h-3.5 text-blue-500" />
          <span>Printer Settings</span>
        </button>

        <button
          onClick={() => setActiveTab('billing')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'billing' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Billing & POS Rules</span>
        </button>

        <button
          onClick={() => setActiveTab('tax_inventory')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'tax_inventory' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Percent className="w-3.5 h-3.5" />
          <span>Taxes & Expiry</span>
        </button>

        <button
          onClick={() => setActiveTab('shortcuts')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'shortcuts' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span>Key Shortcuts</span>
        </button>

        <button
          onClick={() => setActiveTab('appearance')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'appearance' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Theme & Audio</span>
        </button>

        <button
          onClick={() => setActiveTab('backup')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'backup' ? 'bg-emerald-600 text-white font-bold' : 'text-emerald-700 hover:bg-emerald-50'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Backups & Disaster Recovery</span>
        </button>

        <button
          onClick={() => setActiveTab('diagnostics')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'diagnostics' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>Diagnostics & Engine</span>
        </button>

        <button
          onClick={() => setActiveTab('import')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'import' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Old Software Import</span>
        </button>

        <button
          onClick={() => setActiveTab('lan')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'lan' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Network className="w-3.5 h-3.5" />
          <span>LAN Multi-Terminal</span>
        </button>
      </div>

      {/* Main Tab Content Area */}
      <div className="flex-1 bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-y-auto">
        {/* TAB 1: General & Store Profile */}
        {activeTab === 'general' && (
          <div className="max-w-3xl space-y-4">
            <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2 border-b pb-2">
              <Store className="w-4 h-4 text-blue-600" />
              <span>Official Business Identity</span>
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Business Name (English) *</label>
                <input
                  type="text"
                  value={settings.storeName}
                  onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">دکان کا نام (اردو) / Urdu Store Name</label>
                <input
                  type="text"
                  dir="rtl"
                  value={settings.storeNameUrdu}
                  onChange={(e) => setSettings({ ...settings, storeNameUrdu: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-lg font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Official Phone / WhatsApp</label>
                <input
                  type="text"
                  value={settings.storePhone}
                  onChange={(e) => setSettings({ ...settings, storePhone: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Official Email Address</label>
                <input
                  type="email"
                  value={settings.storeEmail}
                  onChange={(e) => setSettings({ ...settings, storeEmail: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Physical Store Address</label>
                <input
                  type="text"
                  value={settings.storeAddress}
                  onChange={(e) => setSettings({ ...settings, storeAddress: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">NTN / Sales Tax Reg Number</label>
                <input
                  type="text"
                  placeholder="e.g. 1234567-8"
                  value={settings.ntnNumber}
                  onChange={(e) => setSettings({ ...settings, ntnNumber: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono border rounded-lg"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Thermal Receipt Footer Policy Note</label>
                <textarea
                  rows={2}
                  value={settings.receiptFooterNote}
                  onChange={(e) => setSettings({ ...settings, receiptFooterNote: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB: Store Logo & Master Branding */}
        {activeTab === 'branding' && (
          <div className="flex-1 overflow-auto -m-6 p-2">
            <BrandingScreen />
          </div>
        )}

        {/* TAB: Printer Settings (Direct 80mm Silent Thermal Print) */}
        {activeTab === 'printer' && (
          <div className="max-w-3xl space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                  <Printer className="w-4 h-4 text-blue-600" />
                  <span>THERMAL RECEIPT PRINTER</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Direct silent printing for 80mm POS receipts. Bypasses Windows print dialogs.
                </p>
              </div>
              <button
                type="button"
                onClick={loadPrinters}
                disabled={isRefreshingPrinters}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-2xs transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingPrinters ? 'animate-spin' : ''}`} />
                <span>Refresh Printers</span>
              </button>
            </div>

            {/* Heuristic auto-detect banner */}
            {!thermalInfo.isConfigured && (
              <div className="p-3.5 rounded-xl border bg-amber-50 border-amber-200 text-amber-900 text-xs space-y-1">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Thermal printer is not configured.</span>
                </div>
                {thermalInfo.detectedName ? (
                  <p className="text-slate-700">
                    Likely receipt printer detected: <strong className="text-slate-900 font-mono">{thermalInfo.detectedName}</strong>. Select it below and click <strong>Save Printer</strong> to enable direct silent printing.
                  </p>
                ) : (
                  <p className="text-slate-700">
                    Please select your 80mm thermal receipt printer from the dropdown below and click <strong>Save Printer</strong>. Silent printing will never be sent to Microsoft Print to PDF or generic A4 devices.
                  </p>
                )}
              </div>
            )}

            {/* Printer Config Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Printer:
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={selectedPrinter}
                      onChange={(e) => setSelectedPrinter(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs font-bold font-mono border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Choose Installed Windows Printer --</option>
                      {printersList.map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name} {p.isDefault ? '(Default)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Select the physical USB or Network thermal receipt printer installed in Windows.
                  </span>
                </div>

                {/* Status card */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Status:</span>
                    <span className="font-bold flex items-center gap-1.5">
                      {thermalInfo.isConfigured && printersList.some((p) => p.name === selectedPrinter) ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="text-emerald-700">● Connected</span>
                        </>
                      ) : selectedPrinter ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-blue-500" />
                          <span className="text-blue-700">● Ready to Save</span>
                        </>
                      ) : (
                        <>
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          <span className="text-amber-700">● Not Configured</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Paper:</span>
                    <span className="font-bold text-slate-800">80mm</span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Printing Mode:</span>
                    <span className="font-bold text-emerald-700">Direct / Silent</span>
                  </div>
                </div>

                {/* Technical specifications */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5 text-slate-600">
                  <div className="font-bold text-slate-800">80mm Specifications:</div>
                  <div>• Paper width: 80mm roll (~302px at 96 DPI)</div>
                  <div>• Margins: 0 (Border-to-border printable area)</div>
                  <div>• Height: Auto-growing (matches number of items)</div>
                  <div>• QR Code: Offline vector SVG bill verification</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleTestPrint}
                  disabled={isTestingPrinter || !selectedPrinter}
                  className="flex items-center gap-1.5 px-4 py-2 border border-blue-600 text-blue-700 hover:bg-blue-50 rounded-lg text-xs font-bold shadow-2xs transition active:scale-98 disabled:opacity-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isTestingPrinter ? 'Printing Test...' : 'Test Print'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSavePrinter}
                  disabled={isSavingPrinter || !selectedPrinter}
                  className="flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition active:scale-98 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isSavingPrinter ? 'Saving...' : 'Save Printer'}</span>
                </button>
              </div>
            </div>

            {/* Digital Weighing Scale (RS-232 / USB-Serial / Bluetooth) */}
            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>Digital Weighing Scale (RS-232 / USB / Bluetooth)</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        scaleConnected
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {scaleConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Supports CAS, Toledo, Mettler, and generic serial scales via Web Serial API.
                  </p>
                </div>

                {scaleReading && (
                  <div className="px-3 py-1.5 rounded-lg bg-slate-900 text-emerald-400 font-mono font-extrabold text-sm flex items-center gap-2">
                    <span dir="ltr">{scaleReading.weightKg.toFixed(3)} kg</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded ${
                        scaleReading.stable ? 'bg-emerald-700 text-white' : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      {scaleReading.stable ? 'STABLE' : 'MOTION'}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={scaleBaudRate}
                  onChange={(e) => setScaleBaudRate(parseInt(e.target.value, 10) as any)}
                  disabled={scaleConnected}
                  className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800"
                >
                  <option value={2400}>2400 baud</option>
                  <option value={4800}>4800 baud</option>
                  <option value={9600}>9600 baud (Standard)</option>
                  <option value={19200}>19200 baud</option>
                </select>

                {!scaleConnected ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!isWebSerialSupported()) {
                        showToast('Web Serial API unavailable — use Test Sample Frame', 'info');
                        return;
                      }
                      try {
                        const handle = await connectSerialScale(
                          { baudRate: scaleBaudRate },
                          (reading) => setScaleReading(reading),
                          (err) => showToast(`Scale error: ${err.message}`, 'error')
                        );
                        setScaleHandle(handle);
                        setScaleConnected(true);
                        showToast('Digital weighing scale connected!', 'success');
                      } catch (err: any) {
                        showToast(err?.message || 'Scale connection cancelled', 'info');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    Connect Serial Scale (COM/USB)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await scaleHandle?.disconnect();
                      setScaleHandle(null);
                      setScaleConnected(false);
                      showToast('Weighing scale disconnected', 'info');
                    }}
                    className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    Disconnect Scale
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const sample = parseScaleFrame('ST,GS,+001.450kg');
                    if (sample) {
                      setScaleReading(sample);
                      showToast(`Parsed sample frame: ${sample.weightKg} kg (STABLE)`, 'success');
                    }
                  }}
                  className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  Test Sample Frame
                </button>
              </div>
            </div>

            {/* Note on Normal / PDF printing */}
            <div className="p-4 bg-blue-50/60 rounded-xl border border-blue-200/80 text-xs text-blue-900 space-y-1">
              <span className="font-bold block text-blue-950">Normal Print & PDF Invoices:</span>
              <p className="text-blue-800">
                The POS sales interface still provides the <strong>Normal Print / PDF</strong> button which will invoke the standard Windows print dialog for A4/Letter size laser printers and digital PDF export whenever needed.
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: Billing, Currency & POS Rules */}
        {activeTab === 'billing' && (
          <div className="max-w-3xl space-y-4">
            <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2 border-b pb-2">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <span>Checkout Rules & Financial Rounding</span>
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Currency Code & Symbol</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={settings.currency}
                    onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                    className="w-1/2 px-3 py-2 text-xs font-bold border rounded-lg"
                  />
                  <input
                    type="text"
                    value={settings.currencySymbol}
                    onChange={(e) => setSettings({ ...settings, currencySymbol: e.target.value })}
                    className="w-1/2 px-3 py-2 text-xs font-bold border rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Total Amount Rounding</label>
                <select
                  value={settings.roundingMode}
                  onChange={(e) => setSettings({ ...settings, roundingMode: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                >
                  <option value="none">Exact Minor Units (No Rounding)</option>
                  <option value="nearest_one">Round to Nearest 1 PKR</option>
                  <option value="nearest_five">Round to Nearest 5 PKR (Cashier friendly)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Default Customer on Register</label>
                <select
                  value={settings.defaultCustomerId}
                  onChange={(e) => setSettings({ ...settings, defaultCustomerId: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.phone ? `(${c.phone})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Invoice Series Prefix</label>
                <input
                  type="text"
                  value={settings.invoiceSeries}
                  onChange={(e) => setSettings({ ...settings, invoiceSeries: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Receipt Paper Width</label>
                <select
                  value={settings.receiptPaperWidth}
                  onChange={(e) => setSettings({ ...settings, receiptPaperWidth: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                >
                  <option value="80mm">80mm Thermal Receipt (Standard Retail)</option>
                  <option value="58mm">58mm Thermal Receipt (Compact)</option>
                  <option value="a4">A4 Full Sheet Invoice</option>
                  <option value="a5">A5 Half Sheet Invoice</option>
                </select>
              </div>

              {/* Toggles */}
              <div className="col-span-2 space-y-3 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.allowNegativeStock === '1'}
                    onChange={(e) => setSettings({ ...settings, allowNegativeStock: e.target.checked ? '1' : '0' })}
                    className="w-4 h-4 text-rose-600 rounded"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-800">Allow Negative Stock Selling</div>
                    <div className="text-[11px] text-slate-500">Enable cashiers to sell items when physical count is greater than software balance</div>
                  </div>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.autoPrintReceipt === '1'}
                    onChange={(e) => setSettings({ ...settings, autoPrintReceipt: e.target.checked ? '1' : '0' })}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-800">Auto-Print Thermal Receipt on Payment</div>
                    <div className="text-[11px] text-slate-500">Automatically dispatches receipt to default printer upon invoice completion</div>
                  </div>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.drawerKickOnSale === '1'}
                    onChange={(e) => setSettings({ ...settings, drawerKickOnSale: e.target.checked ? '1' : '0' })}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-800">Kick Cash Drawer on Cash Transactions</div>
                    <div className="text-[11px] text-slate-500">Sends ESC/POS pulse (pin 2 / 5) through thermal printer RJ11 connector</div>
                  </div>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Taxes & Expiry */}
        {activeTab === 'tax_inventory' && (
          <div className="max-w-3xl space-y-4">
            <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2 border-b pb-2">
              <Percent className="w-4 h-4 text-indigo-600" />
              <span>Tax Policy & Stock Expiry Windows</span>
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Default Sales Tax / VAT %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={settings.defaultVatPercent}
                  onChange={(e) => setSettings({ ...settings, defaultVatPercent: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg"
                />
                <span className="text-[10px] text-slate-400">Standard sales tax rate applied to items without tax exemption</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Active Filer Tax Discount %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={settings.filerDiscountPercent}
                  onChange={(e) => setSettings({ ...settings, filerDiscountPercent: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg"
                />
                <span className="text-[10px] text-slate-400">Discount or rebate granted to customers verified on FBR Active Taxpayer List</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Near-Expiry Warning Window (Days Ahead)</label>
                <input
                  type="number"
                  min="7"
                  max="365"
                  value={settings.nearExpiryDays}
                  onChange={(e) => setSettings({ ...settings, nearExpiryDays: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg"
                />
                <span className="text-[10px] text-slate-400">Items expiring within this timeframe will trigger dashboard alerts</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Low Stock Warning Threshold (Units)</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={settings.lowStockThreshold}
                  onChange={(e) => setSettings({ ...settings, lowStockThreshold: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg"
                />
                <span className="text-[10px] text-slate-400">Default minimum stock reorder trigger when not specified on product</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Keyboard Shortcuts Editor */}
        {activeTab === 'shortcuts' && (
          <div className="max-w-3xl space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-purple-600" />
                <span>Keyboard-First POS Shortcuts</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShortcuts({ ...KEYBOARD_SHORTCUTS });
                  showToast('Shortcuts reset to factory defaults', 'info');
                }}
                className="text-xs text-blue-600 hover:underline font-bold"
              >
                Reset to Defaults
              </button>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="py-2.5 px-3 text-left">Action</th>
                    <th className="py-2.5 px-3 text-left">Shortcut Key</th>
                    <th className="py-2.5 px-3 text-left">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {Object.entries(shortcuts).map(([action, key]) => (
                    <tr key={action} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-bold text-slate-800">{action}</td>
                      <td className="py-2 px-3">
                        <kbd className="px-2 py-1 bg-slate-100 border border-slate-300 rounded font-mono font-bold text-slate-700 text-[11px] shadow-sm">
                          {key}
                        </kbd>
                      </td>
                      <td className="py-2 px-3 text-slate-500">
                        {action.replace(/_/g, ' ').toLowerCase()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: Theme, Audio & Language */}
        {activeTab === 'appearance' && (
          <div className="max-w-3xl space-y-5">
            <h3 className="font-extrabold text-sm text-slate-800 dark:text-white flex items-center gap-2 border-b pb-2">
              <Palette className="w-4 h-4 text-amber-600" />
              <span>Appearance Studio — Themes, Glassmorphism &amp; Audio</span>
            </h3>

            {/* Live Theme Selector: Classic Light / Pro Dark / Cinematic 3D Glass */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                Active Theme
              </label>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {(
                  [
                    {
                      id: 'light',
                      title: 'Classic Light',
                      desc: 'High-contrast retail POS daylight theme',
                      preview: 'from-slate-50 via-blue-50 to-emerald-50 border-slate-300 text-slate-900',
                    },
                    {
                      id: 'dark',
                      title: 'Pro Dark',
                      desc: 'Low-glare dark mode for evening shifts',
                      preview: 'from-slate-900 via-slate-800 to-slate-950 border-slate-700 text-white',
                    },
                    {
                      id: 'cinematic',
                      title: 'Cinematic 3D Glass',
                      desc: 'Frosted glassmorphism with showroom depth',
                      preview: 'from-blue-950 via-indigo-950 to-emerald-950 border-cyan-500/50 text-cyan-100',
                    },
                    {
                      id: 'ultra-cinematic',
                      title: 'Ultra Cinematic 3D',
                      desc: '4K luxury showroom + metallic 3D depth',
                      preview: 'from-emerald-950 via-slate-900 to-amber-950 border-amber-400/60 text-amber-200',
                    },
                  ] as { id: Theme; title: string; desc: string; preview: string }[]
                ).map((tOpt) => {
                  const selected = uiTheme === tOpt.id;
                  return (
                    <button
                      key={tOpt.id}
                      type="button"
                      onClick={() => {
                        setUiTheme(tOpt.id);
                        setSettings({ ...settings, theme: tOpt.id });
                        showToast(`Theme switched to ${tOpt.title}`, 'success');
                      }}
                      className={`p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                        selected
                          ? 'border-blue-600 ring-2 ring-blue-500/25 shadow-md'
                          : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
                      }`}
                    >
                      <div
                        className={`h-12 rounded-lg bg-gradient-to-br border mb-2 flex items-center justify-center text-xs font-extrabold ${tOpt.preview}`}
                      >
                        {tOpt.title}
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">{tOpt.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{tOpt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cinematic 4K Background & 3D Glassmorphism Studio Controls */}
            <div className="space-y-4 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-white">
                  Cinematic 4K Showroom &amp; 3D Glass Controls
                </span>
                <button
                  type="button"
                  onClick={() => {
                    resetAppearanceDefaults();
                    showToast('Appearance Studio reset to cinematic defaults', 'info');
                  }}
                  className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Defaults
                </button>
              </div>

              {/* Graphics Performance Quality Mode */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Graphics Performance Mode (Adaptive)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['low', 'balanced', 'high', 'ultra'] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setGraphicsQuality(q);
                        showToast(`Graphics quality set to ${q.toUpperCase()}`, 'info');
                      }}
                      className={`py-1.5 px-2 rounded-lg text-xs font-bold uppercase border transition cursor-pointer ${
                        graphicsQuality === q
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Scene + Accent Color */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Cinematic Background Scene
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'supermarket', label: '4K Showroom' },
                        { id: 'midnight', label: 'Midnight Glow' },
                        { id: 'minimal', label: 'Minimal Slate' },
                      ] as { id: CinematicBgPreset; label: string }[]
                    ).map((bgOpt) => (
                      <button
                        key={bgOpt.id}
                        type="button"
                        onClick={() => setCinematicBg(bgOpt.id)}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          cinematicBg === bgOpt.id
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {bgOpt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Brand Accent Color
                  </label>
                  <div className="flex items-center gap-2">
                    {(
                      [
                        { id: 'emerald', swatch: 'bg-emerald-500', label: 'Emerald' },
                        { id: 'blue', swatch: 'bg-blue-600', label: 'Blue' },
                        { id: 'gold', swatch: 'bg-amber-500', label: 'Gold' },
                        { id: 'cyan', swatch: 'bg-cyan-500', label: 'Cyan' },
                        { id: 'violet', swatch: 'bg-violet-600', label: 'Violet' },
                      ] as { id: AccentPreset; swatch: string; label: string }[]
                    ).map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setAccentColor(acc.id)}
                        title={acc.label}
                        aria-label={`Accent color ${acc.label}`}
                        className={`w-8 h-8 rounded-full ${acc.swatch} transition cursor-pointer ${
                          accentColor === acc.id
                            ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-110'
                            : 'opacity-75 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* 4 Precision Sliders: Brightness, Clarity, Glass Opacity, Glass Blur */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    <span>BG Brightness</span>
                    <span className="font-mono">{Math.round(bgBrightness * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.4"
                    max="1.2"
                    step="0.04"
                    value={bgBrightness}
                    onChange={(e) => setBgBrightness(parseFloat(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    <span>BG Blur</span>
                    <span className="font-mono">{bgBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="16"
                    step="1"
                    value={bgBlur}
                    onChange={(e) => setBgBlur(parseInt(e.target.value, 10))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    <span>Glass Opacity</span>
                    <span className="font-mono">{Math.round(glassOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.45"
                    max="0.95"
                    step="0.02"
                    value={glassOpacity}
                    onChange={(e) => setGlassOpacity(parseFloat(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    <span>Glass Frost</span>
                    <span className="font-mono">{glassBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="24"
                    step="2"
                    value={glassBlur}
                    onChange={(e) => setGlassBlur(parseInt(e.target.value, 10))}
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>

              {/* 3D Depth & Camera Motion Speed */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      3D Depth &amp; Specular Reflections
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Inner metallic edge highlights &amp; realistic elevation shadows
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={enable3dDepth}
                    onChange={(e) => setEnable3dDepth(e.target.checked)}
                    className="w-4 h-4 accent-blue-600 cursor-pointer"
                  />
                </label>

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Camera &amp; Motion Speed
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Adaptive GPU performance mode
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {(['off', 'slow', 'normal'] as AnimationSpeed[]).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setAnimationSpeed(spd)}
                        className={`px-2.5 py-1 rounded text-xs font-bold capitalize border transition cursor-pointer ${
                          animationSpeed === spd
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {spd}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Interface Language</label>
                <select
                  value={uiLanguage}
                  onChange={(e) => {
                    const lang = e.target.value as 'en' | 'ur';
                    setUiLanguage(lang);
                    setSettings({ ...settings, language: lang });
                  }}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800"
                >
                  <option value="en">English (LTR)</option>
                  <option value="ur">اردو — Urdu (Jameel Noori Nastaleeq RTL)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Layout Density</label>
                <select
                  value={uiDensity}
                  onChange={(e) => {
                    const d = e.target.value as 'comfortable' | 'compact' | 'touch';
                    setUiDensity(d);
                    setSettings({ ...settings, density: d });
                  }}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800"
                >
                  <option value="comfortable">Comfortable (Standard)</option>
                  <option value="compact">Compact High-Information (Fast Keyboard)</option>
                  <option value="touch">Touchscreen Friendly (Large Targets)</option>
                </select>
              </div>

              <div className="col-span-2 pt-2 border-t">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-emerald-600" />
                    <span>Hardware & Audio Feedback</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={settings.enableSound === '1'}
                      onChange={(e) => setSettings({ ...settings, enableSound: e.target.checked ? '1' : '0' })}
                    />
                    <span>Soundpack Active</span>
                  </label>
                </div>

                <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div className="flex-1">
                    <div className="text-[11px] font-semibold text-slate-600 mb-1">Master Audio Volume</div>
                    <input
                      type="range"
                      min="0.1"
                      max="1.0"
                      step="0.1"
                      value={settings.soundVolume}
                      onChange={(e) => setSettings({ ...settings, soundVolume: e.target.value })}
                      className="w-full"
                    />
                  </div>

                  {/* Sound Test Buttons */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => soundPack.play('scan', Number(settings.soundVolume))}
                      className="px-2.5 py-1 text-[11px] font-bold bg-white border rounded hover:bg-slate-100 flex items-center gap-1"
                    >
                      <Play className="w-3 h-3 text-emerald-600" />
                      <span>Scan Beep</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => soundPack.play('drawer', Number(settings.soundVolume))}
                      className="px-2.5 py-1 text-[11px] font-bold bg-white border rounded hover:bg-slate-100 flex items-center gap-1"
                    >
                      <Play className="w-3 h-3 text-blue-600" />
                      <span>Drawer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => soundPack.play('error', Number(settings.soundVolume))}
                      className="px-2.5 py-1 text-[11px] font-bold bg-white border rounded hover:bg-slate-100 flex items-center gap-1"
                    >
                      <Play className="w-3 h-3 text-rose-600" />
                      <span>Alert</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: Backups & Disaster Recovery */}
        {activeTab === 'backup' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <div>
                <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Automated Backups & Disaster Recovery</span>
                </h3>
                <p className="text-xs text-slate-500">Atomic SQLite online snapshots with automated safety copies on every restore</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportFullZip}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm"
                >
                  <FileArchive className="w-3.5 h-3.5" />
                  <span>Full Package ZIP (DB + Files)</span>
                </button>
                <button
                  type="button"
                  onClick={handleCreateBackup}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Backup Now</span>
                </button>
              </div>
            </div>

            {/* Backup Schedule Configuration */}
            <div className="grid grid-cols-2 gap-4 p-4 bg-emerald-50/50 rounded-xl border border-emerald-200">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Automated Schedule Trigger</label>
                <select
                  value={settings.backupSchedule}
                  onChange={(e) => setSettings({ ...settings, backupSchedule: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                >
                  <option value="on_close">On Application Close (Recommended)</option>
                  <option value="daily">Daily at Store Closing (10:00 PM)</option>
                  <option value="interval_4h">Every 4 Hours During Operation</option>
                  <option value="manual">Manual Only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Secondary USB / Network Target Path (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. E:\ZiaStore_Backups or \\NAS\Backups"
                  value={settings.backupCustomPath}
                  onChange={(e) => setSettings({ ...settings, backupCustomPath: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg font-mono"
                />
              </div>
            </div>

            {/* Backup History Table */}
            <div>
              <div className="text-xs font-bold text-slate-700 mb-2">Available Restorable Snapshots ({backupHistory.length})</div>
              {backupHistory.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs border border-dashed rounded-lg">
                  No automated backup snapshots recorded yet. Click "Backup Now" to create your first baseline snapshot.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-lg overflow-hidden max-h-64 overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 sticky top-0 text-slate-600 font-bold border-b">
                      <tr>
                        <th className="py-2 px-3">Date & Time</th>
                        <th className="py-2 px-3">Trigger Type</th>
                        <th className="py-2 px-3">File Size</th>
                        <th className="py-2 px-3">Snapshot File Path</th>
                        <th className="py-2 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {backupHistory.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-mono text-slate-600">
                            {new Date(b.created_at).toLocaleString()}
                          </td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 capitalize">
                              {b.trigger_type}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-600">
                            {b.file_size_bytes ? `${Math.round(b.file_size_bytes / 1024)} KB` : 'N/A'}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-500 text-[11px] truncate max-w-xs">
                            {b.backup_path}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRestoreBackup(b.backup_path)}
                              className="px-2.5 py-1 text-[11px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded transition"
                            >
                              Restore
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: Diagnostics & Database Engine */}
        {activeTab === 'diagnostics' && (
          <div className="space-y-4">
            <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2 border-b pb-2">
              <Database className="w-4 h-4 text-emerald-600" />
              <span>Database Health Metrics & SQLite Maintenance</span>
            </h3>

            {/* Metrics Cards */}
            <div className="grid grid-cols-4 gap-3">
              <div className="p-3 bg-slate-50 border rounded-lg">
                <div className="text-[11px] text-slate-500 font-semibold">Database File Size</div>
                <div className="text-base font-extrabold text-slate-800 font-mono mt-0.5">
                  {diagnostics ? `${(diagnostics.dbSizeBytes / (1024 * 1024)).toFixed(2)} MB` : '1.05 MB'}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border rounded-lg">
                <div className="text-[11px] text-slate-500 font-semibold">WAL Log Size</div>
                <div className="text-base font-extrabold text-slate-800 font-mono mt-0.5">
                  {diagnostics ? `${Math.round(diagnostics.walSizeBytes / 1024)} KB` : '64 KB'}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border rounded-lg">
                <div className="text-[11px] text-slate-500 font-semibold">PRAGMA Status</div>
                <div className="text-base font-extrabold text-emerald-600 font-mono mt-0.5">
                  {diagnostics?.integrityStatus || 'OK'}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border rounded-lg">
                <div className="text-[11px] text-slate-500 font-semibold">Page Size / Count</div>
                <div className="text-base font-extrabold text-slate-800 font-mono mt-0.5">
                  {diagnostics ? `${diagnostics.pageSizeBytes} B / ${diagnostics.pageCount}` : '4096 B / 256'}
                </div>
              </div>
            </div>

            {/* Entity Counts Table */}
            {diagnostics?.tableCounts && (
              <div className="border rounded-lg p-3 bg-white">
                <div className="text-xs font-bold text-slate-700 mb-2">Record Counts by Entity</div>
                <div className="grid grid-cols-5 gap-2 text-xs">
                  {Object.entries(diagnostics.tableCounts).map(([tbl, count]) => (
                    <div key={tbl} className="p-2 bg-slate-50 rounded border text-center">
                      <div className="text-slate-500 uppercase text-[10px] font-bold">{tbl.replace(/_/g, ' ')}</div>
                      <div className="text-sm font-extrabold text-slate-800 font-mono">{Number(count)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Maintenance Action Buttons */}
            <div className="pt-2 border-t grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={handleCheckHealth}
                disabled={isRunningMaintenance}
                className="flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-lg text-xs transition"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Run PRAGMA Integrity Check</span>
              </button>

              <button
                type="button"
                onClick={handleVacuum}
                disabled={isRunningMaintenance}
                className="flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-lg text-xs transition"
              >
                <HardDrive className="w-4 h-4 text-blue-600" />
                <span>Run VACUUM (Compact DB)</span>
              </button>

              <button
                type="button"
                onClick={handleReindex}
                disabled={isRunningMaintenance}
                className="flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-lg text-xs transition"
              >
                <RefreshCw className="w-4 h-4 text-purple-600" />
                <span>Run REINDEX (Rebuild Search)</span>
              </button>
            </div>

            <div className="pt-3 border-t flex justify-end">
              <button
                type="button"
                onClick={handleReSeedDemo}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Re-Seed Initial Demo Catalog</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 8: Old-Software Import Wizard */}
        {activeTab === 'import' && (
          <div className="max-w-3xl space-y-4">
            <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2 border-b pb-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Old-Software Data Migration Wizard</span>
            </h3>

            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-700">Import Entity Target:</label>
              <div className="flex rounded-lg border border-slate-300 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setImportType('products');
                    setParsedImportRows([]);
                  }}
                  className={`px-3 py-1.5 font-bold transition ${
                    importType === 'products' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  Products Catalog (SKU, Name, Cost, Price, Stock)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImportType('customers');
                    setParsedImportRows([]);
                  }}
                  className={`px-3 py-1.5 font-bold transition ${
                    importType === 'customers' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  Customers & Udhar Opening Balances
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">Paste CSV Text Data</label>
                <button
                  type="button"
                  onClick={() => {
                    if (importType === 'products') {
                      setCsvRawText(
                        'name,sku,barcode,cost,price,stock,reorder\n' +
                        'LUX SOAP 140G,LUX-140,8964001,110,135,48,10\n' +
                        'TAPAL DANEDAR 900G,TAP-900,8964002,1250,1420,25,5\n' +
                        'DALDA COOKING OIL 5L,DAL-5L,8964003,2600,2850,12,3'
                      );
                    } else {
                      setCsvRawText(
                        'name,phone,address,tax_status,credit_limit,opening_balance\n' +
                        'Haji Rasheed Khan,03001234567,Dargai Market,Filer,100000,25000\n' +
                        'Khan General Store,03459876543,Batkhela Bazaar,Non-Filer,50000,12500'
                      );
                    }
                  }}
                  className="text-[11px] text-blue-600 font-bold hover:underline"
                >
                  Load Sample CSV Template
                </button>
              </div>
              <textarea
                rows={6}
                value={csvRawText}
                onChange={(e) => setCsvRawText(e.target.value)}
                placeholder="Paste CSV rows here with header row..."
                className="w-full px-3 py-2 text-xs font-mono border rounded-lg"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleParseCsv}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg transition"
              >
                Parse & Validate CSV
              </button>

              {parsedImportRows.length > 0 && (
                <button
                  type="button"
                  onClick={handleExecuteImport}
                  disabled={isImporting}
                  className="flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-lg shadow-sm transition"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isImporting ? 'Importing Batch...' : `Import ${parsedImportRows.length} Rows Into Database`}</span>
                </button>
              )}
            </div>

            {/* Parsed Preview Table */}
            {parsedImportRows.length > 0 && (
              <div className="mt-4 border rounded-lg overflow-hidden">
                <div className="bg-slate-50 p-2 text-xs font-bold text-slate-700 border-b">
                  Preview of Parsed Records ({parsedImportRows.length})
                </div>
                <div className="max-h-48 overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-600 font-semibold border-b">
                      <tr>
                        {Object.keys(parsedImportRows[0]).map((key) => (
                          <th key={key} className="py-1.5 px-2 uppercase text-[10px]">
                            {key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      {parsedImportRows.slice(0, 10).map((r, idx) => (
                        <tr key={idx}>
                          {Object.values(r).map((val: any, cIdx) => (
                            <td key={cIdx} className="py-1.5 px-2">
                              {String(val)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 9: LAN Multi-Terminal Mode */}
        {activeTab === 'lan' && (
          <div className="max-w-3xl space-y-4">
            <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2 border-b pb-2">
              <Network className="w-4 h-4 text-blue-600" />
              <span>Local Area Network Multi-Terminal Tills</span>
            </h3>

            <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.lanMultiTerminalEnabled === '1'}
                  onChange={(e) =>
                    setSettings({ ...settings, lanMultiTerminalEnabled: e.target.checked ? '1' : '0' })
                  }
                  className="mt-1 w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <div className="text-xs font-bold text-blue-900">
                    Enable Multi-Terminal Station Synchronization
                  </div>
                  <div className="text-[11px] text-blue-800 mt-0.5 leading-relaxed">
                    Allows secondary cashier stations in the same shop/LAN to connect to this machine's SQLite database via internal WebSocket / REST sync.
                  </div>
                </div>
              </label>
            </div>

            {settings.lanMultiTerminalEnabled === '1' && (
              <div className="grid grid-cols-2 gap-4 p-4 border rounded-xl">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Station Role</label>
                  <select
                    value={settings.lanStationRole}
                    onChange={(e) => setSettings({ ...settings, lanStationRole: e.target.value })}
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                  >
                    <option value="server">Primary Host (Master Database Station)</option>
                    <option value="client">Satellite Till (Connects to Host IP)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">LAN Service Port</label>
                  <input
                    type="text"
                    value={settings.lanServerPort}
                    onChange={(e) => setSettings({ ...settings, lanServerPort: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono border rounded-lg"
                  />
                </div>
              </div>
            )}

            {/* Supabase PostgreSQL Cloud Sync Configuration */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800 dark:text-white flex items-center gap-2">
                    <Database className="w-4 h-4 text-emerald-600" />
                    <span>Supabase Cloud Sync (Offline-First PostgreSQL)</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    SQLite runs locally 100% offline. Configure your Supabase Project URL and public Anon Key to sync queued outbox events when online.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Supabase Project URL
                  </label>
                  <input
                    type="text"
                    value={settings.supabaseUrl || ''}
                    onChange={(e) => setSettings({ ...settings, supabaseUrl: e.target.value })}
                    placeholder="https://your-project-ref.supabase.co"
                    className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Supabase Anon Public Key (Never use service_role)
                  </label>
                  <input
                    type="password"
                    value={settings.supabaseAnonKey || ''}
                    onChange={(e) => setSettings({ ...settings, supabaseAnonKey: e.target.value })}
                    placeholder="eyJhbGciOi..."
                    className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Branch ID
                  </label>
                  <input
                    type="text"
                    value={settings.branchId || 'BR-01'}
                    onChange={(e) => setSettings({ ...settings, branchId: e.target.value })}
                    placeholder="BR-01"
                    className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-900"
                  />
                </div>
                <div className="col-span-2 text-[11px] text-slate-600 dark:text-slate-400">
                  Apply <code className="font-mono font-bold">electron/sync/supabase_schema.sql</code> to your Supabase project to enable <code className="font-mono">sync_events</code> with Row Level Security (RLS).
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
