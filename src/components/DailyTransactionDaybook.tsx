import React, { useState, useMemo } from 'react';
import { AuditData, DaybookData, DaybookEntry, VatTdsType, VatTdsAction } from '../types/audit';
import {
  calculateAllDaybookMonths,
  getDefaultDaybookData,
  NEPALI_MONTHS_CONFIG,
  computeVatTdsAdjustment,
  isDaybookEntryFilled,
  placeDaybookEntry,
} from '../utils/daybookCalculations';
import { formatNPR } from '../utils/auditCalculations';
import { NepaliDateInput } from './NepaliDateInput';
import { DaybookLedgerTable } from './DaybookLedgerTable';
import { NumberInput } from './NumberInput';
import { useDialog } from './ui/DialogProvider';
import {
  Printer,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  Building,
  FileSpreadsheet,
  Plus,
  Calendar,
  Info,
  Save,
  X,
} from 'lucide-react';

interface DailyTransactionDaybookProps {
  data: AuditData;
  onChange: (daybook: DaybookData) => void;
  fontSize: 'normal' | 'large' | 'xlarge';
}

type Direction = 'receipt' | 'payment';
type EntryMode = 'bank' | 'cash' | 'contra_deposit' | 'contra_withdrawal';

interface EntryForm {
  date: string;
  time: string;
  voucherNo: string;
  particulars: string;
  direction: Direction;
  mode: EntryMode;
  amount: string;
  taxType: VatTdsType;
  taxRate: string;
  taxAction: VatTdsAction;
  lf: string;
  remarks: string;
}

const blankForm = (date: string): EntryForm => ({
  date,
  time: '',
  voucherNo: '',
  particulars: '',
  direction: 'receipt',
  mode: 'bank',
  amount: '',
  taxType: 'none',
  taxRate: '',
  taxAction: 'add',
  lf: '',
  remarks: '',
});

const fieldLabel = 'block text-xs font-bold text-slate-700 mb-1';
const fieldInput =
  'w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:ring-2 focus:ring-sky-500 focus:border-sky-500';

