import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AppDataState,
  Bed,
  Building,
  DocumentRecord,
  Expense,
  InventoryItem,
  MaintenanceRequest,
  OtherIncome,
  OwnerWorkspace,
  Payment,
  RentInvoice,
  Room,
  SalaryPayment,
  Staff,
  Tenant,
} from '../types';
import { createEmptyState } from '../utils/analytics';
import { db, handleFirestoreError, OperationType } from './firebase';

const LOCAL_STORAGE_KEY = 'advika_pg_local_state_v1';

export type SubCollectionKey =
  | 'buildings'
  | 'rooms'
  | 'beds'
  | 'tenants'
  | 'rentInvoices'
  | 'payments'
  | 'otherIncome'
  | 'expenses'
  | 'staff'
  | 'salaryPayments'
  | 'maintenance'
  | 'inventory'
  | 'documents';

const ALL_SUBCOLLECTIONS: SubCollectionKey[] = [
  'buildings',
  'rooms',
  'beds',
  'tenants',
  'rentInvoices',
  'payments',
  'otherIncome',
  'expenses',
  'staff',
  'salaryPayments',
  'maintenance',
  'inventory',
  'documents',
];

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) clean[k] = v;
  }
  return clean;
}

export function loadLocalState(): AppDataState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createEmptyState('local_owner');
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    const base = createEmptyState('local_owner');
    return {
      workspace: {
        ...base.workspace,
        ...(parsed.workspace || {}),
        sharingDefaults: {
          ...base.workspace.sharingDefaults,
          ...(parsed.workspace?.sharingDefaults || {}),
        },
        notificationPrefs: {
          ...base.workspace.notificationPrefs,
          ...(parsed.workspace?.notificationPrefs || {}),
        },
      },
      buildings: Array.isArray(parsed.buildings) ? parsed.buildings : [],
      rooms: Array.isArray(parsed.rooms) ? parsed.rooms : [],
      beds: Array.isArray(parsed.beds) ? parsed.beds : [],
      tenants: Array.isArray(parsed.tenants) ? parsed.tenants : [],
      rentInvoices: Array.isArray(parsed.rentInvoices) ? parsed.rentInvoices : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      otherIncome: Array.isArray(parsed.otherIncome) ? parsed.otherIncome : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
      salaryPayments: Array.isArray(parsed.salaryPayments) ? parsed.salaryPayments : [],
      maintenance: Array.isArray(parsed.maintenance) ? parsed.maintenance : [],
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
    };
  } catch {
    return createEmptyState('local_owner');
  }
}

export function saveLocalState(state: AppDataState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not persist to localStorage:', err);
  }
}

export function clearLocalState(): void {
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export async function loadCloudState(uid: string): Promise<AppDataState | null> {
  const rootPath = `owners/${uid}`;
  try {
    const wsSnap = await getDoc(doc(db, 'owners', uid));
    if (!wsSnap.exists()) {
      return null;
    }
    const base = createEmptyState(uid);
    const wsData = wsSnap.data() as Partial<OwnerWorkspace>;
    const nextState: AppDataState = {
      ...base,
      workspace: {
        ...base.workspace,
        ...wsData,
        ownerId: uid,
        sharingDefaults: {
          ...base.workspace.sharingDefaults,
          ...(wsData.sharingDefaults || {}),
        },
        notificationPrefs: {
          ...base.workspace.notificationPrefs,
          ...(wsData.notificationPrefs || {}),
        },
      },
    };

    const results = await Promise.all(
      ALL_SUBCOLLECTIONS.map(async (key) => {
        const path = `owners/${uid}/${key}`;
        try {
          const q = query(
            collection(db, 'owners', uid, key),
            where('ownerId', '==', uid),
            limit(500)
          );
          const snap = await getDocs(q);
          const rows = snap.docs.map((d) => ({ ...(d.data() as Record<string, unknown>), id: d.id }));
          return { key, rows };
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, path);
        }
      })
    );

    for (const r of results) {
      if (r.key === 'buildings') nextState.buildings = r.rows as unknown as Building[];
      if (r.key === 'rooms') nextState.rooms = r.rows as unknown as Room[];
      if (r.key === 'beds') nextState.beds = r.rows as unknown as Bed[];
      if (r.key === 'tenants') nextState.tenants = r.rows as unknown as Tenant[];
      if (r.key === 'rentInvoices') nextState.rentInvoices = r.rows as unknown as RentInvoice[];
      if (r.key === 'payments') nextState.payments = r.rows as unknown as Payment[];
      if (r.key === 'otherIncome') nextState.otherIncome = r.rows as unknown as OtherIncome[];
      if (r.key === 'expenses') nextState.expenses = r.rows as unknown as Expense[];
      if (r.key === 'staff') nextState.staff = r.rows as unknown as Staff[];
      if (r.key === 'salaryPayments') nextState.salaryPayments = r.rows as unknown as SalaryPayment[];
      if (r.key === 'maintenance') nextState.maintenance = r.rows as unknown as MaintenanceRequest[];
      if (r.key === 'inventory') nextState.inventory = r.rows as unknown as InventoryItem[];
      if (r.key === 'documents') nextState.documents = r.rows as unknown as DocumentRecord[];
    }
    return nextState;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, rootPath);
  }
}

