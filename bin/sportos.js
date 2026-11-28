#!/usr/bin/env node
import * as g from '../src/game.js'
import { fileStore, run } from './cli-kit.js'

const HELP = `Sport OS: community pickup games with a fair waitlist, check-in and results

Usage
  sportos new <id> --sport S --start ISO-TIME --max N --organiser NAME [--skill 1-5] [--cost N] [--venue V]
  sportos rsvp <id> <player> [--at ISO-TIME]
  sportos cancel <id> <player> [--at ISO-TIME]
  sportos checkin <id> <player> --as ORGANISER [--at ISO-TIME]
  sportos close <id> --as ORGANISER [--at ISO-TIME]
  sportos result <id> (--summary TEXT | --home N --away N) --as ORGANISER
  sportos confirm <id> --as ORGANISER
  sportos risk <id>
  sportos show <id>

Games are saved in .sport-os/<id>.json (or SPORTOS_HOME). Use fictional players.`

const store = fileStore('SPORTOS_HOME', '.sport-os')

function show(game) {
  return [
    `${game.title} · ${game.sport} · ${g.SKILL_LEVELS[game.skillLevel]} · ${game.status}`,
    `Starts ${game.startsAt}${game.venue ? ` at ${game.venue}` : ''} · A$${game.costAud}`,
    `Confirmed ${game.confirmed.length}/${game.maxPlayers}: ${game.confirmed.join(', ') || '-'}`,
    `Waitlist: ${game.waitlist.join(', ') || '-'}`,
    `Checked in: ${game.checkedIn.join(', ') || '-'}`,
    game.status !== 'open' ? `No-shows: ${game.noShows.join(', ') || '-'} · late cancels: ${game.lateCancels.join(', ') || '-'}` : null,
    game.result ? `Result: ${game.result.summary}${game.result.confirmed ? ' (confirmed)' : ' (not confirmed)'}` : null,
  ].filter(Boolean).join('\n')
}

run((a) => {
  const [cmd, id, player] = a._
  if (!cmd || cmd === 'help') return HELP
  if (cmd === 'new') {
    if (store.exists(id)) throw new Error(`Game ${id} already exists`)
    store.save(id, g.createGame({ sport: a.sport, title: a.title, startsAt: a.start, maxPlayers: a.max, skillLevel: a.skill ?? 2, costAud: a.cost ?? 0, venue: a.venue || '', organiser: a.organiser }))
    return `Created game ${id}`
  }
  let game = store.load(id, `Run sportos new ${id}`)
  const opts = { as: a.as, at: a.at }
  const save = (msg) => { store.save(id, game); return msg }
  switch (cmd) {
    case 'rsvp':
      game = g.rsvp(game, player, a.at)
      return save(game.waitlist.includes(player) ? `${player} is on the waitlist (${game.waitlist.length})` : `${player} is confirmed`)
    case 'cancel': {
      const before = game.waitlist[0]
      game = g.cancel(game, player, a.at)
      return save(`${player} cancelled${before && game.confirmed.includes(before) ? `; ${before} moved up from the waitlist` : ''}`)
    }
    case 'checkin': game = g.checkIn(game, player, opts); return save(`${player} checked in`)
    case 'close': game = g.closeGame(game, opts); return save(`Closed: ${game.checkedIn.length} attended, ${game.noShows.length} no-shows`)
    case 'result': game = g.recordResult(game, { summary: a.summary, home: a.home ?? null, away: a.away ?? null }, opts); return save(`Result recorded: ${game.result.summary}`)
    case 'confirm': game = g.confirmResult(game, opts); return save('Result confirmed')
    case 'risk': { const r = g.noShowRisk(game); return `No-show risk ${r.risk}/100\n- ${r.reasons.join('\n- ')}` }
    case 'show': return show(game)
  }
  throw new Error(`Unknown command ${cmd}. Run sportos help`)
})
