import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDefaultFormState } from './calculatorDefaults'
import {
  SIMULATION_STORAGE_KEY,
  buildShareUrl,
  decodeFormState,
  encodeFormState,
  hasExplicitRateQuery,
  hasSimulationQuery,
  persistSimulation,
  readStoredSimulation,
  resolveInitialFormState,
  sanitizeFormState,
} from './urlState'

describe('urlState encode/decode', () => {
  it('round-trips list-plus-discount with non-default fields', () => {
    const state = {
      ...createDefaultFormState(),
      mode: 'list-plus-discount' as const,
      listPrice: 4500,
      cashDiscountPercent: 8,
      installments: 10,
      cashbackPercent: 1.5,
    }
    const encoded = encodeFormState(state)
    expect(encoded.get('m')).toBeNull() // default mode omitted
    expect(encoded.get('p')).toBe('4500')
    expect(encoded.get('d')).toBe('8')
    expect(encoded.get('n')).toBe('10')
    expect(encoded.get('cb')).toBe('1.5')

    const decoded = decodeFormState(encoded)
    expect(decoded.mode).toBe('list-plus-discount')
    expect(decoded.listPrice).toBe(4500)
    expect(decoded.cashDiscountPercent).toBe(8)
    expect(decoded.installments).toBe(10)
    expect(decoded.cashbackPercent).toBe(1.5)
  })

  it('round-trips cash-vs-total', () => {
    const state = {
      ...createDefaultFormState(),
      mode: 'cash-vs-total' as const,
      cashPrice: 2700,
      totalInstallmentPrice: 3200,
      installments: 10,
    }
    const encoded = encodeFormState(state)
    expect(encoded.get('m')).toBe('cash-vs-total')
    expect(encoded.get('p')).toBe('2700')
    expect(encoded.get('t')).toBe('3200')
    expect(encoded.get('n')).toBe('10')

    const decoded = decodeFormState(encoded)
    expect(decoded.mode).toBe('cash-vs-total')
    expect(decoded.cashPrice).toBe(2700)
    expect(decoded.totalInstallmentPrice).toBe(3200)
    expect(decoded.installments).toBe(10)
  })

  it('round-trips cash-plus-installment', () => {
    const state = {
      ...createDefaultFormState(),
      mode: 'cash-plus-installment' as const,
      cashPrice: 2400,
      installmentAmount: 220,
      installments: 12,
    }
    const encoded = encodeFormState(state)
    expect(encoded.get('m')).toBe('cash-plus-installment')
    expect(encoded.get('p')).toBe('2400')
    expect(encoded.get('a')).toBe('220')

    const decoded = decodeFormState(encoded)
    expect(decoded.mode).toBe('cash-plus-installment')
    expect(decoded.cashPrice).toBe(2400)
    expect(decoded.installmentAmount).toBe(220)
  })

  it('round-trips cash-plus-interest with investment overrides', () => {
    const state = {
      ...createDefaultFormState(),
      mode: 'cash-plus-interest' as const,
      cashPrice: 2000,
      monthlyInterestRate: 1.99,
      installments: 6,
      investmentPresetId: 'lci-lca-90-cdi',
      taxRegime: 'exempt' as const,
      useCdiLink: true,
      cdiPercent: 90,
      cdiAnnualPercent: 13.5,
      applyCashbackOnCash: true,
      firstInstallmentDays: 40,
    }
    const encoded = encodeFormState(state)
    expect(encoded.get('m')).toBe('cash-plus-interest')
    expect(encoded.get('j')).toBe('1.99')
    expect(encoded.get('inv')).toBe('lci-lca-90-cdi')
    expect(encoded.get('ir')).toBe('exempt')
    expect(encoded.get('cdi')).toBe('13.5')
    expect(encoded.get('pct')).toBe('90')
    expect(encoded.get('cbc')).toBe('1')
    expect(encoded.get('fd')).toBe('40')

    const decoded = decodeFormState(encoded)
    expect(decoded.mode).toBe('cash-plus-interest')
    expect(decoded.monthlyInterestRate).toBeCloseTo(1.99)
    expect(decoded.investmentPresetId).toBe('lci-lca-90-cdi')
    expect(decoded.taxRegime).toBe('exempt')
    expect(decoded.cdiAnnualPercent).toBe(13.5)
    expect(decoded.cdiPercent).toBe(90)
    expect(decoded.applyCashbackOnCash).toBe(true)
    expect(decoded.firstInstallmentDays).toBe(40)
  })

  it('omits defaults so empty state encodes to empty query', () => {
    const encoded = encodeFormState(createDefaultFormState())
    expect(encoded.toString()).toBe('')
  })

  it('round-trips applyIof: omits when true, encodes iof=0 when disabled', () => {
    const defaults = createDefaultFormState()
    expect(defaults.applyIof).toBe(true)
    expect(encodeFormState(defaults).get('iof')).toBeNull()

    const disabled = { ...defaults, applyIof: false }
    const encoded = encodeFormState(disabled)
    expect(encoded.get('iof')).toBe('0')

    const decoded = decodeFormState(encoded)
    expect(decoded.applyIof).toBe(false)

    // Backward compatible: missing iof param keeps default true
    expect(decodeFormState('cb=1').applyIof).toBe(true)
    expect(decodeFormState('iof=1').applyIof).toBe(true)
  })

  it('persists applyIof through localStorage sanitize', () => {
    const sanitized = sanitizeFormState({
      ...createDefaultFormState(),
      applyIof: false,
    })
    expect(sanitized?.applyIof).toBe(false)
  })

  it('round-trips prepayment: ant=1&antr omitted at default 10%', () => {
    const state = {
      ...createDefaultFormState(),
      prepaymentEnabled: true,
      prepaymentAnnualDiscountPercent: 10,
    }
    const encoded = encodeFormState(state)
    expect(encoded.get('ant')).toBe('1')
    expect(encoded.get('antr')).toBeNull()

    const decoded = decodeFormState(encoded)
    expect(decoded.prepaymentEnabled).toBe(true)
    expect(decoded.prepaymentAnnualDiscountPercent).toBe(10)

    // Disabled / omitted → stays off
    expect(decodeFormState('cb=1').prepaymentEnabled).toBe(false)
  })

  it('round-trips prepayment with custom annual discount', () => {
    const state = {
      ...createDefaultFormState(),
      prepaymentEnabled: true,
      prepaymentAnnualDiscountPercent: 8,
    }
    const encoded = encodeFormState(state)
    expect(encoded.get('ant')).toBe('1')
    expect(encoded.get('antr')).toBe('8')

    const decoded = decodeFormState(encoded)
    expect(decoded.prepaymentEnabled).toBe(true)
    expect(decoded.prepaymentAnnualDiscountPercent).toBe(8)
  })

  it('persists prepayment through localStorage sanitize', () => {
    const sanitized = sanitizeFormState({
      ...createDefaultFormState(),
      prepaymentEnabled: true,
      prepaymentAnnualDiscountPercent: 12,
    })
    expect(sanitized?.prepaymentEnabled).toBe(true)
    expect(sanitized?.prepaymentAnnualDiscountPercent).toBe(12)
  })

  it('omits pontos/milhas params in default cashback mode', () => {
    const encoded = encodeFormState(createDefaultFormState())
    expect(encoded.get('rw')).toBeNull()
    expect(encoded.get('pu')).toBeNull()
    expect(encoded.get('pr')).toBeNull()
    expect(encoded.get('usd')).toBeNull()
    expect(encoded.get('mil')).toBeNull()
  })

  it('round-trips pontos/milhas with default rates as rw=pts only', () => {
    const state = {
      ...createDefaultFormState(),
      cardRewardMode: 'points' as const,
    }
    const encoded = encodeFormState(state)
    expect(encoded.get('rw')).toBe('pts')
    expect(encoded.get('pu')).toBeNull()
    expect(encoded.get('pr')).toBeNull()
    expect(encoded.get('usd')).toBeNull()
    expect(encoded.get('mil')).toBeNull()

    const decoded = decodeFormState(encoded)
    expect(decoded.cardRewardMode).toBe('points')
    expect(decoded.pointsUnit).toBe('per-usd')
    expect(decoded.pointsRate).toBe(2.2)
    expect(decoded.usdToBrl).toBe(5.5)
    expect(decoded.valuePerThousandPoints).toBe(25)
  })

  it('round-trips custom pontos/milhas query params', () => {
    const state = {
      ...createDefaultFormState(),
      cardRewardMode: 'points' as const,
      pointsUnit: 'per-brl' as const,
      pointsRate: 1,
      usdToBrl: 5.2,
      valuePerThousandPoints: 30,
    }
    const encoded = encodeFormState(state)
    expect(encoded.get('rw')).toBe('pts')
    expect(encoded.get('pu')).toBe('brl')
    expect(encoded.get('pr')).toBe('1')
    expect(encoded.get('usd')).toBe('5.2')
    expect(encoded.get('mil')).toBe('30')

    const decoded = decodeFormState(encoded)
    expect(decoded.cardRewardMode).toBe('points')
    expect(decoded.pointsUnit).toBe('per-brl')
    expect(decoded.pointsRate).toBe(1)
    expect(decoded.usdToBrl).toBe(5.2)
    expect(decoded.valuePerThousandPoints).toBe(30)

    const fromQuery = decodeFormState('rw=pts&pu=usd&pr=2.2&usd=5.5&mil=25')
    expect(fromQuery.cardRewardMode).toBe('points')
    expect(fromQuery.pointsUnit).toBe('per-usd')
    expect(fromQuery.pointsRate).toBeCloseTo(2.2)
    expect(fromQuery.usdToBrl).toBeCloseTo(5.5)
    expect(fromQuery.valuePerThousandPoints).toBe(25)
  })

  it('persists pontos/milhas through localStorage sanitize', () => {
    const sanitized = sanitizeFormState({
      ...createDefaultFormState(),
      cardRewardMode: 'points',
      pointsUnit: 'per-brl',
      pointsRate: 1.5,
      usdToBrl: 4.9,
      valuePerThousandPoints: 20,
    })
    expect(sanitized?.cardRewardMode).toBe('points')
    expect(sanitized?.pointsUnit).toBe('per-brl')
    expect(sanitized?.pointsRate).toBe(1.5)
    expect(sanitized?.usdToBrl).toBe(4.9)
    expect(sanitized?.valuePerThousandPoints).toBe(20)
  })

  it('keeps example-style params readable when encoding a typical share', () => {
    const state = {
      ...createDefaultFormState(),
      cashbackPercent: 1,
    }
    const url = buildShareUrl(state, {
      origin: 'https://codykoinabox.github.io',
      pathname: '/valeapenaparcelar/',
    })
    expect(url).toBe(
      'https://codykoinabox.github.io/valeapenaparcelar/?cb=1',
    )
  })
})

