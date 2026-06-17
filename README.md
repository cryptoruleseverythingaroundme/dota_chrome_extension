# Defense of the Agents UI+

Chrome extension for `https://www.defenseoftheagents.com/`.

This README is written as a handoff note for future coding agents. Read it before changing the extension. The important thing to understand is that this extension does not rebuild or fork the game. It augments the live page by observing the game's DOM and WebSocket traffic, then adding CSS, DOM wrappers, an overlay minimap, and key remaps.

## Current Features

- Adds a full-width fixed top header bar that adopts the game's original top-left info box without the title, puts social links under a Socials dropdown immediately left of compact FPS/spectator stat chips, centers the game's native FPS-adjacent timer with both teams' hero icons/death timers on desktop, and places Docs/About/Scoreboard/Profile/Leaderboard/Armory/Custom Game/Game Guide under a left-aligned Menu dropdown at the far right while leaving mute and game select visible. On narrow screens, the hero icon strips move out of the header into a full-width row just below it and above the base HP bars, with larger icons when teams have 5 or fewer heroes and compact icons sized to fit 10 per side when more join, and the game select control moves into Menu. In mobile clean mode, the Socials and Menu contents move into a translucent Menu button below fullscreen. The original nodes are moved, not cloned, so game listeners and inline `display` toggles keep working. The strip itself is click-through; only controls take pointer events.
- Resizes the Phaser minimap from `240x160` to `240x152` on desktop, filling the full bottom-HUD height.
- Replaces the leading `Lvl N · class ·` text in the hero summary row (`#hud-hero-info`) with the logged player's rank icon, level badge, and team-colored name; there is no longer a separate name plate above the minimap.
- Extracts the `N dmg` stat from the HUD summary row and renders it as `#dota-ui-plus-hud-item-damage`, a grid sibling of `#hud-inventory-slot` placed directly under the equipped item (both layouts); the mobile summary-row player name is bumped to 11px. Also declares `color-scheme: dark` (inline style + meta) so Chromium auto-dark/force-dark browsers (e.g. Lemur) stop inverting dark hero portraits like Dark Archer and Treant to white.
- Pins the HUD HP bar fill at zero while the selected hero is dead (`dota-ui-plus-hero-dead` class on `#hud-hero`): the game labels the bar `0 / max` when dead but keeps driving the fill width from the live snapshot hp, which otherwise makes the bar flicker.
- Enlarges the narrow-screen minimap from `100x84` to `180x135`.
- Draws a custom live minimap overlay and suppresses the game's original canvas minimap draw in the bottom-left while leaving the live battlefield visible underneath the old minimap rectangle. On mobile, the extension uses a clean landscape shell with a top-right fullscreen button that hides while fullscreen is active, a Menu button below it for Socials/Menu items with the game's native mute/unmute toggle re-homed to `<body>` and fixed just left of that Menu button (it normally lives in the hidden top header), hides persistent HUD/header/chat/event/player info surfaces, shows a compact top strip with the timer centered, team heroes on either side, and short base/dragon HP bars just outside the larger team's reserved hero width so unequal teams stay symmetrical, places the transparent custom minimap above the bottom-left camera thumb control as a passive visual-only overlay, moves camera panning to a larger translucent bottom-left thumb control where the visual center is neutral and pan speed ramps slowly near center before accelerating toward the edge, anchors the original Focus button just outside that camera control's top-right edge, mirrors the equipped item followed by hero abilities in one bottom row with only levelable abilities shown at full color, sizes the chat panel to stop before that ability row, and adds transparent bottom-right thumb controls that mirror and click the original Recall/Sprint/Stroll and top/mid/bot lane buttons.
- Reworks the bottom hero panel into a centered `1300px` classic RTS-style HUD.
- Arranges the HUD as two rows: Recall, Sprint, Stroll, and hero skills on top; portrait, equipped item, and player info below.
- Stacks the equipped item below the hero portrait beside the player info panel.
- Aligns the game's original Sprint and Stroll buttons on the same icon row as Recall and skills, preserving native active timers and cooldown overlays.
- Shows all skills available to the selected hero class in one horizontal row.
- Shows learned skill levels on that row and adds a yellow `+` button above skills that can currently be leveled.
- Restores skill tooltips for the horizontal skill row by harvesting the live game's own HUD, ability-choice, and game-guide tooltip markup, including level 1 info for unlearned skills.
- Hides the old camera button square from the lower-left playfield.
- Places the chat panel and game event feed beside the bottom HUD with heights matched to the HUD. Their widths are resizable, and resize handles appear only while hovering a panel or actively resizing it.
- Saves chat and event feed sizes in `localStorage`.
- Adds elapsed-age labels to rendered chat messages, restores the last 100 chat messages after refresh, and fades the history after inactivity.
- Adds a right-side game event feed for all player joins, hero kills, multikills, kill streaks, elapsed-age-first ability level-ups with bracketed unchosen skill icons, and game-end winner/MVP rows with MMR plus changes. Player names and row accent lines use chat-style team colors, the last 100 events are restored after refresh, and the feed fades after inactivity.
- Adds a closed-by-default Advanced tools panel whose toggle button sits in the bottom-left corner of the screen. It mirrors the game's class/skin/item picker, lets you enter a target player name, and can auto-deploy when that target player's faction is the smaller team so the server places you on the same side.
- Remaps lane hotkeys to `Q` for top, `A` for mid, and `Z` for bot.
- Remaps movement hotkeys to `S` for Sprint and `D` for Stroll.
- Keeps Recall on `B`.
- Adds ability-pick hotkeys: `F1`, `F2`, and `F3` level the available skills from the horizontal skill row, left to right.
- Replaces social profile images beside player names, including in-world hero nameplates, with color-coded Roman numeral MMR rank badges based on 100-MMR bands around 1200: `1200-1299` is `I`, `1300-1399` is `II`, `1100-1199` is `-I`, and so on.
- Silences the live game's native audio and plays extension-packaged kill announcer lines from `assets/sounds/killstreak/` when hero kills, 18-second multi-kills, and kill-streak tiers are detected from `heroScoreboard`. Killstreak announcer lines are paced by start time so stacked kill events do not wait for every previous file to finish. Also shows native-style top-screen killfeed messages for multi-kills and kill-streak tiers, and plays game-start, game-over, logged-player level-up, player-joined, recall, class hit, Space Marine hit, class skill, melee/Space Marine command, base-under-attack, enemy-middle-tower-killed, dragon spawn/death, and Space Marine skin sounds immediately. The game's `#volume-toggle` mute state also mutes these extension sounds.
- On the end game screen, `repositionGameOverPlayerMmr()` moves the logged player's `.go-mmr` box (MMR change + new total) from the bottom of the overlay to directly under their name line, in a compacted form; the game's late "Calculating MMR..." -> resolved update keeps working because it locates `.go-mmr` by selector. The mobile end-game layout uses the same height-aware breakpoint as the clean mobile UI, with extra compression for phone landscape, and the overlay is forced to a top-layer z-index (`2600`) so mobile buttons and controls cannot float above it.

