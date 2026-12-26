import { BLOG_BACKLINKS } from './blog-links.js';

export const COLLECTIONS = [
  {
    id: 'freedoom-phase-1',
    title: 'Freedoom: Phase 1',
    studio: 'Freedoom project',
    year: 'v0.13.0',
    format: 'Bundled IWAD',
    genre: 'Action',
    duration: '4 episodes · 36 maps',
    maps: 'Doom-compatible',
    status: 'Free / bundled',
    license: 'BSD-style free content · attribution retained',
    artwork: 'assets/screenshots/freedoom-phase1.webp',
    artworkCredit: 'Screenshot: Freedoom project',
    source: 'assets/freedoom1.wad',
    description: "Four full episodes of fast, libre shooter action built for the Doom engine. Grab your shotgun, clear hellish techbases and dive into classic mapmaking.",
    playable: true,
    featured: true,
  },
  {
    id: 'freedoom-phase-2',
    title: 'Freedoom: Phase 2',
    studio: 'Freedoom project',
    year: 'v0.13.0',
    format: 'Bundled IWAD',
    genre: 'Action',
    duration: '32 maps',
    maps: 'Doom II-compatible',
    status: 'Free / bundled',
    license: 'BSD-style free content · attribution retained',
    artwork: 'assets/screenshots/freedoom-phase2.webp',
    artworkCredit: 'Screenshot: Freedoom project',
    source: 'assets/freedoom2.wad',
    description: "Thirty-two relentless Doom II-ruleset levels packed with the super shotgun, tough demons and sprawling industrial citadels—ready as a standalone campaign or mapset base.",
    playable: true,
  },
  {
    id: 'freedm',
    title: 'FreeDM: Arena Archive',
    studio: 'Freedoom project',
    year: 'v0.13.0',
    format: 'Bundled IWAD',
    genre: 'Action',
    duration: '32 arenas',
    maps: 'Doom II-compatible',
    status: 'Free / bundled · solo exploration',
    license: 'BSD-style free content · attribution retained',
    artwork: 'assets/screenshots/freedm.webp',
    artworkCredit: 'Screenshot: Freedoom project',
    source: 'assets/freedm.wad',
    description: "Thirty-two tight arena maps built for rapid Doom II skirmishes. Roam every corridor solo in the browser—no online lobbies or bots are added here.",
    playable: true,
    playLabel: 'Explore archive',
  },
  {
    id: 'hacx-1-2',
    title: 'Hacx: Twitch ’n Kill',
    studio: 'Banjo Software / Hacx project',
    year: 'v1.2 · 2010',
    format: 'Bundled IWAD + PWAD',
    genre: 'Action',
    duration: '21 missions',
    maps: 'Doom II-compatible',
    status: 'Royalty-free / non-commercial bundle',
    license: 'Custom royalty-free license · no commercial use · credit retained',
    artwork: 'assets/screenshots/hacx-gameplay.webp',
    artworkCredit: 'Gameplay screenshot: Hacx project / Dr Nostromo',
    source: ['assets/freedoom2.wad', 'assets/hacx.wad'],
    allowLayeredIwad: true,
    description: "Battle rogue cybernetics across twenty-one neon-noir missions in this 1997 total conversion, layered cleanly over Freedoom Phase 2 under non-commercial terms.",
    playable: true,
  },
  {
    id: 'blasphemer',
    title: 'Blasphemer',
    studio: 'Blasphemer project / Chocolate Heretic',
    year: 'v0.1.8 WebAssembly runtime',
    format: 'Bundled independent runtime',
    genre: 'Fantasy shooter',
    duration: 'Free campaign + deathmatch',
    maps: 'Bundled Blasphemer Heretic-compatible IWAD',
    status: 'Free / bundled',
    license: 'GPL-2.0-or-later engine and game data · notices retained',
    artwork: 'assets/screenshots/blasphemer-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local Blasphemer browser runtime',
    description: "Trade laser rifles for enchanted gauntlets and crossbows in this gothic dark-fantasy shooter running locally through Chocolate Heretic.",
    playable: true,
    runtimePath: 'blasphemer.html',
    runtimeLabel: 'Launch Blasphemer',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'cdogs-sdl',
    title: 'C-Dogs SDL',
    studio: 'C-Dogs SDL project',
    year: 'v2.4.0',
    format: 'Bundled independent runtime',
    genre: 'Action',
    duration: 'Campaigns + dogfights',
    maps: 'Native C-Dogs data',
    status: 'Free / bundled',
    license: 'GPL-2.0 engine · free upstream game data · attribution retained',
    artwork: 'assets/screenshots/cdogs-sdl-browser.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local C-Dogs SDL browser build',
    description: "Kick down doors, dodge crossfire and blast through top-down retro campaigns and dogfight arenas with full controller and touch support.",
    playable: true,
    runtimePath: 'cdogs.html',
    runtimeLabel: 'Launch C-Dogs',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'gnu-freedink',
    title: 'GNU FreeDink',
    studio: 'GNU FreeDink project',
    year: 'v109.6',
    format: 'Bundled independent runtime',
    genre: 'Exploration',
    duration: 'Complete action-adventure',
    maps: 'Native FreeDink game data',
    status: 'Free / bundled',
    license: 'GPLv3-or-later engine · official redistributable game data · notices retained',
    artwork: 'assets/screenshots/freedink-runtime.webp',
    artworkCredit: 'Gameplay screenshot: Duskfire’s Blog / GNU FreeDink',
    description: "Step into Dink Smallwood’s chaotic boots—swing swords, roast critters with fireballs and explore an offbeat 2D world full of dry humor.",
    playable: true,
    runtimePath: 'freedink.html',
    runtimeLabel: 'Launch FreeDink',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'opentyrian2000',
    title: 'OpenTyrian2000',
    studio: 'OpenTyrian2000 project',
    year: 'Tyrian 2000 freeware release',
    format: 'Bundled independent runtime',
    genre: 'Action',
    duration: 'Campaign + arcade modes',
    maps: 'Native Tyrian 2000 data',
    status: 'Free / bundled',
    license: 'GPLv2-or-later engine · project-documented freeware data · notices retained',
    artwork: 'assets/screenshots/opentyrian-runtime.webp',
    artworkCredit: 'Gameplay screenshot: OpenTyrian / LaunchBox Games Database',
    description: "Pilot customizable starfighters through waves of alien fleets, upgrade shields and chase high scores in the beloved 1999 arcade shmup.",
    playable: true,
    runtimePath: 'opentyrian.html',
    runtimeLabel: 'Launch OpenTyrian',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'librequake',
    title: 'LibreQuake',
    studio: 'LibreQuake project / Qwasm',
    year: 'v0.09-beta Lite',
    format: 'Bundled independent runtime',
    genre: 'Action',
    duration: 'Free campaign + arena modes',
    maps: 'Native LibreQuake Lite data',
    status: 'Free / bundled',
    license: 'GPL engine lineage · LibreQuake free game data · notices retained',
    artwork: 'assets/screenshots/librequake-runtime.webp',
    artworkCredit: 'Gameplay screenshot: LibreQuake project / Flathub',
    description: "Leap through brutalist Gothic vaults and slipgates in a fast 3D shooter built from scratch for classic Quake-engine physics.",
    playable: true,
    runtimePath: 'librequake.html',
    runtimeLabel: 'Launch LibreQuake',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'openttd',
    title: 'OpenTTD',
    studio: 'OpenTTD project / OpenGFX / OpenSFX / OpenMSX',
    year: 'v15.3 browser runtime',
    format: 'Bundled independent runtime',
    genre: 'Strategy',
    duration: 'Open-ended transport strategy',
    maps: 'Native OpenTTD procedural worlds',
    status: 'Free / bundled',
    license: 'GPL-2.0 engine + OpenGFX/OpenMSX · OpenSFX attribution notice retained',
    artwork: 'assets/screenshots/openttd-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local OpenTTD browser runtime',
    description: "Build sprawling rail empires, busy bus routes, ports and airports from scratch—outsmarting terrain, towns and timetables at your own pace.",
    playable: true,
    runtimePath: 'openttd.html',
    runtimeLabel: 'Launch OpenTTD',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'freerct',
    title: 'FreeRCT',
    studio: 'FreeRCT project',
    year: 'WebAssembly runtime',
    format: 'Bundled independent runtime',
    genre: 'Strategy',
    duration: 'Open-ended theme-park strategy',
    maps: 'Native FreeRCT scenarios and sandbox worlds',
    status: 'Free / bundled',
    license: 'GPL-2.0-only engine and clean-room game data · notices retained',
    artwork: 'assets/screenshots/freerct-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local FreeRCT browser runtime',
    description: "Sketch winding roller coasters, place food stalls and keep thrill-seekers smiling in a clean-room theme-park builder packed with original rides.",
    playable: true,
    runtimePath: 'freerct.html',
    runtimeLabel: 'Launch FreeRCT',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'neverball',
    title: 'Neverball',
    studio: 'Neverball project',
    year: 'WebAssembly runtime',
    format: 'Bundled independent runtime',
    genre: 'Experimental',
    duration: '3D physics-puzzle campaign',
    maps: 'Bundled base + Easy set',
    status: 'Free / bundled',
    license: 'GPLv2-or-later engine and base data · notices retained',
    artwork: 'assets/screenshots/neverball-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local Neverball browser runtime',
    description: "Don’t steer the ball—tilt the entire 3D obstacle course beneath it to snag coins and beat the clock across floating sky tracks.",
    playable: true,
    runtimePath: 'neverball.html',
    runtimeLabel: 'Launch Neverball',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'armawebtron',
    title: 'Armawebtron',
    studio: 'Glen Harpring / Armawebtron contributors',
    year: 'Bundled browser build',
    format: 'Bundled independent runtime',
    genre: 'Arcade',
    duration: 'Ten-round local arena sessions',
    maps: 'Classic local grid arena plus upstream preset modes',
    status: 'Free / bundled',
    license: 'GPL-2.0-or-later code and retained upstream source / assets',
    artwork: 'assets/screenshots/armawebtron-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local Armawebtron browser runtime',
    description: "Carve glowing lightwalls at breakneck speed against three AI rivals across ten intense arena rounds—one wrong turn means derezzing.",
    playable: true,
    runtimePath: 'armawebtron.html',
    runtimeLabel: 'Launch Armawebtron',
    catalogState: 'UPSTREAM OPEN-SOURCE RUNTIME',
  },
  {
    id: 'tuxracer-js',
    title: 'TuxRacer.js',
    studio: 'Jan Ebbe / Extreme Tux Racer & Tux Racer contributors',
    year: 'Bundled browser build',
    format: 'Bundled independent runtime',
    genre: 'Racing',
    duration: 'Downhill course runs',
    maps: 'Twenty bundled open-source ski courses',
    status: 'Free / bundled',
    license: 'GPL-2.0-only code and retained upstream credits / source',
    artwork: 'assets/screenshots/tuxracer-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local TuxRacer.js browser runtime',
    description: "Carve down twenty snow-packed alpine slopes on your belly as Tux, threading slalom flags and snatching herring along the way.",
    playable: true,
    runtimePath: 'tuxracer.html',
    runtimeLabel: 'Launch TuxRacer.js',
    catalogState: 'UPSTREAM OPEN-SOURCE RUNTIME',
  },
  {
    id: 'starter-kit-racing',
    title: 'Starter Kit Racing',
    studio: 'mrdoob / Kenney',
    year: 'Pinned Three.js runtime',
    format: 'Bundled independent runtime',
    genre: '3D Racing',
    duration: 'Single-player lap runs',
    maps: 'Bundled mesh track with forest, tents and bumps',
    status: 'Free / bundled',
    license: 'MIT upstream source · Kenney CC0 glTF models · notices retained',
    artwork: 'assets/screenshots/starter-kit-racing-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local Starter Kit Racing browser runtime',
    description: "Floor a chunky rally truck around timber bends, dirt jumps and pine forests in mrdoob’s snappy Three.js time-trial playground.",
    playable: true,
    runtimePath: 'starter-kit-racing.html',
    runtimeLabel: 'Launch Starter Kit Racing',
    catalogState: 'UPSTREAM OPEN-SOURCE RUNTIME',
  },
  {
    id: 'astray',
    title: 'Astray',
    studio: 'wwwtyro / Astray contributors',
    year: 'Pinned WebGL runtime',
    format: 'Bundled independent runtime',
    genre: 'Physics Maze',
    duration: 'Procedural maze progression',
    maps: 'Infinite locally generated three-dimensional mazes',
    status: 'Free / bundled',
    license: 'Unlicense / public-domain upstream source · notices retained',
    artwork: 'assets/screenshots/astray-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local Astray browser runtime',
    description: "Guide a heavy steel ball through moody, torchlit brick labyrinths where every solved exit unlocks a deeper procedural maze.",
    playable: true,
    runtimePath: 'astray.html',
    runtimeLabel: 'Launch Astray',
    catalogState: 'UPSTREAM OPEN-SOURCE RUNTIME',
  },
  {
    id: 'hexgl',
    title: 'HexGL',
    studio: 'BKcore / Thibaut Despoulain',
    year: 'Pinned WebGL runtime',
    format: 'Bundled independent runtime',
    genre: 'Racing',
    duration: 'Cityscape time trial',
    maps: 'Native Cityscape track and ship assets',
    status: 'Free / bundled · non-commercial package',
    license: 'MIT root code · retained CC BY-NC / CC BY asset notices',
    artwork: 'assets/screenshots/hexgl-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local HexGL browser runtime',
    description: "An anti-gravity WebGL racer on the Cityscape track—tight turns, boost pads and pure speed straight in your browser.",
    playable: true,
    runtimePath: 'hexgl.html',
    runtimeLabel: 'Launch HexGL',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'micropolisjs',
    title: 'micropolisJS',
    studio: 'Graeme McCutcheon & contributors',
    year: 'Open-source HTML5 port',
    format: 'Bundled independent runtime',
    genre: 'Strategy',
    duration: 'Open-ended city building',
    maps: 'Procedural and preset city maps',
    status: 'Free / bundled',
    license: 'GPLv3 code · Micropolis Public Name License trademark notice retained',
    artwork: 'assets/screenshots/micropolis-runtime.webp',
    artworkCredit: 'Gameplay screenshot: Micropolis (Wikimedia Commons / open-source project)',
    description: "Zone neighborhoods, wire power plants, lay rail and try to keep your budget afloat through fires and disasters in this classic 1989 city-sim port.",
    playable: true,
    runtimePath: 'micropolis.html',
    runtimeLabel: 'Launch micropolisJS',
    catalogState: 'UPSTREAM OPEN-SOURCE RUNTIME',
  },
  {
    id: 'heroine-dusk',
    title: 'Heroine Dusk',
    studio: 'Clint Bellanger · music by Yubatake',
    year: 'v1.2 HTML5 RPG',
    format: 'Bundled independent runtime',
    genre: 'Exploration',
    duration: 'Complete dungeon-crawl campaign',
    maps: 'Overworld town and shadowed crypts',
    status: 'Free / bundled',
    license: 'GPLv3 code · CC-BY-SA 3.0 art · CC-BY 3.0 music · notices retained',
    artwork: 'assets/screenshots/heroine-dusk-runtime.webp',
    artworkCredit: 'Gameplay screenshot: Heroine Dusk official site (CC-BY-SA 3.0)',
    description: "The sun hasn’t risen in days—step through crisp 16-color crypts, trade steel and spells with skeletons, and bring daylight back to the realm.",
    playable: true,
    runtimePath: 'heroine-dusk.html',
    runtimeLabel: 'Launch Heroine Dusk',
    catalogState: 'UPSTREAM OPEN-SOURCE RUNTIME',
  },
  {
    id: 'space-huggers',
    title: 'Space Huggers',
    studio: 'Frank Force / KilledByAPixel',
    year: 'js13kGames 2021 build',
    format: 'Bundled independent runtime',
    genre: 'Action',
    duration: 'Endless procedural missions',
    maps: 'Destructible alien outposts',
    status: 'Free / bundled',
    license: 'GPL-3.0 · source and notices retained',
    artwork: 'assets/screenshots/space-huggers-runtime.webp',
    artworkCredit: 'Gameplay screenshot: KilledByAPixel/SpaceHuggers repository',
    description: "Kick off chain-reaction fires, blow craters through enemy bases and clear planets solo or with up to four local controllers on LittleJS.",
    playable: true,
    runtimePath: 'space-huggers.html',
    runtimeLabel: 'Launch Space Huggers',
    catalogState: 'UPSTREAM OPEN-SOURCE RUNTIME',
  },
  {
    id: 'tailuge-billiards',
    title: 'Tailuge Billiards',
    studio: 'tailuge & contributors',
    year: 'Pinned WebGL build',
    format: 'Bundled independent runtime',
    genre: 'Sports',
    duration: '8-ball, 9-ball, snooker & carom',
    maps: '3D pool, snooker and carom tables',
    status: 'Free / bundled',
    license: 'GPL-3.0 · source and notices retained',
    artwork: 'assets/screenshots/billiards-runtime.webp',
    artworkCredit: 'Gameplay screenshot: tailuge/billiards repository',
    description: "Realistic 3D cue-sports physics right in the browser—line up 8-ball, 9-ball, snooker or three-cushion shots with true spin and cushion throw.",
    playable: true,
    runtimePath: 'billiards.html',
    runtimeLabel: 'Launch Billiards',
    catalogState: 'UPSTREAM OPEN-SOURCE RUNTIME',
  },
  {
    id: 'radius-raid',
    title: 'Radius Raid',
    studio: 'Jack Rugile',
    year: 'js13kGames 2013 build',
    format: 'Bundled HTML5 runtime',
    genre: 'Action',
    duration: 'Endless wave survival',
    maps: 'Layered parallax starfield arena',
    status: 'Free / bundled',
    license: 'MIT · credit and notice retained',
    artwork: 'assets/screenshots/radius-raid-runtime.webp',
    artworkCredit: 'Gameplay screenshot: Jack Rugile / Radius Raid',
    description: "Weave through 13 relentless enemy types, stack five weapons and chase local high scores in this razor-sharp twin-stick space shooter.",
    playable: true,
    runtimePath: 'radius-raid.html',
    runtimeLabel: 'Launch Radius Raid',
    catalogState: 'UPSTREAM OPEN-SOURCE RUNTIME',
  },
  {
    id: 'saltline',
    title: 'Saltline',
    studio: 'Claude Fable 5.2 (run set up by Felix Rieseberg)',
    year: 'Nov 2026 single-file build',
    format: 'Bundled independent runtime',
    genre: 'First-Person Shooter',
    duration: 'One level',
    maps: 'A rainy container port with three uplink relays',
    status: 'Free / bundled',
    license: 'MIT · credit and notice retained',
    artwork: 'assets/screenshots/saltline-runtime.webp',
    artworkCredit: 'Title screen: PLAYCHIVE local Saltline browser runtime',
    description: "Cut three comms relays across a rain-swept container port while hunter drones and robo-hounds sweep the docks.",
    playable: true,
    runtimePath: 'saltline.html',
    runtimeLabel: 'Launch Saltline',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'misremember',
    title: 'Misremember',
    studio: "Author not named in the file (used with permission)",
    year: "Single-file build",
    format: 'Bundled independent runtime',
    genre: "Narrative Exploration",
    duration: "Two evenings so far",
    maps: "A house rebuilt from memory",
    status: 'Free / bundled',
    license: "Used with the author's permission \u00b7 credit retained",
    artwork: 'assets/screenshots/misremember-runtime.webp',
    artworkCredit: 'Title screen: PLAYCHIVE local Misremember browser runtime',
    description: "Explore a house stitched together from shifting memories—inspect familiar rooms, touch what remains and hold Space to shut your eyes.",
    playable: true,
    runtimePath: 'misremember.html',
    runtimeLabel: 'Launch Misremember',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'undertow',
    title: 'Undertow',
    studio: "Built on the Saltline engine (used with the author's permission)",
    year: "Single-file build",
    format: 'Bundled independent runtime',
    genre: "Harbour Action",
    duration: "Chapters and a Storm Shift mode",
    maps: "A harbour in a night storm",
    status: 'Free / bundled',
    license: "Used with the author's permission \u00b7 credit retained",
    artwork: 'assets/screenshots/undertow-runtime.webp',
    artworkCredit: 'Title screen: PLAYCHIVE local Undertow browser runtime',
    description: "Take the helm of a harbour tug in a howling night storm—hook heavy cargo, mind the towline tension and answer the radio.",
    playable: true,
    runtimePath: 'undertow.html',
    runtimeLabel: 'Launch Undertow',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'emberhold',
    title: 'Emberhold',
    studio: "Author not named in the file (used with permission)",
    year: "Single-file build",
    format: 'Bundled independent runtime',
    genre: "Dark Fantasy Action",
    duration: "Level-based",
    maps: "Level 1: the Nameless Cell",
    status: 'Free / bundled',
    license: "Used with the author's permission \u00b7 credit retained",
    artwork: 'assets/screenshots/emberhold-runtime.webp',
    artworkCredit: 'Title screen: PLAYCHIVE local Emberhold browser runtime',
    description: "Wake in a forgotten cell, master parries, rolls and heavy strikes, and fight deeper through a brooding stone fortress.",
    playable: true,
    runtimePath: 'emberhold.html',
    runtimeLabel: 'Launch Emberhold',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'graveyard-shift',
    title: 'Graveyard Shift',
    studio: "ethanplusai (built with Fable 5.2)",
    year: "2026",
    format: 'Bundled independent runtime',
    genre: "Zombie Survival",
    duration: "Endless rounds",
    maps: "One truck stop: diner and gas station",
    status: 'Free / bundled',
    license: "MIT \u00b7 source and notices retained",
    artwork: 'assets/screenshots/graveyard-shift-runtime.webp',
    artworkCredit: "Key art: Graveyard Shift by ethanplusai (MIT)",
    description: "Hold out at a drenched roadside diner—board windows, buy wall weapons, restore power and survive escalating zombie waves.",
    playable: true,
    runtimePath: 'graveyard-shift.html',
    runtimeLabel: 'Launch Graveyard Shift',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'rocksndiamonds',
    title: "Rocks'n'Diamonds",
    studio: 'Artsoft Entertainment / Holger Schemel',
    year: 'v4.4.2.4 WebAssembly runtime',
    format: 'Bundled independent runtime',
    genre: 'Rock & Gem Action Puzzle',
    duration: 'Classic level sets + endless exploration',
    maps: 'Bundled Emeralds, Diamonds, Pearls and Crystals levels',
    status: 'Free / bundled',
    license: 'GPL-2.0-or-later engine and included game data · notices retained',
    artwork: 'assets/screenshots/rocksndiamonds-runtime.webp',
    artworkCredit: "Gameplay screenshot: PLAYCHIVE local Rocks'n'Diamonds browser runtime",
    description: "Tunnel through soft dirt, scoop up sparkling gems and dodge tumbling boulders in the beloved arcade puzzle classic.",
    playable: true,
    runtimePath: 'rocksndiamonds.html',
    runtimeLabel: "Launch Rocks'n'Diamonds",
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'beats-into-shapes',
    title: 'Beats into Shapes',
    studio: 'CoCoSol & Edmond · Youth Hacking 4 Freedom 2024',
    year: 'Godot Web runtime',
    format: 'Bundled independent runtime',
    genre: 'Rhythm',
    duration: 'Four original forge tracks',
    maps: 'Native timing lanes and progression',
    status: 'Free / bundled',
    license: 'GPL-3.0-or-later game · MIT isolation worker · notices retained',
    artwork: 'assets/screenshots/beats-into-shapes-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local Beats into Shapes browser runtime',
    description: "Hammer left, center and right lanes on the beat to forge glowing geometry across four original electronic tracks.",
    playable: true,
    runtimePath: 'beats-into-shapes.html',
    runtimeLabel: 'Launch Beats into Shapes',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: '2048',
    title: '2048',
    studio: 'Gabriele Cirulli & contributors',
    year: 'Original HTML5 runtime',
    format: 'Bundled independent runtime',
    genre: 'Arcade Puzzle',
    duration: 'Endless number-puzzle runs',
    maps: 'Local board, swipe and score logic',
    status: 'Free / bundled',
    license: 'MIT · source and notices retained',
    artwork: 'assets/screenshots/2048-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local 2048 browser runtime',
    description: "Slide numbered tiles across a 4×4 grid to merge matching pairs all the way to 2048—still hopelessly one-more-try addictive.",
    playable: true,
    runtimePath: '2048.html',
    runtimeLabel: 'Launch 2048',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'javascript-tetris',
    title: 'JavaScript Tetris',
    studio: 'Jake Gordon & Richard Birkby',
    year: 'Pinned HTML5 Canvas runtime',
    format: 'Bundled independent runtime',
    genre: 'Arcade Puzzle',
    duration: 'Endless line-clearing runs',
    maps: 'Local canvas board and texture',
    status: 'Free / bundled',
    license: 'MIT · source and notices retained',
    artwork: 'assets/screenshots/javascript-tetris-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local JavaScript Tetris browser runtime',
    description: "No menus, no filler—pure falling tetrominoes on a crisp canvas the instant you hit Launch.",
    playable: true,
    runtimePath: 'javascript-tetris.html',
    runtimeLabel: 'Launch Tetris',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'adarkroom',
    title: 'A Dark Room',
    studio: 'Michael Townsend & contributors',
    year: 'v1.4 browser runtime',
    format: 'Bundled independent runtime',
    genre: 'Exploration',
    duration: 'Branching survival adventure',
    maps: 'Local story, encounters, audio and translations',
    status: 'Free / bundled',
    license: 'MPL-2.0 · source and notices retained',
    artwork: 'assets/screenshots/adarkroom-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local A Dark Room browser runtime',
    description: "Spark a fire in a cold room and watch a quiet minimalist clicker bloom into village management and wilderness expeditions.",
    playable: true,
    runtimePath: 'adarkroom.html',
    runtimeLabel: 'Enter A Dark Room',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'digger-remastered',
    title: 'Digger Remastered',
    studio: 'Digger Remastered contributors',
    year: 'SDL2 / WebAssembly runtime',
    format: 'Bundled independent runtime',
    genre: 'Action',
    duration: 'Classic digging-action runs',
    maps: 'Upstream local game logic and score table',
    status: 'Free / bundled',
    license: 'Historical mixed upstream notices retained',
    artwork: 'assets/screenshots/digger-runtime.webp',
    artworkCredit: 'Gameplay screenshot: PLAYCHIVE local Digger Remastered WebAssembly runtime',
    description: "Carve underground shafts for emeralds, drop heavy gold bags on pursuing Hobbins and grab cherries before time runs out.",
    playable: true,
    runtimePath: 'digger.html',
    runtimeLabel: 'Launch Digger',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'ancient-aliens',
    title: 'Ancient Aliens',
    studio: 'skillsaw & collaborators',
    year: 'v1.2 · 2016',
    format: 'Bundled independent runtime',
    genre: 'Action',
    duration: '32 maps',
    maps: 'Boom-compatible',
    status: 'Free / bundled',
    license: 'GPL-2.0 PrBoom+ WASM · unmodified author distribution notice retained',
    artwork: 'assets/screenshots/ancient-aliens-gameplay.webp',
    artworkCredit: 'Gameplay screenshot: Ancient Aliens project / ModDB',
    description: "Blast across thirty-two vibrant synthwave maps brimming with UFOs, pyramid ruins and cheeky sci-fi set pieces—powered locally via Dwasm.",
    playable: true,
    runtimePath: 'ancient-aliens.html',
    runtimeLabel: 'Launch Ancient Aliens',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'eviternity',
    title: 'Eviternity',
    studio: 'Dragonfly & team',
    year: '2019',
    format: 'Bundled independent runtime',
    genre: 'Exploration',
    duration: '32 maps',
    maps: 'Boom-compatible',
    status: 'Free / bundled · non-commercial package',
    license: 'GPL-2.0 PrBoom+ WASM · CC BY-NC-ND 4.0 data · credits retained',
    artwork: 'assets/screenshots/eviternity-gameplay.webp',
    artworkCredit: 'Gameplay screenshot: Eviternity project / ModDB',
    description: "Journey through six atmospheric chapters showcasing intricate OTEX architecture and fierce Boom-mode combat, bundled ready in Dwasm.",
    playable: true,
    runtimePath: 'eviternity.html',
    runtimeLabel: 'Launch Eviternity',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'back-to-saturn-x-e1',
    title: 'Back to Saturn X: E1',
    studio: 'BTSX team',
    year: '2012–2017',
    format: 'Bundled independent runtime',
    genre: 'Exploration',
    duration: '25 maps + 2 secrets',
    maps: 'Doom II / Chocolate-compatible',
    status: 'Free / bundled',
    license: 'GPL-2.0 PrBoom+ WASM · unmodified author distribution notice retained',
    artwork: 'assets/screenshots/back-to-saturn-x-gameplay.webp',
    artworkCredit: 'Gameplay screenshot: Back to Saturn X project / ModDB',
    description: "Explore twenty-seven tightly crafted sci-fi bases steeped in moody electronic synth and vanilla-friendly Doom II firefights.",
    playable: true,
    runtimePath: 'btsx-e1.html',
    runtimeLabel: 'Launch BTSX: E1',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'adventures-of-square',
    title: 'The Adventures of Square',
    studio: 'BigBrik Games',
    year: 'Secant Edition',
    format: 'Standalone GZDoom total conversion',
    genre: 'Experimental',
    duration: '19 levels + 3 secrets',
    maps: 'GZDoom package required',
    status: 'External engine required',
    license: 'Official package only · not bundled by PLAYCHIVE',
    artwork: 'assets/screenshots/adventures-of-square-gameplay.webp',
    artworkCredit: 'Gameplay screenshot: BigBrik Games / Square press kit',
    description: "Jump into a Saturday-morning-cartoon Doom total conversion packed with custom weapons, voice acting and goofy square heroes via BigBrik’s release.",
    downloadUrl: 'https://bigbrikgames.itch.io/square',
    downloadLabel: 'Download Square v2.1',
    downloadNote: 'Official BigBrik Games itch.io package for Windows and macOS.',
    playable: false,
    projectUrl: 'http://adventuresofsquare.com/',
    projectLabel: 'View official project',
  },
  {
    id: 'plutonia',
    title: 'The Plutonia Experiment',
    studio: 'Casali brothers / Final Doom',
    year: '1996',
    format: 'Commercial IWAD',
    genre: 'Horror',
    duration: '32 maps',
    maps: 'Final Doom campaign',
    status: 'Requires your legal IWAD',
    license: 'Not bundled or hosted by PLAYCHIVE',
    artwork: 'assets/screenshots/plutonia-gateway-of-hell.webp',
    artworkCredit: 'Gameplay screenshot: Doom Wiki / Fandom · MAP30: The Gateway of Hell',
    description: "Face the Casali brothers’ notoriously unforgiving 32-map gauntlet. Select your own lawful Plutonia IWAD locally to launch inside the browser.",
    downloadUrl: 'https://store.steampowered.com/app/2290/Final_DOOM/',
    downloadLabel: 'Buy Final DOOM on Steam',
    downloadNote: 'Official commercial store page; PLAYCHIVE does not host the IWAD.',
    playable: false,
  },
  {
    id: 'tnt-evilution',
    title: 'TNT: Evilution',
    studio: 'TeamTNT / Final Doom',
    year: '1996',
    format: 'Commercial IWAD',
    genre: 'Exploration',
    duration: '32 maps',
    maps: 'Final Doom campaign',
    status: 'Requires your legal IWAD',
    license: 'Not bundled or hosted by PLAYCHIVE',
    artwork: 'assets/screenshots/tnt-steel-works.webp',
    artworkCredit: 'Gameplay screenshot: Doom Wiki / Fandom · MAP14: Steel Works',
    description: "Fight through sprawling UAC warehouses, volcanic pits and authored set pieces by loading your own legal TNT IWAD directly in this session.",
    downloadUrl: 'https://store.steampowered.com/app/2290/Final_DOOM/',
    downloadLabel: 'Buy Final DOOM on Steam',
    downloadNote: 'Official commercial store page; PLAYCHIVE does not host the IWAD.',
    playable: false,
  },
  {
    id: 'community-slot',
    title: 'Community WAD shelf',
    studio: 'License-reviewed import',
    year: 'Your archive',
    format: 'IWAD + PWAD',
    genre: 'Experimental',
    duration: 'Variable',
    maps: 'Mapset or patch',
    status: 'Attach a compatible WAD',
    license: 'Only archives you have the right to use',
    artwork: 'assets/screenshots/freedoom-phase2.webp',
    artworkCredit: 'Gameplay screenshot: Freedoom project · example compatible runtime',
    description: "Bring any Doom-compatible IWAD plus up to three PWADs straight from your device—everything stays sandboxed inside your browser tab.",
    downloadUrl: 'https://freedoom.github.io/download.html',
    downloadLabel: 'Download free Freedoom base',
    downloadNote: 'Optional free base IWAD; download a mapset only from its own official release.',
    playable: false,
  },
  {
    id: 'ecwolf',
    title: 'ECWolf',
    studio: 'ECWolf project / ECWolf JS',
    year: 'Emscripten runtime',
    format: 'Bundled independent runtime',
    genre: 'Action',
    duration: 'Shareware Ep. 1 + local campaigns',
    maps: 'Bundled .wl1 shareware + optional local files',
    status: 'Free / Shareware Ep. 1 bundled',
    license: 'GPL engine resources · 1992 Shareware Ep. 1 (.wl1) with VENDOR.DOC',
    artwork: 'assets/screenshots/ecwolf-runtime.webp',
    artworkCredit: 'Gameplay screenshot: ECWolf / DieHard Wolfers',
    description: "Storm Castle Wolfenstein immediately with Shareware Episode 1 bundled in, or load your own registered .wl6 or .sod files locally.",
    playable: true,
    runtimePath: 'ecwolf.html',
    runtimeLabel: 'Launch ECWolf',
    catalogState: 'INDEPENDENT RUNTIME',
  },
  {
    id: 'openresident-research',
    title: 'OpenResident',
    studio: 'XProger',
    year: 'Engine research',
    format: 'Resident Evil engine',
    genre: 'Horror',
    duration: 'Prototype track',
    maps: 'Native data required',
    status: 'WebAssembly study · not playable',
    license: 'BSD 2-Clause engine code · no game data bundled',
    artwork: 'assets/screenshots/openresident-gameplay.webp',
    artworkCredit: 'Gameplay screenshot: XProger/OpenResident README',
    description: "An open C engine study exploring classic fixed-camera survival architecture; inspects WebGL2 readiness rather than bundling Resident Evil data.",
    downloadNote: 'No legal Resident Evil game-data download is provided here; this entry links only to the engine source and stays non-playable.',
    playable: false,
    probePath: 'openresident.html',
    projectUrl: 'https://github.com/XProger/OpenResident',
    projectLabel: 'Open WebGL2 probe',
  },
  {
    id: 'supertuxkart',
    title: 'SuperTuxKart',
    studio: 'SuperTuxKart team',
    year: 'v1.5 stable release',
    format: 'Full-game desktop download',
    genre: 'Racing',
    duration: 'Arcade cups, time trials and battle modes',
    maps: 'Open-source 3D tracks and characters',
    status: 'Free full game / download required',
    license: 'GPLv3-or-later game and bundled open assets',
    artwork: 'assets/screenshots/supertuxkart-runtime.webp',
    artworkCredit: 'Official screenshot: SuperTuxKart 1.5 release',
    description: "Drift corners, launch bowling balls and race Tux and friends across wild 3D tracks—grab the full free desktop build from the official site.",
    projectUrl: 'https://supertuxkart.net/Download',
    projectLabel: 'Open official download page',
    downloadUrl: 'https://github.com/supertuxkart/stk-code/releases/download/1.5/SuperTuxKart-1.5-linux-x86_64.tar.gz',
    downloadLabel: 'Direct Linux x86_64 v1.5 download',
    downloadNote: 'Official full-game release. Use the official download page above for Windows, macOS, Android and other supported platforms.',
    playable: false,
    catalogState: 'OFFICIAL DOWNLOAD',
  },
  {
    id: 'ovz-global-flashpoint',
    title: 'Contemporary Conflict: Global Flashpoint',
    studio: 'OVZ project',
    year: 'Alpha browser build',
    format: 'External web experiment',
    genre: 'Action',
    duration: 'Hosted multiplayer alpha',
    maps: 'Remote content manifest',
    status: 'External link · no local mirror',
    license: 'No redistribution license verified; third-party MW2-derived content',
    artwork: 'assets/screenshots/external-global-flashpoint.webp',
    artworkCredit: 'Attributed editorial screenshot: TabGameHub OVZ start guide; original host currently unavailable.',
    description: "A browser multiplayer FPS alpha streaming its maps and assets from the upstream Railway service—linked here as an external project.",
    projectUrl: 'https://ovz-game-production.up.railway.app/',
    projectLabel: 'Open original OVZ page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'surfd-external',
    title: 'Surfd',
    studio: 'Surfd contributors',
    year: 'Browser WebGL project',
    format: 'External web experiment',
    genre: 'Racing',
    duration: 'Surf time trials + servers',
    maps: 'Hosted community map selection',
    status: 'External link · maps not mirrored',
    license: 'Project/map redistribution rights not verified',
    artwork: 'assets/screenshots/external-surfd.webp',
    artworkCredit: 'Renderer preview: Surfd official reference documentation.',
    description: "Ride angled ramps and chain high-speed air strafes across community surf courses on the live Surfd web platform.",
    projectUrl: 'https://surfd.net/',
    projectLabel: 'Open original Surfd page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'webxash-half-life',
    title: 'webXash / Half-Life browser ports',
    studio: 'x8BitRain / Xash3D FWGS ecosystem',
    year: 'Emscripten browser builds',
    format: 'External web experiment',
    genre: 'Action',
    duration: 'GoldSrc campaigns and deathmatch',
    maps: 'User/project-provided game archives',
    status: 'External link · lawful files required',
    license: 'Engine GPL family; Half-Life content remains proprietary',
    artwork: 'assets/screenshots/external-webxash-screenshot.webp',
    artworkCredit: 'Repository screenshot: webXash GitHub README user attachment',
    description: "Run GoldSrc demos and your own local Half-Life archives in the browser via x8BitRain’s external Xash3D port.",
    projectUrl: 'https://x8bitrain.github.io/webXash/',
    projectLabel: 'Open original webXash page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'pixelsuft-half-life',
    title: 'PixelSutf Half-Life web build',
    studio: 'PixelSutf contributors',
    year: 'Xash browser build',
    format: 'External web experiment',
    genre: 'Action',
    duration: 'GoldSrc browser session',
    maps: 'External ZIP chunks / user data',
    status: 'External link · no asset mirror',
    license: 'Repository license and game-data provenance not verified',
    artwork: 'assets/screenshots/external-pixelsuft.webp',
    artworkCredit: 'Official PixelSutf Xash3D Emscripten interface capture; game data not included.',
    description: "Another community-built Xash3D WebAssembly port hosted externally—bring your own legal game data on the original page.",
    projectUrl: 'https://pixelsuft.github.io/hl/',
    projectLabel: 'Open original PixelSutf page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'halo-web-port',
    title: 'Halo: Combat Evolved web port',
    studio: 'Mitchell Hynes / halo-ce-universal contributors',
    year: 'WebAssembly + WebGL 2',
    format: 'External web experiment',
    genre: 'Action',
    duration: 'Campaign + multiplayer',
    maps: 'User-owned ISO/XISO or maps',
    status: 'External link · user data required',
    license: 'CC0 source lineage; Halo game data remains Microsoft/Bungie property',
    artwork: 'assets/screenshots/external-halo-web.webp',
    artworkCredit: 'Project image: Mitchell Hynes official Halo web-port announcement.',
    description: "Boot the classic Spartan sci-fi campaign in WebGL2 by feeding your own disc archive directly to Mitchell Hynes’s external build.",
    projectUrl: 'https://mitchellhynes.com/halo',
    projectLabel: 'Open original Halo web port',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'halo-ce-mobile',
    title: 'Halo CE Mobile',
    studio: 'Halo CE Mobile contributors',
    year: 'Browser / PWA build',
    format: 'External web experiment',
    genre: 'Action',
    duration: 'Campaign + multiplayer',
    maps: 'User-owned Xbox ISO/XISO',
    status: 'External link · user data required',
    license: 'No complete redistribution grant verified; Halo content remains proprietary',
    artwork: 'assets/screenshots/external-halo-ce-mobile.webp',
    artworkCredit: 'Official HCEMobile project icon; gameplay screenshot unavailable from the official site.',
    description: "An unofficial touch-adapted Halo CE web app hosted externally that reads your own Xbox disc image locally.",
    projectUrl: 'https://hcemobile.com/',
    projectLabel: 'Open original Halo CE Mobile page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'quake-browser-port',
    title: 'Quake browser port',
    studio: 'Pieter.com / FTEQW ecosystem',
    year: 'Hosted browser multiplayer',
    format: 'External web experiment',
    genre: 'Action',
    duration: 'Hosted Quake session',
    maps: 'Hosted game data / server services',
    status: 'External link · hosted runtime',
    license: 'Engine/data rights vary; original assets not mirrored',
    artwork: 'assets/screenshots/external-quake-web.webp',
    artworkCredit: 'Project image: q1.pieter.com official host.',
    description: "Jump straight into dark slipgate deathmatches on Pieter.com’s live hosted Quake web port—linked here for external play.",
    projectUrl: 'https://q1.pieter.com/',
    projectLabel: 'Open original Quake page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'quake2-browser-port',
    title: 'Quake II browser port',
    studio: 'Pieter.com / FTEQW ecosystem',
    year: 'Hosted browser multiplayer',
    format: 'External web experiment',
    genre: 'Action',
    duration: 'Hosted Quake II session',
    maps: 'Hosted game data / server services',
    status: 'External link · hosted runtime',
    license: 'Engine/data rights vary; original assets not mirrored',
    artwork: 'assets/screenshots/external-quake2-logo.webp',
    artworkCredit: 'Public artwork: q2.pieter.com/q2logo.jpg',
    description: "Storm Stroggos corridors from a browser tab via Pieter.com’s externally hosted Quake II multiplayer build.",
    projectUrl: 'https://q2.pieter.com/',
    projectLabel: 'Open original Quake II page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'quake3-browser-port',
    title: 'Quake III browser port',
    studio: 'Pieter.com / Q3JS ecosystem',
    year: 'Hosted browser multiplayer',
    format: 'External web experiment',
    genre: 'Action',
    duration: 'Hosted arena session',
    maps: 'User/hosted PK3 data',
    status: 'External link · hosted runtime',
    license: 'Engine and integration/data rights vary; assets not mirrored',
    artwork: 'assets/screenshots/external-quake3-levelshot.webp',
    artworkCredit: 'Public levelshot: q3.pieter.com/levelshots/13vast.jpg',
    description: "Rocket-jump and railgun duel in live Quake III Arena rooms hosted directly on Pieter.com.",
    projectUrl: 'https://q3.pieter.com/',
    projectLabel: 'Open original Quake III page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'rtcw-browser-port',
    title: 'Return to Castle Wolfenstein web port',
    studio: 'Pieter.com / iortcw ecosystem',
    year: 'Hosted WebAssembly build',
    format: 'External web experiment',
    genre: 'Action',
    duration: 'Hosted campaign session',
    maps: 'Hosted game data download',
    status: 'External link · game data not mirrored',
    license: 'Open-source engine; original RTCW data remains proprietary',
    artwork: 'assets/screenshots/external-rtcw-web.webp',
    artworkCredit: 'Gameplay screenshot: rtcw.pieter.com official host.',
    description: "Infiltrate WWII castles and occult labs via Pieter.com’s hosted Return to Castle Wolfenstein browser client.",
    projectUrl: 'https://rtcw.pieter.com/',
    projectLabel: 'Open original RTCW page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'urban-terror-browser-port',
    title: 'Urban Terror browser port',
    studio: 'Pieter.com / ioUrbanTerror ecosystem',
    year: 'Hosted WebAssembly build',
    format: 'External web experiment',
    genre: 'Action',
    duration: 'Hosted multiplayer session',
    maps: 'Hosted game data / servers',
    status: 'External link · not Unreal Tournament',
    license: 'Mixed engine/game terms; content not mirrored',
    artwork: 'assets/screenshots/external-urban-terror-web.webp',
    artworkCredit: 'Project image: ut.pieter.com official host.',
    description: "Fast tactical parkour firefights in the Urban Terror browser build on `ut.pieter.com` (not Unreal Tournament).",
    projectUrl: 'https://ut.pieter.com/',
    projectLabel: 'Open original Urban Terror page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'gta-vice-city-wasm',
    title: 'GTA: Vice City WASM port',
    studio: 'JonCodeOfficial / re3-reVC contributors',
    year: 'Emscripten browser client',
    format: 'External web experiment',
    genre: 'Exploration',
    duration: 'Open-world session',
    maps: 'User-provided game archive',
    status: 'External link · user data required',
    license: 'MIT client code; Rockstar game data not licensed',
    artwork: 'assets/screenshots/external-gta-vice-city-cover.webp',
    artworkCredit: 'Public project cover: joncodeofficial.github.io/gta-vice-city-wasm/cover.png',
    description: "Cruise 1980s neon beaches in your browser by pointing JonCodeOfficial’s external WASM client at your own Vice City files.",
    projectUrl: 'https://joncodeofficial.github.io/gta-vice-city-wasm/',
    projectLabel: 'Open original Vice City WASM page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'pes6-web',
    title: 'PES 6 Web Online Port',
    studio: 'OptiJuegos contributors',
    year: 'WebGL2 / WebAssembly build',
    format: 'External web experiment',
    genre: 'Sports',
    duration: 'Football matches + rooms',
    maps: 'Hosted proprietary game data',
    status: 'External link · Konami data not mirrored',
    license: 'Game-data redistribution rights not verified',
    artwork: 'assets/screenshots/external-pes6-web.webp',
    artworkCredit: 'Gameplay thumbnail: OptiJuegos official project media.',
    description: "Kick off classic football matches and online rooms in OptiJuegos’s browser port of Pro Evolution Soccer 6.",
    projectUrl: 'https://pes6.optijuegos.net/',
    projectLabel: 'Open original PES 6 page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'skate3-web-engine',
    title: 'Skate 3 Rust Engine web project',
    studio: 'SK8-ENGINE contributors',
    year: 'Rust / Bevy work in progress',
    format: 'External web experiment',
    genre: 'Sports',
    duration: 'Experimental skate session',
    maps: 'User/project-provided Skate 3 data',
    status: 'External link · EA data not mirrored',
    license: 'GPL-3.0-only engine code; EA content not licensed',
    artwork: 'assets/screenshots/external-skate3-web.webp',
    artworkCredit: 'Project image: SK8-ENGINE official repository.',
    description: "Test-drive a community Rust and Bevy reimplementation exploring Skate 3’s physics—hosted as an external experiment.",
    projectUrl: 'https://skate.aaddpp.lol/',
    projectLabel: 'Open original Skate project',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'diablo-web',
    title: 'Diablo Web',
    studio: 'JohnImril / DiabloWeb contributors',
    year: 'React + WebAssembly',
    format: 'External web experiment',
    genre: 'Exploration',
    duration: 'Shareware dungeon run',
    maps: 'Shareware included; full MPQ local',
    status: 'External link · full data local',
    license: 'Repository license unknown; Blizzard content not bundled by PLAYCHIVE',
    artwork: 'assets/screenshots/external-diablo-web.webp',
    artworkCredit: 'Gameplay screenshot: Diablo Web official repository README.',
    description: "Descend into Tristram’s cathedral right in a browser tab with the shareware start, or drop your own MPQ archive on the external page.",
    projectUrl: 'https://johnimril.github.io/diablo_web/',
    projectLabel: 'Open original Diablo Web page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'webwars',
    title: 'WebWars',
    studio: 'APM Labs / Hedgewars contributors',
    year: 'WebAssembly port',
    format: 'External web experiment',
    genre: 'Strategy',
    duration: 'Hotseat artillery + online experiment',
    maps: 'Generated web game data',
    status: 'External link · live host status varies',
    license: 'README states GPL v2; asset and deployment audit pending',
    artwork: 'assets/screenshots/external-webwars.webp',
    artworkCredit: 'Gameplay screenshot: WebWars official repository README.',
    description: "Lob bazookas and concrete donkeys in turns across destructible terrain on WebWars’s external Hedgewars browser port.",
    projectUrl: 'https://webwars.link/',
    projectLabel: 'Open original WebWars page',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'openlara',
    title: 'OpenLara',
    studio: 'XProger / OpenLara contributors',
    year: 'BSD-2-Clause WebGL engine',
    format: 'External web experiment',
    genre: 'Action',
    duration: 'Browser demo + local levels',
    maps: 'User-provided Tomb Raider level data',
    status: 'External link · original data required',
    license: 'BSD-2-Clause engine · Tomb Raider data not distributed',
    artwork: 'assets/screenshots/external-openlara.webp',
    artworkCredit: 'Gameplay screenshot: OpenLara official project README.',
    description: "Acrobatics and ancient tombs at 60 fps in XProger’s BSD-licensed WebGL demo—supports loading your own Tomb Raider levels externally.",
    projectUrl: 'https://xproger.info/projects/OpenLara/',
    projectLabel: 'Open original project',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'corsixth',
    title: 'CorsixTH',
    studio: 'CorsixTH contributors',
    year: 'MIT-style engine recreation',
    format: 'External engine project',
    genre: 'Strategy',
    duration: 'Theme Hospital data required',
    maps: 'User-provided original/demo data',
    status: 'External link · original data required',
    license: 'MIT-style engine code · Theme Hospital assets not distributed',
    artwork: 'assets/screenshots/external-corsixth.webp',
    artworkCredit: 'Gameplay screenshot: CorsixTH official media page.',
    description: "A clean MIT-licensed engine recreation for Theme Hospital—head to the upstream repo to run it with original or demo assets.",
    projectUrl: 'https://github.com/CorsixTH/CorsixTH',
    projectLabel: 'Open original project',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'freeciv-web',
    title: 'Freeciv-web',
    studio: 'Freeciv contributors',
    year: 'AGPLv3 / GPL browser stack',
    format: 'External browser strategy',
    genre: 'Strategy',
    duration: 'Browser multiplayer sessions',
    maps: 'Server-side Freeciv worlds',
    status: 'External link · multi-service deployment',
    license: 'AGPLv3 web client + GPL server lineage · notices required',
    artwork: 'assets/screenshots/external-freeciv-web.webp',
    artworkCredit: 'Gameplay screenshot: Freeciv-web official repository README.',
    description: "Build empires, research tech and outmaneuver rivals from stone age to space age in the server-backed Freeciv-web project.",
    projectUrl: 'https://freeciv.github.io/freeciv-web/',
    projectLabel: 'Open original project',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'endless-sky',
    title: 'Endless Sky',
    studio: 'Endless Sky contributors',
    year: 'GPLv3 + mixed open assets',
    format: 'External desktop/web experiment',
    genre: 'Exploration',
    duration: 'Open-ended space trading',
    maps: 'Open sandbox galaxy',
    status: 'External link · WASM build not pinned',
    license: 'GPLv3 code + documented mixed CC/public-domain assets',
    artwork: 'assets/screenshots/external-endless-sky.webp',
    artworkCredit: 'Gameplay screenshot: Endless Sky official screenshots page.',
    description: "Trade, smuggle, upgrade starships and chart hundreds of systems in this sprawling GPLv3 space sandbox on its official site.",
    projectUrl: 'https://endless-sky.github.io/',
    projectLabel: 'Open original project',
    playable: false,
    catalogState: 'EXTERNAL LINK / RIGHTS REVIEW',
  },
  {
    id: 'pacman-mit',
    title: 'Pacman',
    studio: 'Haole Zheng / mumuy',
    year: 'MIT HTML5 runtime',
    format: 'Bundled HTML5 runtime',
    genre: 'Arcade',
    duration: '12 levels',
    maps: 'Classic maze set',
    status: 'READY / LOCAL · MIT bundle',
    license: 'MIT · attribution retained',
    artwork: 'assets/screenshots/pacman-gameplay.webp',
    artworkCredit: 'Gameplay reference: upstream Pacman project',
    description: "Clear pellets through twelve crisp mazes while four smart pathfinding ghosts corner every turn—lightweight HTML5 arcade action.",
    runtimePath: 'pacman.html',
    runtimeLabel: 'Launch Pacman',
    playable: true,
    catalogState: 'READY / LOCAL',
    featured: false,
  },
  {
    id: 'marde-ankabooti',
    title: 'Mard-e Ankabooti',
    studio: 'MahanKenway (MIT base: Swingverse)',
    year: 'MIT WebGL runtime',
    format: 'Bundled HTML5 runtime',
    genre: 'Action',
    duration: 'Open-city web-swinging',
    maps: 'Painted 3D city skyline',
    status: 'Free / bundled · MIT bundle',
    license: 'MIT · Swingverse attribution retained',
    artwork: 'assets/screenshots/marde-ankabooti.webp',
    artworkCredit: 'Built by MahanKenway on the MIT-licensed Swingverse engine (Thompson Labs LLC).',
    description: "Swing between sunlit skyscrapers, dive off rooftops and carve across a painted 3D city in Mard-e Ankabooti (مرد عنکبوتی)—full Persian & English UI with keyboard, touch and gamepad controls.",
    runtimePath: 'marde-ankabooti.html',
    runtimeLabel: 'Launch Mard-e Ankabooti',
    playable: true,
    catalogState: 'READY / LOCAL',
    featured: true,
  },
  {
    id: 'drift',
    title: 'Drift',
    studio: 'MahanKenway (MIT base: Tire Money)',
    year: 'MIT Three.js runtime',
    format: 'Bundled HTML5 runtime',
    genre: '3D Racing',
    duration: 'Endless drift score runs',
    maps: 'Three roundabouts and a container yard',
    status: 'Free / bundled · MIT bundle',
    license: 'MIT · Tire Money attribution retained',
    artwork: 'assets/screenshots/drift.webp',
    artworkCredit: 'Built by MahanKenway on the MIT-licensed Tire Money engine (Oversight Supply).',
    description: "Slide through three roundabouts and a container yard with cel-shaded comic visuals and painted tire smoke in Drift (دریفت)—full Persian & English UI with keyboard, mouse, touch and gamepad controls.",
    runtimePath: 'drift.html',
    runtimeLabel: 'Launch Drift',
    playable: true,
    catalogState: 'READY / LOCAL',
    featured: true,
  },
];

