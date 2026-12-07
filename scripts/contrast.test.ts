import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test, expect } from 'vitest'

// Contrast gate: reads the design tokens from globals.css and checks the WCAG 2.1
// ratios for the text/background pairs the UI actually uses.

const css = readFileSync(path.resolve(__dirname, '../app/_styles/globals.css'), 'utf8')

function token(name: string): string {
  const match = new RegExp(`--color-${name}:\\s*#([0-9a-fA-F]{6})`).exec(css)
  if (!match) throw new Error(`Missing token --color-${name} in globals.css`)
  return match[1]
}

function luminance(hex: string): number {
  const channels = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  const linear = channels.map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a)
  return (hi + 0.05) / (lo + 0.05)
}

const pairs: Array<[string, string, string, number]> = [
  ['fg-primary', 'bg-primary', '--color-fg-primary on --color-bg-primary', 4.5],
  ['fg-secondary', 'bg-primary', '--color-fg-secondary on --color-bg-primary', 4.5],
  ['fg-muted', 'bg-primary', '--color-fg-muted on --color-bg-primary', 4.5],
  ['brand', 'bg-primary', '--color-brand on --color-bg-primary', 4.5],
]

for (const [fg, bg, name, min] of pairs) {
  test(`${name} meets ${min}:1`, () => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(min)
  })
}

test('white text on --color-brand meets 4.5:1', () => {
  expect(contrast('ffffff', token('brand'))).toBeGreaterThanOrEqual(4.5)
})

test('white text on --color-error meets 4.5:1', () => {
  expect(contrast('ffffff', token('error'))).toBeGreaterThanOrEqual(4.5)
})
