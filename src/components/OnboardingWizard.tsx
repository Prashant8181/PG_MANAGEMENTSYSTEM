import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Database,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_FACILITIES,
  SHARING_BED_DEFAULTS,
  type AppDataState,
  type Bed,
  type Building,
  type OwnershipType,
  type Room,
  type SharingDefaults,
  type SharingType,
} from '../types';
import { generateId, formatINR } from '../utils/format';
import type { ImportEntityType } from '../utils/bulkImport';
import { BuildingImage } from './BuildingImage';
import { EASE_OUT_EXPO } from './MotionPrimitives';
import { btnPrimaryCls, btnSecondaryCls, Field, inputCls } from './ui';

interface DraftBuilding {
  id: string;
  name: string;
  address: string;
  floorCount: number;
  ownershipType: OwnershipType;
}

interface DraftRoom {
  id: string;
  buildingId: string;
  floorNumber: number;
  roomNumber: string;
  roomType: string;
  sharingType: SharingType;
  bedCount: number;
  monthlyRentPerBed: number;
}

interface OnboardingWizardProps {
  ownerId: string;
  initialState: AppDataState;
  onComplete: (nextState: AppDataState) => void;
  onLoadDemo: () => void;
  onOpenImport?: (type?: ImportEntityType) => void;
}

const STEPS = [
  'Business Info',
  'Buildings',
  'Rooms & Beds',
  'Rent Pricing',
  'Facilities',
];

