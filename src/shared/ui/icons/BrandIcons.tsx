// src/shared/ui/icons/BrandIcons.tsx
// Ultra-premium, production-ready, authentic application icons.
// Crafted in 48x48 vector format with real brand colors, smooth squircle badges,
// specular highlights, and crisp glyphs — identical in fidelity to official WhatsApp.
import React from 'react';

export interface IconProps {
  className?: string;
  size?: number;
  style?: React.CSSProperties;
}

/** 1. Official WhatsApp Brand Logo */
export const WhatsAppIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="WhatsApp"
    role="img"
  >
    <defs>
      <linearGradient id="wa-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#29E56C" />
        <stop offset="100%" stopColor="#1DA851" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#wa-grad)" />
    <path
      fill="#fff"
      d="M24 10C16.3 10 10 16.3 10 24c0 2.6.7 5.1 2 7.3L10 38l6.9-1.8c2.1 1.2 4.5 1.8 7.1 1.8 7.7 0 14-6.3 14-14s-6.3-14-14-14zm8.2 19.8c-.4.9-1.9 1.8-2.6 1.9-.7.1-1.6.2-2.6-.1-.6-.2-1.4-.5-2.4-1-4.2-2.1-6.9-6.3-7.1-6.6-.2-.3-1.6-2.1-1.6-4.1 0-1.9 1-2.9 1.4-3.3.4-.4.8-.5 1.1-.5h.8c.3 0 .6 0 .9.7.3.7 1.1 2.7 1.2 2.9.1.2.2.4.1.7-.1.2-.2.4-.4.6-.2.2-.4.4-.6.6-.2.2-.4.4-.2.8.2.4 1 1.7 2.1 2.7 1.5 1.3 2.7 1.7 3.1 1.9.4.2.6.2.8-.1.2-.3 1-1.2 1.3-1.6.3-.4.6-.3.9-.2.3.1 2.1 1 2.5 1.2.4.2.6.3.7.5.1.2.1 1.1-.3 2z"
    />
  </svg>
);

/** 2. Sales / POS Terminal App Icon */
export const SalesMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="POS Sales"
    role="img"
  >
    <defs>
      <linearGradient id="sales-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FF4B4B" />
        <stop offset="100%" stopColor="#C91818" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#sales-grad)" />
    <path
      fill="#fff"
      d="M13 14h3l3.6 14.4c.3 1.1 1.3 1.9 2.5 1.9h13.2c1.1 0 2.1-.7 2.4-1.8L40 18H18.2l-.7-3H13a1 1 0 1 0 0 2h1.5l3.8 15.3c-.9.5-1.5 1.5-1.5 2.7 0 1.7 1.3 3 3 3h16a1 1 0 1 0 0-2H21.2c-.6 0-1.1-.4-1.2-1l17.8-.1c.7 0 1.3-.4 1.5-1.1L42 16.5c.2-.7-.3-1.5-1-1.5H18.7l-.6-2.5C17.8 11.2 16.7 10.4 15.4 10.4H13a1 1 0 1 0 0 2zm8.5 23a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zm13 0a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"
    />
    <path fill="#FFE5E5" d="M26 19h10l-1.5 6h-7z" opacity="0.4" />
  </svg>
);

/** 3. Stock / Inventory App Icon */
export const StockMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Stock Inventory"
    role="img"
  >
    <defs>
      <linearGradient id="stock-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1E40AF" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#stock-grad)" />
    {/* 3D Box / Cargo Package */}
    <path fill="#fff" d="M24 10.5 11 17.5l13 7 13-7-13-7z" />
    <path fill="#E0EDFF" d="M11 20.3v13.2L23 40V26.8l-12-6.5z" />
    <path fill="#BAE6FD" d="m25 26.8V40l12-6.5V20.3l-12 6.5z" />
    <path fill="#93C5FD" d="m20 12.7 8 4.3-4 2.2-8-4.3 4-2.2z" />
  </svg>
);

/** 4. Purchase App Icon */
export const PurchaseMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Purchase"
    role="img"
  >
    <defs>
      <linearGradient id="pur-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#7C3AED" />
        <stop offset="100%" stopColor="#4338CA" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#pur-grad)" />
    {/* Shopping Bag with curved handle and tag */}
    <path
      fill="#fff"
      d="M34 16h-3v-2c0-3.9-3.1-7-7-7s-7 3.1-7 7v2h-3c-1.7 0-3 1.3-3 3l2 18c.2 1.7 1.6 3 3.3 3h15.4c1.7 0 3.1-1.3 3.3-3l2-18c0-1.7-1.3-3-3-3zm-15-2c0-2.8 2.2-5 5-5s5 2.2 5 5v2h-10v-2zm4.5 13.5-3.5-3.5 1.4-1.4 2.1 2.1 5.6-5.6 1.4 1.4-7 7z"
    />
  </svg>
);

