import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type {
  AppDataState,
  Bed,
  Building,
  DepositRefundStatus,
  DocumentRecord,
  Expense,
  InventoryItem,
  MaintenanceRequest,
  NavTab,
  OtherIncome,
  OwnerWorkspace,
  Payment,
  RentInvoice,
  Room,
  SalaryPayment,
  Staff,
  Tenant,
} from './types';
import { computeAlerts, computeInvoiceStatus, createEmptyState } from './utils/analytics';
import { buildSampleDemoState } from './utils/demoData';
import { buildDueDateForMonth, generateId, getCurrentMonthKey, getTodayISO } from './utils/format';
import { auth, signInWithGoogle, signOutUser, testConnection } from './services/firebase';
import {
  clearLocalState,
  deleteCloudDoc,
  loadCloudState,
  loadLocalState,
  pushStateToCloud,
  saveCloudWorkspace,
  saveLocalState,
  upsertCloudDoc,
} from './services/store';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OnboardingWizard } from './components/OnboardingWizard';
import { NAV_ITEMS, Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { OverviewView } from './components/views/OverviewView';
import { PropertiesView } from './components/views/PropertiesView';
import { RoomsBedsView } from './components/views/RoomsBedsView';
import { TenantsView } from './components/views/TenantsView';
import { RentPaymentsView } from './components/views/RentPaymentsView';
import { ExpensesView } from './components/views/ExpensesView';
import { ProfitLossView } from './components/views/ProfitLossView';
import { StaffView } from './components/views/StaffView';
import { MaintenanceView } from './components/views/MaintenanceView';
import { InventoryView } from './components/views/InventoryView';
import { DocumentsView } from './components/views/DocumentsView';
import { ReportsView } from './components/views/ReportsView';
import { SettingsView } from './components/views/SettingsView';
import { BulkImportModal } from './components/BulkImportModal';
import { MotionPage } from './components/MotionPrimitives';
import type { ImportEntityType, ParsedImportResult } from './utils/bulkImport';

function MainApp() {
  const anchorMonth = getCurrentMonthKey();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncBanner, setSyncBanner] = useState<string | null>(null);

  const [state, setState] = useState<AppDataState>(() => {
    const local = loadLocalState();
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !local.workspace.onboardingComplete) {
      return {
        ...local,
        workspace: { ...local.workspace, onboardingComplete: true },
      };
    }
    return local;
  });

  const [showWizardForce, setShowWizardForce] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(anchorMonth);
  const [preselectedBedId, setPreselectedBedId] = useState<string | null>(null);
  const [preselectedTenantId, setPreselectedTenantId] = useState<string | null>(null);
  const [importModal, setImportModal] = useState<{ open: boolean; type: ImportEntityType }>({
    open: false,
    type: 'rooms',
  });

  // Startup connection check & Auth listener
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setSyncing(true);
        try {
          const cloud = await loadCloudState(nextUser.uid);
          if (cloud) {
            setState(cloud);
            saveLocalState(cloud);
          } else {
            setSyncBanner('Signed in! Your cloud workspace is empty. Click "Push Local Data" in Settings or complete setup to save to Cloud Firestore.');
          }
        } catch (err) {
          console.error('Failed loading cloud state:', err);
        } finally {
          setSyncing(false);
        }
      }
    });
    return unsub;
  }, []);

  // Persist to localStorage automatically on state change
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  const ownerUid = user?.uid || null;

  const showToast = useCallback((msg: string) => {
    setSyncBanner(msg);
    setTimeout(() => setSyncBanner(null), 4000);
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      showToast(`Sign in cancelled or failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    showToast('Signed out. Changes are now stored locally on this device.');
  };

  const handleSyncLocalToCloud = async () => {
    if (!ownerUid) return;
    setSyncing(true);
    try {
      await pushStateToCloud(ownerUid, state);
      showToast('All workspace data synced to Cloud Firestore.');
    } catch (err) {
      showToast(`Cloud sync failed: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setSyncing(false);
    }
  };

  // Onboarding complete
  const handleCompleteOnboarding = async (nextState: AppDataState) => {
    const uid = ownerUid || 'local_owner';
    const finalized: AppDataState = {
      ...nextState,
      workspace: { ...nextState.workspace, ownerId: uid, onboardingComplete: true },
    };
    setState(finalized);
    setShowWizardForce(false);
    setActiveTab('overview');
    if (ownerUid) {
      setSyncing(true);
      try {
        await pushStateToCloud(ownerUid, finalized);
        showToast('Setup saved to Cloud Firestore.');
      } finally {
        setSyncing(false);
      }
    }
  };

  const handleLoadDemo = async () => {
    const demo = buildSampleDemoState(ownerUid || 'local_owner');
    setState(demo);
    setShowWizardForce(false);
    setActiveTab('overview');
    showToast('Loaded sample demo data for Advika Boys PG. You can edit or reset anytime in Settings.');
  };

  const handleResetWorkspace = () => {
    clearLocalState();
    setState(createEmptyState(ownerUid || 'local_owner'));
    setShowWizardForce(true);
    setActiveTab('overview');
  };

  const handleOpenImport = useCallback((type: ImportEntityType = 'rooms') => {
    setImportModal({ open: true, type });
  }, []);

  const handleConfirmImport = useCallback(
    (result: ParsedImportResult) => {
      const uid = ownerUid || state.workspace.ownerId || 'local_owner';
      const updatedBedMap = new Map(result.bedsToUpdate.map((b) => [b.id, b]));
      const importingFromOnboarding = !state.workspace.onboardingComplete || showWizardForce;
      const shouldFinishOnboarding =
        importingFromOnboarding && (result.buildingsToAdd.length > 0 || result.roomsToAdd.length > 0);

      setState((prev) => {
        const nextBeds = [
          ...prev.beds.map((b) => updatedBedMap.get(b.id) || b),
          ...result.bedsToAdd,
        ];
        return {
          ...prev,
          workspace: shouldFinishOnboarding
            ? { ...prev.workspace, ownerId: uid, onboardingComplete: true, isDemoData: false }
            : prev.workspace,
          buildings: [...prev.buildings, ...result.buildingsToAdd],
          rooms: [...prev.rooms, ...result.roomsToAdd],
          beds: nextBeds,
          tenants: [...result.tenantsToAdd, ...prev.tenants],
          expenses: [...result.expensesToAdd, ...prev.expenses],
          staff: [...result.staffToAdd, ...prev.staff],
          inventory: [...result.inventoryToAdd, ...prev.inventory],
        };
      });

      if (shouldFinishOnboarding) {
        setShowWizardForce(false);
        setActiveTab('overview');
      }

      if (ownerUid) {
        if (shouldFinishOnboarding) {
          void saveCloudWorkspace(
            ownerUid,
            { ...state.workspace, ownerId: ownerUid, onboardingComplete: true, isDemoData: false },
            false
          );
        }
        result.buildingsToAdd.forEach((b) =>
          void upsertCloudDoc(ownerUid, 'buildings', b.id, b as unknown as Record<string, unknown>, true)
        );
        result.roomsToAdd.forEach((r) =>
          void upsertCloudDoc(ownerUid, 'rooms', r.id, r as unknown as Record<string, unknown>, true)
        );
        result.bedsToAdd.forEach((b) =>
          void upsertCloudDoc(ownerUid, 'beds', b.id, b as unknown as Record<string, unknown>, true)
        );
        result.bedsToUpdate.forEach((b) =>
          void upsertCloudDoc(ownerUid, 'beds', b.id, b as unknown as Record<string, unknown>, false)
        );
        result.tenantsToAdd.forEach((t) =>
          void upsertCloudDoc(ownerUid, 'tenants', t.id, t as unknown as Record<string, unknown>, true)
        );
        result.expensesToAdd.forEach((e) =>
          void upsertCloudDoc(ownerUid, 'expenses', e.id, e as unknown as Record<string, unknown>, true)
        );
        result.staffToAdd.forEach((s) =>
          void upsertCloudDoc(ownerUid, 'staff', s.id, s as unknown as Record<string, unknown>, true)
        );
        result.inventoryToAdd.forEach((i) =>
          void upsertCloudDoc(ownerUid, 'inventory', i.id, i as unknown as Record<string, unknown>, true)
        );
      }

      showToast(
        `Imported ${result.validCount} record${result.validCount === 1 ? '' : 's'} into ${state.workspace.pgName || 'Advika Boys PG'}.`
      );
    },
    [ownerUid, showWizardForce, showToast, state.workspace]
  );

  // CRUD Mutations
  const handleSaveWorkspace = (ws: OwnerWorkspace) => {
    setState((prev) => ({ ...prev, workspace: ws }));
    if (ownerUid) void saveCloudWorkspace(ownerUid, ws, false);
  };

  const handleSaveBuilding = (building: Building, isCreate: boolean) => {
    setState((prev) => ({
      ...prev,
      buildings: isCreate
        ? [...prev.buildings, building]
        : prev.buildings.map((b) => (b.id === building.id ? building : b)),
    }));
    if (ownerUid) void upsertCloudDoc(ownerUid, 'buildings', building.id, building as unknown as Record<string, unknown>, isCreate);
  };

  const handleDeleteBuilding = (buildingId: string) => {
    const roomsToDrop = state.rooms.filter((r) => r.buildingId === buildingId);
    const bedsToDrop = state.beds.filter((b) => b.buildingId === buildingId);
    setState((prev) => ({
      ...prev,
      buildings: prev.buildings.filter((b) => b.id !== buildingId),
      rooms: prev.rooms.filter((r) => r.buildingId !== buildingId),
      beds: prev.beds.filter((b) => b.buildingId !== buildingId),
    }));
    if (ownerUid) {
      void deleteCloudDoc(ownerUid, 'buildings', buildingId);
      roomsToDrop.forEach((r) => void deleteCloudDoc(ownerUid, 'rooms', r.id));
      bedsToDrop.forEach((b) => void deleteCloudDoc(ownerUid, 'beds', b.id));
    }
  };

  const handleSaveRoom = (room: Room, isCreate: boolean, desiredBedCount: number) => {
    const labels = 'ABCDEFGHIJKLMNOPQRST';
    setState((prev) => {
      const nextRooms = isCreate
        ? [...prev.rooms, room]
        : prev.rooms.map((r) => (r.id === room.id ? room : r));

      const existingRoomBeds = prev.beds
        .filter((b) => b.roomId === room.id)
        .sort((a, b) => a.bedLabel.localeCompare(b.bedLabel));

      let nextBeds = [...prev.beds];
      const addedBeds: Bed[] = [];
      const removedBeds: Bed[] = [];

      if (desiredBedCount > existingRoomBeds.length) {
        for (let i = existingRoomBeds.length; i < desiredBedCount; i++) {
          const newBed: Bed = {
            id: generateId('bed'),
            ownerId: prev.workspace.ownerId,
            buildingId: room.buildingId,
            roomId: room.id,
            bedLabel: labels[i] || `B${i + 1}`,
            status: room.status === 'maintenance' ? 'maintenance' : 'vacant',
            notes: '',
          };
          addedBeds.push(newBed);
          nextBeds.push(newBed);
        }
      } else if (desiredBedCount < existingRoomBeds.length) {
        const toRemoveCount = existingRoomBeds.length - desiredBedCount;
        const removable = existingRoomBeds.filter((b) => b.status !== 'occupied').reverse().slice(0, toRemoveCount);
        const dropIds = new Set(removable.map((b) => b.id));
        removedBeds.push(...removable);
        nextBeds = nextBeds.filter((b) => !dropIds.has(b.id));
      }

      if (ownerUid) {
        void upsertCloudDoc(ownerUid, 'rooms', room.id, room as unknown as Record<string, unknown>, isCreate);
        addedBeds.forEach((b) => void upsertCloudDoc(ownerUid, 'beds', b.id, b as unknown as Record<string, unknown>, true));
        removedBeds.forEach((b) => void deleteCloudDoc(ownerUid, 'beds', b.id));
      }

      return { ...prev, rooms: nextRooms, beds: nextBeds };
    });
  };

  const handleDeleteRoom = (roomId: string) => {
    const bedsToDrop = state.beds.filter((b) => b.roomId === roomId);
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((r) => r.id !== roomId),
      beds: prev.beds.filter((b) => b.roomId !== roomId),
    }));
    if (ownerUid) {
      void deleteCloudDoc(ownerUid, 'rooms', roomId);
      bedsToDrop.forEach((b) => void deleteCloudDoc(ownerUid, 'beds', b.id));
    }
  };

  const handleUpdateBed = (bed: Bed) => {
    setState((prev) => ({ ...prev, beds: prev.beds.map((b) => (b.id === bed.id ? bed : b)) }));
    if (ownerUid) void upsertCloudDoc(ownerUid, 'beds', bed.id, bed as unknown as Record<string, unknown>, false);
  };

  const handleCheckInTenant = (tenant: Tenant) => {
    const updatedBed = state.beds.find((b) => b.id === tenant.bedId);
    setState((prev) => ({
      ...prev,
      tenants: [tenant, ...prev.tenants],
      beds: prev.beds.map((b) =>
        b.id === tenant.bedId ? { ...b, status: 'occupied', tenantId: tenant.id } : b
      ),
    }));
    if (ownerUid) {
      void upsertCloudDoc(ownerUid, 'tenants', tenant.id, tenant as unknown as Record<string, unknown>, true);
      if (updatedBed) {
        void upsertCloudDoc(ownerUid, 'beds', updatedBed.id, { ...updatedBed, status: 'occupied', tenantId: tenant.id }, false);
      }
    }
  };

  const handleUpdateTenant = (tenant: Tenant) => {
    setState((prev) => ({ ...prev, tenants: prev.tenants.map((t) => (t.id === tenant.id ? tenant : t)) }));
    if (ownerUid) void upsertCloudDoc(ownerUid, 'tenants', tenant.id, tenant as unknown as Record<string, unknown>, false);
  };

  const handleTransferTenant = (tenantId: string, newBedId: string, newMonthlyRent: number) => {
    const tenant = state.tenants.find((t) => t.id === tenantId);
    const oldBed = tenant ? state.beds.find((b) => b.id === tenant.bedId) : undefined;
    const newBed = state.beds.find((b) => b.id === newBedId);
    const newRoom = newBed ? state.rooms.find((r) => r.id === newBed.roomId) : undefined;
    if (!tenant || !newBed || !newRoom) return;

    const updatedTenant: Tenant = {
      ...tenant,
      buildingId: newRoom.buildingId,
      floorNumber: newRoom.floorNumber,
      roomId: newRoom.id,
      roomNumber: newRoom.roomNumber,
      bedId: newBed.id,
      bedLabel: newBed.bedLabel,
      monthlyRent: newMonthlyRent,
    };

    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => (t.id === tenantId ? updatedTenant : t)),
      beds: prev.beds.map((b) => {
        if (b.id === tenant.bedId) return { ...b, status: 'vacant', tenantId: '' };
        if (b.id === newBedId) return { ...b, status: 'occupied', tenantId: tenant.id };
        return b;
      }),
    }));

    if (ownerUid) {
      void upsertCloudDoc(ownerUid, 'tenants', updatedTenant.id, updatedTenant as unknown as Record<string, unknown>, false);
      if (oldBed) void upsertCloudDoc(ownerUid, 'beds', oldBed.id, { ...oldBed, status: 'vacant', tenantId: '' }, false);
      void upsertCloudDoc(ownerUid, 'beds', newBed.id, { ...newBed, status: 'occupied', tenantId: tenant.id }, false);
    }
  };

  const handleCheckoutTenant = (
    tenantId: string,
    actualDate: string,
    refundStatus: DepositRefundStatus,
    markMaintenance: boolean
  ) => {
    const tenant = state.tenants.find((t) => t.id === tenantId);
    if (!tenant) return;
    const oldBed = state.beds.find((b) => b.id === tenant.bedId);
    const updatedTenant: Tenant = {
      ...tenant,
      status: 'Checked Out',
      actualCheckoutDate: actualDate,
      depositRefundStatus: refundStatus,
    };
    const nextBedStatus = markMaintenance ? 'maintenance' : 'vacant';

    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => (t.id === tenantId ? updatedTenant : t)),
      beds: prev.beds.map((b) =>
        b.id === tenant.bedId ? { ...b, status: nextBedStatus, tenantId: '' } : b
      ),
    }));

    if (ownerUid) {
      void upsertCloudDoc(ownerUid, 'tenants', updatedTenant.id, updatedTenant as unknown as Record<string, unknown>, false);
      if (oldBed) void upsertCloudDoc(ownerUid, 'beds', oldBed.id, { ...oldBed, status: nextBedStatus, tenantId: '' }, false);
    }
  };

  const handleGenerateMonthlyDues = (monthKey: string): number => {
    const active = state.tenants.filter((t) => t.status !== 'Checked Out');
    const created: RentInvoice[] = [];
    const todayISO = getTodayISO();

    for (const t of active) {
      const exists = state.rentInvoices.some((inv) => inv.tenantId === t.id && inv.monthKey === monthKey);
      if (exists) continue;
      const total = t.monthlyRent + t.foodCharges + t.additionalCharges;
      const dueDate = buildDueDateForMonth(monthKey, t.dueDay || state.workspace.rentDueDay);
      created.push({
        id: generateId('inv'),
        ownerId: state.workspace.ownerId,
        tenantId: t.id,
        tenantName: t.fullName,
        buildingId: t.buildingId,
        roomNumber: t.roomNumber,
        bedLabel: t.bedLabel,
        monthKey,
        dueDate,
        rentAmount: t.monthlyRent,
        foodCharges: t.foodCharges,
        additionalCharges: t.additionalCharges,
        totalDue: total,
        amountPaid: 0,
        status: computeInvoiceStatus(total, 0, dueDate, todayISO),
        notes: '',
      });
    }

    if (created.length > 0) {
      setState((prev) => ({ ...prev, rentInvoices: [...prev.rentInvoices, ...created] }));
      if (ownerUid) {
        created.forEach((inv) => void upsertCloudDoc(ownerUid, 'rentInvoices', inv.id, inv as unknown as Record<string, unknown>, true));
      }
    }
    return created.length;
  };

  const handleRecordPayment = (payment: Payment, invoiceId?: string) => {
    const todayISO = getTodayISO();
    let updatedInvoice: RentInvoice | null = null;
    setState((prev) => {
      const nextInvoices = prev.rentInvoices.map((inv) => {
        if (invoiceId && inv.id === invoiceId && !payment.isAdvance) {
          const newPaid = inv.amountPaid + payment.amount;
          const nextInv: RentInvoice = {
            ...inv,
            amountPaid: newPaid,
            status: computeInvoiceStatus(inv.totalDue, newPaid, inv.dueDate, todayISO),
          };
          updatedInvoice = nextInv;
          return nextInv;
        }
        return inv;
      });
      return {
        ...prev,
        payments: [payment, ...prev.payments],
        rentInvoices: nextInvoices,
      };
    });

    if (ownerUid) {
      void upsertCloudDoc(ownerUid, 'payments', payment.id, payment as unknown as Record<string, unknown>, true);
      if (updatedInvoice) {
        const ui = updatedInvoice as RentInvoice;
        void upsertCloudDoc(ownerUid, 'rentInvoices', ui.id, ui as unknown as Record<string, unknown>, false);
      }
    }
  };

  const handleDeletePayment = (paymentId: string) => {
    const target = state.payments.find((p) => p.id === paymentId);
    if (!target) return;
    const todayISO = getTodayISO();
    let updatedInv: RentInvoice | null = null;
    setState((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== paymentId),
      rentInvoices: prev.rentInvoices.map((inv) => {
        if (target.invoiceId && inv.id === target.invoiceId && !target.isAdvance) {
          const newPaid = Math.max(0, inv.amountPaid - target.amount);
          updatedInv = { ...inv, amountPaid: newPaid, status: computeInvoiceStatus(inv.totalDue, newPaid, inv.dueDate, todayISO) };
          return updatedInv;
        }
        return inv;
      }),
    }));
    if (ownerUid) {
      void deleteCloudDoc(ownerUid, 'payments', paymentId);
      if (updatedInv) {
        const ui = updatedInv as RentInvoice;
        void upsertCloudDoc(ownerUid, 'rentInvoices', ui.id, ui as unknown as Record<string, unknown>, false);
      }
    }
  };

  const handleSaveExpense = (expense: Expense, isCreate: boolean) => {
    setState((prev) => ({
      ...prev,
      expenses: isCreate ? [expense, ...prev.expenses] : prev.expenses.map((e) => (e.id === expense.id ? expense : e)),
    }));
    if (ownerUid) void upsertCloudDoc(ownerUid, 'expenses', expense.id, expense as unknown as Record<string, unknown>, isCreate);
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
    if (ownerUid) void deleteCloudDoc(ownerUid, 'expenses', id);
  };

  const handleAddOtherIncome = (item: OtherIncome) => {
    setState((prev) => ({ ...prev, otherIncome: [item, ...prev.otherIncome] }));
    if (ownerUid) void upsertCloudDoc(ownerUid, 'otherIncome', item.id, item as unknown as Record<string, unknown>, true);
  };

  const handleDeleteOtherIncome = (id: string) => {
    setState((prev) => ({ ...prev, otherIncome: prev.otherIncome.filter((i) => i.id !== id) }));
    if (ownerUid) void deleteCloudDoc(ownerUid, 'otherIncome', id);
  };

  const handleSaveStaff = (staff: Staff, isCreate: boolean) => {
    setState((prev) => ({
      ...prev,
      staff: isCreate ? [staff, ...prev.staff] : prev.staff.map((s) => (s.id === staff.id ? staff : s)),
    }));
    if (ownerUid) void upsertCloudDoc(ownerUid, 'staff', staff.id, staff as unknown as Record<string, unknown>, isCreate);
  };

  const handleDeleteStaff = (id: string) => {
    setState((prev) => ({ ...prev, staff: prev.staff.filter((s) => s.id !== id) }));
    if (ownerUid) void deleteCloudDoc(ownerUid, 'staff', id);
  };

  const handlePaySalary = (payment: SalaryPayment) => {
    setState((prev) => ({ ...prev, salaryPayments: [payment, ...prev.salaryPayments] }));
    if (ownerUid) void upsertCloudDoc(ownerUid, 'salaryPayments', payment.id, payment as unknown as Record<string, unknown>, true);
  };

  const handleSaveTicket = (ticket: MaintenanceRequest, isCreate: boolean) => {
    setState((prev) => ({
      ...prev,
      maintenance: isCreate ? [ticket, ...prev.maintenance] : prev.maintenance.map((m) => (m.id === ticket.id ? ticket : m)),
    }));
    if (ownerUid) void upsertCloudDoc(ownerUid, 'maintenance', ticket.id, ticket as unknown as Record<string, unknown>, isCreate);
  };

  const handleDeleteTicket = (id: string) => {
    setState((prev) => ({ ...prev, maintenance: prev.maintenance.filter((m) => m.id !== id) }));
    if (ownerUid) void deleteCloudDoc(ownerUid, 'maintenance', id);
  };

  const handleLinkTicketToExpense = (ticketId: string) => {
    const ticket = state.maintenance.find((m) => m.id === ticketId);
    if (!ticket || ticket.linkedExpenseId || ticket.actualCost <= 0) return;
    const exp: Expense = {
      id: generateId('exp'),
      ownerId: state.workspace.ownerId,
      title: `Maintenance: ${ticket.title}`,
      category: 'Maintenance',
      expenseType: 'Variable',
      amount: ticket.actualCost,
      date: getTodayISO(),
      monthKey: getCurrentMonthKey(),
      buildingId: ticket.buildingId,
      paymentMethod: 'UPI',
      vendor: ticket.assignedTo || 'Maintenance vendor',
      linkedMaintenanceId: ticket.id,
      notes: ticket.description,
    };
    const updatedTicket: MaintenanceRequest = { ...ticket, linkedExpenseId: exp.id };
    setState((prev) => ({
      ...prev,
      expenses: [exp, ...prev.expenses],
      maintenance: prev.maintenance.map((m) => (m.id === ticketId ? updatedTicket : m)),
    }));
    if (ownerUid) {
      void upsertCloudDoc(ownerUid, 'expenses', exp.id, exp as unknown as Record<string, unknown>, true);
      void upsertCloudDoc(ownerUid, 'maintenance', ticket.id, updatedTicket as unknown as Record<string, unknown>, false);
    }
    showToast('Maintenance cost posted once to Expenses ledger.');
  };

  const handleSaveInventory = (item: InventoryItem, isCreate: boolean) => {
    setState((prev) => ({
      ...prev,
      inventory: isCreate ? [item, ...prev.inventory] : prev.inventory.map((i) => (i.id === item.id ? item : i)),
    }));
    if (ownerUid) void upsertCloudDoc(ownerUid, 'inventory', item.id, item as unknown as Record<string, unknown>, isCreate);
  };

  const handleDeleteInventory = (id: string) => {
    setState((prev) => ({ ...prev, inventory: prev.inventory.filter((i) => i.id !== id) }));
    if (ownerUid) void deleteCloudDoc(ownerUid, 'inventory', id);
  };

  const handleAddDocument = (doc: DocumentRecord) => {
    setState((prev) => ({ ...prev, documents: [doc, ...prev.documents] }));
    if (ownerUid) void upsertCloudDoc(ownerUid, 'documents', doc.id, doc as unknown as Record<string, unknown>, true);
  };

  const handleDeleteDocument = (id: string) => {
    setState((prev) => ({ ...prev, documents: prev.documents.filter((d) => d.id !== id) }));
    if (ownerUid) void deleteCloudDoc(ownerUid, 'documents', id);
  };

  const alerts = useMemo(() => computeAlerts(state, getTodayISO()), [state]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#060B17] flex items-center justify-center">
        <p className="text-sm text-cyan-200/80 font-mono">Loading Advika Boys PG...</p>
      </div>
    );
  }

  if (!state.workspace.onboardingComplete || showWizardForce) {
    return (
      <>
        <OnboardingWizard
          ownerId={ownerUid || 'local_owner'}
          initialState={state}
          onComplete={handleCompleteOnboarding}
          onLoadDemo={handleLoadDemo}
          onOpenImport={handleOpenImport}
        />
        <BulkImportModal
          open={importModal.open}
          defaultType={importModal.type}
          state={state}
          onClose={() => setImportModal((prev) => ({ ...prev, open: false }))}
          onConfirmImport={handleConfirmImport}
        />
      </>
    );
  }

  const pageTitle = NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Overview';

  return (
    <div className="min-h-screen flex bg-[#060B17] bg-canvas-dots text-slate-100">
      <Sidebar
        pgName={state.workspace.pgName}
        activeTab={activeTab}
        onSelect={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        user={user}
        syncing={syncing}
        isDemoData={state.workspace.isDemoData}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          pageTitle={pageTitle}
          searchQuery={globalSearch}
          onSearchChange={setGlobalSearch}
          selectedMonth={selectedMonth}
          anchorMonth={anchorMonth}
          onMonthChange={setSelectedMonth}
          alerts={alerts}
          onNavigate={setActiveTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          ownerName={state.workspace.ownerName}
        />

        <AnimatePresence>
          {syncBanner && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mx-4 lg:mx-7 mt-4 rounded-xl border border-cyan-400/30 bg-[#0E1B33]/92 backdrop-blur-md px-4 py-2.5 text-xs text-cyan-50 flex items-center justify-between gap-2 shadow-lg shadow-black/40 no-print"
            >
              <span>{syncBanner}</span>
              <button type="button" onClick={() => setSyncBanner(null)} className="text-slate-400 hover:text-white font-semibold cursor-pointer">
                ×
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 px-4 lg:px-7 py-6 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <MotionPage pageKey={activeTab}>
          {activeTab === 'overview' && (
            <OverviewView
              state={state}
              selectedMonth={selectedMonth}
              onNavigate={setActiveTab}
              onQuickAddTenant={() => {
                const vacant = state.beds.find((b) => b.status === 'vacant');
                if (vacant) setPreselectedBedId(vacant.id);
                setActiveTab('tenants');
              }}
              onLoadDemo={handleLoadDemo}
              onOpenImport={handleOpenImport}
            />
          )}

          {activeTab === 'properties' && (
            <PropertiesView
              state={state}
              selectedMonth={selectedMonth}
              onSaveBuilding={handleSaveBuilding}
              onDeleteBuilding={handleDeleteBuilding}
              onSaveRoom={handleSaveRoom}
              onDeleteRoom={handleDeleteRoom}
              onUpdateBed={handleUpdateBed}
              onAssignTenantToBed={(bedId) => {
                setPreselectedBedId(bedId);
                setActiveTab('tenants');
              }}
              onOpenTenant={(tid) => {
                setPreselectedTenantId(tid);
                setActiveTab('tenants');
              }}
              onOpenImport={handleOpenImport}
            />
          )}

          {activeTab === 'rooms' && (
            <RoomsBedsView
              state={state}
              globalSearch={globalSearch}
              onSaveRoom={handleSaveRoom}
              onUpdateBed={handleUpdateBed}
              onAssignTenantToBed={(bedId) => {
                setPreselectedBedId(bedId);
                setActiveTab('tenants');
              }}
            />
          )}

          {activeTab === 'tenants' && (
            <TenantsView
              state={state}
              globalSearch={globalSearch}
              preselectedBedId={preselectedBedId}
              preselectedTenantId={preselectedTenantId}
              onClearPreselect={() => {
                setPreselectedBedId(null);
                setPreselectedTenantId(null);
              }}
              onCheckInTenant={handleCheckInTenant}
              onUpdateTenant={handleUpdateTenant}
              onTransferTenant={handleTransferTenant}
              onCheckoutTenant={handleCheckoutTenant}
              onOpenImport={() => handleOpenImport('tenants')}
            />
          )}

          {activeTab === 'rent' && (
            <RentPaymentsView
              state={state}
              selectedMonth={selectedMonth}
              globalSearch={globalSearch}
              onGenerateMonthlyDues={handleGenerateMonthlyDues}
              onRecordPayment={handleRecordPayment}
              onDeletePayment={handleDeletePayment}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesView
              state={state}
              selectedMonth={selectedMonth}
              globalSearch={globalSearch}
              onSaveExpense={handleSaveExpense}
              onDeleteExpense={handleDeleteExpense}
              onOpenImport={() => handleOpenImport('expenses')}
            />
          )}

          {activeTab === 'pnl' && (
            <ProfitLossView
              state={state}
              selectedMonth={selectedMonth}
              onAddOtherIncome={handleAddOtherIncome}
              onDeleteOtherIncome={handleDeleteOtherIncome}
            />
          )}

          {activeTab === 'staff' && (
            <StaffView
              state={state}
              selectedMonth={selectedMonth}
              onSaveStaff={handleSaveStaff}
              onDeleteStaff={handleDeleteStaff}
              onPaySalary={handlePaySalary}
              onOpenImport={() => handleOpenImport('staff')}
            />
          )}

          {activeTab === 'maintenance' && (
            <MaintenanceView
              state={state}
              globalSearch={globalSearch}
              onSaveTicket={handleSaveTicket}
              onDeleteTicket={handleDeleteTicket}
              onLinkToExpense={handleLinkTicketToExpense}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryView
              state={state}
              globalSearch={globalSearch}
              onSaveItem={handleSaveInventory}
              onDeleteItem={handleDeleteInventory}
              onOpenImport={() => handleOpenImport('inventory')}
            />
          )}

          {activeTab === 'documents' && (
            <DocumentsView
              state={state}
              globalSearch={globalSearch}
              onAddDocument={handleAddDocument}
              onDeleteDocument={handleDeleteDocument}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView state={state} selectedMonth={selectedMonth} />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              state={state}
              isSignedIn={Boolean(ownerUid)}
              onSaveWorkspace={handleSaveWorkspace}
              onReopenOnboarding={() => setShowWizardForce(true)}
              onLoadDemo={handleLoadDemo}
              onResetWorkspace={handleResetWorkspace}
              onSyncLocalToCloud={handleSyncLocalToCloud}
              onOpenImport={handleOpenImport}
            />
          )}
            </MotionPage>
          </AnimatePresence>
        </main>
      </div>

      <BulkImportModal
        open={importModal.open}
        defaultType={importModal.type}
        state={state}
        onClose={() => setImportModal((prev) => ({ ...prev, open: false }))}
        onConfirmImport={handleConfirmImport}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <MainApp />
      </MotionConfig>
    </ErrorBoundary>
  );
}
