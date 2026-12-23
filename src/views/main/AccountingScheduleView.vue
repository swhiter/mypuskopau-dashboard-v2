<template>
  <PageContainer :title="$t('title.monthlySchedule')">
    <PageCard>
      <div class="space-y-4">
        <div class="flex flex-wrap items-center gap-3">
          <select v-model="unit" class="filter">
            <option value="">Semua unit</option>
            <option v-for="item in UNITS" :key="item" :value="item">{{ UNIT_LABELS[item] }}</option>
          </select>
          <label class="flex items-center gap-2 text-sm">
            <input v-model="showVoid" type="checkbox" /> Tampilkan yang VOID
          </label>
          <button v-if="canWrite" class="btn-primary ml-auto" @click="openForm">+ Jadwal Baru</button>
        </div>

        <div v-if="form" class="rounded-lg border border-gray-200 p-4 space-y-3 text-sm">
          <p class="font-semibold">Jadwal potongan baru</p>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label class="field">Nama
              <input v-model="form.name" class="filter" maxlength="120" placeholder="mis. Asuransi Puskopau 2 unit" />
            </label>
            <label class="field">Jenis
              <select v-model="form.kind" class="filter">
                <option v-for="(label, key) in SCHEDULE_KIND_LABELS" :key="key" :value="key">{{ label }}</option>
              </select>
            </label>
            <label class="field">Unit
              <select v-model="form.unit" class="filter">
                <option v-for="item in UNITS" :key="item" :value="item">{{ UNIT_LABELS[item] }}</option>
              </select>
            </label>
            <label class="field">Bulan mulai dipotong
              <input v-model="form.startMonth" type="month" class="filter" :min="SCHEDULE_START_MONTH" />
            </label>
            <label class="field">Akun beban
              <select v-model="form.expenseAccount" class="filter">
                <option value="">Pilih akun</option>
                <option v-for="account in choices('BEBAN')" :key="account.code" :value="account.code">
                  {{ account.code }} {{ account.name }}
                </option>
              </select>
            </label>
            <label class="field">Akun yang dikurangi (asuransi dimuka / akumulasi penyusutan)
              <select v-model="form.creditAccount" class="filter">
                <option value="">Pilih akun</option>
                <option v-for="account in choices('ASET')" :key="account.code" :value="account.code">
                  {{ account.code }} {{ account.name }}
                </option>
              </select>
            </label>
            <label class="field">Nilai yang akan dipotong (total)
              <input v-model="form.total" type="number" min="0" step="0.01" class="filter text-right" />
            </label>
            <label class="field">Potongan per bulan
              <input v-model="form.monthly" type="number" min="0" step="0.01" class="filter text-right" />
            </label>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <span v-if="preview" class="font-semibold">
              Dipotong {{ preview.months }} bulan, habis {{ monthLabel(preview.lastMonth) }}
            </span>
            <span class="ml-auto"></span>
            <button class="px-3 py-2" @click="form = null">Batal</button>
            <button class="btn-primary" :disabled="!ready || saving" @click="save">Simpan</button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-sm report">
            <thead>
              <tr>
                <th>Jadwal</th>
                <th>Unit</th>
                <th>Akun</th>
                <th class="num">Nilai</th>
                <th class="num">Per bulan</th>
                <th class="num">Sudah dipotong</th>
                <th class="num">Sisa</th>
                <th>Mulai</th>
                <th>Selesai</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in visible" :key="row.id" :class="row.status === 'VOID' ? 'text-gray-400' : ''">
                <td>
                  {{ row.name }}
                  <div class="text-xs text-accentGray">{{ SCHEDULE_KIND_LABELS[row.kind] }} #{{ row.id }}</div>
                  <div v-if="row.status === 'VOID'" class="text-xs">VOID: {{ row.voidReason }}</div>
                  <div v-if="row.shortBalance" class="text-xs text-red-600">
                    Saldo akun {{ formatRupiah(row.balance) }} kurang dari sisa. Cek apakah pembayarannya sudah diinput.
                  </div>
                </td>
                <td>{{ UNIT_LABELS[row.unit] }}</td>
                <td>
                  <router-link class="link" :to="{ path: '/accounting/ledger', query: { account: row.creditAccount, unit: row.unit } }">
                    {{ row.creditAccount }}
                  </router-link>
                  <div class="text-xs text-accentGray">{{ row.creditName }}</div>
                </td>
                <td class="num">{{ formatRupiah(row.total) }}</td>
                <td class="num">{{ formatRupiah(row.monthly) }}</td>
                <td class="num">{{ row.status === 'VOID' ? '-' : formatRupiah(row.posted) }}</td>
                <td class="num">{{ row.status === 'VOID' ? '-' : formatRupiah(row.remaining) }}</td>
                <td class="whitespace-nowrap">{{ monthLabel(row.startMonth) }}</td>
                <td class="whitespace-nowrap">
                  {{ row.lastMonth ? monthLabel(row.lastMonth) : '-' }}
                  <div v-if="row.endMonth" class="text-xs text-accentGray">diakhiri</div>
                </td>
                <td class="whitespace-nowrap">
                  <template v-if="canWrite && row.status === 'ACTIVE'">
                    <button class="link" @click="endSchedule(row)">Akhiri</button>
                    <button class="text-red-600 ml-3" @click="voidSchedule(row)">VOID</button>
                  </template>
                </td>
              </tr>
              <tr v-if="!visible.length">
                <td colspan="10" class="text-center text-accentGray">Belum ada jadwal.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="text-xs text-accentGray">
          Potongan masuk otomatis ke Buku Besar pada tanggal terakhir setiap bulan dan berhenti saat nilainya habis. Kas dan
          rekening bank tidak berubah. Jadwal tidak bisa diedit: akhiri lalu buat baru, atau VOID bila salah input.
        </p>
      </div>
    </PageCard>
  </PageContainer>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PageCard from '@/components/atoms/PageCard.vue'
