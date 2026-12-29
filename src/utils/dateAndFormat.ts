import {
  AttendanceRecord,
  MAX_SLOTS_PER_SHIFT,
  SHIFT_CONFIG,
  SHIFT_ORDER,
  ShiftId,
  TOTAL_DAILY_SLOTS,
} from '../types/attendance';

export const NAMA_HARI = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

export const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export function getTodayDateKey(dateObj: Date = new Date()): string {
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatDateKeyToIndonesian(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return dateKey;
  return `${NAMA_HARI[d.getDay()]}, ${d.getDate()} ${NAMA_BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateObjectToIndonesian(dateObj: Date): string {
  return `${NAMA_HARI[dateObj.getDay()]}, ${dateObj.getDate()} ${NAMA_BULAN[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
}

export function getCurrentTimeString(dateObj: Date = new Date()): string {
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const mm = String(dateObj.getMinutes()).padStart(2, '0');
  const ss = String(dateObj.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function detectCurrentActiveShift(dateObj: Date): ShiftId {
  const hour = dateObj.getHours();
  if (hour >= 7 && hour < 15) return '1';
  if (hour >= 15 && hour < 23) return '2';
  return '3';
}

export function buildSingleShiftWhatsAppReport(
  shiftId: ShiftId,
  dateKey: string,
  allRecordsForDate: AttendanceRecord[]
): string {
  const cfg = SHIFT_CONFIG[shiftId];
  const records = allRecordsForDate
    .filter((r) => r.shift === shiftId)
    .sort((a, b) => a.createdAtMs - b.createdAtMs);
  const humanDate = formatDateKeyToIndonesian(dateKey);

  let text = `*LAPORAN ABsenbps - ${cfg.name.toUpperCase()}*\n`;
  text += `📅 Hari/Tanggal: *${humanDate}*\n`;
  text += `⏰ Jam Operasional: *${cfg.labelWib}*\n`;
  text += `👥 Kehadiran: *${records.length}/${MAX_SLOTS_PER_SHIFT} Anggota*\n`;
  text += `────────────────────\n`;

  if (records.length === 0) {
    text += `_Belum ada anggota yang tercatat pada ${cfg.name}._\n`;
  } else {
    for (let i = 0; i < MAX_SLOTS_PER_SHIFT; i++) {
      const r = records[i];
      if (r) {
        const notePart = r.note && r.note !== '-' ? ` _(${r.note})_` : '';
        text += `${i + 1}. ${r.name} — [${r.status}] • ${r.timeStr}${notePart}\n`;
      } else {
        text += `${i + 1}. _(Kosong)_\n`;
      }
    }
  }

  text += `────────────────────\n`;
  text += `_Dicatat otomatis melalui ABsenbps_`;
  return text;
}

export function buildAllShiftsWhatsAppReport(
  dateKey: string,
  allRecordsForDate: AttendanceRecord[]
): string {
  const humanDate = formatDateKeyToIndonesian(dateKey);
  let text = `*LAPORAN ABsenbps*\n`;
  text += `📅 Hari/Tanggal: *${humanDate}*\n`;
  text += `👥 Total Terisi: *${allRecordsForDate.length}/${TOTAL_DAILY_SLOTS} Anggota*\n`;
  text += `────────────────────\n\n`;

  for (const shiftId of SHIFT_ORDER) {
    const cfg = SHIFT_CONFIG[shiftId];
    const sRecords = allRecordsForDate
      .filter((r) => r.shift === shiftId)
      .sort((a, b) => a.createdAtMs - b.createdAtMs);

    text += `*${cfg.name.toUpperCase()}* (${cfg.timeRange})\n`;
    text += `Status Slot: ${sRecords.length}/${MAX_SLOTS_PER_SHIFT} Anggota\n`;

    for (let i = 0; i < MAX_SLOTS_PER_SHIFT; i++) {
      const r = sRecords[i];
      if (r) {
        const notePart = r.note && r.note !== '-' ? ` _(${r.note})_` : '';
        text += `${i + 1}. ${r.name} — [${r.status}] • ${r.timeStr}${notePart}\n`;
      } else {
        text += `${i + 1}. _(Kosong)_\n`;
      }
    }
    text += `\n`;
  }

  text += `_Dicatat otomatis melalui ABsenbps_`;
  return text;
}

function escapeCsvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function buildCsvContent(
  dateKey: string,
  allRecordsForDate: AttendanceRecord[]
): string {
  const headers = [
    'Tanggal',
    'Hari',
    'Shift',
    'Jam Operasional',
    'Slot',
    'Nama Anggota',
    'Status',
    'Jam Absen',
    'Catatan',
  ];
  const humanDate = formatDateKeyToIndonesian(dateKey);
  const hariName = humanDate.split(',')[0] || '';
  const rows: string[] = [headers.join(',')];

  for (const shiftId of SHIFT_ORDER) {
    const cfg = SHIFT_CONFIG[shiftId];
    const sRecords = allRecordsForDate
      .filter((r) => r.shift === shiftId)
      .sort((a, b) => a.createdAtMs - b.createdAtMs);

    for (let i = 0; i < MAX_SLOTS_PER_SHIFT; i++) {
      const r = sRecords[i];
      rows.push(
        [
          escapeCsvCell(dateKey),
          escapeCsvCell(hariName),
          escapeCsvCell(cfg.name),
          escapeCsvCell(cfg.timeRange),
          escapeCsvCell(String(i + 1)),
          escapeCsvCell(r ? r.name : 'Kosong'),
          escapeCsvCell(r ? r.status : '-'),
          escapeCsvCell(r ? r.timeStr : '-'),
          escapeCsvCell(r && r.note ? r.note : '-'),
        ].join(',')
      );
    }
  }

  return '\uFEFF' + rows.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function triggerCsvDownload(dateKey: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ABsenbps_${dateKey}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