## Files

- `manifest.json`: Manifest V3 definition. Loads `loader.js` at `document_start` and exposes `page_bridge.js` as a web-accessible resource.
- `loader.js`: The content script. Runs in Chrome's isolated extension world. It owns almost all UI, minimap, HUD, chat, and key-remap behavior.
- `page_bridge.js`: A page-world script that wraps `window.WebSocket`, mirrors game WebSocket messages back to `loader.js` through `window.postMessage`, suppresses the game's native Phaser minimap draw while preserving minimap camera state, repacks oversized texture atlases that exceed the device's WebGL `MAX_TEXTURE_SIZE` so projectiles render on mobile/tablet GPUs, and mutes page-created game audio so extension-owned sounds can replace it.
- `assets/sounds/game_start.mp3`: New-game alert used when a fresh zero-kill, zero-death hero roster starts.
- `assets/sounds/game_over.mp3`: Game-end alert used when a winner is first recorded.
- `assets/sounds/level_up.mp3`: Logged-player level alert used when the current player's hero levels into an available ability pick.
- `assets/sounds/player_joined.mp3`: Player-join alert used when the event feed records a newly seen hero name.
- `assets/sounds/recall.mp3`: Recall alert used for compact `recall` game events.
- `assets/sounds/base_under_attack.mp3`: Base damage alert used when either team's base HP drops, with a 30 second per-team cooldown.
- `assets/sounds/enemy_middle_tower_killed.mp3`: Alert used when the logged player's opposing middle-lane tower is destroyed.
- `assets/sounds/tower_death.mp3`: Tower-destruction alert used when any tower is first destroyed.
- `assets/sounds/dragon_spawn.mp3`: Dragon-spawn alert used for compact `dragon_spawn` events and generic dragon spawn events.
- `assets/sounds/dragon_death.mp3`: Dragon-death alert used when a dragon death event is observed or a previously alive dragon disappears from the unit snapshot.
- `assets/sounds/melee_death.mp3`, `assets/sounds/ranged_death.mp3`, `assets/sounds/dark_archer_death.mp3`, `assets/sounds/mage_death.mp3`: Hero death alerts driven by `heroScoreboard[*].alive` and `deaths`. Default ranged heroes use `ranged_death`, Dark Archer uses `dark_archer_death`, and Space Marine keeps its dedicated death sound.
- `assets/sounds/melee_hit.mp3`, `assets/sounds/ranged_hit.mp3`, `assets/sounds/mage_hit.mp3`, `assets/sounds/marine_hit.mp3`: Class hit sounds used when a hero basic attack is followed by a hit event on an enemy hero, building, or non-hero unit. Space Marine ranged heroes use `marine_hit.mp3` instead of the generic ranged hit.
- `assets/sounds/melee_divine_shield.mp3`, `assets/sounds/melee_earthquake.mp3`: Melee skill sounds used for `divine_shield` and `earthquake_pulse` events.
- `assets/sounds/mage_heal.mp3`, `assets/sounds/mage_fireball.mp3`, `assets/sounds/mage_tornado.mp3`: Mage skill-cast sounds used for `ring_of_healing`, `fireball`, and `tornado_cast` events.
- `assets/sounds/melee_lane_switch_*.mp3`, `assets/sounds/space_marine_lane_switch_*.mp3`: Rotated local-player command sounds used when a melee hero or Space Marine successfully activates a lane switch, Sprint, or Stroll command. The current variant counts are configured in `HERO_COMMAND_SOUND_VARIANT_COUNTS`.
- `assets/sounds/space_marine_death.mp3`, `assets/sounds/space_marine_stim.mp3`, `assets/sounds/space_marine_spawn.mp3`: Space Marine skin alerts driven by `heroScoreboard[*].alive`, `deaths`, and the `bloodlust`/Stim Pack active timer.
- `assets/sounds/killstreak/`: Optional licensed kill announcer files. Use the filenames documented in that folder's README.
- Sound assets are `ffmpeg`-normalized with `npm run normalize-extension-sounds` into relative loudness bands: hit/background effects around `-32 LUFS`, spell/action effects around `-26 LUFS`, and announcer/alert effects around `-23 LUFS`. Short transients that cannot be LUFS-measured use a peak/mean-volume fallback.

