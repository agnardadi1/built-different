# Built Different

A phone game about building a basketball rookie out of real NBA players. Spin a team and an era seven times, take one part from a player each time, get drafted, and play one season.

No build step. It is plain HTML, CSS and JavaScript, so Vercel can serve the folder as it is.

There are two modes: classic, and a $100 budget where every part has a price.

## Files

- `index.html`, `style.css`: the page and its look
- `game.js`: every screen
- `engine.js`: the rules, with no page code in it (build, draft, season, awards, playoffs)
- `calls.js`: the agent's phone calls. Add a row to add a call
- `body.js`: paints the player in team colours, using the layers in `art/`
- `teams.js`: team colours by era
- `data.json`: players, ratings and current rosters (as of December 1, 2026)

## Tools

- `node tools/balance.js 500` plays 500 seasons for each kind of builder, in both modes, and prints how balanced the game is
- `tools/build_data.py <csv folder> data.json` rebuilds the data from the [sumitrodatta Basketball-Reference datasets](https://github.com/sumitrodatta/bball-reference-datasets)
- `tools/sculpt.c` is the 3D player model, and `tools/export_looks.py` renders every hairstyle, beard and accessory into `art/`

## Run it locally

`npx serve`, then open the address it prints. Opening `index.html` directly does not work, because the game loads its data over HTTP.

Saves live in the browser on each device.
