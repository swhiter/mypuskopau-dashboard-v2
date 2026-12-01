import type { GeneralResponse } from '@/types/Main'
import httpClient from '../httpClient'

export interface IncentiveTier {
  minGross: number
  bonus: number
}

export interface IncentiveSettings {
  dailyTarget: number
  bonusPerPoint: number
  monthlyTiers: IncentiveTier[]
}

export interface IncentiveRow {
  driverId: number
  driverName: string
  vehicleCode: string
  trx: number
  gross: number
  net: number
  points: number
  bonusPoint: number
  bonusTarget: number
  totalBonus: number
}

export interface IncentiveTotal {
  drivers: number
  trx: number
  gross: number
  net: number
  points: number
  bonusPoint: number
  bonusTarget: number
  totalBonus: number
}

export interface IncentiveReport {
  month: string
  settings: IncentiveSettings
  rows: IncentiveRow[]
  total: IncentiveTotal
}

class DriverIncentiveService {
  async getReport(month: string): Promise<GeneralResponse<IncentiveReport>> {
    return await httpClient.get<GeneralResponse<IncentiveReport>>('/driver-incentive', { params: { month } })
  }

  async getSettings(): Promise<GeneralResponse<IncentiveSettings>> {
    return await httpClient.get<GeneralResponse<IncentiveSettings>>('/driver-incentive/settings')
  }

  async updateSettings(settings: IncentiveSettings): Promise<GeneralResponse<IncentiveSettings>> {
    return await httpClient.put<GeneralResponse<IncentiveSettings>>('/driver-incentive/settings', settings)
  }
}

const driverIncentiveService = new DriverIncentiveService()
export default driverIncentiveService