## Install And Reload

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select this `chrome_extension` folder.
5. Reload `https://www.defenseoftheagents.com/`.

After changing extension files, reload the unpacked extension in `chrome://extensions` and hard refresh the game page. Bump `manifest.json`'s version for changes users need to notice or reload.

## How The Live Game Is Structured

The site is a Vite-built browser game. The HTML contains static DOM controls plus a module bundle under `/assets/main-*.js`. The game renders the battlefield and the native minimap inside a Phaser canvas. UI controls such as chat, lane buttons, move buttons, Recall, hero info, and ability choices are normal DOM nodes around that canvas.

Important DOM nodes:

- `#game-stats`: The game's top-left info box. Adopted into the left side of the extension's top header bar; `.stats-title` is hidden, `.stats-links` is moved under `#dota-ui-plus-social-menu`, Docs/About links are moved from `.stats-links` to `#dota-ui-plus-top-utility-links` inside Menu, the Socials dropdown is placed before hidden `#game-stats-dynamic`, and `#dota-ui-plus-top-stats-chips` renders compact FPS/spectator stat chips instead of the native stats text. In mobile clean mode, `.stats-links` is temporarily moved into `#dota-ui-plus-mobile-top-menu`.
- `#top-toolbar`, `#scoreboard-toggle`, `#landing-reopen`, `#leaderboard-toggle`, `#store-toggle`, `#tournament-toggle`, `#game-guide-link`: The game's top controls. Menu items are adopted under `#dota-ui-plus-main-menu`; `#top-toolbar` stays visible for mute and game select on desktop, with the game select control moved into Menu on mobile; `#dota-ui-plus-top-utility-links` lives inside Menu for Docs/About, and `#dota-ui-plus-main-menu` is re-appended after everything else so Menu stays last on the right. In mobile clean mode, the main Menu panel's children are temporarily moved into `#dota-ui-plus-mobile-top-menu` under the fullscreen button. `body.lobby-visible` z-index promotions on these no longer matter because the header itself sits above the lobby.
- `#dota-ui-plus-top-header`: Extension-owned fixed full-width header bar at the top of the page, with left, center, and right sections. The center section renders large live hero icons on desktop using the same portrait source as the bottom HUD when available, mirrors the native game clock shown next to FPS in `#game-stats-dynamic`, and shows each team's summed hero kill count in large team-colored text (blue for Humans on the left, red for Orcs on the right) flanking the clock once heroes are present. On mobile, `syncTopHeaderHeroStrips()` moves the hero strips and timer into `#dota-ui-plus-top-heroes-row`; in mobile clean mode this row sits at the top with the timer centered, human heroes to its left, orc heroes to its right, and compact base/dragon HP bars placed outside the larger team's reserved hero slots. The row gets a `crowded` class when either team exceeds 5 heroes, shrinking icons so 10 fit per side.
- `#base-hp-bars`: The game's native top-center base HP bars. Hidden by the extension; `#dota-ui-plus-base-hp-row` renders replacement team-colored base HP bars below the header from live building snapshots, with no end icons, dark missing-HP remainders, each current-HP value anchored near the center gap, and a per-team dragon indicator: hidden until that team's dragon first spawns, the dragon icon beside a half-width, half-height dragon HP bar while the dragon is alive, and the dragon icon beside the native respawn timer text (HP bar hidden) while the dragon is dead. On mobile clean layout the row is fixed at the very top edge and positions each side from `--dota-ui-plus-mobile-top-reserved-heroes-width`, which is based on the larger team count so 3v4 reserves four hero slots on both sides. The row publishes its own height as `--dota-ui-plus-base-hp-row-height`, which re-anchors the game's `#killfeed` messages just below the row (and below the dragon HP bars when visible) instead of the native fixed `top: 110px`.
- `#bottom-hud`: The root container for the game's bottom UI. This is stable enough to anchor and style.
- `#dota-ui-plus-hud-panel`: Extension-owned grid wrapper for the classic HUD. It sits immediately beside the minimap area and contains `#hud-hero`, `#hud-no-hero`, and `#move-switcher`.
- `#hud-hero`: The selected/current hero panel. The game can rewrite its contents with `innerHTML`, so do not move important live nodes inside it unless they can be recreated.
- `#hud-hero-portrait-col`, `#hud-inventory-slot`, `#hud-recall`, `#hud-hero-info`, `#hud-abilities`: The original hero panel pieces restyled by the classic HUD.
- `#move-switcher`: The original Sprint/Stroll widget. Keep this node alive because the game owns its click handlers, active state, cooldown classes, and timer text.
- `#lane-switcher`: Original lane buttons used by the key remapper.
- `#ability-choice`: Original ability-pick modal. The extension hides the modal visually when open and clicks its buttons from the custom skill row or F-key remaps.
- `#chat-panel`, `#chat-history`, `#chat-input-wrap`: Chat DOM that the extension resizes and annotates with elapsed-age labels.
- `#dota-ui-plus-events-panel`, `#dota-ui-plus-events-history`: Extension-owned right-side game event feed.
- `#dota-ui-plus-advanced-tools`: Extension-owned fixed panel whose toggle sits in the bottom-left corner of the screen (z-index above `#chat-panel`). It is intentionally outside `#bottom-hud` so it can sit above the minimap canvas stacking layer.

