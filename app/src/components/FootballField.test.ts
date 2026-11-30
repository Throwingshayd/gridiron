import { describe, expect, it } from 'vitest'
import type { Play, Team } from '../types'
import { formatFieldPosition, hasPlayMovement } from './field'

const offense: Team = {
  id: '1',
  abbreviation: 'GB',
  displayName: 'Green Bay Packers',
  logo: '',
}

const defense: Team = {
  id: '2',
  abbreviation: 'CHI',
  displayName: 'Chicago Bears',
  logo: '',
}

describe('formatFieldPosition', () => {
  it('labels each side of midfield for the possession team', () => {
    expect(formatFieldPosition(25, offense, defense)).toBe('GB 25')
    expect(formatFieldPosition(50, offense, defense)).toBe('Midfield')
    expect(formatFieldPosition(65, offense, defense)).toBe('CHI 35')
  })

  it('labels both goal lines clearly', () => {
    expect(formatFieldPosition(0, offense, defense)).toBe('GB goal line')
    expect(formatFieldPosition(100, offense, defense)).toBe('CHI end zone')
  })

  it('clamps feed coordinates to the regulation field', () => {
    expect(formatFieldPosition(-2, offense, defense)).toBe('GB goal line')
    expect(formatFieldPosition(104, offense, defense)).toBe('CHI end zone')
  })
})

describe('hasPlayMovement', () => {
  const play = {
    id: 'event-1',
    text: 'END GAME',
  } as Play

  it('does not draw clock events as football movement', () => {
    expect(hasPlayMovement({ ...play, movement: false })).toBe(false)
    expect(hasPlayMovement(play)).toBe(false)
  })
})
