import { useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, Edit2, LogOut, Plus, Upload, Users } from 'lucide-react';
import type {
  AppDataState,
  DepositRefundStatus,
  Tenant,
  TenantStatus,
} from '../../types';
import { formatDateIN, formatINR, generateId, getTodayISO } from '../../utils/format';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  EmptyState,
  Field,
  inputCls,
  Modal,
  SlideDrawer,
  StatusText,
} from '../ui';

interface TenantsViewProps {
  state: AppDataState;
  globalSearch: string;
  preselectedBedId: string | null;
  preselectedTenantId: string | null;
  onClearPreselect: () => void;
  onCheckInTenant: (tenant: Tenant) => void;
  onUpdateTenant: (tenant: Tenant) => void;
  onTransferTenant: (tenantId: string, newBedId: string, newMonthlyRent: number) => void;
  onCheckoutTenant: (tenantId: string, actualDate: string, refundStatus: DepositRefundStatus, markMaintenance: boolean) => void;
  onOpenImport: () => void;
}

export function TenantsView({
  state,
  globalSearch,
  preselectedBedId,
  preselectedTenantId,
  onClearPreselect,
  onCheckInTenant,
  onUpdateTenant,
  onTransferTenant,
  onCheckoutTenant,
  onOpenImport,
}: TenantsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | TenantStatus>('all');
  const [buildingFilter, setBuildingFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [profileTenantId, setProfileTenantId] = useState<string | null>(null);

  const [transferModal, setTransferModal] = useState<Tenant | null>(null);
  const [transferBedId, setTransferBedId] = useState('');
  const [transferRent, setTransferRent] = useState(0);

  const [checkoutModal, setCheckoutModal] = useState<Tenant | null>(null);
  const [checkoutDate, setCheckoutDate] = useState(getTodayISO());
  const [checkoutRefund, setCheckoutRefund] = useState<DepositRefundStatus>('Pending Refund');
  const [checkoutMaint, setCheckoutMaint] = useState(false);

  // Tenant Form state
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [govIdRef, setGovIdRef] = useState('');
  const [bedId, setBedId] = useState('');
  const [checkInDate, setCheckInDate] = useState(getTodayISO());
  const [expectedCheckoutDate, setExpectedCheckoutDate] = useState('');
  const [agreementEndDate, setAgreementEndDate] = useState('');
  const [monthlyRent, setMonthlyRent] = useState(8000);
  const [securityDeposit, setSecurityDeposit] = useState(16000);
  const [foodCharges, setFoodCharges] = useState(0);
  const [additionalCharges, setAdditionalCharges] = useState(0);
  const [depositReceived, setDepositReceived] = useState(true);
  const [depositRefundStatus, setDepositRefundStatus] = useState<DepositRefundStatus>('Held');
  const [status, setStatus] = useState<TenantStatus>('Active');
  const [dueDay, setDueDay] = useState(state.workspace.rentDueDay || 5);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const availableBeds = useMemo(() => {
    const roomMap = new Map(state.rooms.map((r) => [r.id, r]));
    const bldMap = new Map(state.buildings.map((b) => [b.id, b]));
    return state.beds
      .filter((b) => b.status === 'vacant' || b.status === 'reserved')
      .map((b) => {
        const r = roomMap.get(b.roomId);
        const bld = bldMap.get(b.buildingId);
        return { bed: b, room: r, building: bld };
      })
      .filter((x) => x.room && x.building);
  }, [state.beds, state.rooms, state.buildings]);

  useEffect(() => {
    if (preselectedBedId) {
      const target = state.beds.find((b) => b.id === preselectedBedId);
      const room = target ? state.rooms.find((r) => r.id === target.roomId) : undefined;
      setEditingTenant(null);
      setFullName('');
      setMobile('');
      setEmergencyContact('');
      setPermanentAddress('');
      setGovIdRef('');
      setBedId(preselectedBedId);
      setCheckInDate(getTodayISO());
      setExpectedCheckoutDate('');
      setAgreementEndDate('');
      setMonthlyRent(room?.monthlyRentPerBed || 8000);
      setSecurityDeposit((room?.monthlyRentPerBed || 8000) * 2);
      setFoodCharges(0);
      setAdditionalCharges(0);
      setDepositReceived(true);
      setDepositRefundStatus('Held');
      setStatus('Active');
      setDueDay(state.workspace.rentDueDay || 5);
      setNotes('');
      setFormError('');
      setFormOpen(true);
      onClearPreselect();
    }
  }, [preselectedBedId, state.beds, state.rooms, state.workspace.rentDueDay, onClearPreselect]);

  useEffect(() => {
    if (preselectedTenantId) {
      setProfileTenantId(preselectedTenantId);
      onClearPreselect();
    }
  }, [preselectedTenantId, onClearPreselect]);

  const tenantRows = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return state.tenants
      .filter((t) => {
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (buildingFilter !== 'all' && t.buildingId !== buildingFilter) return false;
        if (q) {
          const hay = `${t.fullName} ${t.mobile} ${t.roomNumber} ${t.bedLabel}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((t) => {
        const invoices = state.rentInvoices.filter((inv) => inv.tenantId === t.id);
        const outstanding = invoices.reduce((s, inv) => s + Math.max(0, inv.totalDue - inv.amountPaid), 0);
        const lastPayment = state.payments
          .filter((p) => p.tenantId === t.id)
          .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))[0];
        return { tenant: t, outstanding, lastPayment };
      });
  }, [state, statusFilter, buildingFilter, globalSearch]);

  const openNewTenant = () => {
    const first = availableBeds[0];
    setEditingTenant(null);
    setFullName('');
    setMobile('');
    setEmergencyContact('');
    setPermanentAddress('');
    setGovIdRef('');
    setBedId(first?.bed.id || '');
    setCheckInDate(getTodayISO());
    setExpectedCheckoutDate('');
    setAgreementEndDate('');
    setMonthlyRent(first?.room?.monthlyRentPerBed || 8000);
    setSecurityDeposit((first?.room?.monthlyRentPerBed || 8000) * 2);
    setFoodCharges(0);
    setAdditionalCharges(0);
    setDepositReceived(true);
    setDepositRefundStatus('Held');
    setStatus('Active');
    setDueDay(state.workspace.rentDueDay || 5);
    setNotes('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditTenant = (t: Tenant) => {
    setEditingTenant(t);
    setFullName(t.fullName);
    setMobile(t.mobile);
    setEmergencyContact(t.emergencyContact);
    setPermanentAddress(t.permanentAddress);
    setGovIdRef(t.govIdRef);
    setBedId(t.bedId);
    setCheckInDate(t.checkInDate);
    setExpectedCheckoutDate(t.expectedCheckoutDate);
    setAgreementEndDate(t.agreementEndDate);
    setMonthlyRent(t.monthlyRent);
    setSecurityDeposit(t.securityDeposit);
    setFoodCharges(t.foodCharges);
    setAdditionalCharges(t.additionalCharges);
    setDepositReceived(t.depositReceived);
    setDepositRefundStatus(t.depositRefundStatus);
    setStatus(t.status);
    setDueDay(t.dueDay);
    setNotes(t.notes);
    setFormError('');
    setFormOpen(true);
  };

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setFormError('Full name is required.');
      return;
    }
    if (!mobile.trim()) {
      setFormError('Mobile number is required.');
      return;
    }

    if (editingTenant) {
      onUpdateTenant({
        ...editingTenant,
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        emergencyContact: emergencyContact.trim(),
        permanentAddress: permanentAddress.trim(),
        govIdRef: govIdRef.trim(),
        checkInDate,
        expectedCheckoutDate,
        agreementEndDate,
        monthlyRent: Math.max(0, Number(monthlyRent) || 0),
        securityDeposit: Math.max(0, Number(securityDeposit) || 0),
        foodCharges: Math.max(0, Number(foodCharges) || 0),
        additionalCharges: Math.max(0, Number(additionalCharges) || 0),
        depositReceived,
        depositRefundStatus,
        status,
        dueDay: Math.max(1, Math.min(28, Number(dueDay) || 5)),
        notes: notes.trim(),
      });
      setFormOpen(false);
      return;
    }

    const bed = state.beds.find((b) => b.id === bedId);
    const room = bed ? state.rooms.find((r) => r.id === bed.roomId) : undefined;
    if (!bed || !room) {
      setFormError('Please select a vacant or reserved bed.');
      return;
    }

    const newTenant: Tenant = {
      id: generateId('ten'),
      ownerId: state.workspace.ownerId,
      fullName: fullName.trim(),
      mobile: mobile.trim(),
      emergencyContact: emergencyContact.trim(),
      permanentAddress: permanentAddress.trim(),
      govIdRef: govIdRef.trim(),
      buildingId: room.buildingId,
      floorNumber: room.floorNumber,
      roomId: room.id,
      roomNumber: room.roomNumber,
      bedId: bed.id,
      bedLabel: bed.bedLabel,
      checkInDate,
      expectedCheckoutDate,
      actualCheckoutDate: '',
      agreementEndDate,
      monthlyRent: Math.max(0, Number(monthlyRent) || 0),
      securityDeposit: Math.max(0, Number(securityDeposit) || 0),
      foodCharges: Math.max(0, Number(foodCharges) || 0),
      additionalCharges: Math.max(0, Number(additionalCharges) || 0),
      depositReceived,
      depositRefundStatus: 'Held',
      status: status === 'Checked Out' ? 'Active' : status,
      dueDay: Math.max(1, Math.min(28, Number(dueDay) || 5)),
      notes: notes.trim(),
    };
    onCheckInTenant(newTenant);
    setFormOpen(false);
  };

  const profileTenant = state.tenants.find((t) => t.id === profileTenantId) || null;
  const profilePayments = profileTenant
    ? state.payments.filter((p) => p.tenantId === profileTenant.id).sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
    : [];
  const profileInvoices = profileTenant
    ? state.rentInvoices.filter((i) => i.tenantId === profileTenant.id).sort((a, b) => b.monthKey.localeCompare(a.monthKey))
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Tenant Roster & History</h2>
          <p className="text-xs text-slate-400">
            {state.tenants.filter((t) => t.status === 'Active').length} active ·{' '}
            {state.tenants.filter((t) => t.status === 'Notice Period').length} notice period ·{' '}
            {state.tenants.filter((t) => t.status === 'Checked Out').length} checked out (history preserved)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onOpenImport} className={btnSecondaryCls}>
            <Upload className="w-4 h-4" />
            Import CSV
          </button>
          <button type="button" onClick={openNewTenant} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            Add Tenant / Check-in
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1 p-1 bg-[#0E172A]/85 border border-white/[0.09] rounded-lg">
          {(['all', 'Active', 'Notice Period', 'Checked Out'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-[#04101F] font-semibold' : 'text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              {st === 'all' ? 'All' : st}
            </button>
          ))}
        </div>
        <select
          aria-label="Filter tenants by building"
          value={buildingFilter}
          onChange={(e) => setBuildingFilter(e.target.value)}
          className="rounded-lg border border-white/[0.09] bg-[#0E172A]/85 px-3 py-2 text-xs font-medium text-slate-200 cursor-pointer"
        >
          <option value="all">All Buildings</option>
          {state.buildings.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </div>

      {tenantRows.length === 0 ? (
        <EmptyState
          title="No tenants found"
          description="Check in your first tenant to automatically update bed occupancy, monthly rent expectations, and dashboard KPIs."
          actionLabel={availableBeds.length > 0 ? 'Add First Tenant' : undefined}
          onAction={availableBeds.length > 0 ? openNewTenant : undefined}
          icon={<Users className="w-5 h-5" />}
        />
      ) : (
        <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.04] border-b border-white/[0.09] text-xs text-slate-300">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Tenant</th>
                  <th className="text-left font-medium px-4 py-3">Room / Bed</th>
                  <th className="text-left font-medium px-4 py-3">Check-in</th>
                  <th className="text-left font-medium px-4 py-3">Status</th>
                  <th className="text-right font-medium px-4 py-3">Monthly Total</th>
                  <th className="text-right font-medium px-4 py-3">Outstanding</th>
                  <th className="text-right font-medium px-4 py-3">Deposit</th>
                  <th className="text-right font-medium px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {tenantRows.map(({ tenant: t, outstanding }) => {
                  const bld = state.buildings.find((b) => b.id === t.buildingId);
                  return (
                    <tr key={t.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setProfileTenantId(t.id)}
                          className="text-left cursor-pointer group"
                        >
                          <p className="font-medium text-white group-hover:text-cyan-200">{t.fullName}</p>
                          <p className="text-xs text-slate-400 font-mono">{t.mobile}</p>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300">
                        <p className="font-medium text-slate-100">Room {t.roomNumber} · Bed {t.bedLabel}</p>
                        <p className="text-slate-400">{bld?.name || '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-300 tabular-nums">
                        {formatDateIN(t.checkInDate)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusText tone={t.status === 'Active' ? 'green' : t.status === 'Notice Period' ? 'amber' : 'slate'}>
                          {t.status}
                        </StatusText>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-white">
                        {formatINR(t.monthlyRent + t.foodCharges + t.additionalCharges)}
                      </td>
                      <td className={`px-4 py-3 text-right font-mono tabular-nums ${outstanding > 0 ? 'text-rose-400 font-semibold' : 'text-slate-400'}`}>
                        {formatINR(outstanding)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs">
                        <p className="font-mono tabular-nums text-slate-200">{formatINR(t.securityDeposit)}</p>
                        <p className="text-slate-400">{t.depositRefundStatus}</p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditTenant(t)}
                            aria-label={`Edit ${t.fullName}`}
                            className="p-1.5 rounded-md text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {t.status !== 'Checked Out' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setTransferModal(t);
                                  setTransferBedId(availableBeds[0]?.bed.id || '');
                                  setTransferRent(availableBeds[0]?.room?.monthlyRentPerBed || t.monthlyRent);
                                }}
                                aria-label={`Transfer ${t.fullName}`}
                                title="Transfer bed"
                                className="p-1.5 rounded-md text-slate-400 hover:bg-white/[0.06] hover:text-cyan-200 cursor-pointer"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCheckoutModal(t);
                                  setCheckoutDate(getTodayISO());
                                  setCheckoutRefund('Pending Refund');
                                  setCheckoutMaint(false);
                                }}
                                aria-label={`Check out ${t.fullName}`}
                                title="Check out"
                                className="p-1.5 rounded-md text-rose-400 hover:bg-rose-500/12 cursor-pointer"
                              >
                                <LogOut className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tenant Add/Edit Modal */}
      <Modal
        open={formOpen}
        title={editingTenant ? `Edit Tenant · ${editingTenant.fullName}` : 'Check-in New Tenant'}
        subtitle="Adding a tenant automatically marks the bed occupied and updates occupancy & rent projections."
        onClose={() => setFormOpen(false)}
        wide
      >
        <form onSubmit={submitForm} className="space-y-5">
          {formError && <p className="text-xs text-rose-400 bg-rose-500/12 border border-rose-400/30 rounded-lg px-3 py-2">{formError}</p>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <input className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Rohan Deshmukh" />
            </Field>
            <Field label="Mobile Number" required>
              <input className={inputCls} value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="10-digit mobile" />
            </Field>
            <Field label="Emergency Contact">
              <input className={inputCls} value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} placeholder="Parent / guardian phone" />
            </Field>
            <Field label="Govt. ID Reference (optional)" hint="Store masked reference only (e.g. AADHAAR-XXXX-1234)">
              <input className={inputCls} value={govIdRef} onChange={(e) => setGovIdRef(e.target.value)} placeholder="Reference number only" />
            </Field>
            <div className="md:col-span-2">
              <Field label="Permanent Address">
                <input className={inputCls} value={permanentAddress} onChange={(e) => setPermanentAddress(e.target.value)} />
              </Field>
            </div>

            {!editingTenant && (
              <div className="md:col-span-2">
                <Field label="Assign Bed" required>
                  <select
                    className={inputCls}
                    value={bedId}
                    onChange={(e) => {
                      setBedId(e.target.value);
                      const target = availableBeds.find((x) => x.bed.id === e.target.value);
                      if (target?.room) {
                        setMonthlyRent(target.room.monthlyRentPerBed);
                        setSecurityDeposit(target.room.monthlyRentPerBed * 2);
                      }
                    }}
                  >
                    <option value="">Select vacant or reserved bed...</option>
                    {availableBeds.map(({ bed, room, building }) => (
                      <option key={bed.id} value={bed.id}>
                        {building?.name} · Room {room?.roomNumber} · Bed {bed.bedLabel} ({room?.sharingType} · {formatINR(room?.monthlyRentPerBed || 0)}/mo)
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            )}

            <Field label="Check-in Date" required>
              <input type="date" className={inputCls} value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} />
            </Field>
            <Field label="Expected Checkout Date">
              <input type="date" className={inputCls} value={expectedCheckoutDate} onChange={(e) => setExpectedCheckoutDate(e.target.value)} />
            </Field>
            <Field label="Agreement End Date">
              <input type="date" className={inputCls} value={agreementEndDate} onChange={(e) => setAgreementEndDate(e.target.value)} />
            </Field>
            <Field label="Rent Due Day (1–28)">
              <input type="number" min={1} max={28} className={inputCls} value={dueDay} onChange={(e) => setDueDay(Number(e.target.value))} />
            </Field>
            <Field label="Monthly Rent (₹)" required>
              <input type="number" min={0} className={`${inputCls} font-mono`} value={monthlyRent} onChange={(e) => setMonthlyRent(Number(e.target.value))} />
            </Field>
            <Field label="Food / Mess Charges (₹/mo)">
              <input type="number" min={0} className={`${inputCls} font-mono`} value={foodCharges} onChange={(e) => setFoodCharges(Number(e.target.value))} />
            </Field>
            <Field label="Additional Charges (₹/mo)">
              <input type="number" min={0} className={`${inputCls} font-mono`} value={additionalCharges} onChange={(e) => setAdditionalCharges(Number(e.target.value))} />
            </Field>
            <Field label="Security Deposit (₹ — Liability)">
              <input type="number" min={0} className={`${inputCls} font-mono`} value={securityDeposit} onChange={(e) => setSecurityDeposit(Number(e.target.value))} />
            </Field>
            <Field label="Tenant Status">
              <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as TenantStatus)}>
                <option value="Active">Active</option>
                <option value="Notice Period">Notice Period</option>
                {editingTenant && <option value="Checked Out">Checked Out</option>}
              </select>
            </Field>
            <Field label="Deposit Status">
              <select className={inputCls} value={depositRefundStatus} onChange={(e) => setDepositRefundStatus(e.target.value as DepositRefundStatus)}>
                <option value="Held">Held</option>
                <option value="Pending Refund">Pending Refund</option>
                <option value="Refunded">Refunded</option>
                <option value="Forfeited">Forfeited</option>
              </select>
            </Field>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-200">
            <input type="checkbox" checked={depositReceived} onChange={(e) => setDepositReceived(e.target.checked)} className="rounded border-white/[0.14]" />
            Security deposit has been received (tracked separately as a liability)
          </label>
          <Field label="Notes">
            <textarea className={inputCls} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>{editingTenant ? 'Save Tenant' : 'Complete Check-in'}</button>
          </div>
        </form>
      </Modal>

      {/* Transfer Bed Modal */}
      <Modal
        open={Boolean(transferModal)}
        title={`Transfer ${transferModal?.fullName || ''}`}
        subtitle={transferModal ? `Currently Room ${transferModal.roomNumber} · Bed ${transferModal.bedLabel}` : ''}
        onClose={() => setTransferModal(null)}
      >
        <div className="space-y-4">
          <Field label="Select New Bed">
            <select
              className={inputCls}
              value={transferBedId}
              onChange={(e) => {
                setTransferBedId(e.target.value);
                const t = availableBeds.find((x) => x.bed.id === e.target.value);
                if (t?.room) setTransferRent(t.room.monthlyRentPerBed);
              }}
            >
              {availableBeds.length === 0 && <option value="">No vacant beds available</option>}
              {availableBeds.map(({ bed, room, building }) => (
                <option key={bed.id} value={bed.id}>
                  {building?.name} · Room {room?.roomNumber} · Bed {bed.bedLabel} ({formatINR(room?.monthlyRentPerBed || 0)}/mo)
                </option>
              ))}
            </select>
          </Field>
          <Field label="New Monthly Rent (₹)">
            <input type="number" min={0} className={`${inputCls} font-mono`} value={transferRent} onChange={(e) => setTransferRent(Number(e.target.value))} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTransferModal(null)} className={btnSecondaryCls}>Cancel</button>
            <button
              type="button"
              disabled={!transferBedId || !transferModal}
              onClick={() => {
                if (transferModal && transferBedId) {
                  onTransferTenant(transferModal.id, transferBedId, transferRent);
                }
                setTransferModal(null);
              }}
              className={btnPrimaryCls}
            >
              Confirm Transfer
            </button>
          </div>
        </div>
      </Modal>

      {/* Checkout Modal */}
      <Modal
        open={Boolean(checkoutModal)}
        title={`Record Checkout · ${checkoutModal?.fullName || ''}`}
        subtitle="Past tenant and payment history will be preserved. The bed will become vacant automatically."
        onClose={() => setCheckoutModal(null)}
      >
        <div className="space-y-4">
          <Field label="Actual Checkout Date">
            <input type="date" className={inputCls} value={checkoutDate} onChange={(e) => setCheckoutDate(e.target.value)} />
          </Field>
          <Field label="Security Deposit Refund Status">
            <select className={inputCls} value={checkoutRefund} onChange={(e) => setCheckoutRefund(e.target.value as DepositRefundStatus)}>
              <option value="Pending Refund">Pending Refund</option>
              <option value="Refunded">Refunded</option>
              <option value="Held">Held (Dispute / Settlement)</option>
              <option value="Forfeited">Forfeited</option>
            </select>
          </Field>
          <label className="inline-flex items-center gap-2 text-sm text-slate-200">
            <input type="checkbox" checked={checkoutMaint} onChange={(e) => setCheckoutMaint(e.target.checked)} className="rounded border-white/[0.14]" />
            Mark bed for maintenance / cleaning instead of vacant
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCheckoutModal(null)} className={btnSecondaryCls}>Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (checkoutModal) {
                  onCheckoutTenant(checkoutModal.id, checkoutDate, checkoutRefund, checkoutMaint);
                }
                setCheckoutModal(null);
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-rose-500 hover:bg-rose-400 rounded-lg cursor-pointer"
            >
              Complete Checkout
            </button>
          </div>
        </div>
      </Modal>

      {/* Tenant Profile Drawer */}
      <SlideDrawer
        open={Boolean(profileTenant)}
        title={profileTenant?.fullName || ''}
        subtitle={profileTenant ? `Room ${profileTenant.roomNumber} · Bed ${profileTenant.bedLabel} · ${profileTenant.status}` : ''}
        onClose={() => setProfileTenantId(null)}
      >
        {profileTenant && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white/[0.04] rounded-lg p-3">
                <p className="text-slate-400">Mobile</p>
                <p className="font-mono font-medium text-slate-100 mt-0.5">{profileTenant.mobile}</p>
              </div>
              <div className="bg-white/[0.04] rounded-lg p-3">
                <p className="text-slate-400">Emergency Contact</p>
                <p className="font-mono font-medium text-slate-100 mt-0.5">{profileTenant.emergencyContact || '—'}</p>
              </div>
              <div className="bg-white/[0.04] rounded-lg p-3">
                <p className="text-slate-400">Check-in</p>
                <p className="font-mono font-medium text-slate-100 mt-0.5">{formatDateIN(profileTenant.checkInDate)}</p>
              </div>
              <div className="bg-white/[0.04] rounded-lg p-3">
                <p className="text-slate-400">Agreement End</p>
                <p className="font-mono font-medium text-slate-100 mt-0.5">{formatDateIN(profileTenant.agreementEndDate)}</p>
              </div>
              <div className="bg-white/[0.04] rounded-lg p-3">
                <p className="text-slate-400">Monthly Total</p>
                <p className="font-mono font-semibold text-white mt-0.5">
                  {formatINR(profileTenant.monthlyRent + profileTenant.foodCharges + profileTenant.additionalCharges)}
                </p>
              </div>
              <div className="bg-white/[0.04] rounded-lg p-3">
                <p className="text-slate-400">Security Deposit</p>
                <p className="font-mono font-semibold text-slate-100 mt-0.5">
                  {formatINR(profileTenant.securityDeposit)} ({profileTenant.depositRefundStatus})
                </p>
              </div>
            </div>

            {profileTenant.permanentAddress && (
              <div className="text-xs text-slate-300">
                <p className="font-semibold text-slate-200 mb-0.5">Permanent Address</p>
                <p>{profileTenant.permanentAddress}</p>
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold text-slate-200 mb-2">Monthly Dues</h3>
              {profileInvoices.length === 0 ? (
                <p className="text-xs text-slate-400">No invoices generated for this tenant yet.</p>
              ) : (
                <div className="border border-white/[0.09] rounded-lg divide-y divide-white/[0.06] text-xs">
                  {profileInvoices.map((inv) => (
                    <div key={inv.id} className="px-3 py-2 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-slate-100">{inv.monthKey}</p>
                        <p className="text-slate-400">Due {formatDateIN(inv.dueDate)}</p>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <p className="text-slate-100">{formatINR(inv.amountPaid)} / {formatINR(inv.totalDue)}</p>
                        <StatusText tone={inv.status === 'Paid' ? 'green' : inv.status === 'Overdue' ? 'red' : 'amber'}>
                          {inv.status}
                        </StatusText>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-200 mb-2">Payment History</h3>
              {profilePayments.length === 0 ? (
                <p className="text-xs text-slate-400">No payments recorded yet.</p>
              ) : (
                <div className="border border-white/[0.09] rounded-lg divide-y divide-white/[0.06] text-xs">
                  {profilePayments.map((p) => (
                    <div key={p.id} className="px-3 py-2 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-slate-100">{p.receiptNumber} · {p.mode}</p>
                        <p className="text-slate-400">{formatDateIN(p.paymentDate)}{p.reference ? ` · ${p.reference}` : ''}</p>
                      </div>
                      <span className="font-mono font-semibold text-emerald-300 tabular-nums">{formatINR(p.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </SlideDrawer>
    </div>
  );
}
