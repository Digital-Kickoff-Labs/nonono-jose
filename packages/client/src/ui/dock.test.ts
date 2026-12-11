import { describe, expect, test } from 'bun:test'
import { clampDock, panelPlacement, parseDockInset } from './dock'

const viewport = { width: 1000, height: 800 }
const dock = { width: 200, height: 50 }

describe('dock', () => {
  test('reste à l’écran, à 16 px des bords', () => {
    expect(clampDock({ right: -40, bottom: 5000 }, viewport, dock)).toEqual({ right: 16, bottom: 734 })
    expect(clampDock({ right: 100.4, bottom: 200.6 }, viewport, dock)).toEqual({ right: 100, bottom: 201 })
  })

  test('relit une position enregistrée, ignore le reste', () => {
    expect(parseDockInset('{"right":40,"bottom":60}')).toEqual({ right: 40, bottom: 60 })
    expect(parseDockInset('{"right":"40"}')).toBeNull()
    expect(parseDockInset('pas du json')).toBeNull()
    expect(parseDockInset(null)).toBeNull()
  })

  test('les panneaux s’ouvrent loin du coin le plus proche', () => {
    expect(panelPlacement({ right: 16, bottom: 16 }, viewport)).toEqual({ align: 'right', below: false })
    expect(panelPlacement({ right: 700, bottom: 600 }, viewport)).toEqual({ align: 'left', below: true })
  })
})
