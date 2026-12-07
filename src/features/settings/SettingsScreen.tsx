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

const graphicsQualityUr = { low: 'کم', balanced: 'متوازن', high: 'اعلیٰ', ultra: 'انتہائی اعلیٰ' };
const animationSpeedUr = { off: 'بند', slow: 'آہستہ', normal: 'معمول' };
const shortcutLabelsUr: Record<string, string> = {
  NEW_INVOICE: 'نیا بل', EDIT_QTY: 'مقدار بدلیں', SEARCH_PRODUCTS: 'مصنوعات تلاش کریں',
  LINE_DISCOUNT: 'شے کی رعایت', HOLD_INVOICE: 'بل روکیں', PAYMENT: 'ادائیگی', CREDIT_SALE: 'ادھار فروخت',
  FINISH_PAYMENT: 'ادائیگی مکمل کریں', COMMAND_PALETTE: 'فوری تلاش', TOGGLE_READ_MODE: 'مطالعہ موڈ',
  TOGGLE_AUTO_QTY: 'خودکار مقدار',
};
const shortcutDescriptionsUr: Record<string, string> = {
  NEW_INVOICE: 'نیا بل شروع کریں', EDIT_QTY: 'منتخب شے کی مقدار تبدیل کریں',
  SEARCH_PRODUCTS: 'مصنوعات کی تلاش کھولیں', LINE_DISCOUNT: 'منتخب شے پر رعایت لگائیں',
  HOLD_INVOICE: 'موجودہ بل عارضی طور پر روکیں', PAYMENT: 'ادائیگی کی ونڈو کھولیں',
  CREDIT_SALE: 'ادھار فروخت کی ونڈو کھولیں', FINISH_PAYMENT: 'موجودہ ادائیگی مکمل کریں',
  COMMAND_PALETTE: 'فوری کارروائیوں کی تلاش کھولیں', TOGGLE_READ_MODE: 'مطالعہ موڈ آن یا آف کریں',
  TOGGLE_AUTO_QTY: 'خودکار مقدار آن یا آف کریں',
};
const backupTriggersUr: Record<string, string> = {
  manual: 'دستی', auto: 'خودکار', 'pre-migration': 'منتقلی سے پہلے',
  'pre-update': 'اپ ڈیٹ سے پہلے', 'pre-restore': 'بحالی سے پہلے',
};
const entityLabelsUr: Record<string, string> = {
  products: 'مصنوعات', categories: 'زمرے', customers: 'گاہک', invoices: 'بل',
  invoice_items: 'بل کی اشیا', stock_movements: 'اسٹاک کی نقل و حرکت', suppliers: 'فراہم کار',
  cash_book: 'کیش بک', audit_log: 'آڈٹ لاگ',
};
const importHeadersUr: Record<string, string> = {
  name: 'نام', 'product name': 'مصنوع کا نام', 'customer name': 'گاہک کا نام', sku: 'اسٹاک کوڈ',
  barcode: 'بارکوڈ', cost: 'لاگت', price: 'قیمت', 'sale price': 'قیمت فروخت', stock: 'اسٹاک',
  qty: 'مقدار', reorder: 'دوبارہ آرڈر کی حد', phone: 'فون', address: 'پتا',
  tax_status: 'ٹیکس کی حیثیت', credit_limit: 'ادھار کی حد', opening_balance: 'ابتدائی بقایا', balance: 'بقایا',
};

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

  const ur = uiLanguage === 'ur';
  const copy = (english: string, urdu: string) => ur ? urdu : english;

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
      showToast(copy('Please select a printer first', 'پہلے پرنٹر منتخب کریں۔'), 'error');
      return;
    }
    setIsSavingPrinter(true);
    try {
      const res = await appApi.print.setThermalPrinter(selectedPrinter);
      if (res.ok) {
        soundPack.play('scan', 0.5);
        showToast(copy(`Thermal receipt printer saved: "${selectedPrinter}"`, `حرارتی رسید پرنٹر محفوظ ہو گیا: «${selectedPrinter}»`), 'success');
        setSettings((prev) => ({ ...prev, thermalPrinterName: selectedPrinter }));
        await loadPrinters();
      } else {
        showToast(ur ? 'پرنٹر محفوظ نہیں ہو سکا۔' : res.error || 'Failed to save printer', 'error');
      }
    } catch (err: any) {
      showToast(ur ? 'پرنٹر محفوظ کرنے میں خرابی پیش آئی۔' : err.message || 'Error saving printer', 'error');
    } finally {
      setIsSavingPrinter(false);
    }
  };

  const handleTestPrint = async () => {
    if (!selectedPrinter) {
      showToast(copy('Please select a printer before running test print', 'آزمائشی پرنٹ سے پہلے پرنٹر منتخب کریں۔'), 'error');
      return;
    }
    setIsTestingPrinter(true);
    showToast(copy(`Sending test receipt directly to "${selectedPrinter}"...`, `آزمائشی رسید براہ راست «${selectedPrinter}» کو بھیجی جا رہی ہے…`), 'info');

    try {
      const res = await appApi.print.printThermalTest(selectedPrinter);
      if (res.ok && res.data?.success) {
        soundPack.play('scan', 0.5);
        showToast(copy(`Test print sent successfully to "${selectedPrinter}"!`, `آزمائشی پرنٹ «${selectedPrinter}» کو بھیج دیا گیا۔`), 'success');
      } else {
        const errorMsg = res.data?.error || res.error || 'Test print failed';
        showToast(ur ? 'آزمائشی پرنٹ ناکام ہو گیا۔' : errorMsg, 'error');
      }
    } catch (err: any) {
      showToast(ur ? 'آزمائشی پرنٹ میں خرابی پیش آئی۔' : err.message || 'Test print error', 'error');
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
        showToast(copy('Settings saved and applied successfully!', 'ترتیبات محفوظ اور لاگو ہو گئیں۔'), 'success');
      } else {
        showToast(ur ? 'ترتیبات محفوظ نہیں ہو سکیں۔' : res.error || 'Failed to save settings', 'error');
      }
    } catch (err: any) {
      showToast(ur ? 'ترتیبات محفوظ کرنے میں خرابی پیش آئی۔' : err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // --- BACKUP ACTIONS ---
  const handleCreateBackup = async () => {
    try {
      const res = await appApi.backup.create(settings.backupCustomPath || undefined);
      if (res.ok) {
        showToast(copy('Database backup snapshot created successfully!', 'ڈیٹابیس کا بیک اپ بن گیا۔'), 'success');
        // Refresh history
        const hRes = await appApi.backup.getHistory();
        if (hRes.ok && hRes.data) setBackupHistory(hRes.data);
      } else {
        showToast(ur ? 'بیک اپ نہیں بن سکا۔' : res.error || 'Backup failed', 'error');
      }
    } catch (err: any) {
      showToast(ur ? 'بیک اپ بناتے وقت خرابی پیش آئی۔' : err.message, 'error');
    }
  };

  const handleExportFullZip = async () => {
    try {
      const res = await appApi.backup.exportZip();
      if (res.ok) {
        showToast(copy('Complete ZIP archive created (Database + Images + CNIC scans)!', 'مکمل ZIP پیکج بن گیا (ڈیٹابیس، تصاویر اور شناختی کارڈ اسکین)۔'), 'success');
      } else {
        showToast(ur ? 'ZIP پیکج برآمد نہیں ہو سکا۔' : res.error || 'ZIP export failed', 'error');
      }
    } catch (err: any) {
      showToast(ur ? 'ZIP پیکج بناتے وقت خرابی پیش آئی۔' : err.message, 'error');
    }
  };

  const handleRestoreBackup = async (backupPath: string) => {
    if (
      !window.confirm(
        copy('Are you sure you want to restore this backup? A pre-restore safety copy of your active database will be saved automatically first.', 'کیا آپ یہ بیک اپ بحال کرنا چاہتے ہیں؟ پہلے موجودہ ڈیٹابیس کی حفاظتی نقل خودکار طور پر محفوظ کی جائے گی۔')
      )
    ) {
      return;
    }

    try {
      const res = await appApi.backup.restore(backupPath);
      if (res.ok) {
        showToast(copy('Database successfully restored from backup! Reloading catalog...', 'ڈیٹابیس بیک اپ سے بحال ہو گیا۔ فہرست دوبارہ لوڈ ہو رہی ہے…'), 'success');
        setTimeout(() => window.location.reload(), 1200);
      } else {
        showToast(ur ? 'بیک اپ بحال نہیں ہو سکا۔' : res.error || 'Restore failed', 'error');
      }
    } catch (err: any) {
      showToast(ur ? 'بیک اپ بحال کرتے وقت خرابی پیش آئی۔' : err.message, 'error');
    }
  };

  // --- DB MAINTENANCE & DIAGNOSTICS ---
  const handleCheckHealth = async () => {
    setIsRunningMaintenance(true);
    try {
      const res = await appApi.db.checkHealth();
      if (res.ok) {
        setDbStatus(`PRAGMA check: ${res.data?.integrity || 'OK'}`);
        showToast(copy('Database integrity check passed (WAL mode consistent)!', 'ڈیٹابیس کی جانچ کامیاب رہی (WAL موڈ درست ہے)۔'), 'success');
      }
    } catch {
      showToast(copy('Integrity check encountered an error', 'ڈیٹابیس کی جانچ میں خرابی پیش آئی۔'), 'error');
    } finally {
      setIsRunningMaintenance(false);
    }
  };

  const handleVacuum = async () => {
    setIsRunningMaintenance(true);
    try {
      const res = await appApi.db.vacuum();
      if (res.ok) {
        showToast(copy('VACUUM complete: Unused pages freed and DB file compacted!', 'VACUUM مکمل: غیر استعمال شدہ صفحات ہٹا کر ڈیٹابیس کا حجم کم کر دیا گیا۔'), 'success');
        const dRes = await appApi.db.getDiagnostics();
        if (dRes.ok && dRes.data) setDiagnostics(dRes.data);
      }
    } catch {
      showToast(copy('Vacuum command failed', 'VACUUM کمانڈ ناکام ہو گئی۔'), 'error');
    } finally {
      setIsRunningMaintenance(false);
    }
  };

  const handleReindex = async () => {
    setIsRunningMaintenance(true);
    try {
      const res = await appApi.db.reindex();
      if (res.ok) {
        showToast(copy('REINDEX complete: B-Trees and FTS5 search indexes rebuilt!', 'REINDEX مکمل: B-Tree اور FTS5 تلاش کے اشاریے دوبارہ بن گئے۔'), 'success');
      }
    } catch {
      showToast(copy('Reindex command failed', 'REINDEX کمانڈ ناکام ہو گئی۔'), 'error');
    } finally {
      setIsRunningMaintenance(false);
    }
  };

  const handleReSeedDemo = async () => {
    if (
      window.confirm(
        copy('Reset all demo data to default catalog state? Any unsaved live entries will be reset.', 'تمام نمونہ ڈیٹا اصل حالت میں بحال کریں؟ جو اندراجات محفوظ نہیں کیے گئے وہ ختم ہو جائیں گے۔')
      )
    ) {
      await appApi.db.seedDemo();
      showToast(copy('Demo data re-seeded successfully! Reloading...', 'نمونہ ڈیٹا بحال ہو گیا۔ دوبارہ لوڈ ہو رہا ہے…'), 'success');
      setTimeout(() => window.location.reload(), 1000);
    }
  };

  // --- IMPORT WIZARD CSV PARSING ---
  const handleParseCsv = () => {
    if (!csvRawText.trim()) {
      showToast(copy('Please paste CSV content to parse', 'پڑھنے کے لیے CSV متن چسپاں کریں۔'), 'error');
      return;
    }

    const lines = csvRawText.trim().split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      showToast(copy('CSV must have at least a header row and 1 data row', 'CSV میں کم از کم ایک عنوانی قطار اور ڈیٹا کی ایک قطار ہونی چاہیے۔'), 'error');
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
    showToast(copy(`Successfully parsed ${parsed.length} records!`, `${parsed.length} ریکارڈز پڑھ لیے گئے۔`), 'info');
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
          copy(`Import successful! Added ${res.data?.importedProducts || 0} products, ${res.data?.importedCustomers || 0} customers.`, `درآمد مکمل: ${res.data?.importedProducts || 0} مصنوعات اور ${res.data?.importedCustomers || 0} گاہک شامل ہوئے۔`),
          'success'
        );
        setParsedImportRows([]);
        setCsvRawText('');
      } else {
        showToast(ur ? 'ڈیٹا درآمد نہیں ہو سکا۔' : res.error || 'Import failed', 'error');
      }
    } catch (err: any) {
      showToast(ur ? 'درآمد کے دوران خرابی پیش آئی۔' : err.message, 'error');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB]" lang={uiLanguage} dir={ur ? 'rtl' : 'ltr'}>
      {/* Top Header */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center font-bold">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-800">{copy('System Settings & Data Safety Hub', 'نظام کی ترتیبات اور ڈیٹا کا تحفظ')}</h2>
            <p className="text-xs text-slate-500">{copy('Business rules, automated SQLite backups, diagnostics, shortcuts & legacy import', 'کاروباری اصول، خودکار SQLite بیک اپ، تشخیص، شارٹ کٹس اور پرانے ڈیٹا کی درآمد')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleCreateBackup()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{copy('Instant Backup', 'فوری بیک اپ')}</span>
          </button>
          <button
            onClick={() => handleSaveSettings()}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? copy('Saving...', 'محفوظ ہو رہا ہے…') : copy('Save All Settings', 'تمام ترتیبات محفوظ کریں')}</span>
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
          <span>{copy('Store Profile', 'دکان کا پروفائل')}</span>
        </button>

        <button
          onClick={() => setActiveTab('branding')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'branding' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Palette className="w-3.5 h-3.5 text-indigo-500" />
          <span>{copy('Logo & Branding', 'لوگو اور برانڈنگ')}</span>
        </button>

        <button
          onClick={() => setActiveTab('printer')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'printer' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Printer className="w-3.5 h-3.5 text-blue-500" />
          <span>{copy('Printer Settings', 'پرنٹر کی ترتیبات')}</span>
        </button>

        <button
          onClick={() => setActiveTab('billing')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'billing' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>{copy('Billing & POS Rules', 'بلنگ اور پی او ایس کے اصول')}</span>
        </button>

        <button
          onClick={() => setActiveTab('tax_inventory')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'tax_inventory' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Percent className="w-3.5 h-3.5" />
          <span>{copy('Taxes & Expiry', 'ٹیکس اور میعاد')}</span>
        </button>

        <button
          onClick={() => setActiveTab('shortcuts')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'shortcuts' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span>{copy('Key Shortcuts', 'کی بورڈ شارٹ کٹس')}</span>
        </button>

        <button
          onClick={() => setActiveTab('appearance')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'appearance' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>{copy('Theme & Audio', 'تھیم اور آواز')}</span>
        </button>

        <button
          onClick={() => setActiveTab('backup')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'backup' ? 'bg-emerald-600 text-white font-bold' : 'text-emerald-700 hover:bg-emerald-50'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{copy('Backups & Disaster Recovery', 'بیک اپ اور ہنگامی بحالی')}</span>
        </button>

        <button
          onClick={() => setActiveTab('diagnostics')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'diagnostics' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>{copy('Diagnostics & Engine', 'نظام کی تشخیص')}</span>
        </button>

        <button
          onClick={() => setActiveTab('import')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'import' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>{copy('Old Software Import', 'پرانے سافٹ ویئر سے درآمد')}</span>
        </button>

        <button
          onClick={() => setActiveTab('lan')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === 'lan' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Network className="w-3.5 h-3.5" />
          <span>{copy('LAN Multi-Terminal', 'مقامی نیٹ ورک کے ٹرمینلز')}</span>
        </button>
      </div>

      {/* Main Tab Content Area */}
      <div className="flex-1 bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-y-auto">
        {/* TAB 1: General & Store Profile */}
        {activeTab === 'general' && (
          <div className="max-w-3xl space-y-4">
            <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2 border-b pb-2">
              <Store className="w-4 h-4 text-blue-600" />
              <span>{copy('Official Business Identity', 'کاروبار کی سرکاری شناخت')}</span>
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Business Name (English) *', 'کاروبار کا نام (انگریزی) *')}</label>
                <input
                  dir="ltr"
                  type="text"
                  value={settings.storeName}
                  onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('دکان کا نام (اردو) / Urdu Store Name', 'دکان کا نام (اردو)')}</label>
                <input
                  type="text"
                  dir="rtl"
                  value={settings.storeNameUrdu}
                  onChange={(e) => setSettings({ ...settings, storeNameUrdu: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-lg font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Official Phone / WhatsApp', 'کاروباری فون / واٹس ایپ')}</label>
                <input
                  dir="ltr"
                  type="text"
                  value={settings.storePhone}
                  onChange={(e) => setSettings({ ...settings, storePhone: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Official Email Address', 'کاروباری ای میل پتہ')}</label>
                <input
                  dir="ltr"
                  type="email"
                  value={settings.storeEmail}
                  onChange={(e) => setSettings({ ...settings, storeEmail: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Physical Store Address', 'دکان کا پتہ')}</label>
                <input
                  dir="auto"
                  type="text"
                  value={settings.storeAddress}
                  onChange={(e) => setSettings({ ...settings, storeAddress: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('NTN / Sales Tax Reg Number', 'این ٹی این / سیلز ٹیکس رجسٹریشن نمبر')}</label>
                <input
                  dir="ltr"
                  type="text"
                  placeholder={copy('e.g. 1234567-8', '1234567-8')}
                  value={settings.ntnNumber}
                  onChange={(e) => setSettings({ ...settings, ntnNumber: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono border rounded-lg"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Thermal Receipt Footer Policy Note', 'حرارتی رسید کے آخر میں پالیسی کا نوٹ')}</label>
                <textarea
                  dir="auto"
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
                  <span>{copy('THERMAL RECEIPT PRINTER', 'حرارتی رسید پرنٹر')}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {copy('Direct silent printing for 80mm POS receipts. Bypasses Windows print dialogs.', '80 ملی میٹر کی پی او ایس رسیدیں ونڈوز کی پرنٹ ونڈو کھولے بغیر براہ راست پرنٹ کریں۔')}
                </p>
              </div>
              <button
                type="button"
                onClick={loadPrinters}
                disabled={isRefreshingPrinters}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-2xs transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingPrinters ? 'animate-spin' : ''}`} />
                <span>{copy('Refresh Printers', 'پرنٹرز کی فہرست تازہ کریں')}</span>
              </button>
            </div>

            {/* Heuristic auto-detect banner */}
            {!thermalInfo.isConfigured && (
              <div className="p-3.5 rounded-xl border bg-amber-50 border-amber-200 text-amber-900 text-xs space-y-1">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>{copy('Thermal printer is not configured.', 'حرارتی پرنٹر ترتیب نہیں دیا گیا۔')}</span>
                </div>
                {thermalInfo.detectedName ? (
                  <p className="text-slate-700">
                    {copy('Likely receipt printer detected: ', 'ممکنہ رسید پرنٹر ملا: ')}<strong className="text-slate-900 font-mono"><bdi>{thermalInfo.detectedName}</bdi></strong>{copy('. Select it below and click ', '۔ براہ راست پرنٹ کے لیے اسے نیچے منتخب کریں اور ')}<strong>{copy('Save Printer', 'پرنٹر محفوظ کریں')}</strong>{copy(' to enable direct silent printing.', ' دبائیں۔')}
                  </p>
                ) : (
                  <p className="text-slate-700">
                    {copy('Please select your 80mm thermal receipt printer from the dropdown below and click ', 'نیچے فہرست سے 80 ملی میٹر کا حرارتی رسید پرنٹر منتخب کریں اور ')}<strong>{copy('Save Printer', 'پرنٹر محفوظ کریں')}</strong>{copy('. Silent printing will never be sent to Microsoft Print to PDF or generic A4 devices.', ' دبائیں۔ براہ راست پرنٹ Microsoft Print to PDF یا عام A4 پرنٹر پر نہیں بھیجا جائے گا۔')}
                  </p>
                )}
              </div>
            )}

            {/* Printer Config Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {copy('Printer:', 'پرنٹر:')}
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={selectedPrinter}
                      onChange={(e) => setSelectedPrinter(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs font-bold font-mono border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">{copy('-- Choose Installed Windows Printer --', '— ونڈوز میں نصب پرنٹر منتخب کریں —')}</option>
                      {printersList.map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name} {p.isDefault ? copy('(Default)', '(طے شدہ)') : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    {copy('Select the physical USB or Network thermal receipt printer installed in Windows.', 'ونڈوز میں نصب یو ایس بی یا نیٹ ورک والا حرارتی رسید پرنٹر منتخب کریں۔')}
                  </span>
                </div>

                {/* Status card */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">{copy('Status:', 'حالت:')}</span>
                    <span className="font-bold flex items-center gap-1.5">
                      {thermalInfo.isConfigured && printersList.some((p) => p.name === selectedPrinter) ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="text-emerald-700">{copy('● Connected', '● منسلک')}</span>
                        </>
                      ) : selectedPrinter ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-blue-500" />
                          <span className="text-blue-700">{copy('● Ready to Save', '● محفوظ کرنے کے لیے تیار')}</span>
                        </>
                      ) : (
                        <>
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          <span className="text-amber-700">{copy('● Not Configured', '● ترتیب نہیں دیا گیا')}</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">{copy('Paper:', 'کاغذ:')}</span>
                    <span className="font-bold text-slate-800">{copy('80mm', '80 ملی میٹر')}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">{copy('Printing Mode:', 'طریقۂ پرنٹ:')}</span>
                    <span className="font-bold text-emerald-700">{copy('Direct / Silent', 'براہ راست / بغیر پرنٹ ونڈو کے')}</span>
                  </div>
                </div>

                {/* Technical specifications */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5 text-slate-600">
                  <div className="font-bold text-slate-800">{copy('80mm Specifications:', '80 ملی میٹر کاغذ کی تفصیلات:')}</div>
                  <div>{copy('• Paper width: 80mm roll (~302px at 96 DPI)', '• چوڑائی: 80 ملی میٹر کا رول (96 DPI پر تقریباً 302 پکسل)')}</div>
                  <div>{copy('• Margins: 0 (Border-to-border printable area)', '• حاشیے: صفر (کنارے سے کنارے تک پرنٹ)')}</div>
                  <div>{copy('• Height: Auto-growing (matches number of items)', '• لمبائی: اشیا کی تعداد کے مطابق خودکار')}</div>
                  <div>{copy('• QR Code: Offline vector SVG bill verification', '• کیو آر کوڈ: SVG کے ذریعے آف لائن بل کی تصدیق')}</div>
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
                  <span>{isTestingPrinter ? copy('Printing Test...', 'آزمائشی رسید پرنٹ ہو رہی ہے…') : copy('Test Print', 'آزمائشی پرنٹ')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSavePrinter}
                  disabled={isSavingPrinter || !selectedPrinter}
                  className="flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition active:scale-98 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isSavingPrinter ? copy('Saving...', 'محفوظ ہو رہا ہے…') : copy('Save Printer', 'پرنٹر محفوظ کریں')}</span>
                </button>
              </div>
            </div>

            {/* Digital Weighing Scale (RS-232 / USB-Serial / Bluetooth) */}
            <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{copy('Digital Weighing Scale (RS-232 / USB / Bluetooth)', 'ڈیجیٹل ترازو (RS-232 / USB / بلوٹوتھ)')}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        scaleConnected
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {scaleConnected ? copy('Connected', 'منسلک') : copy('Disconnected', 'غیر منسلک')}
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {copy('Supports CAS, Toledo, Mettler, and generic serial scales via Web Serial API.', 'Web Serial API کے ذریعے CAS، Toledo، Mettler اور عام سیریل ترازو کی معاونت۔')}
                  </p>
                </div>

                {scaleReading && (
                  <div className="px-3 py-1.5 rounded-lg bg-slate-900 text-emerald-400 font-mono font-extrabold text-sm flex items-center gap-2">
                    <span><bdi dir="ltr">{scaleReading.weightKg.toFixed(3)}</bdi> {copy('kg', 'کلوگرام')}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded ${
                        scaleReading.stable ? 'bg-emerald-700 text-white' : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      {scaleReading.stable ? copy('STABLE', 'مستحکم') : copy('MOTION', 'حرکت میں')}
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
                  <option value={2400}>{copy('2400 baud', '2400 باڈ')}</option>
                  <option value={4800}>{copy('4800 baud', '4800 باڈ')}</option>
                  <option value={9600}>{copy('9600 baud (Standard)', '9600 باڈ (معیاری)')}</option>
                  <option value={19200}>{copy('19200 baud', '19200 باڈ')}</option>
                </select>

                {!scaleConnected ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!isWebSerialSupported()) {
                        showToast(copy('Web Serial API unavailable — use Test Sample Frame', 'Web Serial API دستیاب نہیں؛ نمونہ فریم آزمائیں۔'), 'info');
                        return;
                      }
                      try {
                        const handle = await connectSerialScale(
                          { baudRate: scaleBaudRate },
                          (reading) => setScaleReading(reading),
                          (err) => showToast(ur ? 'ترازو میں خرابی پیش آئی۔' : `Scale error: ${err.message}`, 'error')
                        );
                        setScaleHandle(handle);
                        setScaleConnected(true);
                        showToast(copy('Digital weighing scale connected!', 'ڈیجیٹل ترازو منسلک ہو گیا۔'), 'success');
                      } catch (err: any) {
                        showToast(ur ? 'ترازو کی کنکشن درخواست منسوخ ہو گئی۔' : err?.message || 'Scale connection cancelled', 'info');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    {copy('Connect Serial Scale (COM/USB)', 'سیریل ترازو منسلک کریں (COM/USB)')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await scaleHandle?.disconnect();
                      setScaleHandle(null);
                      setScaleConnected(false);
                      showToast(copy('Weighing scale disconnected', 'ترازو کا کنکشن ختم ہو گیا۔'), 'info');
                    }}
                    className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    {copy('Disconnect Scale', 'ترازو کا کنکشن ختم کریں')}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const sample = parseScaleFrame('ST,GS,+001.450kg');
                    if (sample) {
                      setScaleReading(sample);
                      showToast(copy(`Parsed sample frame: ${sample.weightKg} kg (STABLE)`, `نمونہ فریم پڑھ لیا گیا: ${sample.weightKg} کلوگرام (مستحکم)۔`), 'success');
                    }
                  }}
                  className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  {copy('Test Sample Frame', 'نمونہ فریم آزمائیں')}
                </button>
              </div>
            </div>

            {/* Note on Normal / PDF printing */}
            <div className="p-4 bg-blue-50/60 rounded-xl border border-blue-200/80 text-xs text-blue-900 space-y-1">
              <span className="font-bold block text-blue-950">{copy('Normal Print & PDF Invoices:', 'عام پرنٹ اور PDF بل:')}</span>
              <p className="text-blue-800">
                {copy('The POS sales interface still provides the ', 'فروخت کی اسکرین میں ')}<strong>{copy('Normal Print / PDF', 'عام پرنٹ / PDF')}</strong>{copy(' button which will invoke the standard Windows print dialog for A4/Letter size laser printers and digital PDF export whenever needed.', ' کا بٹن A4 یا لیٹر لیزر پرنٹر اور PDF برآمد کے لیے ونڈوز کی عام پرنٹ ونڈو کھولتا ہے۔')}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: Billing, Currency & POS Rules */}
        {activeTab === 'billing' && (
          <div className="max-w-3xl space-y-4">
            <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2 border-b pb-2">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <span>{copy('Checkout Rules & Financial Rounding', 'ادائیگی کے اصول اور رقم کو گول کرنا')}</span>
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Currency Code & Symbol', 'کرنسی کا کوڈ اور علامت')}</label>
                <div className="flex gap-2">
                  <input
                    dir="ltr"
                    type="text"
                    value={settings.currency}
                    onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                    className="w-1/2 px-3 py-2 text-xs font-bold border rounded-lg"
                  />
                  <input
                    dir="ltr"
                    type="text"
                    value={settings.currencySymbol}
                    onChange={(e) => setSettings({ ...settings, currencySymbol: e.target.value })}
                    className="w-1/2 px-3 py-2 text-xs font-bold border rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Total Amount Rounding', 'رقم کو گول کرنے کا طریقہ')}</label>
                <select
                  value={settings.roundingMode}
                  onChange={(e) => setSettings({ ...settings, roundingMode: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                >
                  <option value="none">{copy('Exact Minor Units (No Rounding)', 'اصل رقم (گول نہ کریں)')}</option>
                  <option value="nearest_one">{copy('Round to Nearest 1 PKR', 'قریب ترین 1 روپے تک گول کریں')}</option>
                  <option value="nearest_five">{copy('Round to Nearest 5 PKR (Cashier friendly)', 'قریب ترین 5 روپے تک گول کریں (کیشیئر کی سہولت کے لیے)')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Default Customer on Register', 'رجسٹر پر پہلے سے منتخب گاہک')}</label>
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
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Invoice Series Prefix', 'بل سیریز کا سابقہ')}</label>
                <input
                  dir="ltr"
                  type="text"
                  value={settings.invoiceSeries}
                  onChange={(e) => setSettings({ ...settings, invoiceSeries: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Receipt Paper Width', 'رسید کے کاغذ کی چوڑائی')}</label>
                <select
                  value={settings.receiptPaperWidth}
                  onChange={(e) => setSettings({ ...settings, receiptPaperWidth: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                >
                  <option value="80mm">{copy('80mm Thermal Receipt (Standard Retail)', '80 ملی میٹر حرارتی رسید (معیاری)')}</option>
                  <option value="58mm">{copy('58mm Thermal Receipt (Compact)', '58 ملی میٹر حرارتی رسید (مختصر)')}</option>
                  <option value="a4">{copy('A4 Full Sheet Invoice', 'A4 پورے صفحے کا بل')}</option>
                  <option value="a5">{copy('A5 Half Sheet Invoice', 'A5 آدھے صفحے کا بل')}</option>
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
                    <div className="text-xs font-bold text-slate-800">{copy('Allow Negative Stock Selling', 'منفی اسٹاک پر فروخت کی اجازت')}</div>
                    <div className="text-[11px] text-slate-500">{copy('Enable cashiers to sell items when physical count is greater than software balance', 'اگر اصل اسٹاک سافٹ ویئر میں درج مقدار سے زیادہ ہو تو کیشیئر اشیا فروخت کر سکتے ہیں۔')}</div>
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
                    <div className="text-xs font-bold text-slate-800">{copy('Auto-Print Thermal Receipt on Payment', 'ادائیگی پر حرارتی رسید خودکار پرنٹ کریں')}</div>
                    <div className="text-[11px] text-slate-500">{copy('Automatically dispatches receipt to default printer upon invoice completion', 'بل مکمل ہوتے ہی رسید مقررہ پرنٹر کو بھیجی جائے گی۔')}</div>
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
                    <div className="text-xs font-bold text-slate-800">{copy('Kick Cash Drawer on Cash Transactions', 'نقد ادائیگی پر کیش دراز کھولیں')}</div>
                    <div className="text-[11px] text-slate-500">{copy('Sends ESC/POS pulse (pin 2 / 5) through thermal printer RJ11 connector', 'حرارتی پرنٹر کے RJ11 کنیکٹر سے ESC/POS سگنل (پن 2 / 5) بھیجیں۔')}</div>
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
              <span>{copy('Tax Policy & Stock Expiry Windows', 'ٹیکس پالیسی اور اسٹاک کی میعاد')}</span>
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Default Sales Tax / VAT %', 'طے شدہ سیلز ٹیکس / وی اے ٹی ٪')}</label>
                <input
                  dir="ltr"
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={settings.defaultVatPercent}
                  onChange={(e) => setSettings({ ...settings, defaultVatPercent: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg"
                />
                <span className="text-[10px] text-slate-400">{copy('Standard sales tax rate applied to items without tax exemption', 'ٹیکس سے مستثنیٰ نہ ہونے والی اشیا پر لاگو معیاری شرح۔')}</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Active Filer Tax Discount %', 'فعال فائلر کے لیے ٹیکس میں رعایت ٪')}</label>
                <input
                  dir="ltr"
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={settings.filerDiscountPercent}
                  onChange={(e) => setSettings({ ...settings, filerDiscountPercent: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg"
                />
                <span className="text-[10px] text-slate-400">{copy('Discount or rebate granted to customers verified on FBR Active Taxpayer List', 'ایف بی آر کی فعال ٹیکس دہندگان کی فہرست میں تصدیق شدہ گاہکوں کو رعایت۔')}</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Near-Expiry Warning Window (Days Ahead)', 'میعاد ختم ہونے سے کتنے دن پہلے خبردار کریں')}</label>
                <input
                  dir="ltr"
                  type="number"
                  min="7"
                  max="365"
                  value={settings.nearExpiryDays}
                  onChange={(e) => setSettings({ ...settings, nearExpiryDays: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg"
                />
                <span className="text-[10px] text-slate-400">{copy('Items expiring within this timeframe will trigger dashboard alerts', 'اس مدت میں جن اشیا کی میعاد ختم ہو گی، ان کا انتباہ ڈیش بورڈ پر دکھایا جائے گا۔')}</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Low Stock Warning Threshold (Units)', 'کم اسٹاک کی حد (اکائیاں)')}</label>
                <input
                  dir="ltr"
                  type="number"
                  min="1"
                  max="100"
                  value={settings.lowStockThreshold}
                  onChange={(e) => setSettings({ ...settings, lowStockThreshold: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border rounded-lg"
                />
                <span className="text-[10px] text-slate-400">{copy('Default minimum stock reorder trigger when not specified on product', 'اگر کسی شے کی الگ حد درج نہ ہو تو دوبارہ آرڈر کرنے کے لیے کم از کم مقدار۔')}</span>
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
                <span>{copy('Keyboard-First POS Shortcuts', 'پی او ایس کے کی بورڈ شارٹ کٹس')}</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShortcuts({ ...KEYBOARD_SHORTCUTS });
                  showToast(copy('Shortcuts reset to factory defaults', 'اصل شارٹ کٹس بحال ہو گئے۔'), 'info');
                }}
                className="text-xs text-blue-600 hover:underline font-bold"
              >
                {copy('Reset to Defaults', 'اصل ترتیبات بحال کریں')}
              </button>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="py-2.5 px-3 text-start">{copy('Action', 'کارروائی')}</th>
                    <th className="py-2.5 px-3 text-start">{copy('Shortcut Key', 'شارٹ کٹ کی')}</th>
                    <th className="py-2.5 px-3 text-start">{copy('Description', 'تفصیل')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {Object.entries(shortcuts).map(([action, key]) => (
                    <tr key={action} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-bold text-slate-800">{ur ? shortcutLabelsUr[action] ?? action : action}</td>
                      <td className="py-2 px-3">
                        <kbd dir="ltr" className="px-2 py-1 bg-slate-100 border border-slate-300 rounded font-mono font-bold text-slate-700 text-[11px] shadow-sm">
                          {key}
                        </kbd>
                      </td>
                      <td className="py-2 px-3 text-slate-500">
                        {ur ? shortcutDescriptionsUr[action] ?? action : action.replace(/_/g, ' ').toLowerCase()}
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
              <span>{copy('Appearance Studio — Themes, Glassmorphism & Audio', 'ظاہری انداز — تھیمز، شیشے کے اثرات اور آواز')}</span>
            </h3>

            {/* Live Theme Selector: Classic Light / Pro Dark / Cinematic 3D Glass */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                {copy('Active Theme', 'موجودہ تھیم')}
              </label>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {(
                  [
                    {
                      id: 'light',
                      title: copy('Classic Light', 'کلاسیکی روشن'),
                      desc: copy('High-contrast retail POS daylight theme', 'دن کی روشنی میں فروخت کے لیے زیادہ کنٹراسٹ والی تھیم'),
                      preview: 'from-slate-50 via-blue-50 to-emerald-50 border-slate-300 text-slate-900',
                    },
                    {
                      id: 'dark',
                      title: copy('Pro Dark', 'پیشہ ورانہ تاریک'),
                      desc: copy('Low-glare dark mode for evening shifts', 'شام کی شفٹ کے لیے کم چمک والا تاریک موڈ'),
                      preview: 'from-slate-900 via-slate-800 to-slate-950 border-slate-700 text-white',
                    },
                    {
                      id: 'cinematic',
                      title: copy('Cinematic 3D Glass', 'سینماٹک سہ جہتی شیشہ'),
                      desc: copy('Frosted glassmorphism with showroom depth', 'دھندلے شیشے کا اثر اور شوروم کی گہرائی'),
                      preview: 'from-blue-950 via-indigo-950 to-emerald-950 border-cyan-500/50 text-cyan-100',
                    },
                    {
                      id: 'ultra-cinematic',
                      title: copy('Ultra Cinematic 3D', 'الٹرا سینماٹک سہ جہتی'),
                      desc: copy('4K luxury showroom + metallic 3D depth', '4K شوروم اور دھاتی سہ جہتی گہرائی'),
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
                        showToast(copy(`Theme switched to ${tOpt.title}`, `تھیم بدل دی گئی: ${tOpt.title}`), 'success');
                      }}
                      className={`p-3 rounded-xl border-2 text-start transition cursor-pointer ${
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
                  {copy('Cinematic 4K Showroom & 3D Glass Controls', 'سینماٹک 4K شوروم اور سہ جہتی شیشے کی ترتیبات')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    resetAppearanceDefaults();
                    showToast(copy('Appearance Studio reset to cinematic defaults', 'ظاہری انداز کی اصل سینماٹک ترتیبات بحال ہو گئیں۔'), 'info');
                  }}
                  className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> {copy('Reset Defaults', 'اصل ترتیبات بحال کریں')}
                </button>
              </div>

              {/* Graphics Performance Quality Mode */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {copy('Graphics Performance Mode (Adaptive)', 'گرافکس کی کارکردگی کا موڈ (خودکار موافقت)')}
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['low', 'balanced', 'high', 'ultra'] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setGraphicsQuality(q);
                        showToast(copy(`Graphics quality set to ${q.toUpperCase()}`, `گرافکس کا معیار: ${graphicsQualityUr[q]}`), 'info');
                      }}
                      className={`py-1.5 px-2 rounded-lg text-xs font-bold uppercase border transition cursor-pointer ${
                        graphicsQuality === q
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      {ur ? graphicsQualityUr[q] : q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Scene + Accent Color */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {copy('Cinematic Background Scene', 'سینماٹک پس منظر')}
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'supermarket', label: copy('4K Showroom', '4K شوروم') },
                        { id: 'midnight', label: copy('Midnight Glow', 'نیم شب کی چمک') },
                        { id: 'minimal', label: copy('Minimal Slate', 'سادہ سلیٹی پس منظر') },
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
                    {copy('Brand Accent Color', 'برانڈ کا نمایاں رنگ')}
                  </label>
                  <div className="flex items-center gap-2">
                    {(
                      [
                        { id: 'emerald', swatch: 'bg-emerald-500', label: copy('Emerald', 'زمردی') },
                        { id: 'blue', swatch: 'bg-blue-600', label: copy('Blue', 'نیلا') },
                        { id: 'gold', swatch: 'bg-amber-500', label: copy('Gold', 'سنہری') },
                        { id: 'cyan', swatch: 'bg-cyan-500', label: copy('Cyan', 'فیروزی') },
                        { id: 'violet', swatch: 'bg-violet-600', label: copy('Violet', 'بنفشی') },
                      ] as { id: AccentPreset; swatch: string; label: string }[]
                    ).map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setAccentColor(acc.id)}
                        title={acc.label}
                        aria-label={copy(`Accent color ${acc.label}`, `نمایاں رنگ: ${acc.label}`)}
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
                    <span>{copy('BG Brightness', 'پس منظر کی چمک')}</span>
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
                    <span>{copy('BG Blur', 'پس منظر کا دھندلا پن')}</span>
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
                    <span>{copy('Glass Opacity', 'شیشے کی غیر شفافیت')}</span>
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
                    <span>{copy('Glass Frost', 'شیشے کا دھندلا پن')}</span>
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
                      {copy('3D Depth & Specular Reflections', 'سہ جہتی گہرائی اور چمکدار انعکاس')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {copy('Inner metallic edge highlights & realistic elevation shadows', 'اندرونی دھاتی کناروں کی چمک اور ابھار کے قدرتی سائے')}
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
                      {copy('Camera & Motion Speed', 'کیمرے اور حرکت کی رفتار')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {copy('Adaptive GPU performance mode', 'گرافکس پروسیسر کی کارکردگی کے مطابق موڈ')}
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
                        {ur ? animationSpeedUr[spd] : spd}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{copy('Interface Language', 'انٹرفیس کی زبان')}</label>
                <select
                  value={uiLanguage}
                  onChange={(e) => {
                    const lang = e.target.value as 'en' | 'ur';
                    setUiLanguage(lang);
                    setSettings({ ...settings, language: lang });
                  }}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800"
                >
                  <option value="en">{copy('English (LTR)', 'انگریزی (بائیں سے دائیں)')}</option>
                  <option value="ur">{copy('اردو — Urdu (Jameel Noori Nastaleeq RTL)', 'اردو — جمیل نوری نستعلیق (دائیں سے بائیں)')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{copy('Layout Density', 'اسکرین کی ترتیب')}</label>
                <select
                  value={uiDensity}
                  onChange={(e) => {
                    const d = e.target.value as 'comfortable' | 'compact' | 'touch';
                    setUiDensity(d);
                    setSettings({ ...settings, density: d });
                  }}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800"
                >
                  <option value="comfortable">{copy('Comfortable (Standard)', 'کشادہ (معیاری)')}</option>
                  <option value="compact">{copy('Compact High-Information (Fast Keyboard)', 'مختصر (زیادہ معلومات اور تیز کی بورڈ استعمال)')}</option>
                  <option value="touch">{copy('Touchscreen Friendly (Large Targets)', 'ٹچ اسکرین (بڑے بٹن)')}</option>
                </select>
              </div>

              <div className="col-span-2 pt-2 border-t">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-emerald-600" />
                    <span>{copy('Hardware & Audio Feedback', 'آلات اور صوتی اشارے')}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={settings.enableSound === '1'}
                      onChange={(e) => setSettings({ ...settings, enableSound: e.target.checked ? '1' : '0' })}
                    />
                    <span>{copy('Soundpack Active', 'صوتی اشارے فعال ہیں')}</span>
                  </label>
                </div>

                <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div className="flex-1">
                    <div className="text-[11px] font-semibold text-slate-600 mb-1">{copy('Master Audio Volume', 'آواز کی مجموعی سطح')}</div>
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
                      <span>{copy('Scan Beep', 'اسکین کی آواز')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => soundPack.play('drawer', Number(settings.soundVolume))}
                      className="px-2.5 py-1 text-[11px] font-bold bg-white border rounded hover:bg-slate-100 flex items-center gap-1"
                    >
                      <Play className="w-3 h-3 text-blue-600" />
                      <span>{copy('Drawer', 'کیش دراز')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => soundPack.play('error', Number(settings.soundVolume))}
                      className="px-2.5 py-1 text-[11px] font-bold bg-white border rounded hover:bg-slate-100 flex items-center gap-1"
                    >
                      <Play className="w-3 h-3 text-rose-600" />
                      <span>{copy('Alert', 'انتباہ')}</span>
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
                  <span>{copy('Automated Backups & Disaster Recovery', 'خودکار بیک اپ اور ہنگامی بحالی')}</span>
                </h3>
                <p className="text-xs text-slate-500">{copy('Atomic SQLite online snapshots with automated safety copies on every restore', 'چلتے ہوئے SQLite ڈیٹابیس کی محفوظ نقل؛ ہر بحالی سے پہلے خودکار حفاظتی بیک اپ۔')}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportFullZip}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm"
                >
                  <FileArchive className="w-3.5 h-3.5" />
                  <span>{copy('Full Package ZIP (DB + Files)', 'مکمل ZIP پیکج (ڈیٹابیس اور فائلیں)')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCreateBackup}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{copy('Backup Now', 'ابھی بیک اپ بنائیں')}</span>
                </button>
              </div>
            </div>

            {/* Backup Schedule Configuration */}
            <div className="grid grid-cols-2 gap-4 p-4 bg-emerald-50/50 rounded-xl border border-emerald-200">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Automated Schedule Trigger', 'بیک اپ کا خودکار شیڈول')}</label>
                <select
                  value={settings.backupSchedule}
                  onChange={(e) => setSettings({ ...settings, backupSchedule: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                >
                  <option value="on_close">{copy('On Application Close (Recommended)', 'ایپ بند کرتے وقت (تجویز کردہ)')}</option>
                  <option value="daily">{copy('Daily at Store Closing (10:00 PM)', 'روزانہ دکان بند ہوتے وقت (رات 10 بجے)')}</option>
                  <option value="interval_4h">{copy('Every 4 Hours During Operation', 'کام کے دوران ہر 4 گھنٹے بعد')}</option>
                  <option value="manual">{copy('Manual Only', 'صرف دستی بیک اپ')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {copy('Secondary USB / Network Target Path (Optional)', 'اضافی یو ایس بی / نیٹ ورک فولڈر کا پتا (اختیاری)')}
                </label>
                <input
                  dir="ltr"
                  type="text"
                  placeholder={copy('e.g. E:\\ZiaStore_Backups or \\\\NAS\\Backups', 'E:\\ZiaStore_Backups / \\\\NAS\\Backups')}
                  value={settings.backupCustomPath}
                  onChange={(e) => setSettings({ ...settings, backupCustomPath: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg font-mono"
                />
              </div>
            </div>

            {/* Backup History Table */}
            <div>
              <div className="text-xs font-bold text-slate-700 mb-2">{copy('Available Restorable Snapshots (', 'بحالی کے لیے دستیاب بیک اپ (')}{backupHistory.length})</div>
              {backupHistory.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs border border-dashed rounded-lg">
                  {copy('No automated backup snapshots recorded yet. Click "Backup Now" to create your first baseline snapshot.', 'ابھی کوئی خودکار بیک اپ نہیں ہے۔ پہلا بیک اپ بنانے کے لیے «ابھی بیک اپ بنائیں» دبائیں۔')}
                </div>
              ) : (
                <div className="border border-slate-200 rounded-lg overflow-hidden max-h-64 overflow-y-auto">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-slate-50 sticky top-0 text-slate-600 font-bold border-b">
                      <tr>
                        <th className="py-2 px-3">{copy('Date & Time', 'تاریخ اور وقت')}</th>
                        <th className="py-2 px-3">{copy('Trigger Type', 'بیک اپ بننے کی وجہ')}</th>
                        <th className="py-2 px-3">{copy('File Size', 'فائل کا حجم')}</th>
                        <th className="py-2 px-3">{copy('Snapshot File Path', 'بیک اپ فائل کا پتا')}</th>
                        <th className="py-2 px-3 text-end">{copy('Action', 'کارروائی')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {backupHistory.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-mono text-slate-600">
                            <bdi>{new Date(b.created_at).toLocaleString()}</bdi>
                          </td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 capitalize">
                              {ur ? backupTriggersUr[b.trigger_type] ?? b.trigger_type : b.trigger_type}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-600">
                            {b.file_size_bytes ? `${Math.round(b.file_size_bytes / 1024)} KB` : copy('N/A', 'دستیاب نہیں')}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-500 text-[11px] truncate max-w-xs">
                            <bdi dir="ltr">{b.backup_path}</bdi>
                          </td>
                          <td className="py-2 px-3 text-end">
                            <button
                              type="button"
                              onClick={() => handleRestoreBackup(b.backup_path)}
                              className="px-2.5 py-1 text-[11px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded transition"
                            >
                              {copy('Restore', 'بحال کریں')}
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
              <span>{copy('Database Health Metrics & SQLite Maintenance', 'ڈیٹابیس کی صحت اور SQLite کی دیکھ بھال')}</span>
            </h3>

            {/* Metrics Cards */}
            <div className="grid grid-cols-4 gap-3">
              <div className="p-3 bg-slate-50 border rounded-lg">
                <div className="text-[11px] text-slate-500 font-semibold">{copy('Database File Size', 'ڈیٹابیس فائل کا حجم')}</div>
                <div className="text-base font-extrabold text-slate-800 font-mono mt-0.5">
                  {diagnostics ? `${(diagnostics.dbSizeBytes / (1024 * 1024)).toFixed(2)} MB` : '1.05 MB'}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border rounded-lg">
                <div className="text-[11px] text-slate-500 font-semibold">{copy('WAL Log Size', 'WAL لاگ کا حجم')}</div>
                <div className="text-base font-extrabold text-slate-800 font-mono mt-0.5">
                  {diagnostics ? `${Math.round(diagnostics.walSizeBytes / 1024)} KB` : '64 KB'}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border rounded-lg">
                <div className="text-[11px] text-slate-500 font-semibold">{copy('PRAGMA Status', 'PRAGMA جانچ کی حالت')}</div>
                <div className="text-base font-extrabold text-emerald-600 font-mono mt-0.5">
                  {ur ? (diagnostics?.integrityStatus && diagnostics.integrityStatus !== 'ok' ? 'خرابی' : 'درست') : diagnostics?.integrityStatus || 'OK'}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border rounded-lg">
                <div className="text-[11px] text-slate-500 font-semibold">{copy('Page Size / Count', 'صفحے کا حجم / تعداد')}</div>
                <div className="text-base font-extrabold text-slate-800 font-mono mt-0.5">
                  {diagnostics ? `${diagnostics.pageSizeBytes} B / ${diagnostics.pageCount}` : '4096 B / 256'}
                </div>
              </div>
            </div>

            {/* Entity Counts Table */}
            {diagnostics?.tableCounts && (
              <div className="border rounded-lg p-3 bg-white">
                <div className="text-xs font-bold text-slate-700 mb-2">{copy('Record Counts by Entity', 'ہر قسم کے ریکارڈز کی تعداد')}</div>
                <div className="grid grid-cols-5 gap-2 text-xs">
                  {Object.entries(diagnostics.tableCounts).map(([tbl, count]) => (
                    <div key={tbl} className="p-2 bg-slate-50 rounded border text-center">
                      <div className="text-slate-500 uppercase text-[10px] font-bold">{ur ? entityLabelsUr[tbl] ?? tbl : tbl.replace(/_/g, ' ')}</div>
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
                <span>{copy('Run PRAGMA Integrity Check', 'PRAGMA سے ڈیٹابیس کی جانچ کریں')}</span>
              </button>

              <button
                type="button"
                onClick={handleVacuum}
                disabled={isRunningMaintenance}
                className="flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-lg text-xs transition"
              >
                <HardDrive className="w-4 h-4 text-blue-600" />
                <span>{copy('Run VACUUM (Compact DB)', 'VACUUM چلائیں (ڈیٹابیس کا حجم کم کریں)')}</span>
              </button>

              <button
                type="button"
                onClick={handleReindex}
                disabled={isRunningMaintenance}
                className="flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-lg text-xs transition"
              >
                <RefreshCw className="w-4 h-4 text-purple-600" />
                <span>{copy('Run REINDEX (Rebuild Search)', 'REINDEX چلائیں (تلاش کے اشاریے دوبارہ بنائیں)')}</span>
              </button>
            </div>

            <div className="pt-3 border-t flex justify-end">
              <button
                type="button"
                onClick={handleReSeedDemo}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{copy('Re-Seed Initial Demo Catalog', 'ابتدائی نمونہ ڈیٹا دوبارہ بحال کریں')}</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 8: Old-Software Import Wizard */}
        {activeTab === 'import' && (
          <div className="max-w-3xl space-y-4">
            <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2 border-b pb-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>{copy('Old-Software Data Migration Wizard', 'پرانے سافٹ ویئر سے ڈیٹا درآمد کریں')}</span>
            </h3>

            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-700">{copy('Import Entity Target:', 'درآمد کے لیے ڈیٹا کی قسم:')}</label>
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
                  {copy('Products Catalog (SKU, Name, Cost, Price, Stock)', 'مصنوعات کی فہرست (SKU، نام، لاگت، قیمت اور اسٹاک)')}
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
                  {copy('Customers & Udhar Opening Balances', 'گاہک اور ادھار کے ابتدائی بقایاجات')}
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">{copy('Paste CSV Text Data', 'CSV متن چسپاں کریں')}</label>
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
                  {copy('Load Sample CSV Template', 'نمونہ CSV ٹیمپلیٹ لوڈ کریں')}
                </button>
              </div>
              <textarea
                dir="ltr"
                rows={6}
                value={csvRawText}
                onChange={(e) => setCsvRawText(e.target.value)}
                placeholder={copy('Paste CSV rows here with header row...', 'عنوانی قطار سمیت CSV کی قطاریں یہاں چسپاں کریں…')}
                className="w-full px-3 py-2 text-xs font-mono border rounded-lg"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleParseCsv}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg transition"
              >
                {copy('Parse & Validate CSV', 'CSV پڑھیں اور جانچیں')}
              </button>

              {parsedImportRows.length > 0 && (
                <button
                  type="button"
                  onClick={handleExecuteImport}
                  disabled={isImporting}
                  className="flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-lg shadow-sm transition"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isImporting ? copy('Importing Batch...', 'ریکارڈز درآمد ہو رہے ہیں…') : copy(`Import ${parsedImportRows.length} Rows Into Database`, `${parsedImportRows.length} قطاریں ڈیٹابیس میں درآمد کریں`)}</span>
                </button>
              )}
            </div>

            {/* Parsed Preview Table */}
            {parsedImportRows.length > 0 && (
              <div className="mt-4 border rounded-lg overflow-hidden">
                <div className="bg-slate-50 p-2 text-xs font-bold text-slate-700 border-b">
                  {copy('Preview of Parsed Records (', 'پڑھے گئے ریکارڈز کا پیش منظر (')}{parsedImportRows.length})
                </div>
                <div className="max-h-48 overflow-y-auto">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-slate-100 text-slate-600 font-semibold border-b">
                      <tr>
                        {Object.keys(parsedImportRows[0]).map((key) => (
                          <th key={key} className="py-1.5 px-2 uppercase text-[10px]">
                            {ur ? importHeadersUr[key] ?? key : key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      {parsedImportRows.slice(0, 10).map((r, idx) => (
                        <tr key={idx}>
                          {Object.values(r).map((val: any, cIdx) => (
                            <td key={cIdx} className="py-1.5 px-2">
                              <bdi>{String(val)}</bdi>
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
              <span>{copy('Local Area Network Multi-Terminal Tills', 'مقامی نیٹ ورک پر متعدد کیشیئر ٹرمینلز')}</span>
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
                    {copy('Enable Multi-Terminal Station Synchronization', 'متعدد اسٹیشنز کا ڈیٹا ہم وقت کریں')}
                  </div>
                  <div className="text-[11px] text-blue-800 mt-0.5 leading-relaxed">
                    {copy('Allows secondary cashier stations in the same shop/LAN to connect to this machine\'s SQLite database via internal WebSocket / REST sync.', 'اسی دکان یا نیٹ ورک کے دوسرے کیشیئر اسٹیشن WebSocket / REST کے ذریعے اس کمپیوٹر کے SQLite ڈیٹابیس سے منسلک ہو سکتے ہیں۔')}
                  </div>
                </div>
              </label>
            </div>

            {settings.lanMultiTerminalEnabled === '1' && (
              <div className="grid grid-cols-2 gap-4 p-4 border rounded-xl">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{copy('Station Role', 'اسٹیشن کا کردار')}</label>
                  <select
                    value={settings.lanStationRole}
                    onChange={(e) => setSettings({ ...settings, lanStationRole: e.target.value })}
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                  >
                    <option value="server">{copy('Primary Host (Master Database Station)', 'مرکزی میزبان (بنیادی ڈیٹابیس اسٹیشن)')}</option>
                    <option value="client">{copy('Satellite Till (Connects to Host IP)', 'ثانوی کیش کاؤنٹر (میزبان کے آئی پی سے منسلک)')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{copy('LAN Service Port', 'مقامی نیٹ ورک سروس کی پورٹ')}</label>
                  <input
                    dir="ltr"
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
                    <span>{copy('Supabase Cloud Sync (Offline-First PostgreSQL)', 'Supabase کلاؤڈ سنک (آف لائن کو ترجیح دینے والا PostgreSQL)')}</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {copy('SQLite runs locally 100% offline. Configure your Supabase Project URL and public Anon Key to sync queued outbox events when online.', 'SQLite مکمل آف لائن چلتا ہے۔ آن لائن ہونے پر زیر التوا ریکارڈز ہم وقت کرنے کے لیے Supabase پروجیکٹ کا URL اور عوامی Anon کلید درج کریں۔')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {copy('Supabase Project URL', 'Supabase پروجیکٹ کا URL')}
                  </label>
                  <input
                    dir="ltr"
                    type="text"
                    value={settings.supabaseUrl || ''}
                    onChange={(e) => setSettings({ ...settings, supabaseUrl: e.target.value })}
                    placeholder="https://your-project-ref.supabase.co"
                    className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {copy('Supabase Anon Public Key (Never use service_role)', 'Supabase کی عوامی Anon کلید (service_role استعمال نہ کریں)')}
                  </label>
                  <input
                    dir="ltr"
                    type="password"
                    value={settings.supabaseAnonKey || ''}
                    onChange={(e) => setSettings({ ...settings, supabaseAnonKey: e.target.value })}
                    placeholder="eyJhbGciOi..."
                    className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {copy('Branch ID', 'شاخ کا شناختی کوڈ')}
                  </label>
                  <input
                    dir="ltr"
                    type="text"
                    value={settings.branchId || 'BR-01'}
                    onChange={(e) => setSettings({ ...settings, branchId: e.target.value })}
                    placeholder="BR-01"
                    className="w-full px-3 py-2 text-xs font-mono border rounded-lg bg-white dark:bg-slate-900"
                  />
                </div>
                <div className="col-span-2 text-[11px] text-slate-600 dark:text-slate-400">
                  {copy('Apply ', 'اپنے Supabase پروجیکٹ پر ')}<code dir="ltr" className="font-mono font-bold">electron/sync/supabase_schema.sql</code>{copy(' to your Supabase project to enable ', ' لاگو کریں تاکہ ')}<code dir="ltr" className="font-mono">sync_events</code>{copy(' with Row Level Security (RLS).', ' قطار کی سطح کے تحفظ (RLS) کے ساتھ فعال ہو جائے۔')}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
