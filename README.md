# ESC Leaderboard

Escape room time leaderboard for Cabin, Circus and Labyrinth.

| Screen | URL | Used on |
|---|---|---|
| Leaderboard + finish-time reveal | `/esc/#/` | The TV |
| Post a time | `/esc/#/admin` | The tablet |
| Standings (every team, searchable, tap to edit) | `/esc/#/admin/standings` | The tablet |

## Behaviour

- The TV draws on a fixed 1920×1080 frame scaled to the screen, inside a 5% safe area for overscan.
- Each room shows its top 10, the average and how many more escapes there are.
- Times over 60:00 are listed in Standings under "Over the hour" but are not ranked or averaged.
- Posting a time shows the reveal on the TV for 12 seconds (or until "Close reveal"), then highlights the row for 10 minutes. Timing uses Firebase server time, so it is the same on every device.
- Times are entered on a keypad as four digits; the colon is added automatically and saved as whole seconds.

## Data

```
leaderboard/{room}/{id}: { team, seconds, score: "MM:SS", postedAt }
latest:                  { room, id, team, seconds, postedAt, revealClosedAt }
photos/{room}/{id}:      old team photos, never loaded by the TV
```

Older entries (keyed by team name with a text `score`) are still read correctly.
`npm run migrate` backs up the database and reports what it would change; `npm run migrate -- --apply` adds `seconds`, moves photos to `/photos` and clears the old `latestTeamPosted`.

## Development

```
npm install
npm run dev      # http://localhost:5173/esc/
npm test
npm run lint
npm run deploy   # builds and publishes to GitHub Pages
```

Room fonts are free Google stand-ins (Metal Mania, Sancreek, Mountains of Christmas) loaded via Fontsource.
