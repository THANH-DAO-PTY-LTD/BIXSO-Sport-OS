// A fictional Sunday futsal game: a full roster, a waitlist, a no-show and a confirmed result.
import * as g from '../src/game.js'

const START = '2026-12-06T09:00:00Z'
const at = (minutes) => new Date(Date.parse(START) + minutes * 60000).toISOString()
const say = (s) => console.log(s)
const refused = (fn) => { try { fn(); say('  (unexpectedly allowed)') } catch (e) { say(`  refused: ${e.code}`) } }

let game = g.createGame({ sport: 'Futsal', title: 'Sunday futsal', startsAt: START, maxPlayers: 3, organiser: 'Coach Ana', venue: 'Community hall' })
for (const p of ['Bo', 'Cy', 'Di', 'Ed']) game = g.rsvp(game, p, at(-24 * 60))
say(`Confirmed: ${game.confirmed.join(', ')} · waitlist: ${game.waitlist.join(', ')}`)

game = g.cancel(game, 'Cy', at(-60))
say(`Cy cancelled an hour before; ${game.confirmed.at(-1)} moved up. Late cancels: ${game.lateCancels.join(', ')}`)

say('A player tries to check someone in:')
refused(() => g.checkIn(game, 'Bo', { as: 'Bo', at: at(-15) }))
game = g.checkIn(game, 'Bo', { as: 'Coach Ana', at: at(-15) })
game = g.checkIn(game, 'Ed', { as: 'Coach Ana', at: at(-5) })
game = g.closeGame(game, { as: 'Coach Ana', at: at(95) })
say(`Closed: attended ${game.checkedIn.join(', ')} · no-shows ${game.noShows.join(', ')}`)

game = g.confirmResult(g.recordResult(game, { summary: 'Bibs 6 - Skins 5' }, { as: 'Coach Ana' }), { as: 'Coach Ana' })
say('Changing a confirmed result:')
refused(() => g.recordResult(game, { summary: 'Bibs 0 - Skins 9' }, { as: 'Coach Ana' }))

const next = ['Bo', 'Di', 'Ed'].reduce((x, p) => g.rsvp(x, p, at(6 * 24 * 60)), g.createGame({ sport: 'Futsal', startsAt: '2026-12-13T09:00:00Z', maxPlayers: 10, organiser: 'Coach Ana' }))
const risk = g.noShowRisk(next, [game])
say(`Next week's no-show risk: ${risk.risk}/100`)
for (const r of risk.reasons) say(`  - ${r}`)
