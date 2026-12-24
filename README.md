# Built Different

A phone game about building a basketball rookie out of real NBA players. Spin a team and an era seven times, take one part from a player each time, get drafted, and play one season or a whole career.

No build step. It is plain HTML, CSS and JavaScript, so Vercel can serve the folder as it is.

Three ways to play: a career, a single season, and a single season on a $100 budget where every part has a price. A career lasts exactly as many seasons as the player you took endurance from really played. You can retire any summer before that. In a career every skill starts at what that player really was in his own rookie season and can grow to the season you picked. It comes out over about five years, faster with minutes, training and practice.

## Files

- `index.html`, `style.css`: the page and its look
- `game.js`: every screen
- `engine.js`: the rules, with no page code in it (build, draft, season, awards, playoffs)
- `combine.js`, `combine-ui.js`: what gets measured before the draft, and how it moves your pick
- `front.js`, `front-ui.js`: the team page and the talks with the GM
- `money.js`, `money-ui.js`: fans, sponsors, taxes, and what you can spend money on
- `career.js`: the rules between seasons, also with no page code (ageing, contracts, free agency, trades, how a career is remembered)
- `career-ui.js`: the summer screens, free agency and the career recap
- `arcs-career.js`: calls for veterans, summers and the last night
- `calls.js`: the agent's short calls. Add a row to add a call
- `arcs.js`: everybody else who calls (coach, GM, Mom, press and more), longer conversations, promises, texts. The people in it are made up
- `calls-ui.js`: the phone screens
- `recap.js`: the season recap and the share card
- `settings.js`: what the player can change, and the sheet where he changes it
- `extras.js`: daily build, challenge links, collection, goals and sharing
- `sound.js`: plays the callers, the recap music and the crowd from `voice/`, and makes the small sounds itself
- `ranks.json`: 10,000 simulated seasons, used for how rare each player type is
- `body.js`: paints the player in team colours, using the layers in `art/`
- `teams.js`: team colours by era
- `data.json`: players, ratings, rookie ratings and current rosters (as of December 1, 2026)

## Tools

- `node tools/balance.js 500` plays 500 seasons for each kind of builder, in both modes, and prints how balanced the game is
- `node tools/balance.js 10000 .7 ranks` rebuilds `ranks.json`. Run it after changing the rules
- `node tools/career.js 150` plays whole careers and checks that every one has the right number of seasons
- `node tools/voices.mjs` lists every caller line that has no recording. `tools/voice/` holds the scripts that cut the ElevenLabs recordings into lines and pack them into `voice/`
- `tools/build_data.py <csv folder> data.json` rebuilds the data from the [sumitrodatta Basketball-Reference datasets](https://github.com/sumitrodatta/bball-reference-datasets)
- `tools/sculpt.c` is the 3D player model, and `tools/export_looks.py` renders every hairstyle, beard and accessory into `art/`

Before every push: raise `VERSION` in `game.js`, then run `node tools/stamp.js`. It stops phones from mixing old and new files.

## Run it locally

`npx serve`, then open the address it prints. Opening `index.html` directly does not work, because the game loads its data over HTTP.

Saves live in the browser on each device. The voices, music and crowd sounds were made with ElevenLabs.
