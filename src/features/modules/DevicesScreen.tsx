// src/features/modules/DevicesScreen.tsx — Android Phone Barcode Scanner Pairing & Permissions
import React, { useState } from 'react';
import {
  Smartphone,
  QrCode,
  Plus,
  Wifi,
  WifiOff,
  Trash2,
  ShieldCheck,
  Check,
  X,
  RefreshCw,
  ExternalLink,
  Lock,
} from 'lucide-react';
import {
  INITIAL_PAIRED_DEVICES,
  generatePairingSession,
  type PairedDevice,
  type PairingSession,
} from '../../shared/lib/devicePairing';
import { useToast } from '../../shared/ui/Toast';
import { soundPack } from '../../shared/lib/soundPack';

export const DevicesScreen: React.FC = () => {
  const { showToast } = useToast();
  const [devices, setDevices] = useState<PairedDevice[]>(INITIAL_PAIRED_DEVICES);
  const [activeSession, setActiveSession] = useState<PairingSession | null>(null);
  const [isPairModalOpen, setIsPairModalOpen] = useState(false);
  const [isServerActive, setIsServerActive] = useState(true);

  const handleStartPairing = () => {
    const session = generatePairingSession();
    setActiveSession(session);
    setIsPairModalOpen(true);
    soundPack.playTileClick();
  };

  const handleTogglePermission = (deviceId: string, permKey: 'scanToInvoice' | 'scanToStockTake' | 'productLookup') => {
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              permissions: {
                ...d.permissions,
                [permKey]: !d.permissions[permKey],
              },
            }
          : d
      )
    );
    showToast('Device permissions updated', 'info');
  };

  const handleRevokeDevice = (deviceId: string) => {
    if (confirm('Are you sure you want to revoke this phone scanner?')) {
      setDevices((prev) => prev.filter((d) => d.id !== deviceId));
      soundPack.playRemove();
      showToast('Device connection revoked', 'info');
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F3F6FB] overflow-hidden p-3 gap-3 select-none">
      {/* 1. TOP HEADER & LOCAL WEBSOCKET SERVER STATUS */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              Android Camera Barcode Scanner Devices
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                  isServerActive
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {isServerActive ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                {isServerActive ? 'Local Wi-Fi Server Active' : 'Offline / Disabled'}
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Turn any Android phone into a high-speed wireless laser scanner using its built-in camera. No app installation needed!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsServerActive(!isServerActive)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              isServerActive
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
            }`}
          >
            {isServerActive ? 'Stop Wi-Fi Server' : 'Start Server'}
          </button>

          <button
            type="button"
            onClick={handleStartPairing}
            className="flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-extrabold shadow-sm transition"
          >
            <QrCode className="w-4 h-4" />
            <span>Pair New Phone (QR Code)</span>
          </button>
        </div>
      </div>

      {/* 2. PAIRED PHONES LIST */}
      <div className="flex-1 bg-white border border-slate-200 rounded-xl shadow-2xs p-4 overflow-y-auto space-y-3">
        <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
          Connected Wireless Scanners ({devices.length})
        </h2>

        <div className="grid grid-cols-2 gap-4">
          {devices.map((device) => (
            <div
              key={device.id}
              className="p-4 border border-slate-200 rounded-2xl bg-slate-50/60 hover:border-teal-300 transition flex flex-col justify-between space-y-3"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center font-bold text-teal-700 shadow-2xs">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">{device.name}</h3>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      IP: {device.ipAddress} • Last scan: {device.lastSeen}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    device.isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {device.isOnline ? 'Online (LAN)' : 'Offline'}
                </span>
              </div>

              {/* Permission Toggles */}
              <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Scanner Permissions
                </span>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-semibold text-slate-700">Scan Directly to POS Billing</span>
                  <input
                    type="checkbox"
                    checked={device.permissions.scanToInvoice}
                    onChange={() => handleTogglePermission(device.id, 'scanToInvoice')}
                    className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-semibold text-slate-700">Scan to Stock Take / Counts</span>
                  <input
                    type="checkbox"
                    checked={device.permissions.scanToStockTake}
                    onChange={() => handleTogglePermission(device.id, 'scanToStockTake')}
                    className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-semibold text-slate-700">Product Price & Stock Lookup</span>
                  <input
                    type="checkbox"
                    checked={device.permissions.productLookup}
                    onChange={() => handleTogglePermission(device.id, 'productLookup')}
                    className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => handleRevokeDevice(device.id)}
                  className="px-3 py-1.5 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-bold transition flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Revoke Pairing
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. PAIRING QR CODE MODAL */}
      {isPairModalOpen && activeSession && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-300">
            <div className="bg-[#0f766e] px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-teal-200" />
                <h3 className="text-base font-extrabold">Pair Android Phone Scanner</h3>
              </div>
              <button
                onClick={() => setIsPairModalOpen(false)}
                className="p-1 hover:bg-white/20 rounded-full transition text-teal-100 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 text-center space-y-4">
              <p className="text-xs text-slate-600">
                1. Connect your Android phone to the <strong>same Wi-Fi network</strong>.<br />
                2. Open phone camera and scan the QR code below:
              </p>

              {/* QR Code Container Mock */}
              <div className="w-48 h-48 mx-auto p-3 bg-white border-2 border-slate-800 rounded-2xl flex flex-col items-center justify-center shadow-md">
                {/* SVG mock QR representation */}
                <div className="w-full h-full bg-slate-100 rounded-lg flex flex-col items-center justify-center p-2 relative">
                  <QrCode className="w-32 h-32 text-slate-900" />
                  <span className="text-[10px] font-mono font-bold text-teal-800 mt-1">
                    {activeSession.token}
                  </span>
                </div>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-[11px] font-mono text-slate-700 break-all select-all">
                URL: {activeSession.serverUrl}
              </div>

              <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <Lock className="w-3.5 h-3.5 text-teal-600" />
                <span>Pairing token expires in 15 minutes</span>
              </div>
            </div>

            <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  showToast('Phone paired successfully! Listening for live barcode scans.', 'success');
                  setIsPairModalOpen(false);
                }}
                className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
              >
                <Check className="w-4 h-4" />
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
