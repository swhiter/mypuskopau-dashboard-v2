<template>
  <ModalBaseWithHeader :title="modeTitle" has-save-button :is-add="true" :loading="loading"
    :button-loading="buttonLoading" form="cash-movement-form" :submitted="submitted">
    <Form id="cash-movement-form" class="flex flex-col space-y-3" @submit="onSubmit">
      <div class="select-group" v-if="mode !== 'OPENING' && mode !== 'INCOME'">
        <label for="fromAccount">{{ t('names.fromAccount') }}</label>
        <select id="fromAccount" v-model="fromAccount" class="select">
          <option v-for="account in CASH_ACCOUNTS" :key="account" :value="account">
            {{ ACCOUNT_LABELS[account] }} — {{ formatRupiah(balanceOf(account)) }}
          </option>
        </select>
      </div>
      <div class="select-group" v-if="mode === 'TRANSFER' || mode === 'OPENING' || mode === 'INCOME'">
        <label for="toAccount">{{ mode === 'OPENING' ? t('names.account') : t('names.toAccount') }}</label>
        <select id="toAccount" v-model="toAccount" class="select" :disabled="mode === 'OPENING' && !!account">
          <option v-for="item in toOptions" :key="item" :value="item">{{ ACCOUNT_LABELS[item] }}</option>
        </select>
      </div>
      <div class="select-group" v-if="hasDate">
        <label for="movementDate">{{ t('names.transactionDate') }}</label>
        <input id="movementDate" v-model="movementDate" type="date" class="select" required
          :min="dateRange?.min" :max="dateRange?.max" />
      </div>
      <template v-if="showClassification">
        <div class="select-group">
          <label for="coaCode">{{ mode === 'INCOME' ? t('names.sourceAccount') : t('names.targetAccount') }}</label>
          <select id="coaCode" v-model="coaCode" class="select" required>
            <option value="" disabled>{{ t('label.choose') }}</option>
            <option v-for="account in coaOptions" :key="account.code" :value="account.code">
              {{ account.code }} {{ account.name }}
            </option>
          </select>
        </div>
        <div class="select-group">
          <label for="businessUnit">{{ t('names.businessUnit') }}</label>
          <select id="businessUnit" v-model="businessUnit" class="select">
            <option v-for="unit in UNITS" :key="unit" :value="unit">{{ UNIT_LABELS[unit] }}</option>
          </select>
        </div>
      </template>
      <p v-else-if="mode === 'EXPENSE' && fromAccount === 'KAS_KECIL'" class="hint">{{ t('message.pettyExpenseAccount') }}</p>
      <InputForm name="amount" v-model="amount" :label="t('names.amount')" prefix="Rp" is-separate-row
        placeholder="contoh 27.834.210,33" bordered :rules="{ required: true, rupiah: [mode === 'OPENING' ? 0 : 0.01] }" />
      <InputForm name="description" v-model="description" :label="t('names.description')" is-separate-row bordered
        :rules="{ required: true }" />
      <p v-if="mode === 'TRANSFER' && toAccount === 'KAS_KECIL' && pettyOutstanding !== null" class="hint">
        {{ t('message.cashPettyHint', { account: ACCOUNT_LABELS[fromAccount], amount: formatRupiah(pettyOutstanding) }) }}
      </p>
      <p v-if="exceedsBalance" class="warning">
        {{ t('message.cashExceedsBalance', { account: ACCOUNT_LABELS[fromAccount], balance: formatRupiah(balanceOf(fromAccount)) }) }}
      </p>
      <p v-if="mode === 'OPENING' && summary" class="text-sm text-accentGray">
        {{ t('message.cashOpeningInfo', { date: summary.startDate }) }}
      </p>
    </Form>
  </ModalBaseWithHeader>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import { computed, onMounted, ref, watch } from 'vue'
import ModalBaseWithHeader from './ModalBaseWithHeader.vue'
import InputForm from '@/components/atoms/InputForm.vue'
import { useToasterStore } from '@/stores/toaster'
import { handleErrorResponse } from '@/utils/common'
import { formatRupiah } from '@/utils/payroll-format'
import { ACCOUNT_LABELS, CASH_ACCOUNTS, cashDateRange, parseRupiahInput, todayWib } from '@/utils/cash-labels'
import cashService from '@/services/cash/cash.api'
import accountingService from '@/services/accounting/accounting.api'
import {
  UNITS,
  UNIT_LABELS,
  accountOptions,
  defaultUnitFor,
  needsClassification,
  type BusinessUnit,
  type CoaAccount
} from '@/utils/accounting'
import type { CashAccount, CashSummary } from '@/types/Data'

const { t } = useI18n()
const toast = useToasterStore()

// mode OPENING: saldo awal satu akun (account); TRANSFER/EXPENSE/INCOME: catatan manual,
// boleh diisi awal (mis. pemindahan jatah kas kecil). INCOME/EXPENSE memakai tanggal transaksi.
interface Props {
  mode: 'TRANSFER' | 'EXPENSE' | 'INCOME' | 'OPENING'
  account?: CashAccount
  fromAccount?: CashAccount
  toAccount?: CashAccount
  amount?: number
  description?: string
}

const props = defineProps<Props>()

