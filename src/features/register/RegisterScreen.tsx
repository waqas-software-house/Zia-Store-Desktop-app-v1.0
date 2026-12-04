// src/features/register/RegisterScreen.tsx - Register Shift Management, Denominations, Cash In/Out, Handover, X-Report & Z-Report
import React, { useState, useEffect } from 'react';
import {
  Calculator,
  Lock,
  Unlock,
  Printer,
  FileSpreadsheet,
  DollarSign,
  Clock,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  X,
  CreditCard,
  Banknote,
  ArrowUpRight,
  ArrowDownLeft,
  Users,
  EyeOff,
  Eye,
} from 'lucide-react';
import { appApi } from '../../shared/api';
import { formatMoney, toMinor, toMajor } from '../../../shared/money';
import { useToast } from '../../shared/ui/Toast';

const DENOMINATIONS = [5000, 1000, 500, 100, 50, 20, 10];

export const RegisterScreen: React.FC = () => {
  const { showToast } = useToast();

  const [currentShift, setCurrentShift] = useState<any>(null);
  const [isOpenShiftModalOpen, setIsOpenShiftModalOpen] = useState(false);
  const [isOpeningShift, setIsOpeningShift] = useState(false);
  const [isCloseShiftModalOpen, setIsCloseShiftModalOpen] = useState(false);
  const [isXReportOpen, setIsXReportOpen] = useState(false);
  const [isZReportOpen, setIsZReportOpen] = useState(false);
  const [isCashInOutModalOpen, setIsCashInOutModalOpen] = useState(false);
  const [isHandoverModalOpen, setIsHandoverModalOpen] = useState(false);

  // Open Shift Form State
  const [cashierName, setCashierName] = useState<string>('Zia Admin');
  const [openDenoms, setOpenDenoms] = useState<Record<number, number>>({
    5000: 0,
    1000: 3,
    500: 2,
    100: 10,
    50: 0,
    20: 0,
    10: 0,
  });

  // Cash In / Cash Out State
  const [cashInOutType, setCashInOutType] = useState<'in' | 'out'>('in');
  const [cashInOutAmount, setCashInOutAmount] = useState<number>(1000);
  const [cashInOutReason, setCashInOutReason] = useState<string>('');

  // Handover State
  const [incomingCashier, setIncomingCashier] = useState<string>('');
  const [handoverNotes, setHandoverNotes] = useState<string>('');

  // Close Shift (Z-Report) Form State
  const [closeDenoms, setCloseDenoms] = useState<Record<number, number>>({
    5000: 0,
    1000: 0,
    500: 0,
    100: 0,
    50: 0,
    20: 0,
    10: 0,
  });
  const [closingNotes, setClosingNotes] = useState<string>('');
  const [isBlindClose, setIsBlindClose] = useState<boolean>(false);
  const [zReportData, setZReportData] = useState<any>(null);

  // Compute calculated total from denominations
  const totalOpenFromDenoms = DENOMINATIONS.reduce((sum, d) => sum + d * (openDenoms[d] || 0), 0);
  const totalCloseFromDenoms = DENOMINATIONS.reduce((sum, d) => sum + d * (closeDenoms[d] || 0), 0);

  const loadShift = async () => {
    try {
      const res = await appApi.shifts.getCurrent();
      if (res.ok) setCurrentShift(res.data);
    } catch {
      showToast('Error checking register shift', 'error');
    }
  };

  useEffect(() => {
    loadShift();
  }, []);

  // Handle Open Shift
  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOpeningShift) return;
    setIsOpeningShift(true);
    try {
      const res = await appApi.shifts.open(toMinor(totalOpenFromDenoms), cashierName, JSON.stringify(openDenoms));
      if (res.ok) {
        showToast('Register shift opened successfully!', 'success');
        setIsOpenShiftModalOpen(false);
        await loadShift();
      } else {
        showToast(res.error || 'Failed to open register', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Error opening shift', 'error');
    } finally {
      setIsOpeningShift(false);
    }
  };

  // Handle Cash In / Out
  const handleCashInOut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashInOutAmount || cashInOutAmount <= 0) {
      showToast('Please enter a valid amount', 'info');
      return;
    }
    try {
      const res = await appApi.shifts.cashInOut(cashInOutType, toMinor(cashInOutAmount), cashInOutReason || `${cashInOutType === 'in' ? 'Pay-in' : 'Pay-out'} float`);
      if (res.ok) {
        showToast(`Cash ${cashInOutType === 'in' ? 'In' : 'Out'} recorded successfully!`, 'success');
        setIsCashInOutModalOpen(false);
        setCashInOutReason('');
        loadShift();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Handle Handover
  const handleHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incomingCashier.trim()) {
      showToast('Please specify incoming cashier name', 'info');
      return;
    }
    try {
      const res = await appApi.shifts.handover(handoverNotes, incomingCashier);
      if (res.ok) {
        showToast(`Shift handed over to ${incomingCashier}`, 'success');
        setIsHandoverModalOpen(false);
        loadShift();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Handle Close Shift (Z-Report)
  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentShift) return;
    try {
      const res = await appApi.shifts.close(currentShift.id, toMinor(totalCloseFromDenoms), closingNotes);
      if (res.ok) {
        setZReportData({
          shift: currentShift,
          countedCashMinor: toMinor(totalCloseFromDenoms),
          expectedCashMinor,
          diffMinor: toMinor(totalCloseFromDenoms) - expectedCashMinor,
          notes: closingNotes,
          closedAt: new Date().toISOString(),
        });
        showToast('Shift closed and Z-Report generated!', 'success');
        setIsCloseShiftModalOpen(false);
        setIsZReportOpen(true);
        loadShift();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const expectedCashMinor = currentShift
    ? (currentShift.openingCashMinor || 0) +
      (currentShift.cashSalesMinor || 0) +
      (currentShift.cashInMinor || 0) -
      (currentShift.cashOutMinor || 0)
    : 0;

  const countedCashMinor = toMinor(totalCloseFromDenoms);
  const diffMinor = countedCashMinor - expectedCashMinor;

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB]">
      {/* 1. REGISTER SHIFT STATUS BANNER */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold shadow-2xs ${
              currentShift?.status === 'open'
                ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
            }`}
          >
            {currentShift?.status === 'open' ? <Unlock className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                {currentShift?.status === 'open' ? 'Register Counter 01: OPEN' : 'Register Counter 01: CLOSED'}
              </h2>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                  currentShift?.status === 'open'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-300'
                }`}
              >
                {currentShift?.status === 'open' ? 'Active Shift' : 'No Active Shift'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {currentShift?.status === 'open'
                ? `Opened at ${new Date(currentShift.openedAt).toLocaleTimeString()} by ${currentShift.cashierName}`
                : 'Open the register with starting denominations to unlock POS checkout'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {currentShift?.status === 'open' ? (
            <>
              <button
                onClick={() => setIsCashInOutModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition border border-slate-200 dark:border-slate-700"
                title="Record pay-in or pay-out from till"
              >
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>Cash In / Out</span>
              </button>
              <button
                onClick={() => setIsHandoverModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition border border-slate-200 dark:border-slate-700"
                title="Shift handover notes"
              >
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Handover</span>
              </button>
              <button
                onClick={() => setIsXReportOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition border border-slate-200 dark:border-slate-700"
              >
                <Printer className="w-4 h-4" />
                <span>X-Report</span>
              </button>
              <button
                onClick={() => setIsCloseShiftModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-b from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white text-xs font-bold rounded-lg shadow-sm transition active:scale-97 border border-rose-500/50"
              >
                <Lock className="w-4 h-4" />
                <span>Close Shift (Z-Report)</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsOpenShiftModalOpen(true)}
              className="flex items-center gap-1.5 px-5 py-2.5 bg-gradient-to-b from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs font-bold rounded-lg shadow-md transition active:scale-97 border border-emerald-500/50"
            >
              <Unlock className="w-4 h-4" />
              <span>Open Cash Register Shift</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. RECONCILIATION SUMMARY CARDS */}
      {currentShift?.status === 'open' && (
        <div className="grid grid-cols-4 gap-3 shrink-0">
          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Opening Float</span>
            <div className="text-xl font-black text-slate-800 dark:text-white mt-1 font-mono">
              {formatMoney(currentShift.openingCashMinor)} PKR
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Cash Sales Today</span>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
              {formatMoney(currentShift.cashSalesMinor || 0)} PKR
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Card / Digital Sales</span>
            <div className="text-xl font-black text-blue-600 dark:text-blue-400 mt-1 font-mono">
              {formatMoney(currentShift.cardSalesMinor || 0)} PKR
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Expected Drawer Cash</span>
            <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1 font-mono">
              {formatMoney(expectedCashMinor)} PKR
            </div>
          </div>
        </div>
      )}

      {/* 3. CASHIER SHIFT GUIDE */}
      <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm p-6 overflow-y-auto">
        <h3 className="font-extrabold text-base text-slate-900 mb-2">Cashier Shift & Register Rules</h3>
        <p className="text-xs text-slate-600 mb-6">
          Zia Store Malakand operates strict drawer reconciliation to prevent cashier discrepancies and losses.
        </p>

        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <h4 className="font-bold text-sm text-slate-900 mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Opening Shift Procedure
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Count all notes and coins in the cash drawer before starting sales. Enter individual note counts
              (Rs. 5000, 1000, 500, 100, 50, 20, 10). The POS locks until open.
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <h4 className="font-bold text-sm text-slate-900 mb-2 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-blue-600" />
              Cash In & Pay-Out Audit
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Record any additional change added (Pay-In) or expenses taken out of till (Pay-Out). All transactions
              are logged to the cash book and audit ledger.
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <h4 className="font-bold text-sm text-slate-900 mb-2 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Closing Z-Report & Blind Count
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              At shift end, perform a blind count of physical cash. The system calculates over/short variance and
              posts the official Z-Report.
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL: OPEN SHIFT (WITH DENOMINATIONS)                                     */}
      {/* ========================================================================= */}
      {isOpenShiftModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="bg-[#15803d] px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Banknote className="w-5 h-5" />
                <h3 className="text-base font-bold">Open Register Shift (Denominations)</h3>
              </div>
              <button onClick={() => setIsOpenShiftModalOpen(false)} className="p-1 hover:bg-white/20 rounded-full transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOpenShift} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Cashier Name</label>
                <input
                  type="text"
                  required
                  value={cashierName}
                  onChange={(e) => setCashierName(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Count Drawer Notes & Coins (PKR)</label>
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border max-h-48 overflow-y-auto">
                  {DENOMINATIONS.map((d) => (
                    <div key={d} className="flex items-center justify-between text-xs bg-white p-2 rounded-lg border">
                      <span className="font-bold text-slate-700 w-16">Rs. {d} &times;</span>
                      <input
                        type="number"
                        min="0"
                        value={openDenoms[d] || 0}
                        onChange={(e) => setOpenDenoms({ ...openDenoms, [d]: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="w-16 px-2 py-1 text-xs font-mono font-bold text-center border rounded"
                      />
                      <span className="font-mono text-slate-500 w-16 text-right">{(d * (openDenoms[d] || 0)).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-800">Total Opening Float:</span>
                <span className="text-lg font-mono font-extrabold text-emerald-700">{totalOpenFromDenoms.toLocaleString()} PKR</span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsOpenShiftModalOpen(false)}
                  className="px-4 py-2 border text-slate-700 font-semibold rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isOpeningShift}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs shadow-sm flex items-center gap-2"
                >
                  {isOpeningShift ? (
                    <>
                      <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Opening Shift...</span>
                    </>
                  ) : (
                    <span>Start Shift & Unlock POS</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CASH IN / OUT                                                      */}
      {/* ========================================================================= */}
      {isCashInOutModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-200">
            <div className="bg-slate-800 px-5 py-3 text-white flex items-center justify-between">
              <span className="text-sm font-bold">Register Pay-In / Pay-Out</span>
              <button onClick={() => setIsCashInOutModalOpen(false)} className="p-1 hover:bg-white/20 rounded-full transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCashInOut} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCashInOutType('in')}
                  className={`py-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 transition ${
                    cashInOutType === 'in' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700'
                  }`}
                >
                  <ArrowDownLeft className="w-4 h-4" /> Pay-In (Add Float)
                </button>
                <button
                  type="button"
                  onClick={() => setCashInOutType('out')}
                  className={`py-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 transition ${
                    cashInOutType === 'out' ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-700'
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4" /> Pay-Out (Expense)
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Amount (PKR) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={cashInOutAmount}
                  onChange={(e) => setCashInOutAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-base font-mono font-extrabold border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason / Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Additional change float / Petty expense"
                  value={cashInOutReason}
                  onChange={(e) => setCashInOutReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsCashInOutModalOpen(false)}
                  className="px-3 py-1.5 border rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold"
                >
                  Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: SHIFT HANDOVER                                                     */}
      {/* ========================================================================= */}
      {isHandoverModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-200">
            <div className="bg-indigo-700 px-5 py-3 text-white flex items-center justify-between">
              <span className="text-sm font-bold">Shift Handover</span>
              <button onClick={() => setIsHandoverModalOpen(false)} className="p-1 hover:bg-white/20 rounded-full transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleHandover} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Incoming Cashier Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bilal Ahmed"
                  value={incomingCashier}
                  onChange={(e) => setIncomingCashier(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Handover Notes</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Count verified, Rs. 15,000 cash in drawer, drawer key passed."
                  value={handoverNotes}
                  onChange={(e) => setHandoverNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsHandoverModalOpen(false)}
                  className="px-3 py-1.5 border rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold"
                >
                  Confirm Handover
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CLOSE SHIFT (BLIND COUNT & DENOMINATIONS)                           */}
      {/* ========================================================================= */}
      {isCloseShiftModalOpen && currentShift && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="bg-[#b91c1c] px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5" />
                <h3 className="text-base font-bold">Close Shift & Z-Report</h3>
              </div>
              <button onClick={() => setIsCloseShiftModalOpen(false)} className="p-1 hover:bg-white/20 rounded-full transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCloseShift} className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Count Physical Notes in Till</span>
                <button
                  type="button"
                  onClick={() => setIsBlindClose(!isBlindClose)}
                  className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800"
                >
                  {isBlindClose ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{isBlindClose ? 'Show Expected' : 'Blind Close Mode'}</span>
                </button>
              </div>

              {!isBlindClose && (
                <div className="p-3 bg-slate-50 border rounded-lg space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Opening Float:</span>
                    <span className="font-mono font-bold">{formatMoney(currentShift.openingCashMinor)} PKR</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cash Sales:</span>
                    <span className="font-mono font-bold text-emerald-700">+{formatMoney(currentShift.cashSalesMinor || 0)} PKR</span>
                  </div>
                  <div className="flex justify-between font-bold border-t pt-1 text-slate-900">
                    <span>Expected Drawer Cash:</span>
                    <span className="font-mono text-indigo-700">{formatMoney(expectedCashMinor)} PKR</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border max-h-40 overflow-y-auto">
                {DENOMINATIONS.map((d) => (
                  <div key={d} className="flex items-center justify-between text-xs bg-white p-1.5 rounded-lg border">
                    <span className="font-bold text-slate-700 w-16">Rs. {d} &times;</span>
                    <input
                      type="number"
                      min="0"
                      value={closeDenoms[d] || 0}
                      onChange={(e) => setCloseDenoms({ ...closeDenoms, [d]: Math.max(0, parseInt(e.target.value) || 0) })}
                      className="w-16 px-1.5 py-0.5 text-xs font-mono font-bold text-center border rounded"
                    />
                    <span className="font-mono text-slate-500 w-16 text-right">{(d * (closeDenoms[d] || 0)).toLocaleString()}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-100 rounded-lg">
                <span className="text-xs font-bold text-slate-700">Total Counted Cash:</span>
                <span className="text-base font-mono font-extrabold text-slate-900">{totalCloseFromDenoms.toLocaleString()} PKR</span>
              </div>

              {!isBlindClose && (
                <div
                  className={`p-2.5 rounded-lg border flex items-center justify-between text-xs font-bold ${
                    diffMinor === 0
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : diffMinor > 0
                      ? 'bg-blue-50 border-blue-200 text-blue-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  <span>Reconciliation Difference:</span>
                  <span className="font-mono text-xs">
                    {diffMinor === 0 ? 'Exact Match (0.00 PKR)' : `${diffMinor > 0 ? '+ (Over)' : '- (Short)'} ${formatMoney(Math.abs(diffMinor))} PKR`}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Closing Notes</label>
                <input
                  type="text"
                  value={closingNotes}
                  onChange={(e) => setClosingNotes(e.target.value)}
                  placeholder="e.g. Verified and signed by cashier"
                  className="w-full px-3 py-2 text-xs border rounded-lg"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsCloseShiftModalOpen(false)}
                  className="px-4 py-2 border text-slate-700 font-semibold rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs shadow-sm"
                >
                  Confirm Close & Lock Till
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: X-REPORT                                                           */}
      {/* ========================================================================= */}
      {isXReportOpen && currentShift && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-200">
            <div className="bg-slate-800 px-4 py-3 text-white flex items-center justify-between">
              <span className="text-sm font-bold">Mid-Shift X-Report</span>
              <button onClick={() => setIsXReportOpen(false)} className="p-1 hover:bg-white/20 rounded-full transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 font-mono text-xs text-slate-800 space-y-2">
              <div className="text-center border-b pb-2">
                <h4 className="font-extrabold text-sm">ZIA STORE MALAKAND</h4>
                <p className="text-[10px] text-slate-500">X-REPORT (MID-SHIFT AUDIT)</p>
                <p className="text-[10px] text-slate-500">{new Date().toLocaleString()}</p>
              </div>
              <div className="space-y-1 border-b pb-2 text-[11px]">
                <div className="flex justify-between">
                  <span>Register:</span>
                  <span>Counter 01</span>
                </div>
                <div className="flex justify-between">
                  <span>Cashier:</span>
                  <span>{currentShift.cashierName}</span>
                </div>
                <div className="flex justify-between">
                  <span>Opening Float:</span>
                  <span>Rs. {toMajor(currentShift.openingCashMinor)}</span>
                </div>
              </div>
              <div className="space-y-1 border-b pb-2 text-[11px]">
                <div className="flex justify-between">
                  <span>Cash Sales:</span>
                  <span>Rs. {toMajor(currentShift.cashSalesMinor || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Card Sales:</span>
                  <span>Rs. {toMajor(currentShift.cardSalesMinor || 0)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-1">
                  <span>Expected Till Cash:</span>
                  <span>Rs. {toMajor(expectedCashMinor)}</span>
                </div>
              </div>
              <div className="text-center text-[10px] text-slate-400 pt-2">
                Shift status is OPEN. Counter active.
              </div>
            </div>

            <div className="p-3 bg-slate-100 border-t flex justify-end gap-2">
              <button
                onClick={() => setIsXReportOpen(false)}
                className="px-3 py-1.5 border rounded text-xs font-semibold bg-white"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print();
                  showToast('X-Report sent to printer', 'success');
                }}
                className="px-4 py-1.5 bg-blue-600 text-white rounded text-xs font-bold"
              >
                Print X-Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: Z-REPORT PREVIEW                                                   */}
      {/* ========================================================================= */}
      {isZReportOpen && zReportData && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-200">
            <div className="bg-rose-800 px-4 py-3 text-white flex items-center justify-between">
              <span className="text-sm font-bold">Shift Z-Report (Closed)</span>
              <button onClick={() => setIsZReportOpen(false)} className="p-1 hover:bg-white/20 rounded-full transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 font-mono text-xs text-slate-800 space-y-2">
              <div className="text-center border-b pb-2">
                <h4 className="font-extrabold text-sm">ZIA STORE MALAKAND</h4>
                <p className="text-[10px] text-rose-700 font-bold">OFFICIAL Z-REPORT (FINAL AUDIT)</p>
                <p className="text-[10px] text-slate-500">{new Date(zReportData.closedAt).toLocaleString()}</p>
              </div>
              <div className="space-y-1 border-b pb-2 text-[11px]">
                <div className="flex justify-between">
                  <span>Cashier:</span>
                  <span>{zReportData.shift.cashierName}</span>
                </div>
                <div className="flex justify-between">
                  <span>Opening Float:</span>
                  <span>Rs. {toMajor(zReportData.shift.openingCashMinor)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cash Sales:</span>
                  <span>Rs. {toMajor(zReportData.shift.cashSalesMinor || 0)}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>Expected Cash:</span>
                  <span>Rs. {toMajor(zReportData.expectedCashMinor)}</span>
                </div>
              </div>
              <div className="space-y-1 border-b pb-2 text-[11px]">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>Physical Counted:</span>
                  <span>Rs. {toMajor(zReportData.countedCashMinor)}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>Variance (Over/Short):</span>
                  <span className={zReportData.diffMinor === 0 ? 'text-emerald-700' : 'text-rose-700'}>
                    Rs. {toMajor(zReportData.diffMinor)}
                  </span>
                </div>
              </div>
              <div className="text-center text-[10px] text-slate-400 pt-2">
                Register locked. Turn drawer float to vault.
              </div>
            </div>

            <div className="p-3 bg-slate-100 border-t flex justify-end gap-2">
              <button
                onClick={() => setIsZReportOpen(false)}
                className="px-3 py-1.5 border rounded text-xs font-semibold bg-white"
              >
                Done
              </button>
              <button
                onClick={() => {
                  window.print();
                  showToast('Z-Report printed', 'success');
                }}
                className="px-4 py-1.5 bg-rose-600 text-white rounded text-xs font-bold"
              >
                Print Z-Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
