// Laporan Insentif Driver: bantuan form pengaturan, pencarian, dan susunan sheet Excel.
import type { IncentiveReport, IncentiveRow, IncentiveTier } from '@/services/reports/driver-incentive.api'

type Cell = string | number

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
]

export const monthLabel = (month: string): string => {
  const [year, mon] = month.split('-')
  return `${MONTHS[Number(mon) - 1] ?? mon} ${year}`
}

const thousands = (n: number): string => n.toLocaleString('id-ID')

/** "23.000.000", "Rp 300.000", 300000 → angka; kosong / bukan angka → null */
export const parseRupiahInput = (value: string | number | null | undefined): number | null => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const digits = String(value ?? '').replace(/[^\d]/g, '')
  return digits === '' ? null : Number(digits)
}

export interface TierFormRow {
  minGross: string | number
  bonus: string | number
}

// Baris kosong dibuang; baris setengah terisi tetap dikirim (NaN) agar server menolak dengan pesan jelas.
export const tiersFromForm = (rows: TierFormRow[]): IncentiveTier[] =>
  rows
    .map((r) => ({ minGross: parseRupiahInput(r.minGross), bonus: parseRupiahInput(r.bonus) }))
    .filter((r) => r.minGross !== null || r.bonus !== null)
    .map((r) => ({ minGross: r.minGross ?? NaN, bonus: r.bonus ?? NaN }))
    .sort((a, b) => a.minGross - b.minGross)

export const filterIncentiveRows = (rows: IncentiveRow[], search: string): IncentiveRow[] => {
  const q = search.trim().toLowerCase()
  if (!q) return rows
  return rows.filter((r) => r.driverName.toLowerCase().includes(q) || (r.vehicleCode ?? '').toLowerCase().includes(q))
}

export const INCENTIVE_EXPORT_HEADER = [
  'No', 'Nama Driver', 'Kode Kendaraan', 'Transaksi', 'Pendapatan Kotor', 'Pendapatan Bersih',
  'Point', 'Bonus Point', 'Bonus Target', 'Total Bonus'
]

export const INCENTIVE_EXPORT_WIDTHS = [5, 28, 15, 11, 18, 18, 8, 14, 14, 14]

// Angka rupiah tetap angka (bukan teks) agar bisa dijumlah di Excel
export const buildIncentiveSheetRows = (report: IncentiveReport): Cell[][] => {
  const { settings, rows, total } = report
  const setting: Cell[][] = [
    ['Target harian per point', settings.dailyTarget],
    ['Bonus per point', settings.bonusPerPoint],
    ...settings.monthlyTiers.map((t): Cell[] => [`Bonus target: pendapatan kotor ≥ ${thousands(t.minGross)}`, t.bonus])
  ]
  const body = rows.map((r, i): Cell[] => [
    i + 1, r.driverName, r.vehicleCode ?? '', r.trx, r.gross, r.net, r.points, r.bonusPoint, r.bonusTarget, r.totalBonus
  ])
  const totalRow: Cell[] = [
    'TOTAL', `${total.drivers} driver`, '', total.trx, total.gross, total.net,
    total.points, total.bonusPoint, total.bonusTarget, total.totalBonus
  ]
  return [[`Laporan Insentif Driver ${monthLabel(report.month)}`], [], ...setting, [], INCENTIVE_EXPORT_HEADER, ...body, totalRow]
}