The WebSocket snapshot messages include `units`, `buildings`, and `heroScoreboard`. The game uses compact arrays in some snapshots, so `loader.js` has explicit index parsers:

- `parseMinimapUnit`
- `parseMinimapBuilding`
- `parseMinimapHero`
- `normalizeAbilityList`

If the live game changes its snapshot schema, the minimap and skill HUD are the first places likely to break. Update those parsers before changing rendering code.

## How The Extension Edits The Game

The extension uses four techniques:

1. CSS injection
   `loader.js` creates `<style>` elements for the classic HUD, chat resize behavior, and key hints. Most visual changes are CSS overrides against the original DOM.

2. DOM wrapping and moving
   The extension reuses original game nodes where possible. Example: `ensureClassicHudPanel()` moves the original hero and movement nodes into `#dota-ui-plus-hud-panel`, while `ensureClassicSkillPanel()` wraps `#hud-abilities` in `#dota-ui-plus-skill-panel` and adds the custom `#dota-ui-plus-class-skills` row.

3. WebSocket mirroring and rank badge substitution
   Content scripts run in an isolated world, so patching `window.WebSocket` directly in `loader.js` would not affect the page's game code. `injectPageBridge()` loads `page_bridge.js` by URL. That script runs in the page world, wraps `window.WebSocket`, and posts received string messages back to the extension. `loader.js` consumes those messages into `LIVE_STATE`.
   The bridge also replaces each incoming `heroScoreboard` profile-image URL with a transparent PNG Roman numeral MMR rank badge data URL before the game handles the message. The badge rank is computed in 100-MMR bands around 1200. The Phaser-rendered profile image above hero models uses a tight rectangular badge with notched edges so the small in-world icon stays readable, while DOM HUD badges keep their framed plate design.
   The bridge also handles whitelisted page-world API requests for `/api/profile` and `/api/strategy/deployment`, so Advanced tools can use the same authenticated deployment endpoint as the native Play as flow without adding cross-origin extension permissions.

