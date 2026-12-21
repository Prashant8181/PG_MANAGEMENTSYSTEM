import { useMemo, useState } from 'react';
import { ArrowLeft, Building2, Edit2, Plus, Trash2, Upload, Users } from 'lucide-react';
import {
  SHARING_BED_DEFAULTS,
  type AppDataState,
  type Bed,
  type BedStatus,
  type Building,
  type OwnershipType,
  type Room,
  type RoomStatus,
  type SharingType,
} from '../../types';
import { computeBuildingSummaries, computeRoomStatusSummary } from '../../utils/analytics';
import { formatINR, generateId } from '../../utils/format';
import type { ImportEntityType } from '../../utils/bulkImport';
import { BuildingImage } from '../BuildingImage';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  ConfirmDialog,
  EmptyState,
  Field,
  inputCls,
  Modal,
  SlideDrawer,
  StatusText,
} from '../ui';

interface PropertiesViewProps {
  state: AppDataState;
  selectedMonth: string;
  onSaveBuilding: (building: Building, isCreate: boolean) => void;
  onDeleteBuilding: (buildingId: string) => void;
  onSaveRoom: (room: Room, isCreate: boolean, desiredBedCount: number) => void;
  onDeleteRoom: (roomId: string) => void;
  onUpdateBed: (bed: Bed) => void;
  onAssignTenantToBed: (bedId: string) => void;
  onOpenTenant: (tenantId: string) => void;
  onOpenImport: (type: ImportEntityType) => void;
}