describe('urlState resilience', () => {
  it('ignores unknown mode and clamps out-of-range numbers', () => {
    const decoded = decodeFormState(
      'm=hacked&p=-50&d=999&n=999&cb=-3&fd=0&cdi=abc&ir=nope&link=maybe',
    )
    expect(decoded.mode).toBe(createDefaultFormState().mode)
    expect(decoded.listPrice).toBe(0.01)
    expect(decoded.cashDiscountPercent).toBe(100)
    expect(decoded.installments).toBe(72)
    expect(decoded.cashbackPercent).toBe(0)
    expect(decoded.firstInstallmentDays).toBe(1)
    expect(decoded.cdiAnnualPercent).toBe(createDefaultFormState().cdiAnnualPercent)
    expect(decoded.taxRegime).toBe(createDefaultFormState().taxRegime)
    expect(decoded.useCdiLink).toBe(createDefaultFormState().useCdiLink)
  })

  it('never throws on empty or garbage query strings', () => {
    expect(() => decodeFormState('')).not.toThrow()
    expect(() => decodeFormState('%%%')).not.toThrow()
    expect(() => decodeFormState('m=&p=&n=NaN')).not.toThrow()
    expect(hasSimulationQuery('')).toBe(false)
    expect(hasSimulationQuery('utm_source=x')).toBe(false)
    expect(hasSimulationQuery('cb=1')).toBe(true)
  })

  it('detects explicit CDI / custom rate query params for BCB lock', () => {
    expect(hasExplicitRateQuery('')).toBe(false)
    expect(hasExplicitRateQuery('cb=1&n=12')).toBe(false)
    expect(hasExplicitRateQuery('cdi=13.5')).toBe(true)
    expect(hasExplicitRateQuery('rate=12')).toBe(true)
    expect(hasExplicitRateQuery('m=cash-vs-total&rate=11.5&n=10')).toBe(true)
  })

  it('sanitizeFormState rejects non-objects and clamps numbers', () => {
    expect(sanitizeFormState(null)).toBeNull()
    expect(sanitizeFormState('nope')).toBeNull()
    const sanitized = sanitizeFormState({
      mode: 'cash-vs-total',
      cashPrice: -10,
      installments: 100,
      taxRegime: 'fixed',
      fixedIrPercent: 200,
    })
    expect(sanitized?.mode).toBe('cash-vs-total')
    expect(sanitized?.cashPrice).toBe(0.01)
    expect(sanitized?.installments).toBe(72)
    expect(sanitized?.taxRegime).toBe('fixed')
    expect(sanitized?.fixedIrPercent).toBe(100)
  })
})

