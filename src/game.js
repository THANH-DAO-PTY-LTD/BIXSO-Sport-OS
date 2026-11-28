// Sport OS: community pickup games. A game has confirmed players and an ordered
// waitlist; the organiser checks people in, closes the game and confirms the result.
// Every function returns a new value and leaves its input unchanged.

export const SKILL_LEVELS = Object.freeze({ 1: 'Beginner', 2: 'Social', 3: 'Intermediate', 4: 'Competitive', 5: 'Elite' })
export const LATE_CANCEL_HOURS = 2
export const CHECK_IN_OPENS_MINUTES = 60
export const STREAK_MILESTONES = Object.freeze([3, 7, 14, 30, 50])

const HOUR = 3600 * 1000

export function sportError(code, message) {
  return Object.assign(new Error(message), { code })
}

const stamp = (at) => new Date(at ?? Date.now()).toISOString()
const ms = (at) => new Date(at ?? Date.now()).getTime()
const event = (game, type, who, at, detail = {}) => [...game.timeline, { type, who, at: stamp(at), ...detail }]

function requireOrganiser(game, who) {
  if (who !== game.organiser) throw sportError('ORGANISER_ONLY', `Only ${game.organiser} can do this`)
}

function requireOpen(game) {
  if (game.status !== 'open') throw sportError('GAME_CLOSED', `This game is ${game.status}`)
}

export function createGame({ sport, title, startsAt, durationMinutes = 90, venue = '', maxPlayers, skillLevel = 2, costAud = 0, organiser } = {}) {
  if (!sport) throw sportError('SPORT_REQUIRED', 'Name the sport')
  if (!organiser) throw sportError('ORGANISER_REQUIRED', 'Name the organiser')
  if (!startsAt || Number.isNaN(Date.parse(startsAt))) throw sportError('START_INVALID', 'Give a start time such as 2026-12-07T09:00:00+11:00')
  const max = Number(maxPlayers)
  if (!Number.isInteger(max) || max < 2 || max > 200) throw sportError('MAX_INVALID', 'A game holds 2 to 200 players')
  const skill = Number(skillLevel)
  if (!SKILL_LEVELS[skill]) throw sportError('SKILL_INVALID', 'Skill level is 1 to 5')
  const cost = Number(costAud)
  if (!Number.isFinite(cost) || cost < 0) throw sportError('COST_INVALID', 'Cost is zero or more')
  return {
    format: 'sport-os/game@1',
    sport: String(sport),
    title: String(title || `${sport} pickup`),
    startsAt: stamp(startsAt),
    durationMinutes: Number(durationMinutes),
    venue: String(venue),
    maxPlayers: max,
    skillLevel: skill,
    costAud: cost,
    organiser: String(organiser),
    status: 'open',
    confirmed: [],
    waitlist: [],
    checkedIn: [],
    noShows: [],
    lateCancels: [],
    result: null,
    timeline: [],
  }
}

export const spotsLeft = (game) => Math.max(0, game.maxPlayers - game.confirmed.length)
export const isFull = (game) => spotsLeft(game) === 0
const started = (game, at) => ms(at) >= ms(game.startsAt)

export function rsvp(game, player, at) {
  requireOpen(game)
  if (!player) throw sportError('PLAYER_REQUIRED', 'Name the player')
  if (started(game, at)) throw sportError('GAME_STARTED', 'RSVPs close when the game starts')
  if (game.confirmed.includes(player) || game.waitlist.includes(player)) throw sportError('ALREADY_IN', `${player} is already in`)
  if (isFull(game)) return { ...game, waitlist: [...game.waitlist, player], timeline: event(game, 'WAITLISTED', player, at, { position: game.waitlist.length + 1 }) }
  return { ...game, confirmed: [...game.confirmed, player], timeline: event(game, 'CONFIRMED', player, at) }
}

// Cancelling frees a seat for the first person on the waitlist, never anyone else.
export function cancel(game, player, at) {
  requireOpen(game)
  if (game.waitlist.includes(player)) {
    return { ...game, waitlist: game.waitlist.filter((p) => p !== player), timeline: event(game, 'LEFT_WAITLIST', player, at) }
  }
  if (!game.confirmed.includes(player)) throw sportError('NOT_IN', `${player} is not in this game`)
  if (started(game, at)) throw sportError('GAME_STARTED', 'After the start, the organiser records a no-show instead')
  const late = ms(game.startsAt) - ms(at) < LATE_CANCEL_HOURS * HOUR
  let next = { ...game, confirmed: game.confirmed.filter((p) => p !== player), lateCancels: late ? [...game.lateCancels, player] : game.lateCancels }
  next.timeline = event(game, late ? 'LATE_CANCEL' : 'CANCELLED', player, at)
  const [first, ...rest] = next.waitlist
  if (first) next = { ...next, confirmed: [...next.confirmed, first], waitlist: rest, timeline: [...next.timeline, { type: 'PROMOTED', who: first, at: stamp(at) }] }
  return next
}