/** 5. Accounts / Ledger App Icon */
export const AccountsMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Accounts"
    role="img"
  >
    <defs>
      <linearGradient id="acc-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0D9488" />
        <stop offset="100%" stopColor="#065F46" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#acc-grad)" />
    {/* Hardcover Ledger Book */}
    <path
      fill="#fff"
      d="M35 10H15c-2.2 0-4 1.8-4 4v20c0 2.2 1.8 4 4 4h20c1.1 0 2-.9 2-2V12c0-1.1-.9-2-2-2zm-2 24H15c-1.1 0-2-.9-2-2s.9-2 2-2h18v4zm0-6H15c-.7 0-1.4.2-2 .5V14c0-1.1.9-2 2-2h18v16z"
    />
    <path fill="#2DD4BF" d="M19 16h10v2H19zm0 5h7v2H19z" />
  </svg>
);

/** 6. Barcodes Studio App Icon */
export const BarcodesMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Barcodes"
    role="img"
  >
    <defs>
      <linearGradient id="bar-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#9333EA" />
        <stop offset="100%" stopColor="#6B21A8" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#bar-grad)" />
    {/* Viewfinder brackets */}
    <path fill="#E9D5FF" d="M11 11h6v2h-4v4h-2zm20 0h6v6h-2v-4h-4zm6 20v6h-6v-2h4v-4zM11 31h2v4h4v2h-6z" />
    {/* Barcode lines */}
    <path fill="#fff" d="M15 17h2v14h-2zm4 0h3v14h-3zm5 0h1.5v14h-1.5zm3.5 0h2v14h-2zm4 0h3.5v14H31.5zm5.5 0h2v14H37z" />
    {/* Red Laser Line */}
    <rect x="12" y="23" width="24" height="2" rx="1" fill="#FF3B30" />
  </svg>
);

/** 7. Cash Register App Icon */
export const RegisterMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Cash Register"
    role="img"
  >
    <defs>
      <linearGradient id="reg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#075985" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#reg-grad)" />
    {/* Till Base & Screen */}
    <path fill="#fff" d="M12 30h24l2 6H10l2-6zm2-17h20c1.1 0 2 .9 2 2v11H12V15c0-1.1.9-2 2-2z" />
    {/* Till Display & Buttons */}
    <rect x="15" y="16" width="18" height="4" rx="1" fill="#0284C7" />
    <circle cx="17" cy="23" r="1.2" fill="#0284C7" />
    <circle cx="21" cy="23" r="1.2" fill="#0284C7" />
    <circle cx="25" cy="23" r="1.2" fill="#0284C7" />
    <circle cx="29" cy="23" r="1.2" fill="#0284C7" />
    <rect x="18" y="33" width="12" height="1.5" rx="0.75" fill="#0284C7" />
  </svg>
);

/** 8. Customers App Icon */
export const CustomersMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Customers"
    role="img"
  >
    <defs>
      <linearGradient id="cust-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#cust-grad)" />
    {/* User Avatar + Star/Shield */}
    <circle cx="24" cy="18" r="6" fill="#fff" />
    <path fill="#fff" d="M13 35c0-5 5-9 11-9s11 4 11 9v2H13v-2z" />
    <circle cx="34" cy="17" r="4.5" fill="#10B981" />
    <path fill="#fff" d="m32.5 17 1 1 2.5-2.5.7.7-3.2 3.2-1.7-1.7z" />
  </svg>
);

/** 9. Suppliers App Icon */
export const SuppliersMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Suppliers"
    role="img"
  >
    <defs>
      <linearGradient id="sup-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#5B21B6" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#sup-grad)" />
    {/* Semi Delivery Truck */}
    <path
      fill="#fff"
      d="M10 16h18v14H10zm19 5h5.5l3.5 4.5V30H29zM15 35a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm18 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"
    />
    <path fill="#C4B5FD" d="M30 22h4.5l2 3H30z" />
  </svg>
);

/** 10. Cash Book App Icon */
export const CashMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Cash Book"
    role="img"
  >
    <defs>
      <linearGradient id="cash-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#cash-grad)" />
    {/* Banknote Stack */}
    <rect x="10" y="15" width="28" height="18" rx="3" fill="#fff" />
    <circle cx="24" cy="24" r="4.5" fill="#10B981" />
    <path fill="#059669" d="M14 18h2v2h-2zm18 0h2v2h-2zm-18 10h2v2h-2zm18 0h2v2h-2z" />
    <circle cx="24" cy="24" r="2" fill="#fff" />
  </svg>
);

/** 11. Thermal Print Manager App Icon */
export const PrintMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Print Manager"
    role="img"
  >
    <defs>
      <linearGradient id="print-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#06B6D4" />
        <stop offset="100%" stopColor="#0E7490" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#print-grad)" />
    {/* Printer Body + Receipt Paper */}
    <path fill="#E0F2FE" d="M16 11h16v8H16z" />
    <rect x="11" y="18" width="26" height="15" rx="3" fill="#fff" />
    <path fill="#06B6D4" d="M14 22h4v2h-4z" />
    <circle cx="33" cy="23" r="1.5" fill="#10B981" />
    {/* Printed Receipt Output */}
    <path fill="#fff" d="M15 28h18v10l-3-1.5-3 1.5-3-1.5-3 1.5-3-1.5-3 1.5V28z" />
    <path fill="#94A3B8" d="M18 31h12v1.5H18zm0 3h8v1.5H18z" />
  </svg>
);

