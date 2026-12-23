import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '@/views/LoginView.vue'
import MainLayout from '@/components/templates/MainLayout.vue'
import DashboardView from '@/views/main/DashboardView.vue'
import DriverManagementView from '@/views/main/DriverManagementView.vue'
import DriverTrackingView from '@/views/main/DriverTrackingView.vue'
import StaffManagementView from '@/views/main/StaffManagementView.vue'
import TariffManagementView from '@/views/main/TariffManagementView.vue'
import ArgoTariffView from '@/views/main/ArgoTariffView.vue'
import OrderManagementView from '@/views/main/OrderManagementView.vue'
import ProfileView from '@/views/main/ProfileView.vue'
import CarManagementView from '@/views/main/CarManagementView.vue'
import PassengerManagementView from '@/views/main/PassengerManagementView.vue'
import DiscountManagementView from '@/views/main/DiscountManagementView.vue'
import UnfinishedTripsView from '@/views/main/UnfinishedTripsView.vue'
import ArgoReviewsView from '@/views/main/ArgoReviewsView.vue'
import TariffUnitSettingView from '@/views/main/TariffUnitSettingView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'main',
      component: MainLayout,
      meta: {
        requiresAuth: true
      },
      children: [
        {
          path: '/dashboard',
          name: 'dashboard',
          component: DashboardView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/driver-management',
          name: 'driverManagement',
          component: DriverManagementView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/staff-management',
          name: 'staffManagement',
          component: StaffManagementView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/order-management',
          name: 'orderManagement',
          component: OrderManagementView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/tariff-management',
          name: 'tariffManagement',
          component: TariffManagementView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/argo-tariff-management',
          name: 'ArgoTariffManagement',
          component: ArgoTariffView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/tariff-unit-setting',
          name: 'tariffUnitSetting',
          component: TariffUnitSettingView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/car-management',
          name: 'carManagement',
          component: CarManagementView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/driver-tracking',
          name: 'driverTracking',
          component: DriverTrackingView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/unfinished-trips',
          name: 'unfinishedTrips',
          component: UnfinishedTripsView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/argo-reviews',
          name: 'argoReviews',
          component: ArgoReviewsView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/passenger-management',
          name: 'passengerManagement',
          component: PassengerManagementView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/discount-management',
          name: 'discountManagement',
          component: DiscountManagementView,
          meta: {
            requiresAuth: true
          }
        },
        {
          path: '/profile',
          name: 'profile',
          component: ProfileView,
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/orders/receipts',
          name: 'receiptDownload',
          component: () => import('@/views/main/ReceiptDownloadView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/orders/create-manual',
          name: 'AdminCreateOrder',
          component: () => import('@/views/main/AdminCreateOrderView.vue'),
          meta: {
            requiresAuth: true,
            // tambahkan meta role kalau perlu
          }
        }, {
          path: '/vendor-orders',
          name: 'vendorOrders',
          component: () => import('@/views/main/VendorOrderView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/payroll',
          name: 'payroll',
          component: () => import('@/views/main/PayrollView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/driver-debt',
          name: 'driverDebt',
          component: () => import('@/views/main/DriverDebtView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/accounting/accounts',
          name: 'accountingAccounts',
          component: () => import('@/views/main/AccountingAccountsView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/accounting/trial-balance',
          name: 'accountingTrialBalance',
          component: () => import('@/views/main/AccountingTrialBalanceView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/accounting/reports',
          name: 'accountingReports',
          component: () => import('@/views/main/AccountingReportView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/accounting/journals',
          name: 'accountingJournals',
          component: () => import('@/views/main/AccountingJournalView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/accounting/schedules',
          name: 'accountingSchedules',
          component: () => import('@/views/main/AccountingScheduleView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/accounting/ledger',
          name: 'accountingLedger',
          component: () => import('@/views/main/AccountingLedgerView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/cash',
          name: 'cashDashboard',
          component: () => import('@/views/main/CashDashboardView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/cash/movements',
          name: 'cashMovements',
          component: () => import('@/views/main/CashMovementsView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/reports/income',
          name: 'IncomeReport',
          component: () => import('@/views/reports/IncomeReportView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/reports/ritase',
          name: 'RitaseReport',
          component: () => import('@/views/reports/RitaseReportView.vue'),
          meta: {
            requiresAuth: true
          }
        }, {
          path: '/reports/driver-incentive',
          name: 'DriverIncentiveReport',
          component: () => import('@/views/reports/DriverIncentiveView.vue'),
          meta: {
            requiresAuth: true
          }
        }

      ]
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView
    },
    {
      // Halaman publik, dibuka lewat scan QR di aplikasi driver — tanpa login
      path: '/rating-argo/:transactionNumber',
      name: 'ratingArgo',
      component: () => import('@/views/RatingArgoView.vue')
    }
  ]
})

export default router
