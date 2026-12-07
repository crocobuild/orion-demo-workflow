import type { Company } from './types'
import { tenwick } from './companies/tenwick'
import { teamloft } from './companies/teamloft'
import { stellwood } from './companies/stellwood'
import { halvorsen } from './companies/halvorsen'

export const companies: Company[] = [tenwick, teamloft, stellwood, halvorsen]
export const byId = (id?: string) => companies.find((c) => c.id === id)