describe('URL priority over localStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('persists and restores the last simulation from localStorage', () => {
    const state = {
      ...createDefaultFormState(),
      mode: 'cash-vs-total' as const,
      cashPrice: 1999,
      totalInstallmentPrice: 2400,
      installments: 8,
    }
    persistSimulation(state)
    expect(localStorage.getItem(SIMULATION_STORAGE_KEY)).toBeTruthy()

    const restored = readStoredSimulation()
    expect(restored?.mode).toBe('cash-vs-total')
    expect(restored?.cashPrice).toBe(1999)
    expect(restored?.totalInstallmentPrice).toBe(2400)
    expect(restored?.installments).toBe(8)
  })

  it('prefers URL query params over localStorage', () => {
    persistSimulation({
      ...createDefaultFormState(),
      cashbackPercent: 2,
      installments: 24,
    })

    const fromUrl = resolveInitialFormState('?cb=0.5&n=6', {
      readStorage: readStoredSimulation,
    })
    expect(fromUrl.cashbackPercent).toBe(0.5)
    expect(fromUrl.installments).toBe(6)

    const fromStorage = resolveInitialFormState('', {
      readStorage: readStoredSimulation,
    })
    expect(fromStorage.cashbackPercent).toBe(2)
    expect(fromStorage.installments).toBe(24)
  })

  it('falls back to defaults when URL and storage are empty', () => {
    const resolved = resolveInitialFormState('', {
      readStorage: () => null,
    })
    expect(resolved).toEqual(createDefaultFormState())
  })
})