export async function saveCloudWorkspace(uid: string, workspace: OwnerWorkspace, isCreate = false): Promise<void> {
  const path = `owners/${uid}`;
  try {
    const ref = doc(db, 'owners', uid);
    const payload = stripUndefined({
      ownerId: uid,
      pgName: (workspace.pgName || 'Advika Boys PG').slice(0, 120),
      ownerName: (workspace.ownerName || '').slice(0, 120),
      phone: (workspace.phone || '').slice(0, 24),
      email: (workspace.email || '').slice(0, 160),
      address: (workspace.address || '').slice(0, 300),
      city: (workspace.city || '').slice(0, 80),
      startDate: (workspace.startDate || '').slice(0, 20),
      onboardingComplete: Boolean(workspace.onboardingComplete),
      isDemoData: Boolean(workspace.isDemoData),
      rentDueDay: Math.max(1, Math.min(28, Number(workspace.rentDueDay) || 5)),
      sharingDefaults: workspace.sharingDefaults,
      facilities: (workspace.facilities || []).slice(0, 30),
      customFacilities: (workspace.customFacilities || []).slice(0, 30),
      customExpenseCategories: (workspace.customExpenseCategories || []).slice(0, 30),
      notificationPrefs: workspace.notificationPrefs,
      updatedAt: serverTimestamp(),
      ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    });
    if (isCreate) {
      await setDoc(ref, payload);
    } else {
      await setDoc(ref, payload, { merge: true });
    }
  } catch (err) {
    handleFirestoreError(err, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

const APPEND_ONLY_COLLECTIONS = new Set<SubCollectionKey>(['payments', 'otherIncome', 'salaryPayments', 'documents']);

export async function upsertCloudDoc(
  uid: string,
  col: SubCollectionKey,
  id: string,
  data: Record<string, unknown>,
  isCreate: boolean
): Promise<void> {
  const path = `owners/${uid}/${col}/${id}`;
  try {
    const ref = doc(db, 'owners', uid, col, id);
    const { id: _ignored, createdAt: _c, updatedAt: _u, ...rest } = data;
    void _ignored;
    void _c;
    void _u;

    const payload = stripUndefined({
      ...rest,
      ownerId: uid,
      ...(APPEND_ONLY_COLLECTIONS.has(col)
        ? { createdAt: serverTimestamp() }
        : isCreate
          ? { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
          : { updatedAt: serverTimestamp() }),
    });

    if (isCreate || APPEND_ONLY_COLLECTIONS.has(col)) {
      await setDoc(ref, payload);
    } else {
      await setDoc(ref, payload, { merge: true });
    }
  } catch (err) {
    handleFirestoreError(err, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCloudDoc(uid: string, col: SubCollectionKey, id: string): Promise<void> {
  const path = `owners/${uid}/${col}/${id}`;
  try {
    await deleteDoc(doc(db, 'owners', uid, col, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * Push a complete local AppDataState snapshot into Cloud Firestore in safe batches.
 */
export async function pushStateToCloud(uid: string, state: AppDataState): Promise<void> {
  await saveCloudWorkspace(uid, { ...state.workspace, ownerId: uid }, true);

  const ops: { col: SubCollectionKey; id: string; data: Record<string, unknown> }[] = [];
  for (const col of ALL_SUBCOLLECTIONS) {
    const items = state[col] as unknown as Array<Record<string, unknown> & { id: string }>;
    for (const item of items) {
      ops.push({ col, id: item.id, data: item });
    }
  }

  // Firestore batch limit is 500 writes
  const chunkSize = 400;
  for (let i = 0; i < ops.length; i += chunkSize) {
    const batch = writeBatch(db);
    const chunk = ops.slice(i, i + chunkSize);
    for (const op of chunk) {
      const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = op.data;
      void _id;
      void _c;
      void _u;
      const ref = doc(db, 'owners', uid, op.col, op.id);
      batch.set(
        ref,
        stripUndefined({
          ...rest,
          ownerId: uid,
          createdAt: serverTimestamp(),
          ...(APPEND_ONLY_COLLECTIONS.has(op.col) ? {} : { updatedAt: serverTimestamp() }),
        })
      );
    }
    await batch.commit();
  }
}