export function checkIn(game, player, { as, at } = {}) {
  requireOrganiser(game, as)
  requireOpen(game)
  if (!game.confirmed.includes(player)) throw sportError('NOT_CONFIRMED', `${player} has no confirmed seat`)
  if (ms(at) < ms(game.startsAt) - CHECK_IN_OPENS_MINUTES * 60000) throw sportError('CHECK_IN_NOT_OPEN', `Check-in opens ${CHECK_IN_OPENS_MINUTES} minutes before the start`)
  if (game.checkedIn.includes(player)) return game
  return { ...game, checkedIn: [...game.checkedIn, player], timeline: event(game, 'CHECKED_IN', player, at) }
}

// Closing records everyone confirmed but not checked in as a no-show.
export function closeGame(game, { as, at } = {}) {
  requireOrganiser(game, as)
  requireOpen(game)
  if (!started(game, at)) throw sportError('NOT_STARTED', 'Close the game after it starts')
  const noShows = game.confirmed.filter((p) => !game.checkedIn.includes(p))
  return { ...game, status: 'played', noShows, timeline: event(game, 'CLOSED', as, at, { attended: game.checkedIn.length, noShows: noShows.length }) }
}

export function recordResult(game, { summary, home = null, away = null }, { as, at } = {}) {
  requireOrganiser(game, as)
  if (game.status !== 'played') throw sportError('NOT_PLAYED', 'Close the game before recording a result')
  if (game.result?.confirmed) throw sportError('RESULT_CONFIRMED', 'A confirmed result does not change')
  if (!summary && (home === null || away === null)) throw sportError('RESULT_REQUIRED', 'Give a summary or both scores')
  return { ...game, result: { summary: summary || `${home}-${away}`, home, away, confirmed: false }, timeline: event(game, 'RESULT_RECORDED', as, at) }
}

export function confirmResult(game, { as, at } = {}) {
  requireOrganiser(game, as)
  if (!game.result) throw sportError('RESULT_REQUIRED', 'Record a result first')
  if (game.result.confirmed) return game
  return { ...game, result: { ...game.result, confirmed: true }, timeline: event(game, 'RESULT_CONFIRMED', as, at) }
}

export function cancelGame(game, { as, at, reason } = {}) {
  requireOrganiser(game, as)
  requireOpen(game)
  if (!reason) throw sportError('REASON_REQUIRED', 'Tell players why the game is cancelled')
  return { ...game, status: 'cancelled', timeline: event(game, 'GAME_CANCELLED', as, at, { reason }) }
}

// ---- reliability and no-show risk (rules, with reasons) --------------------------

export function reliability(games, player) {
  let attended = 0, noShows = 0, late = 0
  for (const g of games) {
    if (g.checkedIn.includes(player)) attended += 1
    if (g.noShows.includes(player)) noShows += 1
    if (g.lateCancels.includes(player)) late += 1
  }
  const total = attended + noShows + late
  return { player, attended, noShows, lateCancels: late, score: total ? Math.round((attended / total) * 100) / 100 : null }
}

export function noShowRisk(game, pastGames = []) {
  let risk = 20
  const reasons = []
  if (game.costAud === 0) { risk += 15; reasons.push('Free games see more no-shows') } else { risk -= 5; reasons.push('Players have paid to play') }
  if (game.skillLevel >= 4) { risk -= 5; reasons.push('Competitive games keep people committed') }
  const scores = game.confirmed.map((p) => reliability(pastGames, p).score).filter((s) => s !== null)
  if (scores.length) {
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length
    risk += Math.round((0.9 - avg) * 50)
    reasons.push(`Confirmed players turned up to ${Math.round(avg * 100)}% of past games`)
  } else reasons.push('No history for these players yet')
  if (game.confirmed.length < 3) reasons.push('Fewer than three RSVPs; treat this as a guess')
  return { risk: Math.max(0, Math.min(100, risk)), reasons }
}

// ---- activity streaks ------------------------------------------------------------

// Day keys use a fixed UTC offset so a streak has one clear day boundary.
export function dayKey(at, offsetMinutes = 600) {
  return new Date(ms(at) + offsetMinutes * 60000).toISOString().slice(0, 10)
}

const prevKey = (key) => new Date(Date.parse(`${key}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)

export function recordActivity(streak = { current: 0, longest: 0, lastDay: null, milestones: [] }, at, offsetMinutes) {
  const today = dayKey(at, offsetMinutes)
  if (streak.lastDay === today) return streak
  const current = streak.lastDay === prevKey(today) ? streak.current + 1 : 1
  const milestones = STREAK_MILESTONES.includes(current) && !streak.milestones.includes(current) ? [...streak.milestones, current] : streak.milestones
  return { current, longest: Math.max(streak.longest, current), lastDay: today, milestones }
}

export function streakStatus(streak, at, offsetMinutes) {
  if (!streak?.lastDay) return 'new'
  const today = dayKey(at, offsetMinutes)
  if (streak.lastDay === today) return 'active'
  if (streak.lastDay === prevKey(today)) return 'at_risk'
  return 'broken'
}