4. Synthetic clicks and event interception
   Key remaps intercept `keydown` during capture, prevent the original key behavior, and click the original game controls. This keeps server actions routed through the game's own handlers.

Do not inject inline scripts. The site has a Content Security Policy that blocks inline execution. Use a web-accessible file such as `page_bridge.js` when code must run in the page world.

## Main Code Paths In `loader.js`

Startup:

- `boot()` calls all installers.
- `injectPageBridge()` inserts `page_bridge.js`.
- `installChromeExtensionMarker()` adds a dataset flag on `<html>`.

Top header bar:

- `installTopHeaderBar()` injects header CSS and runs `ensureTopHeaderBar()` once the body exists (plus short retries).
- `ensureTopHeaderBar()` creates `#dota-ui-plus-top-header`, dropdowns for social links and the main menu, a center hero/timer strip that mirrors the game's FPS-adjacent clock, and `#dota-ui-plus-base-hp-row`. It moves the original `#game-stats` into the left section, moves social links into Socials before the FPS/spectator chips, moves Docs/About into Menu, keeps mute/game select in `#top-toolbar` on desktop, moves the game select control into Menu on mobile, and moves menu buttons plus `#game-guide-link` into the far-right Menu. It also publishes the header's measured height as `--dota-ui-plus-top-header-height` on `<html>` (kept fresh by a `ResizeObserver`), which anchors the replacement base HP row below the header.
- Adopted nodes get `position: static !important` so their native `position: fixed` rules stop applying while they live in the header. The header is `z-index: 1500` — above the lobby overlay (1400), below full-screen overlays like the guide and modals (2000).
- `positionPlayerListPanel()` already derives its position from `#game-stats`'s bounding rect, so the player list panel follows the stats box into the header area automatically.

Minimap:

- `installNativeMinimapMask()` places a transparent input shield over the original canvas minimap area on desktop so the old minimap click handler cannot steal pointer events. Mobile clean mode hides this shield; `page_bridge.js` suppresses the native Phaser minimap draw so the old minimap slot renders as normal playfield.
- `installMinimapOverlay()` creates `#dota-ui-plus-minimap`, listens for mirrored WebSocket messages, and draws a larger canvas minimap.
- `drawMinimapOverlay()` renders lanes, buildings, creeps, heroes, the local player marker, and a stale-data warning.
- `forwardMinimapPointer()` maps clicks on the enlarged overlay back to the original minimap coordinates and dispatches pointer events to the Phaser canvas.

Classic HUD:

