// src/features/print/PrintManagerScreen.tsx — Thermal ESC/POS, Laser A4/A5, Drawer Kick & Customer Display
import React, { useState, useEffect } from 'react';
import {
  Printer,
  Settings,
  Receipt,
  CheckCircle,
  Sliders,
  DollarSign,
  Store,
  Layers,
  Monitor,
  Wifi,
  Usb,
  Radio,
  RefreshCw,
  QrCode,
  Globe,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { useToast } from '../../shared/ui/Toast';
import { StoreLogo } from '../../shared/ui/StoreLogo';

export const PrintManagerScreen: React.FC = () => {
  const { showToast } = useToast();

  const [paperFormat, setPaperFormat] = useState<'80mm' | '58mm' | 'A4' | 'A5'>('80mm');
  const [connectionType, setConnectionType] = useState<'usb' | 'network' | 'serial' | 'windows'>('usb');
  const [networkIp, setNetworkIp] = useState('192.168.1.100');
  const [networkPort, setNetworkPort] = useState('9100');
  const [storeName, setStoreName] = useState('ZIA STORE MALAKAND');
  const [address, setAddress] = useState('Main Bazaar, Malakand, KPK');
  const [phone, setPhone] = useState('+92 300 1234567');
  const [ntnStrn, setNtnStrn] = useState('NTN: 7654321-0 / STRN: 12-00-7654-321');
  const [footerText, setFooterText] = useState('Thank you for shopping with us! No return without receipt.');
  const [showQrCode, setShowQrCode] = useState(true);
  const [kickDrawer, setKickDrawer] = useState(true);
  const [silentPrint, setSilentPrint] = useState(false);
  const [bilingualUrdu, setBilingualUrdu] = useState(true);
  const [showDiscountLine, setShowDiscountLine] = useState(true);
  const [brandingLogo, setBrandingLogo] = useState<string>('./logo.jpg');

  // Customer Display State
  const [isCustomerDisplayActive, setIsCustomerDisplayActive] = useState(false);
  const [printersList, setPrintersList] = useState<any[]>([]);

  useEffect(() => {
    const init = async () => {
      try {
        const [brandRes, printRes] = await Promise.all([
          appApi.branding.get(),
          appApi.print.getPrinters(),
        ]);
        if (brandRes.ok && brandRes.data?.logo_path) setBrandingLogo(brandRes.data.logo_path);
        if (printRes.ok && printRes.data) setPrintersList(printRes.data);
      } catch {}
    };
    init();
  }, []);

  const handleTestPrint = async () => {
    try {
      showToast('Dispatching 80mm test print...', 'info');
      const res = await appApi.print.printThermalTest();
      if (res.ok && res.data?.success) {
        showToast('80mm thermal test receipt printed successfully!', 'success');
      } else {
        const errorMsg = res.data?.error || res.error || 'Test print failed';
        showToast(errorMsg, 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Thermal print error', 'error');
    }
  };

  const handleDrawerKick = async () => {
    try {
      const res = await appApi.print.drawerKick();
      if (res.ok) {
        showToast('Cash drawer kick pulse signal sent!', 'success');
      }
    } catch {
      showToast('Drawer kick command simulated', 'info');
    }
  };

  const handleToggleCustomerDisplay = async () => {
    try {
      const res = await appApi.print.toggleCustomerDisplay();
      if (res.ok && res.data) {
        setIsCustomerDisplayActive(res.data.isOpen);
        showToast(
          res.data.isOpen
            ? 'Customer display window opened on secondary screen'
            : 'Customer display window closed',
          'success'
        );
      }
    } catch {
      setIsCustomerDisplayActive(!isCustomerDisplayActive);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB]">
      {/* 1. TOP HEADER */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center font-bold">
            <Printer className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-800">Print Manager & Hardware Designer</h2>
            <p className="text-xs text-slate-500">Configure ESC/POS thermal printers (80mm/58mm), A4/A5 invoices, cash drawer, and customer display</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Customer display toggle */}
          <button
            onClick={handleToggleCustomerDisplay}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border transition ${
              isCustomerDisplayActive
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>{isCustomerDisplayActive ? 'Customer Display: ON' : 'Launch Customer Display'}</span>
          </button>

          {/* Drawer kick test */}
          <button
            onClick={handleDrawerKick}
            className="flex items-center gap-1.5 px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold rounded-lg transition"
            title="Send pulse to cash drawer"
          >
            <DollarSign className="w-4 h-4" />
            <span>Kick Drawer</span>
          </button>

          {/* Test print */}
          <button
            onClick={handleTestPrint}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
          >
            <Printer className="w-4 h-4" />
            <span>Test Print</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN 2-COLUMN DESIGNER & PREVIEW */}
      <div className="flex-1 grid grid-cols-12 gap-3 overflow-hidden">
        {/* Left Column: Configuration Controls */}
        <div className="col-span-7 bg-white p-5 rounded-xl border border-slate-200 shadow-sm overflow-y-auto space-y-4">
          {/* Format / Paper Width */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Print Document Format</label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: '80mm', label: '80mm Thermal' },
                { id: '58mm', label: '58mm Compact' },
                { id: 'A4',   label: 'A4 Full Laser' },
                { id: 'A5',   label: 'A5 Half Sheet' },
              ].map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setPaperFormat(fmt.id as any)}
                  className={`py-2 text-xs font-bold rounded-lg border transition ${
                    paperFormat === fmt.id
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Hardware Connection Mode */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Printer Interface & Port</label>
            <div className="grid grid-cols-4 gap-2 mb-2">
              {[
                { id: 'usb',     label: 'USB ESC/POS', icon: Usb },
                { id: 'network', label: 'Network (IP)', icon: Wifi },
                { id: 'serial',  label: 'Serial COM',   icon: Radio },
                { id: 'windows', label: 'Windows Spool',icon: Printer },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setConnectionType(mode.id as any)}
                  className={`py-2 text-xs font-semibold rounded-lg border flex items-center justify-center gap-1.5 transition ${
                    connectionType === mode.id
                      ? 'bg-indigo-600 text-white border-indigo-600 font-bold'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <mode.icon className="w-3.5 h-3.5" />
                  <span>{mode.label}</span>
                </button>
              ))}
            </div>

            {connectionType === 'network' && (
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-lg border">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Printer IP Address</label>
                  <input
                    type="text"
                    value={networkIp}
                    onChange={(e) => setNetworkIp(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Port (Default 9100)</label>
                  <input
                    type="text"
                    value={networkPort}
                    onChange={(e) => setNetworkPort(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border rounded"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Store Info & Branding */}
          <div className="space-y-2.5 pt-2 border-t">
            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">Receipt Template Customization</h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Store Heading / Trade Name</label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-bold border rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Store Address Line</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tax Registration (NTN / STRN)</label>
              <input
                type="text"
                value={ntnStrn}
                onChange={(e) => setNtnStrn(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Receipt Footer Disclaimer</label>
              <input
                type="text"
                value={footerText}
                onChange={(e) => setFooterText(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border rounded-lg"
              />
            </div>
          </div>

          {/* Toggles (QR, Bilingual, Drawer, Silent) */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t">
            <label className="flex items-center gap-2 p-2 bg-slate-50 border rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={showQrCode}
                onChange={(e) => setShowQrCode(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              <span className="text-xs font-bold text-slate-700">QR Code on Receipt</span>
            </label>

            <label className="flex items-center gap-2 p-2 bg-slate-50 border rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={bilingualUrdu}
                onChange={(e) => setBilingualUrdu(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              <span className="text-xs font-bold text-slate-700">Bilingual Urdu / English</span>
            </label>

            <label className="flex items-center gap-2 p-2 bg-slate-50 border rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={kickDrawer}
                onChange={(e) => setKickDrawer(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              <span className="text-xs font-bold text-slate-700">Auto-Kick Cash Drawer</span>
            </label>

            <label className="flex items-center gap-2 p-2 bg-slate-50 border rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={silentPrint}
                onChange={(e) => setSilentPrint(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              <span className="text-xs font-bold text-slate-700">Silent Print (No Prompt)</span>
            </label>

            <label className="flex items-center gap-2 p-2 bg-slate-50 border rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={showDiscountLine}
                onChange={(e) => setShowDiscountLine(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              <span className="text-xs font-bold text-slate-700">Highlight Discount / Savings</span>
            </label>
          </div>
        </div>

        {/* Right Column: Live Thermal / Laser Preview */}
        <div className="col-span-5 bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-sm flex flex-col items-center overflow-hidden">
          <div className="w-full flex items-center justify-between text-slate-300 text-xs font-bold pb-2 border-b border-slate-700 shrink-0">
            <span className="flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-cyan-400" />
              <span>Real-Time Receipt Preview ({paperFormat})</span>
            </span>
            <span className="text-[10px] font-mono text-slate-400">Scale 100%</span>
          </div>

          <div className="flex-1 w-full overflow-y-auto p-4 flex justify-center">
            {/* Thermal Tape Paper simulation */}
            <div
              className="bg-white text-slate-900 font-mono p-4 rounded shadow-2xl transition-all"
              style={{
                width: paperFormat === '58mm' ? '220px' : paperFormat === 'A4' ? '380px' : '280px',
                fontSize: paperFormat === '58mm' ? '10px' : '11px',
                lineHeight: '1.3',
              }}
            >
              {/* Logo & Header */}
              <div className="text-center border-b pb-2 mb-2">
                <StoreLogo size="md" className="mx-auto mb-1.5" />
                <div className="font-extrabold text-sm">{storeName}</div>
                {bilingualUrdu && <div className="text-[10px] text-slate-600 font-urdu">ضیاء اسٹور مالاکنڈ</div>}
                <div className="text-[9px] text-slate-500 mt-0.5">{address}</div>
                <div className="text-[9px] text-slate-500">Tel: {phone}</div>
                <div className="text-[8.5px] text-slate-400 mt-0.5">{ntnStrn}</div>
              </div>

              {/* Invoice Meta */}
              <div className="border-b pb-1.5 mb-1.5 text-[9.5px] space-y-0.5">
                <div className="flex justify-between">
                  <span>INV #: 001048</span>
                  <span>{new Date().toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cashier: Zia Admin</span>
                  <span>POS-01</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>Customer: Walk-in Cash</span>
                  <span>(CASH)</span>
                </div>
              </div>

              {/* Items Table */}
              <div className="border-b pb-1.5 mb-1.5">
                <div className="flex justify-between font-bold border-b pb-1 mb-1 text-[9px] uppercase">
                  <span>Item</span>
                  <span>Qty &times; Price</span>
                  <span>Total</span>
                </div>
                <div className="space-y-1 text-[9.5px]">
                  <div>
                    <div className="font-bold">Basmati Rice Super 5kg</div>
                    <div className="flex justify-between text-slate-500">
                      <span>1 &times; 1,500.00</span>
                      <span className="font-bold text-slate-900">1,500.00</span>
                    </div>
                  </div>
                  <div>
                    <div className="font-bold">Cooking Oil 5L Can</div>
                    <div className="flex justify-between text-slate-500">
                      <span>2 &times; 2,700.00</span>
                      <span className="font-bold text-slate-900">5,400.00</span>
                    </div>
                  </div>
                  <div>
                    <div className="font-bold">Premium Black Tea 950g</div>
                    <div className="flex justify-between text-slate-500">
                      <span>1 &times; 1,400.00</span>
                      <span className="font-bold text-slate-900">1,400.00</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Totals */}
              <div className="border-b pb-1.5 mb-1.5 space-y-1 text-[10px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>8,300.00</span>
                </div>
                {showDiscountLine && (
                  <div className="flex justify-between font-bold text-rose-700">
                    <span>Discount (Savings / رعایت):</span>
                    <span>-300.00</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Tax (0% Filer):</span>
                  <span>0.00</span>
                </div>
                <div className="flex justify-between text-xs font-extrabold pt-1 border-t text-slate-900">
                  <span>GRAND TOTAL:</span>
                  <span>PKR {showDiscountLine ? '8,000.00' : '8,300.00'}</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-800">
                  <span>Paid (Cash):</span>
                  <span>PKR {showDiscountLine ? '8,000.00' : '8,300.00'}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Balance Due:</span>
                  <span>0.00</span>
                </div>
              </div>

              {/* QR Code & Footer */}
              <div className="text-center pt-1 space-y-1">
                {showQrCode && (
                  <div className="w-16 h-16 mx-auto bg-slate-100 border border-slate-300 rounded p-1 flex items-center justify-center">
                    <QrCode className="w-12 h-12 text-slate-800" />
                  </div>
                )}
                <div className="text-[8.5px] text-slate-500">{footerText}</div>
                {bilingualUrdu && <div className="text-[8.5px] text-slate-500 font-urdu">خریداری کا شکریہ! رسید کے بغیر واپسی نہیں ہوگی</div>}
                <div className="text-[7.5px] text-slate-400 font-mono">Software by Zia Store &bull; Powered by Electron</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
