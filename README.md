# BIXSO Sport OS

Run community pickup games with a fair waitlist, organiser check-in, honest no-show records and results that stop changing once confirmed. It is for social clubs, volunteer organisers and venues that run regular games.

- **A fair waitlist.** A full game puts new RSVPs on an ordered waitlist. When a confirmed player cancels, the first person in line moves up, never anyone else.
- **Late cancels are recorded.** Cancelling within two hours of the start is kept as a late cancel. After the start, players cannot cancel; the organiser's check-in decides who turned up.
- **The organiser runs the game.** Only the organiser checks players in (from an hour before the start), closes the game, records the result and confirms it. Closing marks everyone confirmed but not checked in as a no-show.
- **Confirmed results are final.** A confirmed result cannot be edited.
- **Risk with reasons.** Reliability is attendance over past games. The no-show estimate is a few transparent rules, each with a reason you can read. It is a guess, not a prediction, and there is no AI.
- **Streaks** count consecutive active days at a fixed time zone offset, with milestones at 3, 7, 14, 30 and 50 days.

The software is provided under the MIT license. Nothing in that license or in this repository excludes, restricts or modifies any right or remedy you have under the Australian Consumer Law, or any other law, that cannot lawfully be excluded.

## Try it

Use Node.js 22 or later. There are no dependencies to install.

```sh
npm test
npm run demo
```

The demo runs a fictional Sunday futsal game, including the steps the record refuses.

Run your own game from the command line. Games are saved in `.sport-os/<id>.json` in the current folder.

```sh
node bin/sportos.js new sun --sport Futsal --start 2026-12-06T09:00:00Z --max 10 --organiser Ana
node bin/sportos.js rsvp sun Bo
node bin/sportos.js checkin sun Bo --as Ana
node bin/sportos.js close sun --as Ana
node bin/sportos.js result sun --home 4 --away 3 --as Ana
node bin/sportos.js confirm sun --as Ana
node bin/sportos.js help
```

## Limits of this preview

- One computer, one file per game, with no accounts, payments or messaging. `--as` is typed, not authenticated.
- Costs are shown, not collected.
- Use fictional players. Do not put real names, contact details or health information in this preview or in issues.

## Use it as a library

```js
import { createGame, rsvp, cancel } from './src/game.js'
```

Every function returns a new game and leaves the previous one unchanged.

## Help shape it

Open an [issue](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Sport-OS/issues) if a rule does not match how your club runs games. See [CONTRIBUTING](CONTRIBUTING.md) and the [security policy](SECURITY.md).

## License

[MIT](LICENSE) · Copyright (c) 2026 Thanh Dao Pty Ltd. See [docs/PROVENANCE.md](docs/PROVENANCE.md).