/** 12. Android Phone Scanners App Icon */
export const ScannersMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Scanners"
    role="img"
  >
    <defs>
      <linearGradient id="scan-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0F766E" />
        <stop offset="100%" stopColor="#115E59" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#scan-grad)" />
    {/* Smartphone Frame with Camera Reticle */}
    <rect x="14" y="9" width="20" height="30" rx="3" fill="#fff" />
    <rect x="16" y="12" width="16" height="22" rx="1" fill="#134E4A" />
    {/* QR reticle inside screen */}
    <path fill="#2DD4BF" d="M18 15h4v1.5h-2.5v2.5H18zm8 0h4v4h-1.5v-2.5H26zm4 8h-1.5v2.5H26V27h4zm-12 0h1.5v2.5H22V27h-4z" />
    <rect x="22" y="36.5" width="4" height="1.5" rx="0.75" fill="#0F766E" />
  </svg>
);

/** 13. Contact & Support App Icon */
export const ContactMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Contact Support"
    role="img"
  >
    <defs>
      <linearGradient id="call-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F97316" />
        <stop offset="100%" stopColor="#C2410C" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#call-grad)" />
    {/* Support Headset */}
    <path
      fill="#fff"
      d="M24 10a12 12 0 0 0-12 12v6c0 1.7 1.3 3 3 3h2a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-3v-1a10 10 0 0 1 20 0v1h-3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2c.6 0 1.1-.2 1.5-.5.4.9 1.3 1.5 2.5 1.5h1a1 1 0 1 0 0-2h-1c-.6 0-1-.4-1-1v-7a12 12 0 0 0-12-12z"
    />
  </svg>
);

/** 14. Dashboard / Reports App Icon (Top Nav) */
export const ReportsMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Dashboard Reports"
    role="img"
  >
    <defs>
      <linearGradient id="rep-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#4F46E5" />
        <stop offset="100%" stopColor="#312E81" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#rep-grad)" />
    {/* Analytical Bar Chart + Up Arrow */}
    <rect x="12" y="27" width="5" height="11" rx="1.5" fill="#A5B4FC" />
    <rect x="19" y="21" width="5" height="17" rx="1.5" fill="#E0E7FF" />
    <rect x="26" y="15" width="5" height="23" rx="1.5" fill="#fff" />
    <rect x="33" y="10" width="5" height="28" rx="1.5" fill="#fff" />
    <path fill="#34D399" d="M12 21l7-6 7 4 10-9-1.5-1.5-8.5 7.5-7-4-8.5 7.5z" />
  </svg>
);

/** 15. Staff & HR App Icon (Top Nav) */
export const StaffMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Staff HR"
    role="img"
  >
    <defs>
      <linearGradient id="stf-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#475569" />
        <stop offset="100%" stopColor="#1E293B" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#stf-grad)" />
    {/* ID Badge Card with avatar */}
    <rect x="13" y="11" width="22" height="28" rx="3" fill="#fff" />
    <circle cx="24" cy="20" r="4.5" fill="#475569" />
    <path fill="#475569" d="M17 31c0-3.3 3.1-6 7-6s7 2.7 7 6v1H17v-1z" />
    <rect x="21" y="8" width="6" height="3" rx="1.5" fill="#94A3B8" />
  </svg>
);

/** 16. Settings App Icon (Top Nav) */
export const SettingsMenuIcon: React.FC<IconProps> = ({ className, size, style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    width={size ?? (className ? undefined : 22)}
    height={size ?? (className ? undefined : 22)}
    className={className}
    style={style}
    aria-label="Settings"
    role="img"
  >
    <defs>
      <linearGradient id="set-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#64748B" />
        <stop offset="100%" stopColor="#334155" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#set-grad)" />
    {/* Precision Mechanical Gear */}
    <path
      fill="#fff"
      d="M26.2 11h-4.4l-.6 3.2c-.7.3-1.4.7-2 1.1l-3-1.4-3.1 3.1 1.4 3c-.4.6-.8 1.3-1.1 2L10.2 22.6v4.4l3.2.6c.3.7.7 1.4 1.1 2l-1.4 3 3.1 3.1 3-1.4c.6.4 1.3.8 2 1.1l.6 3.2h4.4l.6-3.2c.7-.3 1.4-.7 2-1.1l3 1.4 3.1-3.1-1.4-3c.4-.6.8-1.3 1.1-2l3.2-.6v-4.4l-3.2-.6c-.3-.7-.7-1.4-1.1-2l1.4-3-3.1-3.1-3 1.4c-.6-.4-1.3-.8-2-1.1l-.6-3.2zm-2.2 17.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z"
    />
  </svg>
);
