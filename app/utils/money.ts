const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

export function formatUsd(amount: number): string {
  return usdFormatter.format(amount)
}

export function minorUnitsAmount(value: number | null | undefined): number | null {
  if (value == null) {
    return null
  }
  return value / 100
}
