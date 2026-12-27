# Mumbaikar

An original 3D Mumbai local railway runner built with Three.js. Run from Dahanu Road toward Churchgate, move across a living suburban rail corridor, evade obstacles, board moving locals, and compete on a shared leaderboard.

**Play:** https://mumbaikar.pages.dev  
**Repository:** https://github.com/stackht/mumbaikar

## Highlights

- Western Line journey with all 37 stations from Dahanu Road to Churchgate
- Slow, fast and AC local services with route-specific train behaviour
- Connected Central, Harbour, Trans-Harbour and other Mumbai suburban routes
- Station-aware platforms, signals, junctions, ramps and track layouts
- Moving traffic with passenger, local and special train formations
- Platform opening sequence, TC ticket check and rooftop chase
- Jump, slide, lane changes, stamina, magnet and power pickups
- Door boarding with a chase, handhold, steps, outward-facing ride and safe dismount
- Dynamic weather, station signs, crowds, ambient audio and announcements
- Character-specific objectives, powers and local progression
- Optional online leaderboard powered by Cloudflare Pages Functions and D1

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move left or right | `A` / `D` or arrow keys | Swipe left or right |
| Jump | `W` or Up Arrow | Swipe up |
| Slide | `S` or Down Arrow | Swipe down |
| Power | `E` | Power button |
| Pause | `Space` or `Esc` | Pause button |

Movement can be combined. You can steer during a jump, jump out of a slide, or use a nearby train door as an escape route when the track ahead is unsafe.

## Local development

Requirements are Node.js 22.13 or newer.

```bash
npm ci
npm test
npm run dev
```

Open http://localhost:5173. Create a production build with:

```bash
npm run build
```

The test suite covers train physics, station stopping, platform faces, junctions, boarding, opening choreography and route traffic.

## Deploy to Cloudflare Pages

The project includes Pages Functions under `functions/league` and a D1 binding in `wrangler.toml`.

```bash
npx wrangler login
npx wrangler pages deploy dist --project-name mumbaikar --branch main
```

The Cloudflare Pages project needs a D1 database binding named `LEAGUE` pointing to `mumbaikar-db`. The leaderboard endpoint is `/league/state`.

See [CLOUDFLARE.md](CLOUDFLARE.md) for the complete setup and verification steps.

## Project structure

```text
src/                 Three.js game, physics, routes and rendering
public/models/       Train, character and environment assets
public/audio/        Music, ambience and station announcements
functions/league/    Cloudflare leaderboard API
motion.test.js       Gameplay and physics tests
build_*.py           Route and platform data generation tools
```

## Credits and data

The Mumbai rail network and platform layouts are derived from OpenStreetMap data under the ODbL. The game compresses geographic distances for playability. Model, animation, texture and audio credits are listed in [public/credits.txt](public/credits.txt) and [ASSET-CREDITS.md](ASSET-CREDITS.md).

## License

Game code and original project content are provided for this project. Third-party assets retain their original licenses. Review the credit files before redistributing or replacing assets.
