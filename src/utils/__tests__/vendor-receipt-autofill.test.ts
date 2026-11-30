import { describe, expect, it } from 'vitest'
import { applyReceiptScan } from '../vendor-receipt-autofill'
import type { VendorOrderForm, VendorReceiptScan } from '@/types/Data'

const DEFAULT_DATE = '2026-11-30T12:00'

const emptyForm = (overrides: Partial<VendorOrderForm> = {}): VendorOrderForm => ({
  vendorId: '',
  vendorReference: '',
  tripDate: DEFAULT_DATE,
  driverId: '',
  carType: '',
  customerName: '',
  customerPhone: '',
  pickupAddress: '',
  destinationAddress: '',
  distance: 0,
  price: 0,
  ...overrides
})

const scan = (overrides: Partial<VendorReceiptScan> = {}): VendorReceiptScan => ({
  recognized: true,
  fields: {
    vendorReference: 'INV-2620261129104005000',
    tripDate: '2026-11-29T10:40',
    customerName: 'Bapak Contoh',
    destinationAddress: 'Jl. Contoh No. 1',
    distance: 9,
    price: 83000,
    pickupAddress: 'Bandara Halim Perdanakusuma'
  },
  duplicate: null,
  ...overrides
})

const opts = { defaultTripDate: DEFAULT_DATE, activeVendorIds: [1] }

describe('applyReceiptScan', () => {
  it('mengisi semua kolom kosong dan melaporkan kolom yang diisi', () => {
    const { form, filled } = applyReceiptScan(emptyForm(), scan(), opts)
    expect(form).toEqual(
      emptyForm({
        vendorId: '1',
        vendorReference: 'INV-2620261129104005000',
        tripDate: '2026-11-29T10:40',
        customerName: 'Bapak Contoh',
        destinationAddress: 'Jl. Contoh No. 1',
        distance: 9,
        price: 83000,
        pickupAddress: 'Bandara Halim Perdanakusuma'
      })
    )
    expect(filled.sort()).toEqual(
      [
        'customerName',
        'destinationAddress',
        'distance',
        'pickupAddress',
        'price',
        'tripDate',
        'vendorId',
        'vendorReference'
      ].sort()
    )
  })

  it('tidak menimpa kolom yang sudah diketik admin', () => {
    const { form, filled } = applyReceiptScan(
      emptyForm({ customerName: 'Ibu Admin', price: 90000, vendorId: '1' }),
      scan(),
      opts
    )
    expect(form.customerName).toBe('Ibu Admin')
    expect(form.price).toBe(90000)
    expect(filled).not.toContain('customerName')
    expect(filled).not.toContain('price')
    expect(filled).not.toContain('vendorId')
  })

  it('tanggal hanya diganti bila masih bawaan', () => {
    const { form, filled } = applyReceiptScan(emptyForm({ tripDate: '2026-11-28T08:00' }), scan(), opts)
    expect(form.tripDate).toBe('2026-11-28T08:00')
    expect(filled).not.toContain('tripDate')
  })

  it('struk tidak dikenali → form tidak berubah', () => {
    const before = emptyForm()
    const { form, filled } = applyReceiptScan(before, scan({ recognized: false, fields: {} }), opts)
    expect(form).toEqual(before)
    expect(filled).toEqual([])
  })

  it('lebih dari satu vendor aktif → vendor tidak dipilih otomatis', () => {
    const { form, filled } = applyReceiptScan(emptyForm(), scan(), { ...opts, activeVendorIds: [1, 2] })
    expect(form.vendorId).toBe('')
    expect(filled).not.toContain('vendorId')
  })

  it('jarak/harga tidak terbaca → tetap 0, tidak dilaporkan', () => {
    const fields = { ...scan().fields, distance: undefined, price: undefined }
    const { form, filled } = applyReceiptScan(emptyForm(), scan({ fields }), opts)
    expect(form.distance).toBe(0)
    expect(form.price).toBe(0)
    expect(filled).not.toContain('distance')
    expect(filled).not.toContain('price')
  })

  it('tidak mengubah objek form asli', () => {
    const before = emptyForm()
    applyReceiptScan(before, scan(), opts)
    expect(before.customerName).toBe('')
  })
})