const summary = ref<CashSummary | null>(null)
const fromAccount = ref<CashAccount>(props.fromAccount ?? 'MIDTRANS')
const toAccount = ref<CashAccount>(props.account ?? props.toAccount ?? (props.mode === 'INCOME' ? 'KAS_PUSKOPAU' : 'KAS_BESAR'))
const amount = ref<number | string>(props.amount ?? '')
const amountValue = computed(() => parseRupiahInput(amount.value) ?? 0)
const description = ref(props.description ?? '')
const hasDate = computed(() => props.mode === 'INCOME' || props.mode === 'EXPENSE')
const movementDate = ref(todayWib())
const dateRange = computed(() => (summary.value ? cashDateRange(summary.value.startDate) : null))

// Akuntansi: akun tujuan (pengeluaran) / sumber (pemasukan) & unit usaha
const coaAccounts = ref<CoaAccount[]>([])
const coaCode = ref('')
const businessUnit = ref<BusinessUnit>('OPERASIONAL')
const showClassification = computed(() => needsClassification(props.mode, props.mode === 'INCOME' ? null : fromAccount.value))
const coaOptions = computed(() =>
  props.mode === 'EXPENSE' || props.mode === 'INCOME' ? accountOptions(coaAccounts.value, props.mode) : []
)
watch(
  [fromAccount, toAccount],
  () => {
    businessUnit.value = defaultUnitFor(props.mode === 'INCOME' ? toAccount.value : fromAccount.value)
  },
  { immediate: true }
)

const loading = ref(false)
const buttonLoading = ref(false)
const submitted = ref(false)

const modeTitle = computed(() =>
  props.mode === 'TRANSFER'
    ? t('title.cashTransfer')
    : props.mode === 'EXPENSE'
      ? t('title.cashExpense')
      : props.mode === 'INCOME'
        ? t('title.cashIncome')
        : t('title.cashOpening')
)

const toOptions = computed(() =>
  props.mode === 'TRANSFER' ? CASH_ACCOUNTS.filter((item) => item !== fromAccount.value) : CASH_ACCOUNTS
)

const pettyOutstanding = computed<number | null>(
  () => summary.value?.pettyCash.bySource.find((item) => item.account === fromAccount.value)?.outstanding ?? null
)

const balanceOf = (account: CashAccount): number =>
  summary.value?.accounts.find((item) => item.account === account)?.balance ?? 0

// Pencatatan boleh membuat saldo minus, tetapi diberi peringatan (Pemasukan tidak mengurangi saldo)
const exceedsBalance = computed(
  () =>
    props.mode !== 'OPENING' &&
    props.mode !== 'INCOME' &&
    amountValue.value > 0 &&
    amountValue.value > balanceOf(fromAccount.value)
)

// Store modal hanya menampung satu modal: konfirmasi memakai dialog bawaan browser.
const onSubmit = (): void => {
  if (props.mode === 'TRANSFER' && fromAccount.value === toAccount.value) {
    toast.error({ text: t('message.cashSameAccount') })
    return
  }
  const range = dateRange.value
  if (hasDate.value && (!movementDate.value || (range && (movementDate.value < range.min || movementDate.value > range.max)))) {
    toast.error({ text: t('message.cashDateOutOfRange', { min: range?.min ?? '-', max: range?.max ?? '-' }) })
    return
  }
  if (showClassification.value && !coaCode.value) {
    toast.error({ text: t('message.accountRequired') })
    return
  }
  const warning = exceedsBalance.value ? `${t('message.cashNegativeConfirm')}\n` : ''
  if (window.confirm(`${warning}${t('message.save')}`)) {
    save()
  }
}

const save = async (): Promise<void> => {
  buttonLoading.value = true
  try {
    if (props.mode === 'OPENING') {
      await cashService.createOpening({
        account: toAccount.value,
        amount: amountValue.value,
        description: description.value
      })
    } else {
      await cashService.createMovement({
        type: props.mode,
        fromAccount: props.mode === 'INCOME' ? null : fromAccount.value,
        toAccount: props.mode === 'TRANSFER' || props.mode === 'INCOME' ? toAccount.value : null,
        amount: amountValue.value,
        description: description.value,
        ...(hasDate.value ? { movementDate: movementDate.value } : {}),
        ...(showClassification.value ? { coaCode: coaCode.value, businessUnit: businessUnit.value } : {})
      })
    }
    toast.success({ text: t('alert.successSave') })
    submitted.value = true
  } catch (error) {
    handleErrorResponse(error)
  } finally {
    buttonLoading.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const [cash, coa] = await Promise.all([cashService.getSummary(), accountingService.getAccounts()])
    summary.value = cash.data
    coaAccounts.value = coa.data
    if (props.mode === 'EXPENSE') fromAccount.value = 'KAS_KECIL'
  } catch (error) {
    handleErrorResponse(error)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.select-group {
  @apply flex flex-col space-y-1 text-sm 2xl:text-base
}

.select {
  @apply border border-buttonGray rounded-lg px-3 py-2 w-full bg-white
}

.warning {
  @apply text-sm text-red-600
}

.hint {
  @apply text-xs text-accentGray bg-gray-50 border border-buttonGray rounded-lg px-3 py-2
}
</style>
