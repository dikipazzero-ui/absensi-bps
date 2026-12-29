import { FormEvent, useRef, useState } from 'react';
import { Send, User, UserCheck } from 'lucide-react';
import {
  ATTENDANCE_STATUS_OPTIONS,
  AttendanceStatus,
  BLUEPRINT_LIMITS,
  MAX_SLOTS_PER_SHIFT,
  SHIFT_CONFIG,
  SHIFT_ORDER,
  ShiftId,
} from '../types/attendance';

interface CheckInFormProps {
  selectedShift: ShiftId;
  onShiftChange: (shift: ShiftId) => void;
  shiftCounts: Record<ShiftId, number>;
  onSubmitAttendance: (payload: {
    name: string;
    shift: ShiftId;
    status: AttendanceStatus;
    note: string;
  }) => boolean;
}

export function CheckInForm({
  selectedShift,
  onShiftChange,
  shiftCounts,
  onSubmitAttendance,
}: CheckInFormProps) {
  const [name, setName] = useState('');
  const [status, setStatus] = useState<AttendanceStatus>('Hadir');
  const [note, setNote] = useState('');
  const [isCoolingDown, setIsCoolingDown] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const selectedShiftFull = shiftCounts[selectedShift] >= MAX_SLOTS_PER_SHIFT;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isCoolingDown) return;

    const accepted = onSubmitAttendance({
      name,
      shift: selectedShift,
      status,
      note,
    });

    if (accepted) {
      setIsCoolingDown(true);
      setName('');
      setNote('');
      nameInputRef.current?.focus();
      window.setTimeout(() => setIsCoolingDown(false), 250);
    } else {
      nameInputRef.current?.focus();
    }
  };

  return (
    <section className="bg-slate-900 rounded-2xl border border-slate-800 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-950 text-emerald-400 border border-emerald-800/80 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-white">
              Form Input Absensi Cepat
            </h2>
            <p className="text-xs font-semibold text-slate-400">
              Pilih shift dan isi nama untuk mencatat kehadiran ke papan publik
            </p>
          </div>
        </div>
        {selectedShiftFull && (
          <p className="text-xs font-bold text-amber-300">
            {SHIFT_CONFIG[selectedShift].name} sudah penuh (4/4)
          </p>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end"
      >
        {/* Nama Anggota */}
        <div className="lg:col-span-4">
          <label
            htmlFor="input-name"
            className="block text-xs font-bold text-slate-200 mb-1.5"
          >
            Nama Anggota <span className="text-rose-400">*</span>
          </label>
          <div className="relative">
            <User
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={nameInputRef}
              type="text"
              id="input-name"
              required
              maxLength={BLUEPRINT_LIMITS.NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              autoComplete="name"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-white placeholder:text-slate-400 placeholder:font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 transition-colors"
            />
          </div>
        </div>

        {/* Pilihan Shift */}
        <div className="lg:col-span-3">
          <label
            htmlFor="input-shift"
            className="block text-xs font-bold text-slate-200 mb-1.5"
          >
            Pilihan Shift <span className="text-rose-400">*</span>
          </label>
          <select
            id="input-shift"
            required
            value={selectedShift}
            onChange={(e) => onShiftChange(e.target.value as ShiftId)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 transition-colors cursor-pointer"
          >
            {SHIFT_ORDER.map((id) => {
              const cfg = SHIFT_CONFIG[id];
              const count = shiftCounts[id];
              return (
                <option key={id} value={id}>
                  {cfg.shortName} ({cfg.timeRange}) · {count}/{MAX_SLOTS_PER_SHIFT}
                </option>
              );
            })}
          </select>
        </div>

        {/* Status Kehadiran */}
        <div className="lg:col-span-2">
          <label
            htmlFor="input-status"
            className="block text-xs font-bold text-slate-200 mb-1.5"
          >
            Status Kehadiran
          </label>
          <select
            id="input-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 transition-colors cursor-pointer"
          >
            {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Catatan Opsional */}
        <div className="lg:col-span-2">
          <label
            htmlFor="input-note"
            className="block text-xs font-bold text-slate-200 mb-1.5"
          >
            Catatan (Opsional)
          </label>
          <input
            type="text"
            id="input-note"
            maxLength={BLUEPRINT_LIMITS.NOTE_MAX}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Pos / Keterangan..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-white placeholder:text-slate-400 placeholder:font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 transition-colors"
          />
        </div>

        {/* Submit Button */}
        <div className="lg:col-span-1">
          <button
            type="submit"
            disabled={isCoolingDown}
            className={`w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
              isCoolingDown ? 'opacity-75 cursor-wait' : ''
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Absen</span>
          </button>
        </div>
      </form>
    </section>
  );
}