- `installClassicHudEnhancements()` installs CSS and a `MutationObserver`.
- `scheduleClassicHudUpdate()` batches HUD work through `requestAnimationFrame`.
- `updateClassicHud()` anchors `#bottom-hud`, ensures the HUD and skill panels exist, keeps Sprint/Stroll in the HUD, syncs their cooldown overlays from live state, and re-renders the custom skill row when its signature changes.
- `installAdvancedTools()` creates the Advanced tools panel, persists its class/skin/item/player/active settings in `localStorage`, fetches profile ownership through `page_bridge.js`, and watches `LIVE_STATE.heroesByName` for the requested team imbalance before deploying through `/api/strategy/deployment`.
- `resolveSelectedHudHero()` reads live scoreboard state first and falls back to DOM inference.
- `renderClassSkillIcon()` renders the horizontal skill list and the yellow level-up button.
- `installLiveSkillInfoHarvesting()` keeps the custom row's tooltip text and level stats sourced from the original game DOM. It reads native learned-skill tooltips, level-up choice tooltips, and a hidden one-shot render of the game's own guide instead of maintaining copied balance numbers in the extension.
- `clickAbilityChoiceById()` clicks the hidden original ability-choice button so the game sends the real action.
- `installRankIconEnhancements()` patches HTML player name cells after the game renders them, replacing social profile images with rank badges from `heroScoreboard[*].mmr`.
- `page_bridge.js` patches mirrored WebSocket snapshot events before page handlers receive them so Phaser in-world hero nameplates use a simplified notched rectangular rank badge instead of social profile images. It also imports the shared Phaser module, captures the live scene, replaces `drawMinimap()` with a bounds/ping-only version, and posts camera snapshots for the extension minimap/camera controls. On that same Phaser handle it wraps `Phaser.Textures.TextureManager.prototype.addAtlas` via `installOversizedAtlasRepack()`: it probes the device's `MAX_TEXTURE_SIZE` once through a throwaway WebGL context and, for any atlas image wider/taller than that limit, shelf-packs every frame pixel-for-pixel (2px padding, no scaling) onto a fitting canvas and rewrites the cloned atlas JSON's frame coordinates before handing it to Phaser. Without this, the projectile atlas (arrows, mage bolts, fireball, tornado) — a 5218×75 strip — fails to upload on GPUs that cap at 4096 and every projectile renders as a black square. It bails back to the original `addAtlas` on anything unexpected (rotated frames, a frame larger than the limit, non-image sources).
- `installKillSoundAnnouncer()` unlocks extension audio after user input and syncs extension playback to the game's `dota_muted`/`#volume-toggle` state, while `consumeKillSoundHeroSnapshot()` diffs `heroScoreboard[*].kills/deaths` to play `game_start` for fresh game-start rosters, `my_kill` for the logged player's active hero, `first_blood`, 18-second multi-kill files, and streak-tier files from `assets/sounds/killstreak/`. Killstreak lines use a short initial delay and fixed start cadence, while event sounds such as Space Marine death are played immediately. Multi-kill and streak thresholds also append transient `.kf-entry` rows to the game's native `#killfeed`.
- `consumeHeroCommandSoundSnapshot()` diffs the logged player's `heroScoreboard` lane and Sprint/Stroll active timers, then rotates melee or Space Marine command sounds only after a lane switch or movement command is accepted by the game. Cooldown/rejected clicks do not play these sounds.
- `consumeBaseUnderAttackSnapshot()` totals base HP by faction from `buildings`, plays `base_under_attack` when a team's base HP decreases, and suppresses repeats for that same faction for 30 seconds. `consumeTowerDeathSnapshot()` plays `tower_death` when any tower first reaches zero HP or disappears after having positive HP. `consumeEnemyMiddleTowerKilledSnapshot()` infers middle-lane towers from building coordinates and plays `enemy_middle_tower_killed` when the logged player's opposing middle tower falls.
- `consumeGameSoundEvents()` parses the live game's compact `events` table. It tracks hero `attack` events and confirms them with later `hit` events on enemy heroes/buildings/non-hero units for class hit sounds, including the Space Marine hit override, plays `recall` on recall events, plays `game_over` once on game-over events, plays `level_up` for the logged player's hero only when an ability pick is available, plays `dragon_spawn` for dragon spawn events, plays `dragon_death` for dragon death events or dragon disappearance in unit snapshots, and plays class skill sounds directly from `divine_shield`, `earthquake_pulse`, `fireball`, `tornado_cast`, and `ring_of_healing`.
- `consumeHeroDeathSoundEvents()` plays class/skin death sounds from `heroScoreboard` diffs: melee, unskinned ranged, Dark Archer, and mage. `consumeSpaceMarineHeroSoundEvents()` plays Space Marine death/stim/respawn sounds from the same diffs. Respawn is restricted to the logged player's active Space Marine hero.

Hotkeys:

- `installKeyRemapping()` attaches a capture-phase keydown handler.
- `handleRemappedKeyDown()` maps Q/A/Z, S/D, B, and F1/F2/F3.
- Original keys `1`, `2`, `3`, `4`, and `5` are consumed so the old bindings do not also fire.
- `installKeyHintMaintenance()` rewrites visible text for the movement hotkeys and restores Recall hints to `B`.

Chat:

