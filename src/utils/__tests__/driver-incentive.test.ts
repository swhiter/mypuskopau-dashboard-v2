import { describe, expect, it } from 'vitest'
import {
  INCENTIVE_EXPORT_HEADER,
  buildIncentiveSheetRows,
  filterIncentiveRows,
  parseRupiahInput,
  tiersFromForm
} from '../driver-incentive'
import type { IncentiveReport, IncentiveRow } from '@/services/reports/driver-incentive.api'

const row = (over: Partial<IncentiveRow>): IncentiveRow => ({
  driverId: 7,
  driverName: 'AHMAD YANI',
  vehicleCode: 'PK-01',
  trx: 80,
  gross: 24000000,
  net: 9600000,
  points: 60,
  bonusPoint: 300000,
  bonusTarget: 300000,
  totalBonus: 600000,
  ...over
})

describe('parseRupiahInput', () => {
  it('menerima angka, teks "23.000.000", "Rp 300.000"; kosong/teks lain → null', () => {
    expect(parseRupiahInput(300000)).toBe(300000)
    expect(parseRupiahInput('23.000.000')).toBe(23000000)
    expect(parseRupiahInput('Rp 300.000')).toBe(300000)
    expect(parseRupiahInput('')).toBeNull()
    expect(parseRupiahInput('abc')).toBeNull()
  })
})

describe('tiersFromForm', () => {
  it('membuang baris kosong, mengubah teks ke angka, mengurutkan naik', () => {
    expect(
      tiersFromForm([
        { minGross: '25.000.000', bonus: '500.000' },
        { minGross: '', bonus: '' },
        { minGross: '23000000', bonus: 300000 }
      ])
    ).toEqual([
      { minGross: 23000000, bonus: 300000 },
      { minGross: 25000000, bonus: 500000 }
    ])
  })

  it('baris setengah terisi tetap dikirim (server yang menolak) supaya admin tahu', () => {
    expect(tiersFromForm([{ minGross: '23.000.000', bonus: '' }])).toEqual([{ minGross: 23000000, bonus: NaN }])
  })
})

describe('filterIncentiveRows', () => {
  const rows = [row({ driverId: 1, driverName: 'Ahmad Yani', vehicleCode: 'PK-01' }), row({ driverId: 2, driverName: 'Budi', vehicleCode: 'IV-12' })]

  it('mencari nama atau kode kendaraan, tidak peka huruf besar', () => {
    expect(filterIncentiveRows(rows, 'yani').map((r) => r.driverId)).toEqual([1])
    expect(filterIncentiveRows(rows, 'iv-1').map((r) => r.driverId)).toEqual([2])
    expect(filterIncentiveRows(rows, '  ')).toHaveLength(2)
  })
})

describe('buildIncentiveSheetRows', () => {
  it('judul, pengaturan, header, baris driver (angka tetap angka), total', () => {
    const report: IncentiveReport = {
      month: '2026-11',
      settings: { dailyTarget: 300000, bonusPerPoint: 5000, monthlyTiers: [{ minGross: 23000000, bonus: 300000 }] },
      rows: [row({})],
      total: { drivers: 1, trx: 80, gross: 24000000, net: 9600000, points: 60, bonusPoint: 300000, bonusTarget: 300000, totalBonus: 600000 }
    }
    const sheet = buildIncentiveSheetRows(report)
    expect(sheet[0]).toEqual(['Laporan Insentif Driver November 2026'])
    expect(sheet).toContainEqual(['Target harian per point', 300000])
    expect(sheet).toContainEqual(['Bonus per point', 5000])
    expect(sheet).toContainEqual(['Bonus target: pendapatan kotor ≥ 23.000.000', 300000])
    const h = sheet.findIndex((r) => r[0] === 'No')
    expect(sheet[h]).toEqual(INCENTIVE_EXPORT_HEADER)
    expect(INCENTIVE_EXPORT_HEADER).toEqual([
      'No', 'Nama Driver', 'Kode Kendaraan', 'Transaksi', 'Pendapatan Kotor', 'Pendapatan Bersih',
      'Point', 'Bonus Point', 'Bonus Target', 'Total Bonus'
    ])
    expect(sheet[h + 1]).toEqual([1, 'AHMAD YANI', 'PK-01', 80, 24000000, 9600000, 60, 300000, 300000, 600000])
    expect(sheet[sheet.length - 1]).toEqual(['TOTAL', '1 driver', '', 80, 24000000, 9600000, 60, 300000, 300000, 600000])
  })
})