const FEATURED_ORDER = [
  'marde-ankabooti',
  'drift',
  'hexgl',
  'ecwolf',
  'astray',
  'tuxracer-js',
  'starter-kit-racing',
  'neverball',
  'freerct',
  'openttd',
  'librequake',
  'opentyrian2000',
  'gnu-freedink',
  'blasphemer',
  'hacx-1-2',
  'freedoom-phase-1',
  'freedoom-phase-2',
];

const LIBRARY_KEY = 'retroplay-library-v2';
const LEGACY_LIBRARY_KEYS = ['riftwad-library-v2', 'riftwad-library-v1', 'retroplay-library-v1'];

export class CatalogController {
  #onPlay;
  #onImport;
  #onAskIkol;
  #activeGenre = 'All';
  #query = '';
  #pinned = new Set();
  #selectedId = FEATURED_ORDER[0];
  #featuredIndex = 0;
  #featuredInterval = null;
  #featuredTransition = null;
  #motionObserver = null;
  #motionEnabled = false;
  #tiltFrame = null;
  #tiltState = null;
  #quickView = null;
  #depthDeck = null;
  #depthDeckPosition = 0;
  #depthDeckDrag = null;
  #depthDeckWheelTimer = null;
  #catalogDepth = 0.78;
  #lastResultCount = null;
  #countFrame = null;
  #detailDialog = null;
  #detailReturnFocus = null;

