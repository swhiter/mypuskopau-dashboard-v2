import { describe, expect, it } from 'vitest'
import { schedulePreview, scheduleReady, type ScheduleForm } from '../amortization'

const form = (patch: Partial<ScheduleForm> = {}): ScheduleForm => ({
  name: 'Asuransi Investor 1 unit',
  kind: 'ASURANSI',
  unit: 'INVESTOR',
  expenseAccount: '6-109',
  creditAccount: '1-302.04',
  total: 26958013,
  monthly: 1497668,
  startMonth: '2026-11',
  ...patch
})

describe('amortization schedule helpers', () => {
  it('previews months and the last month, same rule as the backend', () => {
    expect(schedulePreview(form())).toEqual({ months: 18, lastMonth: '2028-04' })
    expect(schedulePreview(form({ total: 821440332.52, monthly: 17477453.88 }))).toEqual({ months: 47, lastMonth: '2030-09' })
    expect(schedulePreview(form({ total: 71962923.38, monthly: 1497667.5 }))).toEqual({ months: 49, lastMonth: '2030-11' })
  })

  it('has no preview for incomplete or unrealistic numbers', () => {
    expect(schedulePreview(form({ monthly: '' }))).toBeNull()
    expect(schedulePreview(form({ monthly: 1 }))).toBeNull()
    expect(schedulePreview(form({ monthly: 99999999999 }))).toBeNull()
    expect(schedulePreview(form({ startMonth: '' }))).toBeNull()
  })

  it('is ready only when everything is filled and starts from November 2026', () => {
    expect(scheduleReady(form())).toBe(true)
    expect(scheduleReady(form({ name: ' ' }))).toBe(false)
    expect(scheduleReady(form({ creditAccount: '' }))).toBe(false)
    expect(scheduleReady(form({ startMonth: '2026-10' }))).toBe(false)
  })
})
