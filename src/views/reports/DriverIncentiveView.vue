<template>
  <PageContainer :title="$t('title.driverIncentive')">
    <PageCard :loading="loading">
      <div class="flex flex-wrap items-end gap-3">
        <div class="field">
          <label>Bulan</label>
          <input type="month" v-model="month" :max="thisMonth" class="input" @change="load" />
        </div>
        <div class="field">
          <label>Cari driver</label>
          <input type="text" v-model="search" placeholder="Nama / kode kendaraan" class="input" />
        </div>
        <div class="flex-1" />
        <MainButton label="Ubah pengaturan" outline white @click="openSettings" />
        <MainButton :label="$t('label.downloadExcel')" :disabled="!report" @click="downloadExcel" />
      </div>

      <div v-if="report" class="settings-summary">
        <span>Target harian: <b>{{ formatRupiah(report.settings.dailyTarget) }}</b> = 1 point</span>
        <span>Bonus per point: <b>{{ formatRupiah(report.settings.bonusPerPoint) }}</b></span>
        <span v-if="report.settings.monthlyTiers.length === 0">Bonus target bulanan: <b>belum diatur</b></span>
        <span v-for="tier in report.settings.monthlyTiers" :key="tier.minGross">
          Kotor ≥ {{ formatRupiah(tier.minGross) }} → <b>{{ formatRupiah(tier.bonus) }}</b>
        </span>
      </div>

      <div class="table-wrapper">
        <table class="report-table">
          <thead>
            <tr>
              <th>No</th>
              <th>Nama Driver</th>
              <th>Kode</th>
              <th class="num">Transaksi</th>
              <th class="num">Pendapatan Kotor</th>
              <th class="num">Pendapatan Bersih</th>
              <th class="num">Point</th>
              <th class="num">Bonus Point</th>
              <th class="num">Bonus Target</th>
              <th class="num">Total Bonus</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in visibleRows" :key="row.driverId">
              <td>{{ index + 1 }}</td>
              <td>{{ row.driverName }}</td>
              <td>{{ row.vehicleCode }}</td>
              <td class="num">{{ row.trx }}</td>
              <td class="num">{{ formatRupiah(row.gross) }}</td>
              <td class="num">{{ formatRupiah(row.net) }}</td>
              <td class="num">{{ row.points }}</td>
              <td class="num">{{ formatRupiah(row.bonusPoint) }}</td>
              <td class="num">{{ formatRupiah(row.bonusTarget) }}</td>
              <td class="num"><b>{{ formatRupiah(row.totalBonus) }}</b></td>
            </tr>
            <tr v-if="report && visibleRows.length === 0">
              <td colspan="10" class="empty-note">Tidak ada data driver.</td>
            </tr>
          </tbody>
          <tfoot v-if="report">
            <tr>
              <td colspan="3">{{ $t('label.total') }} ({{ report.total.drivers }} driver)</td>
              <td class="num">{{ report.total.trx }}</td>
              <td class="num">{{ formatRupiah(report.total.gross) }}</td>
              <td class="num">{{ formatRupiah(report.total.net) }}</td>
              <td class="num">{{ report.total.points }}</td>
              <td class="num">{{ formatRupiah(report.total.bonusPoint) }}</td>
              <td class="num">{{ formatRupiah(report.total.bonusTarget) }}</td>
              <td class="num">{{ formatRupiah(report.total.totalBonus) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p class="note">
        Hanya perhitungan bantu: tidak dicatat ke kas atau penggajian. Pengaturan berlaku untuk semua bulan.
        Total di bawah selalu untuk seluruh driver bulan ini (tidak ikut pencarian).
      </p>
    </PageCard>

    <div v-if="settingsOpen" class="modal-backdrop" @click.self="closeSettings">
      <div class="modal">
        <h3 class="modal-title">Pengaturan Insentif Driver</h3>
        <div class="field">
          <label>Target pendapatan kotor harian per point (Rp)</label>
          <input v-model="form.dailyTarget" inputmode="numeric" class="input" placeholder="300.000" />
        </div>
        <div class="field">
          <label>Bonus per point (Rp)</label>
          <input v-model="form.bonusPerPoint" inputmode="numeric" class="input" placeholder="0" />
        </div>
        <div class="field">
          <label>Bonus target bulanan (pendapatan kotor sebulan)</label>
          <div v-for="(tier, index) in form.tiers" :key="index" class="flex items-center gap-2">
            <span>≥</span>
            <input v-model="tier.minGross" inputmode="numeric" class="input flex-1" placeholder="23.000.000" />
            <span>→</span>
            <input v-model="tier.bonus" inputmode="numeric" class="input flex-1" placeholder="300.000" />
            <button type="button" class="link-danger" @click="form.tiers.splice(index, 1)">Hapus</button>
          </div>
          <button v-if="form.tiers.length < 20" type="button" class="link" @click="form.tiers.push({ minGross: '', bonus: '' })">
            + Tambah tingkat
          </button>
        </div>
        <div class="flex justify-end gap-2 mt-4">
          <MainButton label="Batal" outline white :disabled="saving" @click="closeSettings" />
          <MainButton label="Simpan" :disabled="saving" @click="saveSettings" />
        </div>
      </div>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import * as XLSX from 'xlsx'
import PageCard from '@/components/atoms/PageCard.vue'
import PageContainer from '@/components/atoms/PageContainer.vue'
import MainButton from '@/components/atoms/MainButton.vue'
import { handleErrorResponse } from '@/utils/common'
import { formatRupiah } from '@/utils/payroll-format'
import { useToasterStore } from '@/stores/toaster'
import driverIncentiveService, { type IncentiveReport } from '@/services/reports/driver-incentive.api'
import {
  INCENTIVE_EXPORT_WIDTHS,
  buildIncentiveSheetRows,
  filterIncentiveRows,
  parseRupiahInput,
  tiersFromForm,
  type TierFormRow
} from '@/utils/driver-incentive'

const { t } = useI18n()
const toast = useToasterStore()

// Bulan WIB saat ini (YYYY-MM)
const thisMonth = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' }).slice(0, 7)

const month = ref(thisMonth)
const search = ref('')
const report = ref<IncentiveReport | null>(null)
const loading = ref(false)

const visibleRows = computed(() => filterIncentiveRows(report.value?.rows ?? [], search.value))

const load = async (): Promise<void> => {
  if (!month.value) return
  loading.value = true
  try {
    const { data } = await driverIncentiveService.getReport(month.value)
    report.value = data
  } catch (error) {
    handleErrorResponse(error)
  } finally {
    loading.value = false
  }
}

// ==== Pengaturan ====
const settingsOpen = ref(false)
const saving = ref(false)
const form = ref<{ dailyTarget: string; bonusPerPoint: string; tiers: TierFormRow[] }>({
  dailyTarget: '',
  bonusPerPoint: '',
  tiers: []
})

const thousands = (n: number): string => n.toLocaleString('id-ID')

const openSettings = async (): Promise<void> => {
  try {
    const { data } = await driverIncentiveService.getSettings()
    form.value = {
      dailyTarget: thousands(data.dailyTarget),
      bonusPerPoint: thousands(data.bonusPerPoint),
      tiers: data.monthlyTiers.map((tier) => ({ minGross: thousands(tier.minGross), bonus: thousands(tier.bonus) }))
    }
    settingsOpen.value = true
  } catch (error) {
    handleErrorResponse(error)
  }
}

const closeSettings = (): void => {
  if (!saving.value) settingsOpen.value = false
}

const saveSettings = async (): Promise<void> => {
  saving.value = true
  try {
    await driverIncentiveService.updateSettings({
      dailyTarget: parseRupiahInput(form.value.dailyTarget) ?? NaN,
      bonusPerPoint: parseRupiahInput(form.value.bonusPerPoint) ?? 0,
      monthlyTiers: tiersFromForm(form.value.tiers)
    })
    toast.success({ text: t('alert.successSave') })
    settingsOpen.value = false
    await load()
  } catch (error) {
    handleErrorResponse(error)
  } finally {
    saving.value = false
  }
}

// Excel memakai laporan yang tampil (seluruh driver bulan itu), termasuk pengaturan dan baris total
const downloadExcel = (): void => {
  if (!report.value) return
  const sheet = XLSX.utils.aoa_to_sheet(buildIncentiveSheetRows(report.value))
  sheet['!cols'] = INCENTIVE_EXPORT_WIDTHS.map((wch) => ({ wch }))
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Insentif Driver')
  XLSX.writeFile(book, `insentif_driver_${report.value.month}.xlsx`)
}

onMounted(() => {
  load()
})
</script>

<style scoped>
.field {
  @apply flex flex-col space-y-1 text-sm mt-2
}

.input {
  @apply border border-buttonGray rounded-lg px-3 py-2 text-sm bg-white
}

.settings-summary {
  @apply flex flex-wrap gap-x-6 gap-y-1 text-sm my-3 p-3 rounded-lg bg-gray-50 border border-buttonGray
}

.table-wrapper {
  @apply w-full overflow-x-auto border border-buttonGray rounded-lg
}

.report-table {
  @apply w-full text-sm
}

.report-table th,
.report-table td {
  @apply px-3 py-2 border-b border-buttonGray whitespace-nowrap text-left
}

.report-table thead {
  @apply bg-gray-100
}

.report-table .num {
  @apply text-right
}

.report-table tfoot td {
  @apply font-semibold bg-gray-50
}

.empty-note {
  @apply text-center text-accentGray
}

.note {
  @apply text-xs text-accentGray mt-2
}

.modal-backdrop {
  @apply fixed inset-0 bg-black/40 flex items-center justify-center z-50
}

.modal {
  @apply bg-white rounded-xl p-5 w-full max-w-lg max-h-[90vh] overflow-y-auto
}

.modal-title {
  @apply text-lg font-semibold mb-2
}

.link {
  @apply text-sm text-blue-600 text-left mt-1
}

.link-danger {
  @apply text-sm text-red-600
}
</style>
