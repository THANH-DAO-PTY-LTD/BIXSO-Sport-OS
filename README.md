# BIXSO Sport OS

![BIXSO Sport OS: real demo output of BIXSO Sport OS with fictional data](docs/media/bixso-sport-os.png)

Run community pickup games with a fair waitlist, organiser check-in, honest no-show records and results that stop changing once confirmed. It is for social clubs, volunteer organisers and venues that run regular games.

- **A fair waitlist.** A full game puts new RSVPs on an ordered waitlist. When a confirmed player cancels, the first person in line moves up, never anyone else.
- **Late cancels are recorded.** Cancelling within two hours of the start is kept as a late cancel. After the start, players cannot cancel; the organiser's check-in decides who turned up.
- **The organiser runs the game.** Only the organiser checks players in (from an hour before the start), closes the game, records the result and confirms it. Closing marks everyone confirmed but not checked in as a no-show.
- **Confirmed results are final.** A confirmed result cannot be edited.
- **Risk with reasons.** Reliability is attendance over past games. The no-show estimate is a few transparent rules, each with a reason you can read. It is a guess, not a prediction, and there is no AI.
- **Streaks** count consecutive active days at a fixed time zone offset, with milestones at 3, 7, 14, 30 and 50 days.

The software is provided under the MIT license. Nothing in that license or in this repository excludes, restricts or modifies any right or remedy you have under the Australian Consumer Law, or any other law, that cannot lawfully be excluded.

## Who it's for

- **Builders:** developers of club, booking or team apps can use the waitlist, check-in, results and streak rules.
- **Club organisers:** tell us how your club handles late cancels and no-shows.

<!-- bixso-os-origin:start -->
## Where this comes from

These rules come from **[ecosport](https://ecosport-bixso.web.app)**, an Australian community sport app that BIXSO is building (in development). This repository is the open concept and a lite reference implementation of its rules: plain functions, local files and no accounts. The product adds what a real service needs, such as accounts, hosting and support, and it is still being built.

Ideas and changes made here are reviewed for ecosport as well. See this project's [roadmap](docs/ROADMAP.md) and [how BIXSO OS is run](https://github.com/THANH-DAO-PTY-LTD/.github/blob/main/GOVERNANCE.md).
<!-- bixso-os-origin:end -->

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

<!-- bixso-os-family:start -->
## BIXSO OS family

Small, local-first, MIT-licensed tools for running real work, each built from the rules of a BIXSO product.

| Project | What it does |
| --- | --- |
| [BIXSO Service OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Service-OS) | Run a one-person service business: Company, Flow and Work in a local web app. |
| [BIXSO Sourcing OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Sourcing-OS) | B2B sourcing workflows from RFQ to delivered order, with a receipt for every step. |
| [BIXSO Consulting OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Consulting-OS) | An evidence-first record of a consulting engagement. |
| [BIXSO Construction OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Construction-OS) | An outdoor or landscape job from site survey to handover. |
| [BIXSO Paperwork OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Paperwork-OS) | One shared record of a paperwork matter between a client and their professionals. |
| [BIXSO Travel OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Travel-OS) | Trip plans where every suggestion explains itself, plus traveller-host meetups. |
| [BIXSO Sport OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Sport-OS) (this project) | Community pickup games with a fair waitlist, check-in and results. |
| [BIXSO Social OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Social-OS) | Connections and a trust ledger that moves only on independent receipts. |
| [BIXSO Academy OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Academy-OS) | Learning evidence where AI gives feedback and people verify. |

Release news, questions and ideas: [r/BIXSO](https://www.reddit.com/r/BIXSO/).

## Work with BIXSO

Want this set up for your business, or shaped around how your team actually works? BIXSO provides business workflow advisory and implementation. See [bixso.ai](https://bixso.ai/?utm_source=github&utm_medium=readme&utm_campaign=bixso-os&utm_content=sport-os).
<!-- bixso-os-family:end -->

## License

[MIT](LICENSE) · Copyright (c) 2026 Thanh Dao Pty Ltd. See [docs/PROVENANCE.md](docs/PROVENANCE.md).

BIXSO and the BIXSO logo are trademarks of Thanh Dao Pty Ltd. The MIT license covers the code, not the names or logo; see [TRADEMARKS.md](TRADEMARKS.md).