  constructor({ onPlayGame, onImportWad, onAskIkol }) {
    this.#onPlay = onPlayGame;
    this.#onImport = onImportWad;
    this.#onAskIkol = onAskIkol;
  }

  init() {
    this.#pinned = this.#readLibrary();
    this.#wireControls();
    this.#wireFeaturedCarousel();
    this.#wireElasticDepthControl();
    this.#wireMotionSystem();
    this.#wireDetailDialog();
    this.render();
    this.#selectGame(this.#featuredGames()[0] ?? COLLECTIONS[0], false, false);
    this.#startFeaturedAutoplay();
  }

  render() {
    const filtered = this.#filteredItems();
    const grid = document.getElementById('catalog-grid');
    const count = document.getElementById('result-count');
    if (grid) grid.innerHTML = this.#catalogMarkup(filtered);
    if (count) this.#renderResultCount(count, filtered.length);
    this.#renderLibrary();
    this.#renderCollectionStats();
    this.#applyMotionTargets();
  }

  #renderResultCount(element, nextCount) {
    const format = (value) => `${String(value).padStart(2, '0')} records`;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const startCount = this.#lastResultCount;
    this.#lastResultCount = nextCount;
    if (this.#countFrame) cancelAnimationFrame(this.#countFrame);
    if (startCount === null || startCount === nextCount || reduced || document.hidden) {
      element.textContent = format(nextCount);
      return;
    }
    const startedAt = performance.now();
    const duration = 320;
    const tick = (now) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = format(Math.round(startCount + (nextCount - startCount) * eased));
      if (progress < 1) this.#countFrame = requestAnimationFrame(tick);
      else this.#countFrame = null;
    };
    this.#countFrame = requestAnimationFrame(tick);
  }

  focusCatalog(genre = 'All') {
    this.#activeGenre = genre;
    this.#syncGenreButtons();
    this.render();
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  #featuredGames() {
    return FEATURED_ORDER.map((id) => COLLECTIONS.find((game) => game.id === id)).filter(Boolean);
  }

  #catalogMarkup(filtered) {
    if (!filtered.length) return '<p class="catalog-empty">No games match this filter. Reset the filters to see the full library.</p>';
    const allowed = new Set(filtered.map((game) => game.id));
    const primary = this.#featuredGames().filter((game) => allowed.has(game.id));
    const primaryIds = new Set(primary.map((game) => game.id));
    const more = filtered.filter((game) => !primaryIds.has(game.id));
    const group = (label, title, note, games, offset, extraClass = '') => !games.length ? '' : `<section class="catalog-group ${extraClass}"><header class="catalog-group-heading"><span>${label}</span><div><h3>${title}</h3><p>${note}</p></div><b>${String(games.length).padStart(2, '0')}</b></header><div class="catalog-grid">${games.map((game, index) => this.#cardTemplate(game, offset + index)).join('')}</div></section>`;
    return `${group('// PRIME', 'Featured Games', 'The rotating playable selection at the top of PLAYCHIVE.', primary, 0, 'catalog-group-featured')}${group('// ARCHIVE', 'And More Games', 'More engines, worlds, downloads and experiments in the PLAYCHIVE archive.', more, primary.length, 'catalog-group-more')}`;
  }

  #wireFeaturedCarousel() {
    const panel = document.querySelector('.featured-panel');
    document.getElementById('featured-prev')?.addEventListener('click', () => this.#stepFeatured(-1, true));
    document.getElementById('featured-next')?.addEventListener('click', () => this.#stepFeatured(1, true));
    panel?.addEventListener('pointerenter', () => { panel.classList.add('is-paused'); this.#stopFeaturedAutoplay(); });
    panel?.addEventListener('pointerleave', () => { panel.classList.remove('is-paused'); this.#startFeaturedAutoplay(); });
    panel?.addEventListener('focusin', () => { panel.classList.add('is-paused'); this.#stopFeaturedAutoplay(); });
    panel?.addEventListener('focusout', () => window.setTimeout(() => {
      if (!panel.contains(document.activeElement)) { panel.classList.remove('is-paused'); this.#startFeaturedAutoplay(); }
    }, 0));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.#stopFeaturedAutoplay(); else this.#startFeaturedAutoplay();
    });
    const quality = document.documentElement.dataset.visualQuality;
    if (quality !== 'static') this.#mountFeaturedDepthDeck();
    window.addEventListener('retroplay:themechange', () => this.#layoutFeaturedDepthDeck(this.#depthDeckPosition, false));
  }

  #mountFeaturedDepthDeck() {
    const media = document.querySelector('.featured-media');
    const games = this.#featuredGames();
    if (!media || !games.length) return;
    const root = document.createElement('div');
    root.className = 'depth-deck';
    root.tabIndex = 0;
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Featured games depth deck. Drag or use left and right arrow keys to browse.');
    root.innerHTML = `<div class="depth-deck-stage">${games.map((game, index) => `<button class="depth-deck-card" data-depth-index="${index}" aria-label="Show ${game.title}"><img src="${game.artwork}" width="1600" height="900" alt="${game.title} gameplay preview" loading="${index < 2 ? 'eager' : 'lazy'}" decoding="async" draggable="false" /><span>${String(index + 1).padStart(2, '0')}</span></button>`).join('')}</div><span class="depth-deck-hint" aria-hidden="true">DRAG / DEPTH</span>`;
    media.append(root);
    this.#depthDeck = root;
    const setFocus = (raw, animate = true) => {
      const count = games.length;
      const index = ((Math.round(raw) % count) + count) % count;
      this.#depthDeckPosition = index;
      this.#layoutFeaturedDepthDeck(index, animate);
      this.#featuredIndex = index;
      this.#selectGame(games[index], false, true);
    };
    root.addEventListener('click', (event) => {
      const card = event.target.closest('[data-depth-index]');
      if (!card || this.#depthDeckDrag?.moved) return;
      setFocus(Number(card.dataset.depthIndex), true);
    });
    root.addEventListener('pointerdown', (event) => {
      this.#depthDeckDrag = { id: event.pointerId, x: event.clientX, start: this.#depthDeckPosition, moved: false };
    });
    root.addEventListener('pointermove', (event) => {
      const drag = this.#depthDeckDrag;
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; root.setPointerCapture?.(event.pointerId); }
      if (!drag.moved) return;
      const step = Math.max(root.getBoundingClientRect().width * .42, 80);
      this.#layoutFeaturedDepthDeck(drag.start - dx / step, false);
    });
    const finishDrag = (event) => {
      const drag = this.#depthDeckDrag;
      if (!drag || (event && drag.id !== event.pointerId)) return;
      this.#depthDeckDrag = null;
      if (!drag.moved) return;
      const dx = (event?.clientX ?? drag.x) - drag.x;
      const step = Math.max(root.getBoundingClientRect().width * .42, 80);
      setFocus(drag.start - dx / step, true);
    };
    root.addEventListener('pointerup', finishDrag);
    root.addEventListener('pointercancel', finishDrag);
    root.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); setFocus(this.#depthDeckPosition - 1, true); }
      if (event.key === 'ArrowRight') { event.preventDefault(); setFocus(this.#depthDeckPosition + 1, true); }
    });
    root.addEventListener('wheel', (event) => {
      if (!event.shiftKey) return;
      event.preventDefault();
      const direction = event.deltaY + event.deltaX > 0 ? 1 : -1;
      this.#layoutFeaturedDepthDeck(this.#depthDeckPosition + direction * .34, false);
      if (this.#depthDeckWheelTimer) window.clearTimeout(this.#depthDeckWheelTimer);
      this.#depthDeckWheelTimer = window.setTimeout(() => setFocus(this.#depthDeckPosition + direction, true), 120);
    }, { passive: false });
    this.#layoutFeaturedDepthDeck(this.#featuredIndex, false);
  }

  #layoutFeaturedDepthDeck(position, animate = true) {
    const root = this.#depthDeck;
    if (!root) return;
    const cards = [...root.querySelectorAll('.depth-deck-card')];
    const count = cards.length;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isDark = document.documentElement.dataset.theme === 'dark';
    const depthSpacing = isDark ? 120 : 104;
    const depthFalloff = isDark ? .22 : .16;
    const depthBlur = isDark ? 1.55 : 1.25;
    cards.forEach((card, index) => {
      let distance = index - position;
      distance = ((distance % count) + count) % count;
      if (distance > count / 2) distance -= count;
      const back = Math.max(0, distance);
      const shown = Math.abs(distance) <= 3.5;
      const tx = 34 * distance;
      const tz = -depthSpacing * distance;
      const rotation = (isDark ? 13 : 11) * Math.max(0, Math.min(1, distance));
      const opacity = distance < 0 ? Math.max(0, 1 + distance) : (shown ? 1 - back * depthFalloff : 0);
      card.style.transitionDuration = animate && !reduced ? '620ms' : '0ms';
      // Cards far from the front stay parked at the centre: projecting them deep in Z pushed them
      // thousands of pixels sideways and made the page scrollable in RTL.
      const parked = Math.abs(distance) > 4;
      card.style.transform = parked
        ? 'translate(-50%, -50%)'
        : `translate(-50%, -50%) translateX(${tx.toFixed(1)}px) translateZ(${tz.toFixed(1)}px) rotateY(${rotation.toFixed(2)}deg)`;
      card.style.opacity = opacity.toFixed(3);

      card.style.filter = `brightness(${Math.max(isDark ? .20 : .28, 1 - back * (isDark ? .23 : .18)).toFixed(2)}) blur(${Math.min(isDark ? 5.5 : 4, back * depthBlur).toFixed(2)}px)`;
      card.style.zIndex = String(120 - Math.round(distance * 10));
      card.style.pointerEvents = shown && opacity > .1 ? 'auto' : 'none';
      card.classList.toggle('is-depth-active', Math.abs(distance) < .48);
    });
  }

  #wireElasticDepthControl() {
    const input = document.getElementById('catalog-depth');
    const output = document.getElementById('catalog-depth-value');
    const control = document.getElementById('elastic-depth-control');
    if (!input || !output || !control) return;
    const saved = Number(localStorage.getItem('retroplay-card-depth'));
    if (Number.isFinite(saved) && saved >= 40 && saved <= 100) input.value = String(saved);
    const apply = () => {
      this.#catalogDepth = Number(input.value) / 100;
      document.documentElement.style.setProperty('--catalog-depth', String(this.#catalogDepth));
      control.style.setProperty('--range-fill', `${((Number(input.value) - 40) / 60) * 100}%`);
      output.value = `${input.value}%`;
      output.textContent = `${input.value}%`;
      try { localStorage.setItem('retroplay-card-depth', input.value); } catch { /* session-only fallback */ }
    };
    input.addEventListener('input', apply);
    input.addEventListener('pointerdown', () => control.classList.add('is-adjusting'));
    ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((type) => input.addEventListener(type, () => control.classList.remove('is-adjusting')));
    apply();
  }

  #wireMotionSystem() {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const quality = document.documentElement.dataset.visualQuality;
    if (reduced || quality === 'static') return;
    this.#motionEnabled = true;
    document.documentElement.classList.add('motion-ready');
    if ('IntersectionObserver' in window) {
      // The catalog is a fixed screen with its own scroll container. Using
      // the viewport as the observer root leaves cards below the first
      // viewport permanently hidden (opacity: 0) because their intersection
      // is measured against the wrong scrolling box.
      const scrollRoot = document.getElementById('wad-picker');
      this.#motionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          this.#motionObserver?.unobserve(entry.target);
        });
      }, { root: scrollRoot ?? null, rootMargin: '0px 0px -8% 0px', threshold: 0.07 });
    } else {
      // Older browsers must never lose access to catalog content merely
      // because the reveal API is unavailable.
      document.querySelectorAll('.game-card, .collection-card, .catalog-group, .catalog-heading, .filter-panel, .library-section, .about-panel').forEach((target) => target.classList.add('is-revealed'));
    }
    document.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const target = event.target?.closest?.('.game-card, .collection-card, .featured-panel');
      if (!target) return;
      const bounds = target.getBoundingClientRect();
      target.style.setProperty('--pointer-x', `${((event.clientX - bounds.left) / bounds.width) * 100}%`);
      target.style.setProperty('--pointer-y', `${((event.clientY - bounds.top) / bounds.height) * 100}%`);
    }, { passive: true });
    this.#wireCardTilt();
  }

  #wireCardTilt() {
    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;
    const reset = (card) => {
      card.classList.remove('is-tilting', 'is-tilt-ready');
      card.style.removeProperty('--tilt-x');
      card.style.removeProperty('--tilt-y');
      if (this.#tiltState?.card === card) this.#tiltState = null;
    };
    document.addEventListener('pointerover', (event) => {
      const card = event.target?.closest?.('.game-card');
      if (!card || card.contains(event.relatedTarget)) return;
      card.classList.add('is-tilt-ready', 'is-tilting');
    });
    document.addEventListener('pointerout', (event) => {
      const card = event.target?.closest?.('.game-card.is-tilting');
      if (!card || card.contains(event.relatedTarget)) return;
      reset(card);
    });
    document.addEventListener('pointermove', (event) => {
      const card = event.target?.closest?.('.game-card.is-tilting');
      if (!card) return;
      this.#tiltState = { card, x: event.clientX, y: event.clientY };
      if (this.#tiltFrame) return;
      this.#tiltFrame = requestAnimationFrame(() => {
        this.#tiltFrame = null;
        const state = this.#tiltState;
        if (!state?.card.isConnected) return;
        const bounds = state.card.getBoundingClientRect();
        const dx = ((state.x - bounds.left) / bounds.width) - 0.5;
        const dy = ((state.y - bounds.top) / bounds.height) - 0.5;
        state.card.style.setProperty('--tilt-x', `${(-dy * 4.5 * this.#catalogDepth).toFixed(2)}deg`);
        state.card.style.setProperty('--tilt-y', `${(dx * 4.5 * this.#catalogDepth).toFixed(2)}deg`);
      });
    }, { passive: true });
  }

  #applyMotionTargets() {
    if (!this.#motionEnabled || !this.#motionObserver) return;
    const targets = document.querySelectorAll('.featured-panel, .genre-deck, .catalog-heading, .filter-panel, .catalog-group, .import-panel, .library-section, .about-panel, .game-card, .collection-card');
    targets.forEach((target, index) => {
      if (target.dataset.motionBound) return;
      target.dataset.motionBound = 'true';
      target.classList.add('reveal-target');
      target.style.setProperty('--reveal-delay', `${Math.min(index % 9, 6) * 38}ms`);
      this.#motionObserver.observe(target);
    });
    // Some WebKit/embedded-browser combinations do not dispatch observer
    // entries for children of a fixed element with its own overflow scroll.
    // Reveal as a safety net rather than leaving real catalog content at
    // opacity: 0 forever. The observer still provides the normal staggered
    // animation on browsers where it behaves correctly.
    window.setTimeout(() => {
      targets.forEach((target) => {
        if (!target.classList.contains('is-revealed')) target.classList.add('is-revealed');
      });
    }, 1200);
  }

  #startFeaturedAutoplay() {
    this.#stopFeaturedAutoplay();
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    this.#featuredInterval = window.setInterval(() => this.#stepFeatured(1, false), 10000);
  }

  #stopFeaturedAutoplay() {
    if (this.#featuredInterval) window.clearInterval(this.#featuredInterval);
    this.#featuredInterval = null;
  }

  #stepFeatured(direction, fromUser) {
    const games = this.#featuredGames();
    if (!games.length) return;
    this.#featuredIndex = (this.#featuredIndex + direction + games.length) % games.length;
    this.#selectGame(games[this.#featuredIndex], false, true);
    if (fromUser) this.#startFeaturedAutoplay();
  }

  #wireControls() {
    document.querySelectorAll('[data-retro-nav]').forEach((button) => {
      button.addEventListener('click', () => document.getElementById(button.dataset.retroNav)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    });

    document.querySelectorAll('[data-genre]').forEach((button) => {
      button.addEventListener('click', () => {
        this.#activeGenre = button.dataset.genre;
        this.#syncGenreButtons();
        this.render();
      });
    });

    document.getElementById('search-input')?.addEventListener('input', (event) => {
      this.#query = event.target.value.trim().toLowerCase();
      this.render();
    });
    document.getElementById('filter-format')?.addEventListener('change', () => this.render());

    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      const game = COLLECTIONS.find((item) => item.id === button.dataset.game);
      const action = button.dataset.action;
      if (action === 'show-detail') this.#openDetail(game ?? COLLECTIONS.find((item) => item.id === this.#selectedId), button);
      if (action === 'close-detail') this.#closeDetail();
      if (action === 'ask-ikol' && game) { this.#closeDetail(); this.#onAskIkol?.(game); }
      if (['play-game', 'import', 'open-project', 'open-external-frame', 'open-runtime', 'open-probe'].includes(action)) this.#closeDetail();
      if (action === 'play-game' && game?.playable) this.#onPlay?.(game);
      if (action === 'import') this.#onImport?.(game);
      if (action === 'open-project' && game?.projectUrl) window.open(game.projectUrl, '_blank', 'noopener,noreferrer');
      if (action === 'open-external-frame' && game?.projectUrl) this.#openExternalFrame(game);
      if (action === 'open-runtime' && game?.runtimePath) window.location.assign(game.runtimePath);
      if (action === 'open-probe' && game?.probePath) window.location.assign(game.probePath);
      if (action === 'focus-genre') this.focusCatalog(button.dataset.genre ?? 'All');
      if (action === 'toggle-library' && game) {
        this.#toggleLibrary(game.id);
        this.render();
        const detailLibrary = document.getElementById('detail-library');
        if (this.#detailDialog?.open && detailLibrary?.dataset.game === game.id) detailLibrary.textContent = this.#pinned.has(game.id) ? 'Remove from library' : 'Save to library';
      }
      if (action === 'select-game' && game) this.#selectGame(game);
      if (action === 'select-featured' && game) {
        this.#featuredIndex = this.#featuredGames().findIndex((item) => item.id === game.id);
        this.#selectGame(game, false, true);
        this.#startFeaturedAutoplay();
      }
    });
  }

  #wireDetailDialog() {
    const dialog = document.getElementById('game-detail-dialog');
    if (!dialog) return;
    this.#detailDialog = dialog;
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); this.#closeDetail(); });
    dialog.addEventListener('click', (event) => { if (event.target === dialog) this.#closeDetail(); });
    const frameDialog = document.getElementById('external-frame-dialog');
    const closeFrame = () => { if (frameDialog?.open) frameDialog.close(); document.body.classList.remove('detail-open'); };
    document.getElementById('external-frame-close')?.addEventListener('click', closeFrame);
    frameDialog?.addEventListener('cancel', (event) => { event.preventDefault(); closeFrame(); });
    frameDialog?.addEventListener('click', (event) => { if (event.target === frameDialog) closeFrame(); });
    document.getElementById('external-frame-open')?.addEventListener('click', () => {
      const url = document.getElementById('external-frame')?.dataset.url;
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    });
    document.getElementById('external-frame-fallback')?.addEventListener('click', () => document.getElementById('external-frame-open')?.click());
  }

  #openExternalFrame(game) {
    const dialog = document.getElementById('external-frame-dialog');
    const frame = document.getElementById('external-frame');
    const title = document.getElementById('external-frame-title');
    const status = document.getElementById('external-frame-status');
    const fallback = document.getElementById('external-frame-fallback');
    if (!dialog || !frame || !game?.projectUrl) return;
    title.textContent = game.title;
    status.textContent = 'Loading the original host inside PLAYCHIVE… If the host blocks embedding, use Open original host.';
    frame.dataset.url = game.projectUrl;
    frame.src = game.projectUrl;
    fallback.hidden = true;
    frame.onload = () => { status.textContent = 'Embedded view active. The project still runs on its original host.'; };
    window.setTimeout(() => { if (dialog.open) fallback.hidden = false; }, 6500);
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('detail-open');
  }

  #actionForGame(game) {
    const isRuntime = Boolean(game.runtimePath);
    const isProbe = !game.playable && Boolean(game.probePath);
    const isExternal = !game.playable && Boolean(game.projectUrl);
    return {
      action: isRuntime ? 'open-runtime' : (game.playable ? 'play-game' : (isProbe ? 'open-probe' : (isExternal ? 'open-external-frame' : 'import'))),
      label: isRuntime ? (game.runtimeLabel ?? 'Launch runtime') : (game.playable ? (game.playLabel ?? 'Play now') : (isProbe ? (game.projectLabel ?? 'Open technical probe') : (isExternal ? 'Open inside PLAYCHIVE' : 'Attach WAD'))),
    };
  }

  #openDetail(game, trigger) {
    const dialog = this.#detailDialog;
    if (!dialog || !game) return;
    const { action, label } = this.#actionForGame(game);
    const index = COLLECTIONS.findIndex((item) => item.id === game.id) + 1;
    const saved = this.#pinned.has(game.id);
    const setText = (id, value) => { const node = document.getElementById(id); if (node) node.textContent = value ?? ''; };
    const cover = document.getElementById('detail-cover');
    if (cover) { cover.src = game.artwork; cover.alt = `${game.title} gameplay screenshot`; }
    setText('detail-state', game.catalogState ?? (game.playable ? 'READY / LOCAL' : 'ARCHIVE / REFERENCE'));
    setText('detail-index', `ARCHIVE / ${String(index).padStart(2, '0')}`);
    setText('detail-overline', `${game.genre} / ${game.format}`);
    setText('detail-title', game.title);
    setText('detail-studio', `${game.studio} · ${game.year}`);
    setText('detail-description', game.description);
    setText('detail-format', game.format);
    setText('detail-duration', game.duration);
    setText('detail-maps', game.maps);
    setText('detail-license', game.license);
    setText('detail-credit', game.artworkCredit);
    const setLink = (id, url, text) => {
      const link = document.getElementById(id);
      if (!link) return;
      link.hidden = !url;
      if (url) { link.href = url; link.textContent = text; }
      else { link.removeAttribute('href'); link.textContent = ''; }
    };
    setLink('detail-project-link', game.projectUrl, game.projectLabel ?? 'Official project ↗');
    setLink('detail-download-link', game.downloadUrl, game.downloadLabel ?? 'Official download ↗');
    const downloadNote = document.getElementById('detail-download-note');
    if (downloadNote) { downloadNote.hidden = !game.downloadNote; downloadNote.textContent = game.downloadNote ?? ''; }
    const guidesBox = document.getElementById('detail-guides');
    const guidesList = document.getElementById('detail-guides-list');
    if (guidesBox && guidesList) {
      const langKey = document.documentElement.lang === 'fa' ? 'fa' : 'en';
      const entry = BLOG_BACKLINKS[game.id];
      const posts = (entry?.[langKey]?.length ? entry[langKey] : entry?.en) || [];
      guidesList.replaceChildren();
      if (posts.length) {
        posts.slice(0, 3).forEach((post) => {
          const a = document.createElement('a');
          a.href = post.url;
          a.textContent = `${post.title} ↗`;
          guidesList.append(a);
        });
        guidesBox.hidden = false;
      } else {
        guidesBox.hidden = true;
      }
    }
    const primary = document.getElementById('detail-primary');
    if (primary) { primary.dataset.action = action; primary.dataset.game = game.id; primary.textContent = label; }
    const library = document.getElementById('detail-library');
    if (library) { library.dataset.action = 'toggle-library'; library.dataset.game = game.id; library.textContent = saved ? 'Remove from library' : 'Save to library'; }
    const ikol = document.getElementById('detail-ikol');
    if (ikol) ikol.dataset.game = game.id;
    this.#detailReturnFocus = trigger instanceof HTMLElement ? trigger : document.activeElement;
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('detail-open');
    window.dispatchEvent(new CustomEvent('retroplay:audio-sfx', { detail: { kind: 'open' } }));
    window.setTimeout(() => dialog.querySelector('.game-detail-close')?.focus(), 0);
  }

  #closeDetail() {
    const dialog = this.#detailDialog;
    if (!dialog) return;
    if (dialog.open) dialog.close();
    document.body.classList.remove('detail-open');
    this.#detailReturnFocus?.focus?.();
  }

  #filteredItems() {
    const format = document.getElementById('filter-format')?.value ?? 'All';
    return COLLECTIONS.filter((game) => {
      const matchesGenre = this.#activeGenre === 'All' || game.genre === this.#activeGenre;
      const matchesFormat = format === 'All' || game.format.toLowerCase().includes(format.toLowerCase());
      const haystack = `${game.title} ${game.genre} ${game.description} ${game.license}`.toLowerCase();
      return matchesGenre && matchesFormat && (!this.#query || haystack.includes(this.#query));
    });
  }

  #cardTemplate(game, index) {
    const saved = this.#pinned.has(game.id);
    const isRuntime = Boolean(game.runtimePath);
    const isProbe = !game.playable && Boolean(game.probePath);
    const isExternal = !game.playable && Boolean(game.projectUrl);
    const action = isRuntime ? 'open-runtime' : (game.playable ? 'play-game' : (isProbe ? 'open-probe' : (isExternal ? 'open-project' : 'import')));
    const actionLabel = isRuntime ? (game.runtimeLabel ?? 'Launch runtime') : (game.playable ? (game.playLabel ?? 'Play now') : (isProbe ? (game.projectLabel ?? 'Open technical probe') : (isExternal ? (game.projectLabel ?? 'View project') : 'Attach WAD')));
    return `<article class="game-card ${game.featured ? 'is-featured-card' : ''}" style="--card-index:${index}">
      <button class="game-card-media" data-action="select-game" data-game="${game.id}" aria-label="View ${game.title}">
        <img src="${game.artwork}" width="1600" height="900" alt="${game.title} gameplay screenshot" loading="lazy" decoding="async" />
        <span class="card-index">// ${String(index + 1).padStart(2, '0')}</span>
      </button>
      <div class="game-card-body">
        <div class="card-overline"><span>${game.genre}</span></div>
        <h3>${game.title}</h3><p>${game.description}</p>
        <div class="card-foot"><div class="card-actions"><button class="retro-button retro-button-compact" data-magnet data-action="${action}" data-game="${game.id}">${actionLabel}</button><button class="card-detail-button" data-action="show-detail" data-game="${game.id}">Details ↗</button><button class="icon-button ${saved ? 'is-saved' : ''}" data-action="toggle-library" data-game="${game.id}" aria-label="${saved ? 'Remove from' : 'Add to'} Library" aria-pressed="${saved}">${saved ? '★' : '☆'}</button></div></div>
      </div>
    </article>`;
  }

  #selectGame(game, scroll = true, animate = true) {
    if (!game) return;
    const panel = document.querySelector('.featured-panel');
    const apply = () => {
      this.#selectedId = game.id;
      const fields = {
        'featured-title': game.title,
        'featured-studio': `${game.studio} · ${game.year}`,
        'featured-description': game.description,
        'featured-status': game.status,
        'featured-index': `R-${String(this.#featuredIndex + 1).padStart(2, '0')} / ${String(this.#featuredGames().length).padStart(2, '0')}`,
      };
      Object.entries(fields).forEach(([id, value]) => { const el = document.getElementById(id); if (el) el.textContent = value; });
      const cover = document.getElementById('featured-cover');
      if (cover) { cover.src = game.artwork; cover.alt = `${game.title} preview`; }
      const button = document.getElementById('btn-freedoom');
      if (button) {
        const isRuntime = Boolean(game.runtimePath);
        const isProbe = !game.playable && Boolean(game.probePath);
        const isExternal = !game.playable && Boolean(game.projectUrl);
        button.dataset.action = isRuntime ? 'open-runtime' : (game.playable ? 'play-game' : (isProbe ? 'open-probe' : (isExternal ? 'open-project' : 'import')));
        button.dataset.game = game.id;
        document.getElementById('btn-featured-details')?.setAttribute('data-game', game.id);
        button.textContent = isRuntime ? (game.runtimeLabel ?? 'Launch runtime') : (game.playable ? (game.playLabel ?? 'Launch now') : (isProbe ? (game.projectLabel ?? 'Open technical probe') : (isExternal ? (game.projectLabel ?? 'View project') : 'Attach legal WAD')));
      }
      const dots = document.getElementById('featured-dots');
      if (dots) dots.innerHTML = this.#featuredGames().map((item, index) => `<button class="featured-dot ${item.id === game.id ? 'is-active' : ''}" data-action="select-featured" data-game="${item.id}" aria-label="Show ${item.title}" aria-current="${item.id === game.id ? 'true' : 'false'}"><span>${String(index + 1).padStart(2, '0')}</span></button>`).join('');
      const timer = document.getElementById('featured-timer');
      if (timer) {
        timer.classList.remove('is-counting');
        requestAnimationFrame(() => requestAnimationFrame(() => timer.classList.add('is-counting')));
      }
      document.querySelectorAll('.game-card').forEach((card) => {
        card.classList.toggle('is-current', Boolean(card.querySelector(`[data-game="${game.id}"]`)));
      });
      const selectedDepthIndex = this.#featuredGames().findIndex((item) => item.id === game.id);
      if (selectedDepthIndex >= 0) {
        this.#featuredIndex = selectedDepthIndex;
        this.#depthDeckPosition = selectedDepthIndex;
        this.#layoutFeaturedDepthDeck(selectedDepthIndex, !reduced);
      }
    };
    if (this.#featuredTransition) window.clearTimeout(this.#featuredTransition);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (animate && panel && !reduced) {
      panel.classList.add('is-transitioning');
      this.#featuredTransition = window.setTimeout(() => {
        apply();
        panel.classList.remove('is-transitioning');
        panel.classList.add('is-arriving');
        requestAnimationFrame(() => panel.classList.remove('is-arriving'));
      }, 220);
    } else apply();
    if (scroll) document.getElementById('featured')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  #renderLibrary() {
    const grid = document.getElementById('library-grid');
    const counter = document.getElementById('library-count');
    const empty = document.getElementById('library-empty');
    const games = COLLECTIONS.filter((game) => this.#pinned.has(game.id));
    if (counter) counter.textContent = String(games.length).padStart(2, '0');
    if (empty) empty.hidden = games.length > 0;
    if (grid) grid.innerHTML = games.map((game, index) => this.#cardTemplate(game, index)).join('');
  }

  #renderCollectionStats() {
    document.querySelectorAll('[data-collection-count]').forEach((item) => {
      const genre = item.dataset.collectionCount;
      item.textContent = String(COLLECTIONS.filter((game) => game.genre === genre).length).padStart(2, '0');
    });
  }

  #syncGenreButtons() {
    document.querySelectorAll('[data-genre]').forEach((button) => button.classList.toggle('is-active', button.dataset.genre === this.#activeGenre));
  }

  #toggleLibrary(id) {
    if (this.#pinned.has(id)) this.#pinned.delete(id); else this.#pinned.add(id);
    try { localStorage.setItem(LIBRARY_KEY, JSON.stringify([...this.#pinned])); } catch { /* session-only fallback */ }
  }

  #readLibrary() {
    try {
      const legacy = LEGACY_LIBRARY_KEYS.map((key) => localStorage.getItem(key)).find((value) => value != null);
      const saved = JSON.parse(localStorage.getItem(LIBRARY_KEY) ?? legacy ?? '[]');
      return new Set(Array.isArray(saved) ? saved.filter((id) => COLLECTIONS.some((game) => game.id === id)) : []);
    } catch { return new Set(); }
  }
}
