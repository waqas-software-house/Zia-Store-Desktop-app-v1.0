// src/features/staff/components/SalarySlipModal.tsx — Professional Salary Slip (Payslip)
import React, { useRef } from 'react';
import { X, Printer, FileText, CheckCircle2, Building2, User, CreditCard } from 'lucide-react';
import { formatMoney } from '../../../../shared/money';

interface SalarySlipModalProps {
  payrollItem: any;
  onClose: () => void;
}

export const SalarySlipModal: React.FC<SalarySlipModalProps> = ({ payrollItem, onClose }) => {
  const slipRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  let displayMonth = payrollItem.monthYear;
  if (payrollItem.monthYear && payrollItem.monthYear.includes('-')) {
    const [y, m] = payrollItem.monthYear.split('-');
    const mIdx = parseInt(m, 10) - 1;
    if (monthNames[mIdx]) {
      displayMonth = `${monthNames[mIdx]} ${y}`;
    }
  }

  const grossEarningsMinor = (payrollItem.baseSalaryMinor || 0) + (payrollItem.commissionMinor || 0);
  const totalDeductionsMinor = payrollItem.advanceDeductionMinor || 0;
  const netPayableMinor = payrollItem.netPayableMinor || (grossEarningsMinor - totalDeductionsMinor);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400" />
            <h3 className="text-sm font-bold tracking-wide uppercase">Employee Payslip / Salary Voucher</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Slip</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Voucher Content */}
        <div className="p-8 bg-slate-50 max-h-[80vh] overflow-y-auto">
          <div
            ref={slipRef}
            id="printable-salary-slip"
            className="bg-white p-8 rounded-xl shadow border border-slate-200 text-slate-800 space-y-6 print:shadow-none print:border-black"
          >
            {/* Header: Company & Title */}
            <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="w-6 h-6 text-blue-700" />
                  <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">STORE POS RETAIL & ERP</h1>
                </div>
                <p className="text-xs text-slate-500 font-medium">Main Commercial Hub, Pakistan • Ph: +92 42 111-222-333</p>
                <p className="text-xs text-slate-500 font-medium">NTN: 8291044-7 • Sales Tax Reg: 3277876123456</p>
              </div>
              <div className="text-right">
                <span className="inline-block bg-slate-900 text-white text-xs font-bold px-3 py-1 rounded">
                  SALARY SLIP
                </span>
                <p className="text-xs font-bold text-slate-700 mt-1">Period: {displayMonth}</p>
                <p className="text-[11px] font-mono text-slate-500">Ref: SLIP-{payrollItem.staffId}-{payrollItem.monthYear?.replace('-', '')}</p>
              </div>
            </div>

            {/* Employee Bio Grid */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs">
              <div>
                <div className="flex items-center gap-1.5 mb-1 text-slate-500 font-semibold uppercase text-[10px]">
                  <User className="w-3.5 h-3.5" /> Employee Details
                </div>
                <p className="text-sm font-extrabold text-slate-900">{payrollItem.staffName}</p>
                <p className="text-slate-600 font-medium">{payrollItem.designation || 'Staff Associate'}</p>
                <p className="font-mono text-slate-500 mt-0.5">Emp ID: #{payrollItem.staffId}</p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-1 text-slate-500 font-semibold uppercase text-[10px]">
                  <CreditCard className="w-3.5 h-3.5" /> Payout Summary
                </div>
                <p className="text-slate-700"><span className="text-slate-500">Payment Status:</span> <span className={`font-bold uppercase text-[11px] px-2 py-0.5 rounded-full ${payrollItem.isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{payrollItem.isPaid ? 'PAID' : 'PENDING'}</span></p>
                <p className="text-slate-700 mt-1"><span className="text-slate-500">Disbursement Method:</span> <span className="font-semibold uppercase">{payrollItem.paymentMethod || 'Cash'}</span></p>
                {payrollItem.paidAt && (
                  <p className="text-slate-500 text-[11px]">Paid On: {new Date(payrollItem.paidAt).toLocaleDateString()}</p>
                )}
              </div>
            </div>

            {/* Earnings & Deductions Tables */}
            <div className="grid grid-cols-2 gap-6 text-xs">
              {/* Earnings */}
              <div className="border border-slate-200 rounded-lg overflow-hidden flex flex-col">
                <div className="bg-emerald-50 px-3 py-2 border-b border-slate-200 font-bold text-emerald-900 flex justify-between">
                  <span>Earnings & Incentives</span>
                  <span>Amount</span>
                </div>
                <div className="p-3 space-y-2 flex-1">
                  <div className="flex justify-between items-center text-slate-700">
                    <span>Basic Fixed Salary</span>
                    <span className="font-mono font-semibold">{formatMoney(payrollItem.baseSalaryMinor || 0)}</span>
                  </div>
                  {payrollItem.commissionPercent > 0 && (
                    <div className="flex justify-between items-center text-slate-700">
                      <div>
                        <span>Sales Commission ({payrollItem.commissionPercent}%)</span>
                        <div className="text-[10px] text-slate-400">On {formatMoney(payrollItem.totalSalesMinor || 0)} sales ({payrollItem.salesCount || 0} bills)</div>
                      </div>
                      <span className="font-mono font-semibold text-emerald-600">+{formatMoney(payrollItem.commissionMinor || 0)}</span>
                    </div>
                  )}
                </div>
                <div className="bg-slate-50 p-2.5 border-t border-slate-200 flex justify-between items-center font-bold text-slate-900">
                  <span>Gross Earnings</span>
                  <span className="font-mono text-emerald-700">{formatMoney(grossEarningsMinor)}</span>
                </div>
              </div>

              {/* Deductions */}
              <div className="border border-slate-200 rounded-lg overflow-hidden flex flex-col">
                <div className="bg-rose-50 px-3 py-2 border-b border-slate-200 font-bold text-rose-900 flex justify-between">
                  <span>Deductions & Advances</span>
                  <span>Amount</span>
                </div>
                <div className="p-3 space-y-2 flex-1">
                  <div className="flex justify-between items-center text-slate-700">
                    <span>Salary Advances Taken</span>
                    <span className="font-mono font-semibold text-rose-600">
                      {payrollItem.advanceDeductionMinor ? `-${formatMoney(payrollItem.advanceDeductionMinor)}` : 'Rs 0.00'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-400">
                    <span>Tax & Welfare Deduction</span>
                    <span className="font-mono">Rs 0.00</span>
                  </div>
                </div>
                <div className="bg-slate-50 p-2.5 border-t border-slate-200 flex justify-between items-center font-bold text-slate-900">
                  <span>Total Deductions</span>
                  <span className="font-mono text-rose-700">-{formatMoney(totalDeductionsMinor)}</span>
                </div>
              </div>
            </div>

            {/* Net Payout Banner */}
            <div className="bg-blue-50 border-2 border-blue-200 p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-blue-800 uppercase tracking-wider block">Net Take-Home Pay</span>
                <span className="text-xs text-blue-600 font-medium">Gross earnings minus advances & statutory deductions</span>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black font-mono text-blue-900">{formatMoney(netPayableMinor)}</span>
              </div>
            </div>

            {/* Signature & Confirmation area */}
            <div className="pt-8 border-t border-slate-200 grid grid-cols-2 gap-12 text-xs">
              <div className="text-center pt-8 border-t border-slate-300">
                <p className="font-bold text-slate-800">Employee Signature</p>
                <p className="text-[10px] text-slate-400">I confirm receipt of the net salary stated above.</p>
              </div>
              <div className="text-center pt-8 border-t border-slate-300">
                <p className="font-bold text-slate-800">Authorized Signatory / Stamp</p>
                <p className="text-[10px] text-slate-400">Store Management & Accounts Department</p>
              </div>
            </div>

            {/* Disclaimer */}
            <p className="text-[10px] text-slate-400 text-center italic">
              This is a computer-generated voucher issued by Store POS Enterprise. No physical tampering allowed.
            </p>
          </div>
        </div>

        {/* Footer controls */}
        <div className="px-6 py-3 bg-white border-t border-slate-200 flex justify-between items-center text-xs">
          <span className="text-slate-500">Prints formatted for standard A4 or 80mm slip.</span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 font-semibold text-slate-700"
            >
              Close
            </button>
            <button
              onClick={handlePrint}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
            >
              Print Payslip
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