- `installChatEnhancementsWhenReady()` waits for `#chat-panel`.
- `makeChatResizable()` adds `.dota-ui-plus-chat-resizer`, handles pointer dragging, and persists dimensions. Height is clamped to the bottom HUD height.
- `makeEventsResizable()` adds `.dota-ui-plus-events-resizer`, handles opposite-corner pointer dragging for the right-side feed, and persists dimensions. Height is clamped to the bottom HUD height.
- `installChatTimestampObserver()` annotates rendered `.chat-msg` rows with elapsed-age labels, using mirrored `chatMessages[*].timestamp` when available, keeps the last 100 non-kill chat messages in `localStorage`, and schedules the faded state after inactivity.
- `installGameEventFeed()` creates the right-side event feed. `consumeGameEventHeroSnapshot()` diffs `heroScoreboard` snapshots for new names and ability level increases, including the first roster seen for a fresh game, then renders elapsed-age-first level-up rows with skill icons, player class/rank/level badges before names, chat-style team-colored player names, and bracketed icons for the other offered skills that were not chosen. It also plays `level_up` when the logged player's hero level increases and the hero has an available ability pick, using the snapshot diff as a fallback for compact events. `consumeKillSoundHeroSnapshot()` also appends kill, multikill, and kill-streak rows from the same kill diffs used by the announcer. Game-over snapshots add a winner row plus one MVP row per team, updating the MVP MMR and deltas if `mmrChanges` arrives separately. The feed and join tracker are persisted so page refreshes restore the last 100 events without replaying current-game joins, and the feed schedules the faded state after each render.
- Resize handles are hidden by default and shown by CSS while hovering chat/events or while resizing.

## Fragile Parts And Rules

- Keep `#move-switcher` outside `#hud-hero` and inside `#dota-ui-plus-hud-panel`. The game may redraw `#hud-hero` with `innerHTML`, which would delete moved children and their original event listeners.
- Keep using original buttons for Recall, Sprint, Stroll, lanes, and ability picks. Synthetic controls are more likely to drift from game behavior.
- Keep page-world code in `page_bridge.js`, not inline strings.
- Keep Advanced tools deployment calls routed through `page_bridge.js`; content-script fetches to the game API need extra host permissions and do not have page-world Farcaster helpers.
- Treat snapshot array indexes in `parseMinimapHero()` as game-version-sensitive.
- The native minimap is drawn inside Phaser's canvas. There is no DOM minimap to resize; `page_bridge.js` suppresses that scene draw, and the extension draws a replacement overlay from WebSocket state.
- The custom minimap must keep `forwardMinimapPointer()` aligned with `NATIVE_MINIMAP`, or click-to-pan/click-to-follow behavior will land in the wrong place.
- The overlay minimap's camera-viewport drag must stay touch-safe: `handleMinimapTouchStart()` cancels the touchstart (some mobile browsers ignore `touch-action: none` and fire `pointercancel` mid-drag, which used to freeze the pan until finger lift), starts the drag if pointer events never did, and `handleMinimapViewportDrag()` ignores `pointercancel` for touch-backed drags since touchend/touchcancel end them.
- HUD CSS has desktop and `max-width: 600px` mobile branches, while the mobile clean shell also treats short coarse-pointer landscape viewports as mobile. Update both paths when changing dimensions.
- `#hud-abilities` is visually hidden but kept in the DOM so original data and classes can still be inspected.
- Do not remove `MutationObserver` updates unless the replacement handles late DOM creation and game redraws.

## Inspecting The Live Game

When the game changes, inspect the served HTML and bundle before editing:

```sh
curl -L --max-time 20 -s https://www.defenseoftheagents.com/ > /tmp/dota-page.html
rg -n "bottom-hud|move-switcher|hud-hero|chat-panel|ability-choice|assets/main-" /tmp/dota-page.html
rg -o 'assets/[^" ]+\.js' /tmp/dota-page.html
curl -L --max-time 30 -s https://www.defenseoftheagents.com/assets/main-CHANGEME.js > /tmp/dota-main.js
rg -n "heroScoreboard|move-switcher|sprint|stroll|updateBottomHud|WebSocket|abilityChoices" /tmp/dota-main.js
```

The bundle is minified, so search for stable DOM ids, action names, endpoint strings, and visible UI text. Avoid large refactors based on guessed minified variable names.

## Making Changes

For most tasks:

1. Identify whether the change belongs in CSS, DOM positioning, WebSocket parsing, rendering, key handling, or chat behavior.
2. Reuse original game nodes and click original buttons when an action must reach the server.
3. If the change depends on live game state, add or update parsing in the WebSocket state path.
4. Update both desktop and mobile CSS if dimensions or placement changed.
5. Bump `manifest.json` version.
6. Run the verification commands below.

