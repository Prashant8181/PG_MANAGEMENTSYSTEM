import { useMemo, useState } from 'react';
import { BedDouble, Edit2, Plus } from 'lucide-react';
import type { AppDataState, Bed, BedStatus, Room, SharingType } from '../../types';
import { SHARING_BED_DEFAULTS } from '../../types';
import { formatINR, generateId } from '../../utils/format';
import { btnPrimaryCls, btnSecondaryCls, EmptyState, Field, inputCls, Modal, StatusText } from '../ui';

interface RoomsBedsViewProps {
  state: AppDataState;
  globalSearch: string;
  onSaveRoom: (room: Room, isCreate: boolean, desiredBedCount: number) => void;
  onUpdateBed: (bed: Bed) => void;
  onAssignTenantToBed: (bedId: string) => void;
}

export function RoomsBedsView({
  state,
  globalSearch,
  onSaveRoom,
  onUpdateBed,
  onAssignTenantToBed,
}: RoomsBedsViewProps) {
  const [buildingFilter, setBuildingFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | BedStatus>('all');
  const [sharingFilter, setSharingFilter] = useState<'all' | SharingType>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);

  const [bldId, setBldId] = useState(state.buildings[0]?.id || '');
  const [floor, setFloor] = useState(1);
  const [roomNumber, setRoomNumber] = useState('');
  const [roomType, setRoomType] = useState('Standard');
  const [sharingType, setSharingType] = useState<SharingType>('Double');
  const [bedCount, setBedCount] = useState(2);
  const [rent, setRent] = useState(state.workspace.sharingDefaults.Double || 8000);
  const [formError, setFormError] = useState('');

  const rows = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const roomMap = new Map(state.rooms.map((r) => [r.id, r]));
    const bldMap = new Map(state.buildings.map((b) => [b.id, b]));
    const tenantMap = new Map(state.tenants.map((t) => [t.id, t]));

    return state.beds
      .map((bed) => {
        const room = roomMap.get(bed.roomId);
        const building = bldMap.get(bed.buildingId);
        const tenant = bed.tenantId ? tenantMap.get(bed.tenantId) : undefined;
        return { bed, room, building, tenant };
      })
      .filter(({ bed, room, building, tenant }) => {
        if (!room || !building) return false;
        if (buildingFilter !== 'all' && building.id !== buildingFilter) return false;
        if (statusFilter !== 'all' && bed.status !== statusFilter) return false;
        if (sharingFilter !== 'all' && room.sharingType !== sharingFilter) return false;
        if (q) {
          const hay = `${building.name} ${room.roomNumber} ${bed.bedLabel} ${tenant?.fullName || ''} ${room.sharingType}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const bCmp = (a.building?.name || '').localeCompare(b.building?.name || '');
        if (bCmp !== 0) return bCmp;
        const rCmp = (a.room?.roomNumber || '').localeCompare(b.room?.roomNumber || '', undefined, { numeric: true });
        if (rCmp !== 0) return rCmp;
        return a.bed.bedLabel.localeCompare(b.bed.bedLabel);
      });
  }, [state, buildingFilter, statusFilter, sharingFilter, globalSearch]);

  const openAddRoom = () => {
    setEditingRoom(null);
    setBldId(state.buildings[0]?.id || '');
    setFloor(1);
    setRoomNumber('');
    setRoomType('Standard');
    setSharingType('Double');
    setBedCount(2);
    setRent(state.workspace.sharingDefaults.Double || 8000);
    setFormError('');
    setModalOpen(true);
  };

  const openEditRoom = (r: Room) => {
    setEditingRoom(r);
    setBldId(r.buildingId);
    setFloor(r.floorNumber);
    setRoomNumber(r.roomNumber);
    setRoomType(r.roomType);
    setSharingType(r.sharingType);
    setBedCount(r.bedCount);
    setRent(r.monthlyRentPerBed);
    setFormError('');
    setModalOpen(true);
  };

  const submitRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bldId) {
      setFormError('Select a building first.');
      return;
    }
    if (!roomNumber.trim()) {
      setFormError('Room number is required.');
      return;
    }
    const occupiedInRoom = editingRoom
      ? state.beds.filter((b) => b.roomId === editingRoom.id && b.status === 'occupied').length
      : 0;
    const count = Math.max(1, Math.min(20, Number(bedCount) || 1));
    if (count < occupiedInRoom) {
      setFormError(`Cannot reduce beds below ${occupiedInRoom} occupied bed(s).`);
      return;
    }
    onSaveRoom(
      {
        id: editingRoom?.id || generateId('rm'),
        ownerId: state.workspace.ownerId,
        buildingId: bldId,
        floorNumber: Math.max(0, Number(floor) || 0),
        roomNumber: roomNumber.trim(),
        roomType: roomType.trim() || 'Standard',
        sharingType,
        bedCount: count,
        monthlyRentPerBed: Math.max(0, Number(rent) || 0),
        status: editingRoom?.status || 'active',
        notes: editingRoom?.notes || '',
      },
      !editingRoom,
      count
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Rooms & Beds Inventory</h2>
          <p className="text-xs text-slate-400">Filter every individual bed across all buildings and update status or pricing</p>
        </div>
        <button
          type="button"
          disabled={state.buildings.length === 0}
          onClick={openAddRoom}
          className={btnPrimaryCls}
        >
          <Plus className="w-4 h-4" />
          Add Room
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filter by building"
          value={buildingFilter}
          onChange={(e) => setBuildingFilter(e.target.value)}
          className="rounded-lg border border-white/[0.09] bg-[#0E172A]/85 px-3 py-2 text-xs font-medium text-slate-200 cursor-pointer"
        >
          <option value="all">All Buildings</option>
          {state.buildings.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>

        <select
          aria-label="Filter by sharing type"
          value={sharingFilter}
          onChange={(e) => setSharingFilter(e.target.value as 'all' | SharingType)}
          className="rounded-lg border border-white/[0.09] bg-[#0E172A]/85 px-3 py-2 text-xs font-medium text-slate-200 cursor-pointer"
        >
          <option value="all">All Sharing Types</option>
          <option value="Single">Single</option>
          <option value="Double">Double</option>
          <option value="Triple">Triple</option>
          <option value="Four">Four</option>
          <option value="Custom">Custom</option>
        </select>

        <div className="flex items-center gap-1 p-1 bg-[#0E172A]/85 border border-white/[0.09] rounded-lg">
          {(['all', 'vacant', 'occupied', 'reserved', 'maintenance'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                statusFilter === st ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-[#04101F] font-semibold' : 'text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No beds match your filter"
          description={state.buildings.length === 0 ? 'Add a building first inside Properties to create rooms and beds.' : 'Try changing filters or add a new room.'}
          icon={<BedDouble className="w-5 h-5" />}
        />
      ) : (
        <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.04] border-b border-white/[0.09] text-xs text-slate-300">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Building</th>
                  <th className="text-left font-medium px-4 py-3">Floor / Room</th>
                  <th className="text-left font-medium px-4 py-3">Bed</th>
                  <th className="text-left font-medium px-4 py-3">Sharing</th>
                  <th className="text-left font-medium px-4 py-3">Status</th>
                  <th className="text-left font-medium px-4 py-3">Occupant</th>
                  <th className="text-right font-medium px-4 py-3">Monthly Rent</th>
                  <th className="text-right font-medium px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {rows.map(({ bed, room, building, tenant }) => (
                  <tr key={bed.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="px-4 py-2.5 text-slate-100 font-medium">{building?.name}</td>
                    <td className="px-4 py-2.5 text-slate-300">
                      F{room?.floorNumber} · Room {room?.roomNumber}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-white">{bed.bedLabel}</td>
                    <td className="px-4 py-2.5 text-slate-300">{room?.sharingType}</td>
                    <td className="px-4 py-2.5">
                      <StatusText
                        tone={
                          bed.status === 'occupied'
                            ? 'green'
                            : bed.status === 'reserved'
                              ? 'amber'
                              : bed.status === 'maintenance'
                                ? 'red'
                                : 'slate'
                        }
                      >
                        {bed.status.charAt(0).toUpperCase() + bed.status.slice(1)}
                      </StatusText>
                    </td>
                    <td className="px-4 py-2.5 text-slate-200">{tenant ? tenant.fullName : '—'}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-white">
                      {formatINR(tenant ? tenant.monthlyRent : room?.monthlyRentPerBed || 0)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {bed.status === 'vacant' && (
                          <button
                            type="button"
                            onClick={() => onAssignTenantToBed(bed.id)}
                            className="text-xs font-medium text-cyan-300 hover:underline cursor-pointer"
                          >
                            Check-in
                          </button>
                        )}
                        {bed.status !== 'occupied' && (
                          <select
                            aria-label={`Change status for Room ${room?.roomNumber} Bed ${bed.bedLabel}`}
                            value={bed.status}
                            onChange={(e) => onUpdateBed({ ...bed, status: e.target.value as BedStatus })}
                            className="text-xs border border-white/[0.09] rounded px-1.5 py-0.5 text-slate-300 bg-[#0E172A]/85 cursor-pointer"
                          >
                            <option value="vacant">Vacant</option>
                            <option value="reserved">Reserved</option>
                            <option value="maintenance">Maintenance</option>
                          </select>
                        )}
                        {room && (
                          <button
                            type="button"
                            onClick={() => openEditRoom(room)}
                            aria-label={`Edit room ${room.roomNumber}`}
                            className="p-1 text-slate-400 hover:text-white cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Add Room'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={submitRoom} className="space-y-4">
          {formError && <p className="text-xs text-rose-400 bg-rose-500/12 border border-rose-400/30 rounded-lg px-3 py-2">{formError}</p>}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Building" required>
              <select className={inputCls} value={bldId} onChange={(e) => setBldId(e.target.value)}>
                {state.buildings.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Floor">
              <input type="number" min={0} max={50} className={inputCls} value={floor} onChange={(e) => setFloor(Number(e.target.value))} />
            </Field>
            <Field label="Room Number" required>
              <input className={inputCls} value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} />
            </Field>
            <Field label="Room Type">
              <input className={inputCls} value={roomType} onChange={(e) => setRoomType(e.target.value)} />
            </Field>
            <Field label="Sharing">
              <select
                className={inputCls}
                value={sharingType}
                onChange={(e) => {
                  const s = e.target.value as SharingType;
                  setSharingType(s);
                  if (!editingRoom) {
                    setBedCount(SHARING_BED_DEFAULTS[s]);
                    setRent(state.workspace.sharingDefaults[s] || 8000);
                  }
                }}
              >
                <option value="Single">Single</option>
                <option value="Double">Double</option>
                <option value="Triple">Triple</option>
                <option value="Four">Four</option>
                <option value="Custom">Custom</option>
              </select>
            </Field>
            <Field label="Bed Count">
              <input type="number" min={1} max={20} className={inputCls} value={bedCount} onChange={(e) => setBedCount(Number(e.target.value))} />
            </Field>
            <Field label="Monthly Rent / Bed (₹)">
              <input type="number" min={0} className={`${inputCls} font-mono`} value={rent} onChange={(e) => setRent(Number(e.target.value))} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Room</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