export function OnboardingWizard({
  ownerId,
  initialState,
  onComplete,
  onLoadDemo,
  onOpenImport,
}: OnboardingWizardProps) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');

  // Step A: Business Info
  const [pgName, setPgName] = useState(initialState.workspace.pgName || 'Advika Boys PG');
  const [ownerName, setOwnerName] = useState(initialState.workspace.ownerName || '');
  const [phone, setPhone] = useState(initialState.workspace.phone || '');
  const [email, setEmail] = useState(initialState.workspace.email || '');
  const [address, setAddress] = useState(initialState.workspace.address || '');
  const [city, setCity] = useState(initialState.workspace.city || '');
  const [startDate, setStartDate] = useState(
    initialState.workspace.startDate || new Date().toISOString().slice(0, 10)
  );
  const [rentDueDay, setRentDueDay] = useState(initialState.workspace.rentDueDay || 5);

  // Step B: Buildings
  const [buildings, setBuildings] = useState<DraftBuilding[]>(() => {
    if (initialState.buildings.length > 0) {
      return initialState.buildings.map((b) => ({
        id: b.id,
        name: b.name,
        address: b.address,
        floorCount: b.floorCount,
        ownershipType: b.ownershipType,
      }));
    }
    return [
      {
        id: generateId('bld'),
        name: 'Building A',
        address: '',
        floorCount: 2,
        ownershipType: 'Owned',
      },
    ];
  });

  // Step D: Rent defaults (defined before room add helper)
  const [sharingDefaults, setSharingDefaults] = useState<SharingDefaults>({
    ...initialState.workspace.sharingDefaults,
  });

  // Step C: Rooms & Beds
  const [rooms, setRooms] = useState<DraftRoom[]>(() => {
    if (initialState.rooms.length > 0) {
      return initialState.rooms.map((r) => ({
        id: r.id,
        buildingId: r.buildingId,
        floorNumber: r.floorNumber,
        roomNumber: r.roomNumber,
        roomType: r.roomType,
        sharingType: r.sharingType,
        bedCount: r.bedCount,
        monthlyRentPerBed: r.monthlyRentPerBed,
      }));
    }
    return [];
  });

  // Quick room builder
  const [rbBuildingId, setRbBuildingId] = useState('');
  const [rbFloor, setRbFloor] = useState(1);
  const [rbRoomNumber, setRbRoomNumber] = useState('101');
  const [rbSharing, setRbSharing] = useState<SharingType>('Double');
  const [rbBeds, setRbBeds] = useState(2);
  const [rbType, setRbType] = useState('Standard');

  // Step E: Facilities
  const [facilities, setFacilities] = useState<string[]>([...initialState.workspace.facilities]);
  const [customFacilities, setCustomFacilities] = useState<string[]>([
    ...initialState.workspace.customFacilities,
  ]);
  const [customFacilityInput, setCustomFacilityInput] = useState('');

  const activeBuildingId = rbBuildingId && buildings.some((b) => b.id === rbBuildingId)
    ? rbBuildingId
    : buildings[0]?.id || '';

  const roomStats = useMemo(() => {
    const bySharing: Record<SharingType, number> = { Single: 0, Double: 0, Triple: 0, Four: 0, Custom: 0 };
    let totalBeds = 0;
    for (const r of rooms) {
      bySharing[r.sharingType] += r.bedCount;
      totalBeds += r.bedCount;
    }
    return { totalRooms: rooms.length, totalBeds, bySharing };
  }, [rooms]);

  const addBuilding = () => {
    const nextChar = String.fromCharCode(65 + buildings.length);
    setBuildings((prev) => [
      ...prev,
      {
        id: generateId('bld'),
        name: `Building ${nextChar}`,
        address: '',
        floorCount: 2,
        ownershipType: 'Owned',
      },
    ]);
  };

  const updateBuilding = (id: string, patch: Partial<DraftBuilding>) => {
    setBuildings((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const removeBuilding = (id: string) => {
    if (buildings.length <= 1) return;
    setBuildings((prev) => prev.filter((b) => b.id !== id));
    setRooms((prev) => prev.filter((r) => r.buildingId !== id));
  };

  const addRoom = () => {
    if (!activeBuildingId) return;
    const num = rbRoomNumber.trim();
    if (!num) {
      setError('Enter a room number before adding.');
      return;
    }
    if (rooms.some((r) => r.buildingId === activeBuildingId && r.roomNumber.toLowerCase() === num.toLowerCase())) {
      setError(`Room ${num} already exists in this building.`);
      return;
    }
    setError('');
    setRooms((prev) => [
      ...prev,
      {
        id: generateId('rm'),
        buildingId: activeBuildingId,
        floorNumber: rbFloor,
        roomNumber: num,
        roomType: rbType.trim() || 'Standard',
        sharingType: rbSharing,
        bedCount: Math.max(1, Math.min(20, rbBeds)),
        monthlyRentPerBed: sharingDefaults[rbSharing] || 8000,
      },
    ]);
    // Auto-increment room number suggestion
    const numeric = Number(num);
    if (!Number.isNaN(numeric) && /^\d+$/.test(num)) {
      setRbRoomNumber(String(numeric + 1));
    } else {
      setRbRoomNumber('');
    }
  };

  const toggleFacility = (name: string) => {
    setFacilities((prev) => (prev.includes(name) ? prev.filter((f) => f !== name) : [...prev, name]));
  };

  const addCustomFacility = () => {
    const val = customFacilityInput.trim();
    if (!val) return;
    if (!customFacilities.includes(val) && !facilities.includes(val)) {
      setCustomFacilities((prev) => [...prev, val]);
    }
    setCustomFacilityInput('');
  };

  const nextStep = () => {
    setError('');
    if (step === 0) {
      if (!pgName.trim()) {
        setError('Please enter your PG business name.');
        return;
      }
      if (!ownerName.trim()) {
        setError("Please enter the owner's name.");
        return;
      }
    }
    if (step === 1) {
      if (buildings.length === 0 || buildings.some((b) => !b.name.trim())) {
        setError('Please provide a name for each building.');
        return;
      }
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const finishSetup = () => {
    const builtBuildings: Building[] = buildings.map((b) => ({
      id: b.id,
      ownerId,
      name: b.name.trim(),
      address: b.address.trim() || address.trim(),
      floorCount: Math.max(1, b.floorCount || 1),
      ownershipType: b.ownershipType,
      notes: '',
    }));

    const builtRooms: Room[] = rooms.map((r) => ({
      id: r.id,
      ownerId,
      buildingId: r.buildingId,
      floorNumber: r.floorNumber,
      roomNumber: r.roomNumber,
      roomType: r.roomType,
      sharingType: r.sharingType,
      bedCount: Math.max(1, r.bedCount),
      monthlyRentPerBed: Math.max(0, r.monthlyRentPerBed),
      status: 'active',
      notes: '',
    }));

    const labels = 'ABCDEFGHIJKLMNOPQRST';
    const builtBeds: Bed[] = [];
    for (const r of builtRooms) {
      for (let i = 0; i < r.bedCount; i++) {
        builtBeds.push({
          id: generateId('bed'),
          ownerId,
          buildingId: r.buildingId,
          roomId: r.id,
          bedLabel: labels[i] || `B${i + 1}`,
          status: 'vacant',
          notes: '',
        });
      }
    }

    onComplete({
      ...initialState,
      workspace: {
        ...initialState.workspace,
        ownerId,
        pgName: pgName.trim() || 'Advika Boys PG',
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        city: city.trim(),
        startDate,
        rentDueDay: Math.max(1, Math.min(28, Number(rentDueDay) || 5)),
        sharingDefaults,
        facilities,
        customFacilities,
        onboardingComplete: true,
        isDemoData: false,
      },
      buildings: builtBuildings,
      rooms: builtRooms,
      beds: builtBeds,
    });
  };

  return (
    <div className="min-h-screen bg-[#060B17] flex flex-col lg:flex-row">
      {/* Left Architectural Brand Panel */}
      <div className="relative lg:w-[400px] xl:w-[440px] shrink-0 bg-[#081529] text-white flex flex-col justify-between overflow-hidden min-h-[220px]">
        <BuildingImage
          absoluteFill
          className="opacity-60"
          cropClass="scale-[1.22] object-[50%_18%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#081529] via-[#081529]/70 to-[#081529]/40" />
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl animate-ambient-drift" />
        <div className="pointer-events-none absolute inset-0 bg-arch-grid opacity-35" />

        <div className="relative z-10 p-7 lg:p-9">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0E172A]/85/15 border border-white/20 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-display font-bold tracking-tight text-base">ADVIKA BOYS PG</p>
              <p className="text-xs text-slate-300">Property & Operations Management</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 p-7 lg:p-9 space-y-5">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold leading-tight text-white">
              Set up your PG business in minutes
            </h1>
            <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">
              Configure your buildings, rooms, bed sharing, rent rates, and facilities. Every dashboard metric calculates live from your actual records.
            </p>
          </div>
          <div className="hidden lg:block space-y-2 border-t border-white/15 pt-5">
            {STEPS.map((label, idx) => {
              const done = idx < step;
              const current = idx === step;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => idx <= step && setStep(idx)}
                  className={`w-full flex items-center gap-3 text-left text-xs py-1 transition-colors ${
                    current ? 'text-white font-semibold' : done ? 'text-emerald-300 cursor-pointer' : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] border shrink-0 ${
                      done
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : current
                          ? 'bg-[#0E172A]/85 text-[#081529] border-white font-bold'
                          : 'border-white/25 text-slate-300'
                    }`}
                  >
                    {done ? <Check className="w-3 h-3" /> : idx + 1}
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Wizard Form */}
      <div className="flex-1 flex flex-col justify-between p-6 lg:p-10 xl:p-14 max-w-4xl mx-auto w-full">
        <div>
          {/* Mobile step progress */}
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium text-cyan-300">
                Step {step + 1} of {STEPS.length}
              </p>
              <h2 className="font-display text-2xl font-bold text-white mt-0.5">{STEPS[step]}</h2>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
              {onOpenImport && (
                <button
                  type="button"
                  onClick={() => onOpenImport('rooms')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[#0E172A]/85 border border-white/[0.14] hover:bg-white/[0.04] rounded-lg px-3 py-2 transition-colors cursor-pointer shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Filled Template (CSV)
                </button>
              )}
              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[#0E172A]/85 border border-white/[0.14] hover:bg-white/[0.04] rounded-lg px-3 py-2 transition-colors cursor-pointer shrink-0"
              >
                <Database className="w-3.5 h-3.5" />
                Explore Sample Demo Data
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-rose-400/30 bg-rose-500/12 px-4 py-3 text-sm text-rose-400" role="alert">
              {error}
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
            >
          {/* Step 0: Business Information */}
          {step === 0 && (
            <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="PG Business Name" required>
                <input
                  className={inputCls}
                  value={pgName}
                  onChange={(e) => setPgName(e.target.value)}
                  placeholder="Advika Boys PG"
                />
              </Field>
              <Field label="Owner's Name" required>
                <input
                  className={inputCls}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Ayush Shukla"
                />
              </Field>
              <Field label="Contact Number">
                <input
                  className={inputCls}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                />
              </Field>
              <Field label="Email Address">
                <input
                  type="email"
                  className={inputCls}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@advikaboyspg.in"
                />
              </Field>
              <div className="md:col-span-2">
                <Field label="Business Address">
                  <input
                    className={inputCls}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, area, landmark"
                  />
                </Field>
              </div>
              <Field label="City">
                <input
                  className={inputCls}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Pune"
                />
              </Field>
              <Field label="Business Start Date">
                <input
                  type="date"
                  className={inputCls}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </Field>
              <Field label="Default Monthly Rent Due Day" hint="Between 1 and 28 of every month">
                <input
                  type="number"
                  min={1}
                  max={28}
                  className={inputCls}
                  value={rentDueDay}
                  onChange={(e) => setRentDueDay(Number(e.target.value))}
                />
              </Field>
            </div>
          )}

          {/* Step 1: Buildings */}
          {step === 1 && (
            <div className="space-y-4">
              {buildings.map((b, idx) => (
                <div key={b.id} className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-white">Building {idx + 1}</h3>
                    {buildings.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeBuilding(b.id)}
                        className="text-xs text-rose-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Building Name / Identifier" required>
                      <input
                        className={inputCls}
                        value={b.name}
                        onChange={(e) => updateBuilding(b.id, { name: e.target.value })}
                        placeholder="Building A"
                      />
                    </Field>
                    <Field label="Property Ownership Type">
                      <select
                        className={inputCls}
                        value={b.ownershipType}
                        onChange={(e) => updateBuilding(b.id, { ownershipType: e.target.value as OwnershipType })}
                      >
                        <option value="Owned">Owned</option>
                        <option value="Rented">Rented</option>
                        <option value="Leased">Leased</option>
                      </select>
                    </Field>
                    <Field label="Building Address">
                      <input
                        className={inputCls}
                        value={b.address}
                        onChange={(e) => updateBuilding(b.id, { address: e.target.value })}
                        placeholder="Leave blank to use main business address"
                      />
                    </Field>
                    <Field label="Number of Floors" required>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        className={inputCls}
                        value={b.floorCount}
                        onChange={(e) => updateBuilding(b.id, { floorCount: Math.max(1, Number(e.target.value) || 1) })}
                      />
                    </Field>
                  </div>
                </div>
              ))}
              <button type="button" onClick={addBuilding} className={btnSecondaryCls}>
                <Plus className="w-4 h-4" />
                Add Another Building
              </button>
            </div>
          )}

          {/* Step 2: Rooms & Beds */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h3 className="text-sm font-semibold text-white">Add Room</h3>
                  {onOpenImport && (
                    <button
                      type="button"
                      onClick={() => onOpenImport('rooms')}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:underline cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Import Rooms CSV
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
                  <Field label="Building">
                    <select
                      className={inputCls}
                      value={activeBuildingId}
                      onChange={(e) => setRbBuildingId(e.target.value)}
                    >
                      {buildings.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Floor">
                    <input
                      type="number"
                      min={0}
                      max={50}
                      className={inputCls}
                      value={rbFloor}
                      onChange={(e) => setRbFloor(Math.max(0, Number(e.target.value) || 0))}
                    />
                  </Field>
                  <Field label="Room Number">
                    <input
                      className={inputCls}
                      value={rbRoomNumber}
                      onChange={(e) => setRbRoomNumber(e.target.value)}
                      placeholder="101"
                    />
                  </Field>
                  <Field label="Room Type">
                    <input
                      className={inputCls}
                      value={rbType}
                      onChange={(e) => setRbType(e.target.value)}
                      placeholder="Standard / AC"
                    />
                  </Field>
                  <Field label="Sharing Configuration">
                    <select
                      className={inputCls}
                      value={rbSharing}
                      onChange={(e) => {
                        const s = e.target.value as SharingType;
                        setRbSharing(s);
                        setRbBeds(SHARING_BED_DEFAULTS[s]);
                      }}
                    >
                      <option value="Single">Single sharing</option>
                      <option value="Double">Double sharing</option>
                      <option value="Triple">Triple sharing</option>
                      <option value="Four">Four sharing</option>
                      <option value="Custom">Custom sharing</option>
                    </select>
                  </Field>
                  <Field label="Actual Beds">
                    <input
                      type="number"
                      min={1}
                      max={20}
                      className={inputCls}
                      value={rbBeds}
                      onChange={(e) => setRbBeds(Math.max(1, Number(e.target.value) || 1))}
                    />
                  </Field>
                </div>
                <div className="mt-4 flex justify-end">
                  <button type="button" onClick={addRoom} className={btnPrimaryCls}>
                    <Plus className="w-4 h-4" />
                    Add Room
                  </button>
                </div>
              </div>

              {/* Automatic Totals Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-7 gap-3 text-center">
                {[
                  { label: 'Total Rooms', value: roomStats.totalRooms },
                  { label: 'Total Beds', value: roomStats.totalBeds },
                  { label: 'Single Beds', value: roomStats.bySharing.Single },
                  { label: 'Double Beds', value: roomStats.bySharing.Double },
                  { label: 'Triple Beds', value: roomStats.bySharing.Triple },
                  { label: 'Four Beds', value: roomStats.bySharing.Four },
                  { label: 'Custom Beds', value: roomStats.bySharing.Custom },
                ].map((stat) => (
                  <div key={stat.label} className="bg-[#0E172A]/85 border border-white/[0.09] rounded-lg px-2 py-3">
                    <p className="text-[11px] text-slate-400">{stat.label}</p>
                    <p className="text-lg font-semibold font-mono text-white tabular-nums mt-0.5">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Added Rooms Table */}
              <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl overflow-hidden">
                {rooms.length === 0 ? (
                  <p className="text-sm text-slate-400 px-6 py-8 text-center">
                    No rooms added yet. Add rooms above, or you can finish setup now and configure rooms later inside Properties.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-white/[0.04] border-b border-white/[0.09] text-xs text-slate-300">
                        <tr>
                          <th className="text-left font-medium px-4 py-2.5">Building</th>
                          <th className="text-left font-medium px-4 py-2.5">Floor</th>
                          <th className="text-left font-medium px-4 py-2.5">Room</th>
                          <th className="text-left font-medium px-4 py-2.5">Sharing</th>
                          <th className="text-right font-medium px-4 py-2.5">Beds</th>
                          <th className="text-right font-medium px-4 py-2.5">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {rooms.map((r) => (
                          <tr key={r.id}>
                            <td className="px-4 py-2.5 text-slate-200">
                              {buildings.find((b) => b.id === r.buildingId)?.name}
                            </td>
                            <td className="px-4 py-2.5 text-slate-300">Floor {r.floorNumber}</td>
                            <td className="px-4 py-2.5 font-medium text-white">{r.roomNumber}</td>
                            <td className="px-4 py-2.5 text-slate-300">{r.sharingType}</td>
                            <td className="px-4 py-2.5 text-right font-mono tabular-nums">{r.bedCount}</td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => setRooms((prev) => prev.filter((x) => x.id !== r.id))}
                                aria-label={`Remove room ${r.roomNumber}`}
                                className="text-rose-400 hover:underline text-xs cursor-pointer"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Rent Pricing */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-6">
                <h3 className="text-sm font-semibold text-white mb-1">Default Monthly Rent per Bed</h3>
                <p className="text-xs text-slate-400 mb-4">
                  Sample values are editable defaults. Changes apply to new rooms and can be overridden per room below.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(['Single', 'Double', 'Triple', 'Four', 'Custom'] as SharingType[]).map((s) => (
                    <Field key={s} label={`${s} Sharing (₹/bed/month)`}>
                      <input
                        type="number"
                        min={0}
                        className={`${inputCls} font-mono tabular-nums`}
                        value={sharingDefaults[s]}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setSharingDefaults((prev) => ({ ...prev, [s]: val }));
                        }}
                      />
                    </Field>
                  ))}
                </div>
              </div>

              {rooms.length > 0 && (
                <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl overflow-hidden">
                  <div className="px-5 py-3 border-b border-white/[0.09] flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">Room-level Rent Overrides</h3>
                    <button
                      type="button"
                      onClick={() =>
                        setRooms((prev) =>
                          prev.map((r) => ({ ...r, monthlyRentPerBed: sharingDefaults[r.sharingType] || 0 }))
                        )
                      }
                      className="text-xs font-medium text-cyan-300 hover:underline cursor-pointer"
                    >
                      Apply defaults to all rooms
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-white/[0.04] border-b border-white/[0.09] text-xs text-slate-300">
                        <tr>
                          <th className="text-left font-medium px-4 py-2.5">Room</th>
                          <th className="text-left font-medium px-4 py-2.5">Sharing</th>
                          <th className="text-right font-medium px-4 py-2.5">Rent per Bed (₹/mo)</th>
                          <th className="text-right font-medium px-4 py-2.5">Room Potential</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {rooms.map((r) => (
                          <tr key={r.id}>
                            <td className="px-4 py-2.5 font-medium text-white">
                              {buildings.find((b) => b.id === r.buildingId)?.name} · {r.roomNumber}
                            </td>
                            <td className="px-4 py-2.5 text-slate-300">
                              {r.sharingType} ({r.bedCount} beds)
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <input
                                type="number"
                                min={0}
                                aria-label={`Rent for room ${r.roomNumber}`}
                                className="w-32 ml-auto text-right font-mono tabular-nums rounded-lg border border-white/[0.14] px-2.5 py-1 text-sm focus:border-cyan-400/60 focus:outline-none"
                                value={r.monthlyRentPerBed}
                                onChange={(e) => {
                                  const val = Math.max(0, Number(e.target.value) || 0);
                                  setRooms((prev) =>
                                    prev.map((x) => (x.id === r.id ? { ...x, monthlyRentPerBed: val } : x))
                                  );
                                }}
                              />
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-slate-200 tabular-nums">
                              {formatINR(r.monthlyRentPerBed * r.bedCount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Facilities */}
          {step === 4 && (
            <div className="bg-[#0E172A]/85 border border-white/[0.09] rounded-xl p-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-white mb-1">Select PG Facilities</h3>
                <p className="text-xs text-slate-400 mb-4">You can update these anytime from Settings.</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {DEFAULT_FACILITIES.map((item) => {
                    const active = facilities.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleFacility(item)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-500 border-cyan-400/60 text-white'
                            : 'bg-[#0E172A]/85 border-white/[0.09] text-slate-200 hover:bg-white/[0.04]'
                        }`}
                      >
                        <Check className={`w-3.5 h-3.5 shrink-0 ${active ? 'opacity-100' : 'opacity-25'}`} />
                        <span className="truncate">{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-white/[0.06] pt-5">
                <h4 className="text-xs font-semibold text-slate-200 mb-2">Custom Facilities</h4>
                <div className="flex gap-2">
                  <input
                    className={inputCls}
                    value={customFacilityInput}
                    onChange={(e) => setCustomFacilityInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomFacility();
                      }
                    }}
                    placeholder="e.g. Rooftop gym, RO drinking water"
                  />
                  <button type="button" onClick={addCustomFacility} className={btnSecondaryCls}>
                    Add
                  </button>
                </div>
                {customFacilities.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {customFacilities.map((cf) => (
                      <span
                        key={cf}
                        className="inline-flex items-center gap-1.5 text-xs text-slate-200 border border-white/[0.09] rounded-lg px-2.5 py-1 bg-white/[0.04]"
                      >
                        {cf}
                        <button
                          type="button"
                          onClick={() => setCustomFacilities((prev) => prev.filter((x) => x !== cf))}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                          aria-label={`Remove ${cf}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation Footer */}
        <div className="flex items-center justify-between gap-4 mt-8 pt-5 border-t border-white/[0.09]">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => {
              setError('');
              setStep((s) => Math.max(0, s - 1));
            }}
            className={btnSecondaryCls}
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          {step < STEPS.length - 1 ? (
            <button type="button" onClick={nextStep} className={btnPrimaryCls}>
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button type="button" onClick={finishSetup} className={btnPrimaryCls}>
              <Check className="w-4 h-4" />
              Finish Setup & Launch Dashboard
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
