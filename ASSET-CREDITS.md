# Asset credits and reference notes

- Mumbai suburban EMU: Rail Island Factory, CC0. https://factory.railisland.com/model/proc-vehicle-ir-mumbai-emu/
  Model source adapted to the arcade track dimensions. The three service types currently share this Siemens-inspired model.
- Animated casual people: Vinish.Dev, CC BY 4.0. https://vinish.dev/free-3d-models/casual-people
  Hoodie, denim jacket, flannel shirt, shorts and cap. Scaled and animated in-game.
- Railway corridor and station list: https://en.wikipedia.org/wiki/Western_line_(Mumbai_Suburban_Railway)
- Station sign photo archive: https://commons.wikimedia.org/wiki/Category:Mumbai_Suburban_Railway_station_signs
- Architecture references: https://www.mmrhcs.org.in/images/Location_PDFS/631-Bandra_Station.pdf
- Dahanu reference: https://commons.wikimedia.org/wiki/File:Dahanu_Road_railway_station_-_Mumbai_EMU_local_train.jpg
- Marine Lines flyover: https://en.wikipedia.org/wiki/Marine_Lines_railway_station
- Station-specific reference metadata: station-references.json. Some platform counts unavailable; the game uses compressed arcade layouts and approximate geometry, not survey-grade replicas.

## Recorded reaction clips

Place authorized speech-only MP3 files in public/audio/memes using the names hit-1.mp3, hit-2.mp3, station-1.mp3, power-1.mp3, combo-1.mp3, near-1.mp3, best-1.mp3. The event handler discovers these at build time. Optional additional numbered variants are supported. The game keeps its original sound effects and soundtrack when a clip is absent.

Paisa hi paisa candidate: https://www.myinstants.com/en/instant/paisa-hi-paisa-hogaya-59759/
No redistributable recording license was identified for the candidate. No external meme audio is included.

- Animation Library by Vinish.Dev, CC BY 4.0 (https://vinish.dev/free-3d-models/animation-library). Adapted sprint, running jump, run slide, idle/phone/weight-shift movement to the casual character skeletons.
- Coconut palm, mangrove models and taxi/hatchback by Vinish.Dev, CC BY 4.0. https://vinish.dev/free-3d-models/palms and https://vinish.dev/free-3d-models/low-poly-cars
- Mint CC0 models: Indian auto rickshaw, Indian state transport bus, market shop row, tea stall, railway station, apartment building, village house, bus stand. https://mint.gg/free-3d-models/collection/india
- Recorded railway ambience: “SFX train announcemnt and motion” by chhavi (Freesound), CC0, downloaded via Pixabay. https://freesound.org/people/chhavi/sounds/566505/ ; https://pixabay.com/id/sound-effects/kota-sfx-train-announcemnt-and-motion-48515/
  A 16-second excerpt is used on arrival at Churchgate. The original is in audio-source. The recording is field ambience, not a verified isolated next-station call.
- Additional actual recorded announcements can be added to public/audio/announcements by station code and phase, e.g. cyr-next.mp3 and cyr-arrival.mp3. No synthetic voice fallback is used.

- “train local-train_ladies.mp3” by chhavi, [Freesound](https://freesound.org/people/chhavi/sounds/471832/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Filtered, trimmed and normalized excerpts for Charni Road next stop and rolling audio. Original field recording includes background conversation.
- Road lines, station locations, building outlines and bridge locations © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Derived database src/route-map.json is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). build_map.py projects local extracts into the compressed track frame. Missing heights and facade details are estimated.
- Original game ticket checker modified from Vinish.Dev flannel character with navy clothing and a procedural badge.
- Aarav uses “Indian 3d boy” by rohitkashyap88593, https://sketchfab.com/3d-models/indian-3d-boy-dfc451b66a8045a98dcc8297ef3282b1 under https://creativecommons.org/licenses/by/4.0/ . Supplied GLB, scaled and retargeted with the Vinish.Dev animations.
- Day sky and environment lighting from Poly Haven, Kloofendal 48d Partly Cloudy (Pure Sky), CC0. https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky
- CC0 surface maps from Poly Haven, https://polyhaven.com/a/corrugated_iron_02 , https://polyhaven.com/a/metal_plate_02 , https://polyhaven.com/a/worn_plaster_wall and https://polyhaven.com/a/rusty_painted_metal . Material tint and scale adjusted for the game.
