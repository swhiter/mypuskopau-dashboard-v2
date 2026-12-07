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
  points: 26,
  bonusTarget: 500000,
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
  it('membuang baris kosong, mengubah teks ke angka, mengurutkan naik berdasarkan point', () => {
    expect(
      tiersFromForm([
        { minPoints: '25', bonus: '500.000' },
        { minPoints: '', bonus: '' },
        { minPoints: 20, bonus: 400000 }
      ])
    ).toEqual([
      { minPoints: 20, bonus: 400000 },
      { minPoints: 25, bonus: 500000 }
    ])
  })

  it('baris setengah terisi tetap dikirim (server yang menolak) supaya admin tahu', () => {
    expect(tiersFromForm([{ minPoints: '20', bonus: '' }])).toEqual([{ minPoints: 20, bonus: NaN }])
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
      settings: { dailyTarget: 300000, monthlyTiers: [{ minPoints: 20, bonus: 400000 }, { minPoints: 25, bonus: 500000 }] },
      rows: [row({})],
      total: { drivers: 1, trx: 80, gross: 24000000, net: 9600000, points: 26, bonusTarget: 500000 }
    }
    const sheet = buildIncentiveSheetRows(report)
    expect(sheet[0]).toEqual(['Laporan Insentif Driver November 2026'])
    expect(sheet).toContainEqual(['Target harian per point', 300000])
    expect(sheet).toContainEqual(['Bonus target: minimal 20 point', 400000])
    expect(sheet).toContainEqual(['Bonus target: minimal 25 point', 500000])
    expect(sheet.some((r) => String(r[0]).includes('Bonus per point'))).toBe(false)
    const h = sheet.findIndex((r) => r[0] === 'No')
    expect(sheet[h]).toEqual(INCENTIVE_EXPORT_HEADER)
    expect(INCENTIVE_EXPORT_HEADER).toEqual([
      'No', 'Nama Driver', 'Kode Kendaraan', 'Transaksi', 'Pendapatan Kotor', 'Pendapatan Bersih',
      'Point', 'Bonus Target'
    ])
    expect(sheet[h + 1]).toEqual([1, 'AHMAD YANI', 'PK-01', 80, 24000000, 9600000, 26, 500000])
    expect(sheet[sheet.length - 1]).toEqual(['TOTAL', '1 driver', '', 80, 24000000, 9600000, 26, 500000])
  })
})
