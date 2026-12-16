import { describe, expect, it } from 'vitest'
import { sliceCaption } from '../src/lib/chartSlice'

describe('sliceCaption', () => {
  it('uses the detail string when the slice provides one', () => {
    expect(
      sliceCaption({
        id: 'rent',
        label: 'Rent Share',
        value: 138.04,
        detail: '$138.04 / month',
      }),
    ).toBe('Rent Share: $138.04 / month')
  })

  it('falls back to formatted money when detail is missing', () => {
    expect(sliceCaption({ id: 'food', label: 'Food', value: 40 })).toBe('Food: $40.00')
  })
})
