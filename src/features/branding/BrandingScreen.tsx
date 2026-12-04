// src/features/branding/BrandingScreen.tsx - Brand, Logo & Splash Configuration Screen
import React, { useState, useEffect } from 'react';
import { Palette, Sparkles, Image, Check, RefreshCw, Upload, Eye, Monitor, FileText, Smartphone, Trash2 } from 'lucide-react';
import { api } from '../../shared/api';
import type { Branding } from '../../../shared/types';
import { ImageUploader } from '../../shared/ui/ImageUploader';
import { StoreLogo } from '../../shared/ui/StoreLogo';
import defaultLogo from '../../assets/logo.jpg';

export const BrandingScreen: React.FC = () => {
  const [branding, setBranding] = useState<Branding>({
    logoPath: defaultLogo,
    splashTagline: 'Fast. Offline. Resilient POS.',
    splashBg: '#0f172a',
    splashDuration: 2000,
    splashAnimation: 'fade',
  });
  const [saved, setSaved] = useState(false);
  const [previewTab, setPreviewTab] = useState<'header' | 'login' | 'receipt' | 'splash'>('header');

  useEffect(() => {
    async function load() {
      const res = await api.branding.get();
      if (res.ok && res.data) {
        setBranding({
          ...res.data,
          logoPath: res.data.logoPath || defaultLogo,
        });
      }
    }
    load();
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await api.branding.save(branding);
    window.dispatchEvent(new CustomEvent('branding-updated', { detail: branding }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleLogoUploaded = async (savedPath: string | null) => {
    const nextBranding = { ...branding, logoPath: savedPath || undefined };
    setBranding(nextBranding);
    await api.branding.save(nextBranding);
    window.dispatchEvent(new CustomEvent('branding-updated', { detail: nextBranding }));
  };

  const handleDeleteLogo = async () => {
    const nextBranding = { ...branding, logoPath: undefined };
    setBranding(nextBranding);
    await api.branding.save(nextBranding);
    window.dispatchEvent(new CustomEvent('branding-updated', { detail: nextBranding }));
  };

  const handleResetToDefault = async () => {
    const nextBranding = { ...branding, logoPath: defaultLogo };
    setBranding(nextBranding);
    await api.branding.save(nextBranding);
    window.dispatchEvent(new CustomEvent('branding-updated', { detail: nextBranding }));
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F3F6FB] overflow-hidden p-4">
      {/* Screen Header */}
      <div className="bg-white border border-slate-300 rounded-lg p-3 shadow-xs mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Palette className="w-5 h-5 text-indigo-600" />
          <div>
            <h1 className="text-base font-bold text-slate-800">Store Branding & Master Logo Management</h1>
            <p className="text-xs text-slate-500">Edit, replace, or delete store logo, receipts emblem, and splash screen</p>
          </div>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-12 gap-4 overflow-hidden">
        {/* Left Column: Form Settings */}
        <div className="col-span-12 lg:col-span-7 bg-white border border-slate-300 rounded-lg shadow-xs p-5 overflow-auto">
          <form onSubmit={handleSave} className="space-y-5">
            {/* Store Logo Management */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
              <h3 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2">
                <Image className="w-4 h-4 text-blue-600" />
                Store Master Logo
              </h3>
              <p className="text-xs text-slate-500 mb-3">
                Used universally across POS header, login screen, print receipts, and splash window.
              </p>

              <div className="flex items-start gap-4">
                <div className="w-28 h-28 bg-white border-2 border-dashed border-slate-300 rounded-full flex items-center justify-center p-1.5 relative overflow-hidden shadow-xs">
                  <StoreLogo size="lg" src={branding.logoPath} />
                </div>

                <div className="flex-1 space-y-3">
                  <ImageUploader
                    value={branding.logoPath}
                    onChange={(val) => {
                      handleLogoUploaded(val);
                    }}
                  />
                  <div className="flex items-center gap-3 pt-1 flex-wrap">
                    <button
                      type="button"
                      onClick={handleResetToDefault}
                      className="px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 flex items-center gap-1 transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Reset to Zia Store Logo
                    </button>
                    {branding.logoPath && (
                      <button
                        type="button"
                        onClick={handleDeleteLogo}
                        className="px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 flex items-center gap-1 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove Logo
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Splash & Tagline Settings */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Splash Screen Tagline
              </label>
              <input
                type="text"
                value={branding.splashTagline || ''}
                onChange={(e) => setBranding({ ...branding, splashTagline: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:border-blue-500 text-xs"
                placeholder="e.g. Fast. Offline. Resilient POS."
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Splash Background Color
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={branding.splashBg || '#0f172a'}
                    onChange={(e) => setBranding({ ...branding, splashBg: e.target.value })}
                    className="w-9 h-9 border border-slate-300 rounded cursor-pointer p-0"
                  />
                  <span className="font-mono text-xs text-slate-600">{branding.splashBg || '#0f172a'}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Splash Animation
                </label>
                <select
                  value={branding.splashAnimation || 'fade'}
                  onChange={(e) => setBranding({ ...branding, splashAnimation: e.target.value as any })}
                  className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:border-blue-500 text-xs"
                >
                  <option value="fade">Smooth Fade In</option>
                  <option value="zoom">Dynamic Zoom In</option>
                  <option value="none">Instant / None</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Splash Display Duration (ms)
              </label>
              <input
                type="number"
                step={200}
                min={500}
                max={5000}
                value={branding.splashDuration || 2000}
                onChange={(e) => setBranding({ ...branding, splashDuration: parseInt(e.target.value, 10) || 2000 })}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:border-blue-500 text-xs font-mono"
              />
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-5 rounded text-xs transition flex items-center gap-1.5 shadow-xs"
              >
                <Sparkles className="w-4 h-4" />
                Save Branding Configuration
              </button>
              {saved && (
                <span className="text-emerald-600 text-xs font-semibold flex items-center gap-1">
                  <Check className="w-4 h-4" /> Saved successfully
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Right Column: Live Multi-Placement Preview */}
        <div className="col-span-12 lg:col-span-5 bg-white border border-slate-300 rounded-lg shadow-xs p-5 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-indigo-600" />
              Live Logo Placement Previews
            </span>
          </div>

          {/* Placement Tabs */}
          <div className="flex gap-1 mb-3 bg-slate-100 p-1 rounded-lg">
            {[
              { id: 'header', label: 'Top Navbar', icon: Monitor },
              { id: 'login', label: 'Login Screen', icon: Smartphone },
              { id: 'receipt', label: 'Receipt', icon: FileText },
              { id: 'splash', label: 'Splash', icon: Sparkles },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPreviewTab(tab.id as any)}
                  className={`flex-1 py-1 text-[11px] font-bold rounded flex items-center justify-center gap-1 transition ${
                    previewTab === tab.id
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Preview Canvas */}
          <div className="flex-1 bg-slate-100 border border-slate-200 rounded-lg p-4 flex items-center justify-center overflow-auto">
            {previewTab === 'header' && (
              <div className="w-full bg-slate-900 p-2.5 rounded-lg shadow-md flex items-center justify-between text-white text-xs">
                <div className="flex items-center gap-2">
                  <StoreLogo size="xs" src={branding.logoPath} />
                  <div>
                    <span className="font-bold block text-white text-xs">Zia Store</span>
                    <span className="text-[10px] text-slate-400">Malakand</span>
                  </div>
                </div>
                <div className="text-[10px] bg-slate-800 px-2 py-1 rounded text-emerald-400 font-mono">
                  Online
                </div>
              </div>
            )}

            {previewTab === 'login' && (
              <div className="w-64 bg-slate-900 p-5 rounded-xl shadow-lg flex flex-col items-center text-center">
                <StoreLogo size="md" src={branding.logoPath} glow pulse className="mb-2" />
                <span className="text-white font-bold text-sm">Zia Store Malakand</span>
                <span className="text-slate-400 text-[10px] mt-0.5">Desktop Retail POS</span>
                <div className="w-full mt-4 bg-slate-800 py-1.5 rounded text-white text-xs font-mono">
                  ••••
                </div>
              </div>
            )}

            {previewTab === 'receipt' && (
              <div className="w-56 bg-white p-4 rounded shadow font-mono text-[11px] text-slate-800 border border-slate-300 text-center space-y-1">
                <StoreLogo size="sm" src={branding.logoPath} className="mx-auto mb-1 grayscale" />
                <div className="font-bold text-xs uppercase">ZIA STORE MALAKAND</div>
                <div className="text-[9px] text-slate-600">Main Bazaar, Malakand, KPK</div>
                <div className="text-[9px] text-slate-600">Tel: +92 300 1234567</div>
                <div className="border-t border-dashed border-slate-400 my-1 pt-1" />
                <div className="flex justify-between text-[10px]">
                  <span>Item</span>
                  <span>Total</span>
                </div>
                <div className="border-t border-dashed border-slate-400 my-1 pt-1" />
                <div className="font-bold text-xs">TOTAL: PKR 3,099</div>
              </div>
            )}

            {previewTab === 'splash' && (
              <div
                className="w-64 h-48 rounded-xl shadow-lg flex flex-col items-center justify-center p-4 text-center transition-all"
                style={{ backgroundColor: branding.splashBg || '#0f172a' }}
              >
                <StoreLogo size="md" src={branding.logoPath} glow pulse className="mb-2" />
                <span className="text-white font-bold text-xs">Zia Store Malakand</span>
                <span className="text-slate-400 text-[10px] mt-1">{branding.splashTagline || 'Welcome'}</span>
                <div className="w-32 bg-slate-700 h-1.5 rounded-full mt-3 overflow-hidden">
                  <div className="bg-blue-500 h-full w-2/3 animate-pulse" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
