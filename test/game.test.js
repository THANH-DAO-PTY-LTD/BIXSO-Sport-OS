import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import * as g from '../src/game.js'

const START = '2026-12-06T09:00:00Z'
const before = (h) => new Date(Date.parse(START) - h * 3600000).toISOString()
const after = (m) => new Date(Date.parse(START) + m * 60000).toISOString()
const code = (c) => (e) => e.code === c
const base = () => g.createGame({ sport: 'Futsal', startsAt: START, maxPlayers: 2, organiser: 'Coach Ana' })

test('a game validates its setup', () => {
  assert.throws(() => g.createGame({ sport: 'Futsal', startsAt: START, maxPlayers: 1, organiser: 'A' }), code('MAX_INVALID'))
  assert.throws(() => g.createGame({ sport: 'Futsal', startsAt: 'soon', maxPlayers: 4, organiser: 'A' }), code('START_INVALID'))
  assert.throws(() => g.createGame({ sport: 'Futsal', startsAt: START, maxPlayers: 4, organiser: 'A', skillLevel: 9 }), code('SKILL_INVALID'))
})

test('a full game waitlists in order and a cancel promotes the first in line', () => {
  let game = base()
  for (const p of ['Bo', 'Cy', 'Di', 'Ed']) game = g.rsvp(game, p, before(24))
  assert.deepEqual(game.confirmed, ['Bo', 'Cy'])
  assert.deepEqual(game.waitlist, ['Di', 'Ed'])
  assert.throws(() => g.rsvp(game, 'Bo', before(24)), code('ALREADY_IN'))
  game = g.cancel(game, 'Bo', before(24))
  assert.deepEqual(game.confirmed, ['Cy', 'Di'])
  assert.deepEqual(game.waitlist, ['Ed'])
  assert.deepEqual(game.lateCancels, [])
  game = g.cancel(game, 'Cy', before(1))
  assert.deepEqual(game.lateCancels, ['Cy'])
  assert.deepEqual(game.confirmed, ['Di', 'Ed'])
  assert.throws(() => g.rsvp(game, 'Fi', after(5)), code('GAME_STARTED'))
})

test('only the organiser checks in, closes and confirms; no-shows come from check-in', () => {
  let game = base()
  game = g.rsvp(g.rsvp(game, 'Bo', before(24)), 'Cy', before(24))
  assert.throws(() => g.checkIn(game, 'Bo', { as: 'Bo', at: before(0.5) }), code('ORGANISER_ONLY'))
  assert.throws(() => g.checkIn(game, 'Bo', { as: 'Coach Ana', at: before(3) }), code('CHECK_IN_NOT_OPEN'))
  game = g.checkIn(game, 'Bo', { as: 'Coach Ana', at: before(0.5) })
  assert.throws(() => g.closeGame(game, { as: 'Coach Ana', at: before(0.2) }), code('NOT_STARTED'))
  game = g.closeGame(game, { as: 'Coach Ana', at: after(95) })
  assert.deepEqual(game.noShows, ['Cy'])
  assert.throws(() => g.rsvp(game, 'Di', after(100)), code('GAME_CLOSED'))
  game = g.recordResult(game, { home: 5, away: 3 }, { as: 'Coach Ana' })
  game = g.confirmResult(game, { as: 'Coach Ana' })
  assert.throws(() => g.recordResult(game, { home: 9, away: 0 }, { as: 'Coach Ana' }), code('RESULT_CONFIRMED'))
  assert.equal(game.result.summary, '5-3')
  assert.throws(() => g.cancelGame(base(), { as: 'Coach Ana' }), code('REASON_REQUIRED'))
})

test('reliability and no-show risk explain themselves', () => {
  let past = base()
  past = g.rsvp(g.rsvp(past, 'Bo', before(24)), 'Cy', before(24))
  past = g.closeGame(g.checkIn(past, 'Bo', { as: 'Coach Ana', at: before(0.5) }), { as: 'Coach Ana', at: after(95) })
  assert.deepEqual(g.reliability([past], 'Cy'), { player: 'Cy', attended: 0, noShows: 1, lateCancels: 0, score: 0 })
  const next = g.rsvp(g.rsvp(g.createGame({ sport: 'Futsal', startsAt: '2026-12-13T09:00:00Z', maxPlayers: 10, organiser: 'Coach Ana' }), 'Bo'), 'Cy')
  const r = g.noShowRisk(next, [past])
  assert.ok(r.risk > 20)
  assert.ok(r.reasons.includes('Free games see more no-shows'))
  assert.ok(r.reasons.some((x) => /50% of past games/.test(x)))
})

test('streaks count consecutive days at a fixed offset', () => {
  let s = g.recordActivity(undefined, '2026-12-01T20:00:00Z', 600) // 2 Dec at UTC+10
  s = g.recordActivity(s, '2026-12-02T01:00:00Z', 600) // still 2 Dec
  assert.equal(s.current, 1)
  s = g.recordActivity(s, '2026-12-03T01:00:00Z', 600)
  s = g.recordActivity(s, '2026-12-04T01:00:00Z', 600)
  assert.equal(s.current, 3)
  assert.deepEqual(s.milestones, [3])
  assert.equal(g.streakStatus(s, '2026-12-05T01:00:00Z', 600), 'at_risk')
  assert.equal(g.streakStatus(s, '2026-12-07T01:00:00Z', 600), 'broken')
  assert.equal(g.recordActivity(s, '2026-12-07T01:00:00Z', 600).current, 1)
})

test('CLI runs a game from RSVP to confirmed result', () => {
  const env = { ...process.env, SPORTOS_HOME: mkdtempSync(join(tmpdir(), 'sport-os-')) }
  const bin = fileURLToPath(new URL('../bin/sportos.js', import.meta.url))
  const cli = (...args) => execFileSync(process.execPath, [bin, ...args], { env, encoding: 'utf8' })
  cli('new', 'sun', '--sport', 'Futsal', '--start', START, '--max', '2', '--organiser', 'Ana')
  cli('rsvp', 'sun', 'Bo', '--at', before(24))
  cli('rsvp', 'sun', 'Cy', '--at', before(24))
  assert.match(cli('rsvp', 'sun', 'Di', '--at', before(24)), /waitlist \(1\)/)
  assert.match(cli('cancel', 'sun', 'Cy', '--at', before(24)), /Di moved up/)
  assert.throws(() => cli('checkin', 'sun', 'Bo', '--as', 'Bo', '--at', before(0.5)), (e) => /ORGANISER_ONLY/.test(e.stderr))
  cli('checkin', 'sun', 'Bo', '--as', 'Ana', '--at', before(0.5))
  assert.match(cli('close', 'sun', '--as', 'Ana', '--at', after(95)), /1 attended, 1 no-shows/)
  cli('result', 'sun', '--home', '4', '--away', '4', '--as', 'Ana')
  cli('confirm', 'sun', '--as', 'Ana')
  assert.match(cli('show', 'sun'), /Result: 4-4 \(confirmed\)/)
})