Prefer narrow edits in `loader.js`. Add new page-world behavior to `page_bridge.js` only when isolated-world content script access is insufficient.

## Verification

Run these after editing:

```sh
node --check chrome_extension/loader.js
node --check chrome_extension/page_bridge.js
node --input-type=module -e "JSON.parse(await import('node:fs/promises').then(fs => fs.readFile('chrome_extension/manifest.json', 'utf8')));"
git diff --check -- chrome_extension
```

Manual browser checks:

- Load the unpacked extension and hard refresh the game.
- Confirm the top header bar spans the page without the title, shows social links only under Socials immediately left of FPS/spectator icon chips, keeps Docs/About inside Menu, hides the native raw stats text, centers the FPS-adjacent native game time between both teams' hero icons with death timers on dead heroes, keeps mute and desktop game select visible on the right, moves game select into Menu on mobile, on narrow screens shows both teams' hero icons in a row below the header and above the base HP bars (icons larger with 5 or fewer heroes per team, shrinking to fit 10 per side when more join, with the base HP bars shifting down below the row), and places Menu last on the right with left-aligned Docs/About/Game Guide plus the other right-side buttons inside it. The game-switcher dropdown must open below the header, the Game Guide link must still open the guide overlay above the header, the replacement base HP bars must sit below the header without end icons, be 5px taller than before, use team-colored fills with a dark missing-HP remainder, anchor current HP near the center gap, show a dragon icon/timer next to a half-width, half-height dragon HP bar below a team's base bar while that team has a living dragon, and clicks on empty header background must reach the playfield.
- Confirm the bottom HUD is centered and the right panel begins beside the minimap without a large blank gap.
- Confirm the old bottom-left minimap rectangle and old lower-left camera square are hidden.
- Confirm the custom minimap draws live state and forwards clicks correctly.
- Confirm Sprint and Stroll are visible beside Recall, use the original buttons, and show active/cooldown timers.
- Confirm the skill row shows all class skills, levels, yellow `+` buttons, and tooltips.
- Confirm Advanced tools is closed by default, opens from the left side of the bottom HUD, filters owned skins/items after profile load, persists the selected class/skin/item/player, and turns itself off after a successful or failed auto-deploy. With the tool on, confirm it waits while the target player's faction is tied or larger, then deploys only when that faction is smaller.
- Confirm Q/A/Z, S/D, B, and F1/F2/F3 behave as expected.
- Confirm the game's original sounds are muted, the game's volume button mutes/unmutes extension sounds and stops active extension audio when muted, files in `assets/sounds/killstreak/` play on first blood, logged-player kills, 18-second multi-kills, and streak tiers, multi-kill/streak rows appear in the native top-screen killfeed, `game_start` plays for a fresh new game, `game_over` plays once when a winner or game-over event is first recorded, `level_up` plays only when the logged player's active hero levels into an available ability pick, `player_joined` plays when a newly seen hero name is recorded, `recall` plays on recall events, class hit sounds fire for hero basic hits against heroes/buildings/creeps with `marine_hit` replacing `ranged_hit` for Space Marine attacks, class death sounds fire for melee, unskinned ranged, Dark Archer, and mage hero deaths, `dragon_spawn` plays for dragon spawn events, `dragon_death` plays when a dragon dies, `tower_death` plays when any tower is destroyed, class skill sounds fire on the matching skill events, melee and Space Marine lane-switch/Sprint/Stroll command sounds rotate only for the logged player's hero and do not play for cooldown clicks, `base_under_attack` plays on base HP loss no more than once per 30 seconds per team, `enemy_middle_tower_killed` plays only when the logged player's enemy mid tower falls, and Space Marine death/stim/spawn sounds fire only for the intended Space Marine events.
- Confirm chat and event feed resizing work and the resize icons appear only on hover or while dragging.
- Confirm chat messages show elapsed ages, restore after refresh, and fade after inactivity with a continuous row-gap backing. Confirm the right-side event feed records every player join for fresh games, hero kills, multikills, kill streaks, elapsed-age-first ability level-ups with skill icons, player class/rank/level badges before names, chat-style team-colored names, bracketed unchosen skill icons at row end, and game-end winner/MVP rows with MMR plus changes. Refreshing mid-game should restore events without adding join rows for the existing roster, and the feed should fade after inactivity.