import PageContainer from '@/components/atoms/PageContainer.vue'
import { getCurrentUser, handleErrorResponse } from '@/utils/common'
import { formatRupiah } from '@/utils/payroll-format'
import { todayWib } from '@/utils/cash-labels'
import { UNITS, UNIT_LABELS, type BusinessUnit, type CoaAccount } from '@/utils/accounting'
import { monthLabel } from '@/utils/accounting-report'
import {
  SCHEDULE_KIND_LABELS,
  SCHEDULE_START_MONTH,
  schedulePreview,
  scheduleReady,
  type ScheduleForm
} from '@/utils/amortization'
import accountingService, { type AmortizationSchedule } from '@/services/accounting/accounting.api'

const canWrite = getCurrentUser().role === 'bendahara'
const schedules = ref<AmortizationSchedule[]>([])
const accounts = ref<CoaAccount[]>([])
const unit = ref<BusinessUnit | ''>('')
const showVoid = ref(false)
const form = ref<ScheduleForm | null>(null)
const saving = ref(false)

const visible = computed(() =>
  schedules.value.filter((row) => (!unit.value || row.unit === unit.value) && (showVoid.value || row.status === 'ACTIVE'))
)
const preview = computed(() => (form.value ? schedulePreview(form.value) : null))
const ready = computed(() => !!form.value && scheduleReady(form.value))
const choices = (type: 'BEBAN' | 'ASET'): CoaAccount[] =>
  accounts.value.filter(
    (account) => account.type === type && !account.isHeader && account.isActive && !account.cashAccount && !account.isSystem
  )

const load = async (): Promise<void> => {
  try {
    schedules.value = (await accountingService.getSchedules()).data
  } catch (error) {
    handleErrorResponse(error)
  }
}

const openForm = async (): Promise<void> => {
  if (!accounts.value.length) {
    try {
      accounts.value = (await accountingService.getAccounts()).data
    } catch (error) {
      handleErrorResponse(error)
      return
    }
  }
  form.value = {
    name: '',
    kind: 'ASURANSI',
    unit: 'PUSKOPAU',
    expenseAccount: '',
    creditAccount: '',
    total: '',
    monthly: '',
    startMonth: todayWib().slice(0, 7)
  }
}

const save = async (): Promise<void> => {
  if (!form.value || !ready.value) return
  saving.value = true
  try {
    await accountingService.createSchedule({
      ...form.value,
      name: form.value.name.trim(),
      total: Number(form.value.total),
      monthly: Number(form.value.monthly)
    })
    form.value = null
    await load()
  } catch (error) {
    handleErrorResponse(error)
  } finally {
    saving.value = false
  }
}

const endSchedule = async (row: AmortizationSchedule): Promise<void> => {
  const endMonth = window.prompt(`Bulan terakhir "${row.name}" dipotong (format TTTT-BB, mis. 2027-01):`, todayWib().slice(0, 7))
  if (!endMonth) return
  try {
    await accountingService.endSchedule(row.id, endMonth.trim())
    await load()
  } catch (error) {
    handleErrorResponse(error)
  }
}

const voidSchedule = async (row: AmortizationSchedule): Promise<void> => {
  const reason = window.prompt(
    `VOID "${row.name}" menghapus semua potongannya dari laporan, termasuk bulan lalu.\nAlasan (minimal 5 karakter):`
  )
  if (!reason) return
  try {
    await accountingService.voidSchedule(row.id, reason)
    await load()
  } catch (error) {
    handleErrorResponse(error)
  }
}

onMounted(load)
</script>

<style scoped>
.filter {
  @apply border border-buttonGray rounded-lg px-3 py-2 text-sm bg-white
}

.field {
  @apply flex flex-col gap-1
}

.btn-primary {
  @apply rounded-lg bg-primaryDarkBlue px-4 py-2 text-sm font-semibold text-white disabled:opacity-50
}

.report td,
.report th {
  @apply px-3 py-1.5 text-left border-b border-gray-100 align-top
}

.report thead {
  @apply bg-gray-100
}

.report .num {
  @apply text-right whitespace-nowrap
}

.link {
  @apply text-primaryDarkBlue underline
}
</style>