export const DailyTransactionDaybook: React.FC<DailyTransactionDaybookProps> = ({ data, onChange }) => {
  const currentFiscalYear = data.client?.currentFiscalYear || '2081/82';

  // Ensure 12-month data structure exists
  const daybook = useMemo(() => {
    if (data.daybook && Array.isArray(data.daybook.months) && data.daybook.months.length === 12) {
      return data.daybook;
    }
    return getDefaultDaybookData(currentFiscalYear);
  }, [data.daybook, currentFiscalYear]);

  // Selected Month Index (0 for Shrawan to 11 for Ashadh)
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(daybook.activeMonthIndex || 0);

  // Full calculation of all 12 months with carry-forward
  const calculationResult = useMemo(() => calculateAllDaybookMonths(daybook), [daybook]);

  const activeProcessedMonth = calculationResult.processedMonths[selectedMonthIdx];
  const activeMonthSummary = calculationResult.monthSummaries[selectedMonthIdx];
  const monthFirstDate = daybook.months[selectedMonthIdx]?.entries[0]?.date || '';
  const monthPrefix = monthFirstDate.slice(0, 8); // e.g. '2081/04/'

  // Entry form state
  const [form, setForm] = useState<EntryForm>(() => blankForm(monthFirstDate));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string>('');
  const dialog = useDialog();

  const setField = <K extends keyof EntryForm>(key: K, value: EntryForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const amountNum = parseFloat(form.amount) || 0;
  const rateNum = parseFloat(form.taxRate) || 0;
  const isContra = form.mode === 'contra_deposit' || form.mode === 'contra_withdrawal';
  const adj = computeVatTdsAdjustment(amountNum, isContra ? 'none' : form.taxType, rateNum, form.taxAction);

  const updateDaybook = (updated: DaybookData) => onChange(updated);

  const resetForm = (date = monthFirstDate) => {
    setForm(blankForm(date));
    setEditingId(null);
    setFormError('');
  };

  // Change Month via Dropdown
  const handleMonthChange = (newIdx: number) => {
    setSelectedMonthIdx(newIdx);
    resetForm(daybook.months[newIdx]?.entries[0]?.date || '');
    updateDaybook({ ...daybook, activeMonthIndex: newIdx });
  };

  // Initial Fiscal Year Opening Balances (Shrawan 1)
  const handleInitialOpeningChange = (field: 'bank' | 'cash', num: number) => {
    updateDaybook({
      ...daybook,
      initialFiscalYearOpeningBank: field === 'bank' ? num : daybook.initialFiscalYearOpeningBank || 0,
      initialFiscalYearOpeningCash: field === 'cash' ? num : daybook.initialFiscalYearOpeningCash || 0,
      openingBank: field === 'bank' ? num : daybook.openingBank || 0,
      openingCash: field === 'cash' ? num : daybook.openingCash || 0,
    });
  };

  const writeMonthEntries = (entries: DaybookEntry[]) => {
    const months = [...daybook.months];
    months[selectedMonthIdx] = { ...months[selectedMonthIdx], entries };
    updateDaybook({ ...daybook, months });
  };

  const handleSave = () => {
    if (!form.date || !form.date.startsWith(monthPrefix)) {
      setFormError(`मिति यो महिनाभित्र हुनुपर्छ (Date must be within ${activeProcessedMonth.monthName}, ${monthPrefix}..).`);
      return;
    }
    if (!form.particulars.trim()) {
      setFormError('विवरण लेख्नुहोस् (Enter a description).');
      return;
    }
    if (amountNum <= 0) {
      setFormError('रकम लेख्नुहोस् (Enter an amount greater than 0).');
      return;
    }

    const taxType: VatTdsType = isContra ? 'none' : form.taxType;
    const net = adj.netAmount;
    // Contra entries carry the amount in Receipts; the mode decides which balance moves.
    const isPayment = !isContra && form.direction === 'payment';

    const existing = editingId
      ? daybook.months[selectedMonthIdx].entries.find((e) => e.id === editingId)
      : undefined;

    const entry: DaybookEntry = {
      id: editingId || `m${selectedMonthIdx}-e${Date.now()}`,
      day: parseInt(form.date.slice(8), 10) || existing?.day || 1,
      date: form.date,
      time: form.time,
      dateTime: `${form.date}${form.time ? ' ' + form.time : ''}`,
      voucherNo: form.voucherNo.trim(),
      particulars: form.particulars.trim(),
      principalAmount: amountNum,
      vatTdsType: taxType,
      vatTdsRate: taxType === 'none' ? 0 : rateNum,
      vatTdsAction: form.taxAction,
      taxAmount: taxType === 'none' ? 0 : adj.taxAmount,
      vatTdsDetails: taxType === 'none' ? '' : adj.detailsNote,
      lf: form.lf.trim(),
      receipts: isPayment ? 0 : net,
      payments: isPayment ? net : 0,
      paymentMode: form.mode,
      remarks: form.remarks.trim(),
    };

    let entries = daybook.months[selectedMonthIdx].entries;
    if (editingId) entries = entries.filter((e) => e.id !== editingId);
    writeMonthEntries(placeDaybookEntry(entries, entry));
    // Keep the same date ready for the next transaction of the day.
    resetForm(form.date);
  };

  const handleEdit = (e: DaybookEntry) => {
    const isPayment = (e.payments || 0) > 0;
    setEditingId(e.id);
    setFormError('');
    setForm({
      date: e.date,
      time: e.time || '',
      voucherNo: e.voucherNo || '',
      particulars: e.particulars || '',
      direction: isPayment ? 'payment' : 'receipt',
      mode: e.paymentMode === 'opening' ? 'bank' : e.paymentMode,
      amount: String(e.principalAmount || e.receipts || e.payments || ''),
      taxType: e.vatTdsType || 'none',
      taxRate: e.vatTdsType && e.vatTdsType !== 'none' ? String(e.vatTdsRate ?? '') : '',
      taxAction: e.vatTdsAction || 'add',
      lf: e.lf || '',
      remarks: e.remarks || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (e: DaybookEntry) => {
    const ok = await dialog.confirm({
      title: 'Delete this entry? (प्रविष्टि मेटाउने?)',
      message: `"${e.particulars || e.voucherNo || e.date}" is removed from the daybook.`,
      tone: 'danger',
      confirmLabel: 'Delete entry',
    });
    if (!ok) return;
    writeMonthEntries(daybook.months[selectedMonthIdx].entries.filter((x) => x.id !== e.id));
    if (editingId === e.id) resetForm();
  };

  // Reset entire active month to blank entries
  const handleResetActiveMonth = async () => {
    const ok = await dialog.confirm({
      title: `Clear ${activeProcessedMonth.monthName}? (${activeProcessedMonth.nepaliMonth} खाली गर्ने?)`,
      message: 'Every entry of this month is deleted. Later months recalculate from the new balance.',
      tone: 'danger',
      confirmLabel: 'Clear month',
    });
    if (ok) {
      const months = [...daybook.months];
      months[selectedMonthIdx] = getDefaultDaybookData(currentFiscalYear).months[selectedMonthIdx];
      updateDaybook({ ...daybook, months });
      resetForm();
    }
  };

  const handlePrint = () => window.print();

  const entryCount = activeProcessedMonth.entries.filter(isDaybookEntryFilled).length;
  const directionBtn = (d: Direction, label: string, active: string) => (
    <button
      type="button"
      onClick={() => setField('direction', d)}
      className={`flex-1 px-3 py-2 rounded-lg text-sm font-bold border transition cursor-pointer ${
        form.direction === d ? active : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6">
      {/* Top Banner & Month Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 sm:p-6 no-print">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-sky-100 text-sky-800 border border-sky-200">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  दैनिक कारोबार खाता (Daily Transaction Daybook)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  नेपाल सरकारको लेखा ढाँचा — साउन देखि असारसम्म १२ वटै महिनाको दैनिक कारोबार तालिका
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#18352d] hover:bg-[#22463a] text-white font-bold text-xs sm:text-sm transition cursor-pointer shadow-xs"
            >
              <Printer className="w-4 h-4 text-emerald-400" />
              <span>Print / Save as PDF (प्रिन्ट गर्नुहोस्)</span>
            </button>

            <button
              type="button"
              onClick={handleResetActiveMonth}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 font-semibold text-xs transition cursor-pointer border border-slate-300"
              title="यो महिना खाली गर्नुहोस्"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>महिना खाली गर्नुहोस् (Reset Month)</span>
            </button>
          </div>
        </div>

        {/* 12-Month Navigation and Selector Bar */}
        <div className="mt-5 p-4 rounded-2xl bg-gradient-to-r from-sky-50 via-indigo-50/40 to-slate-50 border-2 border-sky-200/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <label htmlFor="dtd-selectedMonthIdx" className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-sky-700" />
              <span>महिना छनौट गर्नुहोस् (Select Month):</span>
            </label>

            {/* Dropdown Menu for 12 Months */}
            <select id="dtd-selectedMonthIdx"
              value={selectedMonthIdx}
              onChange={(e) => handleMonthChange(parseInt(e.target.value, 10))}
              className="bg-white border-2 border-sky-500 rounded-xl px-4 py-2 text-sm sm:text-base font-black text-sky-950 shadow-xs focus:ring-2 focus:ring-sky-600 cursor-pointer"
            >
              {NEPALI_MONTHS_CONFIG.map((m) => (
                <option key={m.index} value={m.index} className="font-bold py-1">
                  {m.index + 1}. {m.nepaliName} ({m.name}) — {daybook.months[m.index]?.totalDays ?? m.defaultDays} दिन
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={selectedMonthIdx === 0}
                onClick={() => handleMonthChange(selectedMonthIdx - 1)}
                className="p-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 cursor-pointer transition shadow-2xs"
                title="अघिल्लो महिना"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={selectedMonthIdx === 11}
                onClick={() => handleMonthChange(selectedMonthIdx + 1)}
                className="p-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 cursor-pointer transition shadow-2xs"
                title="पछिल्लो महिना"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Month & Total Days Badge */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
              आर्थिक वर्ष: <strong className="text-slate-900 font-mono">{currentFiscalYear}</strong>
            </span>
            <span className="text-xs font-bold text-sky-800 bg-sky-100 px-3 py-1.5 rounded-lg border border-sky-300">
              कुल दिनहरू: <strong>{activeProcessedMonth.totalDays} दिन</strong>
            </span>
          </div>
        </div>

        {/* First Entry Info / Fiscal Opening Balance Box */}
        <div className="mt-4 p-4 rounded-xl border border-slate-200 bg-slate-50/80">
          {selectedMonthIdx === 0 ? (
            /* Month 0 (Shrawan): Editable Initial Opening Balances */
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-emerald-700" />
                  <span className="text-xs sm:text-sm font-bold text-slate-900">
                    आर्थिक वर्षको प्रारम्भिक मौज्दात (Shrawan 1 Opening Balances):
                  </span>
                </div>
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  पहिलो महिनाको सुरुवाती मौज्दात
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="dtd-daybook-initialFiscalYearOpeningBank" className="block text-xs font-semibold text-slate-600 mb-1">
                    सुरुवाती बैंक मौज्दात (Opening Bank Balance):
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rs.</span>
                    <NumberInput id="dtd-daybook-initialFiscalYearOpeningBank"
                      value={daybook.initialFiscalYearOpeningBank}
                      onValueChange={(v) => handleInitialOpeningChange('bank', v)}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-300 rounded-lg text-slate-900 font-bold pl-9 pr-3 py-1.5 text-sm focus:ring-2 focus:ring-sky-500 font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="dtd-daybook-initialFiscalYearOpeningCash" className="block text-xs font-semibold text-slate-600 mb-1">
                    सुरुवाती नगद मौज्दात (Opening Cash Balance):
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rs.</span>
                    <NumberInput id="dtd-daybook-initialFiscalYearOpeningCash"
                      value={daybook.initialFiscalYearOpeningCash}
                      onValueChange={(v) => handleInitialOpeningChange('cash', v)}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-300 rounded-lg text-slate-900 font-bold pl-9 pr-3 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Months 1-11: Auto-carried from previous month's last day */
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="text-slate-800">
                  यो महिनाको पहिलो प्रविष्टि अघिल्लो महिना (
                  <strong>{NEPALI_MONTHS_CONFIG[selectedMonthIdx - 1]?.nepaliName}</strong>) को अन्तिम दिनको मौज्दातबाट स्वतः सारिएको हो:
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono font-bold">
                <span className="bg-sky-50 text-sky-950 px-2.5 py-1 rounded border border-sky-200">
                  बैंक: Rs. {formatNPR(activeMonthSummary.openingBank)}
                </span>
                <span className="bg-amber-50 text-amber-950 px-2.5 py-1 rounded border border-amber-200">
                  नगद: Rs. {formatNPR(activeMonthSummary.openingCash)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Live Monthly Summary Bar */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs sm:text-sm font-mono">
          <div className="p-3 bg-emerald-50/80 rounded-xl border border-emerald-200">
            <span className="block text-emerald-800 font-sans text-xs font-bold">
              महिनाको कुल आम्दानी (Receipts):
            </span>
            <span className="text-base sm:text-lg font-black text-emerald-950">
              Rs. {formatNPR(activeMonthSummary.totalReceipts)}
            </span>
          </div>

          <div className="p-3 bg-rose-50/80 rounded-xl border border-rose-200">
            <span className="block text-rose-800 font-sans text-xs font-bold">
              महिनाको कुल खर्च (Payments):
            </span>
            <span className="text-base sm:text-lg font-black text-rose-950">
              Rs. {formatNPR(activeMonthSummary.totalPayments)}
            </span>
          </div>

          <div className="p-3 bg-sky-50/80 rounded-xl border border-sky-200">
            <span className="block text-sky-800 font-sans text-xs font-bold">
              अन्तिम बैंक मौज्दात (Closing Bank):
            </span>
            <span className="text-base sm:text-lg font-black text-sky-950">
              Rs. {formatNPR(activeMonthSummary.closingBank)}
            </span>
          </div>

          <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200">
            <span className="block text-amber-800 font-sans text-xs font-bold">
              अन्तिम नगद मौज्दात (Closing Cash):
            </span>
            <span className="text-base sm:text-lg font-black text-amber-950">
              Rs. {formatNPR(activeMonthSummary.closingCash)}
            </span>
          </div>
        </div>
      </div>

      {/* Entry form */}
      <div
        className={`bg-white rounded-2xl border-2 shadow-2xs p-5 sm:p-6 no-print ${
          editingId ? 'border-sky-400' : 'border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            {editingId ? <Save className="w-5 h-5 text-sky-700" /> : <Plus className="w-5 h-5 text-emerald-700" />}
            {editingId ? 'कारोबार सम्पादन (Edit Transaction)' : 'नयाँ कारोबार थप्नुहोस् (Add Transaction)'}
          </h3>
          <span className="text-xs text-slate-500">
            {activeProcessedMonth.nepaliMonth} ({activeProcessedMonth.monthName}) — {entryCount} कारोबार
          </span>
        </div>

        {/* Row 1: date, voucher, receipt/payment, mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={fieldLabel}>मिति (Date)</label>
            <NepaliDateInput
              separator="/"
              value={form.date}
              onChange={(v) => setField('date', v)}
              ariaLabel="कारोबार मिति (Transaction date)"
              className={fieldInput}
            />
          </div>
          <div>
            <label htmlFor="dtd-form-voucherNo" className={fieldLabel}>भौचर नं. (Voucher No.)</label>
            <input id="dtd-form-voucherNo"
              type="text"
              value={form.voucherNo}
              onChange={(e) => setField('voucherNo', e.target.value)}
              placeholder="RV-01 / PV-01"
              className={`${fieldInput} font-mono`}
            />
          </div>
          <div>
            <label className={fieldLabel}>प्रकार (Type)</label>
            {isContra ? (
              <div className="px-3 py-2 rounded-lg bg-slate-100 border border-slate-300 text-sm text-slate-600">
                Contra — नगद/बैंक बीच सारिएको
              </div>
            ) : (
              <div className="flex gap-2">
                {directionBtn('receipt', 'आम्दानी (Receipt)', 'bg-emerald-600 text-white border-emerald-700')}
                {directionBtn('payment', 'खर्च (Payment)', 'bg-rose-600 text-white border-rose-700')}
              </div>
            )}
          </div>
          <div>
            <label htmlFor="dtd-form-mode" className={fieldLabel}>खाता (Mode)</label>
            <select id="dtd-form-mode"
              value={form.mode}
              onChange={(e) => setField('mode', e.target.value as EntryMode)}
              className={fieldInput}
            >
              <option value="bank">बैंक (Bank)</option>
              <option value="cash">नगद (Cash)</option>
              <option value="contra_deposit">नगद बैंकमा दाखिला (Cash → Bank)</option>
              <option value="contra_withdrawal">बैंकबाट नगद झिकिएको (Bank → Cash)</option>
            </select>
          </div>
        </div>

        {/* Row 2: description, amount */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mt-4">
          <div className="lg:col-span-3">
            <label htmlFor="dtd-form-particulars" className={fieldLabel}>विवरण (Particulars)</label>
            <input id="dtd-form-particulars"
              type="text"
              value={form.particulars}
              onChange={(e) => setField('particulars', e.target.value)}
              placeholder="उदा: सामान बिक्री (Sales), घरभाडा भुक्तानी (Rent paid)"
              className={fieldInput}
            />
          </div>
          <div>
            <label htmlFor="dtd-form-amount" className={fieldLabel}>रकम (Amount, Rs.)</label>
            <input id="dtd-form-amount"
              type="number"
              value={form.amount}
              onChange={(e) => setField('amount', e.target.value)}
              placeholder="0.00"
              className={`${fieldInput} text-right font-mono font-bold`}
            />
          </div>
        </div>

        {/* Row 3: VAT / TDS (not for contra) */}
        {!isContra && (
          <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-4">
            <div>
              <label className={fieldLabel}>कर (VAT / TDS)</label>
              <div className="flex gap-1">
                {(['none', 'vat', 'tds'] as VatTdsType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        taxType: t,
                        taxRate: t === 'vat' ? '13' : t === 'tds' ? '10' : '',
                        taxAction: t === 'tds' ? 'deduct' : 'add',
                      }))
                    }
                    className={`px-3 py-2 rounded-lg text-sm font-bold border cursor-pointer transition ${
                      form.taxType === t
                        ? 'bg-indigo-600 text-white border-indigo-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {t === 'none' ? 'छैन (None)' : t.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {form.taxType !== 'none' && (
              <>
                <div className="w-28">
                  <label htmlFor="dtd-form-taxRate" className={fieldLabel}>दर (Rate %)</label>
                  <input id="dtd-form-taxRate"
                    type="number"
                    step="any"
                    value={form.taxRate}
                    onChange={(e) => setField('taxRate', e.target.value)}
                    list={form.taxType === 'vat' ? 'vat-rates' : 'tds-rates'}
                    className={`${fieldInput} text-right font-mono`}
                  />
                  <datalist id="vat-rates">
                    <option value="13" />
                  </datalist>
                  <datalist id="tds-rates">
                    <option value="1.5" />
                    <option value="10" />
                    <option value="15" />
                    <option value="5" />
                    <option value="2.5" />
                    <option value="1" />
                  </datalist>
                </div>
                <div>
                  <label htmlFor="dtd-form-taxAction" className={fieldLabel}>थप / कट्टी</label>
                  <select id="dtd-form-taxAction"
                    value={form.taxAction}
                    onChange={(e) => setField('taxAction', e.target.value as VatTdsAction)}
                    className={fieldInput}
                  >
                    <option value="add">थप (Add to amount)</option>
                    <option value="deduct">कट्टी (Deduct from amount)</option>
                  </select>
                </div>
              </>
            )}

            <div className="ml-auto text-right">
              <div className="text-xs text-slate-500">
                {form.taxType !== 'none' && adj.taxAmount > 0
                  ? `${formatNPR(amountNum)} ${form.taxAction === 'add' ? '+' : '−'} ${formatNPR(adj.taxAmount)} ${form.taxType.toUpperCase()}`
                  : 'खाता रकम (Amount posted)'}
              </div>
              <div
                className={`text-xl font-black font-mono ${
                  form.direction === 'payment' ? 'text-rose-800' : 'text-emerald-800'
                }`}
              >
                Rs. {formatNPR(adj.netAmount)}
              </div>
            </div>
          </div>
        )}

        {/* Row 4: optional fields */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
          <div>
            <label htmlFor="dtd-form-time" className={fieldLabel}>समय (Time) — ऐच्छिक</label>
            <input id="dtd-form-time"
              type="text"
              value={form.time}
              onChange={(e) => setField('time', e.target.value)}
              placeholder="10:30 AM"
              className={fieldInput}
            />
          </div>
          <div>
            <label htmlFor="dtd-form-lf" className={fieldLabel}>L.F. — ऐच्छिक</label>
            <input id="dtd-form-lf"
              type="text"
              value={form.lf}
              onChange={(e) => setField('lf', e.target.value)}
              placeholder="L-12"
              className={`${fieldInput} font-mono`}
            />
          </div>
          <div>
            <label htmlFor="dtd-form-remarks" className={fieldLabel}>कैफियत (Remarks) — ऐच्छिक</label>
            <input id="dtd-form-remarks"
              type="text"
              value={form.remarks}
              onChange={(e) => setField('remarks', e.target.value)}
              className={fieldInput}
            />
          </div>
        </div>

        {formError && (
          <div className="mt-4 px-3 py-2 rounded-lg bg-rose-50 border border-rose-300 text-rose-800 text-sm font-semibold">
            {formError}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          {editingId && (
            <button
              type="button"
              onClick={() => resetForm()}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-sm cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>रद्द (Cancel)</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm cursor-pointer shadow-sm"
          >
            {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{editingId ? 'परिवर्तन सेभ गर्नुहोस् (Save Changes)' : 'खातामा थप्नुहोस् (Add to Daybook)'}</span>
          </button>
        </div>
      </div>

      {/* Formatted ledger (read-only; edit through the form above) */}
      <div className="bg-white rounded-2xl border border-slate-300 shadow-sm overflow-hidden printable-daybook-container">
        <div className="p-6 text-center border-b border-slate-200 bg-white">
          <h1 className="text-xl sm:text-2xl font-black text-[#0e3b60] tracking-wider uppercase font-sans">
            {daybook.title || 'DAILY TRANSACTION DAYBOOK'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 italic font-medium mt-1">
            {daybook.subtitle || 'Aligned with Nepal Government Framework (Non-Trading Operations)'}
          </p>
          <p className="text-xs font-bold text-slate-800 mt-1 uppercase font-sans">
            {activeProcessedMonth.nepaliMonth} ({activeProcessedMonth.monthName}) — Fiscal Year {currentFiscalYear}
          </p>
        </div>

        <div className="overflow-x-auto">
          <DaybookLedgerTable
            month={activeProcessedMonth}
            summary={activeMonthSummary}
            editingId={editingId}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </div>

        {/* Verification & Signatures Footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div className="text-xs sm:text-sm text-slate-700">
                <span className="font-bold text-slate-900">लेखा मिलान सूत्र (Reconciliation Formula): </span>
                <span className="font-mono">
                  सुरुवाती कुल मौज्दात (Rs. {formatNPR(activeMonthSummary.openingBank + activeMonthSummary.openingCash)}) + कुल आम्दानी (Rs. {formatNPR(activeMonthSummary.totalReceipts)}) - कुल खर्च (Rs. {formatNPR(activeMonthSummary.totalPayments)}) = अन्तिम कुल मौज्दात (Rs. {formatNPR(activeMonthSummary.closingBank + activeMonthSummary.closingCash)})
                </span>
              </div>
            </div>
          </div>

          {/* Printable Signature Lines */}
          <div className="mt-12 pt-6 border-t border-slate-300 flex justify-between items-end text-xs font-sans">
            <div className="text-center">
              <div className="w-44 border-b border-[#22463a] mb-2 pb-6 italic text-slate-400">
                [तयार गर्नेको दस्तखत]
              </div>
              <p className="font-bold text-slate-900">लेखापाल / क्यासियर</p>
              <p className="text-[11px] text-slate-500">Prepared By</p>
            </div>

            <div className="text-center">
              <div className="w-44 border-b border-[#22463a] mb-2 pb-6 italic text-slate-400">
                [प्रमाणित गर्नेको दस्तखत]
              </div>
              <p className="font-bold text-slate-900">
                {data.client?.proprietorName || 'सञ्चालक / प्रबन्धक'}
              </p>
              <p className="text-[11px] text-slate-500">Authorized Signatory</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
