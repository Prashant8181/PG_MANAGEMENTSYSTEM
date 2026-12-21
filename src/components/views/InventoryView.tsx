import { useState } from 'react';
import { Edit2, Package, Plus, Trash2, Upload } from 'lucide-react';
import {
  INVENTORY_CATEGORIES,
  type AppDataState,
  type InventoryCondition,
  type InventoryItem,
} from '../../types';
import { formatDateIN, formatINR, generateId, getTodayISO } from '../../utils/format';
import { btnPrimaryCls, btnSecondaryCls, ConfirmDialog, EmptyState, Field, inputCls, Modal, StatusText } from '../ui';

interface InventoryViewProps {
  state: AppDataState;
  globalSearch: string;
  onSaveItem: (item: InventoryItem, isCreate: boolean) => void;
  onDeleteItem: (itemId: string) => void;
  onOpenImport: () => void;
}

export function InventoryView({ state, globalSearch, onSaveItem, onDeleteItem, onOpenImport }: InventoryViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [confirmDel, setConfirmDel] = useState<InventoryItem | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Beds');
  const [quantity, setQuantity] = useState(1);
  const [buildingId, setBuildingId] = useState(state.buildings[0]?.id || '');
  const [floorRoom, setFloorRoom] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(getTodayISO());
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [condition, setCondition] = useState<InventoryCondition>('Good');
  const [warrantyExpiry, setWarrantyExpiry] = useState('');
  const [maintenanceHistory, setMaintenanceHistory] = useState('');

  const items = state.inventory.filter((item) => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return true;
    return `${item.name} ${item.category} ${item.floorRoom}`.toLowerCase().includes(q);
  });

  const totalValue = state.inventory.reduce((s, i) => s + (i.purchasePrice || 0), 0);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCategory('Beds');
    setQuantity(1);
    setBuildingId(state.buildings[0]?.id || '');
    setFloorRoom('');
    setPurchaseDate(getTodayISO());
    setPurchasePrice(0);
    setCondition('Good');
    setWarrantyExpiry('');
    setMaintenanceHistory('');
    setModalOpen(true);
  };

  const openEdit = (i: InventoryItem) => {
    setEditing(i);
    setName(i.name);
    setCategory(i.category);
    setQuantity(i.quantity);
    setBuildingId(i.buildingId);
    setFloorRoom(i.floorRoom);
    setPurchaseDate(i.purchaseDate);
    setPurchasePrice(i.purchasePrice);
    setCondition(i.condition);
    setWarrantyExpiry(i.warrantyExpiry);
    setMaintenanceHistory(i.maintenanceHistory);
    setModalOpen(true);
  };

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !buildingId) return;
    onSaveItem(
      {
        id: editing?.id || generateId('inv'),
        ownerId: state.workspace.ownerId,
        name: name.trim(),
        category,
        quantity: Math.max(0, Number(quantity) || 0),
        buildingId,
        floorRoom: floorRoom.trim(),
        purchaseDate,
        purchasePrice: Math.max(0, Number(purchasePrice) || 0),
        condition,
        warrantyExpiry,
        maintenanceHistory: maintenanceHistory.trim(),
      },
      !editing
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Inventory & Assets</h2>
          <p className="text-xs text-slate-400">
            Total tracked value: <span className="font-mono font-semibold text-white">{formatINR(totalValue)}</span>
            {' · '}
            {state.inventory.reduce((s, i) => s + i.quantity, 0)} total units
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onOpenImport} className={btnSecondaryCls}>
            <Upload className="w-4 h-4" />
            Import CSV
          </button>
          <button type="button" disabled={state.buildings.length === 0} onClick={openAdd} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            Add Asset
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No assets tracked yet"
          description="Track beds, mattresses, ACs, geysers, CCTV cameras, and appliances with condition and warranty dates."
          actionLabel={state.buildings.length > 0 ? 'Add First Asset' : undefined}
          onAction={state.buildings.length > 0 ? openAdd : undefined}
          icon={<Package className="w-5 h-5" />}
        />
      ) : (
        <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.04] border-b border-white/[0.09] text-xs text-slate-300">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Item</th>
                  <th className="text-left font-medium px-4 py-3">Building / Location</th>
                  <th className="text-right font-medium px-4 py-3">Qty</th>
                  <th className="text-left font-medium px-4 py-3">Condition</th>
                  <th className="text-left font-medium px-4 py-3">Warranty Expiry</th>
                  <th className="text-right font-medium px-4 py-3">Purchase Value</th>
                  <th className="text-right font-medium px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{item.name}</p>
                      <p className="text-xs text-slate-400">{item.category}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      {state.buildings.find((b) => b.id === item.buildingId)?.name}
                      {item.floorRoom ? ` · ${item.floorRoom}` : ''}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{item.quantity}</td>
                    <td className="px-4 py-3">
                      <StatusText tone={item.condition === 'New' || item.condition === 'Good' ? 'green' : item.condition === 'Needs Repair' ? 'amber' : 'red'}>
                        {item.condition}
                      </StatusText>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-300">{formatDateIN(item.warrantyExpiry)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-white">{formatINR(item.purchasePrice)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => openEdit(item)} aria-label={`Edit ${item.name}`} className="p-1.5 text-slate-400 hover:bg-white/[0.06] rounded cursor-pointer">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => setConfirmDel(item)} aria-label={`Delete ${item.name}`} className="p-1.5 text-rose-400 hover:bg-rose-500/12 rounded cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} title={editing ? `Edit ${editing.name}` : 'Add Inventory Asset'} onClose={() => setModalOpen(false)}>
        <form onSubmit={submitForm} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Item Name" required><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Split AC 1.5 Ton" /></Field>
            <Field label="Category">
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
                {INVENTORY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Quantity"><input type="number" min={0} className={`${inputCls} font-mono`} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /></Field>
            <Field label="Building" required>
              <select className={inputCls} value={buildingId} onChange={(e) => setBuildingId(e.target.value)}>
                {state.buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Floor / Room"><input className={inputCls} value={floorRoom} onChange={(e) => setFloorRoom(e.target.value)} placeholder="e.g. Room 101" /></Field>
            <Field label="Condition">
              <select className={inputCls} value={condition} onChange={(e) => setCondition(e.target.value as InventoryCondition)}>
                <option value="New">New</option>
                <option value="Good">Good</option>
                <option value="Needs Repair">Needs Repair</option>
                <option value="Damaged">Damaged</option>
                <option value="Retired">Retired</option>
              </select>
            </Field>
            <Field label="Purchase Date"><input type="date" className={inputCls} value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} /></Field>
            <Field label="Purchase Price (₹)"><input type="number" min={0} className={`${inputCls} font-mono`} value={purchasePrice} onChange={(e) => setPurchasePrice(Number(e.target.value))} /></Field>
            <Field label="Warranty Expiry"><input type="date" className={inputCls} value={warrantyExpiry} onChange={(e) => setWarrantyExpiry(e.target.value)} /></Field>
          </div>
          <Field label="Maintenance History / Notes"><textarea className={inputCls} rows={2} value={maintenanceHistory} onChange={(e) => setMaintenanceHistory(e.target.value)} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>{editing ? 'Save Asset' : 'Add Asset'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDel)}
        title={`Delete "${confirmDel?.name}"?`}
        message="This permanently removes the inventory item from tracking."
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDel(null)}
        onConfirm={() => {
          if (confirmDel) onDeleteItem(confirmDel.id);
          setConfirmDel(null);
        }}
      />
    </div>
  );
}