export function PropertiesView({
  state,
  selectedMonth,
  onSaveBuilding,
  onDeleteBuilding,
  onSaveRoom,
  onDeleteRoom,
  onUpdateBed,
  onAssignTenantToBed,
  onOpenTenant,
  onOpenImport,
}: PropertiesViewProps) {
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [selectedFloor, setSelectedFloor] = useState<number>(1);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  // Building modal
  const [bldModalOpen, setBldModalOpen] = useState(false);
  const [editingBld, setEditingBld] = useState<Building | null>(null);
  const [bldName, setBldName] = useState('');
  const [bldAddress, setBldAddress] = useState('');
  const [bldFloors, setBldFloors] = useState(2);
  const [bldOwnership, setBldOwnership] = useState<OwnershipType>('Owned');
  const [bldNotes, setBldNotes] = useState('');
  const [bldError, setBldError] = useState('');

  // Room modal
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [rmNumber, setRmNumber] = useState('');
  const [rmFloor, setRmFloor] = useState(1);
  const [rmType, setRmType] = useState('Standard');
  const [rmSharing, setRmSharing] = useState<SharingType>('Double');
  const [rmBeds, setRmBeds] = useState(2);
  const [rmRent, setRmRent] = useState(state.workspace.sharingDefaults.Double || 8000);
  const [rmStatus, setRmStatus] = useState<RoomStatus>('active');
  const [rmNotes, setRmNotes] = useState('');
  const [rmError, setRmError] = useState('');

  const [confirmDelete, setConfirmDelete] = useState<{ type: 'building' | 'room'; id: string; label: string } | null>(null);

  const summaries = useMemo(
    () => computeBuildingSummaries(state, selectedMonth),
    [state, selectedMonth]
  );

  const activeBuilding = state.buildings.find((b) => b.id === selectedBuildingId) || null;
  const activeRoom = state.rooms.find((r) => r.id === selectedRoomId) || null;
  const activeRoomBeds = useMemo(
    () => state.beds.filter((b) => b.roomId === selectedRoomId).sort((a, b) => a.bedLabel.localeCompare(b.bedLabel)),
    [state.beds, selectedRoomId]
  );

  const openAddBuilding = () => {
    setEditingBld(null);
    setBldName('');
    setBldAddress('');
    setBldFloors(2);
    setBldOwnership('Owned');
    setBldNotes('');
    setBldError('');
    setBldModalOpen(true);
  };

  const openEditBuilding = (b: Building) => {
    setEditingBld(b);
    setBldName(b.name);
    setBldAddress(b.address);
    setBldFloors(b.floorCount);
    setBldOwnership(b.ownershipType);
    setBldNotes(b.notes);
    setBldError('');
    setBldModalOpen(true);
  };

  const submitBuilding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bldName.trim()) {
      setBldError('Building name is required.');
      return;
    }
    const payload: Building = {
      id: editingBld?.id || generateId('bld'),
      ownerId: state.workspace.ownerId,
      name: bldName.trim(),
      address: bldAddress.trim(),
      floorCount: Math.max(1, Math.min(50, Number(bldFloors) || 1)),
      ownershipType: bldOwnership,
      notes: bldNotes.trim(),
    };
    onSaveBuilding(payload, !editingBld);
    setBldModalOpen(false);
  };

  const openAddRoom = (floor: number) => {
    setEditingRoom(null);
    setRmNumber('');
    setRmFloor(floor);
    setRmType('Standard');
    setRmSharing('Double');
    setRmBeds(2);
    setRmRent(state.workspace.sharingDefaults.Double || 8000);
    setRmStatus('active');
    setRmNotes('');
    setRmError('');
    setRoomModalOpen(true);
  };

  const openEditRoom = (r: Room) => {
    setEditingRoom(r);
    setRmNumber(r.roomNumber);
    setRmFloor(r.floorNumber);
    setRmType(r.roomType);
    setRmSharing(r.sharingType);
    setRmBeds(r.bedCount);
    setRmRent(r.monthlyRentPerBed);
    setRmStatus(r.status);
    setRmNotes(r.notes);
    setRmError('');
    setRoomModalOpen(true);
  };

  const submitRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBuilding) return;
    const num = rmNumber.trim();
    if (!num) {
      setRmError('Room number is required.');
      return;
    }
    const dup = state.rooms.some(
      (r) =>
        r.buildingId === activeBuilding.id &&
        r.id !== editingRoom?.id &&
        r.roomNumber.toLowerCase() === num.toLowerCase()
    );
    if (dup) {
      setRmError(`Room ${num} already exists in ${activeBuilding.name}.`);
      return;
    }
    const occupiedInRoom = editingRoom
      ? state.beds.filter((b) => b.roomId === editingRoom.id && b.status === 'occupied').length
      : 0;
    const desiredBeds = Math.max(1, Math.min(20, Number(rmBeds) || 1));
    if (desiredBeds < occupiedInRoom) {
      setRmError(`Cannot reduce bed count below ${occupiedInRoom} occupied bed(s). Check out or reassign tenants first.`);
      return;
    }

    const room: Room = {
      id: editingRoom?.id || generateId('rm'),
      ownerId: state.workspace.ownerId,
      buildingId: activeBuilding.id,
      floorNumber: Math.max(0, Number(rmFloor) || 0),
      roomNumber: num,
      roomType: rmType.trim() || 'Standard',
      sharingType: rmSharing,
      bedCount: desiredBeds,
      monthlyRentPerBed: Math.max(0, Number(rmRent) || 0),
      status: rmStatus,
      notes: rmNotes.trim(),
    };
    onSaveRoom(room, !editingRoom, desiredBeds);
    setRoomModalOpen(false);
  };

  const attemptDeleteBuilding = (b: Building) => {
    const occupiedCount = state.beds.filter((x) => x.buildingId === b.id && x.status === 'occupied').length;
    if (occupiedCount > 0) {
      setBldError(`Cannot delete ${b.name} while ${occupiedCount} bed(s) are occupied. Check out or transfer tenants first.`);
      return;
    }
    setConfirmDelete({ type: 'building', id: b.id, label: b.name });
  };

  const attemptDeleteRoom = (r: Room) => {
    const occupiedCount = state.beds.filter((x) => x.roomId === r.id && x.status === 'occupied').length;
    if (occupiedCount > 0) {
      setRmError(`Cannot delete Room ${r.roomNumber} while ${occupiedCount} bed(s) are occupied.`);
      return;
    }
    setConfirmDelete({ type: 'room', id: r.id, label: `Room ${r.roomNumber}` });
  };

  // Building Detail View
  if (activeBuilding) {
    const floors = Array.from({ length: activeBuilding.floorCount }, (_, i) => i + 1);
    const floorNumbersInRooms = state.rooms
      .filter((r) => r.buildingId === activeBuilding.id)
      .map((r) => r.floorNumber);
    const allFloors = Array.from(new Set([...floors, ...floorNumbersInRooms])).sort((a, b) => a - b);
    const currentFloor = allFloors.includes(selectedFloor) ? selectedFloor : allFloors[0] ?? 1;
    const floorRooms = state.rooms
      .filter((r) => r.buildingId === activeBuilding.id && r.floorNumber === currentFloor)
      .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }));

    const bldSummary = summaries.find((s) => s.building.id === activeBuilding.id);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedBuildingId(null);
                setSelectedRoomId(null);
              }}
              className={btnSecondaryCls}
            >
              <ArrowLeft className="w-4 h-4" />
              All Buildings
            </button>
            <div>
              <h2 className="font-display text-xl font-bold text-white">{activeBuilding.name}</h2>
              <p className="text-xs text-slate-400">
                {activeBuilding.ownershipType}
                {activeBuilding.address ? ` · ${activeBuilding.address}` : ''}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => onOpenImport('rooms')} className={btnSecondaryCls}>
              <Upload className="w-3.5 h-3.5" />
              Import Rooms CSV
            </button>
            <button type="button" onClick={() => openEditBuilding(activeBuilding)} className={btnSecondaryCls}>
              <Edit2 className="w-3.5 h-3.5" />
              Edit Building
            </button>
            <button type="button" onClick={() => openAddRoom(currentFloor)} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" />
              Add Room
            </button>
          </div>
        </div>

        {/* Building summary metrics */}
        {bldSummary && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { l: 'Floors', v: bldSummary.floorCount },
              { l: 'Rooms', v: bldSummary.roomCount },
              { l: 'Total Beds', v: bldSummary.totalBeds },
              { l: 'Occupied', v: bldSummary.occupiedBeds },
              { l: 'Occupancy', v: `${bldSummary.occupancyPct.toFixed(1)}%` },
              { l: 'Monthly Collected', v: formatINR(bldSummary.rentCollected) },
            ].map((item) => (
              <div key={item.l} className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl px-4 py-3">
                <p className="text-[11px] text-slate-400">{item.l}</p>
                <p className="text-lg font-bold font-mono tabular-nums text-white mt-0.5">{item.v}</p>
              </div>
            ))}
          </div>
        )}

        {/* Floor tabs + legend */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-[#0E172A]/85 border border-white/[0.09] rounded-lg overflow-x-auto">
            {allFloors.map((f) => {
              const count = state.rooms.filter((r) => r.buildingId === activeBuilding.id && r.floorNumber === f).length;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSelectedFloor(f)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    currentFloor === f
                      ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-[#04101F] font-semibold'
                      : 'text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  {f === 0 ? 'Ground' : `Floor ${f}`} ({count})
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />Occupied</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-slate-300" />Vacant</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />Reserved</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-red-600" />Maintenance</span>
          </div>
        </div>

        {/* Room Grid */}
        {floorRooms.length === 0 ? (
          <EmptyState
            title={`No rooms on ${currentFloor === 0 ? 'Ground Floor' : `Floor ${currentFloor}`}`}
            description="Add rooms to configure sharing type, bed count, and monthly rent per bed."
            actionLabel="Add First Room"
            onAction={() => openAddRoom(currentFloor)}
            icon={<Building2 className="w-5 h-5" />}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {floorRooms.map((room) => {
              const roomBeds = state.beds.filter((b) => b.roomId === room.id);
              const status = computeRoomStatusSummary(room, state.beds);
              const occCount = roomBeds.filter((b) => b.status === 'occupied').length;
              const statusStyles = {
                occupied: { border: 'border-emerald-400/30', bg: 'bg-emerald-500/15', label: 'Occupied', tone: 'green' as const },
                vacant: { border: 'border-white/[0.09]', bg: 'bg-[#0E172A]/85', label: 'Vacant', tone: 'slate' as const },
                reserved: { border: 'border-amber-400/30', bg: 'bg-amber-500/15', label: 'Reserved', tone: 'amber' as const },
                maintenance: { border: 'border-rose-400/30', bg: 'bg-rose-500/15', label: 'Maintenance', tone: 'red' as const },
              }[status];

              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => setSelectedRoomId(room.id)}
                  className={`text-left rounded-xl border ${statusStyles.border} ${statusStyles.bg} p-4 hover:shadow-sm transition-all cursor-pointer flex flex-col gap-3`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-bold text-white">Room {room.roomNumber}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {room.sharingType} · {room.roomType}
                      </p>
                    </div>
                    <StatusText tone={statusStyles.tone}>{statusStyles.label}</StatusText>
                  </div>

                  {/* Mini bed slots */}
                  <div className="flex flex-wrap gap-1.5">
                    {roomBeds.map((b) => (
                      <span
                        key={b.id}
                        className={`px-2 py-1 rounded-md text-[11px] font-mono font-medium ${
                          b.status === 'occupied'
                            ? 'bg-emerald-500 text-white'
                            : b.status === 'reserved'
                              ? 'bg-amber-500 text-white'
                              : b.status === 'maintenance'
                                ? 'bg-red-600 text-white'
                                : 'bg-white/[0.1] text-slate-200'
                        }`}
                      >
                        {b.bedLabel}
                      </span>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-white/[0.09]/70 flex items-center justify-between text-xs">
                    <span className="text-slate-300 tabular-nums">
                      {occCount}/{roomBeds.length} occupied
                    </span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {formatINR(room.monthlyRentPerBed)}/bed
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Room Detail Drawer */}
        <SlideDrawer
          open={Boolean(activeRoom)}
          title={activeRoom ? `Room ${activeRoom.roomNumber}` : ''}
          subtitle={
            activeRoom
              ? `${activeBuilding.name} · Floor ${activeRoom.floorNumber} · ${activeRoom.sharingType} sharing`
              : ''
          }
          onClose={() => setSelectedRoomId(null)}
        >
          {activeRoom && (
            <div className="space-y-5">
              {rmError && (
                <div className="rounded-lg border border-rose-400/30 bg-rose-500/12 px-3 py-2 text-xs text-rose-400">{rmError}</div>
              )}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-white/[0.04] rounded-lg p-3">
                  <p className="text-[11px] text-slate-400">Total Beds</p>
                  <p className="text-lg font-mono font-bold text-white">{activeRoomBeds.length}</p>
                </div>
                <div className="bg-white/[0.04] rounded-lg p-3">
                  <p className="text-[11px] text-slate-400">Rent / Bed</p>
                  <p className="text-lg font-mono font-bold text-white">{formatINR(activeRoom.monthlyRentPerBed)}</p>
                </div>
                <div className="bg-white/[0.04] rounded-lg p-3">
                  <p className="text-[11px] text-slate-400">Status</p>
                  <p className="text-sm font-semibold text-white mt-1 capitalize">{activeRoom.status}</p>
                </div>
              </div>

              {activeRoom.notes && (
                <div className="text-xs text-slate-300 bg-white/[0.04] border border-white/[0.09] rounded-lg p-3">
                  <span className="font-semibold text-slate-200">Room notes:</span> {activeRoom.notes}
                </div>
              )}

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-200">Individual Beds</h3>
                {activeRoomBeds.map((bed) => {
                  const tenant = bed.tenantId ? state.tenants.find((t) => t.id === bed.tenantId) : undefined;
                  return (
                    <div
                      key={bed.id}
                      className="border border-white/[0.09] rounded-lg p-3.5 flex flex-col gap-2 bg-[#0E172A]/85"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-white">Bed {bed.bedLabel}</span>
                          <span className="text-slate-300">·</span>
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
                        </div>
                        {bed.status !== 'occupied' && (
                          <select
                            aria-label={`Status for bed ${bed.bedLabel}`}
                            value={bed.status}
                            onChange={(e) => onUpdateBed({ ...bed, status: e.target.value as BedStatus })}
                            className="text-xs border border-white/[0.09] rounded-md px-2 py-1 text-slate-200 bg-[#0E172A]/85 cursor-pointer"
                          >
                            <option value="vacant">Vacant</option>
                            <option value="reserved">Reserved</option>
                            <option value="maintenance">Maintenance</option>
                          </select>
                        )}
                      </div>
                      {tenant ? (
                        <div className="flex items-center justify-between text-xs pt-1 border-t border-white/[0.06]">
                          <div>
                            <p className="font-medium text-slate-100">{tenant.fullName}</p>
                            <p className="text-slate-400 font-mono">{tenant.mobile} · {formatINR(tenant.monthlyRent)}/mo</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRoomId(null);
                              onOpenTenant(tenant.id);
                            }}
                            className="text-cyan-300 font-medium hover:underline cursor-pointer"
                          >
                            View Profile
                          </button>
                        </div>
                      ) : (
                        bed.status === 'vacant' && (
                          <div className="pt-1 border-t border-white/[0.06]">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRoomId(null);
                                onAssignTenantToBed(bed.id);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:underline cursor-pointer"
                            >
                              <Users className="w-3.5 h-3.5" />
                              Assign New Tenant
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-4 border-t border-white/[0.09]">
                <button
                  type="button"
                  onClick={() => attemptDeleteRoom(activeRoom)}
                  className="text-xs font-medium text-rose-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Room
                </button>
                <button
                  type="button"
                  onClick={() => openEditRoom(activeRoom)}
                  className={btnPrimaryCls}
                >
                  Edit Room Config
                </button>
              </div>
            </div>
          )}
        </SlideDrawer>

        {/* Room Add/Edit Modal */}
        <Modal
          open={roomModalOpen}
          title={editingRoom ? `Edit Room ${editingRoom.roomNumber}` : `Add Room · ${activeBuilding.name}`}
          onClose={() => setRoomModalOpen(false)}
        >
          <form onSubmit={submitRoom} className="space-y-4">
            {rmError && (
              <div className="rounded-lg border border-rose-400/30 bg-rose-500/12 px-3 py-2 text-xs text-rose-400">{rmError}</div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <Field label="Room Number" required>
                <input className={inputCls} value={rmNumber} onChange={(e) => setRmNumber(e.target.value)} placeholder="101" />
              </Field>
              <Field label="Floor Number" required>
                <input type="number" min={0} max={50} className={inputCls} value={rmFloor} onChange={(e) => setRmFloor(Number(e.target.value))} />
              </Field>
              <Field label="Room Type">
                <input className={inputCls} value={rmType} onChange={(e) => setRmType(e.target.value)} placeholder="Standard / AC Deluxe" />
              </Field>
              <Field label="Sharing Type">
                <select
                  className={inputCls}
                  value={rmSharing}
                  onChange={(e) => {
                    const s = e.target.value as SharingType;
                    setRmSharing(s);
                    if (!editingRoom) {
                      setRmBeds(SHARING_BED_DEFAULTS[s]);
                      setRmRent(state.workspace.sharingDefaults[s] || 8000);
                    }
                  }}
                >
                  <option value="Single">Single sharing</option>
                  <option value="Double">Double sharing</option>
                  <option value="Triple">Triple sharing</option>
                  <option value="Four">Four sharing</option>
                  <option value="Custom">Custom sharing</option>
                </select>
              </Field>
              <Field label="Total Beds" required>
                <input type="number" min={1} max={20} className={inputCls} value={rmBeds} onChange={(e) => setRmBeds(Number(e.target.value))} />
              </Field>
              <Field label="Monthly Rent / Bed (₹)" required>
                <input type="number" min={0} className={`${inputCls} font-mono`} value={rmRent} onChange={(e) => setRmRent(Number(e.target.value))} />
              </Field>
              <Field label="Room Status">
                <select className={inputCls} value={rmStatus} onChange={(e) => setRmStatus(e.target.value as RoomStatus)}>
                  <option value="active">Active</option>
                  <option value="maintenance">Maintenance / Unavailable</option>
                </select>
              </Field>
            </div>
            <Field label="Notes">
              <textarea className={inputCls} rows={2} value={rmNotes} onChange={(e) => setRmNotes(e.target.value)} placeholder="Balcony, AC capacity, or special notes" />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRoomModalOpen(false)} className={btnSecondaryCls}>
                Cancel
              </button>
              <button type="submit" className={btnPrimaryCls}>
                {editingRoom ? 'Save Changes' : 'Create Room'}
              </button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          open={Boolean(confirmDelete)}
          title={`Delete ${confirmDelete?.label}?`}
          message="This will permanently remove this record and its vacant beds. This action cannot be undone."
          confirmLabel="Delete"
          destructive
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => {
            if (confirmDelete?.type === 'room') {
              onDeleteRoom(confirmDelete.id);
              setSelectedRoomId(null);
            } else if (confirmDelete?.type === 'building') {
              onDeleteBuilding(confirmDelete.id);
              setSelectedBuildingId(null);
            }
            setConfirmDelete(null);
          }}
        />
      </div>
    );
  }

  // Buildings Directory View
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Buildings & Property Hierarchy</h2>
          <p className="text-xs text-slate-400">Business → Buildings → Floors → Rooms → Individual Beds</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onOpenImport('buildings')} className={btnSecondaryCls}>
            <Upload className="w-4 h-4" />
            Import CSV
          </button>
          <button type="button" onClick={openAddBuilding} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            Add Building
          </button>
        </div>
      </div>

      {bldError && (
        <div className="rounded-lg border border-rose-400/30 bg-rose-500/12 px-4 py-3 text-sm text-rose-400">{bldError}</div>
      )}

      {summaries.length === 0 ? (
        <EmptyState
          title="No buildings added yet"
          description="Add your first PG building to configure floors, rooms, beds, and track occupancy."
          actionLabel="Add First Building"
          onAction={openAddBuilding}
          icon={<Building2 className="w-5 h-5" />}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {summaries.map((s) => (
            <div
              key={s.building.id}
              className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="h-36 relative">
                <BuildingImage className="w-full h-full" cropClass="scale-[1.28] object-[50%_22%]" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081529]/85 via-[#081529]/30 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold truncate">{s.building.name}</p>
                    <p className="text-[11px] text-slate-200 truncate">{s.building.ownershipType} · {s.floorCount} Floors</p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums">{s.occupancyPct.toFixed(0)}%</span>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-white/[0.04] rounded-lg py-2">
                    <p className="text-[11px] text-slate-400">Rooms</p>
                    <p className="font-mono text-sm font-semibold text-white">{s.roomCount}</p>
                  </div>
                  <div className="bg-white/[0.04] rounded-lg py-2">
                    <p className="text-[11px] text-slate-400">Occupied</p>
                    <p className="font-mono text-sm font-semibold text-emerald-300">
                      {s.occupiedBeds}/{s.totalBeds}
                    </p>
                  </div>
                  <div className="bg-white/[0.04] rounded-lg py-2">
                    <p className="text-[11px] text-slate-400">Vacant</p>
                    <p className="font-mono text-sm font-semibold text-slate-200">{s.vacantBeds}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs pt-3 border-t border-white/[0.06]">
                  <span className="text-slate-400">Monthly Collected</span>
                  <span className="font-mono font-semibold text-white tabular-nums">{formatINR(s.rentCollected)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBuildingId(s.building.id);
                      setSelectedFloor(1);
                    }}
                    className={`${btnPrimaryCls} flex-1`}
                  >
                    Manage Floors & Rooms
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditBuilding(s.building)}
                    aria-label={`Edit ${s.building.name}`}
                    className="p-2 rounded-lg border border-white/[0.14] text-slate-300 hover:bg-white/[0.04] cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => attemptDeleteBuilding(s.building)}
                    aria-label={`Delete ${s.building.name}`}
                    className="p-2 rounded-lg border border-white/[0.14] text-rose-400 hover:bg-rose-500/12 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Building Add/Edit Modal */}
      <Modal
        open={bldModalOpen}
        title={editingBld ? `Edit ${editingBld.name}` : 'Add New Building'}
        onClose={() => setBldModalOpen(false)}
      >
        <form onSubmit={submitBuilding} className="space-y-4">
          {bldError && (
            <div className="rounded-lg border border-rose-400/30 bg-rose-500/12 px-3 py-2 text-xs text-rose-400">{bldError}</div>
          )}
          <Field label="Building Name / Identifier" required>
            <input className={inputCls} value={bldName} onChange={(e) => setBldName(e.target.value)} placeholder="Building A — Main Wing" />
          </Field>
          <Field label="Building Address">
            <input className={inputCls} value={bldAddress} onChange={(e) => setBldAddress(e.target.value)} placeholder="Street, lane, landmark" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Number of Floors" required>
              <input type="number" min={1} max={50} className={inputCls} value={bldFloors} onChange={(e) => setBldFloors(Number(e.target.value))} />
            </Field>
            <Field label="Ownership Type">
              <select className={inputCls} value={bldOwnership} onChange={(e) => setBldOwnership(e.target.value as OwnershipType)}>
                <option value="Owned">Owned</option>
                <option value="Rented">Rented</option>
                <option value="Leased">Leased</option>
              </select>
            </Field>
          </div>
          <Field label="Notes">
            <textarea className={inputCls} rows={2} value={bldNotes} onChange={(e) => setBldNotes(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setBldModalOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryCls}>
              {editingBld ? 'Save Building' : 'Add Building'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={`Delete ${confirmDelete?.label}?`}
        message="All vacant rooms and beds inside this building will be removed. Occupied buildings cannot be deleted."
        confirmLabel="Delete Building"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete?.type === 'building') {
            onDeleteBuilding(confirmDelete.id);
          }
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
