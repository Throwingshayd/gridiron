import { describe, expect, it } from 'vitest'
import { teamColor, teamTextColor } from './teamColors'

describe('NFL team colours', () => {
  it('uses the official Panthers and Buccaneers primary colours', () => {
    expect(teamColor('CAR')).toBe('#0085CA')
    expect(teamColor('TB')).toBe('#D50A0A')
  })

  it('chooses readable text over dark and bright team colours', () => {
    expect(teamTextColor(teamColor('LV'))).toBe('#FFFFFF')
    expect(teamTextColor(teamColor('PIT'))).toBe('#171A17')
    expect(teamTextColor(teamColor('CAR'))).toBe('#171A17')
    expect(teamTextColor(teamColor('CIN'))).toBe('#171A17')
  })

  it('provides a stable fallback for unknown abbreviations', () => {
    expect(teamColor('NFL')).toBe('#244B38')
  })
})
