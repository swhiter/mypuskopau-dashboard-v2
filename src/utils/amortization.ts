// Potongan bulanan otomatis (asuransi dibayar dimuka, penyusutan).
// Aturan sama dengan backend (schedule.rules.ts).
import type { BusinessUnit } from './accounting'
import { GL_AUTO_START } from './accounting-report'

export type ScheduleKind = 'ASURANSI' | 'PENYUSUTAN'
export const SCHEDULE_KIND_LABELS: Record<ScheduleKind, string> = {
  ASURANSI: 'Asuransi',
  PENYUSUTAN: 'Penyusutan'
}
export const SCHEDULE_START_MONTH = GL_AUTO_START.slice(0, 7)
const ROUNDING_CENTS = 100000 // sisa < Rp1.000 digabung ke bulan terakhir
const MAX_MONTHS = 600

export interface ScheduleForm {
  name: string
  kind: ScheduleKind
  unit: BusinessUnit
  expenseAccount: string
  creditAccount: string
  total: number | string
  monthly: number | string
  startMonth: string
}

const cents = (value: number | string): number => Math.round((Number(value) || 0) * 100)

/** Lama potongan dan bulan terakhir; null bila angka belum lengkap / tidak wajar. */
export const schedulePreview = (
  form: Pick<ScheduleForm, 'total' | 'monthly' | 'startMonth'>
): { months: number; lastMonth: string } | null => {
  const total = cents(form.total)
  const monthly = cents(form.monthly)
  if (total <= 0 || monthly <= 0 || monthly > total || total / monthly > MAX_MONTHS) return null
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(form.startMonth)) return null
  let months = 0
  let remaining = total
  while (remaining > 0) {
    remaining -= remaining - monthly < ROUNDING_CENTS ? remaining : monthly
    months += 1
  }
  const [year, mon] = form.startMonth.split('-').map(Number)
  return { months, lastMonth: new Date(Date.UTC(year, mon - 2 + months, 1)).toISOString().slice(0, 7) }
}

export const scheduleReady = (form: ScheduleForm): boolean =>
  !!form.name.trim() &&
  !!form.expenseAccount &&
  !!form.creditAccount &&
  form.startMonth >= SCHEDULE_START_MONTH &&
  schedulePreview(form) !== null
