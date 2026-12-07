// src/features/scanners/AndroidScannerScreen.tsx — LAN Mobile Barcode Scanner Manager
// Pairs Android / iPhone cameras as wireless barcode scanners over local Wi-Fi
import React, { useState, useEffect, useCallback } from 'react';
import {
  Smartphone, Wifi, QrCode, Trash2, RefreshCw,
  CheckCircle2, XCircle, ShieldCheck, Zap, Copy, Globe,
  Signal, AlertTriangle, Plus, Radio, ExternalLink, Play,
  Settings2, Laptop, Check
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { useToast } from '../../shared/ui/Toast';
import { soundPack } from '../../shared/lib/soundPack';
import { useUiStore } from '../../shared/stores/uiStore';

const scannerUrdu: Record<string, string> = {
  'Server Status': 'سرور کی حالت', 'Active & Ready': 'فعال اور تیار', 'Standby / Stopped': 'منتظر / بند',
  'Wi-Fi IP Address': 'وائی فائی آئی پی پتہ', 'Done': 'مکمل', 'Change': 'تبدیل کریں',
  'Phones Connected': 'منسلک فون', 'Paired Devices': 'منسلک آلات',
  'Detected Network Adapters:': 'دستیاب نیٹ ورک اڈاپٹر:', 'Recommended': 'تجویز کردہ',
  'Custom IP Address:': 'اپنی مرضی کا آئی پی پتہ:', 'Apply IP': 'آئی پی لگائیں',
  'Ensure this matches the Wi-Fi IP of this computer.': 'یقینی بنائیں کہ یہ اس کمپیوٹر کے وائی فائی آئی پی سے ملتا ہے۔',
  'Wireless Phone Barcode Scanners': 'وائرلیس فون بارکوڈ اسکینر',
  'Zero Install • Browser Camera': 'بغیر تنصیب • براؤزر کیمرا',
  'Turn any Android or iPhone into a high-speed barcode scanner on Wi-Fi': 'کسی بھی اینڈرائیڈ یا آئی فون کو وائی فائی پر تیز رفتار بارکوڈ اسکینر بنائیں',
  'Refresh': 'تازہ کریں', 'Open Web App': 'ویب ایپ کھولیں', 'Scan QR Code': 'کیو آر کوڈ اسکین کریں',
  'Mobile Scanner Web App is Ready': 'موبائل اسکینر ویب ایپ تیار ہے',
  '(No mobile app download needed — works in mobile Chrome/Safari)': '(موبائل ایپ ڈاؤن لوڈ کی ضرورت نہیں — کروم/سفاری میں کام کرتا ہے)',
  'Copy Link': 'لنک نقل کریں', 'Show QR Code': 'کیو آر کوڈ دکھائیں',
  'Device Name': 'آلے کا نام', 'IP Address': 'آئی پی پتہ', 'Last Connected': 'آخری رابطہ',
  'Status': 'حالت', 'Action': 'عمل', 'Loading devices...': 'آلات لوڈ ہو رہے ہیں...',
  'No paired phones yet': 'ابھی کوئی فون منسلک نہیں',
  'Scan the QR code with your phone camera to pair instantly!': 'فوراً منسلک ہونے کے لیے فون کے کیمرے سے کیو آر کوڈ اسکین کریں!',
  'Open Pairing QR Code': 'منسلک کرنے کا کیو آر کوڈ کھولیں', 'Recent': 'حالیہ',
  'Revoked': 'رسائی منسوخ', 'Active': 'فعال', 'Revoke access': 'رسائی منسوخ کریں',
  'Live Scan Received': 'موصولہ لائیو اسکین', 'Real-time': 'براہ راست',
  'From:': 'بذریعہ:', 'Waiting for scan from phone camera...': 'فون کے کیمرے سے اسکین کا انتظار ہے...',
  'Instant Test Simulation': 'فوری آزمائشی اسکین', 'Verify connection': 'رابطہ جانچیں',
  'Test': 'جانچیں', 'Scan Feed': 'اسکین فہرست', 'events': 'واقعات',
  'No scans logged yet': 'ابھی کوئی اسکین درج نہیں',
  'How to Connect (4 Simple Steps)': 'منسلک ہونے کا طریقہ (چار آسان مراحل)',
  'Connect your phone to this Wi-Fi network': 'اپنا فون اسی وائی فائی نیٹ ورک سے جوڑیں',
  'Scan the QR code with phone camera': 'فون کے کیمرے سے کیو آر کوڈ اسکین کریں',
  'Tap "Start Camera" on your phone': 'فون پر "Start Camera" دبائیں',
  'Scanned products auto-add to POS cart!': 'اسکین شدہ مصنوعات خودکار طور پر POS کارٹ میں شامل ہوں گی!',
  'Scan to Connect Phone': 'فون منسلک کرنے کے لیے اسکین کریں',
  'Point phone camera at this QR code': 'فون کا کیمرا اس کیو آر کوڈ کی طرف کریں',
  'Or type directly in phone browser:': 'یا فون کے براؤزر میں براہ راست لکھیں:',
  'Copy URL': 'یو آر ایل نقل کریں', 'Device Nickname (Optional)': 'آلے کا نام (اختیاری)',
  'Important: Ensure your mobile phone is connected to the': 'اہم: یقینی بنائیں کہ آپ کا فون',
  'same Wi-Fi or mobile hotspot': 'اسی وائی فائی یا موبائل ہاٹ اسپاٹ',
  'as this PC.': 'سے منسلک ہو جس سے یہ کمپیوٹر منسلک ہے۔',
  'Test on this PC': 'اس کمپیوٹر پر جانچیں', 'Close': 'بند کریں',
  'Save Device Name': 'آلے کا نام محفوظ کریں',
  'Open this URL in phone browser': 'یہ یو آر ایل فون کے براؤزر میں کھولیں',
  'Scan with your phone camera (Google Lens / Camera App). Opens the wireless scanner web-app instantly.': 'فون کے کیمرے (گوگل لینز / کیمرا ایپ) سے اسکین کریں۔ وائرلیس اسکینر ویب ایپ فوراً کھل جائے گی۔',
  'Copied link to clipboard!': 'لنک کلپ بورڈ پر نقل ہو گیا!',
  'Device name is required': 'آلے کا نام ضروری ہے',
  'Failed to register device': 'آلہ رجسٹر نہیں ہو سکا',
  'Device access revoked': 'آلے کی رسائی منسوخ ہو گئی',
};

interface PairedDevice {
  id: string;
  name: string;
  ipAddress?: string;
  lastSeen?: string;
  revoked: boolean;
}

interface NetworkAdapter {
  name: string;
  ip: string;
  isRecommended: boolean;
  type: string;
}

interface ScannerStatus {
  running: boolean;
  port: number;
  localIp: string;
  connectedCount: number;
  allIps?: NetworkAdapter[];
}

function PairingQrDisplay({ url, tr }: { url: string; tr: (text: string) => string }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="w-52 h-52 bg-white rounded-2xl border-4 border-indigo-600 flex items-center justify-center shadow-xl p-3 relative group">
        {!imgError ? (
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(url)}&bgcolor=ffffff&color=0f172a&margin=1`}
            alt={tr('Scanner QR Code')}
            className="w-full h-full object-contain rounded-lg"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="text-center p-3 flex flex-col items-center justify-center">
            <span className="text-4xl mb-2">📱</span>
            <div className="text-[10px] font-mono break-all text-slate-800 font-bold bg-slate-100 p-2 rounded-lg">
              {url}
            </div>
            <div className="text-[10px] text-slate-500 mt-2">{tr('Open this URL in phone browser')}</div>
          </div>
        )}
      </div>
      <p className="text-[11px] text-slate-600 font-semibold text-center max-w-xs">
        {tr('Scan with your phone camera (Google Lens / Camera App). Opens the wireless scanner web-app instantly.')}
      </p>
    </div>
  );
}

export const AndroidScannerScreen: React.FC = () => {
  const { showToast } = useToast();
  const language = useUiStore(state => state.language);
  const tr = (text: string) => language === 'ur' ? scannerUrdu[text] || text : text;

  const [devices, setDevices] = useState<PairedDevice[]>([]);
  const [status, setStatus] = useState<ScannerStatus>({
    running: true,
    port: 8765,
    localIp: '192.168.43.23',
    connectedCount: 0,
    allIps: [],
  });
  const [selectedIp, setSelectedIp] = useState<string>('192.168.43.23');
  const [customIp, setCustomIp] = useState<string>('');
  const [isEditingIp, setIsEditingIp] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showPairingModal, setShowPairingModal] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState('');
  const [lastScan, setLastScan] = useState<{ barcode: string; deviceId: string; time: string } | null>(null);
  const [scanLog, setScanLog] = useState<Array<{ barcode: string; deviceId: string; time: string }>>([]);
  const [testBarcode, setTestBarcode] = useState('0401');

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await appApi.devices.getAll();
    if (res.ok && res.data) {
      setDevices(res.data.devices || []);
      const newStatus = res.data.status || status;
      setStatus(newStatus);
      if (newStatus.localIp && !selectedIp) {
        setSelectedIp(newStatus.localIp);
      } else if (newStatus.localIp && selectedIp === '192.168.1.100') {
        setSelectedIp(newStatus.localIp);
      }
    }
    setLoading(false);
  }, [selectedIp, status]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 4000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Synchronize IP when status loads
  useEffect(() => {
    if (status.localIp && status.localIp !== '127.0.0.1' && status.localIp !== '192.168.1.x') {
      setSelectedIp(status.localIp);
    }
  }, [status.localIp]);

  // Listen for real-time scan events from mobile
  useEffect(() => {
    const handleScan = (barcode: string, deviceId: string) => {
      const entry = { barcode, deviceId, time: new Date().toLocaleTimeString() };
      setLastScan(entry);
      setScanLog((prev) => [entry, ...prev.slice(0, 49)]);
      soundPack.playScanSuccess();
      showToast(language === 'ur' ? `اسکین ہوا: ${barcode} (بذریعہ ${deviceId})` : `Scanned: ${barcode} (from ${deviceId})`, 'success');
    };

    // 1. Electron IPC listener
    let cleanupIpc: (() => void) | undefined;
    if ((window as any).api?.scanner?.onScan) {
      cleanupIpc = (window as any).api.scanner.onScan(handleScan);
    }

    // 2. CustomEvent listener
    const customListener = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.barcode) {
        handleScan(detail.barcode, detail.deviceId || 'Mobile');
      }
    };
    window.addEventListener('mobile-barcode-scan', customListener);

    return () => {
      if (cleanupIpc) cleanupIpc();
      window.removeEventListener('mobile-barcode-scan', customListener);
    };
  }, [showToast, language]);

  const activeIp = customIp.trim() || selectedIp || status.localIp || '192.168.43.23';
  const pairingUrl = `http://${activeIp}:${status.port || 8765}/scanner`;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      showToast(tr('Copied link to clipboard!'), 'success');
    });
  };

  const handleRegisterDevice = async () => {
    if (!newDeviceName.trim()) {
      showToast(tr('Device name is required'), 'error');
      return;
    }
    const deviceId = `phone_${Date.now()}`;
    const token = Math.random().toString(36).slice(2, 10).toUpperCase();
    const res = await appApi.devices.register(deviceId, newDeviceName.trim(), token);
    if (res.ok) {
      showToast(language === 'ur' ? `آلہ "${newDeviceName}" رجسٹر ہو گیا!` : `Device "${newDeviceName}" registered!`, 'success');
      soundPack.playScanSuccess();
      setNewDeviceName('');
      setShowPairingModal(false);
      loadData();
    } else {
      showToast(res.error || tr('Failed to register device'), 'error');
    }
  };

  const handleRevoke = async (deviceId: string) => {
    const res = await appApi.devices.revoke(deviceId);
    if (res.ok) {
      showToast(tr('Device access revoked'), 'success');
      loadData();
    }
  };

  const handleSimulateTestScan = async () => {
    await appApi.devices.simulateScan(testBarcode);
    soundPack.playScanSuccess();
    showToast(language === 'ur' ? `آزمائشی اسکین بھیج دیا: ${testBarcode}` : `Test scan sent: ${testBarcode}`, 'success');
  };

  return (
    <div lang={language} dir={language === 'ur' ? 'rtl' : 'ltr'} className="flex-1 flex flex-col bg-[#F3F6FB] overflow-hidden p-4 gap-3 select-none">
      {/* ── TOP METRICS ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center ${
              status.running ? 'bg-emerald-50 text-emerald-600 shadow-xs' : 'bg-amber-50 text-amber-600'
            }`}
          >
            <Radio className={`w-5 h-5 ${status.running ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{tr('Server Status')}</div>
            <div className={`text-sm font-black flex items-center gap-1.5 ${status.running ? 'text-emerald-600' : 'text-amber-600'}`}>
              <span className="w-2 h-2 rounded-full bg-current"></span>
              {tr(status.running ? 'Active & Ready' : 'Standby / Stopped')}
            </div>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-xs">
            <Globe className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
              <span>{tr('Wi-Fi IP Address')}</span>
              <button
                onClick={() => setIsEditingIp(!isEditingIp)}
                className="text-[10px] text-blue-600 hover:underline font-bold"
              >
                {tr(isEditingIp ? 'Done' : 'Change')}
              </button>
            </div>
            <div dir="ltr" className="text-sm font-black text-blue-700 font-mono truncate">{activeIp}</div>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
            <Signal className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{tr('Phones Connected')}</div>
            <div className="text-2xl font-black text-indigo-700">{status.connectedCount}</div>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shadow-xs">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{tr('Paired Devices')}</div>
            <div className="text-2xl font-black text-amber-700">{devices.filter((d) => !d.revoked).length}</div>
          </div>
        </div>
      </div>

      {/* Network adapter selector row (if multiple interfaces detected) */}
      {status.allIps && status.allIps.length > 1 && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2 flex items-center gap-3 text-xs shrink-0">
          <span className="font-bold text-slate-600 flex items-center gap-1.5 shrink-0">
            <Laptop className="w-3.5 h-3.5 text-indigo-600" />
            {tr('Detected Network Adapters:')}
          </span>
          <div className="flex items-center gap-2 overflow-x-auto py-1">
            {status.allIps.map((adapter) => (
              <button
                key={adapter.ip}
                onClick={() => { setSelectedIp(adapter.ip); setCustomIp(''); }}
                className={`px-3 py-1 rounded-lg font-mono text-[11px] font-bold transition flex items-center gap-1.5 ${
                  activeIp === adapter.ip
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{adapter.name}: {adapter.ip}</span>
                {adapter.isRecommended && (
                  <span className={`px-1.5 py-0.2 rounded text-[9px] uppercase font-sans ${activeIp === adapter.ip ? 'bg-indigo-700 text-indigo-100' : 'bg-emerald-100 text-emerald-800'}`}>
                    {tr('Recommended')}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* IP manual editor popover */}
      {isEditingIp && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center gap-3 text-xs shrink-0">
          <span className="font-bold text-blue-900">{tr('Custom IP Address:')}</span>
          <input
            type="text"
            value={customIp}
            onChange={(e) => setCustomIp(e.target.value)}
            placeholder="e.g. 192.168.43.23"
            className="border border-blue-300 rounded-lg px-2.5 py-1 text-xs font-mono font-bold bg-white text-slate-800 w-48"
          />
          <button
            onClick={() => setIsEditingIp(false)}
            className="px-3 py-1 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700"
          >
            {tr('Apply IP')}
          </button>
          <span className="text-[11px] text-blue-700">{tr('Ensure this matches the Wi-Fi IP of this computer.')}</span>
        </div>
      )}

      {/* ── MAIN CONTENT ──────────────────────────────────────────────────── */}
      <div className="flex-1 flex gap-3 min-h-0">
        {/* Left: Device List */}
        <div className="flex-1 flex flex-col gap-3 min-h-0">
          {/* Quick Connect & Action Toolbar */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between shrink-0">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <span>{tr('Wireless Phone Barcode Scanners')}</span>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                  {tr('Zero Install • Browser Camera')}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {tr('Turn any Android or iPhone into a high-speed barcode scanner on Wi-Fi')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadData}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {tr('Refresh')}
              </button>
              <button
                type="button"
                onClick={() => window.open(pairingUrl, '_blank')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition"
                title={language === 'ur' ? 'موبائل اسکینر کی جانچ کے لیے نئی ٹیب میں کھولیں' : 'Open mobile scanner app in a new browser tab to test'}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {tr('Open Web App')}
              </button>
              <button
                type="button"
                onClick={() => setShowPairingModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
              >
                <QrCode className="w-4 h-4" />
                {tr('Scan QR Code')}
              </button>
            </div>
          </div>

          {/* Connection URL & Instructions Banner */}
          <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between gap-4 shrink-0 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <span>{tr('Mobile Scanner Web App is Ready')}</span>
                  <span className="text-[11px] font-normal text-slate-500">
                    {tr('(No mobile app download needed — works in mobile Chrome/Safari)')}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span dir="ltr" className="text-xs font-mono font-bold text-emerald-800 bg-white px-2.5 py-1 rounded-lg border border-emerald-200 shadow-2xs truncate">
                    <bdi dir="ltr">{pairingUrl}</bdi>
                  </span>
                  <button
                    onClick={() => copyToClipboard(pairingUrl)}
                    className="p-1.5 bg-white hover:bg-emerald-100 border border-emerald-200 rounded-lg transition text-emerald-800"
                    title={tr('Copy Link')}
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setShowPairingModal(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition"
              >
                <QrCode className="w-4 h-4" />
                {tr('Show QR Code')}
              </button>
            </div>
          </div>

          {/* Devices Table */}
          <div className="flex-1 bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden flex flex-col min-h-0">
            <div className="bg-[#DCE3F7] border-b border-slate-300 grid grid-cols-12 px-4 py-2.5 text-[11px] font-bold text-slate-800 tracking-wider uppercase shrink-0">
              <div className="col-span-4">{tr('Device Name')}</div>
              <div className="col-span-3">{tr('IP Address')}</div>
              <div className="col-span-3">{tr('Last Connected')}</div>
              <div className="col-span-1 text-center">{tr('Status')}</div>
              <div className="col-span-1 text-center">{tr('Action')}</div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {loading ? (
                <div className="py-12 text-center text-slate-500 text-xs font-medium">{tr('Loading devices...')}</div>
              ) : devices.length === 0 ? (
                <div className="py-16 text-center">
                  <Smartphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <div className="text-sm font-bold text-slate-600">{tr('No paired phones yet')}</div>
                  <div className="text-xs text-slate-400 mt-1">{tr('Scan the QR code with your phone camera to pair instantly!')}</div>
                  <button
                    onClick={() => setShowPairingModal(true)}
                    className="mt-3 px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-1.5"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    {tr('Open Pairing QR Code')}
                  </button>
                </div>
              ) : (
                devices.map((device) => (
                  <div
                    key={device.id}
                    className={`grid grid-cols-12 px-4 py-3 items-center text-xs font-medium ${
                      device.revoked ? 'opacity-50 bg-slate-50' : 'hover:bg-blue-50/40 transition'
                    }`}
                  >
                    <div className="col-span-4 flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                          device.revoked ? 'bg-slate-200' : 'bg-indigo-100'
                        }`}
                      >
                        <Smartphone
                          className={`w-4 h-4 ${device.revoked ? 'text-slate-400' : 'text-indigo-600'}`}
                        />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">{device.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{device.id}</div>
                      </div>
                    </div>
                    <div className="col-span-3 font-mono text-slate-600">{device.ipAddress || 'LAN Wireless'}</div>
                    <div className="col-span-3 text-slate-500">
                      {device.lastSeen ? <bdi dir="ltr">{new Date(device.lastSeen).toLocaleString()}</bdi> : tr('Recent')}
                    </div>
                    <div className="col-span-1 flex items-center justify-center">
                      {device.revoked ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[10px] font-bold">
                          {tr('Revoked')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-[10px] font-bold">
                          {tr('Active')}
                        </span>
                      )}
                    </div>
                    <div className="col-span-1 flex justify-center">
                      {!device.revoked && (
                        <button
                          onClick={() => handleRevoke(device.id)}
                          className="p-1.5 hover:bg-rose-100 text-rose-600 rounded-lg transition"
                          title={tr('Revoke access')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Scan Log + Live Simulator */}
        <div className="w-80 flex flex-col gap-3 shrink-0">
          {/* Last Scan Received */}
          <div
            className={`bg-white border rounded-xl p-4 shrink-0 transition-all ${
              lastScan
                ? 'border-emerald-400 shadow-md shadow-emerald-100 bg-emerald-50/20'
                : 'border-slate-200'
            }`}
          >
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                {tr('Live Scan Received')}
              </span>
              {lastScan && (
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full">
                  {tr('Real-time')}
                </span>
              )}
            </div>
            {lastScan ? (
              <div>
                <div className="text-xl font-black font-mono text-emerald-700 break-all">{lastScan.barcode}</div>
                <div className="text-[10px] text-slate-500 mt-1 flex items-center justify-between">
                  <span>From: {lastScan.deviceId}</span>
                  <span>{lastScan.time}</span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 font-medium py-3 text-center">
                {tr('Waiting for scan from phone camera...')}
              </div>
            )}
          </div>

          {/* Test Scanner Simulation */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 shrink-0">
            <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>{tr('Instant Test Simulation')}</span>
              <span className="text-[10px] text-slate-400 font-normal">{tr('Verify connection')}</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={testBarcode}
                onChange={(e) => setTestBarcode(e.target.value)}
                placeholder={language === 'ur' ? 'بارکوڈ مثلاً 0401' : 'Barcode e.g. 0401'}
                dir="ltr" className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-mono font-bold"
              />
              <button
                onClick={handleSimulateTestScan}
                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-xs"
              >
                <Play className="w-3 h-3 fill-current" />
                {tr('Test')}
              </button>
            </div>
            <div className="flex gap-1.5 mt-2">
              <button
                onClick={() => { setTestBarcode('0401'); }}
                className="text-[10px] font-mono bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded text-slate-700"
              >
                0401 (Western 9)
              </button>
              <button
                onClick={() => { setTestBarcode('1001'); }}
                className="text-[10px] font-mono bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded text-slate-700"
              >
                1001 (Pepsi)
              </button>
            </div>
          </div>

          {/* Scan Log History */}
          <div className="flex-1 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col min-h-0">
            <div className="px-3 py-2 border-b border-slate-100 text-[11px] font-bold text-slate-700 uppercase tracking-wider flex justify-between items-center">
              <span>{tr('Scan Feed')}</span>
              <span className="text-[10px] font-normal text-slate-400"><bdi dir="ltr">{scanLog.length}</bdi> {tr('events')}</span>
            </div>
            <div className="flex-1 overflow-y-auto">
              {scanLog.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">{tr('No scans logged yet')}</div>
              ) : (
                scanLog.map((entry, i) => (
                  <div key={i} className="px-3 py-2 border-b border-slate-50 hover:bg-slate-50 transition flex justify-between items-center">
                    <div>
                      <div className="text-xs font-bold font-mono text-slate-800">{entry.barcode}</div>
                      <div className="text-[9px] text-slate-400">{entry.deviceId}</div>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">{entry.time}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Setup Instructions */}
          <div className="bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-200 rounded-xl p-3.5 shrink-0">
            <div className="text-xs font-bold text-indigo-900 mb-2 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              {tr('How to Connect (4 Simple Steps)')}
            </div>
            <ol className="text-[11px] text-indigo-900 space-y-1.5 list-none font-medium">
              <li className="flex gap-2">
                <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">1</span>
                <span>{tr('Connect your phone to this Wi-Fi network')}</span>
              </li>
              <li className="flex gap-2">
                <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">2</span>
                <span>{tr('Scan the QR code with phone camera')}</span>
              </li>
              <li className="flex gap-2">
                <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">3</span>
                <span>{tr('Tap "Start Camera" on your phone')}</span>
              </li>
              <li className="flex gap-2">
                <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">4</span>
                <span>{tr('Scanned products auto-add to POS cart!')}</span>
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* ── PAIRING MODAL ─────────────────────────────────────────────────── */}
      {showPairingModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-600 to-blue-600 px-6 py-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black">{tr('Scan to Connect Phone')}</h3>
                  <p className="text-indigo-200 text-xs mt-0.5">{tr('Point phone camera at this QR code')}</p>
                </div>
                <button
                  onClick={() => setShowPairingModal(false)}
                  className="p-1.5 hover:bg-white/20 rounded-full transition"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {/* QR Code */}
              <div className="flex justify-center py-2">
                <PairingQrDisplay url={pairingUrl} tr={tr} />
              </div>

              {/* Direct URL */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div className="text-[11px] font-bold text-slate-500 mb-1">{tr('Or type directly in phone browser:')}</div>
                <div className="flex items-center gap-2">
                  <span dir="ltr" className="font-mono text-xs font-bold text-indigo-700 flex-1 break-all bg-white p-2 rounded-lg border border-slate-200">
                    {pairingUrl}
                  </span>
                  <button
                    onClick={() => copyToClipboard(pairingUrl)}
                    className="p-2 hover:bg-indigo-100 rounded-lg transition text-indigo-600"
                    title={tr('Copy URL')}
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Device Nickname Option */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {tr('Device Nickname (Optional)')}
                </label>
                <input
                  type="text"
                  value={newDeviceName}
                  onChange={(e) => setNewDeviceName(e.target.value)}
                  placeholder={language === 'ur' ? 'مثلاً کاؤنٹر 1 Samsung / Infinix' : 'e.g. Counter 1 Samsung / Infinix'}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Wi-Fi note */}
              <div className="flex items-start gap-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                <Wifi className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  {tr('Important: Ensure your mobile phone is connected to the')} <strong>{tr('same Wi-Fi or mobile hotspot')}</strong> {tr('as this PC.')}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-between items-center pt-2 border-t">
                <button
                  onClick={() => window.open(pairingUrl, '_blank')}
                  className="text-xs text-indigo-600 hover:underline font-bold flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {tr('Test on this PC')}
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowPairingModal(false)}
                    className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    {tr('Close')}
                  </button>
                  {newDeviceName.trim() && (
                    <button
                      onClick={handleRegisterDevice}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition"
                    >
                      {tr('Save Device Name')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
