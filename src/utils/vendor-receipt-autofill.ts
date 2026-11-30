import type { VendorOrderForm, VendorReceiptScan } from '@/types/Data'

// Isi otomatis form Input Struk Vendor dari hasil baca foto struk (OCR di server).
// Hanya kolom yang masih kosong yang diisi: ketikan admin tidak pernah ditimpa.

export type AutofillKey =
  | 'vendorReference'
  | 'tripDate'
  | 'customerName'
  | 'destinationAddress'
  | 'distance'
  | 'price'
  | 'pickupAddress'
  | 'vendorId'

export interface AutofillOptions {
  /** nilai tanggal bawaan form (dianggap "belum diisi") */
  defaultTripDate: string
  /** vendor aktif; vendor dipilih otomatis hanya jika tepat satu */
  activeVendorIds: number[]
}

const TEXT_KEYS = ['vendorReference', 'customerName', 'destinationAddress', 'pickupAddress'] as const
const NUMBER_KEYS = ['distance', 'price'] as const

export function applyReceiptScan(
  current: VendorOrderForm,
  scan: VendorReceiptScan,
  opts: AutofillOptions
): { form: VendorOrderForm; filled: AutofillKey[] } {
  const form: VendorOrderForm = { ...current }
  const filled: AutofillKey[] = []
  if (!scan.recognized) return { form, filled }
  const fields = scan.fields

  for (const key of TEXT_KEYS) {
    const value = fields[key]
    if (value && !form[key].trim()) {
      form[key] = value
      filled.push(key)
    }
  }
  for (const key of NUMBER_KEYS) {
    const value = fields[key]
    if (value !== undefined && value > 0 && !Number(form[key])) {
      form[key] = value
      filled.push(key)
    }
  }
  if (fields.tripDate && form.tripDate === opts.defaultTripDate) {
    form.tripDate = fields.tripDate
    filled.push('tripDate')
  }
  if (form.vendorId === '' && opts.activeVendorIds.length === 1) {
    form.vendorId = String(opts.activeVendorIds[0])
    filled.push('vendorId')
  }
  return { form, filled }
}
