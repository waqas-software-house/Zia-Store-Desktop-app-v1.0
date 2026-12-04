import React from 'react';
import {
  StockMenuIcon,
  PurchaseMenuIcon,
  AccountsMenuIcon,
  CashMenuIcon,
  RegisterMenuIcon,
  StaffMenuIcon,
  ContactMenuIcon,
} from '../../shared/ui/icons/BrandIcons';

export const StockView: React.FC = () => (
  <div className="p-6 bg-white m-3 rounded-xl border border-slate-200 shadow-sm">
    <div className="flex items-center gap-3 mb-4">
      <StockMenuIcon size={32} className="w-8 h-8 rounded-lg shadow-xs" />
      <h2 className="text-xl font-bold text-slate-800">Stock & Inventory Management</h2>
    </div>
    <p className="text-sm text-slate-600 mb-6">
      Manage catalog items, barcodes, reorder levels, batches, and stock movements with running balances.
    </p>
    <div className="grid grid-cols-4 gap-4">
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="text-xs font-bold text-blue-900 uppercase">Total Items</h4>
        <p className="text-2xl font-extrabold text-blue-700 mt-1">26</p>
      </div>
      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
        <h4 className="text-xs font-bold text-emerald-900 uppercase">Stock Valuation</h4>
        <p className="text-2xl font-extrabold text-emerald-700 mt-1">1,840,500 PKR</p>
      </div>
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
        <h4 className="text-xs font-bold text-amber-900 uppercase">Low Stock Alerts</h4>
        <p className="text-2xl font-extrabold text-amber-700 mt-1">3</p>
      </div>
      <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
        <h4 className="text-xs font-bold text-purple-900 uppercase">Categories</h4>
        <p className="text-2xl font-extrabold text-purple-700 mt-1">15</p>
      </div>
    </div>
  </div>
);

export const PurchaseView: React.FC = () => (
  <div className="p-6 bg-white m-3 rounded-xl border border-slate-200 shadow-sm">
    <div className="flex items-center gap-3 mb-4">
      <PurchaseMenuIcon size={32} className="w-8 h-8 rounded-lg shadow-xs" />
      <h2 className="text-xl font-bold text-slate-800">Purchase Orders & GRN</h2>
    </div>
    <p className="text-sm text-slate-600">
      Supplier management, purchase bills, landed cost distribution, and supplier ledger.
    </p>
  </div>
);

export const AccountsView: React.FC = () => (
  <div className="p-6 bg-white m-3 rounded-xl border border-slate-200 shadow-sm">
    <div className="flex items-center gap-3 mb-4">
      <AccountsMenuIcon size={32} className="w-8 h-8 rounded-lg shadow-xs" />
      <h2 className="text-xl font-bold text-slate-800">Chart of Accounts & General Ledger</h2>
    </div>
    <p className="text-sm text-slate-600">
      Double-entry journal vouchers, trial balance, customer/supplier aging, and profit & loss statements.
    </p>
  </div>
);

export const CashView: React.FC = () => (
  <div className="p-6 bg-white m-3 rounded-xl border border-slate-200 shadow-sm">
    <div className="flex items-center gap-3 mb-4">
      <CashMenuIcon size={32} className="w-8 h-8 rounded-lg shadow-xs" />
      <h2 className="text-xl font-bold text-slate-800">Cash Book & Daily Expenses</h2>
    </div>
    <p className="text-sm text-slate-600">
      Track cash inflows/outflows, petty cash vouchers, bank transfers, and daily register reconciliation.
    </p>
  </div>
);

export const RegisterView: React.FC = () => (
  <div className="p-6 bg-white m-3 rounded-xl border border-slate-200 shadow-sm">
    <div className="flex items-center gap-3 mb-4">
      <RegisterMenuIcon size={32} className="w-8 h-8 rounded-lg shadow-xs" />
      <h2 className="text-xl font-bold text-slate-800">Register & Cashier Shifts</h2>
    </div>
    <p className="text-sm text-slate-600">
      Shift opening float, cash-in/cash-out, mid-shift X-Report, and closing Z-Report with over/short reconciliation.
    </p>
  </div>
);

export const StaffView: React.FC = () => (
  <div className="p-6 bg-white m-3 rounded-xl border border-slate-200 shadow-sm">
    <div className="flex items-center gap-3 mb-4">
      <StaffMenuIcon size={32} className="w-8 h-8 rounded-lg shadow-xs" />
      <h2 className="text-xl font-bold text-slate-800">Staff & Roles Management</h2>
    </div>
    <p className="text-sm text-slate-600">
      Role-based access permissions, cashier limits, attendance, sales commission, and audit logs.
    </p>
  </div>
);

export const ContactView: React.FC = () => (
  <div className="p-6 bg-white m-3 rounded-xl border border-slate-200 shadow-sm">
    <div className="flex items-center gap-3 mb-4">
      <ContactMenuIcon size={32} className="w-8 h-8 rounded-lg shadow-xs" />
      <h2 className="text-xl font-bold text-slate-800">Contact Us & Support</h2>
    </div>
    <div className="space-y-3 text-sm text-slate-700">
      <p><strong>Store:</strong> Zia Store Malakand</p>
      <p><strong>Address:</strong> Main Bazaar, Malakand, Khyber Pakhtunkhwa</p>
      <p><strong>Phone:</strong> +92 300 1234567 / +92 345 9988776</p>
      <p><strong>System Version:</strong> v1.0.0 (Production Offline Edition)</p>
    </div>
  </div>
);
