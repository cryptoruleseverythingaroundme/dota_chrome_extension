(function () {
  "use strict";

  const EXTENSION_NAME = "DOTA UI+";
  const TARGET_HOSTS = new Set(["www.defenseoftheagents.com", "defenseoftheagents.com"]);
  const MOBILE_LAYOUT_MEDIA = "(max-width: 600px), ((max-height: 600px) and (pointer: coarse))";
  const NATIVE_MOBILE_MINIMAP_MEDIA = "(max-width: 600px)";
  const BOTTOM_HUD_DESKTOP_HEIGHT = 152;
  const BOTTOM_HUD_MOBILE_HEIGHT = 118;
  const MOBILE_MINIMAP_WIDTH = 180;
  const MOBILE_MINIMAP_HEIGHT = 135;
  const MOBILE_CAMERA_JOYSTICK_SIZE = 180;
  const MOBILE_CAMERA_JOYSTICK_KNOB_SIZE = 64;
  const MOBILE_CAMERA_JOYSTICK_MIN_DEADZONE = 0.06;
  const MOBILE_CAMERA_JOYSTICK_RESPONSE_EXPONENT = 2.35;
  const MOBILE_CAMERA_JOYSTICK_BASE_SPEED = 1040;
  const MOBILE_CAMERA_PINCH_MIN_DISTANCE = 32;
  const MOBILE_CAMERA_PINCH_MAX_FRAME_MULTIPLIER = 1.12;
  const MOBILE_AUTO_CAMERA_ZOOM = 0.65;
  const MOBILE_AUTO_CAMERA_ZOOM_TOLERANCE = 0.01;
  const MOBILE_AUTO_CAMERA_ZOOM_RETRY_MS = 120;

  const MINIMAP = {
    desktopWidth: 240,
    desktopHeight: BOTTOM_HUD_DESKTOP_HEIGHT,
    mobileWidth: MOBILE_MINIMAP_WIDTH,
    mobileHeight: MOBILE_MINIMAP_HEIGHT
  };

  const HUD_LAYOUT = {
    desktopWidth: 723,
    desktopHeight: BOTTOM_HUD_DESKTOP_HEIGHT,
    desktopIconRowHeight: 52,
    desktopSidePanelWidth: 470,
    mobileHeight: BOTTOM_HUD_MOBILE_HEIGHT,
    mobileIconRowHeight: 38,
    desktopViewportGutter: 16,
    minimapInset: 8
  };

  const NATIVE_MINIMAP = {
    desktopWidth: 240,
    desktopHeight: 160,
    desktopLeft: 10,
    desktopBottom: 5,
    mobileWidth: 100,
    mobileHeight: 84,
    mobileLeft: 0,
    mobileBottom: 3,
    borderBleed: 16
  };

  const LANE_KEYS = {
    q: "top",
    a: "mid",
    z: "bot"
  };

  const MOVE_KEYS = {
    s: "sprint",
    d: "stroll"
  };
  const KEY_HINT_REPLACEMENTS = [
    ["Recall [Space]", "Recall [B]"],
    ["Sprint [4]", "Sprint [S]"],
    ["Sprint [W]", "Sprint [S]"],
    ["Stroll [5]", "Stroll [D]"],
    ["Stroll [E]", "Stroll [D]"],
    ["Use Space to recall", "Use B to recall"],
    ["Space to recall", "B to recall"]
  ];

  const MOVE_COOLDOWN_MS = 25000;
  const RECALL_COOLDOWN_MS = 120000;
  const YERBA_ABILITY_HASTE = 10;
  const LIVE_HUD_UPDATE_MIN_INTERVAL_MS = 250;
  const ADVANCED_TOOLS_STORAGE_KEY = "dota_ui_plus_advanced_tools_v1";
  const ADVANCED_TOOLS_API_TIMEOUT_MS = 15000;

  const ADVANCED_TOOL_CLASSES = [
    { id: "melee", label: "Melee", icon: "/assets/icon_human_melee.jpg" },
    { id: "ranged", label: "Ranged", icon: "/assets/icon_human_ranged.jpg" },
    { id: "mage", label: "Mage", icon: "/assets/icon_human_mage.jpg" }
  ];

  const ADVANCED_TOOL_SKINS = {
    melee: [
      { id: null, label: "Default", icon: "/assets/icon_human_melee.jpg", ownsKey: null },
      { id: "classic", label: "Classic", icon: "/assets/ability_icons/defensive_aura.jpg", ownsKey: null },
      { id: "treant", label: "Treant", icon: "/assets/nfts/treant.png", ownsKey: "has_treant" }
    ],
    ranged: [
      { id: null, label: "Default", icon: "/assets/icon_human_ranged.jpg", ownsKey: null },
      { id: "space_marine", label: "Space Marine", icon: "/assets/marine_armory_icon.webp", ownsKey: "has_space_marine" },
      { id: "dark_archer", label: "Dark Archer", icon: "/assets/dark_archer_icon.jpg", ownsKey: "has_dark_archer" }
    ],
    mage: [
      { id: null, label: "Default", icon: "/assets/icon_human_mage.jpg", ownsKey: null },
      { id: "pixagreen_mage", label: "Farcaster Mage", icon: "/assets/pixagreen_mage_icon.jpg", ownsKey: "has_pixagreen_mage" }
    ]
  };

  const ADVANCED_TOOL_ITEMS = [
    { id: "ring_of_regen", label: "Ring of Regen", icon: "/assets/ring_of_regen.png", ownsKey: "has_ring_of_regen" },
    { id: "rat_skull_necklace", label: "Rat Skull", icon: "/assets/rat_skull_necklace.png", ownsKey: "has_rat_skull_necklace" },
    { id: "heavy_morning_star", label: "Morning Star", icon: "/assets/heavy_morning_star.png", ownsKey: "has_heavy_morning_star" },
    { id: "yerba_berserker_mate", label: "Yerba Mate", icon: "/assets/yerba_berserker_mate.png", ownsKey: "has_yerba_mate" },
    { id: "blink_dagger", label: "Blink Dagger", icon: "/assets/blink_dagger.png", ownsKey: "has_blink_dagger" }
  ];
  const HERO_PORTRAIT_SKIN_ICONS = {
    space_marine: {
      archer: "/assets/space_marine_icon.jpg",
      troll: "/assets/space_marine_icon.jpg"
    },
    pixagreen_mage: {
      mage: "/assets/pixagreen_mage_icon.jpg",
      ogre: "/assets/pixagreen_mage_icon.jpg"
    },
    dark_archer: {
      archer: "/assets/dark_archer_icon.jpg",
      troll: "/assets/dark_archer_icon.jpg"
    },
    treant: {
      footman: "/assets/nfts/treant.png",
      grunt: "/assets/nfts/treant.png"
    }
  };
  const HERO_CLASS_UNIT_TYPES_BY_FACTION = {
    human: {
      melee: "footman",
      ranged: "archer",
      mage: "mage"
    },
    orc: {
      melee: "grunt",
      ranged: "troll",
      mage: "ogre"
    }
  };
  const CLASSIC_HERO_PORTRAIT_ICONS_BY_FACTION = {
    human: "/assets/footman_skin.png",
    orc: "/assets/grunt_skin.png"
  };

  const LIVE_STATE = {
    units: [],
    buildings: [],
    heroesByName: new Map(),
    lastMessageAt: 0,
    minimapCamera: null
  };
  const TOP_HEADER = {
    structureUpdateRequested: false,
    liveUpdateRequested: false,
    heroSignature: "",
    heroJoinOrderByName: new Map(),
    nextHeroJoinOrder: 0,
    baseSignature: "",
    teamKillsSignature: "",
    dragonSpawnSeenFactions: new Set(),
    nativeClockText: "",
    nativeClockSeconds: null
  };

  const GAME_EVENT_FEED = {
    initialized: false,
    seenHeroNames: new Set(),
    previousHeroesByName: new Map(),
    entries: [],
    awaitingNewGameJoinReset: false,
    gameEndedAt: 0,
    endedRosterSignature: ""
  };

  const KILL_ANNOUNCER = {
    initialized: false,
    previousHeroesByName: new Map(),
    streaksByName: new Map(),
    multiKillsByName: new Map(),
    previousBaseHpByFaction: new Map(),
    previousTowerHpByKey: new Map(),
    previousMiddleTowerHpByKey: new Map(),
    lastBaseAttackSoundAtByFaction: new Map(),
    lastDragonDeathSoundAtByUnitId: new Map(),
    pendingBasicHeroAttacks: [],
    totalKills: 0,
    awaitingGameStart: false,
    unlocked: false,
    queue: [],
    playing: false,
    queueTimer: null,
    lastQueueStartAt: 0,
    currentAudio: null,
    currentStop: null,
    activeAudios: new Set(),
    activeStops: new Set(),
    commandSoundIndexes: new Map(),
    previousCommandHero: null,
    lastGameOverSoundSignature: "",
    lastGameOverSoundRosterSignature: "",
    lastGameOverSoundAt: 0,
    lastLevelUpSoundHeroName: "",
    lastLevelUpSoundAt: 0,
    muted: false,
    missingSoundKeys: new Set()
  };

  const ADVANCED_TOOLS = {
    initialized: false,
    open: false,
    active: false,
    heroClass: "melee",
    skin: null,
    item: null,
    targetName: "",
    status: "Off",
    statusTone: "idle",
    profile: null,
    profileLoaded: false,
    profileLoading: false,
    apiRequests: new Map(),
    joinInFlight: false
  };

  const PERSISTED_CHAT_MESSAGES = [];
  const CHAT_MESSAGE_TIMESTAMPS = [];
  const PERSISTED_CHAT_STORAGE_KEY = "dota_ui_plus_chat_messages_v1";
  const PERSISTED_GAME_EVENT_FEED_STORAGE_KEY = "dota_ui_plus_game_event_feed_v1";
  const PERSISTED_GAME_EVENT_JOIN_STATE_STORAGE_KEY = "dota_ui_plus_game_event_join_state_v1";
  const PERSISTED_MESSAGE_MAX_ENTRIES = 100;
  const GAME_EVENT_FEED_MAX_ENTRIES = 100;
  const CHAT_MESSAGE_TIMESTAMP_MAX_ENTRIES = 100;
  const GAME_EVENT_JOIN_STATE_MAX_AGE_MS = 6 * 60 * 60 * 1000;
  const GAME_EVENT_JOIN_STATE_PERSIST_MIN_INTERVAL_MS = 5000;
  const RELATIVE_TIMESTAMP_REFRESH_MS = 1000;
  const RELATIVE_TIMESTAMP_SELECTOR = ".dota-ui-plus-chat-time, .dota-ui-plus-event-time";
  const MINIMAP_DRAW_MIN_INTERVAL_MS = 50;
  const COMPACT_GAME_OVER_EVENT_TYPE = 4;
  const GAME_AUDIO_MUTED_STORAGE_KEY = "dota_muted";
  const SHARED_SOUND_PATH = "assets/sounds";
  const KILL_ANNOUNCER_SOUND_PATH = "assets/sounds/killstreak";
  const KILL_ANNOUNCER_SOUND_EXTENSIONS = ["mp3", "ogg", "wav"];
  const KILL_ANNOUNCER_VOLUME = 0.9;
  const KILL_ANNOUNCER_QUEUE_MAX = 6;
  const KILL_ANNOUNCER_QUEUE_START_DELAY_MS = 350;
  const KILL_ANNOUNCER_QUEUE_STEP_MS = 950;
  const KILL_ANNOUNCER_MULTI_KILL_WINDOW_MS = 18000;
  const GAME_OVER_SOUND_DEDUP_WINDOW_MS = 120000;
  const LEVEL_UP_SOUND_DEDUP_WINDOW_MS = 2500;
  const DRAGON_DEATH_SOUND_DEDUP_WINDOW_MS = 15000;
  const GAME_START_SOUND_KEY = "game_start";
  const GAME_OVER_SOUND_KEY = "game_over";
  const LEVEL_UP_SOUND_KEY = "level_up";
  const PLAYER_JOINED_SOUND_KEY = "player_joined";
  const RECALL_SOUND_KEY = "recall";
  const BASE_UNDER_ATTACK_SOUND_KEY = "base_under_attack";
  const ENEMY_MIDDLE_TOWER_KILLED_SOUND_KEY = "enemy_middle_tower_killed";
  const TOWER_DEATH_SOUND_KEY = "tower_death";
  const BASE_UNDER_ATTACK_COOLDOWN_MS = 30000;
  const MELEE_DEATH_SOUND_KEY = "melee_death";
  const RANGED_DEATH_SOUND_KEY = "ranged_death";
  const DARK_ARCHER_DEATH_SOUND_KEY = "dark_archer_death";
  const MAGE_DEATH_SOUND_KEY = "mage_death";
  const DRAGON_SPAWN_SOUND_KEY = "dragon_spawn";
  const DRAGON_DEATH_SOUND_KEY = "dragon_death";
  const SPACE_MARINE_DEATH_SOUND_KEY = "space_marine_death";
  const SPACE_MARINE_STIM_SOUND_KEY = "space_marine_stim";
  const SPACE_MARINE_SPAWN_SOUND_KEY = "space_marine_spawn";
  const SPACE_MARINE_HIT_SOUND_KEY = "marine_hit";
  const HERO_COMMAND_SOUND_VARIANT_COUNTS = {
    melee: 4,
    space_marine: 4
  };
  const HERO_COMMAND_SOUND_KEYS_BY_PROFILE = {
    melee: numberedSoundKeys("melee_lane_switch", HERO_COMMAND_SOUND_VARIANT_COUNTS.melee),
    space_marine: numberedSoundKeys("space_marine_lane_switch", HERO_COMMAND_SOUND_VARIANT_COUNTS.space_marine)
  };
  const HERO_COMMAND_SOUND_KEYS = [
    ...HERO_COMMAND_SOUND_KEYS_BY_PROFILE.melee,
    ...HERO_COMMAND_SOUND_KEYS_BY_PROFILE.space_marine
  ];
  const BASIC_HIT_SOUND_BY_CLASS = {
    melee: "melee_hit",
    ranged: "ranged_hit",
    mage: "mage_hit"
  };
  const MAGE_SKILL_SOUND_BY_EVENT_TYPE = {
    fireball: "mage_fireball",
    tornado_cast: "mage_tornado",
    ring_of_healing: "mage_heal"
  };
  const MELEE_SKILL_SOUND_BY_EVENT_TYPE = {
    divine_shield: "melee_divine_shield",
    earthquake_pulse: "melee_earthquake"
  };
  const SHARED_SOUND_KEYS = new Set([
    GAME_START_SOUND_KEY,
    GAME_OVER_SOUND_KEY,
    LEVEL_UP_SOUND_KEY,
    PLAYER_JOINED_SOUND_KEY,
    RECALL_SOUND_KEY,
    BASE_UNDER_ATTACK_SOUND_KEY,
    ENEMY_MIDDLE_TOWER_KILLED_SOUND_KEY,
    TOWER_DEATH_SOUND_KEY,
    MELEE_DEATH_SOUND_KEY,
    RANGED_DEATH_SOUND_KEY,
    DARK_ARCHER_DEATH_SOUND_KEY,
    MAGE_DEATH_SOUND_KEY,
    DRAGON_SPAWN_SOUND_KEY,
    DRAGON_DEATH_SOUND_KEY,
    SPACE_MARINE_DEATH_SOUND_KEY,
    SPACE_MARINE_STIM_SOUND_KEY,
    SPACE_MARINE_SPAWN_SOUND_KEY,
    SPACE_MARINE_HIT_SOUND_KEY,
    ...HERO_COMMAND_SOUND_KEYS,
    ...Object.values(BASIC_HIT_SOUND_BY_CLASS),
    ...Object.values(MAGE_SKILL_SOUND_BY_EVENT_TYPE),
    ...Object.values(MELEE_SKILL_SOUND_BY_EVENT_TYPE)
  ]);
  const KILL_ANNOUNCER_STREAK_SOUNDS = {
    3: "killing-spree",
    4: "dominating",
    5: "mega_kill",
    6: "unstoppable",
    7: "wicked_sick",
    8: "monster_kill",
    9: "godlike"
  };
  const KILL_ANNOUNCER_STREAK_LABELS = {
    3: "Killing Spree",
    4: "Dominating",
    5: "Mega-Kill",
    6: "Unstoppable",
    7: "Wicked Sick",
    8: "Monster Kill",
    9: "Godlike"
  };
  const KILL_ANNOUNCER_MULTI_KILL_SOUNDS = {
    2: "double_kill",
    3: "triple_kill",
    4: "ultra_kill",
    5: "rampage"
  };
  const KILL_ANNOUNCER_MULTI_KILL_LABELS = {
    2: "Double Kill",
    3: "Triple Kill",
    4: "Ultra Kill",
    5: "Rampage"
  };

  const CLASS_SKILLS = {
    melee: ["cleave", "thorns", "divine_shield"],
    ranged: ["volley", "bloodlust", "critical_strike"],
    mage: ["fireball", "tornado", "raise_skeleton"]
  };

  const UNIVERSAL_SKILLS = ["fortitude", "fury"];

  const MMR_RANK_BASE = 1200;
  const MMR_RANK_STEP = 100;
  const HERO_SCOREBOARD_FLAG_TOKEN_HOLDER = 1;
  const PLAYER_TOOLTIP_MAP_HERO_PICK_RADIUS = 42;
  const MMR_RANK_POSITIVE_STYLES = [
    { colors: ["#2a1810", "#87502f", "#d99455"], accent: "#ffe0ad", rim: "#f3ae62", shadow: "rgba(217, 137, 74, 0.5)" },
    { colors: ["#182535", "#667d91", "#dceaf2"], accent: "#f7fbff", rim: "#b9d2e5", shadow: "rgba(185, 210, 229, 0.45)" },
    { colors: ["#102535", "#197a86", "#78edf0"], accent: "#d8ffff", rim: "#7de7ed", shadow: "rgba(84, 213, 224, 0.5)" },
    { colors: ["#241448", "#7d3db7", "#f4c64f"], accent: "#fff2a6", rim: "#ffd765", shadow: "rgba(255, 208, 95, 0.56)" },
    { colors: ["#332407", "#a97816", "#ffe078"], accent: "#fff4b8", rim: "#ffd86b", shadow: "rgba(255, 205, 79, 0.6)" }
  ];
  const MMR_RANK_NEGATIVE_STYLES = [
    { colors: ["#351114", "#8e2832", "#ff786c"], accent: "#ffe0dc", rim: "#ff8c7f", shadow: "rgba(255, 103, 92, 0.5)" },
    { colors: ["#2b0d15", "#721f31", "#e64d61"], accent: "#ffd3dc", rim: "#ff6f86", shadow: "rgba(230, 77, 97, 0.52)" },
    { colors: ["#220b17", "#5a1a44", "#c54b91"], accent: "#ffd5ec", rim: "#ec6fb2", shadow: "rgba(197, 75, 145, 0.52)" }
  ];
  const rankIconSrcByTier = new Map();
  const playerTooltipBindings = new WeakMap();

  const ABILITY_LABELS = {
    bloodlust: "Bloodlust",
    cleave: "Cleave",
    critical_strike: "Critical Strike",
    defensive_aura: "Defensive Aura",
    divine_shield: "Divine Shield",
    earthquake: "Earthquake",
    fireball: "Fireball",
    fortitude: "Fortitude",
    fury: "Fury",
    raise_skeleton: "Raise Skeleton",
    ring_of_healing: "Ring of Healing",
    soul_harvest: "Soul Harvest",
    stim_pack: "Stim Pack",
    thorns: "Thorns",
    tornado: "Tornado",
    volley: "Volley"
  };

  const LIVE_SKILL_INFO = {
    version: 0,
    harvestRequestedAt: 0,
    harvestScheduled: false,
    guideRetryTimer: null,
    tooltipsByDisplayLevel: new Map(),
    guideByDisplayId: new Map()
  };

  const CLASSIC_HUD_MUTATION_SELECTOR = [
    "#bottom-hud",
    "#hud-hero",
    "#hud-no-hero",
    "#hud-abilities",
    "#hud-hero-name",
    "#move-switcher",
    "#ability-choice"
  ].join(",");
  const LIVE_SKILL_INFO_MUTATION_SELECTOR = [
    "#hud-abilities",
    "#ability-choice",
    "#guide-content",
    "#guide-overlay",
    "#game-guide-link"
  ].join(",");
  const RANK_ICON_MUTATION_SELECTOR = [
    "#scoreboard-panel",
    "#hud-hero-name",
    "#game-over-overlay"
  ].join(",");
  const GAME_OVER_OVERLAY_MUTATION_SELECTOR = "#game-over-overlay";

  let classicHudUpdateRequested = false;
  let liveHudUpdateTimer = null;
  let lastLiveHudUpdateAt = 0;
  let playerListUpdateRequested = false;
  let playerListHeroSignature = "";
  let rankIconUpdateRequested = false;
  let gameOverMobileUpdateRequested = false;
  let rankIconHeroSignature = "";
  let keyHintUpdateRequested = false;
  let chatHistorySyncing = false;
  let chatHistoryFadeTimer = null;
  let gameEventFeedFadeTimer = null;
  let gameEventJoinStatePersistTimer = null;
  let gameEventJoinStatePersistedAt = 0;
  let mobileAutoCameraZoomApplied = false;
  let mobileAutoCameraZoomTimer = null;
  let relativeTimestampRefreshTimer = null;
  const PLAYER_TOOLTIP = {
    anchor: null,
    element: null,
    raf: null,
    pinned: false,
    heroName: "",
    focusedHeroName: "",
    suppressNextMapPick: false
  };
  const keyHintPendingRoots = new Set();
  const chatMessageMetadataKeys = new Set();

  const WORLD_WIDTH = 3200;
  const WORLD_HEIGHT = 2400;
  const FACTIONS = ["human", "orc"];
  const UNIT_TYPES = ["footman", "archer", "grunt", "troll", "mage", "ogre", "skeleton", "dragon"];
  const BUILDING_TYPES = ["base", "tower"];
  const GAME_EVENT_TYPES = [
    "hit",
    "death",
    "spawn",
    "attack",
    "game_over",
    "level_up",
    "cleave",
    "divine_shield",
    "thorns",
    "bloodlust",
    "critical_strike",
    "recall",
    "fireball",
    "tornado_cast",
    "raise_skeleton",
    "mega_creeps",
    "ping",
    "sudden_death",
    "dragon_spawn",
    "ring_of_healing",
    "soul_harvest",
    "rat_skull_revive",
    "rat_skull_revive_pending",
    "stun",
    "earthquake_dash",
    "earthquake_land",
    "earthquake_pulse",
    "earthquake_end",
    "yerba_berserker",
    "blink_dagger",
    "emote"
  ];
  const HERO_CLASSES = ["melee", "ranged", "mage"];
  const LANES = ["top", "mid", "bot"];
  const LANE_PATHS = {
    top: [
      { x: 300, y: 1200 },
      { x: 400, y: 600 },
      { x: 600, y: 400 },
      { x: 1200, y: 400 },
      { x: 1600, y: 400 },
      { x: 2000, y: 400 },
      { x: 2600, y: 400 },
      { x: 2800, y: 600 },
      { x: 2900, y: 1200 }
    ],
    mid: [
      { x: 300, y: 1200 },
      { x: 700, y: 1200 },
      { x: 1200, y: 1200 },
      { x: 1600, y: 1200 },
      { x: 2000, y: 1200 },
      { x: 2500, y: 1200 },
      { x: 2900, y: 1200 }
    ],
    bot: [
      { x: 300, y: 1200 },
      { x: 400, y: 1800 },
      { x: 600, y: 2000 },
      { x: 1200, y: 2000 },
      { x: 1600, y: 2000 },
      { x: 2000, y: 2000 },
      { x: 2600, y: 2000 },
      { x: 2800, y: 1800 },
      { x: 2900, y: 1200 }
    ]
  };

  if (window.__dotaUiPlusLoaderStarted) return;
  window.__dotaUiPlusLoaderStarted = true;

  if (!TARGET_HOSTS.has(window.location.hostname)) return;
  if (window.location.pathname !== "/" && window.location.pathname !== "") return;

  boot();

  function boot() {
    restorePersistedChatMessages();
    restorePersistedGameEventFeed();
    restorePersistedGameEventJoinState();
    injectPageBridge();
    installChromeExtensionMarker();
    installDarkColorSchemeHint();
    installMobileCleanLayout();
    installMobileFullscreenButton();
    installMobileTopMenu();
    installMobileFocusButtonTweaks();
    installMobileCameraJoystick();
    installMobileCommandControls();
    installMobileAbilityControls();
    installPlayerTooltipEnhancements();
    installTopHeaderBar();
    installKillSoundAnnouncer();
    installNativeMinimapMask();
    installMinimapOverlay();
    installClassicHudEnhancements();
    installLiveSkillInfoHarvesting();
    installAdvancedTools();
    installPlayerListPanel();
    installRankIconEnhancements();
    installGameOverMobileEnhancements();
    installChatEnhancementsWhenReady();
    installGameEventFeed();
    installLaneButtonActiveState();
    installPingMenuPersistence();
    installKeyRemapping();
  }

  // Chromium's "auto dark" / force-dark feature (default-on in some mobile
  // browsers like Lemur) heuristically inverts dark images it classifies as
  // icons — the Dark Archer and Treant portraits rendered white. Declaring
  // the page as natively dark makes auto-dark leave the page alone, which is
  // correct: the game is already dark-themed.
  function installDarkColorSchemeHint() {
    const apply = () => {
      if (document.documentElement) document.documentElement.style.colorScheme = "dark";
      const head = document.head;
      if (!head || head.querySelector('meta[name="color-scheme"]')) return;
      const meta = document.createElement("meta");
      meta.name = "color-scheme";
      meta.content = "dark";
      head.appendChild(meta);
    };
    apply();
    window.addEventListener("DOMContentLoaded", apply, { once: true });
  }

  function installMobileCleanLayout() {
    if (window.__dotaUiPlusMobileCleanLayoutInstalled) return;
    window.__dotaUiPlusMobileCleanLayoutInstalled = true;

    injectMobileCleanLayoutStyles();

    const mobileQuery = getMobileLayoutMediaQuery();
    const sync = () => {
      if (!document.documentElement) return;
      const mobile = isMobileLayout();
      document.documentElement.dataset.dotaUiPlusMobileClean = mobile ? "1" : "0";
      if (mobile) applyMobileAutoCameraZoom();
      else resetMobileAutoCameraZoom();
      syncMobileFullscreenState();
      syncChatPanelVisibilityMode();
    };

    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", sync);
    } else if (typeof mobileQuery.addListener === "function") {
      mobileQuery.addListener(sync);
    }
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    sync();
  }

  function injectMobileCleanLayoutStyles() {
    if (document.getElementById("dota-ui-plus-mobile-clean-style")) return;

    const style = document.createElement("style");
    style.id = "dota-ui-plus-mobile-clean-style";
    style.textContent = `
      html[data-dota-ui-plus-mobile-clean="1"],
      html[data-dota-ui-plus-mobile-clean="1"] body {
        width: 100vw !important;
        height: 100dvh !important;
        min-height: 100dvh !important;
        margin: 0 !important;
        overflow: hidden !important;
        overscroll-behavior: none;
      }

      html[data-dota-ui-plus-mobile-clean="1"] body {
        position: fixed !important;
        inset: 0 !important;
        touch-action: none;
      }

      html[data-dota-ui-plus-mobile-clean="1"] {
        --dota-ui-plus-mobile-left-control-left: max(18px, env(safe-area-inset-left, 0px));
        --dota-ui-plus-mobile-left-control-bottom: max(18px, env(safe-area-inset-bottom, 0px));
        --dota-ui-plus-mobile-joystick-size: ${MOBILE_CAMERA_JOYSTICK_SIZE}px;
        --dota-ui-plus-mobile-focus-size: 44px;
        --dota-ui-plus-mobile-left-gap: 8px;
        --dota-ui-plus-mobile-ability-size: 46px;
        --dota-ui-plus-mobile-ability-gap: 7px;
        --dota-ui-plus-mobile-ability-grid-width: calc(
          var(--dota-ui-plus-mobile-ability-size)
          + var(--dota-ui-plus-mobile-ability-size)
          + var(--dota-ui-plus-mobile-ability-size)
          + var(--dota-ui-plus-mobile-ability-size)
          + var(--dota-ui-plus-mobile-ability-size)
          + var(--dota-ui-plus-mobile-ability-size)
          + var(--dota-ui-plus-mobile-ability-gap)
          + var(--dota-ui-plus-mobile-ability-gap)
          + var(--dota-ui-plus-mobile-ability-gap)
          + var(--dota-ui-plus-mobile-ability-gap)
          + var(--dota-ui-plus-mobile-ability-gap)
        );
        --dota-ui-plus-mobile-clean-command-size: 58px;
        --dota-ui-plus-mobile-clean-command-gap: 8px;
        --dota-ui-plus-mobile-clean-command-right: max(10px, env(safe-area-inset-right, 0px));
        --dota-ui-plus-mobile-clean-command-bottom: max(14px, env(safe-area-inset-bottom, 0px));
        --dota-ui-plus-mobile-clean-command-grid-width: calc(
          var(--dota-ui-plus-mobile-clean-command-size)
          + var(--dota-ui-plus-mobile-clean-command-size)
          + var(--dota-ui-plus-mobile-clean-command-gap)
        );
        --dota-ui-plus-mobile-clean-command-grid-height: calc(
          var(--dota-ui-plus-mobile-clean-command-size)
          + var(--dota-ui-plus-mobile-clean-command-size)
          + var(--dota-ui-plus-mobile-clean-command-size)
          + var(--dota-ui-plus-mobile-clean-command-gap)
          + var(--dota-ui-plus-mobile-clean-command-gap)
        );
        --dota-ui-plus-mobile-clean-play-height: 42px;
        --dota-ui-plus-mobile-clean-chat-gap: 8px;
        --dota-ui-plus-mobile-ability-controls-left: calc(
          var(--dota-ui-plus-mobile-left-control-left)
          + var(--dota-ui-plus-mobile-joystick-size)
          + var(--dota-ui-plus-mobile-left-gap)
        );
        --dota-ui-plus-mobile-ability-controls-right: calc(
          var(--dota-ui-plus-mobile-ability-controls-left)
          + var(--dota-ui-plus-mobile-ability-grid-width)
        );
        --dota-ui-plus-mobile-clean-chat-right: calc(
          var(--dota-ui-plus-mobile-clean-command-right)
          + var(--dota-ui-plus-mobile-clean-command-grid-width)
          + var(--dota-ui-plus-mobile-clean-chat-gap)
        );
        --dota-ui-plus-mobile-clean-chat-max-width: calc(
          100vw
          - var(--dota-ui-plus-mobile-clean-chat-right)
          - var(--dota-ui-plus-mobile-ability-controls-right)
          - var(--dota-ui-plus-mobile-clean-chat-gap)
        );
        --dota-ui-plus-mobile-clean-chat-width: min(
          var(--dota-ui-plus-mobile-ability-grid-width),
          max(0px, var(--dota-ui-plus-mobile-clean-chat-max-width))
        );
        --dota-ui-plus-mobile-clean-chat-height: 118px;
        --dota-ui-plus-mobile-clean-chat-toggle-size: 42px;
        --dota-ui-plus-mobile-top-center-offset: 30px;
        --dota-ui-plus-mobile-top-hp-gap: 5px;
        --dota-ui-plus-mobile-top-hp-top: 4px;
        --dota-ui-plus-mobile-top-hp-width: 86px;
        --dota-ui-plus-mobile-top-reserved-heroes-width: 0px;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-header,
      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row,
      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row,
      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-events-panel,
      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-advanced-tools,
      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-player-list-panel,
      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-native-minimap-mask,
      html[data-dota-ui-plus-mobile-clean="1"] #bottom-hud,
      html[data-dota-ui-plus-mobile-clean="1"] #camera-buttons,
      html[data-dota-ui-plus-mobile-clean="1"] #lane-switcher,
      html[data-dota-ui-plus-mobile-clean="1"] #ping-toggle,
      html[data-dota-ui-plus-mobile-clean="1"] #ping-switcher,
      html[data-dota-ui-plus-mobile-clean="1"] #ability-choice,
      html[data-dota-ui-plus-mobile-clean="1"] body > #game-stats,
      html[data-dota-ui-plus-mobile-clean="1"] body > #top-toolbar,
      html[data-dota-ui-plus-mobile-clean="1"] body > #scoreboard-toggle,
      html[data-dota-ui-plus-mobile-clean="1"] body > #landing-reopen,
      html[data-dota-ui-plus-mobile-clean="1"] body > #leaderboard-toggle,
      html[data-dota-ui-plus-mobile-clean="1"] body > #store-toggle,
      html[data-dota-ui-plus-mobile-clean="1"] body > #tournament-toggle,
      html[data-dota-ui-plus-mobile-clean="1"] body > #game-guide-link,
      html[data-dota-ui-plus-mobile-clean="1"] body > #base-hp-bars {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-minimap {
        background: transparent !important;
        border: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        outline: 0 !important;
        z-index: 1000 !important;
        opacity: 0.72;
        pointer-events: none !important;
        cursor: default !important;
        mix-blend-mode: screen;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #killfeed {
        display: flex !important;
        visibility: visible !important;
        top: calc(max(3px, env(safe-area-inset-top, 0px)) + 58px) !important;
        background: transparent !important;
        border: 0 !important;
        box-shadow: none !important;
        opacity: 0.88;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row {
        position: fixed !important;
        top: max(3px, env(safe-area-inset-top, 0px)) !important;
        left: 0 !important;
        right: 0 !important;
        z-index: 1502 !important;
        display: grid !important;
        visibility: visible !important;
        grid-template-columns: 92px minmax(0, 1fr) minmax(16px, max-content) auto minmax(16px, max-content) minmax(0, 1fr) 92px;
        align-items: center !important;
        justify-items: stretch;
        gap: 5px;
        height: 34px;
        min-height: 34px;
        padding: 2px 5px;
        box-sizing: border-box;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row:not(:has(.dota-ui-plus-top-hero-icon)) {
        display: grid !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row .dota-ui-plus-top-team-heroes {
        position: static !important;
        transform: none !important;
        display: flex !important;
        align-items: center !important;
        gap: 2px !important;
        min-width: 0 !important;
        width: auto !important;
        max-width: none !important;
        overflow: hidden;
        pointer-events: auto;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row .dota-ui-plus-top-team-heroes.human {
        grid-column: 2;
        justify-self: end;
        justify-content: flex-end !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row .dota-ui-plus-top-team-heroes.orc {
        grid-column: 6;
        justify-self: start;
        justify-content: flex-start !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row .dota-ui-plus-top-hero-icon {
        width: 26px !important;
        height: 26px !important;
        flex: 0 0 26px !important;
        border-radius: 3px;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row.crowded .dota-ui-plus-top-hero-icon {
        width: 18px !important;
        height: 18px !important;
        flex-basis: 18px !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row .dota-ui-plus-top-death-timer {
        font-size: 8px !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row #dota-ui-plus-game-timer {
        grid-column: 4;
        position: static !important;
        left: auto !important;
        top: auto !important;
        transform: none !important;
        min-width: 50px !important;
        padding: 3px 6px !important;
        border-color: rgba(246, 223, 170, 0.48) !important;
        background: rgba(0, 0, 0, 0.18) !important;
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.05),
          0 4px 14px rgba(0, 0, 0, 0.2) !important;
        font-size: 13px !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row .dota-ui-plus-team-kills {
        position: static !important;
        top: auto !important;
        left: auto !important;
        right: auto !important;
        transform: none !important;
        align-self: center !important;
        justify-self: center !important;
        min-width: 16px !important;
        font-size: 13px !important;
        line-height: 1 !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row .dota-ui-plus-team-kills.human {
        grid-column: 3;
        margin: 0 !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-top-heroes-row .dota-ui-plus-team-kills.orc {
        grid-column: 5;
        margin: 0 !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row {
        position: fixed !important;
        top: max(3px, env(safe-area-inset-top, 0px)) !important;
        left: 0 !important;
        right: 0 !important;
        z-index: 1501 !important;
        transform: none !important;
        display: block !important;
        visibility: visible !important;
        width: 100vw !important;
        min-height: 56px !important;
        height: 56px !important;
        padding: 1px 5px 3px !important;
        box-sizing: border-box !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-base-hp-side {
        position: absolute !important;
        top: var(--dota-ui-plus-mobile-top-hp-top) !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: center !important;
        align-items: stretch !important;
        width: var(--dota-ui-plus-mobile-top-hp-width) !important;
        min-width: 0 !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-base-hp-side.human {
        left: max(5px, calc(
          50%
          - var(--dota-ui-plus-mobile-top-center-offset)
          - var(--dota-ui-plus-mobile-top-reserved-heroes-width)
          - var(--dota-ui-plus-mobile-top-hp-gap)
          - var(--dota-ui-plus-mobile-top-hp-width)
        ));
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-base-hp-side.orc {
        right: max(5px, calc(
          50%
          - var(--dota-ui-plus-mobile-top-center-offset)
          - var(--dota-ui-plus-mobile-top-reserved-heroes-width)
          - var(--dota-ui-plus-mobile-top-hp-gap)
          - var(--dota-ui-plus-mobile-top-hp-width)
        ));
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-base-hp-track {
        width: var(--dota-ui-plus-mobile-top-hp-width) !important;
        height: 12px !important;
        flex: 0 0 12px !important;
        border-radius: 2px;
        background: rgba(0, 0, 0, 0.48) !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-base-hp-fill {
        min-width: 0 !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-base-hp-value {
        top: auto !important;
        bottom: 1px !important;
        left: 50% !important;
        right: auto !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        transform: translateX(-50%) !important;
        min-width: 24px !important;
        color: #f5ffe6 !important;
        font: 900 8px/1 Arial, sans-serif !important;
        text-shadow: 0 1px 2px #000 !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-dragon-hp-value {
        display: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-dragon-hp {
        display: flex !important;
        align-items: center !important;
        gap: 2px !important;
        width: var(--dota-ui-plus-mobile-top-hp-width) !important;
        margin-top: 3px !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-dragon-hp[hidden] {
        display: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-dragon-meta {
        min-height: 8px !important;
        gap: 1px !important;
        font-size: 8px !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-dragon-icon {
        font-size: 9px !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-dragon-hp-track {
        width: 58px !important;
        flex: 0 0 58px !important;
        height: 6px !important;
        border-radius: 2px;
        background: rgba(0, 0, 0, 0.48) !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-base-hp-row .dota-ui-plus-dragon-hp-fill {
        min-width: 0 !important;
      }

      #dota-ui-plus-fullscreen-button {
        position: fixed;
        top: max(14px, env(safe-area-inset-top, 0px));
        right: max(14px, env(safe-area-inset-right, 0px));
        z-index: 1700;
        display: none;
        align-items: center;
        justify-content: center;
        width: 46px;
        height: 46px;
        padding: 0;
        box-sizing: border-box;
        border: 1px solid rgba(246, 223, 170, 0.42);
        border-radius: 12px;
        background:
          radial-gradient(circle at 35% 28%, rgba(255, 255, 255, 0.16), transparent 28%),
          rgba(0, 0, 0, 0.42);
        color: rgba(246, 223, 170, 0.92);
        box-shadow:
          inset 0 0 10px rgba(0, 0, 0, 0.34),
          0 5px 14px rgba(0, 0, 0, 0.32);
        opacity: 0.72;
        pointer-events: auto;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      #dota-ui-plus-fullscreen-button::before,
      #dota-ui-plus-fullscreen-button::after,
      #dota-ui-plus-fullscreen-button .dota-ui-plus-fullscreen-icon::before,
      #dota-ui-plus-fullscreen-button .dota-ui-plus-fullscreen-icon::after {
        content: "";
        position: absolute;
        width: 10px;
        height: 10px;
        border-color: currentColor;
        pointer-events: none;
      }

      #dota-ui-plus-fullscreen-button::before {
        left: 12px;
        top: 12px;
        border-left: 2px solid;
        border-top: 2px solid;
      }

      #dota-ui-plus-fullscreen-button::after {
        right: 12px;
        top: 12px;
        border-right: 2px solid;
        border-top: 2px solid;
      }

      #dota-ui-plus-fullscreen-button .dota-ui-plus-fullscreen-icon::before {
        left: 12px;
        bottom: 12px;
        border-left: 2px solid;
        border-bottom: 2px solid;
      }

      #dota-ui-plus-fullscreen-button .dota-ui-plus-fullscreen-icon::after {
        right: 12px;
        bottom: 12px;
        border-right: 2px solid;
        border-bottom: 2px solid;
      }

      html[data-dota-ui-plus-mobile-clean="1"][data-dota-ui-plus-fullscreen-active="0"] #dota-ui-plus-fullscreen-button {
        display: inline-flex;
      }

      html[data-dota-ui-plus-fullscreen-active="1"] #dota-ui-plus-fullscreen-button {
        display: none !important;
      }

      #dota-ui-plus-fullscreen-button:active {
        opacity: 0.9;
        transform: scale(0.97);
      }

      #dota-ui-plus-mobile-top-menu {
        position: fixed;
        top: calc(max(14px, env(safe-area-inset-top, 0px)) + 54px);
        right: max(14px, env(safe-area-inset-right, 0px));
        z-index: 1700;
        display: none;
        color: rgba(246, 223, 170, 0.92);
        font-family: Arial, sans-serif;
        pointer-events: auto;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-mobile-top-menu {
        display: block;
      }

      html[data-dota-ui-plus-fullscreen-active="1"] #dota-ui-plus-mobile-top-menu {
        top: max(14px, env(safe-area-inset-top, 0px));
      }

      /* The game's native mute toggle is adopted into the (hidden) top header,
         so mobile clean mode re-homes it to <body> and fixes it just left of
         the Menu button, matching that button's size and top offset. */
      html[data-dota-ui-plus-mobile-clean="1"] #volume-toggle.dota-ui-plus-mobile-mute-active {
        position: fixed !important;
        top: calc(max(14px, env(safe-area-inset-top, 0px)) + 54px) !important;
        right: calc(max(14px, env(safe-area-inset-right, 0px)) + 46px + 8px) !important;
        left: auto !important;
        bottom: auto !important;
        z-index: 1700 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 46px !important;
        height: 38px !important;
        min-width: 46px !important;
        min-height: 38px !important;
        max-width: 46px !important;
        max-height: 38px !important;
        margin: 0 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
        border: 1px solid rgba(246, 223, 170, 0.42) !important;
        border-radius: 10px !important;
        background: rgba(0, 0, 0, 0.42) !important;
        color: rgba(246, 223, 170, 0.92) !important;
        box-shadow:
          inset 0 0 10px rgba(0, 0, 0, 0.34),
          0 5px 14px rgba(0, 0, 0, 0.32) !important;
        opacity: 0.92 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      html[data-dota-ui-plus-fullscreen-active="1"] #volume-toggle.dota-ui-plus-mobile-mute-active {
        top: max(14px, env(safe-area-inset-top, 0px)) !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #volume-toggle.dota-ui-plus-mobile-mute-active > img,
      html[data-dota-ui-plus-mobile-clean="1"] #volume-toggle.dota-ui-plus-mobile-mute-active > svg {
        display: block !important;
        width: 22px !important;
        height: 22px !important;
        max-width: 22px !important;
        max-height: 22px !important;
        object-fit: contain !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #volume-toggle.dota-ui-plus-mobile-mute-active:active {
        border-color: rgba(252, 211, 18, 0.85) !important;
        background: rgba(82, 63, 15, 0.42) !important;
        color: #fff8ca !important;
      }

      #dota-ui-plus-mobile-top-menu > summary {
        list-style: none;
      }

      #dota-ui-plus-mobile-top-menu > summary::-webkit-details-marker {
        display: none;
      }

      #dota-ui-plus-mobile-top-menu .dota-ui-plus-mobile-menu-toggle {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 46px;
        height: 38px;
        box-sizing: border-box;
        border: 1px solid rgba(246, 223, 170, 0.42);
        border-radius: 10px;
        background: rgba(0, 0, 0, 0.42);
        color: rgba(246, 223, 170, 0.92);
        box-shadow:
          inset 0 0 10px rgba(0, 0, 0, 0.34),
          0 5px 14px rgba(0, 0, 0, 0.32);
        font: 800 12px/1 Arial, sans-serif;
        text-shadow: 0 1px 2px #000;
        cursor: pointer;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      #dota-ui-plus-mobile-top-menu .dota-ui-plus-mobile-menu-icon {
        position: relative;
        display: block;
        width: 22px;
        height: 16px;
        color: currentColor;
        pointer-events: none;
      }

      #dota-ui-plus-mobile-top-menu .dota-ui-plus-mobile-menu-icon::before,
      #dota-ui-plus-mobile-top-menu .dota-ui-plus-mobile-menu-icon::after,
      #dota-ui-plus-mobile-top-menu .dota-ui-plus-mobile-menu-icon-bar {
        content: "";
        position: absolute;
        left: 0;
        width: 100%;
        height: 2px;
        border-radius: 999px;
        background: currentColor;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.75);
      }

      #dota-ui-plus-mobile-top-menu .dota-ui-plus-mobile-menu-icon::before {
        top: 0;
      }

      #dota-ui-plus-mobile-top-menu .dota-ui-plus-mobile-menu-icon-bar {
        top: 7px;
      }

      #dota-ui-plus-mobile-top-menu .dota-ui-plus-mobile-menu-icon::after {
        bottom: 0;
      }

      #dota-ui-plus-mobile-top-menu[open] .dota-ui-plus-mobile-menu-toggle {
        border-color: rgba(252, 211, 18, 0.85);
        background: rgba(82, 63, 15, 0.42);
        color: #fff8ca;
      }

      #dota-ui-plus-mobile-top-menu .dota-ui-plus-mobile-menu-panel {
        position: absolute;
        top: calc(100% + 7px);
        right: 0;
        display: none;
        flex-direction: column;
        align-items: stretch;
        gap: 5px;
        width: max-content;
        min-width: 154px;
        max-width: min(260px, calc(100vw - 28px));
        max-height: calc(100dvh - 86px);
        overflow-y: auto;
        padding: 7px;
        box-sizing: border-box;
        border: 1px solid rgba(158, 118, 54, 0.72);
        border-radius: 8px;
        background: rgba(14, 11, 8, 0.88);
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.58);
        pointer-events: auto;
      }

      #dota-ui-plus-mobile-top-menu[open] .dota-ui-plus-mobile-menu-panel {
        display: flex;
      }

      #dota-ui-plus-mobile-top-menu .dota-ui-plus-mobile-menu-section {
        display: contents;
      }

      #dota-ui-plus-mobile-top-menu .dota-ui-plus-mobile-menu-section:empty {
        display: none;
      }

      #dota-ui-plus-mobile-top-menu .stats-links,
      #dota-ui-plus-mobile-top-menu #dota-ui-plus-top-utility-links {
        display: flex !important;
        flex-direction: column;
        gap: 5px;
        margin: 0 !important;
        padding: 0 !important;
      }

      #dota-ui-plus-mobile-top-menu .stats-links:empty,
      #dota-ui-plus-mobile-top-menu #dota-ui-plus-top-utility-links:empty {
        display: none !important;
      }

      #dota-ui-plus-mobile-top-menu a,
      #dota-ui-plus-mobile-top-menu button,
      #dota-ui-plus-mobile-top-menu select {
        display: flex !important;
        align-items: center;
        justify-content: flex-start;
        width: 100% !important;
        min-height: 30px;
        padding: 5px 9px !important;
        box-sizing: border-box;
        border: 1px solid rgba(190, 148, 72, 0.72) !important;
        border-radius: 5px !important;
        background: rgba(32, 25, 17, 0.88) !important;
        color: #f6dfaa !important;
        font: 700 11px/1.1 Arial, sans-serif !important;
        text-align: left;
        text-decoration: none !important;
        text-shadow: 0 1px 1px rgba(0, 0, 0, 0.8);
        white-space: nowrap;
      }

      #dota-ui-plus-mobile-top-menu img,
      #dota-ui-plus-mobile-top-menu svg {
        width: 16px;
        height: 16px;
        flex: 0 0 16px;
      }

      #dota-ui-plus-camera-joystick {
        position: fixed;
        left: var(--dota-ui-plus-mobile-left-control-left, max(18px, env(safe-area-inset-left, 0px)));
        bottom: var(--dota-ui-plus-mobile-left-control-bottom, max(18px, env(safe-area-inset-bottom, 0px)));
        z-index: 1498;
        display: none;
        width: ${MOBILE_CAMERA_JOYSTICK_SIZE}px;
        height: ${MOBILE_CAMERA_JOYSTICK_SIZE}px;
        box-sizing: border-box;
        border: 1px solid rgba(246, 223, 170, 0.22);
        border-radius: 50%;
        background:
          radial-gradient(circle at 50% 50%, rgba(252, 211, 18, 0.2) 0 18%, transparent 19%),
          radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.12), rgba(0, 0, 0, 0.18) 62%, rgba(0, 0, 0, 0.3) 100%);
        box-shadow:
          inset 0 0 18px rgba(0, 0, 0, 0.42),
          0 6px 18px rgba(0, 0, 0, 0.34);
        opacity: 0.58;
        pointer-events: auto;
        touch-action: none;
        -webkit-tap-highlight-color: transparent;
      }

      #dota-ui-plus-camera-joystick::before,
      #dota-ui-plus-camera-joystick::after {
        content: "";
        position: absolute;
        background: rgba(246, 223, 170, 0.18);
        pointer-events: none;
      }

      #dota-ui-plus-camera-joystick::before {
        left: 50%;
        top: 14px;
        bottom: 14px;
        width: 1px;
        transform: translateX(-50%);
      }

      #dota-ui-plus-camera-joystick::after {
        left: 14px;
        right: 14px;
        top: 50%;
        height: 1px;
        transform: translateY(-50%);
      }

      #dota-ui-plus-camera-joystick .dota-ui-plus-camera-joystick-knob {
        position: absolute;
        left: 50%;
        top: 50%;
        width: ${MOBILE_CAMERA_JOYSTICK_KNOB_SIZE}px;
        height: ${MOBILE_CAMERA_JOYSTICK_KNOB_SIZE}px;
        border: 1px solid rgba(252, 211, 18, 0.42);
        border-radius: 50%;
        background:
          radial-gradient(circle at 34% 28%, rgba(255, 255, 255, 0.24), transparent 30%),
          radial-gradient(circle at 50% 58%, rgba(252, 211, 18, 0.3), rgba(0, 0, 0, 0.28) 68%);
        box-shadow:
          inset 0 0 10px rgba(0, 0, 0, 0.42),
          0 3px 10px rgba(0, 0, 0, 0.44);
        transform: translate(-50%, -50%);
        pointer-events: none;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-camera-joystick {
        display: block;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-camera-joystick.active {
        opacity: 0.78;
      }

      #dota-ui-plus-mobile-focus-button {
        position: fixed;
        left: calc(var(--dota-ui-plus-mobile-left-control-left, max(18px, env(safe-area-inset-left, 0px))) + var(--dota-ui-plus-mobile-joystick-size, ${MOBILE_CAMERA_JOYSTICK_SIZE}px) + var(--dota-ui-plus-mobile-left-gap, 8px));
        bottom: calc(var(--dota-ui-plus-mobile-left-control-bottom, max(18px, env(safe-area-inset-bottom, 0px))) + var(--dota-ui-plus-mobile-joystick-size, ${MOBILE_CAMERA_JOYSTICK_SIZE}px) - var(--dota-ui-plus-mobile-focus-size, 44px));
        z-index: 1499;
        display: none;
        place-items: center;
        width: var(--dota-ui-plus-mobile-focus-size, 44px);
        height: var(--dota-ui-plus-mobile-focus-size, 44px);
        min-width: var(--dota-ui-plus-mobile-focus-size, 44px);
        min-height: var(--dota-ui-plus-mobile-focus-size, 44px);
        margin: 0;
        padding: 0;
        box-sizing: border-box;
        border: 1px solid rgba(246, 223, 170, 0.34);
        border-radius: 8px;
        background: rgba(0, 0, 0, 0.12);
        color: rgba(255, 239, 184, 0.92);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.05),
          0 4px 14px rgba(0, 0, 0, 0.2);
        font: 900 17px/1 Arial, sans-serif;
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.86);
        opacity: 0.82;
        pointer-events: auto;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-mobile-focus-button {
        display: grid;
      }

      #dota-ui-plus-mobile-focus-button::before {
        content: "";
        width: 22px;
        height: 22px;
        box-sizing: border-box;
        border: 2px solid currentColor;
        border-radius: 50%;
        box-shadow:
          inset 0 0 0 5px rgba(0, 0, 0, 0.08),
          0 0 4px rgba(0, 0, 0, 0.42);
      }

      #dota-ui-plus-mobile-focus-button::after {
        content: "";
        position: absolute;
        left: 50%;
        top: 50%;
        width: 30px;
        height: 30px;
        box-sizing: border-box;
        background:
          linear-gradient(currentColor, currentColor) 50% 0 / 2px 9px no-repeat,
          linear-gradient(currentColor, currentColor) 50% 100% / 2px 9px no-repeat,
          linear-gradient(currentColor, currentColor) 0 50% / 9px 2px no-repeat,
          linear-gradient(currentColor, currentColor) 100% 50% / 9px 2px no-repeat,
          radial-gradient(circle at 50% 50%, currentColor 0 2px, transparent 2.5px);
        transform: translate(-50%, -50%);
      }

      #dota-ui-plus-mobile-focus-button:active,
      #dota-ui-plus-mobile-focus-button.active {
        border-color: rgba(252, 211, 18, 0.9);
        background: rgba(82, 63, 15, 0.24);
        color: #fff8ca;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #camera-buttons {
        position: fixed !important;
        left: calc(var(--dota-ui-plus-mobile-left-control-left) + var(--dota-ui-plus-mobile-joystick-size) + var(--dota-ui-plus-mobile-left-gap)) !important;
        right: auto !important;
        top: auto !important;
        bottom: calc(var(--dota-ui-plus-mobile-left-control-bottom) + var(--dota-ui-plus-mobile-joystick-size) - var(--dota-ui-plus-mobile-focus-size)) !important;
        z-index: 1499 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        visibility: visible !important;
        width: var(--dota-ui-plus-mobile-focus-size) !important;
        min-width: var(--dota-ui-plus-mobile-focus-size) !important;
        max-width: var(--dota-ui-plus-mobile-focus-size) !important;
        height: var(--dota-ui-plus-mobile-focus-size) !important;
        min-height: var(--dota-ui-plus-mobile-focus-size) !important;
        max-height: var(--dota-ui-plus-mobile-focus-size) !important;
        flex: 0 0 var(--dota-ui-plus-mobile-focus-size) !important;
        aspect-ratio: 1 / 1 !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        pointer-events: auto !important;
        transform: none !important;
      }

      /* The extension provides its own Focus affordance, so the game's native
         "Center + follow hero" tooltip is never wanted. Suppress it in every
         layout (not just mobile clean): on touch/landscape viewports wider than
         600px the game's own mobile tooltip-hide does not apply, so a sticky
         touch-hover can otherwise leave the dark tooltip box rendered as a black
         bar across the screen above the Focus button. */
      #camera-buttons [role="tooltip"],
      #camera-buttons .tooltip,
      #camera-buttons [class*="tooltip" i],
      #cam-snap [role="tooltip"],
      #cam-snap .tooltip,
      #cam-snap [class*="tooltip" i] {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #camera-buttons #cam-snap {
        position: relative !important;
        display: grid !important;
        place-items: center !important;
        width: var(--dota-ui-plus-mobile-focus-size) !important;
        height: var(--dota-ui-plus-mobile-focus-size) !important;
        min-width: var(--dota-ui-plus-mobile-focus-size) !important;
        min-height: var(--dota-ui-plus-mobile-focus-size) !important;
        max-width: var(--dota-ui-plus-mobile-focus-size) !important;
        max-height: var(--dota-ui-plus-mobile-focus-size) !important;
        flex: 0 0 var(--dota-ui-plus-mobile-focus-size) !important;
        aspect-ratio: 1 / 1 !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
        border: 1px solid rgba(246, 223, 170, 0.34) !important;
        border-radius: 8px !important;
        background: rgba(0, 0, 0, 0.12) !important;
        color: rgba(255, 239, 184, 0.92) !important;
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.05),
          0 4px 14px rgba(0, 0, 0, 0.2) !important;
        font: 900 17px/1 Arial, sans-serif !important;
        letter-spacing: 0;
        text-align: center !important;
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.86) !important;
        opacity: 0.82;
        pointer-events: auto !important;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #camera-buttons #cam-snap > img,
      html[data-dota-ui-plus-mobile-clean="1"] #camera-buttons #cam-snap > svg {
        display: block !important;
        width: 56% !important;
        height: 56% !important;
        max-width: 24px !important;
        max-height: 24px !important;
        object-fit: contain !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #camera-buttons #cam-snap:active,
      html[data-dota-ui-plus-mobile-clean="1"] #camera-buttons #cam-snap.active {
        border-color: rgba(252, 211, 18, 0.9) !important;
        background: rgba(82, 63, 15, 0.24) !important;
        color: #fff8ca !important;
      }

      #dota-ui-plus-mobile-ability-controls {
        position: fixed;
        left: calc(var(--dota-ui-plus-mobile-left-control-left, max(18px, env(safe-area-inset-left, 0px))) + var(--dota-ui-plus-mobile-joystick-size, ${MOBILE_CAMERA_JOYSTICK_SIZE}px) + var(--dota-ui-plus-mobile-left-gap, 8px));
        bottom: var(--dota-ui-plus-mobile-left-control-bottom, max(18px, env(safe-area-inset-bottom, 0px)));
        z-index: 1600;
        display: none;
        grid-template-columns: repeat(6, var(--dota-ui-plus-mobile-ability-size, 46px));
        grid-template-rows: var(--dota-ui-plus-mobile-ability-size, 46px);
        gap: var(--dota-ui-plus-mobile-ability-gap, 7px);
        pointer-events: none;
        touch-action: none;
        -webkit-tap-highlight-color: transparent;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-mobile-ability-controls {
        display: grid;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-ability-button {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: var(--dota-ui-plus-mobile-ability-size, 46px);
        height: var(--dota-ui-plus-mobile-ability-size, 46px);
        min-width: var(--dota-ui-plus-mobile-ability-size, 46px);
        min-height: var(--dota-ui-plus-mobile-ability-size, 46px);
        padding: 3px;
        box-sizing: border-box;
        border: 1px solid rgba(246, 223, 170, 0.34);
        border-radius: 9px;
        background: rgba(0, 0, 0, 0.12);
        color: rgba(255, 239, 184, 0.92);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.05),
          0 4px 14px rgba(0, 0, 0, 0.2);
        pointer-events: auto;
        touch-action: manipulation;
        user-select: none;
        cursor: pointer;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-ability-button:active,
      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-ability-button.levelable,
      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-ability-button.cooldown {
        border-color: rgba(252, 211, 18, 0.9);
        background: rgba(82, 63, 15, 0.24);
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-ability-button.levelable:not(.empty):not([data-mobile-item])::after {
        content: "+";
        position: absolute;
        top: 2px;
        right: 2px;
        z-index: 4;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 17px;
        height: 17px;
        box-sizing: border-box;
        border: 1px solid rgba(45, 31, 0, 0.86);
        border-radius: 50%;
        background: linear-gradient(180deg, #fff0a8 0%, #f0ba16 100%);
        color: #1a1100;
        font: 900 16px/1 Arial, sans-serif;
        text-shadow: none;
        box-shadow:
          0 1px 0 rgba(255, 255, 255, 0.48) inset,
          0 1px 5px rgba(0, 0, 0, 0.62),
          0 0 8px rgba(252, 211, 18, 0.42);
        pointer-events: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-ability-button.empty {
        opacity: 0;
        pointer-events: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-ability-source,
      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-ability-source img {
        display: block;
        width: 100%;
        height: 100%;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-ability-source {
        position: relative;
        overflow: hidden;
        border-radius: 7px;
        pointer-events: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-ability-source img {
        object-fit: cover;
        opacity: 0.36;
        filter: saturate(0.55);
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-ability-button.levelable .dota-ui-plus-mobile-ability-source img {
        opacity: 1;
        filter: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-class-skill-cooldown {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-item-cooldown {
        position: absolute;
        inset: 0;
        z-index: 2;
        border-radius: 7px;
        pointer-events: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-item-timer {
        position: absolute;
        inset: 0;
        z-index: 3;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff8ca;
        font: 900 14px/1 Arial, sans-serif;
        text-shadow:
          0 1px 2px rgba(0, 0, 0, 0.95),
          0 0 5px rgba(0, 0, 0, 0.82);
        pointer-events: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-item-cooldown[hidden],
      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-item-timer[hidden] {
        display: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-hero-name {
        position: absolute;
        bottom: calc(100% + 20px);
        left: 0;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        max-width: calc(var(--dota-ui-plus-mobile-ability-grid-width) + 60px);
        color: #fcd312;
        font: 700 13px/1 'Friz Quadrata', 'Palatino Linotype', serif;
        text-shadow:
          -1px -1px 0 #000, 1px -1px 0 #000,
          -1px 1px 0 #000, 1px 1px 0 #000,
          0 0 3px #000;
        pointer-events: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-hero-name .dota-ui-plus-rank-icon {
        flex: 0 0 16px;
        width: 16px !important;
        height: 16px !important;
        margin: 0 !important;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-hero-level {
        flex: 0 0 auto;
        padding: 1px 4px;
        border: 1px solid rgba(252, 211, 18, 0.44);
        border-radius: 2px;
        background: rgba(0, 0, 0, 0.52);
        color: #fcd312;
        font: 800 10px/1.15 Arial, sans-serif;
        text-shadow: 0 1px 2px #000;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-hero-name-text {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-hero-name[hidden] {
        display: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-resource-bars {
        position: absolute;
        left: 0;
        bottom: calc(100% + 4px);
        display: flex;
        flex-direction: column;
        gap: 2px;
        width: min(var(--dota-ui-plus-mobile-ability-grid-width), calc(100vw - 24px));
        pointer-events: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-mobile-resource-bars[hidden] {
        display: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-hud-resource-bar {
        position: relative;
        width: 100%;
        height: 7px;
        box-sizing: border-box;
        overflow: hidden;
        border: 1px solid rgba(0, 0, 0, 0.78);
        border-radius: 2px;
        background: rgba(0, 0, 0, 0.56);
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.08),
          0 1px 4px rgba(0, 0, 0, 0.42);
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-hud-resource-fill {
        position: absolute;
        inset: 0 auto 0 0;
        width: calc(var(--dota-ui-plus-resource-ratio, 0) * 100%);
        transition: width 120ms linear;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-hud-resource-bar.hp .dota-ui-plus-hud-resource-fill {
        background: linear-gradient(180deg, #49e069 0%, #198332 100%);
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-hud-resource-bar.xp .dota-ui-plus-hud-resource-fill {
        background: linear-gradient(180deg, #57b7ff 0%, #1f5eb4 100%);
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-hud-resource-label {
        display: none;
      }

      #dota-ui-plus-mobile-ability-controls .dota-ui-plus-class-skill-level {
        position: absolute;
        right: 2px;
        bottom: 2px;
        z-index: 2;
        min-width: 14px;
        padding: 1px 3px;
        border-radius: 999px;
        background: rgba(0, 0, 0, 0.68);
        color: #fcd312;
        font: 800 10px/1 Arial, sans-serif;
        text-align: center;
        text-shadow: 0 1px 2px #000;
        pointer-events: none;
      }

      #dota-ui-plus-mobile-command-controls {
        position: fixed;
        right: var(--dota-ui-plus-mobile-clean-command-right);
        bottom: var(--dota-ui-plus-mobile-clean-command-bottom);
        z-index: 1600;
        display: none;
        grid-template-columns: repeat(2, var(--dota-ui-plus-mobile-clean-command-size));
        grid-template-rows: repeat(3, var(--dota-ui-plus-mobile-clean-command-size));
        gap: var(--dota-ui-plus-mobile-clean-command-gap);
        pointer-events: none;
        touch-action: none;
        -webkit-tap-highlight-color: transparent;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #dota-ui-plus-mobile-command-controls {
        display: grid;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #join-btn {
        position: fixed !important;
        left: auto !important;
        right: var(--dota-ui-plus-mobile-clean-command-right) !important;
        top: auto !important;
        bottom: calc(
          var(--dota-ui-plus-mobile-clean-command-bottom)
          + var(--dota-ui-plus-mobile-clean-command-grid-height)
          + var(--dota-ui-plus-mobile-clean-command-gap)
        ) !important;
        z-index: 1600 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: var(--dota-ui-plus-mobile-clean-command-size) !important;
        min-width: var(--dota-ui-plus-mobile-clean-command-size) !important;
        max-width: var(--dota-ui-plus-mobile-clean-command-size) !important;
        min-height: var(--dota-ui-plus-mobile-clean-play-height) !important;
        height: var(--dota-ui-plus-mobile-clean-play-height) !important;
        margin: 0 !important;
        padding: 0 12px !important;
        box-sizing: border-box !important;
        border: 1px solid rgba(246, 223, 170, 0.34) !important;
        border-radius: 10px !important;
        background: rgba(0, 0, 0, 0.12) !important;
        color: rgba(255, 239, 184, 0.92) !important;
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.05),
          0 4px 14px rgba(0, 0, 0, 0.2) !important;
        font: 900 13px/1 Arial, sans-serif !important;
        letter-spacing: 0;
        text-align: center !important;
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.86) !important;
        text-transform: none !important;
        visibility: visible !important;
        pointer-events: auto !important;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      html[data-dota-ui-plus-mobile-clean="1"] body.in-game #join-btn,
      html[data-dota-ui-plus-mobile-clean="1"] #join-btn[data-dota-ui-plus-logged-playing="1"],
      html[data-dota-ui-plus-mobile-clean="1"] #join-btn[aria-hidden="true"] {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #join-btn:active {
        border-color: rgba(252, 211, 18, 0.9) !important;
        background: rgba(82, 63, 15, 0.24) !important;
        color: #fff8ca !important;
      }

      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-button {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: var(--dota-ui-plus-mobile-clean-command-size);
        height: var(--dota-ui-plus-mobile-clean-command-size);
        min-width: var(--dota-ui-plus-mobile-clean-command-size);
        min-height: var(--dota-ui-plus-mobile-clean-command-size);
        padding: 4px;
        box-sizing: border-box;
        border: 1px solid rgba(246, 223, 170, 0.34);
        border-radius: 10px;
        background: rgba(0, 0, 0, 0.12);
        color: rgba(255, 239, 184, 0.92);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.05),
          0 4px 14px rgba(0, 0, 0, 0.2);
        font-family: Arial, sans-serif;
        line-height: 1;
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.86);
        pointer-events: auto;
        touch-action: manipulation;
        user-select: none;
        cursor: pointer;
      }

      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-button:active {
        border-color: rgba(252, 211, 18, 0.9);
        background: rgba(26, 22, 12, 0.26);
        transform: scale(0.96);
      }

      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-button.active,
      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-button.dota-ui-plus-active-lane {
        border-color: rgba(252, 211, 18, 0.95);
        background: rgba(82, 63, 15, 0.24);
        box-shadow:
          inset 0 0 0 1px rgba(255, 241, 160, 0.3),
          0 0 16px rgba(252, 211, 18, 0.34),
          0 4px 14px rgba(0, 0, 0, 0.2);
        color: #fff8ca;
      }

      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-button.cooldown,
      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-button.disabled {
        opacity: 0.62;
      }

      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-source {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        overflow: hidden;
        color: currentColor;
        font-size: 13px;
        font-weight: 800;
        line-height: 1.05;
        letter-spacing: 0;
        text-align: center;
        text-transform: none;
        pointer-events: none;
      }

      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-source img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 7px;
      }

      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-button[data-command="sprint"] .dota-ui-plus-mobile-command-source,
      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-button[data-command="stroll"] .dota-ui-plus-mobile-command-source {
        font-size: 30px;
        line-height: 1;
      }

      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-source .move-btn-cooldown,
      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-source .move-btn-timer {
        display: none !important;
      }

      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-timer {
        position: absolute;
        inset: 0;
        z-index: 3;
        isolation: isolate;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-size: 18px;
        font-weight: 900;
        text-shadow: 0 1px 4px #000;
        pointer-events: none;
      }

      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-timer:not(:empty)::before {
        content: "";
        position: absolute;
        z-index: -1;
        width: 32px;
        height: 24px;
        border-radius: 999px;
        background: rgba(0, 0, 0, 0.58);
      }

      #dota-ui-plus-mobile-command-controls .dota-ui-plus-mobile-command-cooldown {
        position: absolute;
        inset: 0;
        z-index: 2;
        border-radius: inherit;
        pointer-events: none;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #chat-panel.dota-ui-plus-resizable {
        position: fixed !important;
        left: auto !important;
        right: var(--dota-ui-plus-mobile-clean-chat-right) !important;
        top: auto !important;
        bottom: var(--dota-ui-plus-mobile-clean-command-bottom) !important;
        z-index: 1600 !important;
        display: flex !important;
        visibility: visible !important;
        flex-direction: column !important;
        gap: 0 !important;
        width: var(--dota-ui-plus-mobile-clean-chat-width) !important;
        height: var(--dota-ui-plus-mobile-clean-chat-height) !important;
        min-width: min(150px, var(--dota-ui-plus-mobile-clean-chat-width)) !important;
        min-height: var(--dota-ui-plus-mobile-clean-chat-height) !important;
        max-width: var(--dota-ui-plus-mobile-clean-chat-width) !important;
        max-height: var(--dota-ui-plus-mobile-clean-chat-height) !important;
        pointer-events: auto !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #chat-panel.dota-ui-plus-resizable.collapsed {
        height: var(--dota-ui-plus-mobile-clean-chat-height) !important;
        min-height: var(--dota-ui-plus-mobile-clean-chat-height) !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #chat-panel.dota-ui-plus-chat-hidden {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"][data-dota-ui-plus-chat-hidden="1"] #chat-input-wrap,
      html[data-dota-ui-plus-mobile-clean="1"][data-dota-ui-plus-chat-hidden="1"] #chat-input,
      html[data-dota-ui-plus-mobile-clean="1"][data-dota-ui-plus-chat-hidden="1"] #chat-toggle {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #chat-panel.dota-ui-plus-resizable #chat-history {
        margin: 0 !important;
        border-bottom-left-radius: 0 !important;
        border-bottom-right-radius: 0 !important;
        pointer-events: auto !important;
        touch-action: pan-y !important;
        background-color: rgba(0, 0, 0, 0.58) !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #chat-panel.dota-ui-plus-resizable #chat-history.faded {
        background-color: rgba(0, 0, 0, 0.58) !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #chat-panel.dota-ui-plus-resizable #chat-history.faded .chat-msg {
        opacity: 1 !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #chat-panel.dota-ui-plus-resizable #chat-input-wrap {
        margin: 0 !important;
        pointer-events: auto !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #chat-panel.dota-ui-plus-resizable #chat-input {
        margin: 0 !important;
      }

      html[data-dota-ui-plus-mobile-clean="1"] #chat-panel.dota-ui-plus-resizable .dota-ui-plus-chat-resizer {
        display: none !important;
      }

      #dota-ui-plus-chat-toggle {
        position: fixed;
        right: var(--dota-ui-plus-mobile-clean-chat-right);
        bottom: var(--dota-ui-plus-mobile-clean-command-bottom);
        z-index: 1601;
        display: none;
        align-items: center;
        justify-content: center;
        width: var(--dota-ui-plus-mobile-clean-chat-toggle-size);
        height: var(--dota-ui-plus-mobile-clean-chat-toggle-size);
        min-width: var(--dota-ui-plus-mobile-clean-chat-toggle-size);
        min-height: var(--dota-ui-plus-mobile-clean-chat-toggle-size);
        padding: 0;
        box-sizing: border-box;
        border: 1px solid rgba(246, 223, 170, 0.42);
        border-radius: 10px;
        background: rgba(0, 0, 0, 0.42);
        color: rgba(246, 223, 170, 0.94);
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.05),
          0 5px 14px rgba(0, 0, 0, 0.32);
        cursor: pointer;
        pointer-events: auto;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      #dota-ui-plus-chat-toggle::before {
        content: "";
        position: relative;
        display: block;
        width: 19px;
        height: 14px;
        box-sizing: border-box;
        border: 2px solid currentColor;
        border-radius: 5px;
      }

      #dota-ui-plus-chat-toggle::after {
        content: "";
        position: absolute;
        left: 16px;
        bottom: 10px;
        width: 8px;
        height: 8px;
        box-sizing: border-box;
        border-left: 2px solid currentColor;
        border-bottom: 2px solid currentColor;
        transform: skew(-18deg);
        background: transparent;
      }

      #dota-ui-plus-chat-toggle:active {
        border-color: rgba(252, 211, 18, 0.9);
        background: rgba(82, 63, 15, 0.34);
        color: #fff8ca;
      }

      html[data-dota-ui-plus-mobile-clean="1"][data-dota-ui-plus-chat-hidden="1"] #dota-ui-plus-chat-toggle {
        display: flex;
      }
    `;

    (document.head || document.documentElement).appendChild(style);
  }

  function installMobileCameraJoystick() {
    if (window.__dotaUiPlusMobileCameraJoystickInstalled) return;
    window.__dotaUiPlusMobileCameraJoystickInstalled = true;

    const state = {
      active: false,
      pointerId: null,
      touchId: null,
      base: null,
      knob: null,
      vectorX: 0,
      vectorY: 0,
      centerX: 0,
      centerY: 0,
      frame: 0,
      lastFrameAt: 0
    };
    const pinchState = {
      active: false,
      distance: 0
    };

    const ensureJoystick = () => {
      if (state.base instanceof HTMLElement && document.body?.contains(state.base)) return state.base;
      if (!document.body) return null;

      const base = document.createElement("div");
      base.id = "dota-ui-plus-camera-joystick";
      base.setAttribute("role", "application");
      base.setAttribute("aria-label", "Camera movement");

      const knob = document.createElement("div");
      knob.className = "dota-ui-plus-camera-joystick-knob";
      base.appendChild(knob);

      base.addEventListener("pointerdown", event => startMobileCameraJoystick(event, state));
      base.addEventListener("pointermove", event => moveMobileCameraJoystick(event, state));
      base.addEventListener("pointerup", event => endMobileCameraJoystick(event, state));
      base.addEventListener("pointercancel", event => endMobileCameraJoystick(event, state));
      base.addEventListener("touchstart", event => startMobileCameraJoystickTouch(event, state), { passive: false });
      base.addEventListener("touchmove", event => moveMobileCameraJoystickTouch(event, state), { passive: false });
      base.addEventListener("touchend", event => endMobileCameraJoystickTouch(event, state), { passive: false });
      base.addEventListener("touchcancel", event => endMobileCameraJoystickTouch(event, state), { passive: false });
      base.addEventListener("contextmenu", event => event.preventDefault());

      document.body.appendChild(base);
      state.base = base;
      state.knob = knob;
      return base;
    };

    const sync = () => {
      ensureJoystick();
      if (!isMobileLayout()) {
        endMobileCameraJoystick(null, state);
        endMobileCameraPinch(pinchState);
      }
    };

    if (document.body) sync();
    else window.addEventListener("DOMContentLoaded", sync, { once: true });
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    window.addEventListener("touchstart", event => startMobileCameraPinch(event, pinchState), { capture: true, passive: false });
    window.addEventListener("touchmove", event => moveMobileCameraPinch(event, pinchState), { capture: true, passive: false });
    window.addEventListener("touchend", () => endMobileCameraPinch(pinchState), { capture: true, passive: true });
    window.addEventListener("touchcancel", () => endMobileCameraPinch(pinchState), { capture: true, passive: true });
  }

  function startMobileCameraPinch(event, state) {
    if (!isMobileLayout() || !state) return;

    const touches = getMobileCameraPinchTouches(event);
    if (touches.length < 2) return;

    const distance = getTouchDistance(touches[0], touches[1]);
    if (distance < MOBILE_CAMERA_PINCH_MIN_DISTANCE) return;

    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    state.active = true;
    state.distance = distance;
  }

  function moveMobileCameraPinch(event, state) {
    if (!isMobileLayout() || !state) return;

    const touches = getMobileCameraPinchTouches(event);
    if (touches.length < 2) {
      endMobileCameraPinch(state);
      return;
    }

    const distance = getTouchDistance(touches[0], touches[1]);
    if (distance < MOBILE_CAMERA_PINCH_MIN_DISTANCE) return;

    if (!state.active || state.distance <= 0) {
      startMobileCameraPinch(event, state);
      return;
    }

    if (event.cancelable) event.preventDefault();
    event.stopPropagation();

    const rawMultiplier = distance / state.distance;
    const multiplier = clamp(
      rawMultiplier,
      1 / MOBILE_CAMERA_PINCH_MAX_FRAME_MULTIPLIER,
      MOBILE_CAMERA_PINCH_MAX_FRAME_MULTIPLIER
    );
    state.distance = distance;

    if (Math.abs(Math.log(multiplier)) < 0.004) return;
    postMinimapCameraZoom(multiplier);
  }

  function endMobileCameraPinch(state) {
    if (!state) return;
    state.active = false;
    state.distance = 0;
  }

  function getMobileCameraPinchTouches(event) {
    if (!event?.touches || event.touches.length < 2) return [];
    return Array.from(event.touches)
      .filter(touch => isMobileCameraPinchTouch(touch))
      .slice(0, 2);
  }

  function isMobileCameraPinchTouch(touch) {
    if (!touch || !Number.isFinite(touch.clientX) || !Number.isFinite(touch.clientY)) return false;

    const target = touch.target;
    if (
      target instanceof Element &&
      target.closest([
        "#dota-ui-plus-camera-joystick",
        "#camera-buttons",
        "#dota-ui-plus-mobile-ability-controls",
        "#dota-ui-plus-mobile-command-controls",
        "#dota-ui-plus-mobile-top-menu",
        "#dota-ui-plus-chat-toggle",
        "#chat-panel"
      ].join(","))
    ) {
      return false;
    }

    const canvas = findGameCanvas();
    if (!(canvas instanceof HTMLCanvasElement)) return false;

    const rect = canvas.getBoundingClientRect();
    return rect.width > 0 &&
      rect.height > 0 &&
      touch.clientX >= rect.left &&
      touch.clientX <= rect.right &&
      touch.clientY >= rect.top &&
      touch.clientY <= rect.bottom;
  }

  function getTouchDistance(left, right) {
    return Math.hypot(left.clientX - right.clientX, left.clientY - right.clientY);
  }

  function startMobileCameraJoystick(event, state) {
    if (!isMobileLayout() || !(event.currentTarget instanceof HTMLElement)) return;

    event.preventDefault();
    event.stopPropagation();

    beginMobileCameraJoystick(state, event.currentTarget, event.pointerId, null);
    state.base.setPointerCapture?.(event.pointerId);
  }

  function beginMobileCameraJoystick(state, base, pointerId, touchId) {
    state.active = true;
    state.pointerId = pointerId;
    state.touchId = touchId;
    state.base = base;
    state.knob = state.base.querySelector(".dota-ui-plus-camera-joystick-knob");
    setMobileCameraJoystickCenter(state);
    state.vectorX = 0;
    state.vectorY = 0;
    state.lastFrameAt = performance.now();
    state.base.classList.add("active");

    setMobileCameraJoystickKnob(state, 0, 0);
    scheduleMobileCameraJoystickFrame(state);
  }

  function moveMobileCameraJoystick(event, state) {
    if (!state.active || event.pointerId !== state.pointerId) return;

    event.preventDefault();
    event.stopPropagation();
    updateMobileCameraJoystickVector(event, state);
  }

  function endMobileCameraJoystick(event, state) {
    if (!state.active && !state.base) return;
    if (event && event.pointerId !== state.pointerId) return;

    if (event) {
      event.preventDefault();
      event.stopPropagation();
      if (event.type === "pointercancel" && event.pointerType === "touch") return;
      try {
        state.base?.releasePointerCapture?.(event.pointerId);
      } catch {
        // The pointer may already be released by the browser.
      }
    }

    state.active = false;
    state.pointerId = null;
    state.touchId = null;
    state.vectorX = 0;
    state.vectorY = 0;
    state.centerX = 0;
    state.centerY = 0;
    state.base?.classList.remove("active");
    setMobileCameraJoystickKnob(state, 0, 0);

    if (state.frame) {
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    }
  }

  function updateMobileCameraJoystickVector(event, state) {
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
    updateMobileCameraJoystickVectorFromClient(event.clientX, event.clientY, state);
  }

  function updateMobileCameraJoystickVectorFromClient(clientX, clientY, state) {
    const bounds = getMobileCameraJoystickBounds(state);
    if (!bounds) return;

    const centerX = Number.isFinite(state.centerX) && state.centerX > 0 ? state.centerX : bounds.centerX;
    const centerY = Number.isFinite(state.centerY) && state.centerY > 0 ? state.centerY : bounds.centerY;
    const rawX = clientX - centerX;
    const rawY = clientY - centerY;
    const maxOffset = bounds.knobOffset;
    const length = Math.hypot(rawX, rawY);
    const knobScale = length > maxOffset && length > 0 ? maxOffset / length : 1;
    const offsetX = rawX * knobScale;
    const offsetY = rawY * knobScale;
    const normalizedLength = Math.min(1, length / maxOffset);
    const directionScale = normalizedLength < MOBILE_CAMERA_JOYSTICK_MIN_DEADZONE
      ? 0
      : Math.pow(
          (normalizedLength - MOBILE_CAMERA_JOYSTICK_MIN_DEADZONE) / (1 - MOBILE_CAMERA_JOYSTICK_MIN_DEADZONE),
          MOBILE_CAMERA_JOYSTICK_RESPONSE_EXPONENT
        );
    const directionX = length > 0 ? rawX / length : 0;
    const directionY = length > 0 ? rawY / length : 0;

    state.vectorX = directionX * directionScale;
    state.vectorY = directionY * directionScale;
    setMobileCameraJoystickKnob(state, offsetX, offsetY);
  }

  function startMobileCameraJoystickTouch(event, state) {
    if (!isMobileLayout() || !(event.currentTarget instanceof HTMLElement)) return;
    const touch = event.changedTouches?.[0] || event.touches?.[0];
    if (!touch) return;

    if (event.cancelable) event.preventDefault();
    event.stopPropagation();

    if (state.active) {
      if (state.touchId === null) state.touchId = touch.identifier;
      return;
    }

    beginMobileCameraJoystick(state, event.currentTarget, null, touch.identifier);
  }

  function moveMobileCameraJoystickTouch(event, state) {
    if (!state.active) return;
    const touch = getMobileCameraJoystickTouch(event, state);
    if (!touch) return;

    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    updateMobileCameraJoystickVectorFromClient(touch.clientX, touch.clientY, state);
  }

  function endMobileCameraJoystickTouch(event, state) {
    if (!state.active) return;
    const touchId = state.touchId;
    const ended = touchId === null
      ? !event.touches || event.touches.length === 0
      : Array.from(event.changedTouches || []).some(touch => touch.identifier === touchId);
    if (!ended) return;

    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    endMobileCameraJoystick(null, state);
  }

  function getMobileCameraJoystickTouch(event, state) {
    if (state.touchId === null) return event.touches?.[0] || null;
    return Array.from(event.touches || []).find(touch => touch.identifier === state.touchId) || null;
  }

  function setMobileCameraJoystickCenter(state) {
    const bounds = getMobileCameraJoystickBounds(state);
    if (!bounds) return;
    state.centerX = bounds.centerX;
    state.centerY = bounds.centerY;
  }

  function getMobileCameraJoystickBounds(state) {
    if (!(state.base instanceof HTMLElement)) return null;

    const rect = state.base.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const knobSize = state.knob instanceof HTMLElement
      ? Math.max(state.knob.offsetWidth || 0, state.knob.offsetHeight || 0)
      : MOBILE_CAMERA_JOYSTICK_KNOB_SIZE;
    const radius = Math.max(1, Math.min(rect.width, rect.height) / 2);
    const knobOffset = Math.max(1, radius - knobSize / 2);

    return {
      centerX: rect.left + rect.width / 2,
      centerY: rect.top + rect.height / 2,
      knobOffset
    };
  }

  function setMobileCameraJoystickKnob(state, x, y) {
    if (!(state.knob instanceof HTMLElement)) return;
    state.knob.style.transform = `translate(-50%, -50%) translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

  function scheduleMobileCameraJoystickFrame(state) {
    if (state.frame || !state.active) return;
    state.frame = requestAnimationFrame(now => runMobileCameraJoystickFrame(now, state));
  }

  function runMobileCameraJoystickFrame(now, state) {
    state.frame = 0;
    if (!state.active) return;

    if (state.vectorX !== 0 || state.vectorY !== 0) {
      const elapsedMs = clamp(now - state.lastFrameAt, 0, 80);
      const camera = getMinimapCameraViewportWorldRect(LIVE_STATE.minimapCamera);
      const speed = getMobileCameraJoystickPanSpeed(camera);
      const deltaX = state.vectorX * speed * elapsedMs / 1000;
      const deltaY = state.vectorY * speed * elapsedMs / 1000;

      if (camera) {
        const center = clampCameraCenter(
          camera.x + camera.width / 2 + deltaX,
          camera.y + camera.height / 2 + deltaY,
          camera
        );
        LIVE_STATE.minimapCamera = {
          ...(LIVE_STATE.minimapCamera || {}),
          x: center.x - camera.width / 2,
          y: center.y - camera.height / 2,
          width: camera.width,
          height: camera.height,
          bounds: camera.bounds,
          updatedAt: Date.now()
        };
        postMinimapCameraJoystickPan(deltaX, deltaY);
      } else {
        postMinimapCameraNudge(deltaX, deltaY);
      }
    }

    state.lastFrameAt = now;
    scheduleMobileCameraJoystickFrame(state);
  }

  function getMobileCameraJoystickPanSpeed(camera) {
    const visibleSpan = Math.max(finiteNumber(camera?.width) || 0, finiteNumber(camera?.height) || 0);
    return Math.max(MOBILE_CAMERA_JOYSTICK_BASE_SPEED, visibleSpan * 1.15);
  }

  function clampCameraCenter(centerX, centerY, camera) {
    const halfWidth = Math.max(0, (finiteNumber(camera?.width) || 0) / 2);
    const halfHeight = Math.max(0, (finiteNumber(camera?.height) || 0) / 2);
    const bounds = getCanonicalCameraBounds(camera?.bounds);
    const rawBoundsX = bounds?.x ?? 0;
    const rawBoundsY = bounds?.y ?? 0;
    const rawBoundsWidth = bounds?.width ?? WORLD_WIDTH;
    const rawBoundsHeight = bounds?.height ?? WORLD_HEIGHT;
    const minX = rawBoundsWidth <= halfWidth * 2
      ? rawBoundsX + rawBoundsWidth / 2
      : rawBoundsX + halfWidth;
    const minY = rawBoundsHeight <= halfHeight * 2
      ? rawBoundsY + rawBoundsHeight / 2
      : rawBoundsY + halfHeight;
    const maxX = rawBoundsWidth <= halfWidth * 2
      ? minX
      : rawBoundsX + rawBoundsWidth - halfWidth;
    const maxY = rawBoundsHeight <= halfHeight * 2
      ? minY
      : rawBoundsY + rawBoundsHeight - halfHeight;

    return {
      x: clamp(centerX, minX, maxX),
      y: clamp(centerY, minY, maxY)
    };
  }

  function getCanonicalCameraBounds(rawBounds) {
    const bounds = normalizeMinimapCameraBounds(rawBounds);
    if (!bounds) {
      return { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT };
    }

    const minX = Math.min(0, bounds.x);
    const minY = Math.min(0, bounds.y);
    const maxX = Math.max(WORLD_WIDTH, bounds.x + bounds.width);
    const maxY = Math.max(WORLD_HEIGHT, bounds.y + bounds.height);
    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY
    };
  }

  function normalizeMinimapCameraBounds(rawBounds) {
    if (!rawBounds || typeof rawBounds !== "object") return null;
    const x = finiteNumber(rawBounds.x) ?? 0;
    const y = finiteNumber(rawBounds.y) ?? 0;
    const width = finiteNumber(rawBounds.width);
    const height = finiteNumber(rawBounds.height);
    if (width === null || height === null || width <= 0 || height <= 0) return null;
    return { x, y, width, height };
  }

  function installMobileCommandControls() {
    if (window.__dotaUiPlusMobileCommandControlsInstalled) return;
    window.__dotaUiPlusMobileCommandControlsInstalled = true;

    const sync = () => {
      ensureMobileCommandControls();
      syncMobileCommandControls();
    };

    if (document.body) sync();
    else window.addEventListener("DOMContentLoaded", sync, { once: true });
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    window.setInterval(syncMobileCommandControls, 250);
  }

  function ensureMobileCommandControls() {
    if (document.getElementById("dota-ui-plus-mobile-command-controls")) return;
    if (!document.body) return;

    const panel = document.createElement("div");
    panel.id = "dota-ui-plus-mobile-command-controls";
    panel.setAttribute("aria-label", "Hero commands");

    const controls = [
      { command: "recall", label: "Recall", column: 1, row: 1 },
      { command: "sprint", label: "Sprint", column: 1, row: 2 },
      { command: "stroll", label: "Stroll", column: 1, row: 3 },
      { lane: "top", label: "Top lane", column: 2, row: 1 },
      { lane: "mid", label: "Middle lane", column: 2, row: 2 },
      { lane: "bot", label: "Bottom lane", column: 2, row: 3 }
    ];

    for (const control of controls) {
      panel.appendChild(createMobileCommandButton(control));
    }

    panel.addEventListener("pointerdown", stopMobileCommandControlEvent);
    panel.addEventListener("click", handleMobileCommandControlClick);

    document.body.appendChild(panel);
  }

  function createMobileCommandButton(control) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dota-ui-plus-mobile-command-button";
    button.style.gridColumn = String(control.column);
    button.style.gridRow = String(control.row);
    button.setAttribute("aria-label", control.label);
    button.title = control.label;

    if (control.command) button.dataset.command = control.command;
    if (control.lane) button.dataset.lane = control.lane;

    const source = document.createElement("span");
    source.className = "dota-ui-plus-mobile-command-source";
    source.setAttribute("aria-hidden", "true");

    const cooldown = document.createElement("span");
    cooldown.className = "dota-ui-plus-mobile-command-cooldown";
    cooldown.setAttribute("aria-hidden", "true");

    const timer = document.createElement("span");
    timer.className = "dota-ui-plus-mobile-command-timer";
    timer.setAttribute("aria-hidden", "true");

    button.append(source, cooldown, timer);
    return button;
  }

  function stopMobileCommandControlEvent(event) {
    if (event.target instanceof Element && event.target.closest(".dota-ui-plus-mobile-command-button")) {
      event.stopPropagation();
    }
  }

  function handleMobileCommandControlClick(event) {
    const button = event.target instanceof Element
      ? event.target.closest(".dota-ui-plus-mobile-command-button")
      : null;
    if (!(button instanceof HTMLElement)) return;

    event.preventDefault();
    event.stopPropagation();

    const source = getMobileCommandSource(button);
    if (source instanceof HTMLElement) {
      source.click();
      if (button.dataset.lane) setActiveLaneButton(source);
    }

    syncMobileCommandControls();
    window.setTimeout(syncMobileCommandControls, 0);
    window.setTimeout(syncMobileCommandControls, 120);
  }

  function getMobileCommandSource(button) {
    if (!(button instanceof HTMLElement)) return null;
    if (button.dataset.lane) {
      return document.querySelector(`#lane-switcher .lane-btn[data-lane="${selectorAttributeValue(button.dataset.lane)}"]`);
    }
    if (button.dataset.command === "recall") return document.getElementById("hud-recall");
    if (button.dataset.command === "sprint" || button.dataset.command === "stroll") {
      return document.querySelector(`#move-switcher .move-btn[data-move="${selectorAttributeValue(button.dataset.command)}"]`);
    }
    return null;
  }

  function syncMobileCommandControls(panel = document.getElementById("dota-ui-plus-mobile-command-controls")) {
    if (!(panel instanceof HTMLElement)) return;

    const hero = resolveMoveSwitcherHero(resolveSelectedHudHero());
    syncMobileLaneControls(panel, hero);
    syncMobileRecallControl(panel, hero);
    syncMobileMoveControl(panel, "sprint", hero);
    syncMobileMoveControl(panel, "stroll", hero);
  }

  function syncMobileLaneControls(panel, hero) {
    const switcher = document.getElementById("lane-switcher");
    const activeLane = LANES.includes(hero?.lane)
      ? hero.lane
      : getActiveLaneFromSwitcher(switcher);

    for (const lane of LANES) {
      const button = panel.querySelector(`.dota-ui-plus-mobile-command-button[data-lane="${selectorAttributeValue(lane)}"]`);
      const source = switcher instanceof HTMLElement
        ? switcher.querySelector(`.lane-btn[data-lane="${selectorAttributeValue(lane)}"]`)
        : null;
      syncMobileCommandButtonSource(button, source, lane);
      syncMobileCommandButtonState(button, {
        active: lane === activeLane,
        disabled: !(source instanceof HTMLElement),
        timer: "",
        cooldownBackground: ""
      });
    }
  }

  function getActiveLaneFromSwitcher(switcher) {
    if (!(switcher instanceof HTMLElement)) return null;
    const active = switcher.querySelector(".lane-btn.dota-ui-plus-active-lane[data-lane], .lane-btn.active[data-lane]");
    if (active instanceof HTMLElement && LANES.includes(active.dataset.lane)) return active.dataset.lane;
    return LANES.includes(switcher.dataset.dotaUiPlusActiveLane) ? switcher.dataset.dotaUiPlusActiveLane : null;
  }

  function syncMobileRecallControl(panel, hero) {
    const button = panel.querySelector('.dota-ui-plus-mobile-command-button[data-command="recall"]');
    const source = document.getElementById("hud-recall");
    const cooldownMs = Math.max(0, finiteNumber(hero?.recallCooldownMs) ?? 0);
    const disabled = !(source instanceof HTMLElement) || hero?.alive === false;

    syncMobileCommandButtonSource(button, source, "recall");
    syncMobileCommandButtonState(button, {
      cooldown: cooldownMs > 0,
      disabled,
      timer: cooldownMs > 0 ? `${Math.ceil(cooldownMs / 1000)}` : "",
      cooldownBackground: cooldownMs > 0 ? buildMobileCommandCooldownBackground(cooldownMs, RECALL_COOLDOWN_MS) : ""
    });
  }

  function syncMobileMoveControl(panel, move, hero) {
    const button = panel.querySelector(`.dota-ui-plus-mobile-command-button[data-command="${selectorAttributeValue(move)}"]`);
    const source = document.querySelector(`#move-switcher .move-btn[data-move="${selectorAttributeValue(move)}"]`);
    syncMobileCommandButtonSource(button, source, move);

    const activeMs = Math.max(0, finiteNumber(hero?.[`${move}RemainingMs`]) ?? 0);
    const cooldownMs = Math.max(0, finiteNumber(hero?.[`${move}CooldownMs`]) ?? 0);
    const cooldownTotal = getMoveCooldownTotalMs(hero);
    const fallbackTimer = activeMs > 0
      ? `${Math.ceil(activeMs / 1000)}`
      : cooldownMs > 0
        ? `${Math.ceil(cooldownMs / 1000)}`
        : "";
    const fallbackCooldownBackground = cooldownMs > 0
      ? buildMobileCommandCooldownBackground(cooldownMs, cooldownTotal)
      : "";

    if (source instanceof HTMLElement) {
      const cooldown = source.querySelector(".move-btn-cooldown");
      const timer = source.querySelector(".move-btn-timer");
      const timerText = timer instanceof HTMLElement ? normalizeWhitespace(timer.textContent) : "";
      const cooldownBackground = cooldown instanceof HTMLElement ? cooldown.style.background : "";
      const active = source.classList.contains("active") || activeMs > 0;
      const onCooldown = source.classList.contains("cooldown") || (!active && cooldownMs > 0);
      syncMobileCommandButtonState(button, {
        active,
        cooldown: onCooldown,
        disabled: source.classList.contains("disabled"),
        timer: timerText || fallbackTimer,
        cooldownBackground: cooldownBackground || (!active ? fallbackCooldownBackground : "")
      });
      return;
    }

    syncMobileCommandButtonState(button, {
      active: activeMs > 0,
      cooldown: cooldownMs > 0,
      disabled: !hero || hero.alive === false,
      timer: fallbackTimer,
      cooldownBackground: fallbackCooldownBackground
    });
  }

  function syncMobileCommandButtonSource(button, source, fallbackKey) {
    if (!(button instanceof HTMLElement)) return;
    const target = button.querySelector(".dota-ui-plus-mobile-command-source");
    if (!(target instanceof HTMLElement)) return;

    const useMoveIcon = fallbackKey === "sprint" || fallbackKey === "stroll";
    const signature = useMoveIcon
      ? `icon:${fallbackKey}`
      : source instanceof HTMLElement
      ? `${fallbackKey || ""}:${getMobileCommandSourceSignature(source)}`
      : `fallback:${fallbackKey || ""}`;
    if (target.dataset.sourceSignature === signature) return;
    target.dataset.sourceSignature = signature;
    target.replaceChildren();

    const image = !useMoveIcon && source instanceof HTMLElement ? source.querySelector("img") : null;
    if (image instanceof HTMLImageElement) {
      const clone = image.cloneNode(true);
      clone.removeAttribute("id");
      clone.draggable = false;
      target.appendChild(clone);
      return;
    }

    target.textContent = getMobileCommandFallbackLabel(fallbackKey);
  }

  function getMobileCommandSourceSignature(source) {
    if (!(source instanceof HTMLElement)) return "";
    const image = source.querySelector("img");
    if (image instanceof HTMLImageElement) return image.currentSrc || image.src || image.outerHTML;
    return normalizeWhitespace(source.textContent);
  }

  function getMobileCommandFallbackLabel(key) {
    if (key === "top") return "Top";
    if (key === "mid") return "Mid";
    if (key === "bot") return "Bot";
    if (key === "recall") return "Recall";
    if (key === "sprint") return "🐇";
    if (key === "stroll") return "🐢";
    return "";
  }

  function buildMobileCommandCooldownBackground(remainingMs, totalMs) {
    const remaining = Math.max(0, finiteNumber(remainingMs) ?? 0);
    const total = Math.max(1, finiteNumber(totalMs) ?? 1);
    const angle = clamp(remaining / total, 0, 1) * 360;
    return `conic-gradient(from 0deg, rgba(0,0,0,0.7) ${angle}deg, transparent ${angle}deg)`;
  }

  function syncMobileCommandButtonState(button, state) {
    if (!(button instanceof HTMLElement)) return;

    button.classList.toggle("active", !!state.active);
    button.classList.toggle("cooldown", !!state.cooldown);
    button.classList.toggle("disabled", !!state.disabled);
    button.setAttribute("aria-pressed", state.active ? "true" : "false");
    button.setAttribute("aria-disabled", state.disabled ? "true" : "false");

    const timer = button.querySelector(".dota-ui-plus-mobile-command-timer");
    if (timer instanceof HTMLElement) timer.textContent = state.timer || "";

    const cooldown = button.querySelector(".dota-ui-plus-mobile-command-cooldown");
    if (cooldown instanceof HTMLElement) cooldown.style.background = state.cooldownBackground || "";
  }

  function installMobileAbilityControls() {
    if (window.__dotaUiPlusMobileAbilityControlsInstalled) return;
    window.__dotaUiPlusMobileAbilityControlsInstalled = true;

    const sync = () => {
      ensureMobileAbilityControls();
      syncMobileAbilityControls();
    };

    if (document.body) sync();
    else window.addEventListener("DOMContentLoaded", sync, { once: true });
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    window.setInterval(syncMobileAbilityControls, 250);
  }

  function ensureMobileAbilityControls() {
    if (document.getElementById("dota-ui-plus-mobile-ability-controls")) return;
    if (!document.body) return;

    const panel = document.createElement("div");
    panel.id = "dota-ui-plus-mobile-ability-controls";
    panel.setAttribute("aria-label", "Hero abilities");

    const positions = [
      { kind: "item", column: 1, row: 1 },
      { kind: "ability", column: 2, row: 1 },
      { kind: "ability", column: 3, row: 1 },
      { kind: "ability", column: 4, row: 1 },
      { kind: "ability", column: 5, row: 1 },
      { kind: "ability", column: 6, row: 1 }
    ];

    let abilityIndex = 0;
    positions.forEach(position => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "dota-ui-plus-mobile-ability-button empty";
      button.style.gridColumn = String(position.column);
      button.style.gridRow = String(position.row);
      if (position.kind === "item") {
        button.dataset.mobileItem = "equipped";
        button.setAttribute("aria-label", "Equipped item");
      } else {
        button.dataset.index = String(abilityIndex);
        abilityIndex += 1;
        button.setAttribute("aria-label", "Ability");
      }

      const source = document.createElement("span");
      source.className = "dota-ui-plus-mobile-ability-source";
      source.setAttribute("aria-hidden", "true");
      button.appendChild(source);
      panel.appendChild(button);
    });

    const heroName = document.createElement("div");
    heroName.className = "dota-ui-plus-mobile-hero-name";
    heroName.setAttribute("aria-hidden", "true");
    heroName.hidden = true;
    panel.appendChild(heroName);

    const resources = document.createElement("div");
    resources.className = "dota-ui-plus-mobile-resource-bars";
    resources.setAttribute("aria-label", "Selected player health and experience");
    resources.hidden = true;
    panel.appendChild(resources);

    installMobileAbilityControlEventGuards(panel);
    panel.addEventListener("click", handleMobileAbilityControlClick);
    document.body.appendChild(panel);
  }

  function installMobileAbilityControlEventGuards(panel) {
    if (!(panel instanceof HTMLElement) || panel.dataset.dotaUiPlusEventGuards === "1") return;
    panel.dataset.dotaUiPlusEventGuards = "1";

    [
      "pointerdown",
      "pointerup",
      "pointercancel",
      "mousedown",
      "mouseup",
      "touchstart",
      "touchmove",
      "touchend",
      "touchcancel",
      "contextmenu"
    ].forEach(type => {
      panel.addEventListener(type, consumeMobileAbilityControlEvent, {
        capture: true,
        passive: false
      });
    });
  }

  function consumeMobileAbilityControlEvent(event) {
    if (!isMobileAbilityControlEvent(event)) return;
    if (shouldPreventMobileAbilityControlDefault(event) && event.cancelable) event.preventDefault();
    event.stopPropagation();
  }

  function shouldPreventMobileAbilityControlDefault(event) {
    return event.type === "touchmove" ||
      event.type === "pointercancel" ||
      event.type === "touchcancel" ||
      event.type === "contextmenu";
  }

  function isMobileAbilityControlEvent(event) {
    const target = event.target;
    if (!(target instanceof Element)) return false;
    if (target.closest(".dota-ui-plus-mobile-ability-button")) return true;
    const panel = target.closest("#dota-ui-plus-mobile-ability-controls");
    return panel instanceof HTMLElement && !target.closest(".dota-ui-plus-mobile-hero-name");
  }

  function handleMobileAbilityControlClick(event) {
    const button = event.target instanceof Element
      ? event.target.closest(".dota-ui-plus-mobile-ability-button")
      : null;
    if (!(button instanceof HTMLElement)) return;

    event.preventDefault();
    event.stopPropagation();

    // While inspecting another hero (clicked on screen or via a top-bar icon),
    // the controls are a read-only mirror — they must not level or cast the
    // logged player's own abilities.
    const panel = button.closest("#dota-ui-plus-mobile-ability-controls");
    if (panel instanceof HTMLElement && panel.dataset.focusMode === "inspect") return;

    if (button.dataset.mobileItem === "equipped") {
      const source = document.getElementById("hud-inventory-slot");
      if (source instanceof HTMLElement) source.click();
      syncMobileAbilityControls();
      window.setTimeout(syncMobileAbilityControls, 0);
      window.setTimeout(syncMobileAbilityControls, 120);
      return;
    }

    const ability = button.dataset.ability;
    if (!ability) return;

    const source = document.querySelector(`#dota-ui-plus-class-skills .dota-ui-plus-class-skill[data-ability="${selectorAttributeValue(ability)}"]`);
    if (source instanceof HTMLElement && source.classList.contains("levelable")) {
      source.click();
    } else {
      clickAbilityChoiceById(ability);
    }

    syncMobileAbilityControls();
    window.setTimeout(syncMobileAbilityControls, 0);
    window.setTimeout(syncMobileAbilityControls, 120);
  }

  function syncMobileAbilityControls(panel = document.getElementById("dota-ui-plus-mobile-ability-controls")) {
    if (!(panel instanceof HTMLElement)) return;

    // The controls follow whichever hero is "focused": the one pinned by
    // clicking a hero on screen or its top-bar icon, otherwise the game's own
    // selected hero. When it matches the live selection we mirror the game's
    // HUD nodes (interactive, live item cooldown); otherwise we render the
    // focused hero from the live snapshot as a read-only inspector.
    const focusHero = getMobileFocusHero();
    const liveSelection = isMobileFocusLiveSelection(focusHero);
    panel.dataset.focusMode = liveSelection ? "live" : "inspect";

    syncMobileHeroNameLabel(panel, focusHero);
    syncMobileHeroResourceBars(panel, focusHero);

    let skills;
    let itemSource;
    if (liveSelection) {
      skills = Array.from(document.querySelectorAll("#dota-ui-plus-class-skills .dota-ui-plus-class-skill[data-ability]"))
        .filter(skill => skill instanceof HTMLElement);
      itemSource = document.getElementById("hud-inventory-slot");
    } else {
      const focusSource = updateMobileFocusSource(focusHero);
      skills = focusSource
        ? Array.from(focusSource.skills.querySelectorAll(".dota-ui-plus-class-skill[data-ability]"))
            .filter(skill => skill instanceof HTMLElement)
        : [];
      itemSource = focusSource ? focusSource.item : null;
    }

    const itemButton = panel.querySelector('.dota-ui-plus-mobile-ability-button[data-mobile-item="equipped"]');
    const buttons = Array.from(panel.querySelectorAll(".dota-ui-plus-mobile-ability-button:not([data-mobile-item])"));

    syncMobileItemButton(itemButton, itemSource, focusHero);

    buttons.forEach((button, index) => {
      if (!(button instanceof HTMLElement)) return;
      syncMobileAbilityButton(button, skills[index] instanceof HTMLElement ? skills[index] : null);
    });
  }

  // The focused hero is set by clicking a hero on screen or its top-bar icon,
  // falling back to the game's currently selected hero when nothing is focused.
  function getMobileFocusHero() {
    if (PLAYER_TOOLTIP.focusedHeroName) {
      const focused = getHeroByRenderedName(PLAYER_TOOLTIP.focusedHeroName) ||
        LIVE_STATE.heroesByName.get(PLAYER_TOOLTIP.focusedHeroName);
      if (focused) return focused;
    }
    return resolveSelectedHudHero();
  }

  function isMobileFocusLiveSelection(focusHero) {
    if (!PLAYER_TOOLTIP.focusedHeroName) return true;
    const selectedName = normalizeRenderedHeroName(readHudHeroName()).toLowerCase();
    const focusName = normalizeRenderedHeroName(focusHero?.name || "").toLowerCase();
    return !!focusName && focusName === selectedName;
  }

  function syncMobileHeroNameLabel(panel, hero) {
    const label = panel.querySelector(".dota-ui-plus-mobile-hero-name");
    if (!(label instanceof HTMLElement)) return;

    const name = normalizeRenderedHeroName(hero?.name || "");
    if (!name) {
      label.hidden = true;
      label.dataset.dotaUiPlusSignature = "";
      label.replaceChildren();
      return;
    }
    renderMobileHeroIdentityLabel(label, hero, name);
    label.hidden = false;
  }

  function renderMobileHeroIdentityLabel(label, hero, name) {
    const level = Math.max(0, Math.round(finiteNumber(hero?.level) ?? 0));
    const tier = hero ? getMmrRankTier(hero.mmr) : null;
    const signature = [
      name,
      level,
      tier?.key || "",
      roundedNumberSignature(hero?.mmr)
    ].join("|");
    if (label.dataset.dotaUiPlusSignature === signature) return;

    label.dataset.dotaUiPlusSignature = signature;
    const fragment = document.createDocumentFragment();

    if (tier) {
      const icon = document.createElement("img");
      icon.className = "dota-ui-plus-rank-icon";
      icon.decoding = "async";
      icon.draggable = false;
      icon.dataset.rankTier = tier.key;
      icon.src = getRankIconSrc(tier);
      icon.alt = tier.label;
      fragment.appendChild(icon);
    }

    if (level > 0) {
      const badge = document.createElement("span");
      badge.className = "dota-ui-plus-mobile-hero-level";
      badge.textContent = `Lv${level}`;
      fragment.appendChild(badge);
    }

    const text = document.createElement("span");
    text.className = "dota-ui-plus-mobile-hero-name-text";
    text.textContent = name;
    fragment.appendChild(text);

    label.replaceChildren(fragment);
  }

  function syncMobileHeroResourceBars(panel, hero) {
    const bars = panel.querySelector(".dota-ui-plus-mobile-resource-bars");
    if (!(bars instanceof HTMLElement)) return;

    const name = normalizeRenderedHeroName(hero?.name || "");
    if (!name) {
      bars.hidden = true;
      bars.replaceChildren();
      return;
    }

    bars.hidden = false;
    const hp = getSelectedHeroHpState(hero, name);
    const xp = getSelectedHeroXpState(hero);
    syncHudResourceBar(bars, "hp", "HP", hp.current, hp.max);
    syncHudResourceBar(bars, "xp", "XP", xp.current, xp.max);
  }

  // Off-screen mirror that renders the focused hero's abilities and equipped
  // item the same way the desktop class-skill row does, so the existing button
  // clone path can consume it unchanged. Ability cooldowns come from the live
  // snapshot; the equipped-item cooldown is only known for the local player's
  // HUD, so inspected heroes show the item icon without a cooldown.
  function ensureMobileFocusSource() {
    let source = document.getElementById("dota-ui-plus-mobile-focus-source");
    if (source instanceof HTMLElement) return source;
    if (!document.body) return null;

    source = document.createElement("div");
    source.id = "dota-ui-plus-mobile-focus-source";
    source.setAttribute("aria-hidden", "true");
    source.style.cssText = "position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none;";

    const skills = document.createElement("div");
    skills.className = "dota-ui-plus-mobile-focus-skills";
    const item = document.createElement("div");
    item.className = "dota-ui-plus-mobile-focus-item";
    source.append(skills, item);
    document.body.appendChild(source);
    return source;
  }

  function updateMobileFocusSource(hero) {
    const source = ensureMobileFocusSource();
    if (!source) return null;

    const skills = source.querySelector(".dota-ui-plus-mobile-focus-skills");
    const item = source.querySelector(".dota-ui-plus-mobile-focus-item");
    if (!(skills instanceof HTMLElement) || !(item instanceof HTMLElement)) return null;

    const skillIds = getAvailableSkillIds(hero);
    const learnedById = buildLearnedAbilityMap(hero?.abilities || []);
    const learnedSignature = Array.from(learnedById.entries())
      .map(([id, ability]) => `${id}:${ability.level}`)
      .sort()
      .join(",");
    const skillSignature = `${hero?.heroClass || ""}|${hero?.skin || ""}|${skillIds.join(",")}|${learnedSignature}`;
    if (skills.dataset.signature !== skillSignature) {
      skills.dataset.signature = skillSignature;
      skills.innerHTML = skillIds
        .map(id => renderClassSkillIcon(id, hero, learnedById, new Set(), new Map()))
        .join("");
    }
    syncClassSkillCooldowns(skills, learnedById);

    const equippedItem = typeof hero?.equippedItem === "string" ? hero.equippedItem : "";
    if (item.dataset.signature !== equippedItem) {
      item.dataset.signature = equippedItem;
      item.innerHTML = equippedItem
        ? `<img src="${escapeAttribute(equippedItemIconSrc(equippedItem))}" alt="">`
        : "";
    }

    return { skills, item };
  }

  function equippedItemIconSrc(itemId) {
    return `/assets/${itemId}.png`;
  }

  function syncMobileItemButton(button, source, hero) {
    const target = button instanceof HTMLElement ? button.querySelector(".dota-ui-plus-mobile-ability-source") : null;
    if (!(button instanceof HTMLElement) || !(target instanceof HTMLElement)) return;

    // Hide the slot entirely when there is nothing to mirror: either the game
    // has no inventory slot at all, or the hero simply has no item equipped.
    if (!(source instanceof HTMLElement) || !mobileItemSlotHasItem(source, hero)) {
      button.classList.add("empty");
      button.classList.remove("cooldown");
      button.removeAttribute("title");
      target.dataset.sourceSignature = "";
      target.replaceChildren();
      return;
    }

    const signature = getMobileItemSourceSignature(source);
    const cooldownState = getMobileItemCooldownState(source, hero);
    button.classList.remove("empty");
    button.classList.remove("levelable", "learned");
    button.removeAttribute("data-ability");
    button.setAttribute("aria-label", "Equipped item");
    button.title = source.getAttribute("title") || "Equipped item";

    if (target.dataset.sourceSignature !== signature) {
      target.dataset.sourceSignature = signature;
      target.replaceChildren();

      const image = source.querySelector("img");
      if (image instanceof HTMLImageElement) {
        const clone = image.cloneNode(true);
        clone.removeAttribute("id");
        clone.draggable = false;
        target.appendChild(clone);
      } else {
        const label = normalizeWhitespace(source.textContent) || "Item";
        target.textContent = label;
      }
    }

    syncMobileItemCooldown(button, target, cooldownState);
  }

  function mobileItemSlotHasItem(source, hero) {
    // Authoritative signal: the live hero snapshot exposes the equipped item id
    // as a string, or null when the hero carries nothing. When that field is
    // present, trust it over the rendered slot (which can briefly keep the icon
    // of a just-removed item).
    const equipped = hero?.equippedItem;
    if (equipped !== undefined) return typeof equipped === "string" && equipped.trim() !== "";

    // No item id available (e.g. the hero could not be resolved from the live
    // state): fall back to the rendered slot — an item icon means an item.
    const image = source instanceof HTMLElement ? source.querySelector("img") : null;
    return image instanceof HTMLImageElement && !!(image.currentSrc || image.getAttribute("src"));
  }

  function syncMobileItemCooldown(button, target, state) {
    if (!(button instanceof HTMLElement) || !(target instanceof HTMLElement)) return;

    const cooldown = ensureMobileItemCooldownNode(target, "dota-ui-plus-mobile-item-cooldown");
    const timer = ensureMobileItemCooldownNode(target, "dota-ui-plus-mobile-item-timer");
    const cooldownMs = Math.max(0, finiteNumber(state?.cooldownMs) ?? 0);
    const totalMs = Math.max(cooldownMs, finiteNumber(state?.totalMs) ?? 0);
    const hasCooldown = cooldownMs > 0;

    button.classList.toggle("cooldown", hasCooldown);

    if (!hasCooldown) {
      cooldown.hidden = true;
      cooldown.style.background = "";
      timer.hidden = true;
      timer.textContent = "";
      return;
    }

    cooldown.hidden = false;
    timer.hidden = false;
    cooldown.style.background = state?.background ||
      buildMobileCommandCooldownBackground(cooldownMs, totalMs || cooldownMs);
    timer.textContent = state?.timerText || `${Math.ceil(cooldownMs / 1000)}`;
  }

  function ensureMobileItemCooldownNode(target, className) {
    let node = target.querySelector(`.${className}`);
    if (!(node instanceof HTMLElement)) {
      node = document.createElement("span");
      node.className = className;
      node.setAttribute("aria-hidden", "true");
      target.appendChild(node);
    } else if (node.parentElement !== target) {
      target.appendChild(node);
    }
    return node;
  }

  function getMobileItemCooldownState(source, hero) {
    const heroState = getHeroEquippedItemCooldownState(hero);
    const sourceState = getSourceItemCooldownState(source);
    const cooldownMs = heroState.cooldownMs > 0 ? heroState.cooldownMs : sourceState.cooldownMs;
    const totalMs = heroState.totalMs > 0 ? heroState.totalMs : sourceState.totalMs;

    return {
      cooldownMs,
      totalMs,
      background: sourceState.background,
      timerText: sourceState.timerText
    };
  }

  function getHeroEquippedItemCooldownState(hero) {
    const cooldownMs = firstFiniteNumber(
      hero?.equippedItemCooldownMs,
      hero?.equippedItemCooldownRemainingMs,
      hero?.equippedItemCooldownRemaining,
      hero?.itemCooldownMs,
      hero?.itemCooldownRemainingMs,
      hero?.itemCooldownRemaining
    );
    const totalMs = firstFiniteNumber(
      hero?.equippedItemCooldownTotalMs,
      hero?.equippedItemCooldownTotal,
      hero?.itemCooldownTotalMs,
      hero?.itemCooldownTotal
    );

    return {
      cooldownMs: Math.max(0, cooldownMs ?? 0),
      totalMs: Math.max(0, totalMs ?? 0)
    };
  }

  function getSourceItemCooldownState(source) {
    if (!(source instanceof HTMLElement)) return { cooldownMs: 0, totalMs: 0, background: "", timerText: "" };

    // The game renders the equipped-item cooldown straight into the HUD slot
    // and refreshes it every frame: a `.hud-ability-cooldown[data-cd]` overlay
    // whose inline `background` is a conic-gradient sweep (set to "none" when
    // ready), and a sibling timer element (e.g. `#blink-dagger-timer`) holding
    // the remaining whole seconds (empty when ready). There are no numeric data
    // attributes, so the live remaining time comes from that timer text.
    const cooldownElement = source.querySelector(
      ".hud-ability-cooldown, [data-cd], .hud-item-cooldown, .item-cooldown, .cooldown-overlay, .cooldown"
    );
    const timerElement = source.querySelector(
      "[id$='-timer'], .hud-item-timer, .item-timer, .cooldown-timer, .timer"
    );
    const timerText = timerElement instanceof HTMLElement
      ? normalizeWhitespace(timerElement.textContent)
      : "";

    const background = cooldownElement instanceof HTMLElement ? cooldownElement.style.background : "";
    const hasSweep = !!background && background !== "none";

    // Prefer the timer text for the remaining time; fall back to a nominal value
    // so the overlay still shows during the brief frames the sweep is painted
    // but the timer text has not caught up.
    const cooldownMs = firstFiniteNumber(
      parseMobileCooldownTextMs(timerText),
      hasSweep ? 1000 : null
    );

    return {
      cooldownMs: Math.max(0, cooldownMs ?? 0),
      totalMs: 0,
      background: hasSweep ? background : "",
      timerText
    };
  }

  function parseMobileCooldownTextMs(text) {
    const normalized = normalizeWhitespace(text);
    if (!normalized) return null;

    const match = normalized.match(/^(\d+(?:\.\d+)?)\s*(ms|s)?$/i);
    if (!match) return null;

    const value = Number.parseFloat(match[1]);
    if (!Number.isFinite(value) || value <= 0) return null;
    return match[2]?.toLowerCase() === "ms" ? value : value * 1000;
  }

  function syncMobileAbilityButton(button, source) {
    const target = button.querySelector(".dota-ui-plus-mobile-ability-source");
    if (!(target instanceof HTMLElement)) return;

    if (!(source instanceof HTMLElement)) {
      button.classList.add("empty");
      button.classList.remove("levelable", "learned");
      button.removeAttribute("data-ability");
      button.setAttribute("aria-label", "Ability");
      target.dataset.sourceSignature = "";
      target.replaceChildren();
      return;
    }

    const ability = canonicalAbilityId(source.dataset.ability || "");
    const label = source.getAttribute("aria-label") || getAbilityLabel(displayAbilityId(ability, resolveSelectedHudHero()?.skin));
    const signature = getMobileAbilitySourceSignature(source);

    button.classList.remove("empty");
    button.classList.toggle("levelable", source.classList.contains("levelable"));
    button.classList.toggle("learned", source.classList.contains("learned"));
    button.dataset.ability = ability;
    button.setAttribute("aria-label", label);
    button.title = label;

    if (target.dataset.sourceSignature === signature) return;
    target.dataset.sourceSignature = signature;
    target.replaceChildren();

    const image = source.querySelector("img");
    if (image instanceof HTMLImageElement) {
      const clone = image.cloneNode(true);
      clone.removeAttribute("id");
      clone.draggable = false;
      target.appendChild(clone);
    }

    const cooldown = source.querySelector(".dota-ui-plus-class-skill-cooldown");
    if (cooldown instanceof HTMLElement) target.appendChild(cooldown.cloneNode(true));

    const level = source.querySelector(".dota-ui-plus-class-skill-level");
    if (level instanceof HTMLElement) target.appendChild(level.cloneNode(true));
  }

  function getMobileAbilitySourceSignature(source) {
    if (!(source instanceof HTMLElement)) return "";
    const image = source.querySelector("img");
    const cooldown = source.querySelector(".dota-ui-plus-class-skill-cooldown");
    const level = source.querySelector(".dota-ui-plus-class-skill-level");
    return [
      source.dataset.ability || "",
      source.className,
      image instanceof HTMLImageElement ? image.currentSrc || image.src || "" : "",
      cooldown instanceof HTMLElement ? cooldown.getAttribute("style") || "" : "",
      level instanceof HTMLElement ? normalizeWhitespace(level.textContent) : ""
    ].join("|");
  }

  function getMobileItemSourceSignature(source) {
    if (!(source instanceof HTMLElement)) return "";
    const image = source.querySelector("img");
    return [
      image instanceof HTMLImageElement ? image.currentSrc || image.src || image.outerHTML : "",
      normalizeWhitespace(source.textContent),
      source.getAttribute("title") || "",
      source.className
    ].join("|");
  }

  function installMobileFocusButtonTweaks() {
    if (window.__dotaUiPlusMobileFocusButtonTweaksInstalled) return;
    window.__dotaUiPlusMobileFocusButtonTweaksInstalled = true;

    let updateRequested = false;
    let focusButtonsOriginalParent = null;
    let focusButtonsOriginalNextSibling = null;
    const requestUpdate = () => {
      if (updateRequested) return;
      updateRequested = true;
      requestAnimationFrame(() => {
        updateRequested = false;
        ensureMobileFocusButton();
        stripFocusButtonTooltip();
        syncFocusButtonMobileCleanPlacement();
      });
    };

    const start = () => {
      ensureMobileFocusButton();
      installFocusButtonClickRedirect();
      stripFocusButtonTooltip();
      syncFocusButtonMobileCleanPlacement();
      if (document.body) {
        new MutationObserver(requestUpdate).observe(document.body, {
          attributes: true,
          attributeFilter: ["aria-describedby", "data-title", "data-tooltip", "hidden", "style", "title"],
          childList: true,
          subtree: true
        });
      }
    };

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });
    window.addEventListener("resize", requestUpdate);
    window.addEventListener("orientationchange", requestUpdate);

    function installFocusButtonClickRedirect() {
      if (document.documentElement?.dataset.dotaUiPlusFocusRedirect === "1") return;
      if (document.documentElement) document.documentElement.dataset.dotaUiPlusFocusRedirect = "1";

      document.addEventListener("click", event => {
        const target = event.target instanceof Element ? event.target.closest("#cam-snap") : null;
        if (!(target instanceof HTMLElement)) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        focusCameraFromMobileButton();
      }, true);
    }

    function ensureMobileFocusButton() {
      if (!document.body) return null;

      let button = document.getElementById("dota-ui-plus-mobile-focus-button");
      if (button instanceof HTMLButtonElement) return button;
      if (button instanceof HTMLElement) button.remove();

      button = document.createElement("button");
      button.id = "dota-ui-plus-mobile-focus-button";
      button.type = "button";
      button.setAttribute("aria-label", "Focus");
      button.removeAttribute("title");
      button.addEventListener("pointerdown", event => {
        event.stopPropagation();
      });
      button.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        focusCameraFromMobileButton();
      });
      document.body.appendChild(button);
      return button;
    }

    function focusCameraFromMobileButton() {
      prepareLoggedPlayerHeroFocus();
      postMinimapCameraFocus();
      window.setTimeout(syncMobileAbilityControls, 40);
      window.setTimeout(syncMobileAbilityControls, 160);
    }

    function syncFocusButtonMobileCleanPlacement() {
      const buttons = document.getElementById("camera-buttons");

      if (isMobileCleanLayout() && document.body) {
        ensureMobileFocusButton();
        if (!(buttons instanceof HTMLElement)) return;
        if (!focusButtonsOriginalParent && buttons.parentNode !== document.body) {
          focusButtonsOriginalParent = buttons.parentNode;
          focusButtonsOriginalNextSibling = buttons.nextSibling;
        }

        if (buttons.parentElement !== document.body) document.body.appendChild(buttons);
        buttons.dataset.dotaUiPlusMobileCleanMoved = "1";
        setImportantStyle(buttons, {
          display: "none",
          visibility: "hidden",
          pointerEvents: "none"
        });
        return;
      }

      if (!(buttons instanceof HTMLElement)) return;
      if (buttons.dataset.dotaUiPlusMobileCleanMoved === "1") {
        const parent = focusButtonsOriginalParent;
        const nextSibling = focusButtonsOriginalNextSibling;
        if (parent?.isConnected) {
          if (nextSibling?.parentNode === parent) parent.insertBefore(buttons, nextSibling);
          else parent.appendChild(buttons);
        }
      }

      delete buttons.dataset.dotaUiPlusMobileCleanMoved;
      focusButtonsOriginalParent = null;
      focusButtonsOriginalNextSibling = null;
      clearImportantStyle(buttons, ["display", "visibility", "pointer-events"]);
    }
  }

  function setImportantStyle(element, styles) {
    if (!(element instanceof HTMLElement) || !styles || typeof styles !== "object") return;
    for (const [property, value] of Object.entries(styles)) {
      element.style.setProperty(kebabCaseCssProperty(property), value, "important");
    }
  }

  function clearImportantStyle(element, properties) {
    if (!(element instanceof HTMLElement) || !Array.isArray(properties)) return;
    for (const property of properties) element.style.removeProperty(property);
  }

  function kebabCaseCssProperty(property) {
    return String(property).replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
  }

  function stripFocusButtonTooltip() {
    const elements = [
      document.getElementById("cam-snap"),
      document.getElementById("camera-buttons")
    ];

    for (const element of elements) {
      if (!(element instanceof HTMLElement)) continue;
      const describedBy = element.getAttribute("aria-describedby");
      element.removeAttribute("title");
      element.removeAttribute("data-title");
      element.removeAttribute("data-tooltip");
      element.removeAttribute("aria-describedby");
      element.setAttribute("aria-label", "Focus");
      removeFocusButtonTooltipById(describedBy);
      removeFocusButtonTooltipDescendants(element);
      if (document.activeElement === element) element.blur();
    }

    removeFocusButtonTooltipNodes();
  }

  function removeFocusButtonTooltipById(id) {
    if (!id) return;

    id.split(/\s+/).forEach(value => {
      if (!value) return;
      const element = document.getElementById(value);
      if (isFocusButtonTooltipElement(element)) element.remove();
    });
  }

  function removeFocusButtonTooltipDescendants(root) {
    if (!(root instanceof HTMLElement)) return;
    root.querySelectorAll('[role="tooltip"], .tooltip, [class*="tooltip" i], [id*="tooltip" i]').forEach(element => {
      if (isFocusButtonTooltipElement(element)) element.remove();
    });
  }

  function removeFocusButtonTooltipNodes() {
    document.querySelectorAll('[role="tooltip"], .tooltip, [class*="tooltip" i], [id*="tooltip" i]').forEach(element => {
      if (isFocusButtonTooltipElement(element)) element.remove();
    });
  }

  function isFocusButtonTooltipElement(element) {
    if (!(element instanceof HTMLElement)) return false;

    const text = normalizeWhitespace(element.textContent).toLowerCase();
    if (!text) return false;

    return text.includes("center + follow hero") ||
      text.includes("drag to stop following") ||
      text === "play";
  }

  function installMobileFullscreenButton() {
    if (window.__dotaUiPlusMobileFullscreenButtonInstalled) return;
    window.__dotaUiPlusMobileFullscreenButtonInstalled = true;

    const ensureButton = () => {
      if (document.getElementById("dota-ui-plus-fullscreen-button")) return;
      if (!document.body) return;

      const button = document.createElement("button");
      button.id = "dota-ui-plus-fullscreen-button";
      button.type = "button";
      button.title = "Fullscreen";
      button.setAttribute("aria-label", "Enter fullscreen");

      const icon = document.createElement("span");
      icon.className = "dota-ui-plus-fullscreen-icon";
      icon.setAttribute("aria-hidden", "true");
      button.appendChild(icon);

      button.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        if (!isMobileLayout()) return;
        enterMobileFullscreenLandscape();
      });

      document.body.appendChild(button);
      syncMobileFullscreenState();
    };

    const sync = () => {
      ensureButton();
      syncMobileFullscreenState();
    };

    if (document.body) sync();
    else window.addEventListener("DOMContentLoaded", sync, { once: true });
    document.addEventListener("fullscreenchange", syncMobileFullscreenState);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
  }

  function syncMobileFullscreenState() {
    if (!document.documentElement) return;
    document.documentElement.dataset.dotaUiPlusFullscreenActive = document.fullscreenElement ? "1" : "0";
  }

  async function enterMobileFullscreenLandscape() {
    if (window.__dotaUiPlusMobileFullscreenRequesting) return;
    window.__dotaUiPlusMobileFullscreenRequesting = true;
    try {
      await requestMobileFullscreen();
      await lockMobileLandscape();
    } finally {
      window.__dotaUiPlusMobileFullscreenRequesting = false;
    }
  }

  async function requestMobileFullscreen() {
    if (document.fullscreenElement || document.fullscreenEnabled === false) return;

    const root = document.documentElement;
    if (!(root instanceof HTMLElement) || typeof root.requestFullscreen !== "function") return;

    try {
      await root.requestFullscreen({ navigationUI: "hide" });
    } catch {
      try {
        await root.requestFullscreen();
      } catch {
        // Fullscreen is gesture/browser-policy gated. The next user gesture can retry.
      }
    }
  }

  async function lockMobileLandscape() {
    const orientation = window.screen?.orientation;
    if (!orientation || typeof orientation.lock !== "function") return;
    if (typeof orientation.type === "string" && orientation.type.startsWith("landscape")) return;

    for (const orientationLock of ["landscape", "landscape-primary"]) {
      try {
        await orientation.lock(orientationLock);
        return;
      } catch {
        // Some mobile browsers expose only a subset of lock values.
      }
    }
  }

  function installMobileTopMenu() {
    if (window.__dotaUiPlusMobileTopMenuInstalled) return;
    window.__dotaUiPlusMobileTopMenuInstalled = true;

    const sync = () => {
      ensureMobileTopMenu();
      syncMobileTopMenu();
    };

    if (document.body) sync();
    else window.addEventListener("DOMContentLoaded", sync, { once: true });
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    document.addEventListener("pointerdown", handleMobileTopMenuOutsidePointerDown, true);
    window.setInterval(syncMobileTopMenu, 500);
  }

  function ensureMobileTopMenu() {
    let menu = document.getElementById("dota-ui-plus-mobile-top-menu");
    if (menu instanceof HTMLDetailsElement) {
      ensureMobileTopMenuIcon(menu.querySelector("summary"));
      installMobileTopMenuBehavior(menu);
      return menu;
    }
    if (!document.body) return null;
    if (menu instanceof HTMLElement) menu.remove();

    menu = document.createElement("details");
    menu.id = "dota-ui-plus-mobile-top-menu";
    menu.setAttribute("aria-label", "Menu");

    const summary = document.createElement("summary");
    ensureMobileTopMenuIcon(summary);

    const panel = document.createElement("div");
    panel.className = "dota-ui-plus-mobile-menu-panel";

    const socialSection = document.createElement("div");
    socialSection.className = "dota-ui-plus-mobile-menu-section";
    socialSection.dataset.mobileMenuSection = "social";

    const mainSection = document.createElement("div");
    mainSection.className = "dota-ui-plus-mobile-menu-section";
    mainSection.dataset.mobileMenuSection = "main";

    panel.append(socialSection, mainSection);
    menu.append(summary, panel);
    installMobileTopMenuBehavior(menu);
    document.body.appendChild(menu);
    syncDetailsSummaryExpanded(menu);
    return menu;
  }

  function installMobileTopMenuBehavior(menu) {
    if (!(menu instanceof HTMLDetailsElement) || menu.dataset.dotaUiPlusDropdownBehavior === "1") return;
    menu.dataset.dotaUiPlusDropdownBehavior = "1";
    menu.addEventListener("toggle", () => syncDetailsSummaryExpanded(menu));
    const panel = menu.querySelector(".dota-ui-plus-mobile-menu-panel");
    if (panel instanceof HTMLElement) {
      panel.addEventListener("click", handleTopMenuItemActivation, true);
    }
  }

  function ensureMobileTopMenuIcon(summary) {
    if (!(summary instanceof HTMLElement)) return;

    summary.className = "dota-ui-plus-mobile-menu-toggle";
    summary.setAttribute("aria-label", "Menu");
    summary.removeAttribute("title");

    let icon = summary.querySelector(".dota-ui-plus-mobile-menu-icon");
    if (!(icon instanceof HTMLElement)) {
      icon = document.createElement("span");
      icon.className = "dota-ui-plus-mobile-menu-icon";
      icon.setAttribute("aria-hidden", "true");
      const bar = document.createElement("span");
      bar.className = "dota-ui-plus-mobile-menu-icon-bar";
      icon.appendChild(bar);
    }

    if (summary.firstElementChild !== icon || summary.childElementCount !== 1 || normalizeWhitespace(summary.textContent)) {
      summary.replaceChildren(icon);
    }
  }

  function handleMobileTopMenuOutsidePointerDown(event) {
    const menu = document.getElementById("dota-ui-plus-mobile-top-menu");
    if (!(menu instanceof HTMLDetailsElement) || !menu.open) return;
    if (event.target instanceof Node && menu.contains(event.target)) return;
    menu.open = false;
  }

  function handleTopMenuItemActivation(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || !target.closest("a, button")) return;
    closeTopMenus();
  }

  function closeTopMenus() {
    [
      document.getElementById("dota-ui-plus-mobile-top-menu"),
      document.getElementById("dota-ui-plus-social-menu"),
      document.getElementById("dota-ui-plus-main-menu")
    ].forEach(menu => {
      if (menu instanceof HTMLDetailsElement) {
        menu.open = false;
        syncDetailsSummaryExpanded(menu);
      }
    });
  }

  function closeSiblingTopHeaderDropdowns(openMenu) {
    if (!(openMenu instanceof HTMLDetailsElement) || !openMenu.open) return;
    document.querySelectorAll("#dota-ui-plus-top-header .dota-ui-plus-top-dropdown").forEach(menu => {
      if (menu instanceof HTMLDetailsElement && menu !== openMenu) {
        menu.open = false;
        syncDetailsSummaryExpanded(menu);
      }
    });
  }

  function syncDetailsSummaryExpanded(menu) {
    if (!(menu instanceof HTMLDetailsElement)) return;
    const summary = menu.querySelector("summary");
    if (summary instanceof HTMLElement) summary.setAttribute("aria-expanded", menu.open ? "true" : "false");
  }

  function syncMobileTopMenu(menu = document.getElementById("dota-ui-plus-mobile-top-menu")) {
    syncMobileMuteToggle();
    if (!(menu instanceof HTMLDetailsElement)) return;

    if (isMobileLayout()) {
      moveTopHeaderMenusToMobile(menu);
      return;
    }

    restoreTopHeaderMenusFromMobile(menu);
  }

  // The native #volume-toggle normally lives inside #top-toolbar, which the
  // extension adopts into the top header — hidden in mobile clean mode. Move
  // it to <body> (leaving a placeholder to restore its original spot) so the
  // CSS above can show it beside the Menu button, then put it back on desktop.
  let mobileMuteTogglePlaceholder = null;

  function syncMobileMuteToggle() {
    const toggle = document.getElementById("volume-toggle");
    if (!(toggle instanceof HTMLElement)) return;

    const moved = toggle.classList.contains("dota-ui-plus-mobile-mute-active");

    if (isMobileLayout()) {
      if (moved && toggle.parentElement === document.body) return;
      if (!moved && toggle.parentElement) {
        mobileMuteTogglePlaceholder = document.createComment("dota-ui-plus-mute-toggle");
        toggle.parentElement.insertBefore(mobileMuteTogglePlaceholder, toggle);
      }
      toggle.classList.add("dota-ui-plus-mobile-mute-active");
      if (document.body) document.body.appendChild(toggle);
      return;
    }

    if (!moved) return;
    toggle.classList.remove("dota-ui-plus-mobile-mute-active");
    if (mobileMuteTogglePlaceholder && mobileMuteTogglePlaceholder.parentElement) {
      mobileMuteTogglePlaceholder.parentElement.insertBefore(toggle, mobileMuteTogglePlaceholder);
    } else {
      // Placeholder lost (e.g. toolbar rebuilt): fall back to the toolbar so
      // the header adoption can pick the toggle back up.
      const toolbar = document.getElementById("top-toolbar");
      if (toolbar instanceof HTMLElement && toggle.parentElement !== toolbar) {
        toolbar.appendChild(toggle);
      }
    }
    if (mobileMuteTogglePlaceholder) mobileMuteTogglePlaceholder.remove();
    mobileMuteTogglePlaceholder = null;
  }

  function moveTopHeaderMenusToMobile(menu) {
    const socialSection = getMobileTopMenuSection(menu, "social");
    const mainSection = getMobileTopMenuSection(menu, "main");
    if (!(socialSection instanceof HTMLElement) || !(mainSection instanceof HTMLElement)) return;

    const socialMenu = document.getElementById("dota-ui-plus-social-menu");
    const mainMenu = document.getElementById("dota-ui-plus-main-menu");
    if (socialMenu instanceof HTMLDetailsElement) socialMenu.open = false;
    if (mainMenu instanceof HTMLDetailsElement) mainMenu.open = false;

    const socialLinks =
      document.querySelector("#dota-ui-plus-social-menu .stats-links") ||
      menu.querySelector(".stats-links") ||
      document.querySelector("#game-stats .stats-links");
    if (socialLinks instanceof HTMLElement && socialLinks.parentElement !== socialSection) {
      socialSection.appendChild(socialLinks);
    }

    const mainPanel = document.querySelector("#dota-ui-plus-main-menu .dota-ui-plus-top-dropdown-panel");
    if (mainPanel instanceof HTMLElement) {
      Array.from(mainPanel.children).forEach(child => mainSection.appendChild(child));
    }
  }

  function restoreTopHeaderMenusFromMobile(menu) {
    const socialPanel = document.querySelector("#dota-ui-plus-social-menu .dota-ui-plus-top-dropdown-panel");
    const socialLinks = menu.querySelector(".stats-links");
    if (socialPanel instanceof HTMLElement && socialLinks instanceof HTMLElement && socialLinks.parentElement !== socialPanel) {
      socialPanel.appendChild(socialLinks);
    }

    const mainPanel = document.querySelector("#dota-ui-plus-main-menu .dota-ui-plus-top-dropdown-panel");
    const mainSection = getMobileTopMenuSection(menu, "main");
    if (mainPanel instanceof HTMLElement && mainSection instanceof HTMLElement) {
      Array.from(mainSection.children).forEach(child => mainPanel.appendChild(child));
      syncTopHeaderGameSelection(mainPanel);
    }

    menu.open = false;
  }

  function getMobileTopMenuSection(menu, section) {
    if (!(menu instanceof HTMLElement)) return null;
    return menu.querySelector(`[data-mobile-menu-section="${selectorAttributeValue(section)}"]`);
  }

  function injectPageBridge() {
    if (document.documentElement.dataset.dotaUiPlusBridgeInjected === "1") return;
    const scriptUrl = getExtensionUrl("page_bridge.js");
    if (!scriptUrl) return;

    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = false;
    script.addEventListener("load", () => script.remove(), { once: true });
    document.documentElement.dataset.dotaUiPlusBridgeInjected = "1";
    (document.head || document.documentElement).appendChild(script);
  }

  function getExtensionUrl(path) {
    try {
      if (typeof chrome === "undefined" || !chrome.runtime?.getURL) return null;
      return chrome.runtime.getURL(path);
    } catch {
      return null;
    }
  }

  function installChromeExtensionMarker() {
    document.documentElement.dataset.dotaUiPlus = "enabled";
  }

  function installPlayerTooltipEnhancements() {
    if (window.__dotaUiPlusPlayerTooltipInstalled) return;
    window.__dotaUiPlusPlayerTooltipInstalled = true;

    injectPlayerTooltipStyles();
    window.addEventListener("resize", schedulePlayerTooltipPosition);
    window.addEventListener("scroll", schedulePlayerTooltipPosition, true);
    window.addEventListener("pointerdown", handlePlayerTooltipOutsidePointerDown, true);
  }

  function injectPlayerTooltipStyles() {
    if (document.getElementById("dota-ui-plus-player-tooltip-style")) return;

    const style = document.createElement("style");
    style.id = "dota-ui-plus-player-tooltip-style";
    style.textContent = `
      #dota-ui-plus-player-tooltip {
        position: fixed;
        z-index: 2400;
        width: 224px;
        box-sizing: border-box;
        padding: 9px;
        border: 1px solid rgba(214, 173, 91, 0.92);
        border-radius: 5px;
        background:
          linear-gradient(180deg, rgba(36, 29, 19, 0.98), rgba(10, 9, 8, 0.98)),
          repeating-linear-gradient(90deg, rgba(255, 236, 173, 0.035) 0 1px, transparent 1px 38px);
        color: #f4dfaa;
        box-shadow:
          inset 0 1px 0 rgba(255, 231, 164, 0.14),
          0 10px 24px rgba(0, 0, 0, 0.68);
        font: 12px/1.25 Arial, sans-serif;
        text-shadow: 0 1px 1px rgba(0, 0, 0, 0.8);
        pointer-events: none;
        opacity: 0;
        transform: translateY(-3px);
        transition: opacity 90ms ease, transform 90ms ease;
      }

      #dota-ui-plus-player-tooltip[hidden] {
        display: none !important;
      }

      #dota-ui-plus-player-tooltip.visible {
        opacity: 1;
        transform: translateY(0);
      }

      .dota-ui-plus-player-tooltip-header {
        display: grid;
        grid-template-columns: 34px minmax(0, 1fr);
        grid-template-rows: auto auto;
        column-gap: 8px;
        align-items: center;
        padding-bottom: 8px;
        margin-bottom: 8px;
        border-bottom: 1px solid rgba(214, 173, 91, 0.26);
      }

      .dota-ui-plus-player-tooltip-rank {
        grid-row: 1 / span 2;
        width: 34px;
        height: 34px;
        object-fit: contain;
        display: block;
        filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.55));
      }

      .dota-ui-plus-player-tooltip-name {
        min-width: 0;
        color: #fff1bf;
        font-weight: 900;
        font-size: 13px;
        line-height: 1.15;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .dota-ui-plus-player-tooltip-level {
        justify-self: start;
        margin-top: 3px;
        padding: 1px 5px;
        border: 1px solid rgba(121, 93, 43, 0.82);
        border-radius: 3px;
        background: rgba(0, 0, 0, 0.35);
        color: #fcd312;
        font-weight: 900;
        font-size: 10px;
        line-height: 1.2;
      }

      .dota-ui-plus-player-tooltip-stats {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 5px 12px;
      }

      .dota-ui-plus-player-tooltip-label {
        color: #aa9a78;
        font-weight: 700;
      }

      .dota-ui-plus-player-tooltip-value {
        color: #f5e7c1;
        font-weight: 900;
        text-align: right;
        font-variant-numeric: tabular-nums;
      }

      @media (max-width: 600px) {
        #dota-ui-plus-player-tooltip {
          width: 198px;
          padding: 7px;
          font-size: 11px;
        }

        .dota-ui-plus-player-tooltip-header {
          grid-template-columns: 30px minmax(0, 1fr);
          column-gap: 7px;
          padding-bottom: 6px;
          margin-bottom: 6px;
        }

        .dota-ui-plus-player-tooltip-rank {
          width: 30px;
          height: 30px;
        }

        .dota-ui-plus-player-tooltip-name {
          font-size: 12px;
        }
      }
    `;

    (document.head || document.documentElement).appendChild(style);
  }

  function ensurePlayerTooltip() {
    if (!document.body) return null;

    let tooltip = PLAYER_TOOLTIP.element;
    if (!(tooltip instanceof HTMLElement) || tooltip.id !== "dota-ui-plus-player-tooltip") {
      tooltip = document.getElementById("dota-ui-plus-player-tooltip");
    }

    if (!(tooltip instanceof HTMLElement)) {
      tooltip = document.createElement("div");
      tooltip.id = "dota-ui-plus-player-tooltip";
      tooltip.hidden = true;
      tooltip.setAttribute("role", "tooltip");
      document.body.appendChild(tooltip);
    } else if (tooltip.parentElement !== document.body) {
      document.body.appendChild(tooltip);
    }

    PLAYER_TOOLTIP.element = tooltip;
    return tooltip;
  }

  function bindPlayerTooltip(element, heroResolver) {
    if (!(element instanceof HTMLElement) || typeof heroResolver !== "function") return;

    playerTooltipBindings.set(element, heroResolver);
    element.classList.add("dota-ui-plus-player-tooltip-anchor");
    if (!element.hasAttribute("aria-describedby")) element.setAttribute("aria-describedby", "dota-ui-plus-player-tooltip");

    if (element.dataset.dotaUiPlusPlayerTooltipBound === "1") {
      if (PLAYER_TOOLTIP.anchor === element && isPlayerTooltipVisible()) showPlayerTooltipForAnchor(element);
      return;
    }

    element.dataset.dotaUiPlusPlayerTooltipBound = "1";
    element.addEventListener("mouseenter", handlePlayerTooltipEnter);
    element.addEventListener("mousemove", handlePlayerTooltipMove);
    element.addEventListener("mouseleave", handlePlayerTooltipLeave);
    element.addEventListener("focusin", handlePlayerTooltipEnter);
    element.addEventListener("focusout", handlePlayerTooltipLeave);
  }

  function handlePlayerTooltipEnter(event) {
    if (PLAYER_TOOLTIP.pinned) return;
    const anchor = event.currentTarget;
    if (anchor instanceof HTMLElement) showPlayerTooltipForAnchor(anchor);
  }

  function handlePlayerTooltipMove(event) {
    const anchor = event.currentTarget;
    if (anchor instanceof HTMLElement && PLAYER_TOOLTIP.anchor === anchor) schedulePlayerTooltipPosition();
  }

  function handlePlayerTooltipLeave(event) {
    if (PLAYER_TOOLTIP.pinned) return;
    if (event.currentTarget === PLAYER_TOOLTIP.anchor) hidePlayerTooltip();
  }

  function handlePlayerTooltipOutsidePointerDown(event) {
    if (PLAYER_TOOLTIP.suppressNextMapPick) {
      PLAYER_TOOLTIP.suppressNextMapPick = false;
      return;
    }

    if (isPlayerTooltipVisible()) hidePlayerTooltip();

    const hero = getPlayerTooltipMapHeroFromPointerEvent(event);
    if (hero) showPinnedPlayerTooltip(hero);
  }

  function showPlayerTooltipForAnchor(anchor) {
    const heroResolver = playerTooltipBindings.get(anchor);
    if (typeof heroResolver !== "function") return;

    const hero = heroResolver();
    if (!hero) {
      hidePlayerTooltip();
      return;
    }

    const tooltip = ensurePlayerTooltip();
    if (!(tooltip instanceof HTMLElement)) return;

    PLAYER_TOOLTIP.anchor = anchor;
    PLAYER_TOOLTIP.pinned = false;
    PLAYER_TOOLTIP.heroName = hero?.name || "";
    renderPlayerTooltip(tooltip, hero);
    tooltip.hidden = false;
    tooltip.classList.add("visible");
    positionPlayerTooltip();
  }

  function showPinnedPlayerTooltip(hero) {
    if (!hero) {
      hidePlayerTooltip();
      return;
    }

    const tooltip = ensurePlayerTooltip();
    if (!(tooltip instanceof HTMLElement)) return;

    PLAYER_TOOLTIP.anchor = null;
    PLAYER_TOOLTIP.pinned = true;
    PLAYER_TOOLTIP.heroName = hero?.name || "";
    PLAYER_TOOLTIP.focusedHeroName = hero?.name || "";
    renderPlayerTooltip(tooltip, hero);
    tooltip.hidden = false;
    tooltip.classList.add("visible");
    positionPlayerTooltip();
    syncMobileAbilityControls();
  }

  function refreshPinnedPlayerTooltipFromLiveState() {
    if (!PLAYER_TOOLTIP.pinned || !PLAYER_TOOLTIP.heroName || !isPlayerTooltipVisible()) return;

    const hero = getHeroByRenderedName(PLAYER_TOOLTIP.heroName);
    if (!hero) return;

    const tooltip = PLAYER_TOOLTIP.element;
    if (!(tooltip instanceof HTMLElement)) return;

    renderPlayerTooltip(tooltip, hero);
    positionPlayerTooltip();
  }

  function hidePlayerTooltip() {
    const tooltip = PLAYER_TOOLTIP.element;
    PLAYER_TOOLTIP.anchor = null;
    PLAYER_TOOLTIP.pinned = false;
    PLAYER_TOOLTIP.heroName = "";
    if (PLAYER_TOOLTIP.raf !== null) {
      cancelAnimationFrame(PLAYER_TOOLTIP.raf);
      PLAYER_TOOLTIP.raf = null;
    }
    if (tooltip instanceof HTMLElement) {
      tooltip.classList.remove("visible");
      tooltip.hidden = true;
    }
    syncMobileAbilityControls();
  }

  function isPlayerTooltipVisible() {
    const tooltip = PLAYER_TOOLTIP.element;
    return tooltip instanceof HTMLElement && !tooltip.hidden;
  }

  function schedulePlayerTooltipPosition() {
    if (!isPlayerTooltipVisible()) return;
    if (!PLAYER_TOOLTIP.pinned && !(PLAYER_TOOLTIP.anchor instanceof HTMLElement)) return;
    if (PLAYER_TOOLTIP.raf !== null) return;

    PLAYER_TOOLTIP.raf = requestAnimationFrame(() => {
      PLAYER_TOOLTIP.raf = null;
      positionPlayerTooltip();
    });
  }

  function positionPlayerTooltip() {
    const tooltip = PLAYER_TOOLTIP.element;
    const anchor = PLAYER_TOOLTIP.anchor;
    if (!(tooltip instanceof HTMLElement)) {
      hidePlayerTooltip();
      return;
    }

    if (PLAYER_TOOLTIP.pinned) {
      positionPinnedPlayerTooltip(tooltip);
      return;
    }

    if (!(anchor instanceof HTMLElement) || !document.body.contains(anchor)) {
      hidePlayerTooltip();
      return;
    }

    const anchorRect = anchor.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const gap = 8;
    const margin = 8;
    const placeAbove = anchorRect.top > window.innerHeight / 2;
    const maxLeft = Math.max(margin, window.innerWidth - tooltipRect.width - margin);
    const left = clamp(anchorRect.left + (anchorRect.width / 2) - (tooltipRect.width / 2), margin, maxLeft);
    const preferredTop = placeAbove
      ? anchorRect.top - tooltipRect.height - gap
      : anchorRect.bottom + gap;
    const fallbackTop = placeAbove
      ? anchorRect.bottom + gap
      : anchorRect.top - tooltipRect.height - gap;
    const top = clamp(
      preferredTop < margin || preferredTop + tooltipRect.height > window.innerHeight - margin ? fallbackTop : preferredTop,
      margin,
      Math.max(margin, window.innerHeight - tooltipRect.height - margin)
    );

    tooltip.style.left = `${Math.round(left)}px`;
    tooltip.style.top = `${Math.round(top)}px`;
  }

  function positionPinnedPlayerTooltip(tooltip) {
    if (!(tooltip instanceof HTMLElement)) return;

    const tooltipRect = tooltip.getBoundingClientRect();
    const margin = 8;
    const gap = 8;
    const maxLeft = Math.max(margin, window.innerWidth - tooltipRect.width - margin);
    const maxTop = Math.max(margin, window.innerHeight - tooltipRect.height - margin);
    const focusRect = getVisibleElementRect(document.getElementById("camera-buttons"));
    const left = focusRect
      ? clamp(focusRect.left, margin, maxLeft)
      : margin;
    const top = focusRect
      ? clamp(focusRect.top - tooltipRect.height - gap, margin, maxTop)
      : margin;

    tooltip.style.left = `${Math.round(left)}px`;
    tooltip.style.top = `${Math.round(top)}px`;
  }

  function getVisibleElementRect(element) {
    if (!(element instanceof HTMLElement) || !document.body.contains(element)) return null;

    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") return null;

    return rect;
  }

  function getPlayerTooltipMapHeroFromPointerEvent(event) {
    if (typeof event.button === "number" && event.button !== 0) return null;

    const canvas = getPlayerTooltipEventGameCanvas(event);
    if (!(canvas instanceof HTMLCanvasElement)) return null;

    const clientPoint = getPointerClientPoint(event);
    if (!clientPoint) return null;

    const camera = getMinimapCameraViewportWorldRect(LIVE_STATE.minimapCamera);
    if (!camera) return null;

    const canvasRect = canvas.getBoundingClientRect();
    if (canvasRect.width <= 0 || canvasRect.height <= 0 || camera.width <= 0 || camera.height <= 0) return null;

    const radius = PLAYER_TOOLTIP_MAP_HERO_PICK_RADIUS;
    const radiusSq = radius * radius;
    let nearestHero = null;
    let nearestDistanceSq = Infinity;

    for (const unit of LIVE_STATE.units) {
      if (!unit?.isHero || !unit.ownerName) continue;

      const worldX = finiteNumber(unit.x);
      const worldY = finiteNumber(unit.y);
      if (worldX === null || worldY === null) continue;

      const screenX = canvasRect.left + ((worldX - camera.x) / camera.width) * canvasRect.width;
      const screenY = canvasRect.top + ((worldY - camera.y) / camera.height) * canvasRect.height;
      if (
        screenX < canvasRect.left - radius ||
        screenX > canvasRect.right + radius ||
        screenY < canvasRect.top - radius ||
        screenY > canvasRect.bottom + radius
      ) {
        continue;
      }

      const dx = clientPoint.x - screenX;
      const dy = clientPoint.y - screenY;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq < nearestDistanceSq) {
        nearestDistanceSq = distanceSq;
        nearestHero = unit;
      }
    }

    if (!nearestHero || nearestDistanceSq > radiusSq) return null;
    return getHeroByRenderedName(nearestHero.ownerName) || LIVE_STATE.heroesByName.get(nearestHero.ownerName) || null;
  }

  function getPlayerTooltipEventGameCanvas(event) {
    const canvas = findGameCanvas();
    if (!(canvas instanceof HTMLCanvasElement)) return null;

    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    if (path.includes(canvas)) return canvas;

    return event.target === canvas ? canvas : null;
  }

  function clickLoggedPlayerHeroOnGameCanvas() {
    const hero = getLoggedPlayerHero(LIVE_STATE.heroesByName);
    if (!hero?.name) return false;

    const unit = getHeroUnitByOwnerName(hero.name);
    if (!unit) return false;

    const point = getUnitCanvasClientPoint(unit);
    if (!point) return false;

    dispatchQuietCanvasClick(point.x, point.y);
    return true;
  }

  function getHeroUnitByOwnerName(ownerName) {
    const normalizedOwner = normalizeKillAnnouncerPlayerName(ownerName);
    if (!normalizedOwner) return null;

    return LIVE_STATE.units.find(unit =>
      unit?.isHero &&
      normalizeKillAnnouncerPlayerName(unit.ownerName) === normalizedOwner
    ) || null;
  }

  function getUnitCanvasClientPoint(unit) {
    const canvas = findGameCanvas();
    const camera = getMinimapCameraViewportWorldRect(LIVE_STATE.minimapCamera);
    if (!(canvas instanceof HTMLCanvasElement) || !camera) return null;

    const worldX = finiteNumber(unit?.x);
    const worldY = finiteNumber(unit?.y);
    if (worldX === null || worldY === null || camera.width <= 0 || camera.height <= 0) return null;

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const x = rect.left + ((worldX - camera.x) / camera.width) * rect.width;
    const y = rect.top + ((worldY - camera.y) / camera.height) * rect.height;
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return null;
    return { x, y, canvas };
  }

  function dispatchQuietCanvasClick(clientX, clientY) {
    const canvas = findGameCanvas();
    if (!(canvas instanceof HTMLCanvasElement)) return;

    const init = {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: 9871,
      pointerType: "mouse",
      isPrimary: true,
      button: 0,
      buttons: 1,
      clientX,
      clientY,
      screenX: window.screenX + clientX,
      screenY: window.screenY + clientY
    };

    PLAYER_TOOLTIP.suppressNextMapPick = true;
    canvas.dispatchEvent(new PointerEvent("pointerdown", init));
    canvas.dispatchEvent(new PointerEvent("pointerup", { ...init, buttons: 0 }));
    canvas.dispatchEvent(new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      composed: true,
      button: 0,
      clientX,
      clientY,
      screenX: window.screenX + clientX,
      screenY: window.screenY + clientY
    }));
  }

  function renderPlayerTooltip(tooltip, hero) {
    tooltip.replaceChildren();

    const tier = getMmrRankTier(hero?.mmr);
    const name = hero?.name || "Unknown";
    const level = Math.max(0, Math.round(finiteNumber(hero?.level) ?? 0));
    const header = document.createElement("div");
    header.className = "dota-ui-plus-player-tooltip-header";

    const rank = document.createElement("img");
    rank.className = "dota-ui-plus-player-tooltip-rank";
    rank.decoding = "async";
    rank.draggable = false;
    rank.src = getRankIconSrc(tier);
    rank.alt = tier.label;
    header.appendChild(rank);

    const nameElement = document.createElement("div");
    nameElement.className = "dota-ui-plus-player-tooltip-name";
    nameElement.textContent = name;
    header.appendChild(nameElement);

    const levelElement = document.createElement("div");
    levelElement.className = "dota-ui-plus-player-tooltip-level";
    levelElement.textContent = `Level ${level}`;
    header.appendChild(levelElement);
    tooltip.appendChild(header);

    const stats = document.createElement("div");
    stats.className = "dota-ui-plus-player-tooltip-stats";
    for (const [label, value] of buildPlayerTooltipStats(hero)) {
      const labelElement = document.createElement("span");
      labelElement.className = "dota-ui-plus-player-tooltip-label";
      labelElement.textContent = label;
      stats.appendChild(labelElement);

      const valueElement = document.createElement("span");
      valueElement.className = "dota-ui-plus-player-tooltip-value";
      valueElement.textContent = value;
      stats.appendChild(valueElement);
    }
    tooltip.appendChild(stats);
  }

  function buildPlayerTooltipStats(hero) {
    const mmr = finiteNumber(hero?.mmr);
    const wins = finiteNumber(hero?.rankedWins);
    const losses = finiteNumber(hero?.rankedLosses);
    const damage = finiteNumber(hero?.damage);
    const tokenHolder = getHeroTokenHolderStatus(hero);
    const normalizedWins = Math.max(0, Math.round(wins ?? 0));
    const normalizedLosses = Math.max(0, Math.round(losses ?? 0));
    const hasRecord = wins !== null || losses !== null;
    const totalGames = hasRecord ? normalizedWins + normalizedLosses : null;
    const winRate = totalGames && totalGames > 0
      ? `${((normalizedWins / totalGames) * 100).toFixed(totalGames < 10 ? 1 : 0).replace(/\.0$/, "")}%`
      : hasRecord ? "0%" : "Unknown";

    return [
      ["MMR", mmr === null ? "Unrated" : Math.round(mmr).toLocaleString()],
      ["Damage", damage === null ? "Unknown" : Math.max(0, Math.round(damage)).toLocaleString()],
      ["$DOTA Holder", tokenHolder === null ? "Unknown" : tokenHolder ? "Yes" : "No"],
      ["Total Games", totalGames === null ? "Unknown" : totalGames.toLocaleString()],
      ["Wins", hasRecord ? normalizedWins.toLocaleString() : "Unknown"],
      ["Losses", hasRecord ? normalizedLosses.toLocaleString() : "Unknown"],
      ["Win Rate", winRate]
    ];
  }

  function getHeroTokenHolderStatus(hero) {
    if (!hero || typeof hero !== "object") return null;

    const direct = normalizeBooleanish(
      hero.tokenHolder ??
      hero.dotaHolder ??
      hero.isDotaHolder ??
      hero.hasDota ??
      hero.has_dota ??
      hero.dota_holder ??
      hero.isHolder ??
      hero.is_holder ??
      hero.holder
    );
    if (direct !== null) return direct;

    const scoreboardFlags = finiteNumber(hero.scoreboardFlags);
    return scoreboardFlags === null
      ? null
      : hasScoreboardFlag(scoreboardFlags, HERO_SCOREBOARD_FLAG_TOKEN_HOLDER);
  }

  function hasScoreboardFlag(flags, flag) {
    const normalizedFlags = finiteNumber(flags);
    const normalizedFlag = finiteNumber(flag);
    if (normalizedFlags === null || normalizedFlag === null) return false;
    return (Math.trunc(normalizedFlags) & Math.trunc(normalizedFlag)) === Math.trunc(normalizedFlag);
  }

  function normalizeBooleanish(value) {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") {
      if (value === 1) return true;
      if (value === 0) return false;
    }
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      if (["1", "true", "yes", "y"].includes(normalized)) return true;
      if (["0", "false", "no", "n"].includes(normalized)) return false;
    }
    return null;
  }

  function roundedNumberSignature(value) {
    const number = finiteNumber(value);
    return number === null ? "?" : String(Math.round(number));
  }

  function installTopHeaderBar() {
    if (window.__dotaUiPlusTopHeaderInstalled) return;
    window.__dotaUiPlusTopHeaderInstalled = true;

    injectTopHeaderStyles();

    const start = () => {
      ensureTopHeaderBar();
      // The adopted controls are static page HTML, but retry briefly in case
      // any of them are still being parsed when the first ensure runs.
      window.setTimeout(ensureTopHeaderBar, 750);
      window.setTimeout(ensureTopHeaderBar, 2500);
    };

    const mobileQuery = getMobileLayoutMediaQuery();
    const handleLayoutChange = () => ensureTopHeaderBar();
    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", handleLayoutChange);
    } else if (typeof mobileQuery.addListener === "function") {
      mobileQuery.addListener(handleLayoutChange);
    }

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });
  }

  function ensureTopHeaderBar() {
    if (!document.body) return;

    let header = document.getElementById("dota-ui-plus-top-header");
    if (!header) {
      header = document.createElement("div");
      header.id = "dota-ui-plus-top-header";
      document.body.appendChild(header);

      const syncHeaderHeight = () => {
        document.documentElement.style.setProperty(
          "--dota-ui-plus-top-header-height",
          `${Math.round(header.getBoundingClientRect().height)}px`
        );
      };
      if (typeof ResizeObserver === "function") new ResizeObserver(syncHeaderHeight).observe(header);
      window.addEventListener("resize", syncHeaderHeight);
      syncHeaderHeight();
    }
    ensureTopHeaderSections(header);

    const left = document.getElementById("dota-ui-plus-top-header-left");
    const center = document.getElementById("dota-ui-plus-top-header-center");
    const right = document.getElementById("dota-ui-plus-top-header-right");
    adoptTopHeaderNode(left, "game-stats");
    hideTopHeaderTitleText();
    ensureTopHeaderStatsMenu(left);
    ensureTopHeaderCenter(center);
    syncTopHeaderHeroStrips(center);
    ensureTopHeaderBaseHpRow();

    adoptTopHeaderNode(right, "top-toolbar");
    const mainMenuPanel = ensureTopHeaderMainMenu(right);
    ensureTopHeaderUtilityLinks(mainMenuPanel);
    syncTopHeaderGameSelection(mainMenuPanel);
    adoptTopHeaderNode(mainMenuPanel, "game-guide-link");
    adoptTopHeaderNode(mainMenuPanel, "scoreboard-toggle");
    adoptTopHeaderNode(mainMenuPanel, "landing-reopen");
    adoptTopHeaderNode(mainMenuPanel, "leaderboard-toggle");
    adoptTopHeaderNode(mainMenuPanel, "store-toggle");
    adoptTopHeaderNode(mainMenuPanel, "tournament-toggle");

    filterTopHeaderStatsDynamic();
    observeTopHeaderStats();
    observeTopHeaderNativeBaseBars();
    scheduleTopHeaderLiveUpdate();
    syncMobileTopMenu();
  }

  function syncTopHeaderGameSelection(mainMenuPanel) {
    const toolbar = document.getElementById("top-toolbar");
    if (!(toolbar instanceof HTMLElement) || !(mainMenuPanel instanceof HTMLElement)) return;

    if (isMobileLayout()) {
      getTopHeaderToolbarGameSelectionControls(toolbar).forEach(control => {
        control.classList.add("dota-ui-plus-menu-game-select");
        if (control.parentElement !== mainMenuPanel) {
          const firstMenuItem = getTopHeaderFirstMainMenuItem(mainMenuPanel);
          mainMenuPanel.insertBefore(control, firstMenuItem);
        }
      });
      return;
    }

    mainMenuPanel.querySelectorAll(".dota-ui-plus-menu-game-select").forEach(control => {
      if (control instanceof HTMLElement) {
        control.classList.remove("dota-ui-plus-menu-game-select");
        toolbar.appendChild(control);
      }
    });
  }

  function getTopHeaderToolbarGameSelectionControls(toolbar) {
    return Array.from(toolbar.children).filter(isTopHeaderGameSelectionControl);
  }

  function getTopHeaderFirstMainMenuItem(mainMenuPanel) {
    return Array.from(mainMenuPanel.children).find(child =>
      child instanceof HTMLElement &&
      isTopHeaderMainMenuItemId(child.id)
    ) || null;
  }

  function isTopHeaderMainMenuItemId(id) {
    return [
      "game-guide-link",
      "scoreboard-toggle",
      "landing-reopen",
      "leaderboard-toggle",
      "store-toggle",
      "tournament-toggle"
    ].includes(id);
  }

  function isTopHeaderGameSelectionControl(element) {
    if (!(element instanceof HTMLElement)) return false;
    if (isTopHeaderMainMenuItemId(element.id)) return false;
    const text = getTopHeaderLinkSearchText(element);
    if (/\b(?:leave|forfeit|exit|mute|volume|sound|audio)\b/i.test(text)) return false;
    return element instanceof HTMLSelectElement || /\bgame\b/i.test(text);
  }

  function ensureTopHeaderSections(header) {
    if (!(header instanceof HTMLElement)) return;

    const left = ensureTopHeaderSection(header, "dota-ui-plus-top-header-left");
    const center = ensureTopHeaderSection(header, "dota-ui-plus-top-header-center");
    const right = ensureTopHeaderSection(header, "dota-ui-plus-top-header-right");

    [left, center, right].forEach(section => {
      if (section instanceof HTMLElement && section.parentElement !== header) header.appendChild(section);
    });
    if (left instanceof HTMLElement && header.children[0] !== left) header.insertBefore(left, header.firstChild);
    if (center instanceof HTMLElement && center.previousElementSibling !== left) header.insertBefore(center, right instanceof HTMLElement ? right : null);
    if (right instanceof HTMLElement && right.parentElement === header && right !== header.lastElementChild) header.appendChild(right);
  }

  function ensureTopHeaderSection(header, id) {
    let section = document.getElementById(id);
    if (!(section instanceof HTMLElement)) {
      section = document.createElement("div");
      section.id = id;
    }
    return section;
  }

  function adoptTopHeaderNode(section, nodeId) {
    const node = document.getElementById(nodeId);
    if (!(section instanceof HTMLElement) || !(node instanceof HTMLElement)) return;
    // Moving the original nodes (instead of cloning) keeps the game's event
    // listeners and inline display toggles working.
    if (node.parentElement !== section) {
      section.querySelectorAll(`[id="${selectorAttributeValue(nodeId)}"]`).forEach(existing => {
        if (existing !== node) existing.remove();
      });
      section.appendChild(node);
    }
  }

  function ensureTopHeaderStatsMenu(left) {
    if (!(left instanceof HTMLElement)) return null;

    const stats = document.getElementById("game-stats");
    if (!(stats instanceof HTMLElement)) return null;

    const menu = ensureTopHeaderDropdown(stats, "dota-ui-plus-social-menu", "Socials", "Social links");
    const panel = menu?.querySelector(".dota-ui-plus-top-dropdown-panel");
    const links = stats?.querySelector(".stats-links");
    if (links instanceof HTMLElement && panel instanceof HTMLElement && links.parentElement !== panel) {
      panel.querySelectorAll(".stats-links").forEach(existing => {
        if (existing !== links) existing.remove();
      });
      panel.appendChild(links);
    }
    const dynamic = document.getElementById("game-stats-dynamic");
    if (menu instanceof HTMLElement && dynamic instanceof HTMLElement && menu.nextElementSibling !== dynamic) {
      stats.insertBefore(menu, dynamic);
    }
    ensureTopHeaderStatsChips(stats, dynamic);
    return menu;
  }

  function ensureTopHeaderStatsChips(stats, dynamic) {
    if (!(stats instanceof HTMLElement) || !(dynamic instanceof HTMLElement)) return null;

    let chips = document.getElementById("dota-ui-plus-top-stats-chips");
    if (!(chips instanceof HTMLElement)) {
      chips = document.createElement("span");
      chips.id = "dota-ui-plus-top-stats-chips";
    }
    if (chips.parentElement !== stats || chips.previousElementSibling !== dynamic) {
      dynamic.after(chips);
    }
    return chips;
  }

  function ensureTopHeaderUtilityLinks(mainMenuPanel) {
    if (!(mainMenuPanel instanceof HTMLElement)) return null;

    let group = document.getElementById("dota-ui-plus-top-utility-links");
    if (!(group instanceof HTMLElement)) {
      group = document.createElement("div");
      group.id = "dota-ui-plus-top-utility-links";
    }
    if (group.parentElement !== mainMenuPanel) mainMenuPanel.appendChild(group);

    const links = document.querySelector("#dota-ui-plus-social-menu .stats-links");
    if (links instanceof HTMLElement) {
      Array.from(links.children)
        .filter(isTopHeaderUtilityLink)
        .forEach(link => group.appendChild(link));
    }

    return group;
  }

  function isTopHeaderUtilityLink(element) {
    if (!(element instanceof HTMLElement)) return false;
    const text = getTopHeaderLinkSearchText(element);
    return /\b(?:docs?|documentation|about)\b/i.test(text) || /(?:^|\/)skill\.md(?:$|[?#])/i.test(text);
  }

  function getTopHeaderLinkSearchText(element) {
    const parts = [
      element.textContent,
      element.title,
      element.getAttribute("aria-label"),
      element.getAttribute("href"),
      element.id,
      typeof element.className === "string" ? element.className : ""
    ];
    element.querySelectorAll("img, svg").forEach(child => {
      if (!(child instanceof Element)) return;
      parts.push(
        child.getAttribute("alt"),
        child.getAttribute("title"),
        child.getAttribute("aria-label")
      );
    });
    return parts.filter(Boolean).join(" ");
  }

  function hideTopHeaderTitleText() {
    const stats = document.getElementById("game-stats");
    if (!(stats instanceof HTMLElement)) return;

    for (const node of Array.from(stats.childNodes)) {
      const text = normalizeTopHeaderText(node.textContent);
      if (!isTopHeaderTitleText(text)) continue;

      if (node instanceof HTMLElement) {
        node.classList.add("dota-ui-plus-hidden-title");
      } else if (node.nodeType === Node.TEXT_NODE) {
        node.textContent = "";
      }
    }
  }

  function normalizeTopHeaderText(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function isTopHeaderTitleText(text) {
    return /^Defense of (?:the )?Agents$/i.test(text);
  }

  function ensureTopHeaderMainMenu(right) {
    if (!(right instanceof HTMLElement)) return null;

    const menu = ensureTopHeaderDropdown(right, "dota-ui-plus-main-menu", "Menu", "Main menu");
    if (menu instanceof HTMLElement && menu.parentElement === right && menu !== right.lastElementChild) {
      right.appendChild(menu);
    }
    return menu?.querySelector(".dota-ui-plus-top-dropdown-panel") || null;
  }

  function ensureTopHeaderDropdown(section, id, label, title) {
    let menu = document.getElementById(id);
    if (!(menu instanceof HTMLElement)) {
      menu = document.createElement("details");
      menu.id = id;
      menu.className = "dota-ui-plus-top-dropdown";

      const summary = document.createElement("summary");
      summary.className = "dota-ui-plus-top-dropdown-toggle";
      summary.textContent = label;
      summary.title = title;

      const panel = document.createElement("div");
      panel.className = "dota-ui-plus-top-dropdown-panel";

      menu.append(summary, panel);
    }

    const summary = menu.querySelector("summary");
    if (summary instanceof HTMLElement) {
      summary.textContent = label;
      summary.title = title;
      summary.setAttribute("aria-expanded", menu.open ? "true" : "false");
    }

    if (menu.dataset.dotaUiPlusDropdownBehavior !== "1") {
      menu.dataset.dotaUiPlusDropdownBehavior = "1";
      menu.addEventListener("toggle", () => {
        syncDetailsSummaryExpanded(menu);
        closeSiblingTopHeaderDropdowns(menu);
      });
      const panel = menu.querySelector(".dota-ui-plus-top-dropdown-panel");
      if (panel instanceof HTMLElement) {
        panel.addEventListener("click", handleTopMenuItemActivation, true);
      }
    }

    if (menu.parentElement !== section) section.appendChild(menu);
    return menu;
  }

  function ensureTopHeaderCenter(center) {
    if (!(center instanceof HTMLElement)) return;
    // Document-wide lookup: on mobile the hero strips live outside the header
    // in #dota-ui-plus-top-heroes-row, and must not be recreated here.
    if (!document.getElementById("dota-ui-plus-top-human-heroes")) {
      const humanHeroes = document.createElement("div");
      humanHeroes.id = "dota-ui-plus-top-human-heroes";
      humanHeroes.className = "dota-ui-plus-top-team-heroes human";

      const timer = document.createElement("time");
      timer.id = "dota-ui-plus-game-timer";
      timer.hidden = true;
      timer.title = "Game time";

      const orcHeroes = document.createElement("div");
      orcHeroes.id = "dota-ui-plus-top-orc-heroes";
      orcHeroes.className = "dota-ui-plus-top-team-heroes orc";

      center.append(humanHeroes, timer, orcHeroes);
    }
    if (!document.getElementById("dota-ui-plus-team-kills-human")) {
      const timer = center.querySelector("#dota-ui-plus-game-timer");
      const humanKills = createTopHeaderTeamKillsNode("human");
      const orcKills = createTopHeaderTeamKillsNode("orc");
      if (timer instanceof HTMLElement) {
        timer.before(humanKills);
        timer.after(orcKills);
      } else {
        center.append(humanKills, orcKills);
      }
    }
  }

  function syncTopHeaderHeroStrips(center) {
    const human = document.getElementById("dota-ui-plus-top-human-heroes");
    const orc = document.getElementById("dota-ui-plus-top-orc-heroes");
    const timer = document.getElementById("dota-ui-plus-game-timer");
    if (!(human instanceof HTMLElement) || !(orc instanceof HTMLElement)) return;

    if (isMobileLayout()) {
      const row = ensureTopHeaderHeroesRow();
      if (!(row instanceof HTMLElement)) return;
      const humanKills = document.getElementById("dota-ui-plus-team-kills-human");
      const orcKills = document.getElementById("dota-ui-plus-team-kills-orc");
      if (
        human.parentElement !== row ||
        orc.parentElement !== row ||
        (timer instanceof HTMLElement && timer.parentElement !== row) ||
        (humanKills instanceof HTMLElement && humanKills.parentElement !== row) ||
        (orcKills instanceof HTMLElement && orcKills.parentElement !== row)
      ) {
        const children = timer instanceof HTMLElement
          ? [
              human,
              humanKills instanceof HTMLElement ? humanKills : null,
              timer,
              orcKills instanceof HTMLElement ? orcKills : null,
              orc
            ].filter(Boolean)
          : [human, createTopHeaderHeroesVsNode(row), orc];
        row.replaceChildren(...children);
      }
      return;
    }

    if (!(center instanceof HTMLElement)) return;
    const humanKills = document.getElementById("dota-ui-plus-team-kills-human");
    const orcKills = document.getElementById("dota-ui-plus-team-kills-orc");
    const ordered = [
      human,
      humanKills instanceof HTMLElement ? humanKills : null,
      timer instanceof HTMLElement ? timer : null,
      orcKills instanceof HTMLElement ? orcKills : null,
      orc
    ].filter(Boolean);
    center.append(...ordered);
  }

  function createTopHeaderHeroesVsNode(row) {
    const existing = row.querySelector(".dota-ui-plus-top-heroes-vs");
    if (existing instanceof HTMLElement) return existing;

    const vs = document.createElement("span");
    vs.className = "dota-ui-plus-top-heroes-vs";
    vs.textContent = "VS";
    vs.setAttribute("aria-hidden", "true");
    return vs;
  }

  function ensureTopHeaderHeroesRow() {
    if (!document.body) return null;
    let row = document.getElementById("dota-ui-plus-top-heroes-row");
    if (row instanceof HTMLElement) return row;

    row = document.createElement("div");
    row.id = "dota-ui-plus-top-heroes-row";
    document.body.appendChild(row);

    // The base HP row anchors below this row via the published height, so it
    // collapses to 0 whenever the row is empty, hidden, or on desktop.
    const syncRowHeight = () => {
      document.documentElement.style.setProperty(
        "--dota-ui-plus-top-heroes-row-height",
        `${Math.round(row.getBoundingClientRect().height)}px`
      );
    };
    if (typeof ResizeObserver === "function") new ResizeObserver(syncRowHeight).observe(row);
    window.addEventListener("resize", syncRowHeight);
    syncRowHeight();
    return row;
  }

  function createTopHeaderTeamKillsNode(faction) {
    const kills = document.createElement("span");
    kills.id = `dota-ui-plus-team-kills-${faction}`;
    kills.className = `dota-ui-plus-team-kills ${faction}`;
    kills.hidden = true;
    kills.title = `${formatFactionTeam(faction)} total kills`;
    return kills;
  }

  function ensureTopHeaderBaseHpRow() {
    if (!document.body) return null;
    let row = document.getElementById("dota-ui-plus-base-hp-row");
    if (row instanceof HTMLElement) {
      normalizeTopHeaderBaseHpRow(row);
      return row;
    }

    row = document.createElement("div");
    row.id = "dota-ui-plus-base-hp-row";
    row.append(
      createTopHeaderBaseHpSide("human"),
      createTopHeaderBaseHpSide("orc")
    );
    document.body.appendChild(row);
    normalizeTopHeaderBaseHpRow(row);

    // The killfeed anchors below this row via the published height, which
    // grows when the dragon HP bars become visible.
    const syncRowHeight = () => {
      document.documentElement.style.setProperty(
        "--dota-ui-plus-base-hp-row-height",
        `${Math.round(row.getBoundingClientRect().height)}px`
      );
    };
    if (typeof ResizeObserver === "function") new ResizeObserver(syncRowHeight).observe(row);
    window.addEventListener("resize", syncRowHeight);
    syncRowHeight();
    return row;
  }

  function normalizeTopHeaderBaseHpRow(row) {
    if (!(row instanceof HTMLElement)) return;

    row.querySelectorAll(".dota-ui-plus-base-hp-icon").forEach(icon => icon.remove());
    for (const side of row.querySelectorAll(".dota-ui-plus-base-hp-side")) {
      const track = side.querySelector(".dota-ui-plus-base-hp-track");
      const fill = side.querySelector(".dota-ui-plus-base-hp-fill");
      let value = side.querySelector(".dota-ui-plus-base-hp-value");
      if (!(track instanceof HTMLElement)) continue;
      if (!(value instanceof HTMLElement)) {
        value = document.createElement("span");
        value.className = "dota-ui-plus-base-hp-value";
        value.textContent = "-";
      }
      if (fill instanceof HTMLElement && fill.parentElement !== track) track.appendChild(fill);
      if (value.parentElement !== track || value.previousElementSibling !== fill) track.appendChild(value);
      if (!side.querySelector(".dota-ui-plus-dragon-hp")) {
        side.appendChild(createTopHeaderDragonHpNode(side instanceof HTMLElement ? side.dataset.faction || "" : ""));
      }
    }

  }

  function createTopHeaderBaseHpSide(faction) {
    const side = document.createElement("div");
    side.className = `dota-ui-plus-base-hp-side ${faction}`;
    side.dataset.faction = faction;

    const track = document.createElement("div");
    track.className = "dota-ui-plus-base-hp-track";

    const fill = document.createElement("div");
    fill.className = "dota-ui-plus-base-hp-fill";
    fill.style.width = "100%";

    const value = document.createElement("span");
    value.className = "dota-ui-plus-base-hp-value";
    value.textContent = "-";

    track.append(fill, value);
    side.append(track, createTopHeaderDragonHpNode(faction));
    return side;
  }

  function createTopHeaderDragonHpNode(faction) {
    const dragon = document.createElement("div");
    dragon.className = "dota-ui-plus-dragon-hp";
    dragon.hidden = true;
    if (faction) dragon.dataset.faction = faction;

    const meta = document.createElement("div");
    meta.className = "dota-ui-plus-dragon-meta";

    const icon = document.createElement("span");
    icon.className = "dota-ui-plus-dragon-icon";
    icon.textContent = "🐉";
    icon.setAttribute("aria-hidden", "true");

    const timer = document.createElement("span");
    timer.className = "dota-ui-plus-dragon-timer";

    const track = document.createElement("div");
    track.className = "dota-ui-plus-dragon-hp-track";

    const fill = document.createElement("div");
    fill.className = "dota-ui-plus-dragon-hp-fill";
    fill.style.width = "100%";

    const value = document.createElement("span");
    value.className = "dota-ui-plus-dragon-hp-value";
    value.textContent = "-";

    meta.append(icon, timer);
    track.append(fill, value);
    dragon.append(meta, track);
    return dragon;
  }

  function observeTopHeaderStats() {
    const stats = document.getElementById("game-stats");
    if (!(stats instanceof HTMLElement) || stats.dataset.dotaUiPlusTopHeaderObserved === "1") return;

    stats.dataset.dotaUiPlusTopHeaderObserved = "1";
    new MutationObserver(mutations => {
      if (mutations.every(isTopHeaderStatsChipMutation)) return;
      filterTopHeaderStatsDynamic();
      scheduleTopHeaderStructureUpdate();
    })
      .observe(stats, { childList: true, subtree: true, characterData: true });
  }

  function isTopHeaderStatsChipMutation(mutation) {
    const target = mutation.target;
    if (!(target instanceof Element)) return false;
    return !!target.closest("#dota-ui-plus-top-stats-chips");
  }

  function observeTopHeaderNativeBaseBars() {
    const bars = document.getElementById("base-hp-bars");
    if (!(bars instanceof HTMLElement) || bars.dataset.dotaUiPlusTopHeaderObserved === "1") return;

    bars.dataset.dotaUiPlusTopHeaderObserved = "1";
    new MutationObserver(() => scheduleTopHeaderLiveUpdate())
      .observe(bars, { childList: true, subtree: true, characterData: true, attributes: true });
  }

  function scheduleTopHeaderStructureUpdate() {
    if (TOP_HEADER.structureUpdateRequested) return;
    TOP_HEADER.structureUpdateRequested = true;

    requestAnimationFrame(() => {
      TOP_HEADER.structureUpdateRequested = false;
      ensureTopHeaderBar();
    });
  }

  function filterTopHeaderStatsDynamic() {
    const dynamic = document.getElementById("game-stats-dynamic");
    if (!(dynamic instanceof HTMLElement)) return;

    const rawText = dynamic.textContent || "";
    updateTopHeaderNativeClock(rawText);
    const stats = parseTopHeaderStats(rawText);
    const chips = document.getElementById("dota-ui-plus-top-stats-chips");
    if (stats.length > 0) {
      renderTopHeaderStats(chips, stats, rawText);
      return;
    }

    if (chips instanceof HTMLElement) {
      chips.replaceChildren();
      chips.hidden = true;
      chips.dataset.dotaUiPlusStatsSignature = "";
      chips.dataset.dotaUiPlusRawStats = rawText;
    }
  }

  function parseTopHeaderStats(text) {
    const normalized = String(text || "").replace(/\s+/g, " ").trim();
    if (!normalized) return [];

    const stats = [];
    const fpsMatch = normalized.match(/\bFPS\s*:?\s*(\d+(?:\.\d+)?)/i);
    if (fpsMatch) {
      stats.push({
        kind: "fps",
        label: "FPS",
        value: formatTopHeaderNumber(fpsMatch[1])
      });
    }

    // The game renders spectators as "👀 N" and omits the segment when N is 0.
    const spectatorMatch =
      normalized.match(/👀\s*:?\s*(\d+)/) ||
      normalized.match(/\b(?:spectators?|specs?)\s*:?\s*(\d+)\b/i) ||
      normalized.match(/\b(\d+)\s*(?:spectators?|specs?)\b/i);
    if (fpsMatch || spectatorMatch) {
      stats.push({
        kind: "spectators",
        label: "Spectators",
        value: formatTopHeaderNumber(spectatorMatch?.[1] || 0)
      });
    }

    return stats;
  }

  function formatTopHeaderNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return String(value || "");
    return Number.isInteger(number) ? String(number) : number.toFixed(1);
  }

  function renderTopHeaderStats(chips, stats, rawText) {
    if (!(chips instanceof HTMLElement)) return;

    const signature = stats.map(stat => `${stat.kind}:${stat.value}`).join("|");
    if (
      chips.dataset.dotaUiPlusStatsSignature === signature
    ) {
      chips.dataset.dotaUiPlusRawStats = rawText;
      chips.hidden = false;
      return;
    }

    chips.replaceChildren(...stats.map(renderTopHeaderStat));
    chips.hidden = false;
    chips.dataset.dotaUiPlusStatsSignature = signature;
    chips.dataset.dotaUiPlusRawStats = rawText;
  }

  function renderTopHeaderStat(stat) {
    const item = document.createElement("span");
    item.className = `dota-ui-plus-top-stat ${stat.kind}`;
    item.title = `${stat.label}: ${stat.value}`;

    const icon = document.createElement("span");
    icon.className = "dota-ui-plus-top-stat-icon";
    icon.setAttribute("aria-hidden", "true");

    const value = document.createElement("span");
    value.className = "dota-ui-plus-top-stat-value";
    value.textContent = stat.value;

    item.append(icon, value);
    return item;
  }

  function filterTopHeaderStatsText(text) {
    const normalized = String(text || "").replace(/\s+/g, " ").trim();
    if (!normalized) return "";

    const chunks = normalized
      .split(/\s*(?:\||•|\n)\s*/g)
      .map(chunk => chunk.trim())
      .filter(Boolean)
      .map(chunk => chunk
        .replace(/\b(?:game\s*)?time\s*:?\s*/ig, "")
        .replace(/-?\b\d{1,2}:\d{2}(?::\d{2})?/g, "")
        .replace(/\b\d+\s*\/\s*\d+\s*(?:\([^)]*\))?/g, "")
        .replace(/\bFPS\s*:?\s*\d+(?:\.\d+)?\b/ig, "")
        .replace(/\bplayers?\s*:?\s*\d+\b/ig, "")
        .replace(/\b\d+\s*players?\b/ig, "")
        .replace(/\s*-\s*$/g, "")
        .replace(/\s*(?:[|•·]\s*){2,}/g, " · ")
        .replace(/^\s*[|•·]\s*|\s*[|•·]\s*$/g, "")
        .replace(/\s{2,}/g, " ")
        .trim())
      .filter(Boolean);

    return chunks.join(" | ");
  }

  function updateTopHeaderNativeClock(text) {
    const clockText = extractTopHeaderClockText(text);
    if (!clockText) return;

    TOP_HEADER.nativeClockText = clockText;
    TOP_HEADER.nativeClockSeconds = parseTopHeaderClockSeconds(clockText);
    renderTopHeaderTimer();
  }

  function extractTopHeaderClockText(text) {
    const normalized = String(text || "").replace(/\s+/g, " ").trim();
    const fpsAdjacentMatch = normalized.match(/\bFPS\s*:\s*\d+(?:\.\d+)?\s*(?:[|•·-]\s*)?(-?\d{1,2}:\d{2}(?::\d{2})?)/i);
    if (fpsAdjacentMatch) return fpsAdjacentMatch[1];

    const labeledMatch = normalized.match(/\b(?:game\s*)?time\s*:?\s*(-?\d{1,2}:\d{2}(?::\d{2})?)/i);
    if (labeledMatch) return labeledMatch[1];

    const match = normalized.match(/(?:^|[|•·\s])(-?\d{1,2}:\d{2}(?::\d{2})?)/);
    return match ? match[1] : "";
  }

  function parseTopHeaderClockSeconds(text) {
    const normalized = String(text || "").trim();
    const sign = normalized.startsWith("-") ? -1 : 1;
    const parts = normalized.replace(/^-/, "").split(":").map(part => Number.parseInt(part, 10));
    if (parts.some(part => !Number.isFinite(part) || part < 0)) return null;
    if (parts.length === 2) return sign * ((parts[0] * 60) + parts[1]);
    if (parts.length === 3) return sign * ((parts[0] * 3600) + (parts[1] * 60) + parts[2]);
    return null;
  }

  function scheduleTopHeaderLiveUpdate() {
    if (TOP_HEADER.liveUpdateRequested) return;
    TOP_HEADER.liveUpdateRequested = true;

    requestAnimationFrame(() => {
      TOP_HEADER.liveUpdateRequested = false;
      renderTopHeaderLive();
    });
  }

  function renderTopHeaderLive() {
    renderTopHeaderTimer();
    renderTopHeaderTeamKills();
    renderTopHeaderHeroes();
    renderTopHeaderBaseHp();
  }

  function renderTopHeaderTeamKills() {
    const sums = new Map(FACTIONS.map(faction => [faction, 0]));
    let hasHeroes = false;
    for (const hero of LIVE_STATE.heroesByName.values()) {
      const faction = normalizeFaction(hero?.faction);
      if (!faction || !sums.has(faction)) continue;
      hasHeroes = true;
      sums.set(faction, sums.get(faction) + Math.max(0, finiteNumber(hero?.kills) ?? 0));
    }

    const signature = hasHeroes
      ? FACTIONS.map(faction => Math.round(sums.get(faction))).join(":")
      : "";
    if (signature === TOP_HEADER.teamKillsSignature) return;

    let rendered = true;
    for (const faction of FACTIONS) {
      const node = document.getElementById(`dota-ui-plus-team-kills-${faction}`);
      if (!(node instanceof HTMLElement)) {
        rendered = false;
        continue;
      }
      node.hidden = !hasHeroes;
      node.textContent = hasHeroes ? String(Math.round(sums.get(faction))) : "";
      if (hasHeroes) node.title = `${formatFactionTeam(faction)} total kills: ${Math.round(sums.get(faction))}`;
    }
    TOP_HEADER.teamKillsSignature = rendered ? signature : "";
  }

  function renderTopHeaderTimer() {
    const timer = document.getElementById("dota-ui-plus-game-timer");
    if (!(timer instanceof HTMLTimeElement)) return;

    if (TOP_HEADER.nativeClockText) {
      if (timer.textContent !== TOP_HEADER.nativeClockText) timer.textContent = TOP_HEADER.nativeClockText;
      timer.hidden = false;
      if (TOP_HEADER.nativeClockSeconds !== null && TOP_HEADER.nativeClockSeconds >= 0) timer.dateTime = `PT${TOP_HEADER.nativeClockSeconds}S`;
      else timer.removeAttribute("datetime");
      return;
    }

    timer.hidden = true;
    timer.textContent = "";
    timer.removeAttribute("datetime");
  }

  function renderTopHeaderHeroes() {
    const heroes = Array.from(LIVE_STATE.heroesByName.values()).filter(hero => hero?.name);
    ensureTopHeaderHeroJoinOrder(heroes);
    updateTopHeaderHeroesRowCrowding(heroes);
    const signature = heroes
      .map(hero => [
        hero.name,
        normalizeFaction(hero.faction) || "",
        hero.heroClass || "",
        hero.skin || "",
        getHeroPortraitIconSrc(hero),
        getTopHeaderHeroJoinOrder(hero),
        hero.alive === false ? "dead" : "alive",
        Math.ceil(normalizeRespawnTimerSeconds(hero.respawnTimer) ?? 0),
        roundedNumberSignature(hero.level),
        roundedNumberSignature(hero.mmr),
        roundedNumberSignature(hero.rankedWins),
        roundedNumberSignature(hero.rankedLosses)
      ].join(":"))
      .sort()
      .join("|");
    if (signature === TOP_HEADER.heroSignature) return;

    TOP_HEADER.heroSignature = signature;
    renderTopHeaderFactionHeroes("human", heroes);
    renderTopHeaderFactionHeroes("orc", heroes);
  }

  function updateTopHeaderHeroesRowCrowding(heroes) {
    const row = document.getElementById("dota-ui-plus-top-heroes-row");
    if (!(row instanceof HTMLElement)) return;

    const counts = { human: 0, orc: 0 };
    for (const hero of heroes) {
      const faction = normalizeFaction(hero?.faction);
      if (faction in counts) counts[faction] += 1;
    }
    const maxCount = Math.max(counts.human, counts.orc);
    const crowded = maxCount > 5;
    const heroSize = crowded ? 18 : 26;
    const heroOuterSize = heroSize + 2; // 1px border on both sides.
    const heroGap = 2;
    // Match the mobile clean hero row: 34px tall with 2px vertical padding.
    const heroRowContentHeight = 30;
    const heroRowPaddingTop = 2;
    const hpTop = heroRowPaddingTop + Math.max(0, Math.ceil((heroRowContentHeight - heroSize) / 2));
    const reservedWidth = maxCount > 0
      ? (maxCount * heroOuterSize) + ((maxCount - 1) * heroGap)
      : 0;
    const timer = document.getElementById("dota-ui-plus-game-timer");
    const timerWidth = timer instanceof HTMLElement ? Math.ceil(timer.getBoundingClientRect().width) : 50;
    const humanKills = document.getElementById("dota-ui-plus-team-kills-human");
    const orcKills = document.getElementById("dota-ui-plus-team-kills-orc");
    const killWidth = isMobileCleanLayout()
      ? Math.max(
          measureTopHeaderInlineNodeWidth(humanKills),
          measureTopHeaderInlineNodeWidth(orcKills)
        )
      : 0;
    const centerOffset = Math.max(30, Math.ceil((timerWidth || 50) / 2) + killWidth + 10);

    row.classList.toggle("crowded", crowded);
    document.documentElement.style.setProperty("--dota-ui-plus-mobile-top-center-offset", `${centerOffset}px`);
    document.documentElement.style.setProperty("--dota-ui-plus-mobile-top-hp-top", `${hpTop}px`);
    document.documentElement.style.setProperty("--dota-ui-plus-mobile-top-reserved-heroes-width", `${reservedWidth}px`);
  }

  function measureTopHeaderInlineNodeWidth(node) {
    if (!(node instanceof HTMLElement) || node.hidden) return 0;
    const rect = node.getBoundingClientRect();
    return Math.ceil(rect.width || node.offsetWidth || 0);
  }

  function renderTopHeaderFactionHeroes(faction, heroes) {
    const container = document.getElementById(`dota-ui-plus-top-${faction}-heroes`);
    if (!(container instanceof HTMLElement)) return;

    const fragment = document.createDocumentFragment();
    heroes
      .filter(hero => normalizeFaction(hero?.faction) === faction)
      .sort(compareTopHeaderHeroesByJoinOrder)
      .forEach(hero => fragment.appendChild(renderTopHeaderHeroIcon(hero)));
    container.replaceChildren(fragment);
  }

  function syncTopHeaderHeroJoinOrder(heroes, previousHeroesByName = LIVE_STATE.heroesByName) {
    if (!Array.isArray(heroes)) return;
    const activeHeroes = heroes.filter(hero => hero?.name);
    if (shouldResetTopHeaderHeroJoinOrder(activeHeroes, previousHeroesByName)) {
      TOP_HEADER.heroJoinOrderByName.clear();
      TOP_HEADER.nextHeroJoinOrder = 0;
    }
    ensureTopHeaderHeroJoinOrder(activeHeroes);
  }

  function shouldResetTopHeaderHeroJoinOrder(heroes, previousHeroesByName) {
    if (!Array.isArray(heroes) || heroes.length === 0 || TOP_HEADER.heroJoinOrderByName.size === 0) return false;

    const allHeroesAreNew = heroes.every(hero => !TOP_HEADER.heroJoinOrderByName.has(hero.name));
    if (allHeroesAreNew) return true;

    return previousHeroesByName instanceof Map &&
      previousHeroesByName.size > 0 &&
      isFreshGameHeroSnapshot(heroes) &&
      hasHeroProgressReset(heroes, previousHeroesByName);
  }

  function ensureTopHeaderHeroJoinOrder(heroes) {
    if (!Array.isArray(heroes)) return;
    for (const hero of heroes) {
      if (!hero?.name || TOP_HEADER.heroJoinOrderByName.has(hero.name)) continue;
      TOP_HEADER.heroJoinOrderByName.set(hero.name, TOP_HEADER.nextHeroJoinOrder);
      TOP_HEADER.nextHeroJoinOrder += 1;
    }
  }

  function compareTopHeaderHeroesByJoinOrder(left, right) {
    const orderDelta = getTopHeaderHeroJoinOrder(left) - getTopHeaderHeroJoinOrder(right);
    if (orderDelta !== 0) return orderDelta;
    return String(left?.name || "").localeCompare(String(right?.name || ""));
  }

  function getTopHeaderHeroJoinOrder(hero) {
    return TOP_HEADER.heroJoinOrderByName.get(hero?.name) ?? Number.MAX_SAFE_INTEGER;
  }

  function renderTopHeaderHeroIcon(hero) {
    const icon = document.createElement("span");
    icon.className = "dota-ui-plus-top-hero-icon";
    if (hero?.alive === false) icon.classList.add("dead");
    icon.setAttribute("aria-label", `${hero?.name || "Hero"} - ${getPlayerListHeroTitle(hero)}`);
    icon.setAttribute("role", "button");
    icon.tabIndex = 0;
    const resolveHero = () => getHeroByRenderedName(hero?.name) || hero;
    bindPlayerTooltip(icon, resolveHero);
    icon.addEventListener("click", event => {
      event.preventDefault();
      showPinnedPlayerTooltip(resolveHero());
    });
    icon.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      showPinnedPlayerTooltip(resolveHero());
    });

    const image = document.createElement("img");
    image.decoding = "async";
    image.draggable = false;
    image.src = getHeroPortraitIconSrc(hero);
    image.alt = titleCaseAbilityId(hero?.heroClass || "Hero");
    icon.appendChild(image);

    if (hero?.alive === false) {
      const timer = document.createElement("span");
      timer.className = "dota-ui-plus-top-death-timer";
      const seconds = normalizeRespawnTimerSeconds(hero.respawnTimer);
      timer.textContent = seconds !== null && seconds > 0 ? String(Math.ceil(seconds)) : "KO";
      icon.appendChild(timer);
    }

    return icon;
  }

  function normalizeRespawnTimerSeconds(value) {
    const number = finiteNumber(value);
    if (number === null || number < 0) return null;
    return number > 100 ? number / 1000 : number;
  }

  function renderTopHeaderBaseHp() {
    const row = ensureTopHeaderBaseHpRow();
    if (!(row instanceof HTMLElement)) return;

    const summary = getTopHeaderBaseHpSummary();
    const dragonSummary = getTopHeaderDragonHpSummary();
    const signature = FACTIONS
      .map(faction => {
        const entry = summary.get(faction);
        const dragon = dragonSummary.get(faction);
        return [
          faction,
          Math.round(entry?.hp ?? 0),
          Math.round(entry?.maxHp ?? 0),
          Math.round(dragon?.hp ?? 0),
          Math.round(dragon?.maxHp ?? 0),
          TOP_HEADER.dragonSpawnSeenFactions.has(faction) ? 1 : 0,
          readTopHeaderDragonTimerText(faction)
        ].join(":");
      })
      .join("|");
    if (signature === TOP_HEADER.baseSignature) return;

    TOP_HEADER.baseSignature = signature;
    for (const faction of FACTIONS) {
      renderTopHeaderBaseHpSide(row, faction, summary.get(faction), dragonSummary.get(faction));
    }
  }

  function getTopHeaderBaseHpSummary() {
    const summary = new Map();
    for (const building of LIVE_STATE.buildings) {
      if (!building || building.type !== "base") continue;
      const faction = normalizeFaction(building.faction);
      if (!faction) continue;

      const hp = Math.max(0, finiteNumber(building.hp) ?? 0);
      const maxHp = Math.max(hp, finiteNumber(building.maxHp) ?? hp);
      const current = summary.get(faction) || { hp: 0, maxHp: 0 };
      current.hp += hp;
      current.maxHp += maxHp;
      summary.set(faction, current);
    }
    return summary;
  }

  function getTopHeaderDragonHpSummary() {
    const summary = new Map();
    if (LIVE_STATE.units.length === 0) TOP_HEADER.dragonSpawnSeenFactions.clear();
    for (const unit of LIVE_STATE.units) {
      if (!unit || unit.type !== "dragon") continue;
      const faction = normalizeFaction(unit.faction);
      if (!faction) continue;

      const hp = Math.max(0, finiteNumber(unit.hp) ?? 0);
      const maxHp = Math.max(hp, finiteNumber(unit.maxHp) ?? hp);
      if (maxHp <= 0 || hp <= 0) continue;
      TOP_HEADER.dragonSpawnSeenFactions.add(faction);

      const current = summary.get(faction) || { hp: 0, maxHp: 0 };
      current.hp += hp;
      current.maxHp += maxHp;
      summary.set(faction, current);
    }
    return summary;
  }

  function renderTopHeaderBaseHpSide(row, faction, entry, dragonEntry) {
    const side = row.querySelector(`.dota-ui-plus-base-hp-side.${faction}`);
    if (!(side instanceof HTMLElement)) return;

    const hp = Math.max(0, finiteNumber(entry?.hp) ?? 0);
    const maxHp = Math.max(hp, finiteNumber(entry?.maxHp) ?? hp);
    const percent = maxHp > 0 ? clamp((hp / maxHp) * 100, 0, 100) : 0;
    const fill = side.querySelector(".dota-ui-plus-base-hp-fill");
    const value = side.querySelector(".dota-ui-plus-base-hp-value");

    side.classList.toggle("empty", maxHp <= 0);
    side.classList.toggle("depleted", maxHp > 0 && hp <= 0);
    if (fill instanceof HTMLElement) fill.style.width = `${percent}%`;
    if (value instanceof HTMLElement) {
      value.textContent = maxHp > 0 ? String(Math.round(hp)) : "-";
      value.title = maxHp > 0
        ? `${formatFactionTeam(faction)} base ${Math.round(hp)}/${Math.round(maxHp)} HP`
        : `${formatFactionTeam(faction)} base HP unavailable`;
    }
    renderTopHeaderDragonHpSide(side, faction, dragonEntry);
  }

  function renderTopHeaderDragonHpSide(side, faction, entry) {
    const dragon = side.querySelector(".dota-ui-plus-dragon-hp");
    if (!(dragon instanceof HTMLElement)) return;

    const hp = Math.max(0, finiteNumber(entry?.hp) ?? 0);
    const maxHp = Math.max(hp, finiteNumber(entry?.maxHp) ?? hp);
    const alive = maxHp > 0 && hp > 0;
    const everSpawned = TOP_HEADER.dragonSpawnSeenFactions.has(faction);
    const percent = alive ? clamp((hp / maxHp) * 100, 0, 100) : 0;
    const track = dragon.querySelector(".dota-ui-plus-dragon-hp-track");
    const fill = dragon.querySelector(".dota-ui-plus-dragon-hp-fill");
    const value = dragon.querySelector(".dota-ui-plus-dragon-hp-value");
    const timer = dragon.querySelector(".dota-ui-plus-dragon-timer");
    const timerText = alive ? "" : readTopHeaderDragonTimerText(faction);

    dragon.hidden = !alive && !everSpawned;
    dragon.classList.toggle("empty", !alive);
    if (track instanceof HTMLElement) track.hidden = !alive;
    if (fill instanceof HTMLElement) fill.style.width = `${percent}%`;
    if (value instanceof HTMLElement) {
      value.textContent = alive ? String(Math.round(hp)) : "-";
      value.title = alive
        ? `${formatFactionTeam(faction)} dragon ${Math.round(hp)}/${Math.round(maxHp)} HP`
        : `${formatFactionTeam(faction)} dragon respawning`;
    }
    if (timer instanceof HTMLElement) {
      timer.textContent = timerText;
      timer.hidden = alive || !timerText;
    }
  }

  function readTopHeaderDragonTimerText(faction) {
    const timer = document.getElementById(`dragon-timer-${faction}`);
    const text = normalizeTopHeaderText(timer?.textContent || "");
    if (!text) return "";

    const timeMatch = text.match(/-?\d{1,2}:\d{2}(?::\d{2})?/);
    if (timeMatch) return timeMatch[0];

    // Unexpected format: drop icon/emoji characters and keep digit-based remainder.
    return normalizeTopHeaderText(text.replace(/[^\d:.\ssm-]+/gi, ""));
  }

  function injectTopHeaderStyles() {
    let style = document.getElementById("dota-ui-plus-top-header-style");
    if (!(style instanceof HTMLStyleElement)) {
      style = document.createElement("style");
      style.id = "dota-ui-plus-top-header-style";
      (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = `
      #dota-ui-plus-top-header {
        --dota-ui-plus-center-gap: 76px;
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        height: 46px;
        z-index: 1500;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 0 10px;
        box-sizing: border-box;
        background:
          linear-gradient(180deg, rgba(58, 47, 30, 0.96) 0%, rgba(26, 21, 14, 0.96) 55%, rgba(12, 10, 7, 0.97) 100%),
          repeating-linear-gradient(90deg, rgba(255, 236, 173, 0.03) 0 1px, transparent 1px 44px);
        background-color: #0e0b08;
        border-bottom: 2px solid #82622f;
        box-shadow:
          inset 0 1px 0 rgba(255, 228, 156, 0.16),
          0 4px 16px rgba(0, 0, 0, 0.55);
        pointer-events: none;
      }

      html[data-dota-ui-plus="enabled"] body > #game-stats {
        visibility: hidden !important;
      }

      #dota-ui-plus-top-header-left,
      #dota-ui-plus-top-header-center,
      #dota-ui-plus-top-header-right {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }

      #dota-ui-plus-top-header-left,
      #dota-ui-plus-top-header-right {
        flex: 1 1 0;
      }

      #dota-ui-plus-top-header-center {
        position: absolute;
        inset: 0;
        transform: none;
        gap: 8px;
        justify-content: center;
        pointer-events: none;
      }

      #dota-ui-plus-top-header-right {
        justify-content: flex-end;
      }

      #dota-ui-plus-top-header #game-stats,
      #dota-ui-plus-top-header #top-toolbar,
      #dota-ui-plus-top-header #scoreboard-toggle,
      #dota-ui-plus-top-header #landing-reopen,
      #dota-ui-plus-top-header #leaderboard-toggle,
      #dota-ui-plus-top-header #store-toggle,
      #dota-ui-plus-top-header #tournament-toggle,
      #dota-ui-plus-top-header #game-guide-link,
      #dota-ui-plus-top-header #dota-ui-plus-top-utility-links,
      #dota-ui-plus-top-header .dota-ui-plus-top-dropdown {
        position: static !important;
        pointer-events: auto;
      }

      #dota-ui-plus-top-header #game-stats {
        display: flex;
        align-items: center;
        gap: 10px;
        background: transparent;
        border: 0;
        border-radius: 0;
        padding: 0;
        white-space: nowrap;
      }

      #dota-ui-plus-top-header #game-stats .stats-title {
        display: none !important;
      }

      #dota-ui-plus-top-header #game-stats .dota-ui-plus-hidden-title {
        display: none !important;
      }

      #dota-ui-plus-top-header #game-stats .stats-links {
        display: flex !important;
        flex-direction: column;
        align-items: stretch;
        gap: 5px;
        margin: 0;
      }

      #dota-ui-plus-top-header #game-stats-dynamic {
        display: none !important;
      }

      #dota-ui-plus-top-stats-chips {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        font-size: 0;
        line-height: 1;
      }

      #dota-ui-plus-top-stats-chips:empty,
      #dota-ui-plus-top-stats-chips[hidden] {
        display: none;
      }

      .dota-ui-plus-top-stat {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        min-width: 0;
        color: #f6dfaa;
        font: 800 10px/1 Arial, sans-serif;
        text-shadow: 0 1px 1px rgba(0, 0, 0, 0.85);
        white-space: nowrap;
      }

      .dota-ui-plus-top-stat-icon {
        position: relative;
        display: inline-block;
        flex: 0 0 auto;
        box-sizing: border-box;
      }

      .dota-ui-plus-top-stat.fps .dota-ui-plus-top-stat-icon {
        width: 13px;
        height: 13px;
        border: 1px solid rgba(246, 223, 170, 0.92);
        border-bottom-color: rgba(246, 223, 170, 0.34);
        border-radius: 50%;
      }

      .dota-ui-plus-top-stat.fps .dota-ui-plus-top-stat-icon::after {
        content: "";
        position: absolute;
        left: 50%;
        top: 50%;
        width: 1px;
        height: 5px;
        background: #f6dfaa;
        border-radius: 1px;
        transform: translate(-50%, -85%) rotate(42deg);
        transform-origin: 50% 100%;
        box-shadow: 0 0 3px rgba(246, 223, 170, 0.48);
      }

      .dota-ui-plus-top-stat.spectators .dota-ui-plus-top-stat-icon::after {
        content: "👀";
        font-size: 11px;
        line-height: 1;
      }

      #base-hp-bars {
        display: none !important;
      }

      #dota-ui-plus-top-header .dota-ui-plus-top-dropdown {
        position: relative !important;
      }

      #dota-ui-plus-top-header .dota-ui-plus-top-dropdown > summary {
        list-style: none;
      }

      #dota-ui-plus-top-header .dota-ui-plus-top-dropdown > summary::-webkit-details-marker {
        display: none;
      }

      #dota-ui-plus-top-header .dota-ui-plus-top-dropdown-toggle,
      #dota-ui-plus-top-utility-links > a,
      #dota-ui-plus-top-utility-links > button,
      #dota-ui-plus-social-menu .stats-links > a,
      #dota-ui-plus-social-menu .stats-links > button,
      #dota-ui-plus-main-menu .dota-ui-plus-menu-game-select,
      #dota-ui-plus-top-header #game-guide-link,
      #dota-ui-plus-top-header #scoreboard-toggle,
      #dota-ui-plus-top-header #landing-reopen,
      #dota-ui-plus-top-header #leaderboard-toggle,
      #dota-ui-plus-top-header #store-toggle,
      #dota-ui-plus-top-header #tournament-toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 28px;
        padding: 4px 10px !important;
        box-sizing: border-box;
        border: 1px solid rgba(190, 148, 72, 0.88) !important;
        border-radius: 4px !important;
        background: linear-gradient(180deg, rgba(91, 68, 38, 0.96), rgba(32, 25, 17, 0.98)) !important;
        color: #f6dfaa !important;
        box-shadow: inset 0 1px 0 rgba(255, 229, 161, 0.18), 0 1px 4px rgba(0, 0, 0, 0.36);
        font: 700 11px/1.1 Arial, sans-serif !important;
        text-decoration: none !important;
        text-shadow: 0 1px 1px rgba(0, 0, 0, 0.8);
        white-space: nowrap;
        cursor: pointer;
      }

      #dota-ui-plus-top-header .dota-ui-plus-top-dropdown[open] .dota-ui-plus-top-dropdown-toggle,
      #dota-ui-plus-top-header .dota-ui-plus-top-dropdown-toggle:hover,
      #dota-ui-plus-top-utility-links > a:hover,
      #dota-ui-plus-top-utility-links > button:hover,
      #dota-ui-plus-social-menu .stats-links > a:hover,
      #dota-ui-plus-social-menu .stats-links > button:hover,
      #dota-ui-plus-main-menu .dota-ui-plus-menu-game-select:hover,
      #dota-ui-plus-top-header #game-guide-link:hover,
      #dota-ui-plus-top-header #scoreboard-toggle:hover,
      #dota-ui-plus-top-header #landing-reopen:hover,
      #dota-ui-plus-top-header #leaderboard-toggle:hover,
      #dota-ui-plus-top-header #store-toggle:hover,
      #dota-ui-plus-top-header #tournament-toggle:hover {
        border-color: rgba(235, 190, 98, 0.96) !important;
        background: linear-gradient(180deg, rgba(121, 88, 45, 0.98), rgba(45, 33, 19, 0.98)) !important;
        color: #fff4cc !important;
      }

      #dota-ui-plus-top-header .dota-ui-plus-top-dropdown-panel {
        position: absolute;
        top: calc(100% + 7px);
        min-width: 158px;
        display: none;
        flex-direction: column;
        gap: 5px;
        padding: 7px;
        box-sizing: border-box;
        background: rgba(14, 11, 8, 0.98);
        border: 1px solid rgba(158, 118, 54, 0.92);
        border-radius: 5px;
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.58);
      }

      #dota-ui-plus-top-header .dota-ui-plus-top-dropdown[open] .dota-ui-plus-top-dropdown-panel {
        display: flex;
      }

      #dota-ui-plus-social-menu .dota-ui-plus-top-dropdown-panel {
        left: 0;
      }

      #dota-ui-plus-social-menu .stats-links > a,
      #dota-ui-plus-social-menu .stats-links > button {
        width: 100%;
        min-width: 128px;
        justify-content: flex-start;
      }

      #dota-ui-plus-social-menu .stats-links img,
      #dota-ui-plus-social-menu .stats-links svg {
        width: 16px;
        height: 16px;
        flex: 0 0 16px;
      }

      #dota-ui-plus-main-menu .dota-ui-plus-top-dropdown-panel {
        right: 0;
      }

      #dota-ui-plus-top-utility-links {
        display: flex;
        align-items: stretch;
        flex-direction: column;
        gap: 5px;
        width: 100%;
      }

      #dota-ui-plus-top-utility-links:empty {
        display: none;
      }

      #dota-ui-plus-top-utility-links img,
      #dota-ui-plus-top-utility-links svg {
        width: 16px;
        height: 16px;
        flex: 0 0 16px;
      }

      #dota-ui-plus-main-menu #game-guide-link,
      #dota-ui-plus-main-menu #scoreboard-toggle,
      #dota-ui-plus-main-menu #landing-reopen,
      #dota-ui-plus-main-menu #leaderboard-toggle,
      #dota-ui-plus-main-menu #store-toggle,
      #dota-ui-plus-main-menu #tournament-toggle,
      #dota-ui-plus-main-menu #dota-ui-plus-top-utility-links > a,
      #dota-ui-plus-main-menu #dota-ui-plus-top-utility-links > button,
      #dota-ui-plus-main-menu .dota-ui-plus-menu-game-select {
        width: 100%;
        justify-content: flex-start;
        text-align: left;
      }

      #dota-ui-plus-main-menu select.dota-ui-plus-menu-game-select {
        display: block;
      }

      #dota-ui-plus-top-header #top-toolbar {
        display: flex !important;
        align-items: center;
        gap: 5px;
      }

      #dota-ui-plus-top-header #top-toolbar [id*="leave" i],
      #dota-ui-plus-top-header #top-toolbar [class*="leave" i],
      #dota-ui-plus-top-header #top-toolbar [title*="leave" i],
      #dota-ui-plus-top-header #top-toolbar [aria-label*="leave" i],
      #dota-ui-plus-top-header #top-toolbar [id*="forfeit" i],
      #dota-ui-plus-top-header #top-toolbar [class*="forfeit" i],
      #dota-ui-plus-top-header #top-toolbar [id*="exit" i],
      #dota-ui-plus-top-header #top-toolbar [class*="exit" i] {
        display: none !important;
      }

      #dota-ui-plus-top-header #top-toolbar > :not(#volume-toggle):not([id*="volume" i]):not([class*="volume" i]):not([id*="mute" i]):not([class*="mute" i]):not([id*="game" i]):not([class*="game" i]):not(select) {
        display: none !important;
      }

      .dota-ui-plus-top-team-heroes {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        display: flex;
        align-items: center;
        gap: 3px;
        width: max-content;
        max-width: calc(50vw - 116px);
        overflow: hidden;
        pointer-events: auto;
      }

      .dota-ui-plus-top-team-heroes.human {
        right: calc(50% + var(--dota-ui-plus-center-gap));
        justify-content: flex-end;
      }

      .dota-ui-plus-top-team-heroes.orc {
        left: calc(50% + var(--dota-ui-plus-center-gap));
        justify-content: flex-start;
      }

      /* Mobile-only strip below the header that hosts the hero strips; see the media query. */
      #dota-ui-plus-top-heroes-row {
        display: none;
      }

      .dota-ui-plus-top-hero-icon {
        position: relative;
        display: inline-flex;
        width: 40px;
        height: 40px;
        flex: 0 0 40px;
        overflow: hidden;
        border: 1px solid rgba(196, 156, 80, 0.8);
        border-radius: 3px;
        background: #100d0a;
        box-shadow: 0 1px 5px rgba(0, 0, 0, 0.52);
        cursor: pointer;
      }

      .dota-ui-plus-top-hero-icon img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      .dota-ui-plus-top-hero-icon.dead img {
        filter: grayscale(1) brightness(0.78);
      }

      .dota-ui-plus-top-death-timer {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(0, 0, 0, 0.18);
        color: #ffdfdf;
        font: 900 11px/1 Arial, sans-serif;
        text-shadow: 0 1px 2px #000, 0 0 5px rgba(184, 35, 35, 0.9);
      }

      #dota-ui-plus-game-timer {
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        min-width: 58px;
        padding: 4px 8px;
        box-sizing: border-box;
        border: 1px solid rgba(202, 159, 80, 0.82);
        border-radius: 4px;
        background: linear-gradient(180deg, rgba(16, 13, 9, 0.98), rgba(45, 33, 18, 0.98));
        color: #f7e3ad;
        font: 900 16px/1 Arial, sans-serif;
        text-align: center;
        text-shadow: 0 1px 2px #000;
      }

      .dota-ui-plus-team-kills {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        min-width: 26px;
        font: 900 16px/1 Arial, sans-serif;
        text-align: center;
        pointer-events: auto;
      }

      .dota-ui-plus-team-kills[hidden] {
        display: none !important;
      }

      .dota-ui-plus-team-kills.human {
        right: calc(50% + 34px);
        color: #63bbff;
        text-shadow: 0 1px 2px #000, 0 0 8px rgba(36, 116, 220, 0.85);
      }

      .dota-ui-plus-team-kills.orc {
        left: calc(50% + 34px);
        color: #ff816e;
        text-shadow: 0 1px 2px #000, 0 0 8px rgba(211, 58, 44, 0.85);
      }

      #dota-ui-plus-base-hp-row {
        position: fixed;
        top: var(--dota-ui-plus-top-header-height, 46px);
        left: 50%;
        z-index: 1499;
        transform: translateX(-50%);
        display: grid;
        grid-template-columns: minmax(150px, 260px) minmax(150px, 260px);
        gap: 7px;
        width: min(540px, calc(100vw - 16px));
        min-height: 25px;
        padding-top: 3px;
        box-sizing: border-box;
        pointer-events: none;
      }

      /* The game pins #killfeed at a fixed top (110px, lower on narrow screens);
         anchor it just below the base HP row instead, so kill messages sit right
         under the dragon HP bars whenever those are visible. */
      #killfeed {
        top: calc(var(--dota-ui-plus-top-header-height, 46px)
          + var(--dota-ui-plus-top-heroes-row-height, 0px)
          + var(--dota-ui-plus-base-hp-row-height, 28px)
          + 4px) !important;
        background: transparent !important;
        border: 0 !important;
        box-shadow: none !important;
        pointer-events: none !important;
      }

      #killfeed *,
      #killfeed .kf-entry,
      #killfeed > div {
        pointer-events: none !important;
      }

      #killfeed .kf-entry,
      #killfeed > div {
        background: transparent !important;
        border-color: transparent !important;
        box-shadow: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }

      .dota-ui-plus-base-hp-side {
        display: flex;
        align-items: center;
        flex-direction: column;
        justify-content: flex-start;
        min-width: 0;
      }

      .dota-ui-plus-base-hp-icon {
        display: none !important;
      }

      .dota-ui-plus-base-hp-track {
        position: relative;
        height: 19px;
        width: 100%;
        flex: 0 0 19px;
        min-width: 0;
        overflow: hidden;
        border: 0;
        background: rgba(0, 0, 0, 0.56);
        box-shadow: none;
      }

      .dota-ui-plus-base-hp-fill {
        position: absolute;
        top: 0;
        bottom: 0;
        min-width: 28px;
        overflow: hidden;
        background: #2c84ff;
        box-shadow: none;
        transition: width 180ms ease;
      }

      .dota-ui-plus-base-hp-side.depleted .dota-ui-plus-base-hp-fill,
      .dota-ui-plus-base-hp-side.empty .dota-ui-plus-base-hp-fill {
        min-width: 0;
      }

      .dota-ui-plus-base-hp-side.human .dota-ui-plus-base-hp-fill {
        right: 0;
        background: linear-gradient(180deg, #63bbff 0%, #2474dc 58%, #134187 100%);
      }

      .dota-ui-plus-base-hp-side.orc .dota-ui-plus-base-hp-fill {
        left: 0;
        background: linear-gradient(180deg, #ff816e 0%, #d33a2c 58%, #842016 100%);
      }

      .dota-ui-plus-base-hp-value {
        position: absolute;
        top: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: translateY(-50%);
        min-width: 34px;
        color: #f5ffe6;
        font: 900 10px/1 Arial, sans-serif;
        text-shadow: 0 1px 2px #000;
      }

      .dota-ui-plus-base-hp-side.human .dota-ui-plus-base-hp-value {
        right: 6px;
      }

      .dota-ui-plus-base-hp-side.orc .dota-ui-plus-base-hp-value {
        left: 6px;
      }

      .dota-ui-plus-dragon-hp {
        display: flex;
        align-items: center;
        gap: 4px;
        width: 100%;
        margin-top: 3px;
      }

      .dota-ui-plus-dragon-hp[hidden],
      .dota-ui-plus-dragon-hp-track[hidden],
      .dota-ui-plus-dragon-timer[hidden] {
        display: none !important;
      }

      .dota-ui-plus-dragon-meta {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        flex: 0 0 auto;
        min-height: 12px;
        color: #f7e3ad;
        font: 900 10px/1 Arial, sans-serif;
        text-shadow: 0 1px 2px #000;
      }

      .dota-ui-plus-base-hp-side.human .dota-ui-plus-dragon-hp {
        justify-content: flex-end;
      }

      .dota-ui-plus-base-hp-side.orc .dota-ui-plus-dragon-hp {
        justify-content: flex-start;
      }

      .dota-ui-plus-base-hp-side.human .dota-ui-plus-dragon-meta {
        order: 2;
      }

      .dota-ui-plus-base-hp-side.orc .dota-ui-plus-dragon-meta {
        order: 1;
      }

      .dota-ui-plus-dragon-icon {
        font-size: 12px;
        line-height: 1;
      }

      .dota-ui-plus-dragon-hp-track {
        position: relative;
        width: 50%;
        flex: 0 0 50%;
        height: 10px;
        overflow: hidden;
        background: rgba(0, 0, 0, 0.56);
      }

      .dota-ui-plus-base-hp-side.human .dota-ui-plus-dragon-hp-track {
        order: 1;
      }

      .dota-ui-plus-base-hp-side.orc .dota-ui-plus-dragon-hp-track {
        order: 2;
      }

      .dota-ui-plus-dragon-hp-fill {
        position: absolute;
        top: 0;
        bottom: 0;
        min-width: 14px;
        background: #2c84ff;
        transition: width 180ms ease;
      }

      .dota-ui-plus-dragon-hp.empty .dota-ui-plus-dragon-hp-fill {
        min-width: 0;
      }

      .dota-ui-plus-base-hp-side.human .dota-ui-plus-dragon-hp-fill {
        right: 0;
        background: linear-gradient(180deg, #63bbff 0%, #2474dc 58%, #134187 100%);
      }

      .dota-ui-plus-base-hp-side.orc .dota-ui-plus-dragon-hp-fill {
        left: 0;
        background: linear-gradient(180deg, #ff816e 0%, #d33a2c 58%, #842016 100%);
      }

      .dota-ui-plus-dragon-hp-value {
        position: absolute;
        top: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: translateY(-50%);
        min-width: 26px;
        color: #f5ffe6;
        font: 900 8px/1 Arial, sans-serif;
        text-shadow: 0 1px 2px #000;
      }

      .dota-ui-plus-base-hp-side.human .dota-ui-plus-dragon-hp-value {
        right: 5px;
      }

      .dota-ui-plus-base-hp-side.orc .dota-ui-plus-dragon-hp-value {
        left: 5px;
      }

      @media (max-width: 600px) {
        #dota-ui-plus-top-header {
          --dota-ui-plus-center-gap: 60px;
          height: auto;
          min-height: 40px;
          row-gap: 2px;
          padding: 3px 6px;
        }

        #dota-ui-plus-top-header-left,
        #dota-ui-plus-top-header-center,
        #dota-ui-plus-top-header-right {
          gap: 4px;
        }

        #dota-ui-plus-top-header-left,
        #dota-ui-plus-top-header-right {
          max-width: calc(50vw - 36px);
        }

        #dota-ui-plus-top-header #game-stats {
          gap: 6px;
        }

        #dota-ui-plus-top-stats-chips {
          gap: 4px;
          max-width: none;
          overflow: visible;
          text-overflow: clip;
        }

        .dota-ui-plus-top-stat {
          gap: 2px;
          font-size: 9px;
        }

        .dota-ui-plus-top-stat.fps .dota-ui-plus-top-stat-icon {
          width: 12px;
          height: 12px;
        }

        .dota-ui-plus-top-stat.spectators .dota-ui-plus-top-stat-icon::after {
          font-size: 10px;
        }

        #dota-ui-plus-top-header #game-guide-link {
          font-size: 9px !important;
        }

        #dota-ui-plus-top-header #scoreboard-toggle,
        #dota-ui-plus-top-header #landing-reopen,
        #dota-ui-plus-top-header #leaderboard-toggle,
        #dota-ui-plus-top-header #store-toggle,
        #dota-ui-plus-top-header #tournament-toggle {
          padding: 3px 8px;
          font-size: 10px;
        }

        /* The strips live in #dota-ui-plus-top-heroes-row on mobile; hide any
           still inside the header center until syncTopHeaderHeroStrips moves them. */
        #dota-ui-plus-top-header .dota-ui-plus-top-team-heroes {
          display: none;
        }

        #dota-ui-plus-top-heroes-row {
          position: fixed;
          top: var(--dota-ui-plus-top-header-height, 40px);
          left: 0;
          right: 0;
          z-index: 1499;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 2px 6px 0;
          box-sizing: border-box;
          pointer-events: none;
        }

        #dota-ui-plus-top-heroes-row:not(:has(.dota-ui-plus-top-hero-icon)) {
          display: none;
        }

        #dota-ui-plus-top-heroes-row .dota-ui-plus-top-team-heroes {
          position: static;
          transform: none;
          min-width: 0;
          width: max-content;
          max-width: none;
        }

        /* Each strip fills half the row so the first icons of both teams meet
           at the center gap and grow outward, mirroring the desktop layout. */
        #dota-ui-plus-top-heroes-row .dota-ui-plus-top-team-heroes.human {
          flex: 1 1 0;
          justify-content: flex-end;
        }

        #dota-ui-plus-top-heroes-row .dota-ui-plus-top-team-heroes.orc {
          flex: 1 1 0;
          justify-content: flex-start;
        }

        #dota-ui-plus-top-heroes-row #dota-ui-plus-game-timer {
          position: static;
          left: auto;
          top: auto;
          transform: none;
          flex: 0 0 auto;
          align-self: center;
        }

        #dota-ui-plus-top-heroes-row .dota-ui-plus-team-kills {
          position: static;
          top: auto;
          transform: none;
          flex: 0 0 auto;
          align-self: center;
          min-width: 14px;
          font-size: 13px;
          line-height: 1;
        }

        #dota-ui-plus-top-heroes-row .dota-ui-plus-team-kills.human {
          right: auto;
          margin-right: -1px;
        }

        #dota-ui-plus-top-heroes-row .dota-ui-plus-team-kills.orc {
          left: auto;
          margin-left: -1px;
        }

        #dota-ui-plus-top-heroes-row .dota-ui-plus-top-hero-icon {
          width: 30px;
          height: 30px;
          flex: 0 0 30px;
        }

        .dota-ui-plus-top-heroes-vs {
          flex: 0 0 auto;
          align-self: center;
          color: #fcd312;
          font: italic 900 16px/1 "Friz Quadrata", "Palatino Linotype", serif;
          letter-spacing: 1px;
          text-shadow: 0 1px 2px #000, 0 0 8px rgba(211, 58, 44, 0.9), 0 0 14px rgba(211, 58, 44, 0.55);
        }

        #dota-ui-plus-top-heroes-row.crowded .dota-ui-plus-top-heroes-vs {
          font-size: 11px;
        }

        #dota-ui-plus-top-heroes-row.crowded .dota-ui-plus-top-team-heroes {
          gap: 2px;
        }

        #dota-ui-plus-top-heroes-row.crowded .dota-ui-plus-top-hero-icon {
          width: 15px;
          height: 15px;
          flex: 0 0 15px;
          border-radius: 2px;
        }

        .dota-ui-plus-top-death-timer {
          font-size: 9px;
        }

        #dota-ui-plus-top-heroes-row.crowded .dota-ui-plus-top-death-timer {
          font-size: 7px;
        }

        #dota-ui-plus-game-timer {
          min-width: 48px;
          padding: 3px 5px;
          font-size: 13px;
        }

        .dota-ui-plus-team-kills {
          min-width: 20px;
          font-size: 14px;
        }

        .dota-ui-plus-team-kills.human {
          right: calc(50% + 31px);
        }

        .dota-ui-plus-team-kills.orc {
          left: calc(50% + 31px);
        }

        #dota-ui-plus-base-hp-row {
          top: calc(var(--dota-ui-plus-top-header-height, 40px) + var(--dota-ui-plus-top-heroes-row-height, 0px));
          grid-template-columns: minmax(96px, 1fr) minmax(96px, 1fr);
          gap: 5px;
          min-height: 23px;
          width: calc(100vw - 12px);
        }

        .dota-ui-plus-base-hp-track {
          height: 17px;
        }

        .dota-ui-plus-base-hp-value {
          font-size: 9px;
        }

        .dota-ui-plus-dragon-hp-track {
          height: 9px;
        }

        .dota-ui-plus-dragon-meta {
          font-size: 9px;
        }

      }
    `;
  }

  function installNativeMinimapMask() {
    if (window.__dotaUiPlusNativeMinimapMaskInstalled) return;
    window.__dotaUiPlusNativeMinimapMaskInstalled = true;

    let mask = null;
    const ensureMask = () => {
      if (mask) return true;
      if (!document.body) return false;

      mask = document.createElement("canvas");
      mask.id = "dota-ui-plus-native-minimap-mask";
      mask.setAttribute("aria-hidden", "true");
      mask.addEventListener("pointerdown", swallowNativeMinimapEvent);
      mask.addEventListener("pointermove", swallowNativeMinimapEvent);
      mask.addEventListener("pointerup", swallowNativeMinimapEvent);
      mask.addEventListener("pointercancel", swallowNativeMinimapEvent);
      mask.addEventListener("click", swallowNativeMinimapEvent);
      mask.addEventListener("contextmenu", swallowNativeMinimapEvent);
      document.body.appendChild(mask);
      updateNativeMinimapMaskBounds();
      return true;
    };

    const start = () => {
      ensureMask();
    };

    window.addEventListener("resize", () => {
      updateNativeMinimapMaskBounds();
    });

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });

    function updateNativeMinimapMaskBounds() {
      if (!mask) return;
      if (isMobileLayout()) {
        mask.hidden = true;
        mask.style.display = "none";
        return;
      }

      mask.hidden = false;
      mask.style.display = "";
      const mobile = isNativeMobileMinimapLayout();
      const width = mobile ? NATIVE_MINIMAP.mobileWidth : NATIVE_MINIMAP.desktopWidth;
      const height = mobile ? NATIVE_MINIMAP.mobileHeight : NATIVE_MINIMAP.desktopHeight;
      const left = mobile ? NATIVE_MINIMAP.mobileLeft : NATIVE_MINIMAP.desktopLeft;
      const bottom = mobile ? NATIVE_MINIMAP.mobileBottom : NATIVE_MINIMAP.desktopBottom;
      const bleed = NATIVE_MINIMAP.borderBleed;
      const maskLeft = Math.max(0, left - bleed);
      const maskBottom = Math.max(0, bottom - bleed);
      const maskWidth = width + bleed * 2;
      const maskHeight = height + bleed * 2;
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

      mask.style.left = `${maskLeft}px`;
      mask.style.bottom = `${maskBottom}px`;
      mask.style.width = `${maskWidth}px`;
      mask.style.height = `${maskHeight}px`;
      mask.width = Math.round(maskWidth * dpr);
      mask.height = Math.round(maskHeight * dpr);
    }

  }

  function installMinimapOverlay() {
    if (window.__dotaUiPlusMinimapInstalled) return;
    window.__dotaUiPlusMinimapInstalled = true;

    const state = LIVE_STATE;

    let canvas = null;
    let ctx = null;
    let viewportDrag = null;
    let drawRequested = false;
    let drawTimer = null;
    let lastDrawAt = 0;

    const ensureCanvas = () => {
      if (canvas) return true;
      if (!document.body) return false;

      canvas = document.createElement("canvas");
      canvas.id = "dota-ui-plus-minimap";
      canvas.title = "Defense of the Agents minimap";
      canvas.style.position = "fixed";
      canvas.style.zIndex = "995";
      canvas.style.pointerEvents = "auto";
      canvas.style.background = "transparent";
      canvas.style.border = "2px solid #cca300";
      canvas.style.boxSizing = "border-box";
      canvas.style.boxShadow = "0 2px 10px rgba(0, 0, 0, 0.55)";
      canvas.style.cursor = "crosshair";
      canvas.style.touchAction = "none";
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");

      canvas.addEventListener("pointerdown", handleMinimapPointer);
      canvas.addEventListener("pointermove", handleMinimapPointer);
      canvas.addEventListener("pointerup", handleMinimapPointer);
      canvas.addEventListener("pointercancel", handleMinimapPointer);
      canvas.addEventListener("touchstart", handleMinimapTouchStart, { passive: false });

      updateMinimapCanvasSize();
      requestMinimapDraw();
      return true;
    };

    window.addEventListener("resize", () => {
      updateMinimapCanvasSize();
      requestMinimapDraw(true);
    });

    window.addEventListener("message", event => {
      if (event.source !== window || event.data?.source !== "dota-ui-plus-bridge") return;
      if (event.data.type === "ws-message" && typeof event.data.data === "string") {
        consumeMinimapMessage(state, event.data.data);
        requestMinimapDraw();
        return;
      }
      if (event.data.type === "minimap-camera") {
        const camera = normalizeMinimapCamera(event.data.camera);
        if (!camera) return;
        state.minimapCamera = camera;
        applyMobileAutoCameraZoom();
        requestMinimapDraw();
      }
    });

    const start = () => {
      ensureCanvas();
    };

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });

    function requestMinimapDraw(force = false) {
      if (force && drawTimer !== null) {
        window.clearTimeout(drawTimer);
        drawTimer = null;
      }

      const now = Date.now();
      if (!force && lastDrawAt > 0) {
        const waitMs = MINIMAP_DRAW_MIN_INTERVAL_MS - (now - lastDrawAt);
        if (waitMs > 0) {
          if (drawTimer === null) {
            drawTimer = window.setTimeout(() => {
              drawTimer = null;
              requestMinimapDraw(true);
            }, waitMs);
          }
          return;
        }
      }

      if (drawRequested) return;
      drawRequested = true;
      requestAnimationFrame(() => {
        drawRequested = false;
        lastDrawAt = Date.now();
        ensureCanvas();
        drawMinimapOverlay(canvas, ctx, state);
      });
    }

    function updateMinimapCanvasSize() {
      if (!canvas) return;
      const mobile = isMobileLayout();
      const cssWidth = mobile ? MINIMAP.mobileWidth : MINIMAP.desktopWidth;
      const cssHeight = mobile ? MINIMAP.mobileHeight : MINIMAP.desktopHeight;
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

      if (mobile) {
        canvas.style.left = "var(--dota-ui-plus-mobile-left-control-left, max(18px, env(safe-area-inset-left, 0px)))";
        canvas.style.removeProperty("top");
        canvas.style.bottom = `calc(var(--dota-ui-plus-mobile-left-control-bottom, max(18px, env(safe-area-inset-bottom, 0px))) + var(--dota-ui-plus-mobile-joystick-size, ${MOBILE_CAMERA_JOYSTICK_SIZE}px) + var(--dota-ui-plus-mobile-left-gap, 8px))`;
        canvas.style.pointerEvents = "none";
        canvas.style.cursor = "default";
      } else {
        const hudLeft = getHudLeftOffset(false);
        canvas.style.left = `${hudLeft + HUD_LAYOUT.minimapInset}px`;
        canvas.style.removeProperty("top");
        canvas.style.bottom = "0px";
        canvas.style.pointerEvents = "auto";
        canvas.style.cursor = "crosshair";
      }
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);

      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function handleMinimapPointer(event) {
      if (!(event.currentTarget instanceof HTMLCanvasElement)) return;
      if (isMobileLayout()) return;

      if (event.type === "pointerdown") {
        const drag = createMinimapViewportDrag(event, state.minimapCamera);
        if (drag) {
          beginMinimapViewportDrag(event, drag);
          handleMinimapViewportDrag(event);
          return;
        }

        event.currentTarget.setPointerCapture?.(event.pointerId);
        forwardMinimapPointer(event);
        return;
      }

      if (viewportDrag && (viewportDrag.pointerId === null || event.pointerId === viewportDrag.pointerId)) {
        handleMinimapViewportDrag(event);
        return;
      }

      if (event.type === "pointerup" || event.type === "pointercancel") {
        event.currentTarget.releasePointerCapture?.(event.pointerId);
      }

      updateMinimapPointerCursor(event.currentTarget, event, state.minimapCamera);
      forwardMinimapPointer(event);
    }

    function handleMinimapTouchStart(event) {
      if (!(event.currentTarget instanceof HTMLCanvasElement)) return;
      if (isMobileLayout()) return;

      // Canceling the touchstart stops the browser from claiming the gesture.
      // Some mobile browsers ignore touch-action and fire pointercancel
      // mid-drag otherwise, which froze the minimap pan until finger lift.
      if (event.cancelable) event.preventDefault();
      if (viewportDrag) return;

      // Pointer events normally start the drag first (they fire before the
      // compatibility touch events); this is the fallback when they don't.
      const drag = createMinimapViewportDrag(event, state.minimapCamera);
      if (drag) {
        beginMinimapViewportDrag(event, drag);
        handleMinimapViewportDrag(event);
      }
    }

    function handleMinimapViewportDrag(event) {
      if (!viewportDrag) return;

      // Touch-backed drags are ended by touchend/touchcancel; a pointercancel
      // here just means the browser bailed out of the pointer event stream.
      if (event.type === "pointercancel" && viewportDrag.pointerType === "touch") return;

      const point = getMinimapPointerWorldPoint(event, viewportDrag.canvas);
      if (point) {
        const centerX = point.x - viewportDrag.offsetX;
        const centerY = point.y - viewportDrag.offsetY;
        applyOptimisticMinimapCameraPan(centerX, centerY, viewportDrag.camera);
        postMinimapCameraPan(centerX, centerY);
      }

      event.preventDefault();
      event.stopPropagation();

      if (event.type === "pointerup" || event.type === "pointercancel") {
        endMinimapViewportDrag(event);
      }
    }

    function handleMinimapViewportTouchDrag(event) {
      if (!viewportDrag) return;
      handleMinimapViewportDrag(event);
      if (event.type === "touchend" || event.type === "touchcancel") endMinimapViewportDrag(event);
    }

    function beginMinimapViewportDrag(event, drag) {
      const canvasElement = event.currentTarget;
      if (!(canvasElement instanceof HTMLCanvasElement)) return;

      viewportDrag = {
        ...drag,
        pointerType: event.pointerType || (event.type.startsWith("touch") ? "touch" : ""),
        canvas: canvasElement
      };
      if (viewportDrag.pointerId !== null) canvasElement.setPointerCapture?.(viewportDrag.pointerId);
      canvasElement.style.cursor = "move";

      window.addEventListener("pointermove", handleMinimapViewportDrag, true);
      window.addEventListener("pointerup", handleMinimapViewportDrag, true);
      window.addEventListener("pointercancel", handleMinimapViewportDrag, true);
      window.addEventListener("touchmove", handleMinimapViewportTouchDrag, { capture: true, passive: false });
      window.addEventListener("touchend", handleMinimapViewportTouchDrag, { capture: true, passive: false });
      window.addEventListener("touchcancel", handleMinimapViewportTouchDrag, { capture: true, passive: false });
    }

    function endMinimapViewportDrag(event) {
      if (!viewportDrag) return;

      const canvasElement = viewportDrag.canvas;
      window.removeEventListener("pointermove", handleMinimapViewportDrag, true);
      window.removeEventListener("pointerup", handleMinimapViewportDrag, true);
      window.removeEventListener("pointercancel", handleMinimapViewportDrag, true);
      window.removeEventListener("touchmove", handleMinimapViewportTouchDrag, true);
      window.removeEventListener("touchend", handleMinimapViewportTouchDrag, true);
      window.removeEventListener("touchcancel", handleMinimapViewportTouchDrag, true);

      if (canvasElement instanceof HTMLCanvasElement) {
        if (viewportDrag.pointerId !== null) {
          try {
            canvasElement.releasePointerCapture?.(viewportDrag.pointerId);
          } catch {
            // The pointer may already be gone (e.g. after pointercancel).
          }
        }
        updateMinimapPointerCursor(canvasElement, event, state.minimapCamera);
      }

      viewportDrag = null;
    }

    function createMinimapViewportDrag(event, camera) {
      const point = getMinimapPointerWorldPoint(event);
      const rect = getMinimapCameraViewportWorldRect(camera);
      if (!point || !rect) return null;
      const insideViewport = isPointInRect(point.x, point.y, rect);

      return {
        pointerId: event.pointerId ?? null,
        camera: rect,
        offsetX: insideViewport ? point.x - (rect.x + rect.width / 2) : 0,
        offsetY: insideViewport ? point.y - (rect.y + rect.height / 2) : 0
      };
    }

    function updateMinimapPointerCursor(canvasElement, event, camera) {
      if (!(canvasElement instanceof HTMLCanvasElement)) return;
      const point = getMinimapPointerWorldPoint(event, canvasElement);
      const rect = getMinimapCameraViewportWorldRect(camera);
      canvasElement.style.cursor = point && rect && isPointInRect(point.x, point.y, rect)
        ? "move"
        : "crosshair";
    }

    function applyOptimisticMinimapCameraPan(centerX, centerY, fallbackCamera) {
      const camera = getMinimapCameraViewportWorldRect(state.minimapCamera) || fallbackCamera;
      if (!camera) return;

      const center = clampCameraCenter(centerX, centerY, camera);
      state.minimapCamera = {
        ...(state.minimapCamera || {}),
        x: center.x - camera.width / 2,
        y: center.y - camera.height / 2,
        width: camera.width,
        height: camera.height,
        updatedAt: Date.now()
      };
      requestMinimapDraw(true);
    }
  }

  function getHudLeftOffset(mobile = isMobileLayout()) {
    if (mobile) return 0;
    const hudWidth = Math.min(
      HUD_LAYOUT.desktopWidth,
      Math.max(MINIMAP.desktopWidth + HUD_LAYOUT.minimapInset * 2, window.innerWidth - HUD_LAYOUT.desktopViewportGutter)
    );
    return Math.max(0, (window.innerWidth - hudWidth) / 2);
  }

  function consumeMinimapMessage(state, rawData) {
    let message;
    try {
      message = JSON.parse(rawData);
    } catch {
      return;
    }

    if (!message || typeof message !== "object") return;
    const now = Date.now();
    const winner = parseGameWinnerFromMessage(message);
    const mmrChanges = normalizeGameEndMmrChanges(message.mmrChanges);
    let heroes = null;
    let units = null;

    if (Array.isArray(message.units)) {
      units = message.units.map(parseMinimapUnit).filter(Boolean);
    }

    if (Array.isArray(message.heroScoreboard)) {
      const previousHeroesByName = state.heroesByName;
      heroes = message.heroScoreboard
        .map(parseMinimapHero)
        .filter(Boolean);
      syncTopHeaderHeroJoinOrder(heroes, previousHeroesByName);
      state.heroesByName = new Map(heroes.map(hero => [hero.name, hero]));
      syncLoggedPlayerJoinButtonVisibility();
      refreshPinnedPlayerTooltipFromLiveState();
      schedulePlayerListUpdateFromLiveState();
    }

    if (Array.isArray(message.buildings)) {
      const buildings = message.buildings.map(parseMinimapBuilding).filter(Boolean);
      consumeBaseUnderAttackSnapshot(buildings, now);
      consumeTowerDeathSnapshot(buildings);
      consumeEnemyMiddleTowerKilledSnapshot(buildings, state.heroesByName);
      state.buildings = buildings;
    }

    const staleWinnerOnFreshGame = !!winner && heroes && shouldResetJoinTrackingForSnapshot(heroes);
    const effectiveWinner = staleWinnerOnFreshGame ? null : winner;

    if (heroes) {
      consumeHeroCommandSoundSnapshot(state.heroesByName);
      consumeKillSoundHeroSnapshot(heroes, now, { isGameOverSnapshot: !!effectiveWinner });
      consumeGameEventHeroSnapshot(heroes, now, { isGameOverSnapshot: !!effectiveWinner });
      evaluateAdvancedAutoJoin();
    }

    if (units) {
      consumeDragonDeathSnapshot(state.units, units, {
        heroes,
        isGameOverSnapshot: !!effectiveWinner
      });
      state.units = units;
    }

    if (Array.isArray(message.events)) {
      consumeGameSoundEvents(message.events, state, now);
    }

    if (Array.isArray(message.chatMessages)) {
      rememberChatMessageTimestamps(message.chatMessages);
    }

    if (effectiveWinner || mmrChanges) {
      consumeGameEndEvent({
        winner: effectiveWinner,
        heroes: heroes || Array.from(state.heroesByName.values()),
        mmrChanges,
        timestamp: now
      });
    }

    if (Array.isArray(message.units) || Array.isArray(message.buildings) || Array.isArray(message.heroScoreboard)) {
      state.lastMessageAt = now;
      scheduleClassicHudUpdateFromLiveState();
      scheduleRankIconUpdateFromLiveState();
      scheduleTopHeaderLiveUpdate();
    }
  }

  function parseMinimapUnit(rawUnit) {
    if (Array.isArray(rawUnit)) {
      const flags = finiteNumber(rawUnit[10]) ?? 0;
      const isHero = (flags & 8) === 8;
      return {
        id: rawUnit[0],
        type: indexedValue(UNIT_TYPES, rawUnit[1]),
        faction: indexedValue(FACTIONS, rawUnit[2]),
        x: finiteNumber(rawUnit[3]),
        y: finiteNumber(rawUnit[4]),
        hp: finiteNumber(rawUnit[5]) ?? 0,
        maxHp: finiteNumber(rawUnit[6]) ?? 0,
        isHero,
        ownerName: isHero && typeof rawUnit[11] === "string" ? rawUnit[11] : null,
        colorIndex: finiteNumber(rawUnit[12]),
        heroClass: isHero ? heroClassFromUnitType(indexedValue(UNIT_TYPES, rawUnit[1])) : null,
        skin: isHero && typeof rawUnit[18] === "string" ? rawUnit[18] : null
      };
    }

    if (!rawUnit || typeof rawUnit !== "object") return null;
    return {
      id: rawUnit.id ?? null,
      type: typeof rawUnit.type === "string" ? rawUnit.type : null,
      faction: typeof rawUnit.faction === "string" ? rawUnit.faction : null,
      x: finiteNumber(rawUnit.x),
      y: finiteNumber(rawUnit.y),
      hp: finiteNumber(rawUnit.hp) ?? 0,
      maxHp: finiteNumber(rawUnit.maxHp) ?? 0,
      isHero: rawUnit.isHero === true,
      ownerName: typeof rawUnit.ownerName === "string" ? rawUnit.ownerName : typeof rawUnit.name === "string" ? rawUnit.name : null,
      colorIndex: finiteNumber(rawUnit.colorIndex),
      heroClass: typeof rawUnit.heroClass === "string" ? rawUnit.heroClass : typeof rawUnit.class === "string" ? rawUnit.class : null
    };
  }

  function parseMinimapBuilding(rawBuilding) {
    if (Array.isArray(rawBuilding)) {
      return {
        id: rawBuilding[0],
        faction: indexedValue(FACTIONS, rawBuilding[1]),
        type: indexedValue(BUILDING_TYPES, rawBuilding[2]),
        x: finiteNumber(rawBuilding[3]),
        y: finiteNumber(rawBuilding[4]),
        hp: finiteNumber(rawBuilding[5]) ?? 0,
        maxHp: finiteNumber(rawBuilding[6]) ?? 0
      };
    }

    if (!rawBuilding || typeof rawBuilding !== "object") return null;
    return {
      id: rawBuilding.id ?? null,
      faction: typeof rawBuilding.faction === "string" ? rawBuilding.faction : null,
      type: typeof rawBuilding.type === "string" ? rawBuilding.type : null,
      x: finiteNumber(rawBuilding.x),
      y: finiteNumber(rawBuilding.y),
      hp: finiteNumber(rawBuilding.hp) ?? 0,
      maxHp: finiteNumber(rawBuilding.maxHp) ?? 0,
      lane: typeof rawBuilding.lane === "string" ? rawBuilding.lane : null
    };
  }

  function parseMinimapHero(rawHero) {
    if (Array.isArray(rawHero)) {
      const name = typeof rawHero[0] === "string" ? rawHero[0] : null;
      if (!name) return null;
      const scoreboardFlags = finiteNumber(rawHero[17]) ?? 0;
      return {
        name,
        faction: indexedValue(FACTIONS, rawHero[1]),
        heroClass: indexedValue(HERO_CLASSES, rawHero[2]),
        lane: indexedValue(LANES, rawHero[3]),
        level: finiteNumber(rawHero[4]) ?? 0,
        xp: finiteNumber(rawHero[5]) ?? 0,
        xpToNext: finiteNumber(rawHero[6]) ?? 0,
        damage: finiteNumber(rawHero[9]) ?? 0,
        alive: rawHero[10] === 1,
        respawnTimer: rawHero[10] === 1 ? null : finiteNumber(rawHero[11]),
        colorIndex: finiteNumber(rawHero[12]),
        abilities: normalizeAbilityList(rawHero[13]),
        pfpUrl: typeof rawHero[14] === "string" ? rawHero[14] : null,
        profileUrl: typeof rawHero[15] === "string" ? rawHero[15] : null,
        recallCooldownMs: finiteNumber(rawHero[16]) ?? 0,
        scoreboardFlags,
        tokenHolder: hasScoreboardFlag(scoreboardFlags, HERO_SCOREBOARD_FLAG_TOKEN_HOLDER),
        totalDamage: finiteNumber(rawHero[18]) ?? 0,
        abilityChoices: Array.isArray(rawHero[19]) ? rawHero[19].filter(choice => typeof choice === "string") : [],
        mmr: finiteNumber(rawHero[20]),
        rankedWins: finiteNumber(rawHero[21]),
        rankedLosses: finiteNumber(rawHero[22]),
        skin: typeof rawHero[23] === "string" ? rawHero[23] : null,
        rank: typeof rawHero[24] === "string" || typeof rawHero[24] === "number" ? rawHero[24] : null,
        kills: finiteNumber(rawHero[25]) ?? 0,
        deaths: finiteNumber(rawHero[26]) ?? 0,
        assists: finiteNumber(rawHero[27]) ?? 0,
        equippedItem: typeof rawHero[28] === "string" ? rawHero[28] : null,
        equippedItemCharges: finiteNumber(rawHero[29]),
        sprintRemainingMs: finiteNumber(rawHero[32]) ?? 0,
        sprintCooldownMs: finiteNumber(rawHero[33]) ?? 0,
        strollRemainingMs: finiteNumber(rawHero[34]) ?? 0,
        strollCooldownMs: finiteNumber(rawHero[35]) ?? 0,
        yerbaMateActiveMs: finiteNumber(rawHero[36]) ?? 0,
        yerbaMateCooldownMs: finiteNumber(rawHero[37]) ?? 0,
        blinkDaggerCooldownMs: finiteNumber(rawHero[38]) ?? 0,
        accountXp: finiteNumber(rawHero[39]) ?? 0
      };
    }

    if (!rawHero || typeof rawHero !== "object" || typeof rawHero.name !== "string") return null;
    return {
      name: rawHero.name,
      faction: typeof rawHero.faction === "string" ? rawHero.faction : null,
      heroClass: typeof rawHero.heroClass === "string" ? rawHero.heroClass : null,
      lane: typeof rawHero.lane === "string" ? rawHero.lane : null,
      level: finiteNumber(rawHero.level) ?? 0,
      xp: finiteNumber(rawHero.xp) ?? 0,
      xpToNext: finiteNumber(rawHero.xpToNext) ?? 0,
      damage: finiteNumber(rawHero.damage) ?? 0,
      alive: rawHero.alive !== false,
      respawnTimer: rawHero.alive === false ? finiteNumber(rawHero.respawnTimer) : null,
      colorIndex: finiteNumber(rawHero.colorIndex),
      abilities: normalizeAbilityList(rawHero.abilities),
      pfpUrl: typeof rawHero.pfpUrl === "string" ? rawHero.pfpUrl : null,
      profileUrl: typeof rawHero.profileUrl === "string" ? rawHero.profileUrl : null,
      recallCooldownMs: finiteNumber(rawHero.recallCooldownMs) ?? 0,
      scoreboardFlags: finiteNumber(rawHero.scoreboardFlags),
      tokenHolder: getHeroTokenHolderStatus(rawHero),
      totalDamage: finiteNumber(rawHero.totalDamage) ??
        finiteNumber(rawHero.totalDamageDone) ??
        finiteNumber(rawHero.damageDone) ??
        finiteNumber(rawHero.cumulativeDamage) ??
        finiteNumber(rawHero.damage) ??
        0,
      abilityChoices: Array.isArray(rawHero.abilityChoices) ? rawHero.abilityChoices.filter(choice => typeof choice === "string") : [],
      mmr: finiteNumber(rawHero.mmr),
      rankedWins: finiteNumber(rawHero.rankedWins),
      rankedLosses: finiteNumber(rawHero.rankedLosses),
      skin: typeof rawHero.skin === "string" ? rawHero.skin : null,
      rank: typeof rawHero.rank === "string" || typeof rawHero.rank === "number" ? rawHero.rank : null,
      kills: finiteNumber(rawHero.kills) ?? 0,
      deaths: finiteNumber(rawHero.deaths) ?? 0,
      assists: finiteNumber(rawHero.assists) ?? 0,
      equippedItem: typeof rawHero.equippedItem === "string" ? rawHero.equippedItem : null,
      equippedItemCharges: finiteNumber(rawHero.equippedItemCharges) ??
        finiteNumber(rawHero.itemCharges) ??
        finiteNumber(rawHero.equippedItemChargeCount),
      equippedItemCooldownMs: firstFiniteNumber(
        rawHero.equippedItemCooldownMs,
        rawHero.equippedItemCooldownRemainingMs,
        rawHero.equippedItemCooldownRemaining,
        rawHero.itemCooldownMs,
        rawHero.itemCooldownRemainingMs,
        rawHero.itemCooldownRemaining
      ) ?? 0,
      equippedItemCooldownTotalMs: firstFiniteNumber(
        rawHero.equippedItemCooldownTotalMs,
        rawHero.equippedItemCooldownTotal,
        rawHero.itemCooldownTotalMs,
        rawHero.itemCooldownTotal
      ) ?? 0,
      sprintRemainingMs: finiteNumber(rawHero.sprintRemainingMs) ?? 0,
      sprintCooldownMs: finiteNumber(rawHero.sprintCooldownMs) ?? 0,
      strollRemainingMs: finiteNumber(rawHero.strollRemainingMs) ?? 0,
      strollCooldownMs: finiteNumber(rawHero.strollCooldownMs) ?? 0,
      yerbaMateActiveMs: finiteNumber(rawHero.yerbaMateActiveMs) ?? 0,
      yerbaMateCooldownMs: finiteNumber(rawHero.yerbaMateCooldownMs) ?? 0,
      blinkDaggerCooldownMs: finiteNumber(rawHero.blinkDaggerCooldownMs) ?? 0,
      accountXp: finiteNumber(rawHero.accountXp) ?? 0
    };
  }

  function normalizeAbilityList(rawAbilities) {
    if (!Array.isArray(rawAbilities)) return [];

    return rawAbilities
      .map(rawAbility => {
        if (Array.isArray(rawAbility)) {
          const id = typeof rawAbility[0] === "string" ? rawAbility[0] : null;
          if (!id) return null;
          return {
            id,
            level: finiteNumber(rawAbility[1]) ?? 0,
            cooldownRemaining: finiteNumber(rawAbility[2]) ?? 0,
            cooldownTotal: finiteNumber(rawAbility[3]) ?? 0,
            activeRemaining: finiteNumber(rawAbility[4]) ?? 0
          };
        }

        if (!rawAbility || typeof rawAbility !== "object") return null;
        const id = typeof rawAbility.id === "string" ? rawAbility.id : null;
        if (!id) return null;
        return {
          id,
          level: finiteNumber(rawAbility.level) ?? 0,
          cooldownRemaining: finiteNumber(rawAbility.cooldownRemaining) ?? 0,
          cooldownTotal: finiteNumber(rawAbility.cooldownTotal) ?? 0,
          activeRemaining: finiteNumber(rawAbility.activeRemaining) ?? 0
        };
      })
      .filter(Boolean);
  }

  function parseGameWinnerFromMessage(message) {
    const directWinner = normalizeFaction(message?.winner);
    if (directWinner) return directWinner;

    if (!Array.isArray(message?.events)) return null;
    for (let index = message.events.length - 1; index >= 0; index -= 1) {
      const winner = parseGameWinnerFromEvent(message.events[index]);
      if (winner) return winner;
    }

    return null;
  }

  function parseGameWinnerFromEvent(rawEvent) {
    if (Array.isArray(rawEvent)) {
      const eventType = typeof rawEvent[0] === "string" ? rawEvent[0] : finiteNumber(rawEvent[0]);
      if (eventType !== "game_over" && eventType !== COMPACT_GAME_OVER_EVENT_TYPE) return null;
      return normalizeFaction(rawEvent[4]);
    }

    if (!rawEvent || typeof rawEvent !== "object") return null;
    const eventType = typeof rawEvent.type === "string" ? rawEvent.type : finiteNumber(rawEvent.type);
    if (eventType !== "game_over" && eventType !== COMPACT_GAME_OVER_EVENT_TYPE) return null;
    return normalizeFaction(rawEvent.winner);
  }

  function normalizeFaction(value) {
    return indexedValue(FACTIONS, value);
  }

  function normalizeGameEndMmrChanges(rawChanges) {
    if (!rawChanges || typeof rawChanges !== "object") return null;

    const changes = new Map();
    for (const [name, rawChange] of Object.entries(rawChanges)) {
      if (!name) continue;
      const change = normalizeGameEndMmrChange(rawChange);
      if (change) changes.set(name, change);
    }

    return changes.size > 0 ? changes : null;
  }

  function normalizeGameEndMmrChange(rawChange) {
    if (Array.isArray(rawChange)) {
      const after = finiteNumber(rawChange[0]);
      const delta = finiteNumber(rawChange[1]);
      const presence = finiteNumber(rawChange[2]);
      if (after === null && delta === null) return null;
      return { after, delta, presence };
    }

    if (typeof rawChange === "number" || typeof rawChange === "string") {
      const delta = finiteNumber(rawChange);
      return delta === null ? null : { after: null, delta, presence: null };
    }

    if (!rawChange || typeof rawChange !== "object") return null;
    const after = finiteNumber(rawChange.after ?? rawChange.mmrAfter ?? rawChange.mmr);
    const before = finiteNumber(rawChange.before ?? rawChange.mmrBefore);
    const delta = finiteNumber(rawChange.delta ?? rawChange.change ?? rawChange.mmrDelta) ??
      (after !== null && before !== null ? after - before : null);
    const presence = finiteNumber(rawChange.presence);

    if (after === null && delta === null) return null;
    return { after, delta, presence };
  }

  function getGameEndMmrChange(mmrChanges, heroName) {
    if (!mmrChanges || !heroName) return null;
    if (mmrChanges instanceof Map) return mmrChanges.get(heroName) || null;
    if (typeof mmrChanges === "object") return normalizeGameEndMmrChange(mmrChanges[heroName]);
    return null;
  }

  function installKillSoundAnnouncer() {
    if (window.__dotaUiPlusKillSoundAnnouncerInstalled) return;
    window.__dotaUiPlusKillSoundAnnouncerInstalled = true;

    installGameAudioMuteSync();

    const unlock = () => {
      KILL_ANNOUNCER.unlocked = true;
      scheduleNextQueuedKillSound(0);
    };

    window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
    window.addEventListener("keydown", unlock, { capture: true });
  }

  function consumeHeroCommandSoundSnapshot(heroesByName) {
    const hero = getLoggedPlayerHero(heroesByName);
    if (!hero) {
      KILL_ANNOUNCER.previousCommandHero = null;
      return;
    }

    const previousHero = KILL_ANNOUNCER.previousCommandHero;
    KILL_ANNOUNCER.previousCommandHero = sanitizeHeroCommandSoundSnapshot(hero);

    if (!previousHero || !isSameHeroCommandSnapshot(hero, previousHero)) return;
    if (didHeroCommandSnapshotReset(hero, previousHero)) return;
    if (!getHeroCommandSoundProfile(hero)) return;

    const activatedCommands = getActivatedHeroCommandCount(hero, previousHero);
    for (let index = 0; index < activatedCommands; index += 1) {
      playLoggedPlayerHeroCommandSound(hero);
    }
  }

  function sanitizeHeroCommandSoundSnapshot(hero) {
    return {
      name: hero?.name || "",
      heroClass: typeof hero?.heroClass === "string" ? hero.heroClass : null,
      skin: typeof hero?.skin === "string" ? hero.skin : null,
      lane: typeof hero?.lane === "string" ? hero.lane : null,
      level: finiteNumber(hero?.level) ?? 0,
      kills: finiteNumber(hero?.kills) ?? 0,
      deaths: finiteNumber(hero?.deaths) ?? 0,
      sprintRemainingMs: Math.max(0, finiteNumber(hero?.sprintRemainingMs) ?? 0),
      strollRemainingMs: Math.max(0, finiteNumber(hero?.strollRemainingMs) ?? 0)
    };
  }

  function isSameHeroCommandSnapshot(hero, previousHero) {
    if (!hero?.name || !previousHero?.name) return false;
    return normalizeKillAnnouncerPlayerName(hero.name) === normalizeKillAnnouncerPlayerName(previousHero.name);
  }

  function didHeroCommandSnapshotReset(hero, previousHero) {
    return (finiteNumber(hero?.level) ?? 0) < (finiteNumber(previousHero?.level) ?? 0) ||
      (finiteNumber(hero?.kills) ?? 0) < (finiteNumber(previousHero?.kills) ?? 0) ||
      (finiteNumber(hero?.deaths) ?? 0) < (finiteNumber(previousHero?.deaths) ?? 0);
  }

  function getActivatedHeroCommandCount(hero, previousHero) {
    let count = 0;

    if (didHeroLaneSwitchActivate(hero, previousHero)) count += 1;
    if (didHeroMoveCommandActivate(hero, previousHero, "sprint")) count += 1;
    if (didHeroMoveCommandActivate(hero, previousHero, "stroll")) count += 1;

    return count;
  }

  function didHeroLaneSwitchActivate(hero, previousHero) {
    const lane = typeof hero?.lane === "string" ? hero.lane : null;
    const previousLane = typeof previousHero?.lane === "string" ? previousHero.lane : null;
    return LANES.includes(lane) && LANES.includes(previousLane) && lane !== previousLane;
  }

  function didHeroMoveCommandActivate(hero, previousHero, move) {
    return getHeroMoveActiveMs(previousHero, move) <= 0 && getHeroMoveActiveMs(hero, move) > 0;
  }

  function getHeroMoveActiveMs(hero, move) {
    if (move === "sprint") return Math.max(0, finiteNumber(hero?.sprintRemainingMs) ?? 0);
    if (move === "stroll") return Math.max(0, finiteNumber(hero?.strollRemainingMs) ?? 0);
    return 0;
  }

  function playLoggedPlayerHeroCommandSound(hero) {
    const soundKey = getNextHeroCommandSoundKey(hero);
    if (soundKey) playGameSound(soundKey);
  }

  function getHeroCommandSoundProfile(hero) {
    if (isSpaceMarineRangedHero(hero)) return "space_marine";
    if (hero?.heroClass === "melee") return "melee";
    return null;
  }

  function getNextHeroCommandSoundKey(hero) {
    const profile = getHeroCommandSoundProfile(hero);
    const soundKeys = HERO_COMMAND_SOUND_KEYS_BY_PROFILE[profile] || [];
    if (soundKeys.length === 0) return null;

    const index = KILL_ANNOUNCER.commandSoundIndexes.get(profile) ?? 0;
    KILL_ANNOUNCER.commandSoundIndexes.set(profile, (index + 1) % soundKeys.length);
    return soundKeys[index % soundKeys.length];
  }

  function numberedSoundKeys(prefix, count) {
    return Array.from({ length: Math.max(0, Math.round(finiteNumber(count) ?? 0)) }, (_, index) => `${prefix}_${index + 1}`);
  }

  function installGameAudioMuteSync() {
    syncGameAudioMutedState();

    let observedToggle = null;
    let toggleTextObserver = null;
    const syncSoon = () => window.setTimeout(syncGameAudioMutedState, 0);

    const attachToggle = () => {
      const toggle = document.getElementById("volume-toggle");
      if (!(toggle instanceof HTMLElement) || toggle === observedToggle) return;

      observedToggle = toggle;
      toggle.addEventListener("click", syncSoon);

      if (toggleTextObserver) toggleTextObserver.disconnect();
      toggleTextObserver = new MutationObserver(syncGameAudioMutedState);
      toggleTextObserver.observe(toggle, {
        childList: true,
        characterData: true,
        subtree: true
      });

      syncGameAudioMutedState();
    };

    attachToggle();
    if (document.documentElement) {
      const documentObserver = new MutationObserver(attachToggle);
      documentObserver.observe(document.documentElement, {
        childList: true,
        subtree: true
      });
    }

    window.addEventListener("storage", event => {
      if (event.key === GAME_AUDIO_MUTED_STORAGE_KEY) syncGameAudioMutedState();
    });
    window.addEventListener("focus", syncGameAudioMutedState);
  }

  function syncGameAudioMutedState() {
    const muted = isGameAudioMuted();
    const wasMuted = KILL_ANNOUNCER.muted;
    KILL_ANNOUNCER.muted = muted;

    if (muted) {
      stopAndClearKillSounds();
      return;
    }

    if (wasMuted) scheduleNextQueuedKillSound(0);
  }

  function isGameAudioMuted() {
    try {
      if (localStorage.getItem(GAME_AUDIO_MUTED_STORAGE_KEY) === "1") return true;
    } catch {
      // Fall back to the toolbar text when localStorage is unavailable.
    }

    const toggle = document.getElementById("volume-toggle");
    return toggle instanceof HTMLElement && toggle.textContent?.includes("🔇") === true;
  }

  function stopAndClearKillSounds() {
    clearQueuedKillAnnouncerSounds();

    if (KILL_ANNOUNCER.activeStops.size > 0) {
      Array.from(KILL_ANNOUNCER.activeStops).forEach(stop => {
        try {
          stop();
        } catch {
          // Individual stop callbacks should not prevent other active sounds from stopping.
        }
      });
      return;
    }

    const stop = KILL_ANNOUNCER.currentStop;
    if (typeof stop === "function") {
      stop();
      return;
    }

    for (const audio of KILL_ANNOUNCER.activeAudios) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore media elements that are already torn down.
      }
    }

    const audio = KILL_ANNOUNCER.currentAudio;
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore media elements that are already torn down.
      }
    }

    KILL_ANNOUNCER.activeAudios.clear();
    KILL_ANNOUNCER.currentAudio = null;
    KILL_ANNOUNCER.currentStop = null;
    KILL_ANNOUNCER.playing = false;
  }

  function consumeBaseUnderAttackSnapshot(buildings, timestamp = Date.now()) {
    if (!Array.isArray(buildings)) return;

    const baseHpByFaction = getBaseHpByFaction(buildings);
    if (baseHpByFaction.size === 0) {
      KILL_ANNOUNCER.previousBaseHpByFaction = new Map();
      return;
    }

    const normalizedTimestamp = finiteNumber(timestamp) ?? Date.now();
    for (const [faction, currentHp] of baseHpByFaction) {
      const previousHp = KILL_ANNOUNCER.previousBaseHpByFaction.get(faction);
      if (previousHp !== undefined && currentHp < previousHp && shouldPlayBaseUnderAttackSound(faction, normalizedTimestamp)) {
        KILL_ANNOUNCER.lastBaseAttackSoundAtByFaction.set(faction, normalizedTimestamp);
        playGameSound(BASE_UNDER_ATTACK_SOUND_KEY);
      }
    }

    KILL_ANNOUNCER.previousBaseHpByFaction = baseHpByFaction;
  }

  function getBaseHpByFaction(buildings) {
    const baseHpByFaction = new Map();

    for (const building of buildings) {
      if (!building || building.type !== "base") continue;

      const faction = normalizeFaction(building.faction);
      if (!faction) continue;

      const hp = Math.max(0, finiteNumber(building.hp) ?? 0);
      baseHpByFaction.set(faction, (baseHpByFaction.get(faction) ?? 0) + hp);
    }

    return baseHpByFaction;
  }

  function consumeTowerDeathSnapshot(buildings) {
    if (!Array.isArray(buildings)) return;

    if (buildings.length === 0) {
      KILL_ANNOUNCER.previousTowerHpByKey = new Map();
      return;
    }

    const towerHpByKey = getTowerHpByKey(buildings);
    if (KILL_ANNOUNCER.previousTowerHpByKey.size > 0) {
      for (const [key, previousTower] of KILL_ANNOUNCER.previousTowerHpByKey) {
        if (!previousTower || previousTower.hp <= 0) continue;

        const currentTower = towerHpByKey.get(key);
        const currentHp = currentTower ? currentTower.hp : 0;
        if (currentHp <= 0) {
          playGameSound(TOWER_DEATH_SOUND_KEY);
        }
      }
    }

    KILL_ANNOUNCER.previousTowerHpByKey = towerHpByKey;
  }

  function getTowerHpByKey(buildings) {
    const towerHpByKey = new Map();

    for (const building of buildings) {
      if (!building || building.type !== "tower") continue;

      towerHpByKey.set(getBuildingStateKey(building), {
        hp: Math.max(0, finiteNumber(building.hp) ?? 0)
      });
    }

    return towerHpByKey;
  }

  function consumeEnemyMiddleTowerKilledSnapshot(buildings, heroesByName) {
    if (!Array.isArray(buildings)) return;

    if (buildings.length === 0) {
      KILL_ANNOUNCER.previousMiddleTowerHpByKey = new Map();
      return;
    }

    const middleTowerHpByKey = getMiddleTowerHpByKey(buildings);
    const playerFaction = normalizeFaction(getLoggedPlayerHero(heroesByName)?.faction);

    if (playerFaction && KILL_ANNOUNCER.previousMiddleTowerHpByKey.size > 0) {
      for (const [key, previousTower] of KILL_ANNOUNCER.previousMiddleTowerHpByKey) {
        if (!previousTower || previousTower.faction === playerFaction || previousTower.hp <= 0) continue;

        const currentTower = middleTowerHpByKey.get(key);
        const currentHp = currentTower ? currentTower.hp : 0;
        if (currentHp <= 0) {
          playGameSound(ENEMY_MIDDLE_TOWER_KILLED_SOUND_KEY);
        }
      }
    }

    KILL_ANNOUNCER.previousMiddleTowerHpByKey = middleTowerHpByKey;
  }

  function getMiddleTowerHpByKey(buildings) {
    const middleTowerHpByKey = new Map();

    for (const building of buildings) {
      if (!isMiddleTowerBuilding(building)) continue;

      const faction = normalizeFaction(building.faction);
      if (!faction) continue;

      middleTowerHpByKey.set(getBuildingStateKey(building), {
        faction,
        hp: Math.max(0, finiteNumber(building.hp) ?? 0)
      });
    }

    return middleTowerHpByKey;
  }

  function isMiddleTowerBuilding(building) {
    return building?.type === "tower" && getBuildingLane(building) === "mid";
  }

  function getBuildingStateKey(building) {
    if (building?.id !== undefined && building?.id !== null) return String(building.id);

    const faction = normalizeFaction(building?.faction) || "unknown";
    const x = Math.round(finiteNumber(building?.x) ?? 0);
    const y = Math.round(finiteNumber(building?.y) ?? 0);
    return `${faction}:${building?.type || "building"}:${x}:${y}`;
  }

  function getBuildingLane(building) {
    if (typeof building?.lane === "string" && LANES.includes(building.lane)) return building.lane;

    const x = finiteNumber(building?.x);
    const y = finiteNumber(building?.y);
    if (x === null || y === null) return null;

    let nearestLane = null;
    let nearestDistance = Infinity;
    for (const lane of LANES) {
      const distance = getPointToPathDistanceSquared(x, y, LANE_PATHS[lane]);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestLane = lane;
      }
    }

    return nearestLane;
  }

  function getPointToPathDistanceSquared(x, y, path) {
    if (!Array.isArray(path) || path.length === 0) return Infinity;

    let distance = Infinity;
    for (let index = 1; index < path.length; index += 1) {
      distance = Math.min(distance, getPointToSegmentDistanceSquared(x, y, path[index - 1], path[index]));
    }

    return distance;
  }

  function getPointToSegmentDistanceSquared(x, y, start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared <= 0) return getPointDistanceSquared(x, y, start.x, start.y);

    const t = Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / lengthSquared));
    const projectedX = start.x + t * dx;
    const projectedY = start.y + t * dy;
    return getPointDistanceSquared(x, y, projectedX, projectedY);
  }

  function getPointDistanceSquared(x1, y1, x2, y2) {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return dx * dx + dy * dy;
  }

  function shouldPlayBaseUnderAttackSound(faction, timestamp) {
    const lastPlayedAt = finiteNumber(KILL_ANNOUNCER.lastBaseAttackSoundAtByFaction.get(faction)) ?? 0;
    return !lastPlayedAt || timestamp - lastPlayedAt >= BASE_UNDER_ATTACK_COOLDOWN_MS;
  }

  function consumeGameSoundEvents(rawEvents, state, timestamp = Date.now()) {
    const events = normalizeGameSoundEvents(rawEvents);
    if (events.length === 0) return;

    const normalizedTimestamp = finiteNumber(timestamp) ?? Date.now();
    prunePendingBasicHeroAttacks(normalizedTimestamp);

    for (const event of events) {
      if (event.type === "attack") {
        rememberBasicHeroAttackEvent(event, state, normalizedTimestamp);
      } else if (event.type === "hit") {
        playBasicHeroHitSound(event, state, normalizedTimestamp);
      } else if (event.type === "recall") {
        playGameSound(RECALL_SOUND_KEY);
      } else if (event.type === "game_over") {
        playGameOverEventSound(event, state, normalizedTimestamp);
      } else if (event.type === "level_up") {
        playLoggedPlayerLevelUpEventSound(event, state, normalizedTimestamp);
      } else if (event.type === "death" && isDragonDeathEvent(event, state)) {
        playDragonDeathSoundOnce(event.unitId, normalizedTimestamp);
      } else if (event.type === "dragon_spawn" || isDragonSpawnEvent(event, state)) {
        playGameSound(DRAGON_SPAWN_SOUND_KEY);
      } else {
        playHeroSkillSound(event, state);
      }
    }
  }

  function normalizeGameSoundEvents(rawEvents) {
    if (!Array.isArray(rawEvents)) return [];

    return rawEvents
      .map(normalizeGameSoundEvent)
      .filter(Boolean);
  }

  function normalizeGameSoundEvent(rawEvent) {
    if (Array.isArray(rawEvent)) {
      const type = indexedValue(GAME_EVENT_TYPES, rawEvent[0]);
      if (!type) return null;

      const event = {
        type,
        unitId: rawEvent[1],
        x: finiteNumber(rawEvent[2]),
        y: finiteNumber(rawEvent[3])
      };

      if (type === "game_over") {
        event.winner = normalizeFaction(rawEvent[4]);
      } else if (type === "cleave" || type === "fireball" || type === "ring_of_healing") {
        event.targetIds = Array.isArray(rawEvent[4]) ? rawEvent[4] : [];
        if (type === "fireball" && rawEvent[5]) event.casterSkin = rawEvent[5];
      } else if (type === "thorns" || type === "critical_strike" || type === "soul_harvest" || type === "rat_skull_revive") {
        event.damage = finiteNumber(rawEvent[4]) ?? 0;
      } else if (type === "ping") {
        event.pingType = rawEvent[4];
        event.pingerName = rawEvent[5];
        event.pingerFaction = normalizeFaction(rawEvent[6]);
      } else if (type === "blink_dagger") {
        event.toX = finiteNumber(rawEvent[4]);
        event.toY = finiteNumber(rawEvent[5]);
      } else if (type === "emote") {
        event.emoteTier = finiteNumber(rawEvent[4]) ?? 0;
      }

      return event;
    }

    if (!rawEvent || typeof rawEvent !== "object" || typeof rawEvent.type !== "string") return null;
    return {
      ...rawEvent,
      x: finiteNumber(rawEvent.x),
      y: finiteNumber(rawEvent.y)
    };
  }

  function playGameOverEventSound(event, state, timestamp) {
    playGameOverSoundOnce(event?.winner, state?.heroesByName, timestamp);
  }

  function playLoggedPlayerLevelUpEventSound(event, state, timestamp) {
    const hero = resolveHeroForSoundEvent(event, state);
    if (!hero || !isLoggedPlayerHero(hero, state?.heroesByName)) return;

    playLoggedPlayerLevelUpSoundOnce(hero, timestamp);
  }

  function isDragonSpawnEvent(event, state) {
    if (event?.type !== "spawn") return false;

    const unit = findUnitById(state, event.unitId);
    return unit?.type === "dragon";
  }

  function isDragonDeathEvent(event, state) {
    if (event?.type !== "death") return false;

    const unit = findUnitById(state, event.unitId);
    return unit?.type === "dragon";
  }

  function consumeDragonDeathSnapshot(previousUnits, currentUnits, { heroes = null, isGameOverSnapshot = false } = {}) {
    if (!Array.isArray(previousUnits) || !Array.isArray(currentUnits)) return;
    if (previousUnits.length === 0 || currentUnits.length === 0) return;
    if (isGameOverSnapshot || isFreshGameHeroSnapshot(heroes)) return;

    const currentUnitIds = new Set(currentUnits.map(unit => unit?.id).filter(id => id !== null && id !== undefined));
    const currentDragonById = new Map(currentUnits
      .filter(unit => unit?.type === "dragon" && unit.id !== null && unit.id !== undefined)
      .map(unit => [unit.id, unit]));

    for (const unit of previousUnits) {
      if (!unit || unit.type !== "dragon" || unit.id === null || unit.id === undefined) continue;
      const currentDragon = currentDragonById.get(unit.id);
      if (currentDragon && (finiteNumber(unit.hp) ?? 0) > 0 && (finiteNumber(currentDragon.hp) ?? 0) <= 0) {
        playDragonDeathSoundOnce(unit.id);
      }
      if (!currentUnitIds.has(unit.id)) {
        playDragonDeathSoundOnce(unit.id);
      }
    }
  }

  function playDragonDeathSoundOnce(unitId, timestamp = Date.now()) {
    const normalizedTimestamp = finiteNumber(timestamp) ?? Date.now();
    const key = unitId === null || unitId === undefined ? "unknown" : String(unitId);
    const lastPlayedAt = finiteNumber(KILL_ANNOUNCER.lastDragonDeathSoundAtByUnitId.get(key)) ?? 0;
    if (lastPlayedAt && normalizedTimestamp - lastPlayedAt < DRAGON_DEATH_SOUND_DEDUP_WINDOW_MS) return;

    KILL_ANNOUNCER.lastDragonDeathSoundAtByUnitId.set(key, normalizedTimestamp);
    pruneDragonDeathSoundDedupe(normalizedTimestamp);
    playGameSound(DRAGON_DEATH_SOUND_KEY);
  }

  function pruneDragonDeathSoundDedupe(timestamp = Date.now()) {
    const normalizedTimestamp = finiteNumber(timestamp) ?? Date.now();
    for (const [key, lastPlayedAt] of KILL_ANNOUNCER.lastDragonDeathSoundAtByUnitId) {
      if (normalizedTimestamp - lastPlayedAt > DRAGON_DEATH_SOUND_DEDUP_WINDOW_MS * 2) {
        KILL_ANNOUNCER.lastDragonDeathSoundAtByUnitId.delete(key);
      }
    }
  }

  function resolveHeroForSoundEvent(event, state) {
    const unit = findUnitById(state, event?.unitId);
    const unitHero = resolveHeroForUnit(unit, state);
    if (unitHero) return unitHero;

    const ownerName = typeof event?.ownerName === "string"
      ? event.ownerName
      : typeof event?.heroName === "string"
        ? event.heroName
        : typeof event?.name === "string"
          ? event.name
          : null;
    if (!ownerName || !(state?.heroesByName instanceof Map)) return null;

    const directHero = state.heroesByName.get(ownerName);
    if (directHero) return directHero;

    const normalizedOwnerName = normalizeKillAnnouncerPlayerName(ownerName);
    if (!normalizedOwnerName) return null;
    return Array.from(state.heroesByName.values())
      .find(hero => normalizeKillAnnouncerPlayerName(hero?.name) === normalizedOwnerName) || null;
  }

  function rememberBasicHeroAttackEvent(event, state, timestamp) {
    const unit = findUnitById(state, event.unitId);
    if (!unit?.isHero) return;

    const hero = resolveHeroForUnit(unit, state);
    const heroClass = hero?.heroClass || unit.heroClass || heroClassFromUnitType(unit.type);
    if (!BASIC_HIT_SOUND_BY_CLASS[heroClass]) return;

    const faction = normalizeFaction(hero?.faction ?? unit.faction);
    if (!faction) return;

    KILL_ANNOUNCER.pendingBasicHeroAttacks.push({
      unitId: unit.id,
      heroClass,
      skin: hero?.skin || unit.skin || null,
      faction,
      timestamp,
      x: finiteNumber(event.x) ?? finiteNumber(unit.x) ?? 0,
      y: finiteNumber(event.y) ?? finiteNumber(unit.y) ?? 0
    });

    while (KILL_ANNOUNCER.pendingBasicHeroAttacks.length > 40) {
      KILL_ANNOUNCER.pendingBasicHeroAttacks.shift();
    }
  }

  function playBasicHeroHitSound(event, state, timestamp) {
    const target = findBasicHitTarget(state, event.unitId);
    if (!target) return;

    const targetFaction = normalizeFaction(target.faction);
    if (!targetFaction) return;

    const attackIndex = findPendingBasicHeroAttackIndex(targetFaction, timestamp);
    if (attackIndex < 0) return;

    const [attack] = KILL_ANNOUNCER.pendingBasicHeroAttacks.splice(attackIndex, 1);
    if (!isBasicHitSoundTarget(target)) return;

    const soundKey = getBasicHitSoundKey(attack);
    if (soundKey) playGameSound(soundKey);
  }

  function getBasicHitSoundKey(attack) {
    if (attack?.heroClass === "ranged" && attack?.skin === "space_marine") {
      return SPACE_MARINE_HIT_SOUND_KEY;
    }
    return BASIC_HIT_SOUND_BY_CLASS[attack?.heroClass] || null;
  }

  function findBasicHitTarget(state, unitId) {
    const unit = findUnitById(state, unitId);
    if (unit) return { ...unit, kind: "unit" };

    const building = findBuildingById(state, unitId);
    if (building) return { ...building, kind: "building" };

    return null;
  }

  function isBasicHitSoundTarget(target) {
    if (target?.kind === "building") return true;
    return target?.kind === "unit";
  }

  function findPendingBasicHeroAttackIndex(targetFaction, timestamp) {
    prunePendingBasicHeroAttacks(timestamp);

    return KILL_ANNOUNCER.pendingBasicHeroAttacks.findIndex(attack => {
      if (!attack || attack.faction === targetFaction) return false;
      return timestamp - attack.timestamp <= 2500;
    });
  }

  function prunePendingBasicHeroAttacks(timestamp) {
    const normalizedTimestamp = finiteNumber(timestamp) ?? Date.now();
    KILL_ANNOUNCER.pendingBasicHeroAttacks = KILL_ANNOUNCER.pendingBasicHeroAttacks
      .filter(attack => attack && normalizedTimestamp - attack.timestamp <= 2500);
  }

  function playHeroSkillSound(event, state) {
    const unit = findUnitById(state, event.unitId);
    const hero = resolveHeroForUnit(unit, state);
    const heroClass = hero?.heroClass || unit?.heroClass || heroClassFromUnitType(unit?.type);

    let soundKey = null;
    if (heroClass === "mage") {
      soundKey = MAGE_SKILL_SOUND_BY_EVENT_TYPE[event?.type];
    } else if (heroClass === "melee") {
      soundKey = MELEE_SKILL_SOUND_BY_EVENT_TYPE[event?.type];
    }

    if (!soundKey) return;

    playGameSound(soundKey);
  }

  function findUnitById(state, unitId) {
    if (!state || unitId === undefined || unitId === null) return null;
    return state.units.find(unit => String(unit?.id) === String(unitId)) || null;
  }

  function findBuildingById(state, buildingId) {
    if (!state || buildingId === undefined || buildingId === null) return null;
    return state.buildings.find(building => String(building?.id) === String(buildingId)) || null;
  }

  function resolveHeroForUnit(unit, state) {
    if (!unit?.isHero) return null;
    if (unit.ownerName && state?.heroesByName instanceof Map) {
      const hero = state.heroesByName.get(unit.ownerName);
      if (hero) return hero;
    }

    return {
      name: unit.ownerName || null,
      faction: unit.faction,
      heroClass: unit.heroClass || heroClassFromUnitType(unit.type),
      skin: unit.skin || null
    };
  }

  function consumeHeroDeathSoundEvents(hero, previousHero) {
    if (!didHeroDie(hero, previousHero)) return;

    const soundKey = getHeroDeathSoundKey(hero);
    if (soundKey) playGameSound(soundKey);
  }

  function getHeroDeathSoundKey(hero) {
    if (hero?.heroClass === "melee") return MELEE_DEATH_SOUND_KEY;
    if (hero?.heroClass === "mage") return MAGE_DEATH_SOUND_KEY;

    if (hero?.heroClass === "ranged") {
      if (hero.skin === "dark_archer") return DARK_ARCHER_DEATH_SOUND_KEY;
      if (isUnskinnedHeroSkin(hero.skin)) return RANGED_DEATH_SOUND_KEY;
    }

    return null;
  }

  function isUnskinnedHeroSkin(skin) {
    return !skin;
  }

  function consumeSpaceMarineHeroSoundEvents(hero, previousHero, heroesByName) {
    if (!isSpaceMarineRangedHero(hero)) return;

    if (didHeroDie(hero, previousHero)) {
      playGameSound(SPACE_MARINE_DEATH_SOUND_KEY);
    }

    if (didSpaceMarineUseStim(hero, previousHero)) {
      playGameSound(SPACE_MARINE_STIM_SOUND_KEY);
    }

    if (isLoggedPlayerHero(hero, heroesByName) && didHeroRespawn(hero, previousHero)) {
      playGameSound(SPACE_MARINE_SPAWN_SOUND_KEY);
    }
  }

  function isSpaceMarineRangedHero(hero) {
    return hero?.heroClass === "ranged" && hero?.skin === "space_marine";
  }

  function didHeroDie(hero, previousHero) {
    if (!hero || !previousHero) return false;
    if (previousHero.alive !== false && hero.alive === false) return true;

    const previousDeaths = finiteNumber(previousHero.deaths) ?? 0;
    const currentDeaths = finiteNumber(hero.deaths) ?? 0;
    return currentDeaths > previousDeaths;
  }

  function didHeroRespawn(hero, previousHero) {
    return !!hero && !!previousHero && previousHero.alive === false && hero.alive !== false;
  }

  function didSpaceMarineUseStim(hero, previousHero) {
    const ability = getHeroAbilityByCanonicalId(hero, "bloodlust");
    const previousAbility = getHeroAbilityByCanonicalId(previousHero, "bloodlust");
    if (!ability || !previousAbility) return false;

    const activeRemaining = finiteNumber(ability.activeRemaining) ?? 0;
    const previousActiveRemaining = finiteNumber(previousAbility.activeRemaining) ?? 0;
    return previousActiveRemaining <= 0 && activeRemaining > 0;
  }

  function getHeroAbilityByCanonicalId(hero, abilityId) {
    const canonicalId = canonicalAbilityId(abilityId);
    if (!Array.isArray(hero?.abilities)) return null;

    return hero.abilities.find(ability => canonicalAbilityId(ability?.id) === canonicalId) || null;
  }

  function consumeKillSoundHeroSnapshot(heroes, timestamp = Date.now(), options = {}) {
    if (!Array.isArray(heroes) || heroes.length === 0) return;

    const currentHeroesByName = new Map(heroes
      .filter(hero => typeof hero?.name === "string" && hero.name)
      .map(hero => [hero.name, hero]));
    if (currentHeroesByName.size === 0) return;

    const normalizedTimestamp = finiteNumber(timestamp) ?? Date.now();
    const isGameOverSnapshot = options.isGameOverSnapshot === true;
    if (!isGameOverSnapshot && KILL_ANNOUNCER.awaitingGameStart && isFreshGameStartSnapshot(currentHeroesByName)) {
      initializeKillAnnouncerSnapshot(currentHeroesByName);
      KILL_ANNOUNCER.awaitingGameStart = false;
      playGameSound(GAME_START_SOUND_KEY);
      return;
    }

    const shouldInitialize = !KILL_ANNOUNCER.initialized;
    const shouldReset = !shouldInitialize && shouldResetKillAnnouncer(currentHeroesByName);
    if (shouldInitialize || shouldReset) {
      const shouldPlayGameStart = !isGameOverSnapshot && isFreshGameStartSnapshot(currentHeroesByName);
      initializeKillAnnouncerSnapshot(currentHeroesByName);
      if (shouldPlayGameStart) playGameSound(GAME_START_SOUND_KEY);
      if (isGameOverSnapshot) rememberKillSoundGameEnded();
      return;
    }

    const killEventVictims = buildKillEventVictimQueue(currentHeroesByName, KILL_ANNOUNCER.previousHeroesByName);
    const nextStreaksByName = new Map();
    const nextMultiKillsByName = pruneKillAnnouncerMultiKills(KILL_ANNOUNCER.multiKillsByName, normalizedTimestamp);
    const currentTotalKills = sumHeroKills(currentHeroesByName);

    for (const [name, hero] of currentHeroesByName) {
      const previousHero = KILL_ANNOUNCER.previousHeroesByName.get(name);
      const previousStreak = KILL_ANNOUNCER.streaksByName.get(name) ?? 0;
      let nextStreak = previousStreak;

      if (!previousHero) {
        nextStreaksByName.set(name, 0);
        continue;
      }

      const previousDeaths = finiteNumber(previousHero.deaths) ?? 0;
      const currentDeaths = finiteNumber(hero.deaths) ?? 0;
      if (currentDeaths > previousDeaths) nextStreak = 0;

      consumeHeroDeathSoundEvents(hero, previousHero);
      consumeSpaceMarineHeroSoundEvents(hero, previousHero, currentHeroesByName);

      const previousKills = finiteNumber(previousHero.kills) ?? 0;
      const currentKills = finiteNumber(hero.kills) ?? 0;
      const killDelta = Math.max(0, currentKills - previousKills);

      for (let index = 0; index < killDelta; index += 1) {
        const totalKillsBefore = KILL_ANNOUNCER.totalKills;
        KILL_ANNOUNCER.totalKills += 1;
        nextStreak += 1;
        const multiKillCount = registerKillAnnouncerMultiKill(name, normalizedTimestamp, nextMultiKillsByName);
        const victim = shiftKillEventVictim(hero, killEventVictims);
        appendKillEventFeedMessages({
          hero,
          victim,
          streak: nextStreak,
          totalKillsBefore,
          multiKillCount,
          killCount: previousKills + index + 1,
          timestamp: normalizedTimestamp
        });
        enqueueKillAnnouncerSounds(getKillAnnouncerSoundKeys({
          hero,
          heroesByName: currentHeroesByName,
          streak: nextStreak,
          totalKillsBefore,
          multiKillCount
        }));
        appendKillAnnouncerFeedMessages({
          hero,
          streak: nextStreak,
          multiKillCount
        });
      }

      nextStreaksByName.set(name, nextStreak);
    }

    KILL_ANNOUNCER.totalKills = Math.max(KILL_ANNOUNCER.totalKills, currentTotalKills);
    KILL_ANNOUNCER.previousHeroesByName = currentHeroesByName;
    KILL_ANNOUNCER.streaksByName = nextStreaksByName;
    KILL_ANNOUNCER.multiKillsByName = nextMultiKillsByName;
    if (isGameOverSnapshot) rememberKillSoundGameEnded();
  }

  function shouldResetKillAnnouncer(currentHeroesByName) {
    if (!KILL_ANNOUNCER.initialized) return true;
    if (KILL_ANNOUNCER.previousHeroesByName.size === 0) return true;

    const currentTotalKills = sumHeroKills(currentHeroesByName);
    if (currentTotalKills < KILL_ANNOUNCER.totalKills) return true;
    if (currentTotalKills === 0 && KILL_ANNOUNCER.totalKills > 0) return true;

    for (const [name, hero] of currentHeroesByName) {
      const previousHero = KILL_ANNOUNCER.previousHeroesByName.get(name);
      if (!previousHero) continue;
      if ((finiteNumber(hero.kills) ?? 0) < (finiteNumber(previousHero.kills) ?? 0)) return true;
      if ((finiteNumber(hero.deaths) ?? 0) < (finiteNumber(previousHero.deaths) ?? 0)) return true;
    }

    return false;
  }

  function initializeKillAnnouncerSnapshot(heroesByName) {
    KILL_ANNOUNCER.initialized = true;
    KILL_ANNOUNCER.previousHeroesByName = new Map(heroesByName);
    KILL_ANNOUNCER.streaksByName = new Map(Array.from(heroesByName.keys()).map(name => [name, 0]));
    KILL_ANNOUNCER.multiKillsByName = new Map();
    KILL_ANNOUNCER.totalKills = sumHeroKills(heroesByName);
    clearQueuedKillAnnouncerSounds();
    KILL_ANNOUNCER.playing = false;
    KILL_ANNOUNCER.currentAudio = null;
    KILL_ANNOUNCER.lastGameOverSoundSignature = "";
    KILL_ANNOUNCER.lastGameOverSoundRosterSignature = "";
    KILL_ANNOUNCER.lastGameOverSoundAt = 0;
    KILL_ANNOUNCER.lastLevelUpSoundHeroName = "";
    KILL_ANNOUNCER.lastLevelUpSoundAt = 0;
  }

  function sumHeroKills(heroesByName) {
    let total = 0;
    for (const hero of heroesByName.values()) {
      total += Math.max(0, finiteNumber(hero?.kills) ?? 0);
    }
    return total;
  }

  function sumHeroDeaths(heroesByName) {
    let total = 0;
    for (const hero of heroesByName.values()) {
      total += Math.max(0, finiteNumber(hero?.deaths) ?? 0);
    }
    return total;
  }

  function isFreshGameStartSnapshot(heroesByName) {
    if (!(heroesByName instanceof Map) || heroesByName.size === 0) return false;
    if (sumHeroKills(heroesByName) > 0 || sumHeroDeaths(heroesByName) > 0) return false;

    for (const hero of heroesByName.values()) {
      if (hero?.alive === false) return false;
    }

    return true;
  }

  function rememberKillSoundGameEnded() {
    KILL_ANNOUNCER.awaitingGameStart = true;
  }

  function registerKillAnnouncerMultiKill(name, timestamp, multiKillsByName) {
    const normalizedTimestamp = finiteNumber(timestamp) ?? Date.now();
    const previous = multiKillsByName.get(name);
    const count = previous && normalizedTimestamp - previous.lastKillAt <= KILL_ANNOUNCER_MULTI_KILL_WINDOW_MS
      ? previous.count + 1
      : 1;

    multiKillsByName.set(name, {
      count,
      lastKillAt: normalizedTimestamp
    });
    return count;
  }

  function pruneKillAnnouncerMultiKills(multiKillsByName, timestamp) {
    const normalizedTimestamp = finiteNumber(timestamp) ?? Date.now();
    const pruned = new Map();

    for (const [name, entry] of multiKillsByName) {
      const lastKillAt = finiteNumber(entry?.lastKillAt);
      if (lastKillAt === null || normalizedTimestamp - lastKillAt > KILL_ANNOUNCER_MULTI_KILL_WINDOW_MS) continue;

      pruned.set(name, {
        count: Math.max(1, Math.round(finiteNumber(entry?.count) ?? 1)),
        lastKillAt
      });
    }

    return pruned;
  }

  function buildKillEventVictimQueue(currentHeroesByName, previousHeroesByName) {
    if (!(currentHeroesByName instanceof Map) || !(previousHeroesByName instanceof Map)) return [];

    const victims = [];
    let totalKillDelta = 0;
    let totalDeathDelta = 0;
    for (const [name, hero] of currentHeroesByName) {
      const previousHero = previousHeroesByName.get(name);
      if (!previousHero) continue;

      const previousKills = finiteNumber(previousHero.kills) ?? 0;
      const currentKills = finiteNumber(hero.kills) ?? 0;
      totalKillDelta += Math.max(0, currentKills - previousKills);

      const previousDeaths = finiteNumber(previousHero.deaths) ?? 0;
      const currentDeaths = finiteNumber(hero.deaths) ?? 0;
      const deathDelta = Math.max(0, currentDeaths - previousDeaths);
      totalDeathDelta += deathDelta;
      for (let index = 0; index < deathDelta; index += 1) {
        victims.push(hero);
      }
    }

    return totalKillDelta === 1 && totalDeathDelta === 1 ? victims : [];
  }

  function shiftKillEventVictim(killerHero, victims) {
    if (!Array.isArray(victims) || victims.length === 0) return null;

    const killerFaction = normalizeFaction(killerHero?.faction);
    let index = -1;
    if (killerFaction) {
      index = victims.findIndex(victim => {
        const victimFaction = normalizeFaction(victim?.faction);
        return victimFaction && victimFaction !== killerFaction;
      });
    }

    if (index < 0) {
      index = victims.findIndex(victim => victim?.name && victim.name !== killerHero?.name);
    }
    if (index < 0) index = 0;

    const [victim] = victims.splice(index, 1);
    return victim || null;
  }

  function getKillAnnouncerSoundKeys({ hero, heroesByName, streak, totalKillsBefore, multiKillCount }) {
    const keys = [];

    if (isLoggedPlayerHero(hero, heroesByName)) {
      keys.push("my_kill");
    }

    if (totalKillsBefore <= 0) {
      keys.push("first_blood");
    }

    const multiKillSound = getKillAnnouncerMultiKillSoundKey(multiKillCount);
    if (multiKillSound) keys.push(multiKillSound);

    const streakSound = getKillAnnouncerStreakSoundKey(streak);
    if (streakSound) keys.push(streakSound);

    return keys;
  }

  function appendKillEventFeedMessages({ hero, victim, streak, totalKillsBefore, multiKillCount, killCount, timestamp }) {
    if (!hero?.name) return;

    const baseEntry = buildHeroEventEntryBase(hero, timestamp);
    if (victim?.name) {
      appendGameEventFeedEntry({
        ...baseEntry,
        ...buildKillEventTargetFields(victim),
        kind: "kill",
        killCount: Math.max(0, Math.round(finiteNumber(killCount) ?? finiteNumber(hero.kills) ?? 0)),
        firstBlood: totalKillsBefore <= 0
      });
    }

    const multiKillLabel = getKillAnnouncerMultiKillLabel(multiKillCount);
    if (multiKillLabel) {
      appendGameEventFeedEntry({
        ...baseEntry,
        kind: "multi_kill",
        label: multiKillLabel,
        multiKillCount: Math.max(0, Math.round(finiteNumber(multiKillCount) ?? 0))
      });
    }

    const streakLabel = getKillAnnouncerStreakLabel(streak);
    if (streakLabel) {
      appendGameEventFeedEntry({
        ...baseEntry,
        kind: "kill_streak",
        label: streakLabel,
        streak: Math.max(0, Math.round(finiteNumber(streak) ?? 0))
      });
    }
  }

  function buildKillEventTargetFields(victim) {
    if (!victim?.name) {
      return {
        targetHeroName: "",
        targetHeroFaction: null
      };
    }

    return {
      targetHeroName: victim.name,
      targetHeroFaction: normalizeFaction(victim.faction),
      targetHeroClass: typeof victim.heroClass === "string" ? victim.heroClass : null,
      targetHeroLevel: finiteNumber(victim.level) ?? 0,
      targetHeroMmr: finiteNumber(victim.mmr)
    };
  }

  function getKillAnnouncerMultiKillSoundKey(multiKillCount) {
    const count = Math.max(0, Math.round(finiteNumber(multiKillCount) ?? 0));
    if (count < 2) return null;
    return KILL_ANNOUNCER_MULTI_KILL_SOUNDS[Math.min(5, count)] || null;
  }

  function getKillAnnouncerMultiKillLabel(multiKillCount) {
    const count = Math.max(0, Math.round(finiteNumber(multiKillCount) ?? 0));
    if (count < 2) return null;
    return KILL_ANNOUNCER_MULTI_KILL_LABELS[Math.min(5, count)] || null;
  }

  function getKillAnnouncerStreakSoundKey(streak) {
    const count = Math.max(0, Math.round(finiteNumber(streak) ?? 0));
    if (count >= 10) return "holy_shit";
    return KILL_ANNOUNCER_STREAK_SOUNDS[count] || null;
  }

  function getKillAnnouncerStreakLabel(streak) {
    const count = Math.max(0, Math.round(finiteNumber(streak) ?? 0));
    if (count >= 10) return "Holy Shit";
    return KILL_ANNOUNCER_STREAK_LABELS[count] || null;
  }

  function appendKillAnnouncerFeedMessages({ hero, streak, multiKillCount }) {
    const multiKillLabel = getKillAnnouncerMultiKillLabel(multiKillCount);
    if (multiKillLabel) {
      appendKillFeedAnnouncement({
        hero,
        kind: "multi",
        verb: "earned",
        label: multiKillLabel
      });
    }

    const streakLabel = getKillAnnouncerStreakLabel(streak);
    if (streakLabel) {
      appendKillFeedAnnouncement({
        hero,
        kind: "streak",
        verb: "is",
        label: streakLabel
      });
    }
  }

  function appendKillFeedAnnouncement({ hero, kind, verb, label }) {
    const feed = document.getElementById("killfeed");
    if (!(feed instanceof HTMLElement) || !hero?.name || !label) return;

    const row = document.createElement("div");
    row.className = `kf-entry dota-ui-plus-kf-entry ${kind || "announcement"}`;

    const name = document.createElement("span");
    name.className = "kf-name";
    const faction = normalizeFaction(hero.faction);
    if (faction) name.classList.add(faction);
    name.textContent = hero.name;
    row.appendChild(name);

    if (verb) {
      row.appendChild(document.createTextNode(" "));
      const verbElement = document.createElement("span");
      verbElement.className = "kf-verb";
      verbElement.textContent = verb;
      row.appendChild(verbElement);
    }

    row.appendChild(document.createTextNode(" "));
    const labelElement = document.createElement("span");
    labelElement.className = "dota-ui-plus-kf-label";
    labelElement.textContent = `${label}!`;
    row.appendChild(labelElement);

    feed.appendChild(row);
    while (feed.children.length > 3) {
      feed.removeChild(feed.firstChild);
    }

    window.setTimeout(() => {
      if (row.parentNode === feed) row.remove();
    }, 5200);
  }

  function isLoggedPlayerHero(hero, heroesByName) {
    const loggedHero = getLoggedPlayerHero(heroesByName);
    return !!loggedHero && !!hero?.name && loggedHero.name === hero.name;
  }

  function getLoggedPlayerHero(heroesByName) {
    const playerName = getLoggedPlayerName();
    if (!playerName || !(heroesByName instanceof Map)) return null;

    const directHero = heroesByName.get(playerName);
    if (directHero) return directHero;

    const normalizedPlayerName = normalizeKillAnnouncerPlayerName(playerName);
    if (!normalizedPlayerName) return null;
    return Array.from(heroesByName.values())
      .find(candidate => normalizeKillAnnouncerPlayerName(candidate?.name) === normalizedPlayerName) || null;
  }

  function prepareLoggedPlayerHeroFocus() {
    const loggedHero = getLoggedPlayerHero(LIVE_STATE.heroesByName);
    if (!loggedHero?.name) return false;

    PLAYER_TOOLTIP.focusedHeroName = "";
    if (PLAYER_TOOLTIP.pinned) hidePlayerTooltip();
    syncMobileAbilityControls();
    return true;
  }

  function getLoggedPlayerName() {
    try {
      return normalizeChatSignatureText(localStorage.getItem("dota_player_name"));
    } catch {
      return "";
    }
  }

  function normalizeKillAnnouncerPlayerName(value) {
    return normalizeChatSignatureText(value).toLowerCase();
  }

  function enqueueKillAnnouncerSounds(soundKeys) {
    if (!Array.isArray(soundKeys)) return;
    soundKeys.forEach(enqueueKillAnnouncerSound);
  }

  function enqueueKillAnnouncerSound(soundKey) {
    if (!soundKey || KILL_ANNOUNCER.missingSoundKeys.has(soundKey)) return;
    if (!KILL_ANNOUNCER.unlocked) return;
    if (isGameAudioMuted()) {
      syncGameAudioMutedState();
      return;
    }

    KILL_ANNOUNCER.queue.push(soundKey);
    while (KILL_ANNOUNCER.queue.length > KILL_ANNOUNCER_QUEUE_MAX) {
      KILL_ANNOUNCER.queue.shift();
    }

    scheduleNextQueuedKillSound(KILL_ANNOUNCER_QUEUE_START_DELAY_MS);
  }

  function playGameSound(soundKey) {
    if (!soundKey || KILL_ANNOUNCER.missingSoundKeys.has(soundKey)) return;
    if (!KILL_ANNOUNCER.unlocked) return;
    if (isGameAudioMuted()) {
      syncGameAudioMutedState();
      return;
    }

    playKillAnnouncerSound(soundKey).catch(() => {
      // Playback failures are handled by missing-key tracking and autoplay unlock state.
    });
  }

  function playGameOverSoundOnce(winner, heroes, timestamp = Date.now()) {
    const marker = buildGameOverSoundMarker(winner, heroes, timestamp);
    if (wasGameOverSoundRecentlyHandled(marker)) return;

    rememberGameOverSoundMarker(marker);
    playGameSound(GAME_OVER_SOUND_KEY);
  }

  function rememberGameOverSoundHandled(winner, heroes, timestamp = Date.now()) {
    rememberGameOverSoundMarker(buildGameOverSoundMarker(winner, heroes, timestamp));
  }

  function buildGameOverSoundMarker(winner, heroes, timestamp) {
    const heroList = heroes instanceof Map
      ? Array.from(heroes.values())
      : Array.isArray(heroes)
        ? heroes
        : [];
    const rosterSignature = buildHeroRosterSignature(heroList) || "no-roster";
    const winnerSignature = normalizeFaction(winner) || "unknown";
    return {
      signature: `${winnerSignature}|${rosterSignature}`,
      rosterSignature,
      timestamp: finiteNumber(timestamp) ?? Date.now()
    };
  }

  function wasGameOverSoundRecentlyHandled(marker) {
    const lastAt = finiteNumber(KILL_ANNOUNCER.lastGameOverSoundAt) ?? 0;
    if (!lastAt || !marker?.timestamp || marker.timestamp - lastAt >= GAME_OVER_SOUND_DEDUP_WINDOW_MS) return false;
    if (marker.signature && marker.signature === KILL_ANNOUNCER.lastGameOverSoundSignature) return true;
    if (marker.rosterSignature === "no-roster" || KILL_ANNOUNCER.lastGameOverSoundRosterSignature === "no-roster") return true;
    return !!marker.rosterSignature && marker.rosterSignature === KILL_ANNOUNCER.lastGameOverSoundRosterSignature;
  }

  function rememberGameOverSoundMarker(marker) {
    KILL_ANNOUNCER.lastGameOverSoundSignature = marker?.signature || "";
    KILL_ANNOUNCER.lastGameOverSoundRosterSignature = marker?.rosterSignature || "";
    KILL_ANNOUNCER.lastGameOverSoundAt = finiteNumber(marker?.timestamp) ?? Date.now();
  }

  function playLoggedPlayerLevelUpSoundOnce(hero, timestamp = Date.now()) {
    const heroName = normalizeKillAnnouncerPlayerName(hero?.name);
    if (!heroName) return;
    if (!canSelectLevelUpAbility(hero)) return;

    const normalizedTimestamp = finiteNumber(timestamp) ?? Date.now();
    const lastAt = finiteNumber(KILL_ANNOUNCER.lastLevelUpSoundAt) ?? 0;
    if (
      KILL_ANNOUNCER.lastLevelUpSoundHeroName === heroName &&
      lastAt &&
      normalizedTimestamp - lastAt < LEVEL_UP_SOUND_DEDUP_WINDOW_MS
    ) {
      return;
    }

    KILL_ANNOUNCER.lastLevelUpSoundHeroName = heroName;
    KILL_ANNOUNCER.lastLevelUpSoundAt = normalizedTimestamp;
    playGameSound(LEVEL_UP_SOUND_KEY);
  }

  function canSelectLevelUpAbility(hero) {
    return getLevelableAbilitySet(hero).size > 0;
  }

  function clearQueuedKillAnnouncerSounds() {
    KILL_ANNOUNCER.queue.length = 0;
    KILL_ANNOUNCER.lastQueueStartAt = 0;

    if (KILL_ANNOUNCER.queueTimer !== null) {
      window.clearTimeout(KILL_ANNOUNCER.queueTimer);
      KILL_ANNOUNCER.queueTimer = null;
    }
  }

  function scheduleNextQueuedKillSound(delayMs = 0) {
    if (!KILL_ANNOUNCER.unlocked || KILL_ANNOUNCER.queueTimer !== null || KILL_ANNOUNCER.queue.length === 0) return;
    if (isGameAudioMuted()) {
      syncGameAudioMutedState();
      return;
    }

    const now = Date.now();
    const requestedDelay = Math.max(0, finiteNumber(delayMs) ?? 0);
    const nextStartAt = Math.max(
      now + requestedDelay,
      KILL_ANNOUNCER.lastQueueStartAt + KILL_ANNOUNCER_QUEUE_STEP_MS
    );
    const timeoutMs = Math.max(0, nextStartAt - now);

    KILL_ANNOUNCER.queueTimer = window.setTimeout(() => {
      KILL_ANNOUNCER.queueTimer = null;
      playNextQueuedKillSound();
    }, timeoutMs);
  }

  function playNextQueuedKillSound() {
    if (!KILL_ANNOUNCER.unlocked) return;
    if (isGameAudioMuted()) {
      syncGameAudioMutedState();
      return;
    }

    const soundKey = KILL_ANNOUNCER.queue.shift();
    if (!soundKey) return;

    KILL_ANNOUNCER.playing = true;
    KILL_ANNOUNCER.lastQueueStartAt = Date.now();
    playKillAnnouncerSound(soundKey).finally(() => {
      if (KILL_ANNOUNCER.activeAudios.size === 0) {
        KILL_ANNOUNCER.playing = false;
      }
    });

    scheduleNextQueuedKillSound(0);
  }

  function playKillAnnouncerSound(soundKey) {
    const sources = getKillAnnouncerSoundSources(soundKey);

    return new Promise(resolve => {
      if (isGameAudioMuted()) {
        syncGameAudioMutedState();
        resolve(false);
        return;
      }

      let index = 0;

      const tryNextSource = () => {
        if (isGameAudioMuted()) {
          syncGameAudioMutedState();
          resolve(false);
          return;
        }

        const source = sources[index];
        index += 1;

        if (!source) {
          KILL_ANNOUNCER.missingSoundKeys.add(soundKey);
          resolve(false);
          return;
        }

        let done = false;
        const audio = new Audio(source);
        KILL_ANNOUNCER.currentAudio = audio;
        KILL_ANNOUNCER.activeAudios.add(audio);
        audio.preload = "auto";
        audio.volume = KILL_ANNOUNCER_VOLUME;

        const finish = ok => {
          if (done) return;
          done = true;
          KILL_ANNOUNCER.activeAudios.delete(audio);
          if (KILL_ANNOUNCER.currentAudio === audio) KILL_ANNOUNCER.currentAudio = null;
          if (KILL_ANNOUNCER.currentStop === stopCurrentAudio) KILL_ANNOUNCER.currentStop = null;
          KILL_ANNOUNCER.activeStops.delete(stopCurrentAudio);
          resolve(ok);
        };

        const tryFallback = () => {
          if (done) return;
          done = true;
          KILL_ANNOUNCER.activeAudios.delete(audio);
          if (KILL_ANNOUNCER.currentAudio === audio) KILL_ANNOUNCER.currentAudio = null;
          if (KILL_ANNOUNCER.currentStop === stopCurrentAudio) KILL_ANNOUNCER.currentStop = null;
          KILL_ANNOUNCER.activeStops.delete(stopCurrentAudio);
          tryNextSource();
        };

        const stopCurrentAudio = () => {
          try {
            audio.pause();
            audio.currentTime = 0;
          } catch {
            // Ignore media elements that are already torn down.
          }
          finish(false);
        };
        KILL_ANNOUNCER.currentStop = stopCurrentAudio;
        KILL_ANNOUNCER.activeStops.add(stopCurrentAudio);

        audio.addEventListener("ended", () => finish(true), { once: true });
        audio.addEventListener("error", tryFallback, { once: true });

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(error => {
            if (done) return;
            if (error?.name === "NotAllowedError") {
              KILL_ANNOUNCER.unlocked = false;
              finish(false);
              return;
            }
            tryFallback();
          });
        }
      };

      tryNextSource();
    });
  }

  function getKillAnnouncerSoundSources(soundKey) {
    const basePath = SHARED_SOUND_KEYS.has(soundKey)
      ? SHARED_SOUND_PATH
      : KILL_ANNOUNCER_SOUND_PATH;

    return KILL_ANNOUNCER_SOUND_EXTENSIONS
      .map(extension => getExtensionUrl(`${basePath}/${soundKey}.${extension}`))
      .filter(Boolean);
  }

  function drawMinimapOverlay(canvas, ctx, state) {
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const sx = width / WORLD_WIDTH;
    const sy = height / WORLD_HEIGHT;

    const transparent = isMobileLayout();

    ctx.clearRect(0, 0, width, height);
    if (!transparent) {
      ctx.fillStyle = "#16120d";
      ctx.fillRect(0, 0, width, height);
    }

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = transparent ? "rgba(252, 211, 18, 0.38)" : "rgba(139, 99, 20, 0.72)";
    ctx.lineWidth = transparent ? 4 : 5;
    for (const lane of LANES) {
      const path = LANE_PATHS[lane];
      ctx.beginPath();
      ctx.moveTo(path[0].x * sx, path[0].y * sy);
      for (let index = 1; index < path.length; index += 1) {
        ctx.lineTo(path[index].x * sx, path[index].y * sy);
      }
      ctx.stroke();
    }
    ctx.restore();

    drawMinimapCameraViewport(ctx, state.minimapCamera, sx, sy);

    for (const building of state.buildings) {
      if (!isDrawableMapEntity(building) || building.hp <= 0) continue;
      const x = building.x * sx;
      const y = building.y * sy;
      ctx.fillStyle = building.faction === "human" ? "#4444ff" : "#ff4444";
      if (building.type === "tower") {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.fillRect(x - 4, y - 4, 8, 8);
      }
    }

    for (const unit of state.units) {
      if (!isDrawableMapEntity(unit) || unit.isHero) continue;
      const x = unit.x * sx;
      const y = unit.y * sy;
      if (unit.type === "dragon") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.95)";
        ctx.beginPath();
        ctx.arc(x, y, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = unit.faction === "human" ? "#44bbff" : "#ff8844";
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = unit.faction === "human" ? "#6666ff" : "#ff6666";
        ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
    }

    const playerName = localStorage.getItem("dota_player_name");
    for (const unit of state.units) {
      if (!isDrawableMapEntity(unit) || !unit.isHero || !unit.ownerName) continue;

      const hero = state.heroesByName.get(unit.ownerName);
      const heroClass = hero?.heroClass || unit.heroClass || heroClassFromUnitType(unit.type);
      const x = unit.x * sx;
      const y = unit.y * sy;
      const alpha = unit.hp > 0 ? 1 : 0.42;
      const radius = isMobileLayout() ? 4 : 5;
      const isPlayer = playerName && unit.ownerName === playerName;
      const fill = isPlayer ? "#fcd312" : unit.faction === "human" ? "#44bbff" : "#ff8844";

      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#000";
      drawHeroShape(ctx, heroClass, x, y, radius + 1.5);
      ctx.fillStyle = fill;
      drawHeroShape(ctx, heroClass, x, y, radius);
      if (isPlayer) {
        ctx.strokeStyle = "#fcd312";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    if (!transparent && Date.now() - state.lastMessageAt > 5000) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.fillRect(0, height - 18, width, 18);
      ctx.fillStyle = "rgba(252, 211, 18, 0.85)";
      ctx.font = "11px serif";
      ctx.fillText("waiting for live map data", 8, height - 6);
    }
  }

  function drawMinimapCameraViewport(ctx, camera, sx, sy) {
    const rect = getMinimapCameraViewportWorldRect(camera);
    if (!rect) return;

    const x = rect.x * sx;
    const y = rect.y * sy;
    const width = rect.width * sx;
    const height = rect.height * sy;

    ctx.save();
    ctx.fillStyle = "rgba(246, 238, 210, 0.11)";
    ctx.strokeStyle = "rgba(255, 248, 222, 0.46)";
    ctx.lineWidth = 1.5;
    ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
    ctx.shadowBlur = 2;
    ctx.fillRect(x, y, width, height);
    ctx.strokeRect(x, y, width, height);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(252, 211, 18, 0.18)";
    ctx.strokeRect(x + 1.5, y + 1.5, Math.max(0, width - 3), Math.max(0, height - 3));
    ctx.restore();
  }

  function drawHeroShape(ctx, heroClass, x, y, radius) {
    if (heroClass === "ranged") {
      ctx.beginPath();
      ctx.moveTo(x, y - radius);
      ctx.lineTo(x + radius, y);
      ctx.lineTo(x, y + radius);
      ctx.lineTo(x - radius, y);
      ctx.closePath();
      ctx.fill();
    } else if (heroClass === "mage") {
      ctx.beginPath();
      ctx.moveTo(x, y - radius);
      ctx.lineTo(x + radius, y + radius);
      ctx.lineTo(x - radius, y + radius);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function forwardMinimapPointer(event) {
    const gameCanvas = findGameCanvas();
    if (!(gameCanvas instanceof HTMLCanvasElement)) return;

    const overlayRect = event.currentTarget.getBoundingClientRect();
    const original = getOriginalMinimapBounds();
    const normalizedX = clamp((event.clientX - overlayRect.left) / overlayRect.width, 0, 1);
    const normalizedY = clamp((event.clientY - overlayRect.top) / overlayRect.height, 0, 1);
    const mappedX = original.x + normalizedX * original.w;
    const mappedY = original.y + normalizedY * original.h;

    event.preventDefault();
    event.stopPropagation();

    const forwardedInit = {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      isPrimary: event.isPrimary,
      button: event.button,
      buttons: event.buttons,
      clientX: mappedX,
      clientY: mappedY,
      screenX: event.screenX,
      screenY: event.screenY
    };

    gameCanvas.dispatchEvent(new PointerEvent(event.type, forwardedInit));
    if (event.type === "pointermove" || event.type === "pointerup" || event.type === "pointercancel") {
      window.dispatchEvent(new PointerEvent(event.type, forwardedInit));
    }
  }

  function normalizeMinimapCamera(camera) {
    if (!camera || typeof camera !== "object") return null;

    const x = finiteNumber(camera.x);
    const y = finiteNumber(camera.y);
    const width = finiteNumber(camera.width);
    const height = finiteNumber(camera.height);
    if (x === null || y === null || width === null || height === null || width <= 0 || height <= 0) return null;

    return {
      x,
      y,
      width,
      height,
      zoom: finiteNumber(camera.zoom) ?? 1,
      bounds: normalizeMinimapCameraBounds(camera.bounds),
      updatedAt: finiteNumber(camera.updatedAt) ?? Date.now()
    };
  }

  function getMinimapCameraViewportWorldRect(camera) {
    const normalized = normalizeMinimapCamera(camera);
    if (!normalized) return null;

    return {
      x: normalized.x,
      y: normalized.y,
      width: normalized.width,
      height: normalized.height,
      bounds: normalized.bounds
    };
  }

  function getMinimapPointerWorldPoint(event, sourceElement = null) {
    const element = sourceElement instanceof Element
      ? sourceElement
      : event.currentTarget instanceof Element
        ? event.currentTarget
        : event.target instanceof Element
          ? event.target
          : null;
    if (!(element instanceof Element)) return null;

    const clientPoint = getPointerClientPoint(event);
    if (!clientPoint) return null;

    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    return {
      x: clamp((clientPoint.x - rect.left) / rect.width, 0, 1) * WORLD_WIDTH,
      y: clamp((clientPoint.y - rect.top) / rect.height, 0, 1) * WORLD_HEIGHT
    };
  }

  function getPointerClientPoint(event) {
    const touch = event.touches?.[0] || event.changedTouches?.[0];
    if (touch && Number.isFinite(touch.clientX) && Number.isFinite(touch.clientY)) {
      return { x: touch.clientX, y: touch.clientY };
    }
    if (Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
      return { x: event.clientX, y: event.clientY };
    }
    return null;
  }

  function isPointInRect(x, y, rect) {
    return x >= rect.x &&
      x <= rect.x + rect.width &&
      y >= rect.y &&
      y <= rect.y + rect.height;
  }

  function postMinimapCameraPan(centerX, centerY, bounds = null) {
    if (!Number.isFinite(centerX) || !Number.isFinite(centerY)) return;

    const message = {
      source: "dota-ui-plus",
      type: "minimap-camera-pan",
      centerX,
      centerY
    };
    const normalizedBounds = getCanonicalCameraBounds(bounds);
    if (normalizedBounds) message.bounds = normalizedBounds;
    window.postMessage(message, window.location.origin);
  }

  function postMinimapCameraNudge(deltaX, deltaY) {
    if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) return;

    window.postMessage({
      source: "dota-ui-plus",
      type: "minimap-camera-nudge",
      deltaX,
      deltaY
    }, window.location.origin);
  }

  function postMinimapCameraJoystickPan(deltaX, deltaY) {
    if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) return;

    window.postMessage({
      source: "dota-ui-plus",
      type: "minimap-camera-joystick-pan",
      deltaX,
      deltaY
    }, window.location.origin);
  }

  function postMinimapCameraZoom(multiplier) {
    if (!Number.isFinite(multiplier) || multiplier <= 0) return;

    window.postMessage({
      source: "dota-ui-plus",
      type: "minimap-camera-zoom",
      multiplier
    }, window.location.origin);
  }

  function applyMobileAutoCameraZoom() {
    if (!isMobileLayout() || mobileAutoCameraZoomApplied) return;

    const cameraZoom = finiteNumber(LIVE_STATE.minimapCamera?.zoom);
    if (cameraZoom === null || cameraZoom <= 0) {
      scheduleMobileAutoCameraZoomRetry();
      return;
    }

    mobileAutoCameraZoomApplied = true;
    clearMobileAutoCameraZoomRetry();
    if (Math.abs(cameraZoom - MOBILE_AUTO_CAMERA_ZOOM) <= MOBILE_AUTO_CAMERA_ZOOM_TOLERANCE) return;

    postMinimapCameraZoom(MOBILE_AUTO_CAMERA_ZOOM / cameraZoom);
  }

  function scheduleMobileAutoCameraZoomRetry() {
    if (mobileAutoCameraZoomTimer !== null) return;
    mobileAutoCameraZoomTimer = window.setTimeout(() => {
      mobileAutoCameraZoomTimer = null;
      applyMobileAutoCameraZoom();
    }, MOBILE_AUTO_CAMERA_ZOOM_RETRY_MS);
  }

  function clearMobileAutoCameraZoomRetry() {
    if (mobileAutoCameraZoomTimer === null) return;
    window.clearTimeout(mobileAutoCameraZoomTimer);
    mobileAutoCameraZoomTimer = null;
  }

  function resetMobileAutoCameraZoom() {
    mobileAutoCameraZoomApplied = false;
    clearMobileAutoCameraZoomRetry();
  }

  function postMinimapCameraFocus() {
    const loggedHero = getLoggedPlayerHero(LIVE_STATE.heroesByName);
    const playerName = getLoggedPlayerName();
    window.postMessage({
      source: "dota-ui-plus",
      type: "minimap-camera-focus",
      playerName,
      heroName: loggedHero?.name || playerName || ""
    }, window.location.origin);
  }

  function findGameCanvas() {
    return Array.from(document.querySelectorAll("canvas"))
      .find(candidate => candidate.id !== "dota-ui-plus-minimap" && candidate.id !== "dota-ui-plus-native-minimap-mask");
  }

  function getOriginalMinimapBounds() {
    const mobile = isNativeMobileMinimapLayout();
    const w = mobile ? NATIVE_MINIMAP.mobileWidth : NATIVE_MINIMAP.desktopWidth;
    const h = mobile ? NATIVE_MINIMAP.mobileHeight : NATIVE_MINIMAP.desktopHeight;
    return {
      x: mobile ? NATIVE_MINIMAP.mobileLeft : NATIVE_MINIMAP.desktopLeft,
      y: window.innerHeight - h - (mobile ? NATIVE_MINIMAP.mobileBottom : NATIVE_MINIMAP.desktopBottom),
      w,
      h
    };
  }

  function swallowNativeMinimapEvent(event) {
    event.preventDefault();
    event.stopPropagation();
  }

  function isDrawableMapEntity(entity) {
    return !!entity &&
      typeof entity.x === "number" &&
      typeof entity.y === "number" &&
      Number.isFinite(entity.x) &&
      Number.isFinite(entity.y) &&
      entity.x >= 0 &&
      entity.y >= 0;
  }

  function heroClassFromUnitType(type) {
    if (type === "footman" || type === "grunt") return "melee";
    if (type === "archer" || type === "troll") return "ranged";
    if (type === "mage" || type === "ogre") return "mage";
    return null;
  }

  function installClassicHudEnhancements() {
    if (window.__dotaUiPlusClassicHudInstalled) return;
    window.__dotaUiPlusClassicHudInstalled = true;

    injectClassicHudStyles();

    const start = () => {
      if (!document.body) return;

      scheduleClassicHudUpdate();

      const observer = new MutationObserver(mutations => {
        if (mutationListTouchesSelector(mutations, CLASSIC_HUD_MUTATION_SELECTOR)) {
          // Re-process info rows synchronously (pre-paint) so site re-renders
          // never flash unstripped text before the rAF-throttled update runs.
          syncClassicHudInfoRows(document.getElementById("dota-ui-plus-hud-panel"));
          scheduleClassicHudUpdate();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });

      window.addEventListener("resize", scheduleClassicHudUpdate);
    };

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });
  }

  function injectClassicHudStyles() {
    if (document.getElementById("dota-ui-plus-classic-hud-style")) return;

    const style = document.createElement("style");
    style.id = "dota-ui-plus-classic-hud-style";
    style.textContent = `
      #bottom-hud {
        --dota-ui-plus-minimap-edge: ${MINIMAP.desktopWidth + HUD_LAYOUT.minimapInset * 2}px;
        --dota-ui-plus-hud-top-pad: 3px;
        --dota-ui-plus-hud-right-pad: ${HUD_LAYOUT.minimapInset}px;
        --dota-ui-plus-hud-left-pad: 16px;
        --dota-ui-plus-hud-bottom-pad: 3px;
        --dota-ui-plus-panel-left-pad: 6px;
        --dota-ui-plus-panel-right-pad: 6px;
        --dota-ui-plus-panel-y-pad: 3px;
        --dota-ui-plus-hero-media-col-width: 58px;
        --dota-ui-plus-portrait-size: 58px;
        --dota-ui-plus-icon-size: 50px;
        --dota-ui-plus-icon-gap: 5px;
        --dota-ui-plus-icon-row-height: ${HUD_LAYOUT.desktopIconRowHeight}px;
        position: fixed !important;
        bottom: 0 !important;
        left: 50% !important;
        right: auto !important;
        transform: translateX(-50%) !important;
        display: flex !important;
        flex-direction: row !important;
        gap: 0 !important;
        width: min(${HUD_LAYOUT.desktopWidth}px, calc(100vw - ${HUD_LAYOUT.desktopViewportGutter}px)) !important;
        max-width: ${HUD_LAYOUT.desktopWidth}px !important;
        height: ${HUD_LAYOUT.desktopHeight}px !important;
        padding: var(--dota-ui-plus-hud-top-pad) var(--dota-ui-plus-hud-right-pad) var(--dota-ui-plus-hud-bottom-pad) var(--dota-ui-plus-minimap-edge) !important;
        box-sizing: border-box !important;
        align-items: stretch !important;
        justify-content: flex-start !important;
        background:
          linear-gradient(180deg, rgba(79, 66, 45, 0.98) 0%, rgba(36, 29, 21, 0.99) 28%, rgba(16, 13, 10, 0.99) 100%),
          repeating-linear-gradient(90deg, rgba(255, 236, 173, 0.035) 0 1px, transparent 1px 44px);
        background-color: #100d0a;
        border: 3px solid #82622f;
        border-bottom: 0;
        border-radius: 7px 7px 0 0;
        z-index: 993 !important;
        box-shadow:
          inset 0 2px 0 rgba(255, 228, 156, 0.2),
          inset 0 0 0 1px rgba(0, 0, 0, 0.72),
          0 -8px 28px rgba(0, 0, 0, 0.62);
        overflow: visible !important;
      }

      #bottom-hud::before {
        content: "";
        position: absolute;
        left: 0;
        bottom: 0;
        width: var(--dota-ui-plus-minimap-edge);
        height: 100%;
        box-sizing: border-box;
        background:
          linear-gradient(180deg, rgba(65, 52, 33, 0.99) 0%, rgba(31, 25, 17, 0.99) 34%, rgba(14, 11, 8, 0.99) 100%),
          repeating-linear-gradient(90deg, rgba(255, 236, 173, 0.03) 0 1px, transparent 1px 38px);
        background-color: #0e0b08;
        border-right: 2px solid rgba(130, 98, 47, 0.74);
        box-shadow:
          inset -1px 0 0 rgba(255, 226, 142, 0.13),
          inset 0 0 22px rgba(0, 0, 0, 0.5);
        pointer-events: none;
        z-index: 0;
      }

      #bottom-hud::after {
        content: "";
        position: absolute;
        left: var(--dota-ui-plus-minimap-edge);
        right: 0;
        bottom: 0;
        height: 100%;
        box-sizing: border-box;
        background:
          linear-gradient(180deg, rgba(79, 66, 45, 0.98) 0%, rgba(36, 29, 21, 0.99) 28%, rgba(16, 13, 10, 0.99) 100%),
          repeating-linear-gradient(90deg, rgba(255, 236, 173, 0.035) 0 1px, transparent 1px 44px);
        box-shadow:
          inset 0 2px 0 rgba(255, 228, 156, 0.13),
          inset 0 0 38px rgba(0, 0, 0, 0.34);
        pointer-events: none;
        z-index: 0;
      }

      #bottom-hud > #dota-ui-plus-hud-panel {
        position: relative;
        z-index: 1;
      }

      #bottom-hud > #join-btn,
      #bottom-hud > #notify-game1-btn {
        position: absolute !important;
        z-index: 2;
        pointer-events: auto;
      }

      .dota-ui-plus-hud-player-identity {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        margin-right: 5px;
        vertical-align: middle;
        color: #f7e7b4;
        font-weight: bold;
        text-shadow: 0 1px 3px #000;
        pointer-events: auto;
      }

      .dota-ui-plus-hud-player-identity .dota-ui-plus-rank-icon {
        flex: 0 0 16px;
        width: 16px !important;
        height: 16px !important;
        margin: 0 !important;
      }

      .dota-ui-plus-hud-player-identity-name {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .dota-ui-plus-hud-player-identity-level {
        flex: 0 0 auto;
        padding: 1px 4px;
        border: 1px solid rgba(252, 211, 18, 0.44);
        border-radius: 2px;
        background: rgba(0, 0, 0, 0.52);
        color: #fcd312;
        font-family: Arial, sans-serif;
        font-size: 10px;
        line-height: 1.15;
        font-weight: 800;
        text-shadow: 0 1px 2px #000;
      }

      .dota-ui-plus-hud-player-identity-sep {
        color: #b8ad96;
        font-weight: normal;
      }

      .dota-ui-plus-hud-player-identity-sep[hidden] {
        display: none !important;
      }

      .dota-ui-plus-hud-player-identity.human {
        color: #9fc9ff;
      }

      .dota-ui-plus-hud-player-identity.orc {
        color: #ffaaa0;
      }

      #dota-ui-plus-minimap {
        border: 3px solid #82622f !important;
        border-radius: 5px !important;
        background: transparent !important;
        box-shadow:
          inset 0 0 0 2px rgba(0, 0, 0, 0.66),
          inset 0 0 18px rgba(0, 0, 0, 0.34),
          0 0 0 1px rgba(255, 226, 142, 0.2),
          0 3px 0 rgba(255, 226, 142, 0.06),
          0 4px 14px rgba(0, 0, 0, 0.72) !important;
      }

      #dota-ui-plus-native-minimap-mask {
        position: fixed;
        z-index: 992;
        box-sizing: border-box;
        background: transparent;
        border: 0;
        box-shadow: none;
        pointer-events: auto;
        touch-action: none;
      }

      #move-switcher {
        display: none !important;
      }

      #bottom-hud #hud-hero:not([style*="display: none"]):not([style*="display:none"]) {
        display: contents !important;
      }

      #bottom-hud > #dota-ui-plus-hud-panel {
        flex: 1 1 0% !important;
        align-self: stretch !important;
        width: auto !important;
        max-width: none !important;
        min-width: 0 !important;
        height: 100% !important;
        margin: 0 !important;
        display: grid !important;
        grid-template-columns: var(--dota-ui-plus-hero-media-col-width) repeat(2, var(--dota-ui-plus-icon-size)) minmax(220px, 1fr);
        grid-template-rows: var(--dota-ui-plus-icon-row-height) minmax(78px, 1fr);
        align-items: stretch;
        gap: var(--dota-ui-plus-icon-gap);
        padding: var(--dota-ui-plus-panel-y-pad) var(--dota-ui-plus-panel-right-pad) var(--dota-ui-plus-panel-y-pad) var(--dota-ui-plus-panel-left-pad) !important;
        box-sizing: border-box !important;
        pointer-events: auto;
        background: transparent !important;
        border: 1px solid rgba(204, 163, 0, 0.34);
        border-radius: 4px;
        box-shadow:
          inset 0 0 0 1px rgba(0, 0, 0, 0.54),
          inset 0 0 22px rgba(0, 0, 0, 0.35);
        overflow: visible;
      }

      #bottom-hud #hud-hero {
        width: auto !important;
        max-width: none !important;
        min-width: 0 !important;
        height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
        background: transparent !important;
        border: 0 !important;
        box-shadow: none !important;
        overflow: visible;
      }

      #bottom-hud #hud-hero::before,
      #bottom-hud #hud-hero::after,
      #bottom-hud #hud-no-hero::before,
      #bottom-hud #hud-no-hero::after,
      #bottom-hud .hud-border-left,
      #bottom-hud .hud-border-right {
        display: none !important;
      }

      #bottom-hud #hud-no-hero {
        grid-column: 1 / -1;
        grid-row: 1 / -1;
        align-self: stretch !important;
        justify-self: stretch !important;
        width: auto !important;
        max-width: none !important;
        min-width: 0 !important;
        height: 100%;
        margin: 0 !important;
        box-sizing: border-box;
        pointer-events: auto;
        background: transparent !important;
        border: 1px solid rgba(204, 163, 0, 0.28);
        border-radius: 4px;
      }

      #bottom-hud #hud-hero-portrait-col {
        display: contents !important;
      }

      #bottom-hud #hud-hero-portrait {
        grid-column: 1;
        grid-row: 2;
        align-self: center !important;
        justify-self: center !important;
        width: var(--dota-ui-plus-portrait-size) !important;
        height: var(--dota-ui-plus-portrait-size) !important;
        border: 2px solid #8f6f33 !important;
        border-radius: 4px !important;
        box-sizing: border-box;
        background: radial-gradient(circle at 50% 35%, rgba(95, 74, 35, 0.54), rgba(0, 0, 0, 0.76));
        box-shadow:
          inset 0 0 12px rgba(0, 0, 0, 0.7),
          0 0 0 1px rgba(255, 226, 142, 0.12);
        margin: 0 !important;
      }

      #bottom-hud #hud-hero-portrait img {
        width: 100% !important;
        height: 100% !important;
        object-fit: cover;
        border-radius: 2px !important;
      }

      #bottom-hud #hud-inventory-slot {
        grid-column: 2;
        grid-row: 2;
        align-self: center !important;
        justify-self: center !important;
        width: var(--dota-ui-plus-icon-size) !important;
        height: var(--dota-ui-plus-icon-size) !important;
        border: 2px solid #6b522b !important;
        border-radius: 4px !important;
        box-sizing: border-box;
        background: rgba(0, 0, 0, 0.48) !important;
        overflow: hidden !important;
        margin: 0 !important;
      }

      #bottom-hud #dota-ui-plus-hud-item-damage {
        grid-column: 2;
        grid-row: 2;
        align-self: center;
        justify-self: center;
        transform: translateY(calc(var(--dota-ui-plus-icon-size) / 2 + 11px));
        color: #f6dfaa;
        font: 700 11px/1 Arial, sans-serif;
        text-shadow: 0 1px 1px rgba(0, 0, 0, 0.8);
        white-space: nowrap;
        pointer-events: none;
      }

      #bottom-hud #hud-hero-info {
        grid-column: 3 / -1;
        grid-row: 2;
        display: flex !important;
        flex-direction: column !important;
        justify-content: center;
        justify-self: stretch !important;
        align-self: stretch !important;
        gap: 3px;
        width: 100% !important;
        min-width: 0;
        height: 100%;
        max-width: none;
        padding: 5px 8px;
        box-sizing: border-box;
        border: 1px solid rgba(204, 163, 0, 0.22);
        border-radius: 4px;
        background: rgba(0, 0, 0, 0.2);
      }

      #bottom-hud #hud-hero-info > * {
        min-width: 0;
      }

      #bottom-hud #hud-hero-name {
        display: none !important;
        font-size: 16px;
        line-height: 1.2;
        letter-spacing: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      #bottom-hud #hud-hero-info .dota-ui-plus-hud-summary-row {
        order: 1;
        color: #b8ad96 !important;
        font-size: 12px !important;
        margin: 0 !important;
        text-align: left !important;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      #bottom-hud #hud-hero-meta {
        order: 3;
        color: #b8ad96;
        font-size: 12px;
        text-align: left !important;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      #bottom-hud .dota-ui-plus-hud-stat-hidden {
        display: none !important;
      }

      #bottom-hud .hud-bar {
        order: 2;
        border-color: #2f2819;
        border-radius: 2px;
        width: 100% !important;
        margin: 0 !important;
      }

      #bottom-hud #hud-hero.dota-ui-plus-hero-dead .hud-bar-hp .hud-bar-fill {
        width: 0 !important;
        transition: none !important;
      }

      #bottom-hud #hud-recall {
        grid-column: 1;
        grid-row: 1;
        width: var(--dota-ui-plus-icon-size) !important;
        height: var(--dota-ui-plus-icon-size) !important;
        align-self: center !important;
        justify-self: center !important;
        margin: 0 !important;
        border: 2px solid #6b522b !important;
        border-radius: 4px !important;
        box-sizing: border-box;
        background: rgba(10, 38, 42, 0.9) !important;
        overflow: hidden !important;
      }

      #bottom-hud #hud-inventory-slot img,
      #bottom-hud #hud-recall img,
      #dota-ui-plus-hud-panel > #move-switcher .move-btn img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 2px !important;
      }

      #dota-ui-plus-hud-panel > #move-switcher {
        grid-column: 2 / span 2;
        grid-row: 1;
        position: relative !important;
        left: auto !important;
        right: auto !important;
        top: auto !important;
        bottom: auto !important;
        transform: none !important;
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        justify-content: flex-start !important;
        align-self: center !important;
        justify-self: start !important;
        gap: var(--dota-ui-plus-icon-gap) !important;
        width: auto !important;
        min-width: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
        background: transparent !important;
        border: 0 !important;
        box-shadow: none !important;
        pointer-events: auto !important;
        z-index: 2;
      }

      #dota-ui-plus-hud-panel > #move-switcher .move-btn {
        position: relative;
        width: var(--dota-ui-plus-icon-size) !important;
        height: var(--dota-ui-plus-icon-size) !important;
        flex: 0 0 var(--dota-ui-plus-icon-size);
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 0 !important;
        box-sizing: border-box !important;
        border: 2px solid #6b522b !important;
        border-radius: 4px !important;
        background: rgba(0, 0, 0, 0.52) !important;
        color: #f0d894 !important;
        cursor: pointer !important;
        font-family: "Friz Quadrata", "Palatino Linotype", serif;
        font-size: 22px !important;
        font-weight: bold !important;
        line-height: 1;
        text-align: center !important;
        text-shadow: 0 1px 3px #000;
        overflow: hidden !important;
        isolation: isolate;
      }

      #dota-ui-plus-hud-panel > #move-switcher .move-btn:hover {
        border-color: #cca300 !important;
        color: #fff0aa !important;
      }

      #dota-ui-plus-hud-panel > #move-switcher .move-btn.active {
        border-color: #fcd312 !important;
        box-shadow:
          inset 0 0 8px 2px rgba(252, 211, 18, 0.42),
          0 0 0 1px rgba(252, 211, 18, 0.16) !important;
      }

      #dota-ui-plus-hud-panel > #move-switcher .move-btn.cooldown,
      #dota-ui-plus-hud-panel > #move-switcher .move-btn.disabled {
        opacity: 0.62 !important;
        cursor: default !important;
      }

      #dota-ui-plus-hud-panel > #move-switcher .move-btn[data-move]::after {
        content: attr(data-hotkey);
        position: absolute;
        right: 3px;
        bottom: 2px;
        z-index: 3;
        color: #fcd312;
        font-size: 10px;
        font-weight: bold;
        text-shadow: 0 1px 2px #000;
        pointer-events: none;
      }

      #dota-ui-plus-hud-panel > #move-switcher .move-btn[data-move="sprint"]::after {
        content: "S";
      }

      #dota-ui-plus-hud-panel > #move-switcher .move-btn[data-move="stroll"]::after {
        content: "D";
      }

      #dota-ui-plus-hud-panel > #move-switcher .move-btn-cooldown,
      #dota-ui-plus-hud-panel > #move-switcher .move-btn-timer {
        position: relative;
        z-index: 2;
        pointer-events: none;
      }

      #dota-ui-plus-hud-panel > #move-switcher .move-btn-cooldown {
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
      }

      #dota-ui-plus-hud-panel > #move-switcher .move-btn-timer {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-size: 13px;
        font-weight: bold;
        text-shadow: 0 1px 3px #000;
        pointer-events: none;
        z-index: 4;
      }

      #dota-ui-plus-skill-panel {
        grid-column: 4;
        grid-row: 1;
        min-width: 0;
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: center;
        box-sizing: border-box;
        overflow: visible;
      }

      #dota-ui-plus-class-skills {
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: nowrap !important;
        align-items: center;
        gap: var(--dota-ui-plus-icon-gap) !important;
        min-width: 0;
        max-width: 100%;
        margin: 0 !important;
        padding: 1px !important;
        align-self: auto !important;
        flex-shrink: 1 !important;
        overflow: visible;
      }

      #dota-ui-plus-skill-panel #hud-abilities {
        position: absolute !important;
        left: -9999px !important;
        top: auto !important;
        width: 1px !important;
        height: 1px !important;
        margin: 0 !important;
        padding: 0 !important;
        opacity: 0 !important;
        overflow: hidden !important;
        pointer-events: none !important;
      }

      #dota-ui-plus-class-skills:empty {
        min-height: calc(var(--dota-ui-plus-icon-size) + 2px);
      }

      #dota-ui-plus-class-skills .dota-ui-plus-class-skill {
        width: var(--dota-ui-plus-icon-size) !important;
        height: var(--dota-ui-plus-icon-size) !important;
        flex: 0 0 var(--dota-ui-plus-icon-size);
        box-sizing: border-box;
        border: 2px solid #6b522b;
        border-radius: 4px !important;
        background: rgba(0, 0, 0, 0.52);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      #dota-ui-plus-class-skills .dota-ui-plus-class-skill {
        position: relative;
        opacity: 0.72;
        filter: saturate(0.82);
      }

      #dota-ui-plus-class-skills .dota-ui-plus-class-skill.learned {
        opacity: 1;
        filter: none;
        border-color: #cca300;
        box-shadow:
          inset 0 0 8px rgba(252, 211, 18, 0.24),
          0 0 0 1px rgba(252, 211, 18, 0.14);
      }

      #dota-ui-plus-class-skills .dota-ui-plus-class-skill.levelable {
        opacity: 1;
        filter: none;
        border-color: #fcd312;
        cursor: pointer;
      }

      #dota-ui-plus-class-skills .dota-ui-plus-class-skill img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 2px !important;
      }

      .dota-ui-plus-class-skill-cooldown {
        position: absolute;
        inset: 0;
        border-radius: 2px;
        pointer-events: none;
        z-index: 1;
      }

      .dota-ui-plus-class-skill-level {
        position: absolute;
        right: 2px;
        bottom: 2px;
        z-index: 3;
        min-width: 14px;
        box-sizing: border-box;
        padding: 1px 3px;
        border: 1px solid #5a4a2a;
        border-radius: 2px;
        background: rgba(0, 0, 0, 0.72);
        color: #fcd312;
        font-size: 11px;
        line-height: 1;
        font-weight: bold;
        text-align: center;
      }

      .dota-ui-plus-level-skill {
        position: absolute;
        top: -22px;
        left: 50%;
        transform: translateX(-50%);
        width: 22px;
        height: 22px;
        border: 2px solid #6a4a00;
        border-radius: 50%;
        box-sizing: border-box;
        background: linear-gradient(180deg, #ffe36a 0%, #f0b800 100%);
        color: #1b1300;
        cursor: pointer;
        font-family: "Friz Quadrata", "Palatino Linotype", serif;
        font-size: 17px;
        font-weight: bold;
        line-height: 13px;
        text-align: center;
        padding: 1px 0 0;
        box-shadow:
          0 1px 0 rgba(255, 255, 255, 0.35) inset,
          0 2px 8px rgba(0, 0, 0, 0.72),
          0 0 12px rgba(252, 211, 18, 0.38);
        z-index: 4;
      }

      .dota-ui-plus-level-skill[data-hotkey]::after {
        content: attr(data-hotkey);
        position: absolute;
        right: -9px;
        bottom: -5px;
        min-width: 15px;
        box-sizing: border-box;
        padding: 1px 3px;
        border: 1px solid rgba(90, 74, 42, 0.9);
        border-radius: 2px;
        background: rgba(0, 0, 0, 0.82);
        color: #fcd312;
        font-family: Arial, sans-serif;
        font-size: 8px;
        font-weight: 800;
        line-height: 1;
        letter-spacing: 0;
        text-align: center;
        text-shadow: 0 1px 2px #000;
        pointer-events: none;
      }

      .dota-ui-plus-level-skill:hover {
        background: linear-gradient(180deg, #fff08d 0%, #ffd11d 100%);
      }

      .dota-ui-plus-level-skill.pending {
        opacity: 0.58;
        pointer-events: none;
      }

      #dota-ui-plus-class-skills .ability-tooltip {
        display: none;
        bottom: calc(100% + 10px);
        z-index: 1200;
      }

      #dota-ui-plus-class-skills .dota-ui-plus-class-skill:hover .ability-tooltip,
      #dota-ui-plus-class-skills .dota-ui-plus-class-skill:focus-within .ability-tooltip {
        display: block;
      }

      #ability-choice.open {
        visibility: hidden !important;
        pointer-events: none !important;
      }

      html[data-dota-ui-plus-harvesting-guide="1"] #guide-overlay {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }

      @media (max-width: 600px) {
        :root {
          --dota-ui-plus-mobile-command-size: clamp(54px, 13vw, 64px);
          --dota-ui-plus-mobile-command-gap: 9px;
          --dota-ui-plus-mobile-command-side: max(10px, env(safe-area-inset-left, 0px));
          --dota-ui-plus-mobile-command-right: max(10px, env(safe-area-inset-right, 0px));
          --dota-ui-plus-mobile-ping-left: var(--dota-ui-plus-mobile-command-side);
          --dota-ui-plus-mobile-ping-right: var(--dota-ui-plus-mobile-command-right);
          --dota-ui-plus-mobile-command-stack-height: calc(var(--dota-ui-plus-mobile-command-size) + var(--dota-ui-plus-mobile-command-size) + var(--dota-ui-plus-mobile-command-size) + var(--dota-ui-plus-mobile-command-gap) + var(--dota-ui-plus-mobile-command-gap));
          --dota-ui-plus-mobile-command-bottom-clearance: calc(var(--dota-ui-plus-chat-bottom, ${HUD_LAYOUT.mobileHeight + 58}px) + var(--dota-ui-plus-panel-height-mobile, ${HUD_LAYOUT.mobileHeight}px) + var(--dota-ui-plus-mobile-command-gap));
          --dota-ui-plus-mobile-command-top: max(86px, calc(100dvh - var(--dota-ui-plus-mobile-command-bottom-clearance) - var(--dota-ui-plus-mobile-command-stack-height)));
          --dota-ui-plus-mobile-left-ping-top: max(86px, calc(var(--dota-ui-plus-mobile-command-top) - var(--dota-ui-plus-mobile-command-size) - var(--dota-ui-plus-mobile-command-size) - var(--dota-ui-plus-mobile-command-gap) - var(--dota-ui-plus-mobile-command-gap)));
          --dota-ui-plus-mobile-right-ping-top: max(86px, calc(var(--dota-ui-plus-mobile-command-top) - var(--dota-ui-plus-mobile-command-size) - var(--dota-ui-plus-mobile-command-size) - var(--dota-ui-plus-mobile-command-size) - var(--dota-ui-plus-mobile-command-gap) - var(--dota-ui-plus-mobile-command-gap) - var(--dota-ui-plus-mobile-command-gap)));
        }

        #bottom-hud {
          --dota-ui-plus-minimap-edge: ${MINIMAP.mobileWidth}px;
          --dota-ui-plus-mobile-join-gap: 8px;
          --dota-ui-plus-mobile-join-height: 42px;
          --dota-ui-plus-hud-top-pad: 2px;
          --dota-ui-plus-hud-right-pad: 4px;
          --dota-ui-plus-hud-bottom-pad: 2px;
          --dota-ui-plus-panel-left-pad: 5px;
          --dota-ui-plus-panel-right-pad: 5px;
          --dota-ui-plus-panel-y-pad: 2px;
          --dota-ui-plus-hero-media-col-width: 42px;
          --dota-ui-plus-portrait-size: 38px;
          --dota-ui-plus-item-size: 34px;
          --dota-ui-plus-icon-size: 34px;
          --dota-ui-plus-icon-gap: 4px;
          --dota-ui-plus-icon-row-height: ${HUD_LAYOUT.mobileIconRowHeight}px;
          left: 0 !important;
          right: 0 !important;
          transform: none !important;
          width: 100vw !important;
          max-width: 100vw !important;
          height: ${HUD_LAYOUT.mobileHeight}px !important;
          padding: var(--dota-ui-plus-hud-top-pad) var(--dota-ui-plus-hud-right-pad) var(--dota-ui-plus-hud-bottom-pad) var(--dota-ui-plus-minimap-edge) !important;
          border-left: 0;
          border-right: 0;
          border-radius: 0;
        }

        #bottom-hud > #join-btn {
          position: fixed !important;
          left: 50% !important;
          right: auto !important;
          bottom: calc(${HUD_LAYOUT.mobileHeight}px + var(--dota-ui-plus-mobile-join-gap) + env(safe-area-inset-bottom, 0px)) !important;
          transform: translateX(-50%) !important;
          width: min(260px, calc(100vw - 24px)) !important;
          min-height: var(--dota-ui-plus-mobile-join-height);
          margin: 0 !important;
          padding: 8px 18px !important;
          box-sizing: border-box !important;
          display: flex;
          align-items: center;
          justify-content: center;
          white-space: nowrap;
          text-align: center;
        }

        #bottom-hud::before {
          width: var(--dota-ui-plus-minimap-edge);
        }

        #bottom-hud::after {
          left: var(--dota-ui-plus-minimap-edge);
        }

        #bottom-hud > #dota-ui-plus-hud-panel {
          grid-template-columns: var(--dota-ui-plus-hero-media-col-width) minmax(0, 1fr);
          grid-template-rows: var(--dota-ui-plus-icon-row-height) minmax(0, 1fr);
          gap: var(--dota-ui-plus-icon-gap);
          padding: var(--dota-ui-plus-panel-y-pad) var(--dota-ui-plus-panel-right-pad) var(--dota-ui-plus-panel-y-pad) var(--dota-ui-plus-panel-left-pad) !important;
          border-radius: 2px;
        }

        #bottom-hud #hud-hero-portrait-col {
          display: contents !important;
        }

        #bottom-hud #hud-hero-portrait {
          grid-column: 1;
          grid-row: 1;
          width: var(--dota-ui-plus-portrait-size) !important;
          height: var(--dota-ui-plus-portrait-size) !important;
          border-width: 1px !important;
        }

        #bottom-hud #hud-hero-portrait img {
          width: 34px !important;
          height: 34px !important;
        }

        #bottom-hud #hud-inventory-slot {
          grid-column: 1;
          grid-row: 2;
          align-self: start !important;
          justify-self: center !important;
          width: var(--dota-ui-plus-item-size) !important;
          height: var(--dota-ui-plus-item-size) !important;
          border-width: 1px !important;
        }

        #bottom-hud #dota-ui-plus-hud-item-damage {
          grid-column: 1;
          grid-row: 2;
          align-self: start;
          transform: none;
          margin-top: calc(var(--dota-ui-plus-item-size) + 3px);
          font-size: 9px;
        }

        #bottom-hud #hud-hero-info {
          grid-column: 2;
          grid-row: 2;
          gap: 2px;
          width: 100% !important;
          max-width: none;
          padding: 4px;
          border-radius: 2px;
        }

        #bottom-hud #hud-hero-name {
          font-size: 10px;
        }

        #bottom-hud #hud-hero-info .dota-ui-plus-hud-summary-row {
          display: block;
          font-size: 8px !important;
        }

        #bottom-hud #hud-hero-meta {
          font-size: 9px;
        }

        .dota-ui-plus-hud-player-identity {
          gap: 3px;
          margin-right: 3px;
        }

        #bottom-hud .dota-ui-plus-hud-player-identity-name {
          font-size: 11px;
        }

        .dota-ui-plus-hud-player-identity .dota-ui-plus-rank-icon {
          flex-basis: 12px;
          width: 12px !important;
          height: 12px !important;
        }

        .dota-ui-plus-hud-player-identity-level {
          padding: 0 3px;
          font-size: 7px;
        }

        #bottom-hud .hud-bar {
          height: 8px;
        }

        #bottom-hud .hud-bar-label {
          font-size: 7px;
        }

        #bottom-hud #hud-recall {
          position: fixed !important;
          left: var(--dota-ui-plus-mobile-command-side) !important;
          right: auto !important;
          top: calc(var(--dota-ui-plus-mobile-command-top) + var(--dota-ui-plus-mobile-command-size) + var(--dota-ui-plus-mobile-command-size) + var(--dota-ui-plus-mobile-command-gap) + var(--dota-ui-plus-mobile-command-gap)) !important;
          bottom: auto !important;
          transform: none !important;
          z-index: 1600 !important;
          width: var(--dota-ui-plus-mobile-command-size) !important;
          height: var(--dota-ui-plus-mobile-command-size) !important;
          border-width: 2px !important;
          border-radius: 18px !important;
          background:
            radial-gradient(circle at 34% 24%, rgba(255, 255, 255, 0.22), transparent 25%),
            linear-gradient(180deg, rgba(21, 76, 84, 0.98), rgba(5, 30, 34, 0.98)) !important;
          box-shadow:
            inset 0 0 0 1px rgba(255, 255, 255, 0.08),
            inset 0 -8px 14px rgba(0, 0, 0, 0.36),
            0 6px 16px rgba(0, 0, 0, 0.62) !important;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        #dota-ui-plus-hud-panel > #move-switcher {
          position: fixed !important;
          left: var(--dota-ui-plus-mobile-command-side) !important;
          right: auto !important;
          top: var(--dota-ui-plus-mobile-command-top) !important;
          bottom: auto !important;
          transform: none !important;
          z-index: 1600 !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: flex-start !important;
          gap: var(--dota-ui-plus-mobile-command-gap) !important;
          width: var(--dota-ui-plus-mobile-command-size) !important;
        }

        #dota-ui-plus-hud-panel > #move-switcher .move-btn {
          order: 10 !important;
          width: var(--dota-ui-plus-mobile-command-size) !important;
          height: var(--dota-ui-plus-mobile-command-size) !important;
          flex-basis: var(--dota-ui-plus-mobile-command-size) !important;
          border-width: 2px !important;
          border-radius: 18px !important;
          background:
            radial-gradient(circle at 34% 24%, rgba(255, 255, 255, 0.2), transparent 25%),
            linear-gradient(180deg, rgba(36, 31, 20, 0.98), rgba(7, 7, 6, 0.98)) !important;
          box-shadow:
            inset 0 0 0 1px rgba(255, 255, 255, 0.08),
            inset 0 -8px 14px rgba(0, 0, 0, 0.36),
            0 6px 16px rgba(0, 0, 0, 0.62) !important;
          font-size: 16px !important;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        #dota-ui-plus-hud-panel > #move-switcher .move-btn[data-move="stroll"] {
          order: 1 !important;
        }

        #dota-ui-plus-hud-panel > #move-switcher .move-btn[data-move="sprint"] {
          order: 2 !important;
        }

        #dota-ui-plus-hud-panel > #move-switcher .move-btn[data-move]::after {
          right: 7px;
          bottom: 6px;
          font-size: 10px;
        }

        #dota-ui-plus-hud-panel > #move-switcher .move-btn-timer {
          font-size: 16px;
        }

        #lane-switcher {
          position: fixed !important;
          left: auto !important;
          right: var(--dota-ui-plus-mobile-command-right) !important;
          top: var(--dota-ui-plus-mobile-command-top) !important;
          bottom: auto !important;
          transform: none !important;
          z-index: 1600 !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: flex-start !important;
          gap: var(--dota-ui-plus-mobile-command-gap) !important;
          width: var(--dota-ui-plus-mobile-command-size) !important;
          margin: 0 !important;
          padding: 0 !important;
          background: transparent !important;
          border: 0 !important;
          box-shadow: none !important;
          pointer-events: auto !important;
        }

        #ping-toggle {
          position: fixed !important;
          right: max(16px, calc(env(safe-area-inset-right, 0px) + 16px)) !important;
          top: calc(var(--dota-ui-plus-mobile-command-top) - 48px) !important;
          z-index: 1601 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          width: 42px !important;
          height: 38px !important;
          min-width: 42px !important;
          padding: 0 !important;
          margin: 0 !important;
          border: 2px solid #8f6bff !important;
          border-radius: 16px !important;
          background:
            radial-gradient(circle at 34% 24%, rgba(255, 255, 255, 0.2), transparent 25%),
            linear-gradient(180deg, rgba(65, 42, 112, 0.98), rgba(22, 14, 42, 0.98)) !important;
          color: #eadcff !important;
          box-shadow:
            inset 0 0 0 1px rgba(255, 255, 255, 0.08),
            inset 0 -7px 12px rgba(0, 0, 0, 0.34),
            0 5px 14px rgba(0, 0, 0, 0.58) !important;
          font-size: 0 !important;
          line-height: 1 !important;
          text-shadow: 0 1px 3px #000 !important;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        #ping-toggle::before {
          content: "▲";
          font: 900 24px/1 Arial, sans-serif;
        }

        body.ping-open #ping-toggle::before {
          content: "▼";
        }

        body.ping-open #ping-toggle {
          top: calc(var(--dota-ui-plus-mobile-right-ping-top) - 42px - var(--dota-ui-plus-mobile-command-gap)) !important;
          z-index: 1701 !important;
        }

        #lane-switcher .lane-btn {
          position: relative !important;
          width: var(--dota-ui-plus-mobile-command-size) !important;
          height: var(--dota-ui-plus-mobile-command-size) !important;
          min-width: var(--dota-ui-plus-mobile-command-size) !important;
          min-height: var(--dota-ui-plus-mobile-command-size) !important;
          margin: 0 !important;
          padding: 0 5px !important;
          box-sizing: border-box !important;
          border: 2px solid #6b522b !important;
          border-radius: 18px !important;
          background:
            radial-gradient(circle at 34% 24%, rgba(255, 255, 255, 0.2), transparent 25%),
            linear-gradient(180deg, rgba(42, 36, 22, 0.98), rgba(9, 8, 6, 0.98)) !important;
          color: #f0d894 !important;
          box-shadow:
            inset 0 0 0 1px rgba(255, 255, 255, 0.08),
            inset 0 -8px 14px rgba(0, 0, 0, 0.36),
            0 6px 16px rgba(0, 0, 0, 0.62) !important;
          font-size: 12px !important;
          font-weight: 800 !important;
          line-height: 1.05 !important;
          text-align: center !important;
          text-shadow: 0 1px 3px #000 !important;
          white-space: normal !important;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        #lane-switcher .lane-btn[data-lane]::before {
          display: block;
          margin-bottom: 2px;
          font: 900 19px/1 Arial, sans-serif;
          color: #fff0aa;
          text-shadow: 0 1px 3px #000;
        }

        #lane-switcher .lane-btn:hover,
        #lane-switcher .lane-btn.active {
          border-color: #fcd312 !important;
          color: #fff0aa !important;
        }

        #lane-switcher .lane-btn[data-lane="top"] {
          --dota-ui-plus-lane-icon: "↑";
          order: 1;
        }

        #lane-switcher .lane-btn[data-lane="mid"] {
          --dota-ui-plus-lane-icon: "◆";
          order: 2;
        }

        #lane-switcher .lane-btn[data-lane="bot"] {
          --dota-ui-plus-lane-icon: "↓";
          order: 3;
        }

        #lane-switcher .lane-btn[data-lane]::before {
          content: var(--dota-ui-plus-lane-icon);
        }

        #lane-switcher .lane-btn[data-lane]::after {
          display: block !important;
          position: absolute;
          right: 7px;
          bottom: 6px;
          margin: 0 !important;
          font-size: 10px !important;
          text-shadow: 0 1px 2px #000;
        }

        #lane-switcher .lane-btn.active,
        #lane-switcher .lane-btn.dota-ui-plus-active-lane {
          outline: 3px solid rgba(252, 211, 18, 0.86) !important;
          outline-offset: 2px !important;
          border-color: #fff1a0 !important;
          background:
            radial-gradient(circle at 50% 28%, rgba(255, 255, 230, 0.32), transparent 34%),
            linear-gradient(180deg, rgba(126, 94, 24, 0.98), rgba(48, 34, 8, 0.98)) !important;
          color: #fff8ca !important;
          box-shadow:
            inset 0 0 0 2px rgba(255, 239, 138, 0.44),
            inset 0 0 18px rgba(252, 211, 18, 0.46),
            0 0 0 3px rgba(252, 211, 18, 0.3),
            0 0 20px rgba(252, 211, 18, 0.62),
            0 7px 18px rgba(0, 0, 0, 0.68) !important;
        }

        #lane-switcher .lane-btn.active::before,
        #lane-switcher .lane-btn.dota-ui-plus-active-lane::before {
          color: #fff !important;
          text-shadow:
            0 0 9px rgba(252, 211, 18, 0.94),
            0 1px 3px #000 !important;
        }

        #lane-switcher .lane-btn.active::after,
        #lane-switcher .lane-btn.dota-ui-plus-active-lane::after {
          color: #fff4a8 !important;
          text-shadow:
            0 0 8px rgba(252, 211, 18, 0.86),
            0 1px 2px #000 !important;
        }

        #ping-switcher.visible {
          position: static !important;
          left: auto !important;
          right: auto !important;
          top: auto !important;
          bottom: auto !important;
          transform: none !important;
          display: block !important;
          width: auto !important;
          max-width: none !important;
          margin: 0 !important;
          padding: 0 !important;
          pointer-events: none !important;
        }

        #ping-switcher.collapsed {
          display: none !important;
        }

        #ping-switcher .ping-option {
          position: fixed !important;
          z-index: 1700 !important;
          width: var(--dota-ui-plus-mobile-command-size) !important;
          height: var(--dota-ui-plus-mobile-command-size) !important;
          min-width: var(--dota-ui-plus-mobile-command-size) !important;
          min-height: var(--dota-ui-plus-mobile-command-size) !important;
          margin: 0 !important;
          padding: 0 5px !important;
          box-sizing: border-box !important;
          border: 2px solid #8f6bff !important;
          border-radius: 18px !important;
          background:
            radial-gradient(circle at 34% 24%, rgba(255, 255, 255, 0.2), transparent 25%),
            linear-gradient(180deg, rgba(65, 42, 112, 0.98), rgba(20, 13, 38, 0.98)) !important;
          color: #eadcff !important;
          box-shadow:
            inset 0 0 0 1px rgba(255, 255, 255, 0.08),
            inset 0 -8px 14px rgba(0, 0, 0, 0.36),
            0 6px 16px rgba(0, 0, 0, 0.62) !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          font-size: 0 !important;
          font-weight: 800 !important;
          line-height: 1.05 !important;
          text-align: center !important;
          text-shadow: 0 1px 3px #000 !important;
          white-space: normal !important;
          pointer-events: auto !important;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        #ping-switcher .ping-option::before {
          font-size: 12px;
          line-height: 1.05;
        }

        #ping-switcher .ping-option[data-ping="top"] {
          top: var(--dota-ui-plus-mobile-right-ping-top) !important;
          right: var(--dota-ui-plus-mobile-ping-right) !important;
        }

        #ping-switcher .ping-option[data-ping="mid"] {
          top: calc(var(--dota-ui-plus-mobile-right-ping-top) + var(--dota-ui-plus-mobile-command-size) + var(--dota-ui-plus-mobile-command-gap)) !important;
          right: var(--dota-ui-plus-mobile-ping-right) !important;
        }

        #ping-switcher .ping-option[data-ping="bot"] {
          top: calc(var(--dota-ui-plus-mobile-right-ping-top) + var(--dota-ui-plus-mobile-command-size) + var(--dota-ui-plus-mobile-command-size) + var(--dota-ui-plus-mobile-command-gap) + var(--dota-ui-plus-mobile-command-gap)) !important;
          right: var(--dota-ui-plus-mobile-ping-right) !important;
        }

        #ping-switcher .ping-option[data-ping="base"] {
          top: var(--dota-ui-plus-mobile-left-ping-top) !important;
          left: var(--dota-ui-plus-mobile-ping-left) !important;
        }

        #ping-switcher .ping-option[data-ping="recall"] {
          top: calc(var(--dota-ui-plus-mobile-left-ping-top) + var(--dota-ui-plus-mobile-command-size) + var(--dota-ui-plus-mobile-command-gap)) !important;
          left: var(--dota-ui-plus-mobile-ping-left) !important;
        }

        #ping-switcher .ping-option[data-ping="thumbs"] {
          display: none !important;
        }

        #ping-switcher .ping-option[data-ping="top"]::before { content: "Top"; }
        #ping-switcher .ping-option[data-ping="mid"]::before { content: "Mid"; }
        #ping-switcher .ping-option[data-ping="bot"]::before { content: "Bot"; }
        #ping-switcher .ping-option[data-ping="base"]::before { content: "Defend"; }
        #ping-switcher .ping-option[data-ping="recall"]::before { content: "Recall"; }

        #ping-switcher .ping-option:hover,
        #ping-switcher .ping-option.active {
          border-color: #c9adff !important;
          color: #fff6ff !important;
        }

        #ping-switcher .ping-btn-cooldown {
          border-radius: 16px !important;
        }

        #dota-ui-plus-skill-panel {
          grid-column: 2;
          grid-row: 1;
          gap: 4px;
          min-width: 0;
          align-self: stretch;
          justify-content: center;
        }

        #dota-ui-plus-class-skills {
          gap: var(--dota-ui-plus-icon-gap) !important;
          padding: 2px 1px !important;
        }

        #dota-ui-plus-class-skills:empty {
          min-height: calc(var(--dota-ui-plus-icon-size) + 4px);
        }

        #dota-ui-plus-class-skills .dota-ui-plus-class-skill {
          width: var(--dota-ui-plus-icon-size) !important;
          height: var(--dota-ui-plus-icon-size) !important;
          flex-basis: var(--dota-ui-plus-icon-size);
          border-width: 1px;
          border-radius: 2px !important;
        }

        .dota-ui-plus-class-skill-level {
          right: 1px;
          bottom: 1px;
          min-width: 10px;
          padding: 0 2px;
          font-size: 8px;
          border-radius: 2px;
        }

        .dota-ui-plus-level-skill {
          top: -19px;
          width: 16px;
          height: 16px;
          border-width: 1px;
          font-size: 11px;
          line-height: 9px;
          padding-top: 1px;
        }

        .dota-ui-plus-level-skill[data-hotkey]::after {
          right: -8px;
          bottom: -5px;
          min-width: 12px;
          padding: 0 2px;
          font-size: 6px;
        }
      }
    `;

    (document.head || document.documentElement).appendChild(style);
  }

  function installLiveSkillInfoHarvesting() {
    if (window.__dotaUiPlusLiveSkillInfoHarvestingInstalled) return;
    window.__dotaUiPlusLiveSkillInfoHarvestingInstalled = true;

    const start = () => {
      if (!document.body) return;

      scheduleLiveSkillInfoHarvest();

      const observer = new MutationObserver(mutations => {
        if (mutationListTouchesSelector(mutations, LIVE_SKILL_INFO_MUTATION_SELECTOR)) {
          scheduleLiveSkillInfoHarvest();
        }
      });
      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    };

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });
  }

  function scheduleLiveSkillInfoHarvest() {
    if (LIVE_SKILL_INFO.harvestScheduled) return;
    LIVE_SKILL_INFO.harvestScheduled = true;

    requestAnimationFrame(() => {
      LIVE_SKILL_INFO.harvestScheduled = false;
      const changed = harvestLiveGameSkillInfo();
      const guideChanged = maybeRequestGameGuideSkillInfo();
      scheduleLiveSkillInfoGuideRetry();
      if (changed || guideChanged) scheduleClassicHudUpdate();
    });
  }

  function ensureLiveSkillInfoFresh() {
    harvestLiveGameSkillInfo();
    maybeRequestGameGuideSkillInfo();
  }

  function scheduleLiveSkillInfoGuideRetry() {
    if (LIVE_SKILL_INFO.guideByDisplayId.size > 0) {
      if (LIVE_SKILL_INFO.guideRetryTimer !== null) {
        window.clearTimeout(LIVE_SKILL_INFO.guideRetryTimer);
        LIVE_SKILL_INFO.guideRetryTimer = null;
      }
      return;
    }

    if (LIVE_SKILL_INFO.guideRetryTimer !== null) return;
    LIVE_SKILL_INFO.guideRetryTimer = window.setTimeout(() => {
      LIVE_SKILL_INFO.guideRetryTimer = null;
      if (LIVE_SKILL_INFO.guideByDisplayId.size === 0) scheduleLiveSkillInfoHarvest();
    }, 1500);
  }

  function harvestLiveGameSkillInfo() {
    let changed = false;
    changed = harvestNativeSkillTooltipElements() || changed;
    changed = harvestGameGuideSkillInfo() || changed;
    return changed;
  }

  function harvestNativeSkillTooltipElements() {
    let changed = false;
    const selector = [
      "#hud-abilities .hud-ability[data-ability]",
      "#ability-choice .ability-choice-btn[data-ability]"
    ].join(",");

    document.querySelectorAll(selector).forEach(element => {
      if (!(element instanceof HTMLElement)) return;
      const tooltip = parseLiveSkillTooltipElement(element);
      if (tooltip) changed = rememberLiveSkillTooltip(tooltip) || changed;
    });

    return changed;
  }

  function parseLiveSkillTooltipElement(element) {
    const rawAbilityId = element.dataset.ability;
    if (!rawAbilityId) return null;

    const canonicalId = canonicalAbilityId(rawAbilityId);
    const displayId = extractAbilityIconId(element) || displayAbilityId(canonicalId, resolveSelectedHudHero()?.skin);
    const level = readLiveSkillTooltipLevel(element);
    const tooltip = parseNativeAbilityTooltip(element.querySelector(".ability-tooltip")) ||
      parseNativeChoiceTooltip(element.querySelector(".tooltip"));

    if (!tooltip) return null;
    return {
      ...tooltip,
      canonicalId,
      displayId,
      level
    };
  }

  function parseNativeAbilityTooltip(tooltip) {
    if (!(tooltip instanceof HTMLElement)) return null;

    const name = normalizeLiveSkillText(tooltip.querySelector(".ability-tooltip-name")?.textContent);
    const type = normalizeLiveSkillText(tooltip.querySelector(".ability-tooltip-type")?.textContent);
    const desc = normalizeLiveSkillText(tooltip.querySelector(".ability-tooltip-desc")?.textContent);
    const stat = normalizeTooltipStatText(tooltip.querySelector(".ability-tooltip-stat")?.textContent);
    return name || desc || stat
      ? { name, type, desc, stat, source: "native-tooltip" }
      : null;
  }

  function parseNativeChoiceTooltip(tooltip) {
    if (!(tooltip instanceof HTMLElement)) return null;

    const name = normalizeLiveSkillText(tooltip.querySelector(".tip-title")?.textContent);
    const rawDesc = normalizeLiveSkillText(tooltip.querySelector(".tip-desc")?.textContent);
    const stat = normalizeTooltipStatText(tooltip.querySelector(".tip-stat")?.textContent);
    const splitDesc = splitLiveSkillTypeAndDescription(rawDesc);

    return name || splitDesc.desc || stat
      ? {
          name,
          type: splitDesc.type,
          desc: splitDesc.desc,
          stat,
          source: "choice-tooltip"
        }
      : null;
  }

  function splitLiveSkillTypeAndDescription(value) {
    const text = normalizeLiveSkillText(value);
    const match = text.match(/^(Active|Passive|Auto-Cast)\s*[·-]\s*(.*)$/i);
    if (!match) return { type: "", desc: text };
    return {
      type: match[1],
      desc: normalizeLiveSkillText(match[2])
    };
  }

  function readLiveSkillTooltipLevel(element) {
    const directLevel = finiteNumber(element.querySelector(".hud-ability-level")?.textContent);
    if (directLevel !== null) return clampAbilityLevel(directLevel);

    const statText = element.querySelector(".tip-stat, .ability-tooltip-stat")?.textContent || "";
    const match = statText.match(/\bLv\s*(\d+)/i);
    if (match) return clampAbilityLevel(match[1]);

    return 1;
  }

  function maybeRequestGameGuideSkillInfo() {
    if (LIVE_SKILL_INFO.guideByDisplayId.size > 0) return false;

    const now = Date.now();
    if (now - LIVE_SKILL_INFO.harvestRequestedAt < 1500) return false;
    LIVE_SKILL_INFO.harvestRequestedAt = now;

    const guideContent = document.getElementById("guide-content");
    if (guideContent?.querySelector(".guide-row")) {
      return harvestGameGuideSkillInfo();
    }

    const link = document.getElementById("game-guide-link");
    const overlay = document.getElementById("guide-overlay");
    if (!(link instanceof HTMLElement) || !(overlay instanceof HTMLElement) || !(guideContent instanceof HTMLElement)) return false;
    if (overlay.classList.contains("open")) return false;

    const preventDefault = event => event.preventDefault();
    document.documentElement.dataset.dotaUiPlusHarvestingGuide = "1";
    let changed = false;

    try {
      link.addEventListener("click", preventDefault, { capture: true });
      link.dispatchEvent(new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        view: window
      }));
      changed = harvestGameGuideSkillInfo();
      overlay.classList.remove("open");
    } catch {
      // The listener is attached by the live game after Phaser starts; retry on later mutations.
    } finally {
      link.removeEventListener("click", preventDefault, { capture: true });
      delete document.documentElement.dataset.dotaUiPlusHarvestingGuide;
    }

    return changed;
  }

  function harvestGameGuideSkillInfo() {
    const guideContent = document.getElementById("guide-content");
    if (!(guideContent instanceof HTMLElement)) return false;

    let changed = false;
    guideContent.querySelectorAll(".guide-row").forEach(row => {
      if (!(row instanceof HTMLElement)) return;

      const displayId = extractAbilityIconId(row);
      if (!displayId) return;

      const name = normalizeLiveSkillText(row.querySelector(".gr-name")?.textContent);
      const desc = normalizeLiveSkillText(row.querySelector(".gr-desc")?.textContent);
      const statsByLevel = {};

      row.querySelectorAll(".gr-stat").forEach(statElement => {
        const text = normalizeLiveSkillText(statElement.textContent);
        const match = text.match(/^L\s*(\d+)\s*:\s*(.+)$/i);
        if (match) statsByLevel[String(clampAbilityLevel(match[1]))] = normalizeLiveSkillText(match[2]);
      });

      if (!name && !desc && Object.keys(statsByLevel).length === 0) return;

      changed = rememberLiveSkillGuideEntry({
        canonicalId: canonicalAbilityId(displayId),
        displayId,
        name,
        desc,
        statsByLevel
      }) || changed;
    });

    return changed;
  }

  function rememberLiveSkillTooltip(tooltip) {
    const displayId = normalizeAbilityId(tooltip.displayId);
    if (!displayId) return false;

    const level = clampAbilityLevel(tooltip.level);
    return rememberLiveSkillEntry(
      LIVE_SKILL_INFO.tooltipsByDisplayLevel,
      liveSkillTooltipKey(displayId, level),
      {
        canonicalId: canonicalAbilityId(tooltip.canonicalId || displayId),
        displayId,
        level,
        name: normalizeLiveSkillText(tooltip.name),
        type: normalizeLiveSkillText(tooltip.type),
        desc: normalizeLiveSkillText(tooltip.desc),
        stat: normalizeTooltipStatText(tooltip.stat),
        source: tooltip.source || "native"
      }
    );
  }

  function rememberLiveSkillGuideEntry(entry) {
    const displayId = normalizeAbilityId(entry.displayId);
    if (!displayId) return false;

    return rememberLiveSkillEntry(
      LIVE_SKILL_INFO.guideByDisplayId,
      displayId,
      {
        canonicalId: canonicalAbilityId(entry.canonicalId || displayId),
        displayId,
        name: normalizeLiveSkillText(entry.name),
        desc: normalizeLiveSkillText(entry.desc),
        statsByLevel: normalizeStatsByLevel(entry.statsByLevel),
        source: "game-guide"
      }
    );
  }

  function rememberLiveSkillEntry(map, key, value) {
    const signature = JSON.stringify(value);
    const previous = map.get(key);
    if (previous?.signature === signature) return false;

    map.set(key, {
      ...value,
      signature
    });
    LIVE_SKILL_INFO.version += 1;
    return true;
  }

  function normalizeStatsByLevel(statsByLevel) {
    const normalized = {};
    if (!statsByLevel || typeof statsByLevel !== "object") return normalized;

    for (const level of [1, 2, 3, 4]) {
      const stat = normalizeTooltipStatText(statsByLevel[String(level)]);
      if (stat) normalized[String(level)] = stat;
    }
    return normalized;
  }

  function getLiveSkillTooltipInfo(displayId, level) {
    const normalizedDisplayId = normalizeAbilityId(displayId);
    if (!normalizedDisplayId) return null;

    const normalizedLevel = clampAbilityLevel(level);
    const nativeTooltip = LIVE_SKILL_INFO.tooltipsByDisplayLevel.get(liveSkillTooltipKey(normalizedDisplayId, normalizedLevel));
    if (nativeTooltip) return nativeTooltip;

    const guide = LIVE_SKILL_INFO.guideByDisplayId.get(normalizedDisplayId);
    if (!guide) return null;

    return {
      canonicalId: guide.canonicalId,
      displayId: normalizedDisplayId,
      level: normalizedLevel,
      name: guide.name,
      type: "",
      desc: guide.desc,
      stat: guide.statsByLevel?.[String(normalizedLevel)] || "",
      source: "game-guide"
    };
  }

  function getAbilityLabel(displayId) {
    const normalizedDisplayId = normalizeAbilityId(displayId);
    if (!normalizedDisplayId) return titleCaseAbilityId(displayId);

    const guide = LIVE_SKILL_INFO.guideByDisplayId.get(normalizedDisplayId);
    if (guide?.name) return guide.name;

    for (let level = 1; level <= 4; level += 1) {
      const tooltip = LIVE_SKILL_INFO.tooltipsByDisplayLevel.get(liveSkillTooltipKey(normalizedDisplayId, level));
      if (tooltip?.name) return tooltip.name;
    }

    return ABILITY_LABELS[normalizedDisplayId] || titleCaseAbilityId(normalizedDisplayId);
  }

  function liveSkillTooltipKey(displayId, level) {
    return `${normalizeAbilityId(displayId)}:${clampAbilityLevel(level)}`;
  }

  function extractAbilityIconId(element) {
    if (!(element instanceof Element)) return "";

    const image = element.matches("img")
      ? element
      : element.querySelector("img[src*='/ability_icons/'], img[src*='ability_icons/']");
    const source = image instanceof HTMLImageElement ? image.getAttribute("src") || image.src : "";
    const match = source.match(/(?:^|\/)ability_icons\/([^/?#]+?)\.(?:jpg|jpeg|png|webp)(?:[?#].*)?$/i);
    return match ? normalizeAbilityId(decodeURIComponent(match[1])) : "";
  }

  function normalizeAbilityId(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function normalizeLiveSkillText(value) {
    return String(value ?? "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizeTooltipStatText(value) {
    return normalizeLiveSkillText(value).replace(/^Lv\s*\d+\s*:\s*/i, "");
  }

  function installAdvancedTools() {
    if (window.__dotaUiPlusAdvancedToolsInstalled) return;
    window.__dotaUiPlusAdvancedToolsInstalled = true;

    restoreAdvancedToolsState();
    ADVANCED_TOOLS.initialized = true;
    injectAdvancedToolsStyles();

    window.addEventListener("message", handleAdvancedToolsBridgeMessage);
    window.addEventListener("resize", positionAdvancedToolsPanel);

    let observer = null;
    const start = () => {
      if (!document.body) return;

      ensureAdvancedToolsPanel();
      positionAdvancedToolsPanel();
      refreshAdvancedToolsProfile();
      evaluateAdvancedAutoJoin();

      if (!observer) {
        observer = new MutationObserver(() => {
          ensureAdvancedToolsPanel();
          positionAdvancedToolsPanel();
        });
        observer.observe(document.body, { childList: true });
      }
    };

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });
  }

  function injectAdvancedToolsStyles() {
    if (document.getElementById("dota-ui-plus-advanced-tools-style")) return;

    const style = document.createElement("style");
    style.id = "dota-ui-plus-advanced-tools-style";
    style.textContent = `
      #dota-ui-plus-advanced-tools {
        position: fixed;
        z-index: 1007;
        box-sizing: border-box;
        width: 344px;
        max-width: calc(100vw - 16px);
        color: #e8dcc8;
        font-family: "Friz Quadrata", "Palatino Linotype", serif;
        font-size: 12px;
        pointer-events: auto;
      }

      #dota-ui-plus-advanced-tools.closed {
        width: auto;
      }

      #dota-ui-plus-advanced-tools,
      #dota-ui-plus-advanced-tools * {
        box-sizing: border-box;
      }

      .dota-ui-plus-advanced-toggle,
      .dota-ui-plus-advanced-collapse,
      .dota-ui-plus-advanced-active,
      .dota-ui-plus-advanced-pill {
        font-family: inherit;
        letter-spacing: 0;
      }

      .dota-ui-plus-advanced-toggle {
        width: 32px;
        height: 30px;
        padding: 0;
        border: 1px solid #cca300;
        border-radius: 4px;
        background: rgba(10, 8, 4, 0.92);
        color: #fcd312;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.56);
      }

      .dota-ui-plus-advanced-menu-icon {
        width: 15px;
        display: flex;
        flex-direction: column;
        gap: 3px;
        pointer-events: none;
      }

      .dota-ui-plus-advanced-menu-icon span {
        display: block;
        height: 2px;
        border-radius: 999px;
        background: currentColor;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
      }

      .dota-ui-plus-advanced-toggle:hover,
      .dota-ui-plus-advanced-collapse:hover,
      .dota-ui-plus-advanced-active:hover,
      .dota-ui-plus-advanced-pill:hover {
        border-color: #fcd312;
        color: #fff0aa;
      }

      #dota-ui-plus-advanced-tools.active .dota-ui-plus-advanced-toggle {
        border-color: #63d76a;
        color: #9ff0a4;
        box-shadow:
          inset 0 0 8px rgba(99, 215, 106, 0.24),
          0 2px 8px rgba(0, 0, 0, 0.56);
      }

      .dota-ui-plus-advanced-panel {
        display: none;
        margin-top: 6px;
        padding: 10px;
        border: 1px solid rgba(204, 163, 0, 0.72);
        border-radius: 5px;
        background:
          linear-gradient(180deg, rgba(36, 29, 21, 0.98), rgba(9, 8, 6, 0.98)),
          repeating-linear-gradient(90deg, rgba(255, 236, 173, 0.035) 0 1px, transparent 1px 36px);
        box-shadow:
          inset 0 0 0 1px rgba(0, 0, 0, 0.64),
          0 6px 20px rgba(0, 0, 0, 0.72);
      }

      #dota-ui-plus-advanced-tools.open .dota-ui-plus-advanced-panel {
        display: block;
      }

      .dota-ui-plus-advanced-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
      }

      .dota-ui-plus-advanced-title {
        color: #fcd312;
        font-size: 13px;
        font-weight: 700;
        white-space: nowrap;
      }

      .dota-ui-plus-advanced-collapse {
        width: 24px;
        height: 24px;
        border: 1px solid rgba(204, 163, 0, 0.7);
        border-radius: 3px;
        background: rgba(0, 0, 0, 0.45);
        color: #fcd312;
        cursor: pointer;
        font-size: 13px;
        line-height: 1;
      }

      .dota-ui-plus-advanced-section {
        margin-top: 8px;
      }

      .dota-ui-plus-advanced-label {
        display: block;
        margin: 0 0 4px;
        color: #b8ad96;
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
      }

      .dota-ui-plus-advanced-row {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        min-height: 29px;
      }

      .dota-ui-plus-advanced-pill {
        min-width: 0;
        min-height: 29px;
        max-width: 102px;
        padding: 3px 6px 3px 4px;
        border: 1px solid rgba(106, 82, 43, 0.9);
        border-radius: 4px;
        background: rgba(0, 0, 0, 0.42);
        color: #e8dcc8;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 11px;
        line-height: 1.1;
        text-align: left;
      }

      .dota-ui-plus-advanced-pill.selected {
        border-color: #fcd312;
        color: #fcd312;
        box-shadow:
          inset 0 0 8px rgba(252, 211, 18, 0.2),
          0 0 0 1px rgba(252, 211, 18, 0.14);
      }

      .dota-ui-plus-advanced-pill img {
        width: 20px;
        height: 20px;
        flex: 0 0 20px;
        border-radius: 3px;
        object-fit: cover;
      }

      .dota-ui-plus-advanced-pill span {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .dota-ui-plus-advanced-empty {
        min-height: 29px;
        display: inline-flex;
        align-items: center;
        color: #777;
        font-size: 11px;
      }

      .dota-ui-plus-advanced-target {
        width: 100%;
        height: 28px;
        border: 1px solid rgba(106, 82, 43, 0.9);
        border-radius: 4px;
        background: rgba(0, 0, 0, 0.52);
        color: #e8dcc8;
        padding: 4px 7px;
        font-family: Arial, sans-serif;
        font-size: 12px;
        outline: none;
      }

      .dota-ui-plus-advanced-target:focus {
        border-color: #fcd312;
        box-shadow: 0 0 0 1px rgba(252, 211, 18, 0.22);
      }

      .dota-ui-plus-advanced-bottom {
        display: grid;
        grid-template-columns: 58px minmax(0, 1fr);
        gap: 7px;
        align-items: center;
        margin-top: 9px;
      }

      .dota-ui-plus-advanced-active {
        height: 28px;
        border: 1px solid rgba(204, 163, 0, 0.72);
        border-radius: 4px;
        background: rgba(0, 0, 0, 0.5);
        color: #d5c7a8;
        cursor: pointer;
        font-size: 12px;
        font-weight: 700;
      }

      .dota-ui-plus-advanced-active.on {
        border-color: #63d76a;
        color: #9ff0a4;
        box-shadow: inset 0 0 8px rgba(99, 215, 106, 0.22);
      }

      .dota-ui-plus-advanced-status {
        min-width: 0;
        color: #b8ad96;
        font-size: 11px;
        line-height: 1.25;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .dota-ui-plus-advanced-status.waiting {
        color: #fcd312;
      }

      .dota-ui-plus-advanced-status.success {
        color: #63d76a;
      }

      .dota-ui-plus-advanced-status.error {
        color: #ff8f7d;
      }

      @media (max-width: 600px) {
        #dota-ui-plus-advanced-tools {
          display: none !important;
          width: min(320px, calc(100vw - 12px));
          max-width: calc(100vw - 12px);
          font-size: 11px;
        }

        #dota-ui-plus-advanced-tools.closed {
          width: auto;
        }

        .dota-ui-plus-advanced-panel {
          padding: 8px;
        }

        .dota-ui-plus-advanced-pill {
          max-width: 96px;
          font-size: 10px;
        }
      }
    `;

    (document.head || document.documentElement).appendChild(style);
  }

  function ensureAdvancedToolsPanel() {
    if (!document.body) return null;

    let panel = document.getElementById("dota-ui-plus-advanced-tools");
    if (!(panel instanceof HTMLElement)) {
      panel = document.createElement("div");
      panel.id = "dota-ui-plus-advanced-tools";
      panel.innerHTML = `
        <button type="button" class="dota-ui-plus-advanced-toggle" data-advanced-toggle aria-label="Advanced tools" aria-expanded="false" title="Advanced tools">
          <span class="dota-ui-plus-advanced-menu-icon" aria-hidden="true"><span></span><span></span><span></span></span>
        </button>
        <div class="dota-ui-plus-advanced-panel" role="region" aria-label="Advanced tools">
          <div class="dota-ui-plus-advanced-head">
            <div class="dota-ui-plus-advanced-title">Advanced tools</div>
            <button type="button" class="dota-ui-plus-advanced-collapse" data-advanced-toggle title="Collapse">^</button>
          </div>
          <div class="dota-ui-plus-advanced-section">
            <div class="dota-ui-plus-advanced-label">Class</div>
            <div class="dota-ui-plus-advanced-row" data-advanced-options="class"></div>
          </div>
          <div class="dota-ui-plus-advanced-section">
            <div class="dota-ui-plus-advanced-label">Skin</div>
            <div class="dota-ui-plus-advanced-row" data-advanced-options="skin"></div>
          </div>
          <div class="dota-ui-plus-advanced-section">
            <div class="dota-ui-plus-advanced-label">Item</div>
            <div class="dota-ui-plus-advanced-row" data-advanced-options="item"></div>
          </div>
          <div class="dota-ui-plus-advanced-section">
            <label class="dota-ui-plus-advanced-label" for="dota-ui-plus-advanced-target">Player</label>
            <input id="dota-ui-plus-advanced-target" class="dota-ui-plus-advanced-target" type="text" maxlength="64" autocomplete="off" placeholder="Player name">
          </div>
          <div class="dota-ui-plus-advanced-bottom">
            <button type="button" class="dota-ui-plus-advanced-active" data-advanced-active>Off</button>
            <div class="dota-ui-plus-advanced-status" aria-live="polite"></div>
          </div>
        </div>
      `;
      document.body.appendChild(panel);
      installAdvancedToolsPanelHandlers(panel);
    } else if (panel.parentElement !== document.body) {
      document.body.appendChild(panel);
    }

    syncAdvancedToolsPanel(panel);
    return panel;
  }

  function installAdvancedToolsPanelHandlers(panel) {
    if (!(panel instanceof HTMLElement) || panel.dataset.dotaUiPlusHandlers === "1") return;
    panel.dataset.dotaUiPlusHandlers = "1";

    panel.addEventListener("click", event => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      if (target.closest("[data-advanced-toggle]")) {
        event.preventDefault();
        event.stopPropagation();
        setAdvancedToolsOpen(!ADVANCED_TOOLS.open);
        return;
      }

      const activeButton = target.closest("[data-advanced-active]");
      if (activeButton) {
        event.preventDefault();
        event.stopPropagation();
        setAdvancedToolsActive(!ADVANCED_TOOLS.active);
        return;
      }

      const option = target.closest(".dota-ui-plus-advanced-pill[data-kind]");
      if (!(option instanceof HTMLElement)) return;

      event.preventDefault();
      event.stopPropagation();
      applyAdvancedToolOption(option.dataset.kind, option.dataset.value || null);
    });

    panel.addEventListener("input", event => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || input.id !== "dota-ui-plus-advanced-target") return;

      ADVANCED_TOOLS.targetName = input.value;
      persistAdvancedToolsState();
      if (ADVANCED_TOOLS.active) evaluateAdvancedAutoJoin();
      else {
        setAdvancedToolsStatus("Off", "idle");
        syncAdvancedToolsPanel();
      }
    });
  }

  function setAdvancedToolsOpen(open) {
    ADVANCED_TOOLS.open = open === true;
    if (ADVANCED_TOOLS.open) refreshAdvancedToolsProfile({ force: true });
    syncAdvancedToolsPanel();
  }

  function setAdvancedToolsActive(active) {
    if (active) {
      const targetName = normalizeAdvancedPlayerName(ADVANCED_TOOLS.targetName);
      if (!targetName) {
        ADVANCED_TOOLS.active = false;
        setAdvancedToolsStatus("Enter a player name", "error");
        persistAdvancedToolsState();
        syncAdvancedToolsPanel();
        return;
      }
      ADVANCED_TOOLS.active = true;
      setAdvancedToolsStatus("Waiting for live roster", "waiting");
      refreshAdvancedToolsProfile({ force: true });
    } else {
      ADVANCED_TOOLS.active = false;
      ADVANCED_TOOLS.joinInFlight = false;
      setAdvancedToolsStatus("Off", "idle");
    }

    persistAdvancedToolsState();
    syncAdvancedToolsPanel();
    if (ADVANCED_TOOLS.active) evaluateAdvancedAutoJoin();
  }

  function applyAdvancedToolOption(kind, value) {
    const normalizedValue = value || null;
    if (kind === "class") {
      if (!ADVANCED_TOOL_CLASSES.some(option => option.id === normalizedValue)) return;
      ADVANCED_TOOLS.heroClass = normalizedValue;
      ADVANCED_TOOLS.skin = null;
      reconcileAdvancedToolSelections();
    } else if (kind === "skin") {
      if (!getAdvancedToolSkinOptions().some(option => option.id === normalizedValue)) return;
      ADVANCED_TOOLS.skin = normalizedValue;
    } else if (kind === "item") {
      if (!getAdvancedToolItemOptions().some(option => option.id === normalizedValue)) return;
      ADVANCED_TOOLS.item = normalizedValue;
    } else {
      return;
    }

    persistAdvancedToolsState();
    syncAdvancedToolsPanel();
    if (ADVANCED_TOOLS.active) evaluateAdvancedAutoJoin();
  }

  function syncAdvancedToolsPanel(panel = document.getElementById("dota-ui-plus-advanced-tools")) {
    if (!(panel instanceof HTMLElement)) return;

    reconcileAdvancedToolSelections();
    panel.classList.toggle("open", ADVANCED_TOOLS.open);
    panel.classList.toggle("closed", !ADVANCED_TOOLS.open);
    panel.classList.toggle("active", ADVANCED_TOOLS.active);

    const toggle = panel.querySelector(".dota-ui-plus-advanced-toggle");
    if (toggle instanceof HTMLButtonElement) {
      toggle.setAttribute("aria-expanded", ADVANCED_TOOLS.open ? "true" : "false");
      toggle.title = ADVANCED_TOOLS.active ? "Advanced tools are waiting" : "Advanced tools";
    }

    const optionsSignature = [
      ADVANCED_TOOLS.heroClass,
      ADVANCED_TOOLS.skin || "",
      ADVANCED_TOOLS.item || "",
      getAdvancedToolsProfileSignature()
    ].join("|");
    if (panel.dataset.dotaUiPlusOptionsSignature !== optionsSignature) {
      panel.dataset.dotaUiPlusOptionsSignature = optionsSignature;
      renderAdvancedToolsOptions(panel);
    }

    const input = panel.querySelector("#dota-ui-plus-advanced-target");
    if (input instanceof HTMLInputElement && document.activeElement !== input) {
      input.value = ADVANCED_TOOLS.targetName;
    }

    const activeButton = panel.querySelector("[data-advanced-active]");
    if (activeButton instanceof HTMLButtonElement) {
      activeButton.textContent = ADVANCED_TOOLS.active ? "On" : "Off";
      activeButton.classList.toggle("on", ADVANCED_TOOLS.active);
      activeButton.setAttribute("aria-pressed", ADVANCED_TOOLS.active ? "true" : "false");
    }

    const status = panel.querySelector(".dota-ui-plus-advanced-status");
    if (status instanceof HTMLElement) {
      status.textContent = ADVANCED_TOOLS.status;
      status.classList.remove("idle", "waiting", "success", "error");
      status.classList.add(ADVANCED_TOOLS.statusTone || "idle");
      status.title = ADVANCED_TOOLS.status;
    }

    positionAdvancedToolsPanel(panel);
  }

  function renderAdvancedToolsOptions(panel) {
    const classRow = panel.querySelector('[data-advanced-options="class"]');
    if (classRow instanceof HTMLElement) {
      renderAdvancedOptionRow(classRow, ADVANCED_TOOL_CLASSES, ADVANCED_TOOLS.heroClass, "class");
    }

    const skinRow = panel.querySelector('[data-advanced-options="skin"]');
    if (skinRow instanceof HTMLElement) {
      renderAdvancedOptionRow(skinRow, getAdvancedToolSkinOptions(), ADVANCED_TOOLS.skin, "skin");
    }

    const itemRow = panel.querySelector('[data-advanced-options="item"]');
    if (itemRow instanceof HTMLElement) {
      const items = getAdvancedToolItemOptions();
      if (items.length > 0) {
        renderAdvancedOptionRow(itemRow, items, ADVANCED_TOOLS.item, "item");
      } else {
        itemRow.innerHTML = `<span class="dota-ui-plus-advanced-empty">${escapeHtml(ADVANCED_TOOLS.profileLoading ? "Loading items" : "No owned items")}</span>`;
      }
    }
  }

  function renderAdvancedOptionRow(row, options, selectedId, kind) {
    row.innerHTML = options.map(option => {
      const value = option.id || "";
      const selected = (option.id || null) === (selectedId || null) ? " selected" : "";
      const label = option.label || titleCaseAbilityId(option.id || "Default");
      const icon = option.icon ? `<img src="${escapeAttribute(option.icon)}" alt="">` : "";
      return `<button type="button" class="dota-ui-plus-advanced-pill${selected}" data-kind="${escapeAttribute(kind)}" data-value="${escapeAttribute(value)}" title="${escapeAttribute(label)}">${icon}<span>${escapeHtml(label)}</span></button>`;
    }).join("");
  }

  function positionAdvancedToolsPanel(panel = document.getElementById("dota-ui-plus-advanced-tools")) {
    if (!(panel instanceof HTMLElement)) return;

    const mobile = isMobileLayout();
    panel.style.left = "6px";
    panel.style.bottom = mobile ? "138px" : "6px";
  }

  function restoreAdvancedToolsState() {
    const stored = readJsonStorage(ADVANCED_TOOLS_STORAGE_KEY);
    if (!stored || typeof stored !== "object") return;

    if (ADVANCED_TOOL_CLASSES.some(option => option.id === stored.heroClass)) {
      ADVANCED_TOOLS.heroClass = stored.heroClass;
    }
    ADVANCED_TOOLS.skin = typeof stored.skin === "string" && stored.skin ? stored.skin : null;
    ADVANCED_TOOLS.item = typeof stored.item === "string" && stored.item ? stored.item : null;
    ADVANCED_TOOLS.targetName = typeof stored.targetName === "string" ? stored.targetName : "";
    ADVANCED_TOOLS.active = stored.active === true;
    ADVANCED_TOOLS.status = ADVANCED_TOOLS.active ? "Waiting for live roster" : "Off";
    ADVANCED_TOOLS.statusTone = ADVANCED_TOOLS.active ? "waiting" : "idle";
  }

  function persistAdvancedToolsState() {
    writeJsonStorage(ADVANCED_TOOLS_STORAGE_KEY, {
      version: 1,
      active: ADVANCED_TOOLS.active,
      heroClass: ADVANCED_TOOLS.heroClass,
      skin: ADVANCED_TOOLS.skin,
      item: ADVANCED_TOOLS.item,
      targetName: ADVANCED_TOOLS.targetName
    });
  }

  function persistAdvancedClassCustomization() {
    try {
      localStorage.setItem(`dota_customize_${ADVANCED_TOOLS.heroClass}`, JSON.stringify({
        skin: ADVANCED_TOOLS.skin,
        item: ADVANCED_TOOLS.item
      }));
    } catch {
      // Non-critical; this only mirrors the game's customize-step memory.
    }
  }

  function refreshAdvancedToolsProfile(options = {}) {
    if (ADVANCED_TOOLS.profileLoading) return;
    if (ADVANCED_TOOLS.profileLoaded && options.force !== true) return;

    const authType = localStorage.getItem("dota_auth_type");
    const playerToken = localStorage.getItem("dota_session_token");
    const playerName = localStorage.getItem("dota_player_name");
    if (!playerName || (!playerToken && authType !== "farcaster")) {
      ADVANCED_TOOLS.profile = null;
      ADVANCED_TOOLS.profileLoaded = true;
      reconcileAdvancedToolSelections();
      syncAdvancedToolsPanel();
      return;
    }

    ADVANCED_TOOLS.profileLoading = true;
    syncAdvancedToolsPanel();

    requestPageBridgeApi("/api/profile")
      .then(profile => {
        ADVANCED_TOOLS.profile = profile && typeof profile === "object" && !profile.error ? profile : null;
        ADVANCED_TOOLS.profileLoaded = true;
        if (profile?.error && ADVANCED_TOOLS.active) {
          setAdvancedToolsStatus(profile.error, "error");
        }
      })
      .catch(error => {
        ADVANCED_TOOLS.profile = null;
        ADVANCED_TOOLS.profileLoaded = true;
        if (ADVANCED_TOOLS.active) {
          setAdvancedToolsStatus(error?.message || "Profile unavailable", "error");
        }
      })
      .finally(() => {
        ADVANCED_TOOLS.profileLoading = false;
        reconcileAdvancedToolSelections();
        syncAdvancedToolsPanel();
      });
  }

  function reconcileAdvancedToolSelections() {
    if (!ADVANCED_TOOL_CLASSES.some(option => option.id === ADVANCED_TOOLS.heroClass)) {
      ADVANCED_TOOLS.heroClass = "melee";
    }

    const skins = getAdvancedToolSkinOptions();
    if (!skins.some(option => (option.id || null) === (ADVANCED_TOOLS.skin || null))) {
      ADVANCED_TOOLS.skin = null;
    }

    const items = getAdvancedToolItemOptions();
    if (!items.some(option => option.id === ADVANCED_TOOLS.item)) {
      ADVANCED_TOOLS.item = ADVANCED_TOOLS.profileLoaded ? getDefaultAdvancedToolItemId(items) : null;
    } else if (ADVANCED_TOOLS.profileLoaded && !ADVANCED_TOOLS.item) {
      ADVANCED_TOOLS.item = getDefaultAdvancedToolItemId(items);
    }
  }

  function getAdvancedToolSkinOptions() {
    const options = ADVANCED_TOOL_SKINS[ADVANCED_TOOLS.heroClass] || ADVANCED_TOOL_SKINS.melee;
    return options.filter(isAdvancedToolOptionAvailable);
  }

  function getAdvancedToolItemOptions() {
    return ADVANCED_TOOL_ITEMS.filter(isAdvancedToolOptionAvailable);
  }

  function isAdvancedToolOptionAvailable(option) {
    if (!option?.ownsKey) return true;
    if (!ADVANCED_TOOLS.profileLoaded) return true;
    return !!ADVANCED_TOOLS.profile?.[option.ownsKey];
  }

  function getDefaultAdvancedToolItemId(items) {
    return items.find(option => option.id === "heavy_morning_star")?.id ||
      items.find(option => option.id === "rat_skull_necklace")?.id ||
      items.find(option => option.id === "ring_of_regen")?.id ||
      null;
  }

  function getAdvancedToolsProfileSignature() {
    const profile = ADVANCED_TOOLS.profile;
    return [
      ADVANCED_TOOLS.profileLoading ? "loading" : "ready",
      profile?.has_treant ? "treant" : "",
      profile?.has_space_marine ? "marine" : "",
      profile?.has_dark_archer ? "archer" : "",
      profile?.has_pixagreen_mage ? "mage" : "",
      profile?.has_ring_of_regen ? "regen" : "",
      profile?.has_rat_skull_necklace ? "rat" : "",
      profile?.has_heavy_morning_star ? "star" : "",
      profile?.has_yerba_mate ? "yerba" : "",
      profile?.has_blink_dagger ? "blink" : ""
    ].join(",");
  }

  function evaluateAdvancedAutoJoin() {
    if (!ADVANCED_TOOLS.initialized || !ADVANCED_TOOLS.active || ADVANCED_TOOLS.joinInFlight) return;

    const localPlayerName = localStorage.getItem("dota_player_name");
    if (!localPlayerName) {
      setAdvancedToolsActive(false);
      setAdvancedToolsStatus("Sign in first", "error");
      syncAdvancedToolsPanel();
      return;
    }

    if (getCurrentGameId() === 3) {
      setAdvancedToolsActive(false);
      setAdvancedToolsStatus("Game 3 is AI-only", "error");
      syncAdvancedToolsPanel();
      return;
    }

    if (findAdvancedToolHeroByName(localPlayerName)) {
      setAdvancedToolsActive(false);
      setAdvancedToolsStatus("Already in game", "success");
      syncAdvancedToolsPanel();
      return;
    }

    const targetName = normalizeAdvancedPlayerName(ADVANCED_TOOLS.targetName);
    if (!targetName) {
      setAdvancedToolsActive(false);
      setAdvancedToolsStatus("Enter a player name", "error");
      syncAdvancedToolsPanel();
      return;
    }

    const matches = findAdvancedToolHeroMatches(targetName);
    if (matches.length > 1) {
      setAdvancedToolsStatus("Multiple matching players", "error");
      syncAdvancedToolsPanel();
      return;
    }

    const targetHero = matches[0];
    if (!targetHero) {
      setAdvancedToolsStatus(`Waiting for ${ADVANCED_TOOLS.targetName.trim()}`, "waiting");
      syncAdvancedToolsPanel();
      return;
    }

    const targetFaction = normalizeFaction(targetHero.faction);
    const otherFaction = targetFaction === "human" ? "orc" : targetFaction === "orc" ? "human" : null;
    if (!targetFaction || !otherFaction) {
      setAdvancedToolsStatus("Waiting for target team", "waiting");
      syncAdvancedToolsPanel();
      return;
    }

    const counts = getAdvancedToolFactionCounts();
    if (counts[targetFaction] < counts[otherFaction]) {
      deployAdvancedAutoJoin(targetHero, counts);
      return;
    }

    setAdvancedToolsStatus(
      `${formatFactionTeam(targetFaction)} ${counts[targetFaction]} / ${formatFactionTeam(otherFaction)} ${counts[otherFaction]}`,
      "waiting"
    );
    syncAdvancedToolsPanel();
  }

  async function deployAdvancedAutoJoin(targetHero, counts) {
    if (ADVANCED_TOOLS.joinInFlight) return;
    ADVANCED_TOOLS.joinInFlight = true;

    const heroLane = LANES[Math.floor(Math.random() * LANES.length)] || "mid";
    const payload = {
      heroClass: ADVANCED_TOOLS.heroClass,
      heroLane,
      preferredGameId: getCurrentGameId()
    };
    if (ADVANCED_TOOLS.skin) payload.skin = ADVANCED_TOOLS.skin;
    if (ADVANCED_TOOLS.item) payload.equippedItem = ADVANCED_TOOLS.item;

    setAdvancedToolsStatus(`Joining ${formatFactionTeam(targetHero.faction)}...`, "waiting");
    syncAdvancedToolsPanel();

    try {
      const response = await requestPageBridgeApi("/api/strategy/deployment", payload);
      if (response?.error) throw new Error(response.error);

      persistAdvancedClassCustomization();
      ADVANCED_TOOLS.active = false;
      persistAdvancedToolsState();

      const currentGameId = getCurrentGameId();
      const responseGameId = finiteNumber(response?.gameId);
      if (responseGameId !== null && responseGameId !== currentGameId) {
        setAdvancedToolsStatus(`Joining Game ${responseGameId}`, "success");
        const url = new URL(window.location.href);
        url.searchParams.set("game", String(responseGameId));
        window.location.href = url.toString();
        return;
      }

      const joinedFaction = normalizeFaction(targetHero.faction);
      const opposingFaction = joinedFaction === "human" ? "orc" : "human";
      setAdvancedToolsStatus(
        `Join sent: ${formatFactionTeam(joinedFaction)} ${counts[joinedFaction]}/${counts[opposingFaction]}`,
        "success"
      );
      const joinButton = document.getElementById("join-btn");
      if (joinButton instanceof HTMLElement) joinButton.style.display = "none";
    } catch (error) {
      ADVANCED_TOOLS.active = false;
      persistAdvancedToolsState();
      setAdvancedToolsStatus(`Deploy failed: ${error?.message || String(error)}`, "error");
    } finally {
      ADVANCED_TOOLS.joinInFlight = false;
      syncAdvancedToolsPanel();
    }
  }

  function requestPageBridgeApi(path, body) {
    return new Promise((resolve, reject) => {
      const requestId = `advanced-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const timeout = window.setTimeout(() => {
        ADVANCED_TOOLS.apiRequests.delete(requestId);
        reject(new Error("Bridge request timed out"));
      }, ADVANCED_TOOLS_API_TIMEOUT_MS);

      ADVANCED_TOOLS.apiRequests.set(requestId, { resolve, reject, timeout });
      window.postMessage({
        source: "dota-ui-plus",
        type: "api-request",
        requestId,
        path,
        body
      }, window.location.origin);
    });
  }

  function handleAdvancedToolsBridgeMessage(event) {
    if (event.source !== window || event.origin !== window.location.origin) return;

    const message = event.data;
    if (!message || message.source !== "dota-ui-plus-bridge" || message.type !== "api-response") return;

    const pending = ADVANCED_TOOLS.apiRequests.get(message.requestId);
    if (!pending) return;

    ADVANCED_TOOLS.apiRequests.delete(message.requestId);
    window.clearTimeout(pending.timeout);
    if (message.ok) {
      pending.resolve(message.data);
    } else {
      pending.reject(new Error(message.error || "Bridge request failed"));
    }
  }

  function setAdvancedToolsStatus(status, tone = "idle") {
    ADVANCED_TOOLS.status = status;
    ADVANCED_TOOLS.statusTone = tone;
  }

  function findAdvancedToolHeroByName(name) {
    return findAdvancedToolHeroMatches(name)[0] || null;
  }

  function findAdvancedToolHeroMatches(name) {
    const normalizedName = normalizeAdvancedPlayerName(name);
    if (!normalizedName) return [];

    const heroes = Array.from(LIVE_STATE.heroesByName.values());
    const exact = heroes.find(hero => normalizeAdvancedPlayerName(hero?.name) === normalizedName);
    if (exact) return [exact];

    return heroes.filter(hero => normalizeAdvancedPlayerName(hero?.name).includes(normalizedName));
  }

  function normalizeAdvancedPlayerName(name) {
    return String(name || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function getAdvancedToolFactionCounts() {
    const counts = { human: 0, orc: 0 };
    for (const hero of LIVE_STATE.heroesByName.values()) {
      const faction = normalizeFaction(hero?.faction);
      if (faction === "human" || faction === "orc") counts[faction] += 1;
    }
    return counts;
  }

  function getCurrentGameId() {
    const value = Number.parseInt(new URLSearchParams(window.location.search).get("game") || "1", 10);
    return Number.isFinite(value) ? value : 1;
  }

  function installPlayerListPanel() {
    if (window.__dotaUiPlusPlayerListInstalled) return;
    window.__dotaUiPlusPlayerListInstalled = true;

    injectPlayerListStyles();

    let statsObserver = null;
    const observeStatsPanel = () => {
      const stats = document.getElementById("game-stats");
      if (!(stats instanceof HTMLElement) || stats.dataset.dotaUiPlusPlayerListObserved === "1") return;

      stats.dataset.dotaUiPlusPlayerListObserved = "1";
      if (statsObserver) statsObserver.disconnect();
      statsObserver = new MutationObserver(() => positionPlayerListPanel());
      statsObserver.observe(stats, { childList: true, subtree: true, characterData: true });
    };

    const start = () => {
      if (!document.body) return;
      ensurePlayerListPanel();
      observeStatsPanel();
      renderPlayerList();

      const observer = new MutationObserver(() => {
        observeStatsPanel();
        positionPlayerListPanel();
      });
      observer.observe(document.body, { childList: true });
    };

    window.addEventListener("resize", () => positionPlayerListPanel());

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });
  }

  function injectPlayerListStyles() {
    if (document.getElementById("dota-ui-plus-player-list-style")) return;

    const style = document.createElement("style");
    style.id = "dota-ui-plus-player-list-style";
    style.textContent = `
      #dota-ui-plus-player-list-panel {
        position: fixed;
        top: var(--dota-ui-plus-player-list-top, 92px);
        left: var(--dota-ui-plus-player-list-left, 10px);
        z-index: 999;
        width: min(360px, calc(100vw - 20px));
        max-height: min(560px, calc(100dvh - var(--dota-ui-plus-player-list-top, 92px) - var(--dota-ui-plus-hud-height, ${HUD_LAYOUT.desktopHeight}px) - 12px));
        box-sizing: border-box;
        padding: 6px;
        overflow-y: auto;
        pointer-events: auto;
        color: #e8dcc8;
        font-family: "Friz Quadrata", "Palatino Linotype", serif;
        font-size: 12px;
        background:
          linear-gradient(180deg, rgba(20, 16, 8, 0.28), rgba(5, 5, 4, 0.2));
        border: 1px solid rgba(204, 163, 0, 0);
        border-radius: 4px;
        box-shadow: none;
        scrollbar-width: thin;
        transition: background 0.6s ease-out, border-color 0.6s ease-out, box-shadow 0.6s ease-out;
      }

      #dota-ui-plus-player-list-panel:hover {
        background:
          linear-gradient(180deg, rgba(20, 16, 8, 0.9), rgba(5, 5, 4, 0.82));
        border-color: rgba(204, 163, 0, 0.72);
        box-shadow:
          inset 0 0 0 1px rgba(0, 0, 0, 0.62),
          0 6px 18px rgba(0, 0, 0, 0.62);
      }

      #dota-ui-plus-player-list-panel.dota-ui-plus-empty {
        display: none;
      }

      #dota-ui-plus-player-list-panel::-webkit-scrollbar {
        width: 6px;
      }

      #dota-ui-plus-player-list-panel::-webkit-scrollbar-thumb {
        background: rgba(252, 211, 18, 0.24);
        border-radius: 3px;
      }

      .dota-ui-plus-player-row {
        min-height: 30px;
        display: grid;
        grid-template-columns: 28px 34px minmax(0, 1fr) 56px minmax(88px, auto);
        align-items: center;
        gap: 5px;
        padding: 3px 5px 3px 4px;
        box-sizing: border-box;
        border-left: 2px solid rgba(240, 240, 240, 0.74);
        border-radius: 3px;
        background: rgba(0, 0, 0, 0.28);
        opacity: 0.3;
        transition: opacity 0.6s ease-out;
      }

      #dota-ui-plus-player-list-panel:hover .dota-ui-plus-player-row {
        opacity: 1;
      }

      .dota-ui-plus-player-row + .dota-ui-plus-player-row {
        margin-top: 3px;
      }

      .dota-ui-plus-player-row.logged {
        background: rgba(252, 211, 18, 0.12);
        box-shadow: inset 0 0 0 1px rgba(252, 211, 18, 0.18);
      }

      .dota-ui-plus-player-hero-icon {
        width: 26px;
        height: 26px;
        object-fit: cover;
        border-radius: 3px;
        border: 1px solid rgba(204, 163, 0, 0.72);
        background: rgba(0, 0, 0, 0.5);
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.72);
      }

      .dota-ui-plus-player-level {
        min-width: 30px;
        box-sizing: border-box;
        padding: 2px 4px;
        border: 1px solid rgba(252, 211, 18, 0.46);
        border-radius: 2px;
        background: rgba(0, 0, 0, 0.52);
        color: #fcd312;
        font-size: 11px;
        line-height: 1.1;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }

      .dota-ui-plus-player-name {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: #f0f0f0;
        text-shadow: 0 1px 2px #000;
      }

      .dota-ui-plus-player-name.human {
        color: #66aaff;
      }

      .dota-ui-plus-player-name.orc {
        color: #ff6666;
      }

      .dota-ui-plus-player-stats {
        min-width: 0;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 1px;
        color: rgba(232, 220, 200, 0.78);
        font-family: Arial, sans-serif;
        font-size: 10px;
        line-height: 1.05;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      .dota-ui-plus-player-damage {
        color: #fcd312;
        font-weight: 700;
      }

      .dota-ui-plus-player-kda {
        color: rgba(232, 220, 200, 0.72);
      }

      .dota-ui-plus-player-skills {
        min-width: 0;
        display: flex;
        justify-content: flex-end;
        align-items: center;
        gap: 3px;
        overflow: hidden;
      }

      .dota-ui-plus-player-skill {
        position: relative;
        flex: 0 0 20px;
        width: 20px;
        height: 20px;
      }

      .dota-ui-plus-player-skill img {
        display: block;
        width: 20px;
        height: 20px;
        object-fit: cover;
        border-radius: 2px;
        border: 1px solid rgba(204, 163, 0, 0.62);
        box-sizing: border-box;
        background: rgba(0, 0, 0, 0.5);
      }

      .dota-ui-plus-player-skill-level {
        position: absolute;
        right: -2px;
        bottom: -2px;
        min-width: 10px;
        box-sizing: border-box;
        padding: 0 2px;
        border: 1px solid rgba(90, 74, 42, 0.9);
        border-radius: 2px;
        background: rgba(0, 0, 0, 0.82);
        color: #fcd312;
        font-family: Arial, sans-serif;
        font-size: 8px;
        font-weight: 800;
        line-height: 1.15;
        text-align: center;
      }

      @media (max-width: 600px) {
        #dota-ui-plus-player-list-panel {
          display: none !important;
          width: min(320px, calc(100vw - 12px));
          max-height: min(46dvh, calc(100dvh - var(--dota-ui-plus-player-list-top, 86px) - var(--dota-ui-plus-hud-height, ${HUD_LAYOUT.mobileHeight}px) - 8px));
          padding: 4px;
          font-size: 11px;
        }

        .dota-ui-plus-player-row {
          min-height: 26px;
          grid-template-columns: 24px 30px minmax(0, 1fr) 46px minmax(54px, auto);
          gap: 4px;
          padding: 2px 4px 2px 3px;
        }

        .dota-ui-plus-player-hero-icon {
          width: 22px;
          height: 22px;
        }

        .dota-ui-plus-player-level {
          min-width: 27px;
          padding: 1px 3px;
          font-size: 10px;
        }

        .dota-ui-plus-player-stats {
          font-size: 9px;
        }

        .dota-ui-plus-player-skills {
          gap: 2px;
        }

        .dota-ui-plus-player-skill,
        .dota-ui-plus-player-skill img {
          width: 16px;
          height: 16px;
        }

        .dota-ui-plus-player-skill {
          flex-basis: 16px;
        }

        .dota-ui-plus-player-skill-level {
          font-size: 7px;
        }
      }
    `;

    (document.head || document.documentElement).appendChild(style);
  }

  function ensurePlayerListPanel() {
    if (!document.body) return null;

    let panel = document.getElementById("dota-ui-plus-player-list-panel");
    if (!(panel instanceof HTMLElement)) {
      panel = document.createElement("div");
      panel.id = "dota-ui-plus-player-list-panel";
      panel.setAttribute("aria-label", "Player roster");
      document.body.appendChild(panel);
    } else if (panel.parentElement !== document.body) {
      document.body.appendChild(panel);
    }

    positionPlayerListPanel(panel);
    return panel;
  }

  function positionPlayerListPanel(panel = document.getElementById("dota-ui-plus-player-list-panel")) {
    if (!(panel instanceof HTMLElement)) return;

    const stats = document.getElementById("game-stats");
    if (stats instanceof HTMLElement) {
      const rect = stats.getBoundingClientRect();
      const left = Math.max(6, Math.round(rect.left));
      const top = Math.max(48, Math.round(rect.bottom + 6));
      panel.style.setProperty("--dota-ui-plus-player-list-left", `${left}px`);
      panel.style.setProperty("--dota-ui-plus-player-list-top", `${top}px`);
      return;
    }

    panel.style.setProperty("--dota-ui-plus-player-list-left", isMobileLayout() ? "6px" : "10px");
    panel.style.setProperty("--dota-ui-plus-player-list-top", isMobileLayout() ? "86px" : "92px");
  }

  function schedulePlayerListUpdate() {
    if (playerListUpdateRequested) return;
    playerListUpdateRequested = true;

    requestAnimationFrame(() => {
      playerListUpdateRequested = false;
      renderPlayerList();
    });
  }

  function schedulePlayerListUpdateFromLiveState() {
    const signature = buildPlayerListHeroSignature();
    if (signature === playerListHeroSignature) return;

    playerListHeroSignature = signature;
    schedulePlayerListUpdate();
  }

  function buildPlayerListHeroSignature() {
    return getSortedPlayerListHeroes()
      .map(hero => [
        hero?.name || "",
        normalizeFaction(hero?.faction) || "",
        hero?.heroClass || "",
        hero?.skin || "",
        Math.round(finiteNumber(hero?.level) ?? 0),
        Math.round(finiteNumber(hero?.xp) ?? 0),
        Math.round(finiteNumber(hero?.xpToNext) ?? 0),
        Math.round(getHeroTotalDamage(hero)),
        Math.round(finiteNumber(hero?.kills) ?? 0),
        Math.round(finiteNumber(hero?.deaths) ?? 0),
        Math.round(finiteNumber(hero?.assists) ?? 0),
        getHeroAbilitySignature(hero)
      ].join(":"))
      .join("|");
  }

  function getHeroAbilitySignature(hero) {
    if (!Array.isArray(hero?.abilities)) return "";
    return hero.abilities
      .map(ability => `${canonicalAbilityId(ability?.id || "")}:${Math.round(finiteNumber(ability?.level) ?? 0)}`)
      .sort()
      .join(",");
  }

  function renderPlayerList() {
    const panel = ensurePlayerListPanel();
    if (!(panel instanceof HTMLElement)) return;

    const heroes = getSortedPlayerListHeroes();
    panel.classList.toggle("dota-ui-plus-empty", heroes.length === 0);

    const fragment = document.createDocumentFragment();
    for (const hero of heroes) {
      fragment.appendChild(renderPlayerListRow(hero));
    }
    panel.replaceChildren(fragment);
    positionPlayerListPanel(panel);
  }

  function getSortedPlayerListHeroes() {
    return Array.from(LIVE_STATE.heroesByName.values())
      .filter(hero => hero?.name)
      .sort(comparePlayerListHeroes);
  }

  function comparePlayerListHeroes(left, right) {
    const levelDelta = (finiteNumber(right?.level) ?? 0) - (finiteNumber(left?.level) ?? 0);
    if (levelDelta !== 0) return levelDelta;

    const xpDelta = (finiteNumber(right?.xp) ?? 0) - (finiteNumber(left?.xp) ?? 0);
    if (xpDelta !== 0) return xpDelta;

    const abilityDelta = getHeroAbilityLevelTotal(right) - getHeroAbilityLevelTotal(left);
    if (abilityDelta !== 0) return abilityDelta;

    const damageDelta = getHeroTotalDamage(right) - getHeroTotalDamage(left);
    if (damageDelta !== 0) return damageDelta;

    return String(left?.name || "").localeCompare(String(right?.name || ""));
  }

  function renderPlayerListRow(hero) {
    const row = document.createElement("div");
    row.className = "dota-ui-plus-player-row";
    row.style.borderLeftColor = getEventFactionColor({ heroFaction: hero?.faction });
    if (isLoggedPlayerHero(hero, LIVE_STATE.heroesByName)) row.classList.add("logged");

    row.appendChild(renderPlayerListHeroIcon(hero));
    row.appendChild(renderPlayerListLevel(hero));
    row.appendChild(renderPlayerListName(hero));
    row.appendChild(renderPlayerListStats(hero));
    row.appendChild(renderPlayerListSkills(hero));
    return row;
  }

  function renderPlayerListHeroIcon(hero) {
    const icon = document.createElement("img");
    icon.className = "dota-ui-plus-player-hero-icon";
    icon.decoding = "async";
    icon.draggable = false;
    icon.src = getPlayerListHeroIconSrc(hero);
    icon.alt = titleCaseAbilityId(hero?.heroClass || "Hero");
    icon.title = getPlayerListHeroTitle(hero);
    return icon;
  }

  function getPlayerListHeroIconSrc(hero) {
    return getHeroPortraitIconSrc(hero);
  }

  function getHeroPortraitIconSrc(hero) {
    const skin = normalizeHeroSkinId(hero?.skin);
    const faction = normalizeFaction(hero?.faction);
    const heroClass = typeof hero?.heroClass === "string" && CLASS_SKILLS[hero.heroClass]
      ? hero.heroClass
      : null;

    if (skin === "classic" && faction && CLASSIC_HERO_PORTRAIT_ICONS_BY_FACTION[faction]) {
      return CLASSIC_HERO_PORTRAIT_ICONS_BY_FACTION[faction];
    }

    const skinIcon = getHeroSkinPortraitIconSrc(skin, faction, heroClass);
    if (skinIcon) return skinIcon;

    if (faction && heroClass) return `/assets/icon_${faction}_${heroClass}.jpg`;
    if (heroClass) return `/assets/icon_human_${heroClass}.jpg`;
    return "/favicon.png";
  }

  function getHeroSkinPortraitIconSrc(skin, faction, heroClass) {
    if (!skin) return "";

    const icons = HERO_PORTRAIT_SKIN_ICONS[skin];
    const unitType = getHeroSkinUnitType(faction, heroClass);
    if (unitType && icons?.[unitType]) {
      return icons[unitType];
    }

    if (typeof icons === "string") return icons;
    if (icons && typeof icons === "object") return Object.values(icons).find(Boolean) || "";
    return "";
  }

  function getHeroSkinUnitType(faction, heroClass) {
    return faction && heroClass
      ? HERO_CLASS_UNIT_TYPES_BY_FACTION[faction]?.[heroClass] || ""
      : "";
  }

  function normalizeHeroSkinId(value) {
    return typeof value === "string" && value.trim() ? value.trim() : null;
  }

  function getPlayerListHeroTitle(hero) {
    const heroClass = titleCaseAbilityId(hero?.heroClass || "Hero");
    const skinId = normalizeHeroSkinId(hero?.skin);
    const skin = skinId ? titleCaseAbilityId(skinId) : "";
    return skin ? `${heroClass} - ${skin}` : heroClass;
  }

  function renderPlayerListLevel(hero) {
    const level = Math.max(0, Math.round(finiteNumber(hero?.level) ?? 0));
    const xp = finiteNumber(hero?.xp);
    const xpToNext = finiteNumber(hero?.xpToNext);
    const badge = document.createElement("span");
    badge.className = "dota-ui-plus-player-level";
    badge.textContent = `L${level}`;
    badge.title = xp !== null && xpToNext !== null && xpToNext > 0
      ? `Level ${level} - ${Math.round(xp)}/${Math.round(xpToNext)} XP`
      : `Level ${level}`;
    return badge;
  }

  function renderPlayerListName(hero) {
    const name = document.createElement("span");
    name.className = "dota-ui-plus-player-name";
    const faction = normalizeFaction(hero?.faction);
    if (faction) name.classList.add(faction);
    name.textContent = hero?.name || "Unknown";
    name.title = name.textContent;
    return name;
  }

  function renderPlayerListStats(hero) {
    const damage = Math.max(0, Math.round(getHeroTotalDamage(hero)));
    const kills = Math.max(0, Math.round(finiteNumber(hero?.kills) ?? 0));
    const deaths = Math.max(0, Math.round(finiteNumber(hero?.deaths) ?? 0));
    const assists = Math.max(0, Math.round(finiteNumber(hero?.assists) ?? 0));
    const stats = document.createElement("span");
    stats.className = "dota-ui-plus-player-stats";
    stats.title = `${damage.toLocaleString()} damage - K/D/A ${kills}/${deaths}/${assists}`;

    const damageElement = document.createElement("span");
    damageElement.className = "dota-ui-plus-player-damage";
    damageElement.textContent = formatDamageKilo(damage);
    stats.appendChild(damageElement);

    const kdaElement = document.createElement("span");
    kdaElement.className = "dota-ui-plus-player-kda";
    kdaElement.textContent = `${kills}/${deaths}/${assists}`;
    stats.appendChild(kdaElement);
    return stats;
  }

  function formatDamageKilo(value) {
    const kilo = Math.max(0, finiteNumber(value) ?? 0) / 1000;
    if (kilo === 0) return "0k";
    const digits = kilo < 10 ? 1 : kilo < 100 ? 1 : 0;
    return `${kilo.toFixed(digits).replace(/\.0$/, "")}k`;
  }

  function renderPlayerListSkills(hero) {
    const skills = document.createElement("div");
    skills.className = "dota-ui-plus-player-skills";

    for (const ability of getPlayerListLeveledAbilities(hero)) {
      skills.appendChild(renderPlayerListSkill(hero, ability));
    }

    return skills;
  }

  function getPlayerListLeveledAbilities(hero) {
    const learnedById = buildLearnedAbilityMap(hero?.abilities || []);
    const orderedIds = getAvailableSkillIds(hero).map(canonicalAbilityId);
    const ordered = [];
    const seen = new Set();

    for (const abilityId of orderedIds) {
      if (seen.has(abilityId)) continue;
      const ability = learnedById.get(abilityId);
      if (!ability || (finiteNumber(ability.level) ?? 0) <= 0) continue;

      ordered.push(ability);
      seen.add(abilityId);
    }

    for (const [abilityId, ability] of learnedById.entries()) {
      if (seen.has(abilityId) || (finiteNumber(ability.level) ?? 0) <= 0) continue;
      ordered.push(ability);
    }

    return ordered;
  }

  function renderPlayerListSkill(hero, ability) {
    const canonicalId = canonicalAbilityId(ability?.id || "");
    const displayId = displayAbilityId(canonicalId, hero?.skin);
    const level = Math.max(0, Math.round(finiteNumber(ability?.level) ?? 0));
    const label = getAbilityLabel(displayId);
    const skill = document.createElement("span");
    skill.className = "dota-ui-plus-player-skill";
    skill.title = `${label} Lv${level}`;

    const icon = document.createElement("img");
    icon.decoding = "async";
    icon.draggable = false;
    icon.src = `/assets/ability_icons/${displayId}.jpg`;
    icon.alt = label;
    skill.appendChild(icon);

    const badge = document.createElement("span");
    badge.className = "dota-ui-plus-player-skill-level";
    badge.textContent = String(level);
    skill.appendChild(badge);
    return skill;
  }

  function installRankIconEnhancements() {
    if (window.__dotaUiPlusRankIconsInstalled) return;
    window.__dotaUiPlusRankIconsInstalled = true;

    injectRankIconStyles();

    const start = () => {
      if (!document.body) return;

      scheduleRankIconUpdate();

      const observer = new MutationObserver(mutations => {
        if (mutationListTouchesSelector(mutations, RANK_ICON_MUTATION_SELECTOR)) {
          scheduleRankIconUpdate();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    };

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });
  }

  function installGameOverMobileEnhancements() {
    if (window.__dotaUiPlusGameOverMobileInstalled) return;
    window.__dotaUiPlusGameOverMobileInstalled = true;

    injectGameOverMobileStyles();

    const start = () => {
      if (!document.body) return;

      scheduleGameOverMobileUpdate();

      const observer = new MutationObserver(mutations => {
        if (mutationListTouchesSelector(mutations, GAME_OVER_OVERLAY_MUTATION_SELECTOR)) {
          scheduleGameOverMobileUpdate();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    };

    const mobileQuery = getMobileLayoutMediaQuery();
    const syncLayout = () => scheduleGameOverMobileUpdate();
    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", syncLayout);
    } else if (typeof mobileQuery.addListener === "function") {
      mobileQuery.addListener(syncLayout);
    }
    document.addEventListener("pointerdown", handleGameOverOverlayOutsidePointerDown, true);
    window.addEventListener("resize", syncLayout);
    window.addEventListener("orientationchange", syncLayout);

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });
  }

  function handleGameOverOverlayOutsidePointerDown(event) {
    const overlay = document.getElementById("game-over-overlay");
    if (!(overlay instanceof HTMLElement) || !isGameOverOverlayVisible(overlay)) return;

    const target = event.target;
    const closeButton = target instanceof Element ? target.closest(".go-close") : null;
    if (closeButton instanceof HTMLElement && overlay.contains(closeButton)) {
      event.preventDefault();
      event.stopPropagation();
      closeGameOverOverlay();
      return;
    }

    if (target instanceof Node && overlay.contains(target) && target !== overlay) return;

    event.preventDefault();
    event.stopPropagation();
    closeGameOverOverlay();
  }

  function isGameOverOverlayVisible(overlay) {
    if (!(overlay instanceof HTMLElement)) return false;
    const style = getComputedStyle(overlay);
    return overlay.classList.contains("visible") ||
      (style.display !== "none" && style.visibility !== "hidden" && Number.parseFloat(style.opacity || "1") > 0);
  }

  function injectRankIconStyles() {
    if (document.getElementById("dota-ui-plus-rank-icon-style")) return;

    const style = document.createElement("style");
    style.id = "dota-ui-plus-rank-icon-style";
    style.textContent = `
      .dota-ui-plus-rank-icon {
        display: inline-block !important;
        width: 24px !important;
        height: 24px !important;
        margin: 0 5px 0 0 !important;
        vertical-align: middle !important;
        object-fit: contain !important;
        border: 0 !important;
        border-radius: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.75)) !important;
        image-rendering: auto !important;
        pointer-events: none !important;
      }

      #scoreboard-panel td .dota-ui-plus-rank-icon {
        flex: 0 0 24px;
      }

      #bottom-hud #hud-hero-name .dota-ui-plus-rank-icon {
        width: 24px !important;
        height: 24px !important;
        margin-right: 5px !important;
      }

      #game-over-overlay .dota-ui-plus-rank-icon {
        width: 32px !important;
        height: 32px !important;
        margin-right: 8px !important;
      }

      #game-over-overlay .go-mvp-name .dota-ui-plus-rank-icon {
        width: 34px !important;
        height: 34px !important;
      }

      @media (max-width: 600px) {
        #bottom-hud #hud-hero-name .dota-ui-plus-rank-icon {
          width: 14px !important;
          height: 14px !important;
          margin-right: 3px !important;
        }

        #scoreboard-panel td .dota-ui-plus-rank-icon {
          width: 20px !important;
          height: 20px !important;
          margin-right: 4px !important;
        }
      }
    `;

    (document.head || document.documentElement).appendChild(style);
  }

  function injectGameOverMobileStyles() {
    if (document.getElementById("dota-ui-plus-game-over-mobile-style")) return;

    const style = document.createElement("style");
    style.id = "dota-ui-plus-game-over-mobile-style";
    style.textContent = `
      /* Compact form of the logged player's MMR box once it is moved from the
         bottom of the overlay to directly under the player name. */
      #game-over-overlay .go-mmr.dota-ui-plus-go-mmr-under-name {
        position: static !important;
        inset: auto !important;
        margin: 4px 0 0 !important;
        padding: 4px 16px !important;
        width: auto !important;
        min-width: min(260px, 100%) !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
        align-self: center !important;
        transform: none !important;
      }

      #game-over-overlay .dota-ui-plus-go-mmr-under-name .go-mmr-delta {
        font-size: 18px !important;
      }

      #game-over-overlay .dota-ui-plus-go-mmr-under-name .go-mmr-total {
        margin-top: 1px !important;
      }

      #game-over-overlay {
        z-index: 2600 !important;
        pointer-events: auto !important;
      }

      @media (max-width: 600px), (max-height: 600px) and (pointer: coarse) {
        #game-over-overlay {
          z-index: 2600 !important;
          position: relative !important;
          flex-direction: column !important;
          align-items: center !important;
          width: min(94vw, 520px) !important;
          max-width: calc(100vw - 16px) !important;
          max-height: calc(100vh - 16px) !important;
          max-height: calc(100dvh - 16px) !important;
          box-sizing: border-box !important;
          padding: 18px 12px 16px !important;
          gap: 8px !important;
          overflow-y: auto !important;
          overscroll-behavior: contain !important;
        }

        #game-over-overlay.visible {
          display: flex !important;
        }

        #game-over-overlay .go-title { order: 1 !important; }
        #game-over-overlay .go-subtitle { order: 2 !important; }
        #game-over-overlay .dota-ui-plus-go-result-line { order: 3 !important; }
        #game-over-overlay .go-mmr.dota-ui-plus-go-mmr-under-name { order: 4 !important; }
        #game-over-overlay .go-mvps { order: 5 !important; }
        #game-over-overlay .go-close { order: 6 !important; }

        #game-over-overlay .go-title {
          max-width: calc(100% - 56px) !important;
          font-size: clamp(30px, 9vw, 42px) !important;
          letter-spacing: 0 !important;
          line-height: 1.05 !important;
          text-align: center !important;
          white-space: nowrap !important;
        }

        #game-over-overlay .go-subtitle {
          font-size: 14px !important;
          line-height: 1.2 !important;
        }

        #game-over-overlay > div:not([class]):not([id]) {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 5px !important;
          max-width: 100% !important;
          min-width: 0 !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          white-space: nowrap !important;
          font-size: 14px !important;
          line-height: 1.15 !important;
        }

        #game-over-overlay .dota-ui-plus-go-result-line {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 5px !important;
          max-width: 100% !important;
          min-width: 0 !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          white-space: nowrap !important;
          font-size: 14px !important;
          line-height: 1.15 !important;
        }

        #game-over-overlay .go-mmr.dota-ui-plus-go-mmr-under-name {
          max-width: 100% !important;
          box-sizing: border-box !important;
        }

        #game-over-overlay .go-mvps {
          display: grid !important;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
          align-items: stretch !important;
          justify-content: stretch !important;
          gap: 8px !important;
          width: 100% !important;
          margin-top: 4px !important;
        }

        #game-over-overlay .go-mvp-card {
          width: 100% !important;
          min-width: 0 !important;
          max-width: none !important;
          box-sizing: border-box !important;
          padding: 8px !important;
          transform: none !important;
        }

        #game-over-overlay .go-mvp-card.human {
          grid-column: 1 !important;
        }

        #game-over-overlay .go-mvp-card.orc {
          grid-column: 2 !important;
        }

        #game-over-overlay .go-mvp-card.winner {
          min-width: 0 !important;
          padding: 9px 8px !important;
          border-width: 2px !important;
          transform: none !important;
        }

        #game-over-overlay .go-mvp-label {
          margin-bottom: 4px !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          white-space: nowrap !important;
          font-size: 10px !important;
          letter-spacing: 0.6px !important;
          line-height: 1.15 !important;
        }

        #game-over-overlay .go-mvp-card.winner .go-mvp-label {
          font-size: 11px !important;
        }

        #game-over-overlay .go-mvp-name {
          min-width: 0 !important;
          margin-bottom: 4px !important;
          gap: 5px !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          white-space: nowrap !important;
          font-size: 13px !important;
          line-height: 1.1 !important;
        }

        #game-over-overlay .go-mvp-card.winner .go-mvp-name {
          font-size: 14px !important;
        }

        #game-over-overlay .go-mvp-name .dota-ui-plus-rank-icon {
          width: 24px !important;
          height: 24px !important;
          flex: 0 0 24px !important;
          margin-right: 4px !important;
        }

        #game-over-overlay .go-mvp-card.winner .go-mvp-name .dota-ui-plus-rank-icon {
          width: 26px !important;
          height: 26px !important;
          flex-basis: 26px !important;
        }

        #game-over-overlay .go-mvp-stats {
          font-size: 11px !important;
          line-height: 1.25 !important;
          display: flex !important;
          flex-direction: column !important;
          gap: 1px !important;
          white-space: normal !important;
        }

        #game-over-overlay .go-mvp-card.winner .go-mvp-stats {
          font-size: 12px !important;
        }

        #game-over-overlay .dota-ui-plus-go-stat-row {
          display: block !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          white-space: nowrap !important;
        }

        #game-over-overlay .dota-ui-plus-go-damage {
          font-size: 10px !important;
          opacity: 0.9 !important;
        }

        #game-over-overlay .go-mvp-card.winner .dota-ui-plus-go-damage {
          font-size: 11px !important;
        }

        #game-over-overlay .go-mvp-class {
          margin-top: 3px !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          white-space: nowrap !important;
          font-size: 10px !important;
          line-height: 1.2 !important;
        }

        #game-over-overlay .go-mvp-card.winner .go-mvp-class {
          font-size: 11px !important;
        }

        #game-over-overlay .go-mvp-build {
          gap: 2px !important;
          margin-top: 5px !important;
        }

        #game-over-overlay .go-mvp-chip {
          width: 20px !important;
          height: 20px !important;
        }

        #game-over-overlay .go-mvp-chip b {
          font-size: 9px !important;
        }

        #game-over-overlay .go-mvp-mmr-line {
          margin-top: 4px !important;
          font-size: 10px !important;
          line-height: 1.15 !important;
          white-space: nowrap !important;
        }

        #game-over-overlay .go-mvp-card.winner .go-mvp-mmr-line {
          font-size: 11px !important;
        }

        #game-over-overlay .go-close {
          position: absolute !important;
          top: 8px !important;
          right: 8px !important;
          z-index: 3 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          width: 34px !important;
          height: 34px !important;
          min-width: 34px !important;
          min-height: 34px !important;
          margin: 0 !important;
          padding: 0 !important;
          border-radius: 999px !important;
          font-size: 0 !important;
          line-height: 1 !important;
          opacity: 1 !important;
          visibility: visible !important;
          pointer-events: auto !important;
        }

        #game-over-overlay .go-close::before {
          content: "X";
          font-size: 20px !important;
          line-height: 1 !important;
        }
      }

      @media (max-height: 600px) and (orientation: landscape) {
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay {
          z-index: 2600 !important;
          width: min(96vw, 740px) !important;
          max-width: calc(100vw - 8px) !important;
          max-height: calc(100vh - 8px) !important;
          max-height: calc(100dvh - 8px) !important;
          padding: 7px 9px !important;
          gap: 4px !important;
          overflow-y: auto !important;
          overscroll-behavior: contain !important;
          scrollbar-width: thin;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-title,
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-subtitle,
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .dota-ui-plus-go-result-line,
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mmr.dota-ui-plus-go-mmr-under-name,
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvps,
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-close {
          flex: 0 0 auto !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-title {
          font-size: clamp(20px, 7dvh, 28px) !important;
          line-height: 0.98 !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-subtitle {
          font-size: 11px !important;
          line-height: 1.05 !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay > div:not([class]):not([id]),
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .dota-ui-plus-go-result-line {
          font-size: 12px !important;
          line-height: 1.1 !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mmr.dota-ui-plus-go-mmr-under-name {
          margin: 2px 0 1px !important;
          padding: 3px 10px !important;
          min-width: min(220px, 100%) !important;
          max-width: min(300px, 100%) !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .dota-ui-plus-go-mmr-under-name .go-mmr-delta {
          font-size: 14px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .dota-ui-plus-go-mmr-under-name .go-mmr-total {
          font-size: 10px !important;
          line-height: 1.1 !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvps {
          gap: 6px !important;
          margin-top: 1px !important;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card {
          padding: 6px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner {
          padding: 6px !important;
          border-width: 2px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-label {
          margin-bottom: 2px !important;
          font-size: 9px !important;
          line-height: 1.05 !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .go-mvp-label {
          font-size: 10px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-name {
          margin-bottom: 2px !important;
          gap: 4px !important;
          font-size: 12px !important;
          line-height: 1.05 !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .go-mvp-name {
          font-size: 13px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-name .dota-ui-plus-rank-icon {
          width: 20px !important;
          height: 20px !important;
          flex-basis: 20px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .go-mvp-name .dota-ui-plus-rank-icon {
          width: 22px !important;
          height: 22px !important;
          flex-basis: 22px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-stats {
          font-size: 10px !important;
          line-height: 1.12 !important;
          gap: 0 !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .go-mvp-stats {
          font-size: 10px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .dota-ui-plus-go-damage {
          font-size: 9px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .dota-ui-plus-go-damage {
          font-size: 9px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-class {
          margin-top: 2px !important;
          font-size: 9px !important;
          line-height: 1.08 !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .go-mvp-class {
          font-size: 9px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-build {
          gap: 2px !important;
          margin-top: 3px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-chip {
          width: 17px !important;
          height: 17px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-chip b {
          font-size: 8px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-mmr-line {
          margin-top: 3px !important;
          font-size: 9px !important;
          line-height: 1.05 !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .go-mvp-mmr-line {
          font-size: 9px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-close {
          top: 5px !important;
          right: 5px !important;
          width: 28px !important;
          height: 28px !important;
          min-width: 28px !important;
          min-height: 28px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-close::before {
          font-size: 17px !important;
        }
      }

      @media (max-height: 430px) and (orientation: landscape) {
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay {
          width: min(98vw, 780px) !important;
          max-width: calc(100vw - 6px) !important;
          max-height: calc(100dvh - 6px) !important;
          padding: 5px 7px !important;
          gap: 3px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-title {
          font-size: clamp(18px, 6.4dvh, 24px) !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-subtitle,
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay > div:not([class]):not([id]),
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .dota-ui-plus-go-result-line {
          font-size: 10px !important;
          line-height: 1 !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mmr.dota-ui-plus-go-mmr-under-name {
          margin: 1px 0 !important;
          padding: 2px 8px !important;
          min-width: min(190px, 100%) !important;
          max-width: min(260px, 100%) !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .dota-ui-plus-go-mmr-under-name .go-mmr-delta {
          font-size: 12px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .dota-ui-plus-go-mmr-under-name .go-mmr-total {
          font-size: 9px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvps {
          gap: 5px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card,
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner {
          padding: 5px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-label {
          margin-bottom: 1px !important;
          font-size: 8px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .go-mvp-label {
          font-size: 9px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-name {
          margin-bottom: 1px !important;
          font-size: 11px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .go-mvp-name {
          font-size: 12px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-name .dota-ui-plus-rank-icon,
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .go-mvp-name .dota-ui-plus-rank-icon {
          width: 18px !important;
          height: 18px !important;
          flex-basis: 18px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-stats,
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .go-mvp-stats {
          font-size: 9px !important;
          line-height: 1.05 !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-build {
          margin-top: 2px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-chip {
          width: 15px !important;
          height: 15px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-mmr-line,
        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-mvp-card.winner .go-mvp-mmr-line {
          margin-top: 2px !important;
          font-size: 8px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-close {
          top: 4px !important;
          right: 4px !important;
          width: 24px !important;
          height: 24px !important;
          min-width: 24px !important;
          min-height: 24px !important;
        }

        html[data-dota-ui-plus-mobile-clean="1"] #game-over-overlay .go-close::before {
          font-size: 15px !important;
        }
      }
    `;

    (document.head || document.documentElement).appendChild(style);
  }

  function scheduleRankIconUpdate() {
    if (rankIconUpdateRequested) return;
    rankIconUpdateRequested = true;

    requestAnimationFrame(() => {
      rankIconUpdateRequested = false;
      updateRankIcons();
    });
  }

  function scheduleGameOverMobileUpdate() {
    if (gameOverMobileUpdateRequested) return;
    gameOverMobileUpdateRequested = true;

    requestAnimationFrame(() => {
      gameOverMobileUpdateRequested = false;
      patchGameOverMobileOverlay();
      repositionGameOverPlayerMmr();
    });
  }

  function repositionGameOverPlayerMmr() {
    const overlay = document.getElementById("game-over-overlay");
    if (!(overlay instanceof HTMLElement)) return;

    const mmr = overlay.querySelector(".go-mmr");
    if (!(mmr instanceof HTMLElement)) return;

    const playerName = localStorage.getItem("dota_player_name");
    if (!playerName) return;

    // The game renders the logged player's result as an unclassed div near the
    // subtitle; match exact names and result text like "DEFEAT by <name>". The
    // game's late "Calculating MMR..." -> resolved update finds .go-mmr via
    // querySelector, so it keeps working after the move.
    const normalizedPlayerName = normalizeWhitespace(playerName).toLowerCase();
    const nameLine = Array.from(overlay.children).find(child => {
      if (!(child instanceof HTMLDivElement)) return false;
      if (child.id || child.classList.contains("go-mmr") || child.classList.contains("go-mvps")) return false;

      const text = normalizeWhitespace(child.textContent).toLowerCase();
      return text === normalizedPlayerName || text.includes(normalizedPlayerName);
    });
    if (!(nameLine instanceof HTMLElement)) return;

    nameLine.classList.add("dota-ui-plus-go-result-line");
    mmr.classList.add("dota-ui-plus-go-mmr-under-name");
    if (nameLine.nextElementSibling !== mmr) nameLine.after(mmr);
  }

  function scheduleRankIconUpdateFromLiveState() {
    const signature = buildRankIconHeroSignature();
    if (signature === rankIconHeroSignature) return;

    rankIconHeroSignature = signature;
    scheduleRankIconUpdate();
  }

  function buildRankIconHeroSignature() {
    return Array.from(LIVE_STATE.heroesByName.values())
      .map(hero => [
        hero?.name || "",
        roundedNumberSignature(hero?.level),
        roundedNumberSignature(hero?.mmr),
        roundedNumberSignature(hero?.rankedWins),
        roundedNumberSignature(hero?.rankedLosses)
      ].join(":"))
      .sort()
      .join("|");
  }

  function updateRankIcons() {
    patchScoreboardRankIcons();
    patchHudHeroRankIcon();
    patchGameOverRankIcons();
  }

  function patchScoreboardRankIcons() {
    const panel = document.getElementById("scoreboard-panel");
    if (!(panel instanceof HTMLElement)) return;

    panel.querySelectorAll("tr[data-hero]").forEach(row => {
      if (!(row instanceof HTMLElement)) return;
      const hero = getHeroByRenderedName(row.dataset.hero);
      const nameCell = row.querySelector("td");
      applyRankIconToNameContainer(nameCell, hero);
    });
  }

  function patchHudHeroRankIcon() {
    const nameElement = document.getElementById("hud-hero-name");
    if (!(nameElement instanceof HTMLElement)) return;

    const hero = resolveSelectedHudHero() || getHeroByRenderedName(nameElement.textContent);
    bindPlayerTooltip(nameElement, () => resolveSelectedHudHero() || getHeroByRenderedName(nameElement.textContent) || hero);

    if (nameElement.closest("#bottom-hud")) {
      removeDirectSocialProfileImages(nameElement);
      return;
    }

    applyRankIconToNameContainer(nameElement, hero);
  }

  function patchGameOverRankIcons() {
    const overlay = document.getElementById("game-over-overlay");
    if (!(overlay instanceof HTMLElement)) return;

    overlay.querySelectorAll(".go-mvp-name").forEach(nameElement => {
      if (!(nameElement instanceof HTMLElement)) return;
      applyRankIconToNameContainer(nameElement, getHeroByRenderedName(nameElement.textContent));
    });

    Array.from(overlay.children).forEach(child => {
      if (!(child instanceof HTMLElement)) return;
      if (child.className || child.id) return;
      applyRankIconToNameContainer(child, getHeroByRenderedName(child.textContent));
    });
  }

  function patchGameOverMobileOverlay() {
    const overlay = document.getElementById("game-over-overlay");
    if (!(overlay instanceof HTMLElement) || !isMobileLayout()) return;

    patchGameOverMobileDirectRows(overlay);

    overlay.querySelectorAll(".go-mvp-stats").forEach(statsElement => {
      if (!(statsElement instanceof HTMLElement)) return;

      const statValues = Array.from(statsElement.querySelectorAll("b"))
        .map(element => element.textContent?.trim() || "")
        .filter(Boolean);
      const kdaText = statValues[0];
      const damageText = statValues[1];
      const signature = `${kdaText}|${damageText}`;
      if (!kdaText || !damageText || statsElement.dataset.dotaUiPlusStackedStats === signature) return;

      const kdaRow = document.createElement("span");
      kdaRow.className = "dota-ui-plus-go-stat-row dota-ui-plus-go-kda";
      const kdaStrong = document.createElement("b");
      kdaStrong.textContent = kdaText;
      kdaRow.append(kdaStrong, document.createTextNode(" KDA"));

      const damageRow = document.createElement("span");
      damageRow.className = "dota-ui-plus-go-stat-row dota-ui-plus-go-damage";
      const damageStrong = document.createElement("b");
      damageStrong.textContent = damageText;
      damageRow.append(damageStrong, document.createTextNode(" dmg"));

      statsElement.replaceChildren(kdaRow, damageRow);
      statsElement.dataset.dotaUiPlusStackedStats = signature;
    });
  }

  function patchGameOverMobileDirectRows(overlay) {
    const playerName = normalizeWhitespace(localStorage.getItem("dota_player_name") || "").toLowerCase();
    if (!playerName) return;

    Array.from(overlay.children).forEach(child => {
      if (!(child instanceof HTMLElement) || child.id || child.className) return;

      const text = normalizeWhitespace(child.textContent).toLowerCase();
      if (text && text.includes(playerName)) child.classList.add("dota-ui-plus-go-result-line");
    });
  }

  function applyRankIconToNameContainer(container, hero) {
    if (!(container instanceof HTMLElement) || !hero) return;

    removeDirectSocialProfileImages(container);

    const tier = getMmrRankTier(hero.mmr);
    const signature = `${hero.name || ""}|${tier.key}|${finiteNumber(hero.mmr) ?? 1200}`;
    let icon = Array.from(container.children)
      .find(child => child instanceof HTMLImageElement && child.classList.contains("dota-ui-plus-rank-icon"));

    if (!(icon instanceof HTMLImageElement)) {
      icon = document.createElement("img");
      icon.className = "dota-ui-plus-rank-icon";
      icon.decoding = "async";
      icon.draggable = false;
    }

    if (icon.dataset.dotaUiPlusRankSignature !== signature) {
      icon.dataset.dotaUiPlusRankSignature = signature;
      icon.dataset.rankTier = tier.key;
      icon.src = getRankIconSrc(tier);
      icon.alt = tier.label;
      icon.title = `${hero.name ? `${hero.name} - ` : ""}${tier.label} (${Math.round(finiteNumber(hero.mmr) ?? 1200)} MMR)`;
    }

    if (icon.parentElement !== container || icon !== container.firstElementChild) {
      container.insertBefore(icon, container.firstChild);
    }
  }

  function removeDirectSocialProfileImages(container) {
    Array.from(container.children).forEach(child => {
      if (child.classList?.contains("dota-ui-plus-rank-icon")) return;

      if (child instanceof HTMLImageElement) {
        child.remove();
        return;
      }

      if (child instanceof HTMLAnchorElement && child.textContent.trim() === "") {
        const directImages = Array.from(child.children).filter(grandchild => grandchild instanceof HTMLImageElement);
        if (directImages.length > 0) child.remove();
      }
    });
  }

  function getHeroByRenderedName(name) {
    const cleanedName = normalizeRenderedHeroName(name);
    if (!cleanedName) return null;

    const direct = LIVE_STATE.heroesByName.get(cleanedName);
    if (direct) return direct;

    return Array.from(LIVE_STATE.heroesByName.values())
      .sort((left, right) => right.name.length - left.name.length)
      .find(hero => cleanedName === hero.name || cleanedName.includes(hero.name)) || null;
  }

  function normalizeRenderedHeroName(name) {
    return String(name || "")
      .replace(/\u{1FA99}/gu, "")
      .replace(/\u{1F916}/gu, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getMmrRankTier(mmr) {
    const value = Math.floor(finiteNumber(mmr) ?? MMR_RANK_BASE);
    const rankNumber = value >= MMR_RANK_BASE
      ? Math.floor((value - MMR_RANK_BASE) / MMR_RANK_STEP) + 1
      : -Math.floor((MMR_RANK_BASE - 1 - value) / MMR_RANK_STEP) - 1;
    const lower = rankNumber > 0
      ? MMR_RANK_BASE + ((rankNumber - 1) * MMR_RANK_STEP)
      : MMR_RANK_BASE + (rankNumber * MMR_RANK_STEP);
    const upper = lower + MMR_RANK_STEP - 1;
    const displayRankNumber = rankNumber > 0 ? rankNumber + 1 : rankNumber;
    const numeral = `${displayRankNumber < 0 ? "-" : ""}${toRomanNumeral(Math.abs(displayRankNumber))}`;

    return {
      ...getMmrRankStyle(rankNumber),
      key: rankNumber < 0 ? `rank-neg-${Math.abs(rankNumber)}` : `rank-${rankNumber}`,
      label: `Rank ${numeral} - ${lower}-${upper} MMR`,
      numeral,
      rankNumber,
      displayRankNumber
    };
  }

  function getRankIconSrc(tier) {
    const existing = rankIconSrcByTier.get(tier.key);
    if (existing) return existing;

    const src = renderRankIconPng(tier) || svgDataUri(renderRankIconSvg(tier));
    rankIconSrcByTier.set(tier.key, src);
    return src;
  }

  function getMmrRankStyle(rankNumber) {
    if (rankNumber < 0) {
      return MMR_RANK_NEGATIVE_STYLES[Math.min(Math.abs(rankNumber), MMR_RANK_NEGATIVE_STYLES.length) - 1];
    }

    return MMR_RANK_POSITIVE_STYLES[Math.min(rankNumber, MMR_RANK_POSITIVE_STYLES.length) - 1];
  }

  function renderRankIconPng(tier) {
    if (typeof document === "undefined") return null;

    try {
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;

      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      const [lowColor, midColor, highColor] = tier.colors;

      ctx.clearRect(0, 0, 64, 64);

      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.72)";
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 3;
      const rimGradient = ctx.createLinearGradient(6, 9, 58, 55);
      rimGradient.addColorStop(0, "#fff4bd");
      rimGradient.addColorStop(0.2, tier.rim);
      rimGradient.addColorStop(0.62, midColor);
      rimGradient.addColorStop(1, lowColor);
      ctx.fillStyle = rimGradient;
      drawRankPlate(ctx);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.46)";
      drawRankPlate(ctx);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.shadowColor = tier.shadow;
      ctx.shadowBlur = 7;
      const faceGradient = ctx.createLinearGradient(11, 14, 53, 51);
      faceGradient.addColorStop(0, highColor);
      faceGradient.addColorStop(0.48, midColor);
      faceGradient.addColorStop(1, lowColor);
      ctx.fillStyle = faceGradient;
      drawRankPlateInset(ctx);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = "rgba(5, 6, 9, 0.78)";
      drawRankPlateInset(ctx);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      drawRankPlateInset(ctx);
      ctx.clip();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(12, 18);
      ctx.lineTo(49, 13);
      ctx.lineTo(39, 29);
      ctx.lineTo(10, 34);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.moveTo(18, 48);
      ctx.lineTo(56, 38);
      ctx.lineTo(56, 53);
      ctx.lineTo(14, 55);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = tier.accent;
      ctx.globalAlpha = 0.58;
      ctx.beginPath();
      ctx.moveTo(15, 49);
      ctx.lineTo(49, 49);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      const fontSize = fitRankFontSize(ctx, tier.numeral);
      ctx.font = rankFont(fontSize);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      ctx.shadowBlur = 2;
      ctx.shadowOffsetY = 1;
      ctx.lineWidth = Math.max(3, fontSize * 0.13);
      ctx.strokeStyle = "rgba(0, 0, 0, 0.78)";
      ctx.fillStyle = tier.accent;
      ctx.strokeText(tier.numeral, 32, 32.5);
      ctx.fillText(tier.numeral, 32, 32.5);
      ctx.shadowColor = "transparent";
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
      ctx.strokeText(tier.numeral, 32, 32.5);
      ctx.restore();

      return canvas.toDataURL("image/png");
    } catch {
      return null;
    }
  }

  function renderRankIconSvg(tier) {
    const [lowColor, midColor, highColor] = tier.colors;
    const label = escapeHtml(tier.label);
    const numeral = escapeHtml(tier.numeral);
    const fontSize = rankFontSize(tier.numeral);
    const platePath = "M8 18 16 9H48L56 18V46L48 55H16L8 46Z";
    const insetPath = "M13 20 18 14H46L51 20V44L46 50H18L13 44Z";

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${label}">
      <title>${label}</title>
      <defs>
        <filter id="rank-shadow-${tier.key}" x="-16%" y="-16%" width="132%" height="136%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.6" flood-color="#000000" flood-opacity="0.72"/>
        </filter>
        <linearGradient id="rank-rim-${tier.key}" x1="6" y1="9" x2="58" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#fff4bd"/>
          <stop offset="0.2" stop-color="${tier.rim}"/>
          <stop offset="0.62" stop-color="${midColor}"/>
          <stop offset="1" stop-color="${lowColor}"/>
        </linearGradient>
        <linearGradient id="rank-face-${tier.key}" x1="11" y1="14" x2="53" y2="51" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="${highColor}"/>
          <stop offset="0.48" stop-color="${midColor}"/>
          <stop offset="1" stop-color="${lowColor}"/>
        </linearGradient>
      </defs>
      <path d="${platePath}" fill="url(#rank-rim-${tier.key})" filter="url(#rank-shadow-${tier.key})" stroke="#ffffff" stroke-opacity="0.46" stroke-width="2.4"/>
      <path d="${insetPath}" fill="url(#rank-face-${tier.key})" stroke="#050609" stroke-opacity="0.78" stroke-width="1.7"/>
      <path d="M12 18 49 13 39 29 10 34Z" fill="#ffffff" opacity="0.28"/>
      <path d="M18 48 56 38 56 53 14 55Z" fill="#000000" opacity="0.2"/>
      <path d="M15 49H49" fill="none" stroke="${tier.accent}" stroke-opacity="0.58" stroke-width="1.4"/>
      <text x="32" y="33" dominant-baseline="central" fill="${tier.accent}" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}" font-weight="900" text-anchor="middle" stroke="#000000" stroke-opacity="0.78" stroke-width="${Math.max(3, fontSize * 0.13)}" paint-order="stroke">${numeral}</text>
      <text x="32" y="33" dominant-baseline="central" fill="${tier.accent}" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}" font-weight="900" text-anchor="middle" stroke="#ffffff" stroke-opacity="0.42" stroke-width="1" paint-order="stroke">${numeral}</text>
    </svg>`;
  }

  function drawRankPlate(ctx) {
    ctx.beginPath();
    ctx.moveTo(8, 18);
    ctx.lineTo(16, 9);
    ctx.lineTo(48, 9);
    ctx.lineTo(56, 18);
    ctx.lineTo(56, 46);
    ctx.lineTo(48, 55);
    ctx.lineTo(16, 55);
    ctx.lineTo(8, 46);
    ctx.closePath();
  }

  function drawRankPlateInset(ctx) {
    ctx.beginPath();
    ctx.moveTo(13, 20);
    ctx.lineTo(18, 14);
    ctx.lineTo(46, 14);
    ctx.lineTo(51, 20);
    ctx.lineTo(51, 44);
    ctx.lineTo(46, 50);
    ctx.lineTo(18, 50);
    ctx.lineTo(13, 44);
    ctx.closePath();
  }

  function fitRankFontSize(ctx, numeral) {
    for (let size = 42; size >= 18; size -= 1) {
      ctx.font = rankFont(size);
      if (ctx.measureText(numeral).width <= 53) return size;
    }

    return 18;
  }

  function rankFontSize(numeral) {
    const length = numeral.length;
    if (length <= 1) return 42;
    if (length === 2) return 38;
    if (length === 3) return 32;
    if (length === 4) return 27;
    if (length === 5) return 23;
    return 20;
  }

  function rankFont(size) {
    return `900 ${size}px Georgia, 'Times New Roman', serif`;
  }

  function toRomanNumeral(value) {
    const entries = [
      [1000, "M"],
      [900, "CM"],
      [500, "D"],
      [400, "CD"],
      [100, "C"],
      [90, "XC"],
      [50, "L"],
      [40, "XL"],
      [10, "X"],
      [9, "IX"],
      [5, "V"],
      [4, "IV"],
      [1, "I"]
    ];
    let remaining = Math.max(1, Math.floor(value));
    let numeral = "";

    for (const [amount, letters] of entries) {
      while (remaining >= amount) {
        numeral += letters;
        remaining -= amount;
      }
    }

    return numeral;
  }

  function svgDataUri(svg) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function scheduleClassicHudUpdate() {
    if (classicHudUpdateRequested) return;
    classicHudUpdateRequested = true;

    requestAnimationFrame(() => {
      classicHudUpdateRequested = false;
      updateClassicHud();
    });
  }

  function scheduleClassicHudUpdateFromLiveState() {
    const now = Date.now();
    const elapsed = now - lastLiveHudUpdateAt;
    if (elapsed >= LIVE_HUD_UPDATE_MIN_INTERVAL_MS) {
      lastLiveHudUpdateAt = now;
      scheduleClassicHudUpdate();
      return;
    }

    if (liveHudUpdateTimer !== null) return;
    liveHudUpdateTimer = window.setTimeout(() => {
      liveHudUpdateTimer = null;
      lastLiveHudUpdateAt = Date.now();
      scheduleClassicHudUpdate();
    }, LIVE_HUD_UPDATE_MIN_INTERVAL_MS - elapsed);
  }

  function updateClassicHud() {
    ensureBottomHudAnchored();
    const hudPanel = ensureClassicHudPanel();

    const abilities = document.getElementById("hud-abilities");
    const panel = ensureClassicSkillPanel(abilities);
    if (!panel) return;

    const row = panel.querySelector("#dota-ui-plus-class-skills");
    if (!(row instanceof HTMLElement)) return;
    ensureSkillRowHandlers(row);

    const hero = resolveSelectedHudHero();
    syncClassicHudPlayerSummary(hudPanel, hero);
    const switcher = ensureMoveSwitcherInHud(hudPanel);
    syncMoveSwitcherState(switcher, resolveMoveSwitcherHero(hero));
    syncMobileCommandControls();

    const skillIds = getAvailableSkillIds(hero);
    const learnedById = buildLearnedAbilityMap(hero?.abilities || inferHudAbilities());
    const levelableById = getLevelableAbilitySet(hero);
    const learnedSignature = Array.from(learnedById.entries())
      .map(([id, ability]) => `${id}:${ability.level}`)
      .sort()
      .join(",");
    const levelableSignature = Array.from(levelableById)
      .sort()
      .join(",");
    const signature = `${hero?.heroClass || ""}|${hero?.skin || ""}|${hero?.equippedItem || ""}|${skillIds.join(",")}|${learnedSignature}|${levelableSignature}|skill-info:${LIVE_SKILL_INFO.version}`;

    if (row.dataset.dotaUiPlusSignature === signature) {
      syncClassSkillCooldowns(row, learnedById);
      syncAbilityChoiceHotkeyHints();
      syncMobileAbilityControls();
      return;
    }
    row.dataset.dotaUiPlusSignature = signature;
    const levelableHotkeysById = getLevelableHotkeyMap(skillIds, levelableById);
    row.innerHTML = skillIds
      .map(id => renderClassSkillIcon(id, hero, learnedById, levelableById, levelableHotkeysById))
      .join("");
    syncClassSkillCooldowns(row, learnedById);
    syncAbilityChoiceHotkeyHints();
    syncMobileAbilityControls();
  }

  function ensureBottomHudAnchored() {
    const hud = document.getElementById("bottom-hud");
    if (!(hud instanceof HTMLElement) || !document.body || hud.parentElement === document.body) return;
    document.body.appendChild(hud);
  }

  function ensureClassicHudPanel() {
    const hud = document.getElementById("bottom-hud");
    if (!(hud instanceof HTMLElement)) return null;

    let panel = document.getElementById("dota-ui-plus-hud-panel");
    if (!(panel instanceof HTMLElement)) {
      panel = document.createElement("div");
      panel.id = "dota-ui-plus-hud-panel";
      hud.appendChild(panel);
    } else if (panel.parentElement !== hud) {
      hud.appendChild(panel);
    }

    const hero = document.getElementById("hud-hero");
    const noHero = document.getElementById("hud-no-hero");
    const switcher = document.getElementById("move-switcher");

    if (switcher instanceof HTMLElement && switcher.parentElement !== panel) {
      panel.appendChild(switcher);
    }

    if (hero instanceof HTMLElement && hero.parentElement !== panel) {
      panel.appendChild(hero);
    }

    if (noHero instanceof HTMLElement && noHero.parentElement !== panel) {
      panel.appendChild(noHero);
    }

    return panel;
  }

  function syncClassicHudPlayerSummary(panel, hero) {
    document.getElementById("dota-ui-plus-minimap-player-name")?.remove();
    syncClassicHudDeathState(hero);
    syncClassicHudInfoRows(panel, hero);
  }

  function syncClassicHudDeathState(hero) {
    const heroPanel = document.getElementById("hud-hero");
    if (!(heroPanel instanceof HTMLElement)) return;
    // The game renders the HP label as 0 when dead but keeps driving the fill
    // width from the snapshot hp, which still changes while dead — the CSS for
    // this class pins the fill at 0 so the bar cannot flicker.
    heroPanel.classList.toggle("dota-ui-plus-hero-dead", hero?.alive === false);
  }

  function syncClassicHudInfoRows(panel, hero = resolveSelectedHudHero()) {
    const info = document.getElementById("hud-hero-info");
    if (!(panel instanceof HTMLElement) || !(info instanceof HTMLElement)) return;

    const candidates = Array.from(info.children)
      .filter(child => child instanceof HTMLElement)
      .filter(child => child.id !== "hud-hero-name")
      .filter(child => !child.classList.contains("hud-bar"));

    for (const child of candidates) {
      child.classList.remove("dota-ui-plus-hud-summary-row", "dota-ui-plus-hud-stat-hidden");
    }

    let summary = null;
    for (const child of candidates) {
      const originalText = normalizeWhitespace(child.textContent);
      const containedRankStats = hasHudRankStatsText(originalText);
      const hadRankStats = stripHudRankStatsFromElement(child) || containedRankStats;
      const text = normalizeWhitespace(child.textContent);
      if (isHudPunctuationOnlyText(text)) {
        child.remove();
        continue;
      }
      if (!text) {
        child.classList.add("dota-ui-plus-hud-stat-hidden");
        continue;
      }

      if (!summary && isClassicHudSummaryText(text)) {
        summary = child;
        continue;
      }

      if (hadRankStats) child.classList.add("dota-ui-plus-hud-stat-hidden");
    }

    if (!summary) {
      summary = candidates.find(child => !child.classList.contains("dota-ui-plus-hud-stat-hidden")) || null;
    }

    if (summary) {
      summary.classList.remove("dota-ui-plus-hud-stat-hidden");
      summary.classList.add("dota-ui-plus-hud-summary-row");
      renderHudSummaryPlayerIdentity(summary, hero);
    }
  }

  function renderHudSummaryPlayerIdentity(summary, hero) {
    if (!(summary instanceof HTMLElement)) return;

    const name = hero?.name || cleanHudPlayerName(readHudHeroName());
    let identity = summary.querySelector(".dota-ui-plus-hud-player-identity");
    if (!name) {
      identity?.remove();
      return;
    }

    stripHudSummaryLevelClassPrefix(summary);
    renderHudItemDamage(extractHudSummaryDamageText(summary));

    const level = Math.max(0, Math.round(finiteNumber(hero?.level) ?? 0));
    const tier = hero ? getMmrRankTier(hero.mmr) : null;
    const faction = normalizeFaction(hero?.faction) || "spectator";
    const signature = [
      name,
      level,
      tier?.key || "",
      faction,
      roundedNumberSignature(hero?.mmr),
      roundedNumberSignature(hero?.rankedWins),
      roundedNumberSignature(hero?.rankedLosses)
    ].join("|");

    if (!(identity instanceof HTMLElement)) {
      identity = document.createElement("span");
      identity.className = "dota-ui-plus-hud-player-identity";
    }
    if (summary.firstChild !== identity) summary.insertBefore(identity, summary.firstChild);
    bindPlayerTooltip(identity, () => hero || getHeroByRenderedName(name) || resolveSelectedHudHero());

    if (identity.dataset.dotaUiPlusSignature !== signature) {
      identity.dataset.dotaUiPlusSignature = signature;
      identity.classList.remove("human", "orc", "spectator");
      identity.classList.add(faction);

      const fragment = document.createDocumentFragment();
      if (tier) {
        const icon = document.createElement("img");
        icon.className = "dota-ui-plus-rank-icon";
        icon.decoding = "async";
        icon.draggable = false;
        icon.dataset.rankTier = tier.key;
        icon.src = getRankIconSrc(tier);
        icon.alt = tier.label;
        fragment.appendChild(icon);
      }

      if (level > 0) {
        const badge = document.createElement("span");
        badge.className = "dota-ui-plus-hud-player-identity-level";
        badge.textContent = `Lv${level}`;
        fragment.appendChild(badge);
      }

      const text = document.createElement("span");
      text.className = "dota-ui-plus-hud-player-identity-name";
      text.textContent = name;
      fragment.appendChild(text);

      const sep = document.createElement("span");
      sep.className = "dota-ui-plus-hud-player-identity-sep";
      sep.setAttribute("aria-hidden", "true");
      sep.textContent = "·";
      fragment.appendChild(sep);

      identity.replaceChildren(fragment);
    }

    const rest = normalizeWhitespace(
      Array.from(summary.childNodes)
        .filter(node => node !== identity)
        .map(node => node.textContent)
        .join(" ")
    );
    const sep = identity.querySelector(".dota-ui-plus-hud-player-identity-sep");
    if (sep instanceof HTMLElement) sep.hidden = !rest;
  }

  function syncHudResourceBar(parent, kind, label, current, max) {
    let bar = parent.querySelector(`.dota-ui-plus-hud-resource-bar.${kind}`);
    if (!(bar instanceof HTMLElement)) {
      bar = document.createElement("div");
      bar.className = `dota-ui-plus-hud-resource-bar ${kind}`;

      const fill = document.createElement("div");
      fill.className = "dota-ui-plus-hud-resource-fill";
      bar.appendChild(fill);

      const text = document.createElement("span");
      text.className = "dota-ui-plus-hud-resource-label";
      bar.appendChild(text);
      parent.appendChild(bar);
    }

    const numericCurrent = Math.max(0, finiteNumber(current) ?? 0);
    const numericMax = Math.max(0, finiteNumber(max) ?? 0);
    const ratio = numericMax > 0 ? clamp(numericCurrent / numericMax, 0, 1) : 0;
    const displayText = numericMax > 0
      ? `${label} ${Math.round(numericCurrent)}/${Math.round(numericMax)}`
      : `${label} -`;

    bar.style.setProperty("--dota-ui-plus-resource-ratio", String(ratio));
    bar.title = displayText;
    const text = bar.querySelector(".dota-ui-plus-hud-resource-label");
    if (text instanceof HTMLElement && text.textContent !== displayText) text.textContent = displayText;
  }

  function getSelectedHeroHpState(hero, name = hero?.name || "") {
    const unit = getHeroUnitByName(name);
    const unitHp = finiteNumber(unit?.hp);
    const unitMaxHp = finiteNumber(unit?.maxHp);
    if (unitMaxHp !== null && unitMaxHp > 0) {
      return {
        current: hero?.alive === false ? 0 : unitHp ?? 0,
        max: unitMaxHp
      };
    }

    const heroHp = firstFiniteNumber(hero?.hp, hero?.health);
    const heroMaxHp = firstFiniteNumber(hero?.maxHp, hero?.maxHealth);
    return {
      current: hero?.alive === false ? 0 : heroHp ?? 0,
      max: heroMaxHp ?? 0
    };
  }

  function getSelectedHeroXpState(hero) {
    return {
      current: finiteNumber(hero?.xp) ?? 0,
      max: finiteNumber(hero?.xpToNext) ?? 0
    };
  }

  function getHeroUnitByName(name) {
    const normalizedName = normalizeWhitespace(name).toLowerCase();
    if (!normalizedName) return null;

    return LIVE_STATE.units.find(unit => (
      unit?.isHero === true &&
      typeof unit.ownerName === "string" &&
      normalizeWhitespace(unit.ownerName).toLowerCase() === normalizedName
    )) || null;
  }

  // Pulls the "N dmg" stat out of the summary row text so it can be shown
  // under the equipped item slot instead of next to the player name.
  function extractHudSummaryDamageText(summary) {
    const walker = document.createTreeWalker(summary, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest(".dota-ui-plus-hud-player-identity")) continue;
      const match = node.nodeValue.match(/(\d[\d,.]*)\s*dmg\b/i);
      if (!match) continue;
      node.nodeValue = node.nodeValue
        .replace(/(?:[·.•]\s*)?\d[\d,.]*\s*dmg\b\s*(?:[·.•]\s*)?/i, " ")
        .replace(/^\s*[·.•]\s*/, "")
        .replace(/\s{2,}/g, " ");
      return `${match[1]} dmg`;
    }
    return "";
  }

  function renderHudItemDamage(text) {
    let damage = document.getElementById("dota-ui-plus-hud-item-damage");
    const slot = document.getElementById("hud-inventory-slot");

    if (!text || !(slot instanceof HTMLElement)) {
      // Keep the last value while the game re-renders the summary; it only
      // disappears together with the item slot (e.g. no hero selected).
      if (!(slot instanceof HTMLElement)) damage?.remove();
      return;
    }

    if (!(damage instanceof HTMLElement)) {
      damage = document.createElement("span");
      damage.id = "dota-ui-plus-hud-item-damage";
      damage.title = "Hero damage";
    }
    // Sibling of the item slot, so the display:contents wrappers make it a
    // grid item that CSS can place in the slot's column.
    if (damage.previousElementSibling !== slot || damage.parentElement !== slot.parentElement) {
      slot.after(damage);
    }
    if (damage.textContent !== text) damage.textContent = text;
  }

  function stripHudSummaryLevelClassPrefix(summary) {
    const walker = document.createTreeWalker(summary, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest(".dota-ui-plus-hud-player-identity")) continue;
      if (!normalizeWhitespace(node.nodeValue)) continue;
      node.nodeValue = node.nodeValue.replace(/^\s*Lvl\s*\.?\s*\d+(?:\s*[·.•]\s*[A-Za-z][\w' -]*?)?\s*(?:[·.•]\s*|$)/i, "");
      return;
    }
  }

  function stripHudRankStatsFromElement(element) {
    if (!(element instanceof HTMLElement)) return false;

    let changed = false;
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const cleaned = stripHudRankStatsText(node.nodeValue);
      if (cleaned !== node.nodeValue) {
        node.nodeValue = cleaned;
        changed = true;
      }
    }

    return changed;
  }

  function cleanHudPlayerName(value) {
    return normalizeRenderedHeroName(stripHudRankStatsText(value));
  }

  function stripHudRankStatsText(value) {
    let text = String(value || "");
    text = text
      .replace(/\b\d{2,5}\s*MMR\b/gi, "")
      .replace(/\bMMR\s*:?\s*\d{2,5}\b/gi, "")
      .replace(/\b(?:W\s*\/\s*L|WL|wins?\s*\/\s*loss(?:es)?|record)\s*:?\s*\d+\s*[/|-]\s*\d+\b/gi, "")
      .replace(/\b\d+\s*[/|-]\s*\d+\s*(?:W\s*\/\s*L|WL|wins?\s*\/\s*loss(?:es)?|record)\b/gi, "")
      .replace(/\b\d+\s*W\s*[/|-]\s*\d+\s*L\b/gi, "")
      .replace(/\b\d+\s*W\s+\d+\s*L\b/gi, "")
      .replace(/\bW(?:ins?)?\s*:?\s*\d+\b/gi, "")
      .replace(/\bL(?:oss(?:es)?)?\s*:?\s*\d+\b/gi, "")
      .replace(/\b\d+\s*-\s*\d+\b(?=\s*(?:W\/L|WL|record|wins?|losses?))/gi, "");

    return text
      .replace(/\s*(?:[|/•·,;:-]\s*){2,}/g, " | ")
      .replace(/^\s*(?:[|/•·,;:-]\s*)+/, "")
      .replace(/(?:\s*[|/•·,;:-])+\s*$/, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function hasHudRankStatsText(value) {
    const text = normalizeWhitespace(value);
    if (!text) return false;

    return /\b(?:MMR|W\s*\/\s*L|WL|wins?|loss(?:es)?|ranked|record)\b/i.test(text) ||
      /\b\d+\s*W\s+\d+\s*L\b/i.test(text) ||
      /^\d+\s*[/|-]\s*\d+$/.test(text);
  }

  function isHudPunctuationOnlyText(value) {
    return /^[|/•·.,;:\-]+$/.test(String(value || "").trim());
  }

  function isClassicHudSummaryText(text) {
    return /\b(?:level|lvl|class|dmg|damage|holder)\b/i.test(text);
  }

  function normalizeWhitespace(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function ensureMoveSwitcherInHud(panel = ensureClassicHudPanel()) {
    if (!(panel instanceof HTMLElement)) return null;

    const switcher = document.getElementById("move-switcher");
    if (!(switcher instanceof HTMLElement)) return null;

    if (switcher.parentElement !== panel) {
      panel.insertBefore(switcher, panel.firstChild);
    }

    ensureMoveButtonLayers(switcher);
    switcher.classList.add("visible");
    return switcher;
  }

  function ensureMoveButtonLayers(switcher) {
    if (!(switcher instanceof HTMLElement)) return;

    switcher.querySelectorAll(".move-btn[data-move]").forEach(button => {
      if (!(button instanceof HTMLElement)) return;
      syncMoveButtonIcon(button);
      if (!button.querySelector(".move-btn-cooldown")) {
        const cooldown = document.createElement("div");
        cooldown.className = "move-btn-cooldown";
        button.appendChild(cooldown);
      }
      if (!button.querySelector(".move-btn-timer")) {
        const timer = document.createElement("div");
        timer.className = "move-btn-timer";
        button.appendChild(timer);
      }
    });
  }

  function syncMoveButtonIcon(button) {
    if (!(button instanceof HTMLElement)) return;

    const icon = button.dataset.move === "sprint" ? "🐇" : button.dataset.move === "stroll" ? "🐢" : null;
    if (!icon) return;

    for (const node of Array.from(button.childNodes)) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      if (!node.textContent.trim()) continue;
      if (node.textContent.includes(icon)) return;
      node.textContent = node.textContent.replace(/\S/u, icon);
      return;
    }

    button.insertBefore(document.createTextNode(icon), button.firstChild);
  }

  function resolveMoveSwitcherHero(selectedHero) {
    const playerName = localStorage.getItem("dota_player_name");
    if (playerName && LIVE_STATE.heroesByName.has(playerName)) {
      return LIVE_STATE.heroesByName.get(playerName);
    }
    return selectedHero;
  }

  function syncMoveSwitcherState(switcher, hero) {
    if (!(switcher instanceof HTMLElement) || !hero) return;

    const cooldownTotal = getMoveCooldownTotalMs(hero);

    syncSingleMoveButton(switcher, "sprint", {
      activeMs: hero.sprintRemainingMs,
      cooldownMs: hero.sprintCooldownMs,
      opposingActiveMs: hero.strollRemainingMs,
      cooldownTotal,
      alive: hero.alive !== false
    });

    syncSingleMoveButton(switcher, "stroll", {
      activeMs: hero.strollRemainingMs,
      cooldownMs: hero.strollCooldownMs,
      opposingActiveMs: hero.sprintRemainingMs,
      cooldownTotal,
      alive: hero.alive !== false
    });
  }

  function getMoveCooldownTotalMs(hero) {
    return MOVE_COOLDOWN_MS * (
      hero?.equippedItem === "yerba_berserker_mate"
        ? 100 / (100 + YERBA_ABILITY_HASTE)
        : 1
    );
  }

  function syncSingleMoveButton(switcher, move, state) {
    const button = switcher.querySelector(`.move-btn[data-move="${selectorAttributeValue(move)}"]`);
    if (!(button instanceof HTMLElement)) return;

    const cooldown = button.querySelector(".move-btn-cooldown");
    const timer = button.querySelector(".move-btn-timer");
    const activeMs = Math.max(0, finiteNumber(state.activeMs) ?? 0);
    const cooldownMs = Math.max(0, finiteNumber(state.cooldownMs) ?? 0);
    const opposingActiveMs = Math.max(0, finiteNumber(state.opposingActiveMs) ?? 0);

    if (!state.alive) {
      button.classList.remove("active", "cooldown");
      button.classList.add("disabled");
      if (cooldown instanceof HTMLElement) cooldown.style.background = "rgba(0,0,0,0.5)";
      if (timer instanceof HTMLElement) timer.textContent = "";
      return;
    }

    if (activeMs > 0) {
      button.classList.add("active");
      button.classList.remove("cooldown", "disabled");
      if (cooldown instanceof HTMLElement) cooldown.style.background = "none";
      if (timer instanceof HTMLElement) timer.textContent = `${Math.ceil(activeMs / 1000)}`;
      return;
    }

    if (cooldownMs > 0) {
      button.classList.remove("active", "disabled");
      button.classList.add("cooldown");
      if (cooldown instanceof HTMLElement) {
        const angle = clamp(cooldownMs / Math.max(1, state.cooldownTotal), 0, 1) * 360;
        cooldown.style.background = `conic-gradient(from 0deg, rgba(0,0,0,0.7) ${angle}deg, transparent ${angle}deg)`;
      }
      if (timer instanceof HTMLElement) timer.textContent = `${Math.ceil(cooldownMs / 1000)}`;
      return;
    }

    if (opposingActiveMs > 0) {
      button.classList.remove("active", "cooldown");
      button.classList.add("disabled");
      if (cooldown instanceof HTMLElement) cooldown.style.background = "rgba(0,0,0,0.5)";
      if (timer instanceof HTMLElement) timer.textContent = "";
      return;
    }

    button.classList.remove("active", "cooldown", "disabled");
    if (cooldown instanceof HTMLElement) cooldown.style.background = "none";
    if (timer instanceof HTMLElement) timer.textContent = "";
  }

  function ensureClassicSkillPanel(abilities) {
    if (!(abilities instanceof HTMLElement) || !abilities.parentElement) return null;

    let panel = abilities.closest("#dota-ui-plus-skill-panel");
    if (!(panel instanceof HTMLElement)) {
      panel = document.createElement("div");
      panel.id = "dota-ui-plus-skill-panel";
      abilities.parentElement.insertBefore(panel, abilities);
      panel.appendChild(abilities);
    }

    let row = panel.querySelector("#dota-ui-plus-class-skills");
    if (!(row instanceof HTMLElement)) {
      row = document.createElement("div");
      row.id = "dota-ui-plus-class-skills";
      row.setAttribute("aria-label", "Available class skills");
      panel.insertBefore(row, abilities);
    } else if (row.nextElementSibling !== abilities) {
      panel.insertBefore(row, abilities);
    }

    return panel;
  }

  function resolveSelectedHudHero() {
    const heroes = Array.from(LIVE_STATE.heroesByName.values());
    const hudName = readHudHeroName();

    if (hudName) {
      const normalizedHudName = hudName.toLowerCase();
      const exact = heroes.find(hero => hero.name.toLowerCase() === normalizedHudName);
      if (exact) return exact;

      const contained = heroes
        .slice()
        .sort((left, right) => right.name.length - left.name.length)
        .find(hero => normalizedHudName.includes(hero.name.toLowerCase()));
      if (contained) return contained;
    }

    const playerName = localStorage.getItem("dota_player_name");
    if (playerName && LIVE_STATE.heroesByName.has(playerName)) {
      return LIVE_STATE.heroesByName.get(playerName);
    }

    return inferHudHeroFromLearnedAbilities();
  }

  function readHudHeroName() {
    const nameElement = document.getElementById("hud-hero-name");
    if (!(nameElement instanceof HTMLElement)) return "";
    return nameElement.textContent
      .replace(/\u{1FA99}/gu, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function inferHudHeroFromLearnedAbilities() {
    const abilities = inferHudAbilities();
    const heroClass = inferHeroClassFromAbilityIds(abilities.map(ability => ability.id));
    return {
      name: null,
      faction: null,
      heroClass,
      abilities,
      skin: null
    };
  }

  function inferHudAbilities() {
    return Array.from(document.querySelectorAll("#hud-abilities .hud-ability[data-ability]"))
      .map(element => {
        if (!(element instanceof HTMLElement)) return null;
        const id = element.dataset.ability;
        if (!id) return null;
        const level = Number.parseInt(element.querySelector(".hud-ability-level")?.textContent || "0", 10);
        return {
          id,
          level: Number.isFinite(level) ? level : 0
        };
      })
      .filter(Boolean);
  }

  function getAvailableSkillIds(hero) {
    const heroClass = hero?.heroClass || inferHeroClassFromAbilityIds((hero?.abilities || []).map(ability => ability.id));
    const classSkills = CLASS_SKILLS[heroClass] || [];
    if (!classSkills.length) return [];

    return [...classSkills, ...UNIVERSAL_SKILLS];
  }

  function getLevelableAbilitySet(hero) {
    const choices = new Set();
    const addChoice = id => {
      if (typeof id === "string" && id) choices.add(canonicalAbilityId(id));
    };

    if (Array.isArray(hero?.abilityChoices)) {
      hero.abilityChoices.forEach(addChoice);
    }

    const choicePanel = document.getElementById("ability-choice");
    if (choicePanel?.classList.contains("open")) {
      choicePanel.querySelectorAll(".ability-choice-btn[data-ability]").forEach(choice => {
        if (choice instanceof HTMLElement) addChoice(choice.dataset.ability);
      });
    }

    return choices;
  }

  function getLevelableHotkeyMap(skillIds, levelableById) {
    const hotkeys = new Map();
    let hotkeyNumber = 1;

    for (const id of skillIds) {
      const canonicalId = canonicalAbilityId(id);
      if (!levelableById.has(canonicalId)) continue;
      if (hotkeyNumber > 3) break;

      hotkeys.set(canonicalId, `F${hotkeyNumber}`);
      hotkeyNumber += 1;
    }

    return hotkeys;
  }

  function buildLearnedAbilityMap(abilities) {
    const map = new Map();
    for (const ability of abilities) {
      if (!ability?.id) continue;
      const id = canonicalAbilityId(ability.id);
      const previous = map.get(id);
      if (!previous || (ability.level || 0) >= (previous.level || 0)) {
        map.set(id, { ...ability, id });
      }
    }
    return map;
  }

  function renderClassSkillIcon(id, hero, learnedById, levelableById, levelableHotkeysById) {
    const canonicalId = canonicalAbilityId(id);
    const learned = learnedById.get(canonicalId);
    const displayId = displayAbilityId(canonicalId, hero?.skin);
    const label = getAbilityLabel(displayId);
    const learnedClass = learned ? " learned" : "";
    const levelableClass = levelableById.has(canonicalId) ? " levelable" : "";
    const tooltipLevel = clampAbilityLevel(learned?.level || 1);
    const tooltip = renderSkillTooltip(displayId, tooltipLevel);
    const level = learned?.level
      ? `<span class="dota-ui-plus-class-skill-level">${escapeHtml(learned.level)}</span>`
      : "";
    const cooldown = learned
      ? `<div class="dota-ui-plus-class-skill-cooldown" data-cd="${escapeAttribute(canonicalId)}"></div>`
      : "";
    const hotkey = levelableHotkeysById?.get(canonicalId);
    const hotkeyHint = hotkey ? ` (${hotkey})` : "";
    const hotkeyAttributes = hotkey
      ? ` data-hotkey="${escapeAttribute(hotkey)}" aria-keyshortcuts="${escapeAttribute(hotkey)}"`
      : "";
    const levelButton = levelableById.has(canonicalId)
      ? `<button type="button" class="dota-ui-plus-level-skill" data-ability="${escapeAttribute(canonicalId)}"${hotkeyAttributes} title="${escapeAttribute(`Level ${label}${hotkeyHint}`)}">+</button>`
      : "";

    return `<div class="dota-ui-plus-class-skill${learnedClass}${levelableClass}" data-ability="${escapeAttribute(canonicalId)}" aria-label="${escapeAttribute(label)}">${levelButton}<img src="/assets/ability_icons/${escapeAttribute(displayId)}.jpg" alt="">${cooldown}${level}${tooltip}</div>`;
  }

  function syncClassSkillCooldowns(row, learnedById) {
    if (!(row instanceof HTMLElement)) return;

    row.querySelectorAll(".dota-ui-plus-class-skill[data-ability]").forEach(skill => {
      if (!(skill instanceof HTMLElement)) return;

      const ability = learnedById.get(canonicalAbilityId(skill.dataset.ability));
      const overlay = skill.querySelector(".dota-ui-plus-class-skill-cooldown");
      if (!(overlay instanceof HTMLElement)) return;

      const activeRemaining = finiteNumber(ability?.activeRemaining) ?? 0;
      const cooldownRemaining = finiteNumber(ability?.cooldownRemaining) ?? 0;
      const cooldownTotal = finiteNumber(ability?.cooldownTotal) ?? 0;

      if (activeRemaining > 0) {
        overlay.style.background = "none";
        overlay.style.boxShadow = "inset 0 0 8px 2px rgba(252, 211, 18, 0.6)";
      } else if (cooldownRemaining > 0 && cooldownTotal > 0) {
        const angle = clamp(cooldownRemaining / cooldownTotal, 0, 1) * 360;
        overlay.style.background = `conic-gradient(from 0deg, rgba(0,0,0,0.7) ${angle}deg, transparent ${angle}deg)`;
        overlay.style.boxShadow = "none";
      } else {
        overlay.style.background = "none";
        overlay.style.boxShadow = "none";
      }
    });
  }

  function renderSkillTooltip(displayId, level) {
    const ability = getLiveSkillTooltipInfo(displayId, level);
    if (!ability) return "";

    const name = ability.name || getAbilityLabel(displayId);
    const type = ability.type || "";
    const desc = ability.desc || "";
    const stat = ability.stat || "";
    return `<div class="ability-tooltip">
      <div class="ability-tooltip-name">${escapeHtml(name)}</div>
      ${type ? `<div class="ability-tooltip-type">${escapeHtml(type)}</div>` : ""}
      ${desc ? `<div class="ability-tooltip-desc">${escapeHtml(desc)}</div>` : ""}
      ${stat ? `<div class="ability-tooltip-stat">Lv${escapeHtml(clampAbilityLevel(level))}: ${escapeHtml(stat)}</div>` : ""}
    </div>`;
  }

  function ensureSkillRowHandlers(row) {
    if (row.dataset.dotaUiPlusHandlers === "1") return;
    row.dataset.dotaUiPlusHandlers = "1";

    row.addEventListener("click", event => {
      const button = event.target instanceof Element ? event.target.closest(".dota-ui-plus-level-skill") : null;
      const skill = event.target instanceof Element ? event.target.closest(".dota-ui-plus-class-skill.levelable[data-ability]") : null;
      if (!(button instanceof HTMLButtonElement) && !(skill instanceof HTMLElement)) return;

      event.preventDefault();
      event.stopPropagation();

      const ability = button instanceof HTMLButtonElement ? button.dataset.ability : skill?.dataset.ability;
      if (!ability) return;

      if (clickAbilityChoiceById(ability)) {
        if (button instanceof HTMLButtonElement) {
          button.classList.add("pending");
          button.disabled = true;
        }
        if (skill instanceof HTMLElement) {
          const levelButton = skill.querySelector(".dota-ui-plus-level-skill");
          if (levelButton instanceof HTMLButtonElement) {
            levelButton.classList.add("pending");
            levelButton.disabled = true;
          }
        }
        setTimeout(scheduleClassicHudUpdate, 120);
      }
    });
  }

  function clickAbilityChoiceById(abilityId) {
    const panel = document.getElementById("ability-choice");
    if (!panel?.classList.contains("open")) return false;

    const choice = findAbilityChoiceById(panel, abilityId);
    if (choice) {
      choice.click();
      return true;
    }

    return false;
  }

  function findAbilityChoiceById(panel, abilityId) {
    const canonicalId = canonicalAbilityId(abilityId);
    const directChoice = panel.querySelector(`.ability-choice-btn[data-ability="${selectorAttributeValue(canonicalId)}"]`);
    if (directChoice instanceof HTMLElement) {
      return directChoice;
    }

    return Array.from(panel.querySelectorAll(".ability-choice-btn[data-ability]"))
      .find(choice => choice instanceof HTMLElement && canonicalAbilityId(choice.dataset.ability) === canonicalId);
  }

  function syncAbilityChoiceHotkeyHints() {
    const panel = document.getElementById("ability-choice");
    if (!(panel instanceof HTMLElement)) return;

    panel.querySelectorAll(".ability-choice-btn[data-dota-ui-plus-hotkey]").forEach(choice => {
      if (choice instanceof HTMLElement) delete choice.dataset.dotaUiPlusHotkey;
    });

    getLevelableAbilityIdsInSkillRowOrder().slice(0, 3).forEach((abilityId, index) => {
      const choice = findAbilityChoiceById(panel, abilityId);
      if (choice instanceof HTMLElement) choice.dataset.dotaUiPlusHotkey = `F${index + 1}`;
    });
  }

  function displayAbilityId(id, skin) {
    if (skin === "space_marine" && id === "bloodlust") return "stim_pack";
    if (skin === "pixagreen_mage" && id === "fortitude") return "ring_of_healing";
    if (skin === "classic" && id === "fortitude") return "defensive_aura";
    if (skin === "dark_archer" && id === "fortitude") return "soul_harvest";
    if (skin === "treant" && id === "fury") return "earthquake";
    return id;
  }

  function canonicalAbilityId(id) {
    if (id === "stim_pack") return "bloodlust";
    if (id === "defensive_aura" || id === "ring_of_healing" || id === "soul_harvest") return "fortitude";
    if (id === "earthquake") return "fury";
    return id;
  }

  function inferHeroClassFromAbilityIds(abilityIds) {
    const ids = new Set(abilityIds.map(canonicalAbilityId));
    for (const [heroClass, skills] of Object.entries(CLASS_SKILLS)) {
      if (skills.some(skill => ids.has(skill))) return heroClass;
    }
    return null;
  }

  function titleCaseAbilityId(id) {
    return String(id)
      .split("_")
      .filter(Boolean)
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }

  function formatFactionTeam(faction) {
    if (faction === "human") return "Humans";
    if (faction === "orc") return "Orcs";
    return titleCaseAbilityId(faction || "Unknown");
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function escapeAttribute(value) {
    return escapeHtml(value);
  }

  function selectorAttributeValue(value) {
    return String(value ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/"/g, "\\\"");
  }

  function mutationListTouchesSelector(mutations, selector) {
    if (!selector) return false;

    for (const mutation of mutations) {
      if (nodeTouchesSelector(mutation.target, selector)) return true;

      for (const node of mutation.addedNodes) {
        if (nodeTouchesSelector(node, selector)) return true;
      }

      for (const node of mutation.removedNodes) {
        if (nodeTouchesSelector(node, selector)) return true;
      }
    }

    return false;
  }

  function nodeTouchesSelector(node, selector) {
    if (!node) return false;

    const element = node instanceof Element ? node : node.parentElement;
    if (!(element instanceof Element)) return false;

    if (element.matches(selector) || element.closest(selector)) return true;
    return typeof element.querySelector === "function" && !!element.querySelector(selector);
  }

  function clampAbilityLevel(level) {
    return clamp(Math.round(finiteNumber(level) ?? 1), 1, 4);
  }

  function indexedValue(values, rawValue) {
    if (typeof rawValue === "string" && values.includes(rawValue)) return rawValue;
    const index = finiteNumber(rawValue);
    return Number.isInteger(index) && index >= 0 && index < values.length ? values[index] : null;
  }

  function finiteNumber(value) {
    const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
    return Number.isFinite(number) ? number : null;
  }

  function firstFiniteNumber(...values) {
    for (const value of values) {
      const number = finiteNumber(value);
      if (number !== null) return number;
    }
    return null;
  }

  function readJsonStorage(key) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : null;
    } catch {
      return null;
    }
  }

  function writeJsonStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota and privacy-mode failures; the live UI should keep working.
    }
  }

  function trimPersistedList(list, maxEntries) {
    while (list.length > maxEntries) {
      list.shift();
    }
  }

  function trimSetToRecentEntries(set, maxEntries) {
    if (!(set instanceof Set)) return;

    while (set.size > maxEntries) {
      const oldest = set.values().next().value;
      set.delete(oldest);
    }
  }

  function installLaneButtonActiveState() {
    if (window.__dotaUiPlusLaneButtonStateInstalled) return;
    window.__dotaUiPlusLaneButtonStateInstalled = true;

    const rememberLaneButton = event => {
      const button = event.target instanceof Element
        ? event.target.closest("#lane-switcher .lane-btn[data-lane]")
        : null;
      if (button instanceof HTMLElement) setActiveLaneButton(button);
    };

    document.addEventListener("pointerdown", rememberLaneButton, true);
    document.addEventListener("click", rememberLaneButton, true);
  }

  function setActiveLaneButton(button) {
    const switcher = button.closest("#lane-switcher");
    if (!(switcher instanceof HTMLElement)) return;

    for (const laneButton of switcher.querySelectorAll(".lane-btn[data-lane]")) {
      const selected = laneButton === button;
      laneButton.classList.toggle("dota-ui-plus-active-lane", selected);
      laneButton.setAttribute("aria-pressed", selected ? "true" : "false");
    }

    if (button.dataset.lane) switcher.dataset.dotaUiPlusActiveLane = button.dataset.lane;
    else delete switcher.dataset.dotaUiPlusActiveLane;
    syncMobileCommandControls();
  }

  function installPingMenuPersistence() {
    if (window.__dotaUiPlusPingMenuPersistenceInstalled) return;
    window.__dotaUiPlusPingMenuPersistenceInstalled = true;

    window.__dotaUiPlusPingMenuRestoreToken = 0;

    const keepOpenAfterPing = event => {
      const option = event.target instanceof Element
        ? event.target.closest("#ping-switcher .ping-option")
        : null;
      if (!(option instanceof HTMLElement)) return;
      schedulePingMenuRestore();
    };

    const cancelRestoreOnToggle = event => {
      const toggle = event.target instanceof Element
        ? event.target.closest("#ping-toggle")
        : null;
      if (toggle instanceof HTMLElement) window.__dotaUiPlusPingMenuRestoreToken += 1;
    };

    document.addEventListener("pointerdown", keepOpenAfterPing, true);
    document.addEventListener("pointerup", keepOpenAfterPing, true);
    document.addEventListener("click", keepOpenAfterPing, true);
    document.addEventListener("pointerdown", cancelRestoreOnToggle, true);
    document.addEventListener("click", cancelRestoreOnToggle, true);
  }

  function schedulePingMenuRestore() {
    const token = (window.__dotaUiPlusPingMenuRestoreToken = (window.__dotaUiPlusPingMenuRestoreToken || 0) + 1);
    const restoreIfCurrent = () => {
      if (window.__dotaUiPlusPingMenuRestoreToken === token) restorePingMenuOpen();
    };

    restoreIfCurrent();
    requestAnimationFrame(restoreIfCurrent);
    window.setTimeout(restoreIfCurrent, 0);
    window.setTimeout(restoreIfCurrent, 80);
    window.setTimeout(restoreIfCurrent, 180);
  }

  function restorePingMenuOpen() {
    const switcher = document.getElementById("ping-switcher");
    if (!(switcher instanceof HTMLElement)) return;

    switcher.classList.add("visible");
    switcher.classList.remove("collapsed");
    document.body?.classList.add("ping-open");
  }

  function installKeyRemapping() {
    if (window.__dotaUiPlusKeyRemapInstalled) return;
    window.__dotaUiPlusKeyRemapInstalled = true;

    window.addEventListener("keydown", handleRemappedKeyDown, true);
    installKeyHintStyles();
    installKeyHintMaintenance();
  }

  function handleRemappedKeyDown(event) {
    if (isTypingTarget(event.target)) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    const key = normalizeKey(event);
    const lane = LANE_KEYS[key];
    if (lane) {
      consumeKeyEvent(event);
      clickSelector(`#lane-switcher .lane-btn[data-lane="${lane}"]`);
      return;
    }

    const move = MOVE_KEYS[key];
    if (move) {
      consumeKeyEvent(event);
      clickSelector(`#move-switcher .move-btn[data-move="${move}"]`);
      return;
    }

    if (key === "b") {
      consumeKeyEvent(event);
      clickSelector("#hud-recall");
      return;
    }

    if (key === "1" || key === "2" || key === "3" || key === "4" || key === "5") {
      consumeKeyEvent(event);
      return;
    }

    const abilityIndex = getAbilityChoiceIndex(key);
    if (abilityIndex !== null) {
      consumeKeyEvent(event);
      clickLevelableAbilityChoice(abilityIndex);
    }
  }

  function getAbilityChoiceIndex(key) {
    if (key === "f1") return 0;
    if (key === "f2") return 1;
    if (key === "f3") return 2;
    return null;
  }

  function clickAbilityChoice(index) {
    const panel = document.getElementById("ability-choice");
    if (!panel || !panel.classList.contains("open")) return;

    const choices = panel.querySelectorAll(".ability-choice-btn[data-ability]");
    const choice = choices[index];
    if (choice instanceof HTMLElement) choice.click();
  }

  function clickLevelableAbilityChoice(index) {
    const abilityId = getLevelableAbilityIdsInSkillRowOrder()[index];
    if (abilityId && clickAbilityChoiceById(abilityId)) return;

    clickAbilityChoice(index);
  }

  function getLevelableAbilityIdsInSkillRowOrder() {
    const hero = resolveSelectedHudHero();
    const levelableById = getLevelableAbilitySet(hero);
    const row = document.getElementById("dota-ui-plus-class-skills");
    if (row instanceof HTMLElement) {
      const rowAbilityIds = Array.from(row.querySelectorAll(".dota-ui-plus-class-skill[data-ability]"))
        .map(skill => skill instanceof HTMLElement ? canonicalAbilityId(skill.dataset.ability) : null)
        .filter((id, index, ids) => id && levelableById.has(id) && ids.indexOf(id) === index);
      if (rowAbilityIds.length) return rowAbilityIds;
    }

    return getAvailableSkillIds(hero)
      .map(canonicalAbilityId)
      .filter((id, index, ids) => levelableById.has(id) && ids.indexOf(id) === index);
  }

  function clickSelector(selector) {
    const element = document.querySelector(selector);
    if (element instanceof HTMLElement) element.click();
  }

  function normalizeKey(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key.toLowerCase();
  }

  function consumeKeyEvent(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    event.stopPropagation();
  }

  function isTypingTarget(target) {
    if (!(target instanceof Element)) return false;
    const editable = target.closest("input, textarea, select, [contenteditable]");
    if (!editable) return false;
    const contentEditable = editable.getAttribute("contenteditable");
    return contentEditable !== "false";
  }

  function installKeyHintStyles() {
    if (document.getElementById("dota-ui-plus-key-style")) return;

    const style = document.createElement("style");
    style.id = "dota-ui-plus-key-style";
    style.textContent = `
      #lane-switcher .lane-btn[data-lane]::after {
        display: inline-block;
        margin-left: 6px;
        color: rgba(252, 211, 18, 0.82);
        font-size: 10px;
        line-height: 1;
        font-weight: bold;
      }

      #ability-choice .ability-choice-btn::after {
        display: block;
        margin-top: 2px;
        color: rgba(252, 211, 18, 0.82);
        font-size: 10px;
        line-height: 1;
        font-weight: bold;
      }

      #lane-switcher .lane-btn[data-lane="top"]::after { content: "Q"; }
      #lane-switcher .lane-btn[data-lane="mid"]::after { content: "A"; }
      #lane-switcher .lane-btn[data-lane="bot"]::after { content: "Z"; }

      #move-switcher .move-btn[data-move]::after {
        position: absolute;
        right: 3px;
        bottom: 2px;
        color: rgba(252, 211, 18, 0.9);
        font-size: 10px;
        line-height: 1;
        font-weight: bold;
        text-shadow: 0 1px 2px #000;
      }

      #move-switcher .move-btn[data-move="sprint"]::after { content: "S"; }
      #move-switcher .move-btn[data-move="stroll"]::after { content: "D"; }

      #ability-choice .ability-choice-btn[data-dota-ui-plus-hotkey]::after {
        content: attr(data-dota-ui-plus-hotkey);
      }
    `;

    (document.head || document.documentElement).appendChild(style);
  }

  function installKeyHintMaintenance() {
    const start = () => {
      if (!document.body) return;

      const observer = new MutationObserver(mutations => {
        for (const mutation of mutations) {
          for (const node of mutation.addedNodes) {
            scheduleKeyHintUpdate(node);
          }
        }
      });
      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
      scheduleKeyHintUpdate(document.body);
    };

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });
  }

  function scheduleKeyHintUpdate(root) {
    if (!root) return;

    keyHintPendingRoots.add(root);
    if (keyHintUpdateRequested) return;
    keyHintUpdateRequested = true;

    requestAnimationFrame(() => {
      keyHintUpdateRequested = false;
      const roots = Array.from(keyHintPendingRoots);
      keyHintPendingRoots.clear();

      syncAbilityChoiceHotkeyHints();
      for (const pendingRoot of roots) {
        rewriteKeyHintTextNodes(pendingRoot);
      }
    });
  }

  function rewriteKeyHintTextNodes(root) {
    if (!root) return;

    if (root.nodeType === Node.TEXT_NODE) {
      rewriteKeyHintTextNode(root);
      return;
    }

    if (!(root instanceof Element) && !(root instanceof DocumentFragment) && !(root instanceof Document)) return;
    if (root instanceof Element && root.closest("script, style, textarea, input")) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      rewriteKeyHintTextNode(node);
    }
  }

  function rewriteKeyHintTextNode(node) {
    if (!node?.nodeValue) return;
    if (node.parentElement?.closest("script, style, textarea, input")) return;

    let value = node.nodeValue;
    for (const [search, replacement] of KEY_HINT_REPLACEMENTS) {
      if (value.includes(search)) value = value.replaceAll(search, replacement);
    }

    if (value !== node.nodeValue) node.nodeValue = value;
  }

  function installChatEnhancementsWhenReady() {
    injectChatStyles();
    installMobileChatJoinOffsetSync();

    const tryInstall = () => {
      const panel = document.getElementById("chat-panel");
      if (!(panel instanceof HTMLElement)) return false;
      if (panel.dataset.dotaUiPlusResizable !== "1") makeChatResizable(panel);
      installChatVisibilityControls(panel);
      installChatTimestampObserver(panel);
      return true;
    };

    if (tryInstall()) return;

    const observer = new MutationObserver(() => {
      if (tryInstall()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    window.addEventListener("DOMContentLoaded", tryInstall, { once: true });
  }

  function installMobileChatJoinOffsetSync() {
    if (window.__dotaUiPlusMobileChatJoinOffsetInstalled) return;
    window.__dotaUiPlusMobileChatJoinOffsetInstalled = true;

    const joinButtonMobileLabel = "Play";
    let updateRequested = false;
    let observedJoinButton = null;
    let joinButtonObserver = null;
    let joinButtonOriginalParent = null;
    let joinButtonOriginalNextSibling = null;

    const requestUpdate = () => {
      if (updateRequested) return;
      updateRequested = true;
      requestAnimationFrame(() => {
        updateRequested = false;
        observeJoinButton();
        syncJoinButtonPresentation();
        syncMobileChatJoinOffset();
      });
    };

    const observeJoinButton = () => {
      const joinButton = document.getElementById("join-btn");
      if (joinButton === observedJoinButton) return;

      if (joinButtonObserver) {
        joinButtonObserver.disconnect();
        joinButtonObserver = null;
      }

      joinButtonOriginalParent = null;
      joinButtonOriginalNextSibling = null;
      observedJoinButton = joinButton;
      if (!(joinButton instanceof HTMLElement)) return;

      joinButtonObserver = new MutationObserver(requestUpdate);
      joinButtonObserver.observe(joinButton, {
        attributes: true,
        attributeFilter: ["aria-hidden", "class", "hidden", "style", "title"],
        childList: true,
        characterData: true,
        subtree: true
      });
    };

    const syncJoinButtonPresentation = () => {
      const joinButton = document.getElementById("join-btn");
      if (!(joinButton instanceof HTMLElement)) return;

      renameJoinButton(joinButton);
      syncLoggedPlayerJoinButtonVisibility(joinButton);
      syncJoinButtonMobileCleanPlacement(joinButton);
    };

    const renameJoinButton = joinButton => {
      if (joinButton.textContent?.trim() !== joinButtonMobileLabel) {
        joinButton.textContent = joinButtonMobileLabel;
      }

      if (joinButton.getAttribute("aria-label") !== joinButtonMobileLabel) {
        joinButton.setAttribute("aria-label", joinButtonMobileLabel);
      }
      joinButton.removeAttribute("title");
    };

    const syncJoinButtonMobileCleanPlacement = joinButton => {
      if (isMobileCleanLayout() && document.body) {
        if (!joinButtonOriginalParent && joinButton.parentNode !== document.body) {
          joinButtonOriginalParent = joinButton.parentNode;
          joinButtonOriginalNextSibling = joinButton.nextSibling;
        }

        if (joinButton.parentElement !== document.body) document.body.appendChild(joinButton);
        joinButton.dataset.dotaUiPlusMobileCleanMoved = "1";
        return;
      }

      if (joinButton.dataset.dotaUiPlusMobileCleanMoved !== "1") return;

      const parent = joinButtonOriginalParent;
      const nextSibling = joinButtonOriginalNextSibling;
      if (parent?.isConnected) {
        if (nextSibling?.parentNode === parent) {
          parent.insertBefore(joinButton, nextSibling);
        } else {
          parent.appendChild(joinButton);
        }
      }

      delete joinButton.dataset.dotaUiPlusMobileCleanMoved;
      joinButtonOriginalParent = null;
      joinButtonOriginalNextSibling = null;
    };

    const rootObserver = new MutationObserver(requestUpdate);
    if (document.documentElement) {
      rootObserver.observe(document.documentElement, { childList: true, subtree: true });
    }
    window.addEventListener("resize", requestUpdate);
    window.addEventListener("orientationchange", requestUpdate);
    requestUpdate();
  }

  function syncMobileChatJoinOffset() {
    if (!document.documentElement) return;
    document.documentElement.dataset.dotaUiPlusMobileJoinVisible = isJoinButtonVisible() ? "1" : "0";
  }

  function syncLoggedPlayerJoinButtonVisibility(joinButton = document.getElementById("join-btn")) {
    if (!(joinButton instanceof HTMLElement)) return;

    const loggedHero = getLoggedPlayerHero(LIVE_STATE.heroesByName);
    const shouldHide = !!loggedHero?.name || document.body?.classList.contains("in-game");
    const wasHiddenByExtension = joinButton.dataset.dotaUiPlusLoggedPlaying === "1";
    joinButton.dataset.dotaUiPlusLoggedPlaying = shouldHide ? "1" : "0";
    if (shouldHide) {
      joinButton.style.setProperty("display", "none", "important");
      joinButton.setAttribute("aria-hidden", "true");
      return;
    }

    if (wasHiddenByExtension) {
      joinButton.style.removeProperty("display");
      if (joinButton.getAttribute("aria-hidden") === "true") joinButton.removeAttribute("aria-hidden");
    }
  }

  function isJoinButtonVisible() {
    const joinButton = document.getElementById("join-btn");
    if (!(joinButton instanceof HTMLElement) || joinButton.hidden || joinButton.getAttribute("aria-hidden") === "true") return false;

    const style = getComputedStyle(joinButton);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return false;

    const rect = joinButton.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function injectChatStyles() {
    if (document.getElementById("dota-ui-plus-style")) return;

    const style = document.createElement("style");
    style.id = "dota-ui-plus-style";
    style.textContent = `
      :root {
        --dota-ui-plus-hud-width: min(${HUD_LAYOUT.desktopWidth}px, calc(100vw - ${HUD_LAYOUT.desktopViewportGutter}px));
        --dota-ui-plus-hud-height: ${HUD_LAYOUT.desktopHeight}px;
        --dota-ui-plus-chat-bottom: 0px;
        --dota-ui-plus-camera-bottom: ${HUD_LAYOUT.desktopHeight + 5}px;
        --dota-ui-plus-panel-gap: 8px;
        --dota-ui-plus-panel-edge-gutter: 8px;
        --dota-ui-plus-panel-side-space: max(0px, calc((100vw - var(--dota-ui-plus-hud-width)) / 2));
        --dota-ui-plus-panel-side-available: max(0px, calc(var(--dota-ui-plus-panel-side-space) - var(--dota-ui-plus-panel-gap) - var(--dota-ui-plus-panel-edge-gutter)));
        --dota-ui-plus-panel-width: min(${HUD_LAYOUT.desktopSidePanelWidth}px, var(--dota-ui-plus-panel-side-available));
        --dota-ui-plus-panel-height: var(--dota-ui-plus-hud-height);
      }

      #chat-panel {
        position: fixed !important;
        bottom: var(--dota-ui-plus-chat-bottom) !important;
        left: max(var(--dota-ui-plus-panel-edge-gutter), calc(var(--dota-ui-plus-panel-side-space) - var(--dota-ui-plus-panel-gap) - var(--dota-ui-plus-chat-width, var(--dota-ui-plus-panel-width)))) !important;
        z-index: 1006 !important;
      }

      #camera-buttons {
        display: none !important;
      }

      #chat-panel.dota-ui-plus-resizable {
        width: var(--dota-ui-plus-chat-width, var(--dota-ui-plus-panel-width)) !important;
        height: var(--dota-ui-plus-chat-height, var(--dota-ui-plus-panel-height)) !important;
        min-width: min(220px, var(--dota-ui-plus-panel-side-available));
        min-height: var(--dota-ui-plus-panel-height);
        max-width: min(560px, var(--dota-ui-plus-panel-side-available));
        max-height: var(--dota-ui-plus-panel-height);
      }

      #chat-panel.dota-ui-plus-resizable #chat-history {
        max-height: none !important;
        min-height: 0;
        flex: 1 1 auto;
        background-color: rgba(0, 0, 0, 0.55) !important;
        border-radius: 3px;
        transition: background-color 0.6s ease-out;
      }

      #chat-panel.dota-ui-plus-resizable #chat-history.faded {
        background-color: rgba(0, 0, 0, 0.165) !important;
      }

      #chat-panel.dota-ui-plus-resizable #chat-history.faded:hover {
        background-color: rgba(0, 0, 0, 0.55) !important;
      }

      #chat-panel.dota-ui-plus-resizable #chat-history .chat-msg {
        background: transparent !important;
        transition: opacity 0.6s ease-out;
      }

      #chat-panel.dota-ui-plus-resizable #chat-history.faded .chat-msg {
        opacity: 0.3;
      }

      #chat-panel.dota-ui-plus-resizable #chat-history:hover .chat-msg {
        opacity: 1;
      }

      #chat-panel.dota-ui-plus-resizable #chat-input-wrap {
        flex: 0 0 28px;
      }

      #chat-panel.dota-ui-plus-resizable .dota-ui-plus-chat-time,
      #dota-ui-plus-events-panel .dota-ui-plus-event-time {
        display: inline-block;
        margin-right: 5px;
        color: rgba(252, 211, 18, 0.68);
        font-size: 10px;
        line-height: 1;
        white-space: nowrap;
        vertical-align: baseline;
      }

      #chat-panel.dota-ui-plus-resizable.collapsed {
        height: 28px !important;
        min-height: 28px;
      }

      #chat-panel.dota-ui-plus-resizable.collapsed .dota-ui-plus-chat-resizer {
        display: none;
      }

      .dota-ui-plus-chat-resizer,
      .dota-ui-plus-events-resizer {
        position: absolute;
        top: -8px;
        width: 16px;
        height: 16px;
        border: 1px solid rgba(252, 211, 18, 0.8);
        border-radius: 3px;
        pointer-events: auto;
        z-index: 2;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
        opacity: 0;
        transition: opacity 120ms ease;
      }

      .dota-ui-plus-chat-resizer {
        right: -8px;
        background:
          linear-gradient(135deg, transparent 0 45%, rgba(252, 211, 18, 0.95) 46% 54%, transparent 55%),
          rgba(0, 0, 0, 0.78);
        cursor: ew-resize;
      }

      .dota-ui-plus-events-resizer {
        left: -8px;
        background:
          linear-gradient(45deg, transparent 0 45%, rgba(252, 211, 18, 0.95) 46% 54%, transparent 55%),
          rgba(0, 0, 0, 0.78);
        cursor: ew-resize;
      }

      #chat-panel.dota-ui-plus-resizable:hover .dota-ui-plus-chat-resizer,
      #chat-panel.dota-ui-plus-resizing .dota-ui-plus-chat-resizer {
        opacity: 1;
      }

      #dota-ui-plus-events-panel:hover .dota-ui-plus-events-resizer,
      #dota-ui-plus-events-panel.dota-ui-plus-resizing .dota-ui-plus-events-resizer {
        opacity: 1;
      }

      #chat-panel.dota-ui-plus-resizing,
      #chat-panel.dota-ui-plus-resizing *,
      #dota-ui-plus-events-panel.dota-ui-plus-resizing,
      #dota-ui-plus-events-panel.dota-ui-plus-resizing * {
        user-select: none !important;
      }

      #dota-ui-plus-events-panel {
        position: fixed;
        right: max(var(--dota-ui-plus-panel-edge-gutter), calc(var(--dota-ui-plus-panel-side-space) - var(--dota-ui-plus-panel-gap) - var(--dota-ui-plus-events-width, var(--dota-ui-plus-panel-width))));
        bottom: var(--dota-ui-plus-events-bottom, var(--dota-ui-plus-chat-bottom)) !important;
        width: var(--dota-ui-plus-events-width, var(--dota-ui-plus-panel-width));
        height: var(--dota-ui-plus-events-height, var(--dota-ui-plus-panel-height));
        min-width: min(220px, var(--dota-ui-plus-panel-side-available));
        min-height: var(--dota-ui-plus-panel-height);
        max-width: min(560px, var(--dota-ui-plus-panel-side-available));
        max-height: var(--dota-ui-plus-panel-height);
        z-index: 1006;
        display: flex;
        flex-direction: column;
        pointer-events: none;
        font-family: "Friz Quadrata", "Palatino Linotype", serif;
      }

      #dota-ui-plus-events-panel.dota-ui-plus-empty {
        display: none;
      }

      #dota-ui-plus-events-history {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding: 4px 6px;
        pointer-events: auto;
        touch-action: pan-y;
        scrollbar-width: thin;
        background-color: rgba(0, 0, 0, 0.55);
        border-radius: 3px;
        transition: background-color 0.6s ease-out;
      }

      #dota-ui-plus-events-history.faded {
        background-color: rgba(0, 0, 0, 0.165);
      }

      #dota-ui-plus-events-history.faded:hover {
        background-color: rgba(0, 0, 0, 0.55);
      }

      #dota-ui-plus-events-history.faded .dota-ui-plus-event-msg {
        opacity: 0.3;
      }

      #dota-ui-plus-events-history:hover .dota-ui-plus-event-msg {
        opacity: 1;
      }

      #dota-ui-plus-events-history::-webkit-scrollbar {
        width: 6px;
      }

      #dota-ui-plus-events-history::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.1);
        border-radius: 3px;
      }

      .dota-ui-plus-event-msg {
        box-sizing: border-box;
        width: 100%;
        margin: 2px 0;
        padding: 2px 6px;
        border-left: 2px solid rgba(252, 211, 18, 0.52);
        border-radius: 3px;
        background: transparent;
        color: #e8dcc8;
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 13px;
        line-height: 1.35;
        overflow: hidden;
        white-space: nowrap;
        transition: opacity 0.6s ease-out;
      }

      .dota-ui-plus-event-group {
        display: flex;
        flex-direction: column;
        gap: 2px;
        margin: 2px 0;
      }

      .dota-ui-plus-event-group .dota-ui-plus-event-msg {
        margin: 0;
      }

      .dota-ui-plus-event-game-end-title {
        background: rgba(34, 25, 4, 0.74);
      }

      .dota-ui-plus-event-mvp-row {
        width: calc(100% - 12px);
        margin-left: 12px !important;
        background: rgba(0, 0, 0, 0.48);
      }

      .dota-ui-plus-event-rank-icon,
      .dota-ui-plus-event-skill-icon,
      .dota-ui-plus-event-class-icon {
        flex: 0 0 auto;
        width: 18px;
        height: 18px;
        object-fit: contain;
        border: 0;
        border-radius: 0;
        background: transparent;
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.72));
        pointer-events: none;
      }

      .dota-ui-plus-event-skill-icon,
      .dota-ui-plus-event-class-icon {
        border-radius: 2px;
        box-shadow: 0 0 0 1px rgba(252, 211, 18, 0.38);
      }

      .dota-ui-plus-event-hero-level {
        flex: 0 0 auto;
        min-width: 24px;
        box-sizing: border-box;
        padding: 1px 4px;
        border: 1px solid rgba(252, 211, 18, 0.44);
        border-radius: 2px;
        background: rgba(0, 0, 0, 0.5);
        color: #fcd312;
        font-size: 10px;
        line-height: 1.2;
        text-align: center;
      }

      .dota-ui-plus-event-text {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .dota-ui-plus-event-msg.ability .dota-ui-plus-event-text {
        flex: 0 1 auto;
      }

      .dota-ui-plus-event-name {
        color: #fcd312;
      }

      .dota-ui-plus-event-name.human {
        color: #66aaff;
      }

      .dota-ui-plus-event-name.orc {
        color: #ff6666;
      }

      .dota-ui-plus-event-name.spectator {
        color: #f0f0f0;
      }

      .dota-ui-plus-event-player-name {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .dota-ui-plus-event-choice-icons {
        flex: 0 0 auto;
        display: inline-flex;
        align-items: center;
        gap: 3px;
        color: rgba(232, 220, 200, 0.68);
        white-space: nowrap;
      }

      .dota-ui-plus-event-choice-bracket {
        font-size: 12px;
        line-height: 1;
      }

      .dota-ui-plus-event-choice-icon {
        width: 16px;
        height: 16px;
        opacity: 0.88;
      }

      .dota-ui-plus-event-mvp-label,
      .dota-ui-plus-event-mmr-change {
        flex: 0 0 auto;
        white-space: nowrap;
      }

      .dota-ui-plus-event-mvp-label {
        color: rgba(232, 220, 200, 0.76);
      }

      .dota-ui-plus-event-mmr-change {
        color: rgba(232, 220, 200, 0.78);
        font-variant-numeric: tabular-nums;
      }

      .dota-ui-plus-event-mmr-change.positive {
        color: #7ce38a;
      }

      .dota-ui-plus-event-mmr-change.negative {
        color: #ff8f7d;
      }

      .dota-ui-plus-event-mmr-change.pending {
        color: rgba(232, 220, 200, 0.54);
      }

      .dota-ui-plus-event-skill-level {
        flex: 0 0 auto;
        color: #fcd312;
      }

      .dota-ui-plus-event-kill-label {
        color: #fcd312;
        font-weight: bold;
      }

      .dota-ui-plus-event-msg.kill_streak .dota-ui-plus-event-kill-label {
        color: #ff9f43;
      }

      #killfeed .dota-ui-plus-kf-label {
        color: #fcd312;
        font-weight: bold;
        font-style: normal;
      }

      #killfeed .dota-ui-plus-kf-entry.streak .dota-ui-plus-kf-label {
        color: #ff9f43;
      }

      @media (max-width: 600px) {
        :root {
          --dota-ui-plus-hud-width: 100vw;
          --dota-ui-plus-hud-height: ${HUD_LAYOUT.mobileHeight}px;
          --dota-ui-plus-mobile-chat-join-offset: 58px;
          --dota-ui-plus-chat-bottom: calc(var(--dota-ui-plus-hud-height) + var(--dota-ui-plus-mobile-chat-join-offset) + env(safe-area-inset-bottom, 0px));
          --dota-ui-plus-camera-bottom: ${HUD_LAYOUT.mobileHeight + 20}px;
          --dota-ui-plus-panel-edge-gutter: 10px;
          --dota-ui-plus-mobile-chat-right-edge: calc(100vw - var(--dota-ui-plus-mobile-command-right, max(10px, env(safe-area-inset-right, 0px))) - var(--dota-ui-plus-mobile-command-size, 64px) - 5px);
          --dota-ui-plus-panel-width-mobile: max(0px, calc(var(--dota-ui-plus-mobile-chat-right-edge) - var(--dota-ui-plus-panel-edge-gutter)));
          --dota-ui-plus-panel-height-mobile: var(--dota-ui-plus-hud-height);
        }

        html[data-dota-ui-plus-mobile-join-visible="0"] {
          --dota-ui-plus-mobile-chat-join-offset: 0px;
        }

        #chat-panel {
          left: var(--dota-ui-plus-panel-edge-gutter) !important;
        }

        #chat-panel.dota-ui-plus-resizable {
          width: var(--dota-ui-plus-panel-width-mobile) !important;
          height: var(--dota-ui-plus-chat-height-mobile, var(--dota-ui-plus-panel-height-mobile)) !important;
          min-width: var(--dota-ui-plus-panel-width-mobile);
          min-height: var(--dota-ui-plus-panel-height-mobile);
          max-width: var(--dota-ui-plus-panel-width-mobile);
          max-height: var(--dota-ui-plus-panel-height-mobile);
        }

        #camera-buttons {
          position: fixed !important;
          left: auto !important;
          right: var(--dota-ui-plus-mobile-command-right, max(10px, env(safe-area-inset-right, 0px))) !important;
          top: calc(var(--dota-ui-plus-mobile-command-top, 86px) + var(--dota-ui-plus-mobile-command-stack-height, 210px) + var(--dota-ui-plus-mobile-command-gap, 9px)) !important;
          bottom: auto !important;
          transform: none !important;
          /* Below the game-over overlay (1500) — #camera-buttons is a body-level
             node, so unlike the HUD-nested command buttons a higher z-index here
             would float the Focus button above the end game screen. */
          z-index: 1499 !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: flex-start !important;
          gap: var(--dota-ui-plus-mobile-command-gap, 9px) !important;
          width: var(--dota-ui-plus-mobile-command-size, 64px) !important;
          height: auto !important;
          min-width: var(--dota-ui-plus-mobile-command-size, 64px) !important;
          margin: 0 !important;
          padding: 0 !important;
          border: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          pointer-events: auto !important;
        }

        #camera-buttons #cam-snap {
          position: relative !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          width: calc(var(--dota-ui-plus-mobile-command-size, 64px) - 8px) !important;
          height: calc(var(--dota-ui-plus-mobile-command-size, 64px) - 8px) !important;
          min-width: calc(var(--dota-ui-plus-mobile-command-size, 64px) - 8px) !important;
          min-height: calc(var(--dota-ui-plus-mobile-command-size, 64px) - 8px) !important;
          margin: 0 !important;
          padding: 0 !important;
          box-sizing: border-box !important;
          border: 2px solid #8f6bff !important;
          border-radius: 15px !important;
          background:
            radial-gradient(circle at 34% 24%, rgba(255, 255, 255, 0.22), transparent 25%),
            linear-gradient(180deg, rgba(65, 42, 112, 0.98), rgba(22, 14, 42, 0.98)) !important;
          color: #eadcff !important;
          box-shadow:
            inset 0 0 0 1px rgba(255, 255, 255, 0.08),
            inset 0 -8px 14px rgba(0, 0, 0, 0.36),
            0 6px 16px rgba(0, 0, 0, 0.62) !important;
          font: 900 22px/1 Arial, sans-serif !important;
          text-shadow: 0 1px 3px #000 !important;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        #dota-ui-plus-events-panel {
          display: none !important;
          right: var(--dota-ui-plus-panel-edge-gutter);
          width: min(var(--dota-ui-plus-events-width-mobile, var(--dota-ui-plus-panel-width-mobile)), calc(50vw - 9px));
          height: var(--dota-ui-plus-events-height-mobile, var(--dota-ui-plus-panel-height-mobile));
          min-width: min(140px, calc(50vw - 9px));
          max-width: calc(50vw - 9px);
          min-height: var(--dota-ui-plus-panel-height-mobile);
          max-height: var(--dota-ui-plus-panel-height-mobile);
        }

        #chat-panel.dota-ui-plus-resizable .dota-ui-plus-chat-time {
          display: inline-block;
          margin: 0 5px 0 0;
          font-size: 9px;
        }

        #dota-ui-plus-events-panel .dota-ui-plus-event-time {
          display: block;
          margin: 0 0 1px;
          font-size: 9px;
        }

        .dota-ui-plus-event-msg {
          font-size: 12px;
          padding: 2px 5px;
          gap: 4px;
        }

        .dota-ui-plus-event-rank-icon,
        .dota-ui-plus-event-skill-icon,
        .dota-ui-plus-event-class-icon {
          width: 15px;
          height: 15px;
        }

        .dota-ui-plus-event-hero-level {
          min-width: 21px;
          padding: 1px 3px;
          font-size: 9px;
        }
      }
    `;

    (document.head || document.documentElement).appendChild(style);
  }

  function installChatVisibilityControls(panel) {
    if (!(panel instanceof HTMLElement)) return;

    ensureChatToggleButton(panel);
    if (panel.dataset.dotaUiPlusChatVisibilityControls === "1") {
      syncChatPanelVisibilityMode(panel);
      return;
    }

    panel.dataset.dotaUiPlusChatVisibilityControls = "1";
    const refreshVisibility = () => {
      if (isMobileCleanLayout()) showChatPanelTemporarily(panel, { resetTimer: true });
    };
    panel.addEventListener("pointerdown", refreshVisibility);
    panel.addEventListener("focusin", refreshVisibility);
    panel.addEventListener("input", refreshVisibility);
    panel.addEventListener("keydown", refreshVisibility);

    const history = panel.querySelector("#chat-history");
    if (history instanceof HTMLElement) {
      history.addEventListener("scroll", refreshVisibility, { passive: true });
    }

    const sync = () => syncChatPanelVisibilityMode(panel);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    sync();
  }

  function ensureChatToggleButton(panel = document.getElementById("chat-panel")) {
    if (!document.body) return null;

    let button = document.getElementById("dota-ui-plus-chat-toggle");
    if (button instanceof HTMLButtonElement) {
      updateChatToggleButtonState(panel, button);
      return button;
    }

    if (button instanceof HTMLElement) button.remove();
    button = document.createElement("button");
    button.id = "dota-ui-plus-chat-toggle";
    button.type = "button";
    button.title = "Show chat";
    button.setAttribute("aria-label", "Show chat");
    button.setAttribute("aria-controls", "chat-panel");

    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      event.stopPropagation();
    });
    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      showChatPanelTemporarily(document.getElementById("chat-panel"), {
        resetTimer: true,
        stickToBottom: true
      });
    });

    document.body.appendChild(button);
    updateChatToggleButtonState(panel, button);
    return button;
  }

  function syncChatPanelVisibilityMode(panel = document.getElementById("chat-panel")) {
    if (!(panel instanceof HTMLElement)) return;

    ensureChatToggleButton(panel);
    const clean = isMobileCleanLayout();
    const wasClean = panel.dataset.dotaUiPlusChatCleanMode === "1";
    panel.dataset.dotaUiPlusChatCleanMode = clean ? "1" : "0";

    if (!clean) {
      clearChatHistoryHideTimer();
      setChatPanelHidden(panel, false);
      return;
    }

    if (!wasClean) {
      if (hasRenderedChatMessages(panel)) {
        showChatPanelTemporarily(panel, { resetTimer: true, stickToBottom: true });
      } else {
        setChatPanelHidden(panel, true);
      }
      return;
    }

    updateChatToggleButtonState(panel);
  }

  function showChatPanelTemporarily(panel = document.getElementById("chat-panel"), options = {}) {
    if (!(panel instanceof HTMLElement)) return;

    setChatPanelHidden(panel, false);

    const history = panel.querySelector("#chat-history");
    if (history instanceof HTMLElement) {
      history.classList.remove("faded");
      if (options.stickToBottom === true) restoreChatHistoryBottomIfNeeded(history, true);
    }

    if (isMobileCleanLayout() && options.resetTimer !== false) {
      scheduleChatPanelHide(panel);
    }
  }

  function scheduleChatPanelHide(panel = document.getElementById("chat-panel"), delayMs = 5000) {
    if (!(panel instanceof HTMLElement) || !isMobileCleanLayout()) return;

    clearChatHistoryHideTimer();
    chatHistoryFadeTimer = window.setTimeout(() => {
      chatHistoryFadeTimer = null;
      if (!(panel instanceof HTMLElement) || !isMobileCleanLayout()) return;
      if (isChatPanelBusy(panel)) {
        scheduleChatPanelHide(panel, 1000);
        return;
      }

      setChatPanelHidden(panel, true);
    }, delayMs);
  }

  function clearChatHistoryHideTimer() {
    if (chatHistoryFadeTimer === null) return;
    window.clearTimeout(chatHistoryFadeTimer);
    chatHistoryFadeTimer = null;
  }

  function setChatPanelHidden(panel, hidden) {
    if (!(panel instanceof HTMLElement)) return;

    const shouldHide = hidden === true && isMobileCleanLayout();
    panel.classList.toggle("dota-ui-plus-chat-hidden", shouldHide);

    const history = panel.querySelector("#chat-history");
    if (history instanceof HTMLElement && shouldHide) history.classList.remove("faded");

    if (document.documentElement) {
      document.documentElement.dataset.dotaUiPlusChatHidden = shouldHide ? "1" : "0";
    }
    updateChatToggleButtonState(panel);
  }

  function updateChatToggleButtonState(panel = document.getElementById("chat-panel"), button = document.getElementById("dota-ui-plus-chat-toggle")) {
    if (!(button instanceof HTMLElement)) return;

    const hidden = panel instanceof HTMLElement && panel.classList.contains("dota-ui-plus-chat-hidden");
    button.setAttribute("aria-expanded", hidden ? "false" : "true");
  }

  function isChatPanelBusy(panel) {
    if (!(panel instanceof HTMLElement)) return false;
    if (panel.classList.contains("dota-ui-plus-resizing")) return true;

    const active = document.activeElement;
    return active instanceof Element && panel.contains(active);
  }

  function hasRenderedChatMessages(panel) {
    if (!(panel instanceof HTMLElement)) return false;

    return !!panel.querySelector("#chat-history .chat-msg");
  }

  function isMobileCleanLayout() {
    return document.documentElement?.dataset.dotaUiPlusMobileClean === "1";
  }

  function installChatTimestampObserver(panel) {
    if (!(panel instanceof HTMLElement) || panel.dataset.dotaUiPlusChatTimestamps === "1") return;

    const history = panel.querySelector("#chat-history");
    if (!(history instanceof HTMLElement)) return;

    panel.dataset.dotaUiPlusChatTimestamps = "1";
    syncPersistedChatHistory(history);
    annotateChatHistory(history, { resetFade: true });
    rememberChatHistoryScrollMetrics(history);
    history.addEventListener("scroll", () => rememberChatHistoryScrollMetrics(history), { passive: true });

    const observer = new MutationObserver(() => {
      annotateChatHistory(history, { stickToBottom: shouldStickChatHistoryToBottom(history) });
    });
    observer.observe(history, { childList: true });
  }

  function annotateChatHistory(history = document.getElementById("chat-history"), options = {}) {
    if (!(history instanceof HTMLElement)) return;
    if (chatHistorySyncing) return;
    const stickToBottom = options.stickToBottom === true || shouldStickChatHistoryToBottom(history);

    const messages = Array.from(history.children)
      .filter(child => child instanceof HTMLElement && child.classList.contains("chat-msg"));

    for (let index = messages.length - 1; index >= 0; index -= 1) {
      annotateChatMessage(messages[index]);
    }

    let persistedChanged = false;
    for (const message of messages) {
      if (persistRenderedChatMessage(message)) persistedChanged = true;
    }

    if (persistedChanged) persistChatMessages();
    removeDuplicateRestoredChatMessages(history);
    syncPersistedChatHistory(history, { stickToBottom });
    updateChatHistoryFade(history, { reset: options.resetFade === true || persistedChanged });
    restoreChatHistoryBottomIfNeeded(history, stickToBottom);
    rememberChatHistoryScrollMetrics(history);
  }

  function updateChatHistoryFade(history = document.getElementById("chat-history"), options = {}) {
    if (!(history instanceof HTMLElement)) return;
    const panel = history.closest("#chat-panel");

    if (!history.querySelector(".chat-msg")) {
      history.classList.remove("faded");
      clearChatHistoryHideTimer();
      if (isMobileCleanLayout() && panel instanceof HTMLElement) {
        setChatPanelHidden(panel, true);
      }
      return;
    }

    if (options.reset !== true) return;

    if (isMobileCleanLayout() && panel instanceof HTMLElement) {
      showChatPanelTemporarily(panel, { resetTimer: true, stickToBottom: true });
      return;
    }

    history.classList.remove("faded");
    clearChatHistoryHideTimer();

    chatHistoryFadeTimer = window.setTimeout(() => {
      chatHistoryFadeTimer = null;
      history.classList.add("faded");
    }, 5000);
  }

  function annotateChatMessage(message) {
    if (!(message instanceof HTMLElement)) return;
    if (message.dataset.dotaUiPlusTimestampSource === "ws") return;

    const matchedTimestamp = findMatchingChatMessageTimestamp(message);
    if (matchedTimestamp !== null) {
      setMessageTimestamp(message, matchedTimestamp, "ws", "dota-ui-plus-chat-time");
      return;
    }

    if (message.dataset.dotaUiPlusTimestamp) return;
    setMessageTimestamp(message, Date.now(), "observed", "dota-ui-plus-chat-time");
  }

  function rememberChatMessageTimestamps(rawMessages) {
    let hasNewMetadata = false;
    let hasNewMessage = false;

    for (const rawMessage of rawMessages) {
      const metadata = normalizeChatMessageMetadata(rawMessage);
      if (!metadata) continue;

      const metadataKey = buildChatMetadataKey(metadata);
      if (chatMessageMetadataKeys.has(metadataKey)) continue;

      chatMessageMetadataKeys.add(metadataKey);
      hasNewMetadata = true;
      CHAT_MESSAGE_TIMESTAMPS.push(metadata);
      if (rememberPersistedChatMessage(metadata)) hasNewMessage = true;
    }

    while (CHAT_MESSAGE_TIMESTAMPS.length > CHAT_MESSAGE_TIMESTAMP_MAX_ENTRIES) {
      CHAT_MESSAGE_TIMESTAMPS.shift();
    }
    trimSetToRecentEntries(chatMessageMetadataKeys, CHAT_MESSAGE_TIMESTAMP_MAX_ENTRIES * 2);

    if (hasNewMessage) {
      persistChatMessages();
    }
    if (hasNewMetadata || hasNewMessage) annotateChatHistory(undefined, { resetFade: hasNewMessage });
  }

  function normalizeChatMessageMetadata(rawMessage) {
    if (!rawMessage || typeof rawMessage !== "object") return null;
    if (rawMessage.kind === "kill" || typeof rawMessage.text !== "string") return null;
    const timestamp = parseTimestampMs(rawMessage.timestamp);
    const messageId = typeof rawMessage.id === "string" || typeof rawMessage.id === "number"
      ? String(rawMessage.id)
      : "";

    return {
      messageId,
      sender: normalizeChatSignatureText(rawMessage.sender),
      text: normalizeChatSignatureText(rawMessage.text),
      scope: rawMessage.scope === "team" ? "team" : "all",
      faction: normalizeChatMessageFaction(rawMessage.faction),
      timestamp: timestamp ?? Date.now(),
      metadataKey: [
        messageId ? `id:${messageId}` : "",
        timestamp !== null ? Math.round(timestamp) : "",
        rawMessage.scope === "team" ? "team" : "all",
        normalizeChatSignatureText(rawMessage.sender),
        normalizeChatSignatureText(rawMessage.text)
      ].join("|")
    };
  }

  function buildChatMetadataKey(message) {
    if (typeof message?.metadataKey === "string" && message.metadataKey) return message.metadataKey;

    const timestamp = parseTimestampMs(message?.timestamp);
    return [
      timestamp !== null ? Math.round(timestamp) : "",
      message?.scope === "team" ? "team" : "all",
      normalizeChatSignatureText(message?.sender),
      normalizeChatSignatureText(message?.text)
    ].join("|");
  }

  function normalizeChatMessageFaction(faction) {
    if (faction === "human" || faction === "orc") return faction;
    return "spectator";
  }

  function findMatchingChatMessageTimestamp(message) {
    const signature = readChatMessageSignature(message);
    if (!signature) return null;

    for (let index = CHAT_MESSAGE_TIMESTAMPS.length - 1; index >= 0; index -= 1) {
      const metadata = CHAT_MESSAGE_TIMESTAMPS[index];
      if (
        metadata.sender === signature.sender &&
        metadata.text === signature.text &&
        metadata.scope === signature.scope
      ) {
        CHAT_MESSAGE_TIMESTAMPS.splice(index, 1);
        return metadata.timestamp;
      }
    }

    return null;
  }

  function readChatMessageSignature(message) {
    if (!(message instanceof HTMLElement)) return null;

    const sender = normalizeRenderedChatSender(message.querySelector(".chat-sender")?.textContent || "");
    const clone = message.cloneNode(true);
    if (!(clone instanceof HTMLElement)) return null;

    clone.querySelectorAll(".dota-ui-plus-chat-time, .chat-sender, .chat-scope-tag").forEach(element => {
      element.remove();
    });

    return {
      sender,
      text: normalizeChatSignatureText(clone.textContent),
      scope: message.classList.contains("team") ? "team" : "all"
    };
  }

  function normalizeRenderedChatSender(value) {
    return normalizeChatSignatureText(String(value || "").replace(/^\[/, "").replace(/\]$/, ""));
  }

  function normalizeChatSignatureText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function restorePersistedChatMessages() {
    const stored = readJsonStorage(PERSISTED_CHAT_STORAGE_KEY);
    const storedMessages = Array.isArray(stored) ? stored : Array.isArray(stored?.messages) ? stored.messages : [];

    PERSISTED_CHAT_MESSAGES.length = 0;
    const messagesBySignature = new Map();
    for (const message of storedMessages) {
      const normalized = normalizePersistedChatMessage(message);
      if (!normalized) continue;

      const signature = buildChatSemanticSignature(normalized);
      const existing = messagesBySignature.get(signature);
      if (!existing || (parseTimestampMs(normalized.timestamp) ?? Infinity) < (parseTimestampMs(existing.timestamp) ?? Infinity)) {
        messagesBySignature.set(signature, normalized);
      }
    }

    PERSISTED_CHAT_MESSAGES.push(...Array.from(messagesBySignature.values()).map(message => ({
      ...message,
      restoreEligible: true
    })));
    trimPersistedList(PERSISTED_CHAT_MESSAGES, PERSISTED_MESSAGE_MAX_ENTRIES);
    if (PERSISTED_CHAT_MESSAGES.length !== storedMessages.length) persistChatMessages();
  }

  function normalizePersistedChatMessage(message) {
    if (!message || typeof message !== "object") return null;
    const text = normalizeChatSignatureText(message.text);
    if (!text) return null;

    return {
      sender: normalizeChatSignatureText(message.sender),
      text,
      scope: message.scope === "team" ? "team" : "all",
      faction: normalizeChatMessageFaction(message.faction),
      timestamp: parseTimestampMs(message.timestamp) ?? Date.now(),
      restoreEligible: message.restoreEligible === true
    };
  }

  function rememberPersistedChatMessage(message) {
    const normalized = normalizePersistedChatMessage(message);
    if (!normalized) return false;

    const signature = buildChatPersistenceSignature(normalized);
    const existingIndex = PERSISTED_CHAT_MESSAGES.findIndex(candidate => buildChatPersistenceSignature(candidate) === signature);
    if (existingIndex >= 0) {
      PERSISTED_CHAT_MESSAGES[existingIndex] = {
        ...PERSISTED_CHAT_MESSAGES[existingIndex],
        ...normalized
      };
      return false;
    }

    PERSISTED_CHAT_MESSAGES.push({
      ...normalized,
      restoreEligible: false
    });
    trimPersistedList(PERSISTED_CHAT_MESSAGES, PERSISTED_MESSAGE_MAX_ENTRIES);
    return true;
  }

  function persistRenderedChatMessage(message) {
    if (!(message instanceof HTMLElement) || !message.classList.contains("chat-msg")) return false;

    const signature = readChatMessageSignature(message);
    if (!signature?.text) return false;
    if (message.dataset.dotaUiPlusTimestampSource !== "ws" && hasPersistedChatSemanticMatch(signature)) return false;

    return rememberPersistedChatMessage({
      ...signature,
      faction: readRenderedChatMessageFaction(message),
      timestamp: parseTimestampMs(message.dataset.dotaUiPlusTimestamp) ?? Date.now()
    });
  }

  function readRenderedChatMessageFaction(message) {
    const sender = message.querySelector(".chat-sender");
    if (sender instanceof HTMLElement) {
      if (sender.classList.contains("human")) return "human";
      if (sender.classList.contains("orc")) return "orc";
    }

    return "spectator";
  }

  function persistChatMessages() {
    writeJsonStorage(PERSISTED_CHAT_STORAGE_KEY, PERSISTED_CHAT_MESSAGES.slice(-PERSISTED_MESSAGE_MAX_ENTRIES));
  }

  function syncPersistedChatHistory(history = document.getElementById("chat-history"), options = {}) {
    if (!(history instanceof HTMLElement) || chatHistorySyncing) return;
    if (PERSISTED_CHAT_MESSAGES.length === 0) return;

    chatHistorySyncing = true;
    try {
      const stickToBottom = options.stickToBottom === true || shouldStickChatHistoryToBottom(history);
      const existingRows = new Map();

      Array.from(history.children).forEach(child => {
        if (!(child instanceof HTMLElement) || !child.classList.contains("chat-msg")) return;
        const signature = getRenderedChatSemanticSignature(child);
        if (!signature) return;
        existingRows.set(signature, (existingRows.get(signature) ?? 0) + 1);
      });

      for (const message of getRestorableChatMessages()) {
        const signature = buildChatSemanticSignature(message);
        const existingCount = existingRows.get(signature) ?? 0;
        if (existingCount > 0) {
          existingRows.set(signature, existingCount - 1);
          continue;
        }

        history.insertBefore(renderPersistedChatMessage(message), findChatHistoryInsertBefore(history, message.timestamp));
      }

      removeDuplicateRestoredChatMessages(history);
      trimChatHistoryToPersistedLimit(history);
      restoreChatHistoryBottomIfNeeded(history, stickToBottom);
    } finally {
      chatHistorySyncing = false;
    }
  }

  function shouldStickChatHistoryToBottom(history) {
    if (!(history instanceof HTMLElement)) return false;
    if (isChatHistoryAtBottom(history)) return true;

    const previousScrollHeight = finiteNumber(history.dataset.dotaUiPlusPreviousScrollHeight);
    if (previousScrollHeight === null || previousScrollHeight <= 0) return false;

    return history.scrollTop + history.clientHeight >= previousScrollHeight - 10;
  }

  function isChatHistoryAtBottom(history) {
    if (!(history instanceof HTMLElement)) return false;
    return history.scrollTop + history.clientHeight >= history.scrollHeight - 10;
  }

  function restoreChatHistoryBottomIfNeeded(history, stickToBottom) {
    if (!(history instanceof HTMLElement) || stickToBottom !== true) return;

    history.scrollTop = history.scrollHeight;
    window.requestAnimationFrame(() => {
      history.scrollTop = history.scrollHeight;
      rememberChatHistoryScrollMetrics(history);
    });
  }

  function rememberChatHistoryScrollMetrics(history) {
    if (!(history instanceof HTMLElement)) return;
    history.dataset.dotaUiPlusPreviousScrollHeight = String(Math.round(history.scrollHeight));
  }

  function findChatHistoryInsertBefore(history, timestamp) {
    const normalizedTimestamp = parseTimestampMs(timestamp) ?? 0;
    return Array.from(history.children).find(child => {
      if (!(child instanceof HTMLElement) || !child.classList.contains("chat-msg")) return false;
      const childTimestamp = parseTimestampMs(child.dataset.dotaUiPlusTimestamp) ?? 0;
      return childTimestamp > normalizedTimestamp;
    }) || null;
  }

  function renderPersistedChatMessage(message) {
    const row = document.createElement("div");
    row.className = message.scope === "team" ? "chat-msg team" : "chat-msg";
    row.dataset.dotaUiPlusRestoredChat = "1";
    row.dataset.dotaUiPlusChatSignature = buildChatPersistenceSignature(message);

    if (message.scope === "team") {
      const scope = document.createElement("span");
      scope.className = "chat-scope-tag";
      scope.textContent = "[Team]";
      row.appendChild(scope);
      row.appendChild(document.createTextNode(" "));
    }

    const sender = document.createElement("span");
    sender.className = `chat-sender ${message.faction || "spectator"}`;
    sender.textContent = `[${message.sender}]`;
    row.appendChild(sender);
    row.appendChild(document.createTextNode(` ${message.text}`));
    setMessageTimestamp(row, message.timestamp, "stored", "dota-ui-plus-chat-time");
    return row;
  }

  function removeDuplicateRestoredChatMessages(history) {
    if (!(history instanceof HTMLElement)) return;

    const nativeCounts = new Map();
    const desiredCounts = new Map();
    const keptRestoredCounts = new Map();

    for (const message of getRestorableChatMessages()) {
      incrementCount(desiredCounts, buildChatSemanticSignature(message));
    }

    Array.from(history.children).forEach(child => {
      if (!(child instanceof HTMLElement) || !child.classList.contains("chat-msg")) return;

      const signature = getRenderedChatSemanticSignature(child);
      if (!signature) return;

      if (child.dataset.dotaUiPlusRestoredChat !== "1") {
        incrementCount(nativeCounts, signature);
      }
    });

    Array.from(history.children).forEach(child => {
      if (!(child instanceof HTMLElement) || !child.classList.contains("chat-msg")) return;
      if (child.dataset.dotaUiPlusRestoredChat !== "1") return;

      const signature = getRenderedChatSemanticSignature(child);
      if (!signature) return;

      const desiredRestoredCount = Math.max(0, (desiredCounts.get(signature) ?? 0) - (nativeCounts.get(signature) ?? 0));
      const keptCount = keptRestoredCounts.get(signature) ?? 0;
      if (keptCount >= desiredRestoredCount) {
        child.remove();
        return;
      }

      keptRestoredCounts.set(signature, keptCount + 1);
    });
  }

  function trimChatHistoryToPersistedLimit(history) {
    const messages = Array.from(history.children)
      .filter(child => child instanceof HTMLElement && child.classList.contains("chat-msg"));

    while (messages.length > PERSISTED_MESSAGE_MAX_ENTRIES) {
      const oldest = messages.shift();
      if (oldest instanceof HTMLElement) oldest.remove();
    }
  }

  function getRenderedChatPersistenceSignature(message) {
    if (!(message instanceof HTMLElement)) return "";
    if (message.dataset.dotaUiPlusChatSignature) return message.dataset.dotaUiPlusChatSignature;

    const signature = readChatMessageSignature(message);
    if (!signature?.text) return "";

    return buildChatPersistenceSignature({
      ...signature,
      timestamp: parseTimestampMs(message.dataset.dotaUiPlusTimestamp) ?? 0
    });
  }

  function getRestorableChatMessages() {
    return PERSISTED_CHAT_MESSAGES.filter(message => message.restoreEligible === true);
  }

  function getRenderedChatSemanticSignature(message) {
    if (!(message instanceof HTMLElement)) return "";

    const signature = readChatMessageSignature(message);
    if (!signature?.text) return "";
    return buildChatSemanticSignature(signature);
  }

  function buildChatSemanticSignature(message) {
    return [
      message?.scope === "team" ? "team" : "all",
      normalizeChatSignatureText(message?.sender),
      normalizeChatSignatureText(message?.text)
    ].join("|");
  }

  function buildChatPersistenceSignature(message) {
    return [
      Math.round(parseTimestampMs(message?.timestamp) ?? 0),
      message?.scope === "team" ? "team" : "all",
      normalizeChatSignatureText(message?.sender),
      normalizeChatSignatureText(message?.text)
    ].join("|");
  }

  function hasPersistedChatSemanticMatch(message) {
    const signature = buildChatSemanticSignature(message);
    return PERSISTED_CHAT_MESSAGES.some(candidate => buildChatSemanticSignature(candidate) === signature);
  }

  function incrementCount(counts, key) {
    if (!key) return;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  function installGameEventFeed() {
    if (window.__dotaUiPlusGameEventFeedInstalled) return;
    window.__dotaUiPlusGameEventFeedInstalled = true;

    injectChatStyles();

    const start = () => {
      ensureGameEventFeedPanel();
      renderGameEventFeed();
    };

    if (document.body) start();
    else window.addEventListener("DOMContentLoaded", start, { once: true });
  }

  function ensureGameEventFeedPanel() {
    if (!document.body) return null;

    let panel = document.getElementById("dota-ui-plus-events-panel");
    if (!(panel instanceof HTMLElement)) {
      panel = document.createElement("div");
      panel.id = "dota-ui-plus-events-panel";
      panel.setAttribute("aria-label", "Game events");
      document.body.appendChild(panel);
    } else if (panel.parentElement !== document.body) {
      document.body.appendChild(panel);
    }

    let history = panel.querySelector("#dota-ui-plus-events-history");
    if (!(history instanceof HTMLElement)) {
      history = document.createElement("div");
      history.id = "dota-ui-plus-events-history";
      panel.appendChild(history);
    }

    panel.classList.toggle("dota-ui-plus-empty", GAME_EVENT_FEED.entries.length === 0);
    document.body.classList.toggle("dota-ui-plus-events-visible", GAME_EVENT_FEED.entries.length > 0);
    if (panel.dataset.dotaUiPlusResizable !== "1") makeEventsResizable(panel);
    return history;
  }

  function restorePersistedGameEventFeed() {
    const stored = readJsonStorage(PERSISTED_GAME_EVENT_FEED_STORAGE_KEY);
    const storedEntries = Array.isArray(stored) ? stored : Array.isArray(stored?.entries) ? stored.entries : [];
    const entries = storedEntries
      .map(normalizePersistedGameEventEntry)
      .filter(Boolean);

    GAME_EVENT_FEED.entries = entries.slice(-GAME_EVENT_FEED_MAX_ENTRIES);
  }

  function normalizePersistedGameEventEntry(entry) {
    if (!entry || typeof entry !== "object") return null;

    const kind = entry.kind === "ability" ||
      entry.kind === "join" ||
      entry.kind === "game_end" ||
      entry.kind === "kill" ||
      entry.kind === "multi_kill" ||
      entry.kind === "kill_streak"
      ? entry.kind
      : null;
    if (!kind) return null;

    const timestamp = parseTimestampMs(entry.timestamp) ?? Date.now();
    if (kind === "game_end") {
      return {
        kind,
        timestamp,
        winner: normalizeFaction(entry.winner),
        winnerLabel: typeof entry.winnerLabel === "string" ? entry.winnerLabel : formatFactionTeam(entry.winner),
        mvps: Array.isArray(entry.mvps) ? entry.mvps.map(normalizePersistedMvpEntry).filter(Boolean) : [],
        signature: typeof entry.signature === "string" ? entry.signature : ""
      };
    }

    const normalized = {
      ...normalizePersistedHeroEventEntry(entry),
      kind,
      timestamp
    };

    if (kind === "join") {
      normalized.action = "joined";
      return normalized;
    }

    if (kind === "kill" || kind === "multi_kill" || kind === "kill_streak") {
      return normalizePersistedKillEventEntry(entry, normalized);
    }

    normalized.abilityDisplayId = typeof entry.abilityDisplayId === "string" ? entry.abilityDisplayId : null;
    normalized.abilityLabel = typeof entry.abilityLabel === "string" ? entry.abilityLabel : null;
    normalized.abilityLevel = finiteNumber(entry.abilityLevel) ?? 0;
    normalized.unchosenAbilityChoices = Array.isArray(entry.unchosenAbilityChoices)
      ? entry.unchosenAbilityChoices.map(normalizePersistedAbilityChoice).filter(Boolean).slice(0, 2)
      : [];
    return normalized;
  }

  function normalizePersistedKillEventEntry(entry, normalized) {
    normalized.label = typeof entry.label === "string" ? entry.label : "";
    normalized.killCount = finiteNumber(entry.killCount) ?? 0;
    normalized.firstBlood = entry.firstBlood === true;
    normalized.multiKillCount = finiteNumber(entry.multiKillCount) ?? 0;
    normalized.streak = finiteNumber(entry.streak) ?? 0;
    normalized.targetHeroName = typeof entry.targetHeroName === "string" ? entry.targetHeroName : "";
    if (normalized.kind === "kill" && !normalized.targetHeroName) return null;
    normalized.targetHeroFaction = normalizeFaction(entry.targetHeroFaction);
    normalized.targetHeroClass = typeof entry.targetHeroClass === "string" ? entry.targetHeroClass : null;
    normalized.targetHeroLevel = finiteNumber(entry.targetHeroLevel) ?? 0;
    normalized.targetHeroMmr = finiteNumber(entry.targetHeroMmr);
    return normalized;
  }

  function normalizePersistedHeroEventEntry(entry) {
    return {
      heroName: typeof entry.heroName === "string" && entry.heroName ? entry.heroName : "Unknown",
      heroFaction: normalizeFaction(entry.heroFaction ?? entry.faction),
      heroClass: typeof entry.heroClass === "string" ? entry.heroClass : null,
      heroLevel: finiteNumber(entry.heroLevel) ?? 0,
      heroMmr: finiteNumber(entry.heroMmr)
    };
  }

  function normalizePersistedMvpEntry(entry) {
    if (!entry || typeof entry !== "object") return null;

    return {
      ...normalizePersistedHeroEventEntry(entry),
      faction: normalizeFaction(entry.faction),
      factionLabel: typeof entry.factionLabel === "string" ? entry.factionLabel : formatFactionTeam(entry.faction),
      totalDamage: finiteNumber(entry.totalDamage) ?? 0,
      kills: finiteNumber(entry.kills) ?? 0,
      deaths: finiteNumber(entry.deaths) ?? 0,
      assists: finiteNumber(entry.assists) ?? 0,
      mmrChange: normalizeGameEndMmrChange(entry.mmrChange),
      placeholder: entry.placeholder === true
    };
  }

  function normalizePersistedAbilityChoice(choice) {
    if (!choice || typeof choice !== "object" || typeof choice.abilityDisplayId !== "string") return null;
    return {
      abilityDisplayId: choice.abilityDisplayId,
      abilityLabel: typeof choice.abilityLabel === "string" ? choice.abilityLabel : titleCaseAbilityId(choice.abilityDisplayId)
    };
  }

  function persistGameEventFeedEntries() {
    writeJsonStorage(PERSISTED_GAME_EVENT_FEED_STORAGE_KEY, GAME_EVENT_FEED.entries.slice(-GAME_EVENT_FEED_MAX_ENTRIES));
  }

  function restorePersistedGameEventJoinState() {
    const stored = readJsonStorage(PERSISTED_GAME_EVENT_JOIN_STATE_STORAGE_KEY);
    if (!stored || typeof stored !== "object") return;

    const savedAt = finiteNumber(stored.savedAt) ?? 0;
    if (!savedAt || Date.now() - savedAt > GAME_EVENT_JOIN_STATE_MAX_AGE_MS) return;

    const previousHeroes = Array.isArray(stored.previousHeroes)
      ? stored.previousHeroes.map(normalizePersistedHeroSnapshot).filter(Boolean)
      : [];

    GAME_EVENT_FEED.initialized = stored.initialized === true;
    GAME_EVENT_FEED.seenHeroNames = new Set(
      Array.isArray(stored.seenHeroNames)
        ? stored.seenHeroNames.filter(name => typeof name === "string" && name)
        : []
    );
    GAME_EVENT_FEED.previousHeroesByName = new Map(previousHeroes.map(hero => [hero.name, hero]));
    GAME_EVENT_FEED.awaitingNewGameJoinReset = stored.awaitingNewGameJoinReset === true;
    GAME_EVENT_FEED.gameEndedAt = finiteNumber(stored.gameEndedAt) ?? 0;
    GAME_EVENT_FEED.endedRosterSignature = typeof stored.endedRosterSignature === "string"
      ? stored.endedRosterSignature
      : "";
  }

  function persistGameEventJoinState(options = {}) {
    const force = options.force === true;
    const now = Date.now();
    const elapsed = now - gameEventJoinStatePersistedAt;

    if (!force && elapsed < GAME_EVENT_JOIN_STATE_PERSIST_MIN_INTERVAL_MS) {
      if (gameEventJoinStatePersistTimer === null) {
        gameEventJoinStatePersistTimer = window.setTimeout(() => {
          gameEventJoinStatePersistTimer = null;
          persistGameEventJoinState({ force: true });
        }, Math.max(0, GAME_EVENT_JOIN_STATE_PERSIST_MIN_INTERVAL_MS - elapsed));
      }
      return;
    }

    if (force && gameEventJoinStatePersistTimer !== null) {
      window.clearTimeout(gameEventJoinStatePersistTimer);
      gameEventJoinStatePersistTimer = null;
    }

    gameEventJoinStatePersistedAt = now;
    writeJsonStorage(PERSISTED_GAME_EVENT_JOIN_STATE_STORAGE_KEY, {
      version: 1,
      savedAt: now,
      initialized: GAME_EVENT_FEED.initialized,
      seenHeroNames: Array.from(GAME_EVENT_FEED.seenHeroNames),
      previousHeroes: Array.from(GAME_EVENT_FEED.previousHeroesByName.values()).map(sanitizeHeroSnapshotForPersistence),
      awaitingNewGameJoinReset: GAME_EVENT_FEED.awaitingNewGameJoinReset,
      gameEndedAt: GAME_EVENT_FEED.gameEndedAt,
      endedRosterSignature: GAME_EVENT_FEED.endedRosterSignature
    });
  }

  function sanitizeHeroSnapshotForPersistence(hero) {
    return {
      name: hero?.name || "",
      faction: normalizeFaction(hero?.faction),
      heroClass: typeof hero?.heroClass === "string" ? hero.heroClass : null,
      lane: typeof hero?.lane === "string" ? hero.lane : null,
      level: finiteNumber(hero?.level) ?? 0,
      damage: finiteNumber(hero?.damage) ?? 0,
      totalDamage: getHeroTotalDamage(hero),
      kills: finiteNumber(hero?.kills) ?? 0,
      deaths: finiteNumber(hero?.deaths) ?? 0,
      assists: finiteNumber(hero?.assists) ?? 0,
      abilities: Array.isArray(hero?.abilities)
        ? hero.abilities.map(ability => ({
            id: typeof ability?.id === "string" ? ability.id : "",
            level: finiteNumber(ability?.level) ?? 0
          })).filter(ability => ability.id)
        : [],
      abilityChoices: Array.isArray(hero?.abilityChoices)
        ? hero.abilityChoices.filter(choice => typeof choice === "string" && choice)
        : [],
      skin: typeof hero?.skin === "string" ? hero.skin : null,
      mmr: finiteNumber(hero?.mmr),
      rank: typeof hero?.rank === "string" || typeof hero?.rank === "number" ? hero.rank : null
    };
  }

  function normalizePersistedHeroSnapshot(hero) {
    if (!hero || typeof hero !== "object" || typeof hero.name !== "string" || !hero.name) return null;
    return {
      ...sanitizeHeroSnapshotForPersistence(hero),
      name: hero.name
    };
  }

  function consumeGameEventHeroSnapshot(heroes, timestamp, options = {}) {
    const currentHeroesByName = new Map(heroes.map(hero => [hero.name, hero]));

    if (options.isGameOverSnapshot) {
      GAME_EVENT_FEED.initialized = true;
      GAME_EVENT_FEED.previousHeroesByName = currentHeroesByName;
      heroes.forEach(hero => GAME_EVENT_FEED.seenHeroNames.add(hero.name));
      persistGameEventJoinState({ force: true });
      return;
    }

    const newGameStartedAfterEnd = shouldResetJoinTrackingForSnapshot(heroes);
    if (newGameStartedAfterEnd) {
      closeGameOverOverlayForNewGame();
      resetGameEventJoinTracking();
    }

    const previousHeroesByName = GAME_EVENT_FEED.initialized
      ? GAME_EVENT_FEED.previousHeroesByName
      : new Map();
    GAME_EVENT_FEED.initialized = true;
    const loggedHero = getLoggedPlayerHero(currentHeroesByName);
    let joinStateChanged = false;

    for (const hero of heroes) {
      const previousHero = previousHeroesByName.get(hero.name);

      if (!GAME_EVENT_FEED.seenHeroNames.has(hero.name)) {
        joinStateChanged = true;
        GAME_EVENT_FEED.seenHeroNames.add(hero.name);
        appendGameEventFeedEntry({
          ...buildHeroEventEntryBase(hero, timestamp),
          kind: "join",
          action: "joined"
        });
        playGameSound(PLAYER_JOINED_SOUND_KEY);
      }

      if (previousHero) {
        playLoggedPlayerLevelUpSnapshotSound(hero, previousHero, loggedHero, timestamp);
        if (appendAbilityLevelEvents(hero, previousHero, timestamp)) joinStateChanged = true;
      }
    }

    GAME_EVENT_FEED.previousHeroesByName = currentHeroesByName;
    persistGameEventJoinState({ force: joinStateChanged });
  }

  function playLoggedPlayerLevelUpSnapshotSound(hero, previousHero, loggedHero, timestamp) {
    if (!loggedHero || !hero?.name || !previousHero?.name) return;
    if (normalizeKillAnnouncerPlayerName(hero.name) !== normalizeKillAnnouncerPlayerName(loggedHero.name)) return;

    const previousLevel = finiteNumber(previousHero.level) ?? 0;
    const currentLevel = finiteNumber(hero.level) ?? 0;
    if (previousLevel <= 0 || currentLevel <= previousLevel) return;

    playLoggedPlayerLevelUpSoundOnce(hero, timestamp);
  }

  function shouldResetJoinTrackingForSnapshot(heroes) {
    if (hasHeroProgressReset(heroes, GAME_EVENT_FEED.previousHeroesByName)) return true;
    if (!GAME_EVENT_FEED.awaitingNewGameJoinReset) return false;
    if (!Array.isArray(heroes) || heroes.length === 0) return true;
    if (isFreshGameHeroSnapshot(heroes)) return true;

    return !!GAME_EVENT_FEED.endedRosterSignature &&
      buildHeroRosterSignature(heroes) !== GAME_EVENT_FEED.endedRosterSignature;
  }

  function resetGameEventJoinTracking() {
    GAME_EVENT_FEED.initialized = false;
    GAME_EVENT_FEED.seenHeroNames.clear();
    GAME_EVENT_FEED.previousHeroesByName = new Map();
    GAME_EVENT_FEED.awaitingNewGameJoinReset = false;
    GAME_EVENT_FEED.gameEndedAt = 0;
    GAME_EVENT_FEED.endedRosterSignature = "";
    persistGameEventJoinState({ force: true });
  }

  function closeGameOverOverlayForNewGame() {
    if (!GAME_EVENT_FEED.awaitingNewGameJoinReset) return;
    closeGameOverOverlay();
  }

  function closeGameOverOverlay() {
    const overlay = document.getElementById("game-over-overlay");
    if (!(overlay instanceof HTMLElement)) return;
    if (!overlay.classList.contains("visible") && getComputedStyle(overlay).display === "none") return;

    const closeButton = overlay.querySelector(".go-close");
    if (closeButton instanceof HTMLElement) {
      closeButton.click();
    }

    overlay.classList.remove("visible");
  }

  function isFreshGameHeroSnapshot(heroes) {
    if (!Array.isArray(heroes) || heroes.length === 0) return false;

    return heroes.every(hero => {
      const level = finiteNumber(hero?.level) ?? 0;
      const totalDamage = getHeroTotalDamage(hero);
      const kills = finiteNumber(hero?.kills) ?? 0;
      const deaths = finiteNumber(hero?.deaths) ?? 0;
      const assists = finiteNumber(hero?.assists) ?? 0;
      return level <= 1 &&
        totalDamage <= 0 &&
        kills <= 0 &&
        deaths <= 0 &&
        assists <= 0 &&
        getHeroAbilityLevelTotal(hero) <= 1;
    });
  }

  function hasHeroProgressReset(heroes, previousHeroesByName) {
    if (!(previousHeroesByName instanceof Map) || previousHeroesByName.size === 0) return false;

    for (const hero of heroes) {
      const previousHero = previousHeroesByName.get(hero.name);
      if (!previousHero) continue;

      if ((finiteNumber(hero.level) ?? 0) < (finiteNumber(previousHero.level) ?? 0)) return true;
      if (getHeroTotalDamage(hero) < getHeroTotalDamage(previousHero)) return true;
      if ((finiteNumber(hero.kills) ?? 0) < (finiteNumber(previousHero.kills) ?? 0)) return true;
      if ((finiteNumber(hero.deaths) ?? 0) < (finiteNumber(previousHero.deaths) ?? 0)) return true;
      if ((finiteNumber(hero.assists) ?? 0) < (finiteNumber(previousHero.assists) ?? 0)) return true;
      if (getHeroAbilityLevelTotal(hero) < getHeroAbilityLevelTotal(previousHero)) return true;
    }

    return false;
  }

  function getHeroAbilityLevelTotal(hero) {
    if (!Array.isArray(hero?.abilities)) return 0;
    return hero.abilities.reduce((total, ability) => total + Math.max(0, finiteNumber(ability?.level) ?? 0), 0);
  }

  function buildHeroRosterSignature(heroes) {
    if (!Array.isArray(heroes)) return "";
    return heroes
      .map(hero => `${hero?.name || ""}:${hero?.faction || ""}:${hero?.heroClass || ""}`)
      .sort()
      .join("|");
  }

  function consumeGameEndEvent({ winner, heroes, mmrChanges, timestamp }) {
    const gameEndHeroes = Array.isArray(heroes) ? heroes.filter(Boolean) : [];

    if (winner) {
      TOP_HEADER.dragonSpawnSeenFactions.clear();
      markGameEventFeedGameEnded(gameEndHeroes, timestamp);
      const entry = buildGameEndFeedEntry(winner, gameEndHeroes, mmrChanges, timestamp);
      const existingEntry = findExistingGameEndEntry(entry);

      if (existingEntry) {
        mergeGameEndFeedEntry(existingEntry, entry);
        rememberGameOverSoundHandled(winner, gameEndHeroes, timestamp);
        persistGameEventFeedEntries();
        renderGameEventFeed();
        return;
      }

      appendGameEventFeedEntry(entry);
      playGameOverSoundOnce(winner, gameEndHeroes, timestamp);
      return;
    }

    const latestEntry = findLatestGameEndEntry();
    if (latestEntry && mmrChanges && mergeGameEndMmrChanges(latestEntry, mmrChanges)) {
      persistGameEventFeedEntries();
      renderGameEventFeed();
    }
  }

  function markGameEventFeedGameEnded(heroes, timestamp) {
    GAME_EVENT_FEED.awaitingNewGameJoinReset = true;
    GAME_EVENT_FEED.gameEndedAt = timestamp || Date.now();
    GAME_EVENT_FEED.endedRosterSignature = buildHeroRosterSignature(heroes);
    persistGameEventJoinState({ force: true });
  }

  function buildGameEndFeedEntry(winner, heroes, mmrChanges, timestamp) {
    const mvps = FACTIONS.map(faction => buildGameEndMvpEntry(findGameEndMvp(heroes, faction), faction, mmrChanges));

    return {
      kind: "game_end",
      timestamp,
      winner,
      winnerLabel: formatFactionTeam(winner),
      mvps,
      signature: buildGameEndSignature(winner, mvps)
    };
  }

  function findGameEndMvp(heroes, faction) {
    return heroes
      .filter(hero => hero?.faction === faction)
      .sort((left, right) => getHeroTotalDamage(right) - getHeroTotalDamage(left))[0] || null;
  }

  function buildGameEndMvpEntry(hero, faction, mmrChanges) {
    const mmrChange = hero ? getGameEndMmrChange(mmrChanges, hero.name) : null;
    const baseEntry = hero
      ? buildHeroEventEntryBase(hero, null)
      : {
          heroName: "pending",
          heroClass: null,
          heroLevel: 0,
          heroMmr: null
        };

    return {
      ...baseEntry,
      faction,
      factionLabel: formatFactionTeam(faction),
      totalDamage: hero ? getHeroTotalDamage(hero) : 0,
      kills: hero ? finiteNumber(hero.kills) ?? 0 : 0,
      deaths: hero ? finiteNumber(hero.deaths) ?? 0 : 0,
      assists: hero ? finiteNumber(hero.assists) ?? 0 : 0,
      heroMmr: finiteNumber(mmrChange?.after) ?? baseEntry.heroMmr,
      mmrChange,
      placeholder: !hero
    };
  }

  function getHeroTotalDamage(hero) {
    return finiteNumber(hero?.totalDamage) ??
      finiteNumber(hero?.totalDamageDone) ??
      finiteNumber(hero?.damageDone) ??
      finiteNumber(hero?.cumulativeDamage) ??
      finiteNumber(hero?.damage) ??
      0;
  }

  function buildGameEndSignature(winner, mvps) {
    return [
      winner,
      ...mvps.map(mvp => `${mvp.faction}:${mvp.heroName}:${Math.round(finiteNumber(mvp.totalDamage) ?? 0)}`)
    ].join("|");
  }

  function findExistingGameEndEntry(nextEntry) {
    for (let index = GAME_EVENT_FEED.entries.length - 1; index >= 0; index -= 1) {
      const entry = GAME_EVENT_FEED.entries[index];
      if (entry?.kind !== "game_end") continue;
      if (entry.signature === nextEntry.signature) return entry;
      if (entry.winner === nextEntry.winner && Math.abs((nextEntry.timestamp ?? Date.now()) - (entry.timestamp ?? 0)) < 120000) {
        return entry;
      }
    }

    return null;
  }

  function findLatestGameEndEntry() {
    for (let index = GAME_EVENT_FEED.entries.length - 1; index >= 0; index -= 1) {
      const entry = GAME_EVENT_FEED.entries[index];
      if (entry?.kind === "game_end") return entry;
    }

    return null;
  }

  function mergeGameEndFeedEntry(entry, nextEntry) {
    const existingChangesByName = new Map((entry.mvps || [])
      .filter(mvp => mvp?.heroName && mvp.mmrChange)
      .map(mvp => [mvp.heroName, mvp.mmrChange]));

    entry.signature = nextEntry.signature;
    entry.winner = nextEntry.winner || entry.winner;
    entry.winnerLabel = nextEntry.winnerLabel || entry.winnerLabel;
    entry.mvps = nextEntry.mvps.map(mvp => {
      const mmrChange = mvp.mmrChange || existingChangesByName.get(mvp.heroName) || null;
      return {
        ...mvp,
        heroMmr: finiteNumber(mmrChange?.after) ?? mvp.heroMmr,
        mmrChange
      };
    });
  }

  function mergeGameEndMmrChanges(entry, mmrChanges) {
    if (!mmrChanges || !Array.isArray(entry.mvps)) return false;

    let changed = false;
    for (const mvp of entry.mvps) {
      const mmrChange = getGameEndMmrChange(mmrChanges, mvp.heroName);
      if (!mmrChange || sameMmrChange(mvp.mmrChange, mmrChange)) continue;

      mvp.mmrChange = mmrChange;
      mvp.heroMmr = finiteNumber(mmrChange.after) ?? mvp.heroMmr;
      changed = true;
    }

    return changed;
  }

  function sameMmrChange(left, right) {
    if (!left || !right) return left === right;
    return finiteNumber(left.delta) === finiteNumber(right.delta) &&
      finiteNumber(left.after) === finiteNumber(right.after) &&
      finiteNumber(left.presence) === finiteNumber(right.presence);
  }

  function appendAbilityLevelEvents(hero, previousHero, timestamp) {
    const previousLevels = buildAbilityLevelMap(previousHero.abilities);
    const currentLevels = buildAbilityLevelMap(hero.abilities);
    let appended = false;

    for (const [abilityId, level] of currentLevels) {
      const previousLevel = previousLevels.get(abilityId) ?? 0;
      if (level <= previousLevel) continue;

      appended = true;
      appendGameEventFeedEntry({
        ...buildHeroEventEntryBase(hero, timestamp),
        kind: "ability",
        abilityDisplayId: displayAbilityId(abilityId, hero?.skin),
        abilityLabel: formatAbilityEventLabel(abilityId, hero),
        abilityLevel: level,
        unchosenAbilityChoices: buildUnchosenAbilityChoices(previousHero, hero, abilityId)
      });
    }

    return appended;
  }

  function buildUnchosenAbilityChoices(previousHero, hero, chosenAbilityId) {
    const rawChoices = Array.isArray(previousHero?.abilityChoices) && previousHero.abilityChoices.length > 0
      ? previousHero.abilityChoices
      : hero?.abilityChoices;
    const choiceIds = normalizeAbilityChoiceIds(rawChoices);
    const chosenCanonicalId = canonicalAbilityId(chosenAbilityId);
    const hasChosenChoice = choiceIds.includes(chosenCanonicalId);
    if (!hasChosenChoice && choiceIds.length !== 2) return [];

    const skin = hero?.skin || previousHero?.skin;
    return choiceIds
      .filter(abilityId => abilityId !== chosenCanonicalId)
      .slice(0, 2)
      .map(abilityId => ({
        abilityDisplayId: displayAbilityId(abilityId, skin),
        abilityLabel: formatAbilityEventLabel(abilityId, hero || previousHero)
      }));
  }

  function normalizeAbilityChoiceIds(rawChoices) {
    if (!Array.isArray(rawChoices)) return [];

    const choices = [];
    const seen = new Set();
    for (const rawChoice of rawChoices) {
      if (typeof rawChoice !== "string" || !rawChoice) continue;
      const abilityId = canonicalAbilityId(rawChoice);
      if (seen.has(abilityId)) continue;

      seen.add(abilityId);
      choices.push(abilityId);
    }

    return choices;
  }

  function buildHeroEventEntryBase(hero, timestamp) {
    return {
      timestamp,
      heroName: hero?.name || "Unknown",
      heroFaction: normalizeFaction(hero?.faction),
      heroClass: typeof hero?.heroClass === "string" ? hero.heroClass : null,
      heroLevel: finiteNumber(hero?.level) ?? 0,
      heroMmr: finiteNumber(hero?.mmr)
    };
  }

  function buildAbilityLevelMap(abilities) {
    const levels = new Map();
    if (!Array.isArray(abilities)) return levels;

    for (const ability of abilities) {
      if (!ability?.id) continue;
      const abilityId = canonicalAbilityId(ability.id);
      const level = finiteNumber(ability.level) ?? 0;
      if (level <= 0) continue;

      levels.set(abilityId, Math.max(level, levels.get(abilityId) ?? 0));
    }

    return levels;
  }

  function formatAbilityEventLabel(abilityId, hero) {
    const displayId = displayAbilityId(abilityId, hero?.skin);
    return getAbilityLabel(displayId);
  }

  function appendGameEventFeedEntry(entry) {
    GAME_EVENT_FEED.entries.push(entry);

    while (GAME_EVENT_FEED.entries.length > GAME_EVENT_FEED_MAX_ENTRIES) {
      GAME_EVENT_FEED.entries.shift();
    }

    persistGameEventFeedEntries();
    renderGameEventFeed();
  }

  function renderGameEventFeed() {
    const history = ensureGameEventFeedPanel();
    if (!(history instanceof HTMLElement)) return;

    const wasAtBottom = history.scrollTop + history.clientHeight >= history.scrollHeight - 10;
    history.replaceChildren();

    for (const entry of GAME_EVENT_FEED.entries) {
      const renderedEntry = renderGameEventFeedEntry(entry);
      if (renderedEntry) history.appendChild(renderedEntry);
    }

    const panel = document.getElementById("dota-ui-plus-events-panel");
    if (panel instanceof HTMLElement) {
      panel.classList.toggle("dota-ui-plus-empty", GAME_EVENT_FEED.entries.length === 0);
    }
    document.body?.classList.toggle("dota-ui-plus-events-visible", GAME_EVENT_FEED.entries.length > 0);

    if (wasAtBottom) history.scrollTop = history.scrollHeight;
    scheduleGameEventFeedFade(history);
  }

  function scheduleGameEventFeedFade(history = document.getElementById("dota-ui-plus-events-history")) {
    if (!(history instanceof HTMLElement)) return;

    if (GAME_EVENT_FEED.entries.length === 0) {
      history.classList.remove("faded");
      if (gameEventFeedFadeTimer !== null) {
        window.clearTimeout(gameEventFeedFadeTimer);
        gameEventFeedFadeTimer = null;
      }
      return;
    }

    history.classList.remove("faded");
    if (gameEventFeedFadeTimer !== null) {
      window.clearTimeout(gameEventFeedFadeTimer);
    }

    gameEventFeedFadeTimer = window.setTimeout(() => {
      gameEventFeedFadeTimer = null;
      history.classList.add("faded");
    }, 5000);
  }

  function renderGameEventFeedEntry(entry) {
    if (entry?.kind === "kill" && !entry.targetHeroName) return null;

    if (entry.kind === "game_end") {
      return renderGameEndEventEntry(entry);
    }

    const row = document.createElement("div");
    row.className = `dota-ui-plus-event-msg ${entry.kind || "event"}`;
    applyEventRowFactionColor(row, entry);

    const time = createTimestampElement(entry.timestamp, "dota-ui-plus-event-time");
    row.appendChild(time);

    if (entry.kind === "ability") {
      renderAbilityEventRow(row, entry);
      return row;
    }

    if (entry.kind === "kill" || entry.kind === "multi_kill" || entry.kind === "kill_streak") {
      renderKillEventRow(row, entry);
      return row;
    }

    appendPlayerEventBadges(row, entry);
    const text = document.createElement("span");
    text.className = "dota-ui-plus-event-text";
    renderJoinEventText(text, entry);
    row.appendChild(text);
    return row;
  }

  function renderGameEndEventEntry(entry) {
    const group = document.createElement("div");
    group.className = "dota-ui-plus-event-group game-end";

    const title = document.createElement("div");
    title.className = "dota-ui-plus-event-msg dota-ui-plus-event-game-end-title";
    applyEventRowFactionColor(title, { faction: entry.winner });
    title.appendChild(createTimestampElement(entry.timestamp, "dota-ui-plus-event-time"));

    const text = document.createElement("span");
    text.className = "dota-ui-plus-event-text";
    text.textContent = `${entry.winnerLabel || formatFactionTeam(entry.winner)} won the game`;
    title.appendChild(text);
    group.appendChild(title);

    for (const mvp of entry.mvps || []) {
      group.appendChild(renderGameEndMvpRow(entry, mvp));
    }

    return group;
  }

  function renderGameEndMvpRow(entry, mvp) {
    const row = document.createElement("div");
    row.className = `dota-ui-plus-event-msg dota-ui-plus-event-mvp-row${mvp.faction === entry.winner ? " winner" : ""}`;
    applyEventRowFactionColor(row, mvp);

    const label = document.createElement("span");
    label.className = "dota-ui-plus-event-mvp-label";
    label.textContent = `${mvp.factionLabel || formatFactionTeam(mvp.faction)} MVP`;
    row.appendChild(label);

    if (!mvp.placeholder) {
      appendPlayerEventBadges(row, mvp);
    }

    row.appendChild(renderPlayerEventName(mvp));
    row.appendChild(renderGameEndMmrChange(mvp));
    return row;
  }

  function renderGameEndMmrChange(mvp) {
    const badge = document.createElement("span");
    badge.className = "dota-ui-plus-event-mmr-change";

    const change = mvp?.mmrChange;
    const delta = finiteNumber(change?.delta);
    const mmr = finiteNumber(change?.after) ?? finiteNumber(mvp?.heroMmr);
    if (delta === null) {
      badge.classList.add("pending");
      badge.textContent = mmr === null ? "MMR pending" : `${Math.round(mmr)} MMR`;
      return badge;
    }

    badge.classList.add(delta > 0 ? "positive" : delta < 0 ? "negative" : "neutral");
    const deltaText = `${delta > 0 ? "+" : ""}${Math.round(delta)}`;
    badge.textContent = mmr === null ? `${deltaText} MMR` : `${Math.round(mmr)} MMR (${deltaText})`;

    const titleParts = [];
    if (mmr !== null) titleParts.push(`After ${Math.round(mmr)} MMR`);
    const presence = finiteNumber(change?.presence);
    if (presence !== null) {
      const percent = presence > 0 && presence <= 1 ? presence * 100 : presence;
      titleParts.push(`${Math.round(percent)}% presence`);
    }
    if (titleParts.length > 0) badge.title = titleParts.join(" - ");

    return badge;
  }

  function renderGameEventRankIcon(entry) {
    const tier = getMmrRankTier(entry.heroMmr);
    const icon = document.createElement("img");
    icon.className = "dota-ui-plus-event-rank-icon";
    icon.decoding = "async";
    icon.draggable = false;
    icon.src = getRankIconSrc(tier);
    icon.alt = tier.label;
    icon.title = `${entry.heroName || "Hero"} - ${tier.label} (${Math.round(finiteNumber(entry.heroMmr) ?? 1200)} MMR)`;
    return icon;
  }

  function renderGameEventHeroLevel(entry) {
    const level = Math.max(0, Math.round(finiteNumber(entry.heroLevel) ?? 0));
    const badge = document.createElement("span");
    badge.className = "dota-ui-plus-event-hero-level";
    badge.textContent = `L${level}`;
    badge.title = `Hero level ${level}`;
    return badge;
  }

  function renderGameEventSkillIcon(entry) {
    if (entry.kind !== "ability" || !entry.abilityDisplayId) return null;

    const icon = document.createElement("img");
    icon.className = "dota-ui-plus-event-skill-icon";
    icon.decoding = "async";
    icon.draggable = false;
    icon.src = `/assets/ability_icons/${entry.abilityDisplayId}.jpg`;
    icon.alt = entry.abilityLabel || titleCaseAbilityId(entry.abilityDisplayId);
    icon.title = icon.alt;
    return icon;
  }

  function renderGameEventClassIcon(entry) {
    if (!entry.heroClass || !CLASS_SKILLS[entry.heroClass]) return null;

    const icon = document.createElement("img");
    icon.className = "dota-ui-plus-event-class-icon";
    icon.decoding = "async";
    icon.draggable = false;
    icon.src = `/assets/icon_human_${entry.heroClass}.jpg`;
    icon.alt = titleCaseAbilityId(entry.heroClass);
    icon.title = `${icon.alt} hero`;
    return icon;
  }

  function appendPlayerEventBadges(row, entry) {
    const classIcon = renderGameEventClassIcon(entry);
    const rankIcon = renderGameEventRankIcon(entry);
    const heroLevel = renderGameEventHeroLevel(entry);

    if (classIcon) row.appendChild(classIcon);
    if (rankIcon) row.appendChild(rankIcon);
    row.appendChild(heroLevel);
  }

  function renderAbilityEventRow(row, entry) {
    const skillIcon = renderGameEventSkillIcon(entry);
    const text = document.createElement("span");
    text.className = "dota-ui-plus-event-text";
    renderAbilityEventText(text, entry);
    const playerName = renderPlayerEventName(entry);

    if (skillIcon) row.appendChild(skillIcon);
    row.appendChild(text);
    appendPlayerEventBadges(row, entry);
    row.appendChild(playerName);

    const unchosenChoices = renderUnchosenAbilityChoices(entry);
    if (unchosenChoices) row.appendChild(unchosenChoices);
  }

  function renderAbilityEventText(container, entry) {
    const level = document.createElement("span");
    level.className = "dota-ui-plus-event-skill-level";
    level.textContent = `Lv${Math.max(0, Math.round(finiteNumber(entry.abilityLevel) ?? 0))}`;
    container.appendChild(level);
    container.appendChild(document.createTextNode(" by"));
  }

  function renderKillEventRow(row, entry) {
    appendPlayerEventBadges(row, entry);

    const text = document.createElement("span");
    text.className = "dota-ui-plus-event-text";
    renderKillEventText(text, entry);
    row.appendChild(text);
  }

  function renderKillEventText(container, entry) {
    container.appendChild(renderInlineEventName(entry.heroName, entry.heroFaction));

    if (entry.kind === "kill") {
      if (entry.targetHeroName) {
        container.appendChild(document.createTextNode(" killed "));
        container.appendChild(renderInlineEventName(entry.targetHeroName, entry.targetHeroFaction));
      }

      if (entry.firstBlood) {
        container.appendChild(document.createTextNode(" "));
        container.appendChild(renderKillEventLabel("First Blood"));
      }
      return;
    }

    if (entry.kind === "multi_kill") {
      container.appendChild(document.createTextNode(" earned "));
      container.appendChild(renderKillEventLabel(entry.label || getKillAnnouncerMultiKillLabel(entry.multiKillCount) || "Multi-Kill"));
      return;
    }

    if (entry.kind === "kill_streak") {
      container.appendChild(document.createTextNode(" is "));
      container.appendChild(renderKillEventLabel(entry.label || getKillAnnouncerStreakLabel(entry.streak) || "On a Streak"));
    }
  }

  function renderInlineEventName(name, faction) {
    const element = document.createElement("span");
    element.className = "dota-ui-plus-event-name";
    applyEventNameFactionClass(element, { heroFaction: faction });
    element.textContent = name || "Unknown";
    return element;
  }

  function renderKillEventLabel(label) {
    const element = document.createElement("span");
    element.className = "dota-ui-plus-event-kill-label";
    element.textContent = `${label}!`;
    return element;
  }

  function renderUnchosenAbilityChoices(entry) {
    if (!Array.isArray(entry.unchosenAbilityChoices) || entry.unchosenAbilityChoices.length === 0) return null;

    const choices = document.createElement("span");
    choices.className = "dota-ui-plus-event-choice-icons";
    choices.title = "Other available choices";

    const openBracket = document.createElement("span");
    openBracket.className = "dota-ui-plus-event-choice-bracket";
    openBracket.textContent = "[";
    choices.appendChild(openBracket);

    for (const choice of entry.unchosenAbilityChoices) {
      const icon = renderUnchosenAbilityChoiceIcon(choice);
      if (icon) choices.appendChild(icon);
    }

    const closeBracket = document.createElement("span");
    closeBracket.className = "dota-ui-plus-event-choice-bracket";
    closeBracket.textContent = "]";
    choices.appendChild(closeBracket);

    return choices.childElementCount > 2 ? choices : null;
  }

  function renderUnchosenAbilityChoiceIcon(choice) {
    if (!choice?.abilityDisplayId) return null;

    const icon = document.createElement("img");
    icon.className = "dota-ui-plus-event-skill-icon dota-ui-plus-event-choice-icon";
    icon.decoding = "async";
    icon.draggable = false;
    icon.src = `/assets/ability_icons/${choice.abilityDisplayId}.jpg`;
    icon.alt = choice.abilityLabel || titleCaseAbilityId(choice.abilityDisplayId);
    icon.title = icon.alt;
    return icon;
  }

  function renderPlayerEventName(entry) {
    const name = document.createElement("span");
    name.className = "dota-ui-plus-event-name dota-ui-plus-event-player-name";
    applyEventNameFactionClass(name, entry);
    name.textContent = entry.heroName || "Unknown";
    return name;
  }

  function renderJoinEventText(container, entry) {
    const name = document.createElement("span");
    name.className = "dota-ui-plus-event-name";
    applyEventNameFactionClass(name, entry);
    name.textContent = entry.heroName || "Unknown";

    container.appendChild(name);
    container.appendChild(document.createTextNode(" joined the game"));
  }

  function applyEventRowFactionColor(row, entry) {
    if (!(row instanceof HTMLElement)) return;
    row.style.borderLeftColor = getEventFactionColor(entry);
  }

  function getEventFactionColor(entry) {
    const faction = normalizeFaction(entry?.heroFaction ?? entry?.faction ?? entry?.winner);
    if (faction === "human") return "#66aaff";
    if (faction === "orc") return "#ff6666";
    return "#f0f0f0";
  }

  function applyEventNameFactionClass(element, entry) {
    if (!(element instanceof HTMLElement)) return;
    const faction = normalizeFaction(entry?.heroFaction ?? entry?.faction);
    if (faction) {
      element.classList.add(faction);
      return;
    }

    element.classList.add("spectator");
  }

  function makeChatResizable(panel) {
    panel.dataset.dotaUiPlusResizable = "1";
    panel.classList.add("dota-ui-plus-resizable");

    const handle = document.createElement("div");
    handle.className = "dota-ui-plus-chat-resizer";
    handle.title = "Resize chat";
    panel.appendChild(handle);

    applySavedChatSize(panel);

    handle.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();

      const mobile = isMobileLayout();
      const bounds = getChatBounds(mobile);
      const startRect = panel.getBoundingClientRect();
      const startX = event.clientX;
      const startY = event.clientY;
      const startWidth = startRect.width;
      const startHeight = startRect.height;

      panel.classList.add("dota-ui-plus-resizing");
      handle.setPointerCapture(event.pointerId);

      const onPointerMove = (moveEvent) => {
        const nextWidth = clamp(startWidth + (moveEvent.clientX - startX), bounds.minWidth, bounds.maxWidth);
        const nextHeight = clamp(startHeight - (moveEvent.clientY - startY), bounds.minHeight, bounds.maxHeight);
        setChatSize(panel, mobile, nextWidth, nextHeight);
      };

      const onPointerUp = () => {
        panel.classList.remove("dota-ui-plus-resizing");
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        saveChatSize(panel, mobile);
      };

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp, { once: true });
    });

    window.addEventListener("resize", () => applySavedChatSize(panel));
  }

  function makeEventsResizable(panel) {
    panel.dataset.dotaUiPlusResizable = "1";

    const handle = document.createElement("div");
    handle.className = "dota-ui-plus-events-resizer";
    handle.title = "Resize events";
    panel.appendChild(handle);

    applySavedEventsSize(panel);

    handle.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();

      const mobile = isMobileLayout();
      const bounds = getEventsBounds(mobile);
      const startRect = panel.getBoundingClientRect();
      const startX = event.clientX;
      const startY = event.clientY;
      const startWidth = startRect.width;
      const startHeight = startRect.height;

      panel.classList.add("dota-ui-plus-resizing");
      handle.setPointerCapture(event.pointerId);

      const onPointerMove = (moveEvent) => {
        const nextWidth = clamp(startWidth - (moveEvent.clientX - startX), bounds.minWidth, bounds.maxWidth);
        const nextHeight = clamp(startHeight - (moveEvent.clientY - startY), bounds.minHeight, bounds.maxHeight);
        setEventsSize(panel, mobile, nextWidth, nextHeight);
      };

      const onPointerUp = () => {
        panel.classList.remove("dota-ui-plus-resizing");
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        saveEventsSize(panel, mobile);
      };

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp, { once: true });
    });

    window.addEventListener("resize", () => applySavedEventsSize(panel));
  }

  function applySavedChatSize(panel) {
    const mobile = isMobileLayout();
    const saved = loadChatSize(mobile);
    if (!saved) return;
    const bounds = getChatBounds(mobile);
    setChatSize(
      panel,
      mobile,
      mobile ? bounds.maxWidth : clamp(saved.width, bounds.minWidth, bounds.maxWidth),
      clamp(saved.height, bounds.minHeight, bounds.maxHeight)
    );
  }

  function applySavedEventsSize(panel) {
    const mobile = isMobileLayout();
    const saved = loadEventsSize(mobile);
    if (!saved) return;
    const bounds = getEventsBounds(mobile);
    setEventsSize(
      panel,
      mobile,
      clamp(saved.width, bounds.minWidth, bounds.maxWidth),
      clamp(saved.height, bounds.minHeight, bounds.maxHeight)
    );
  }

  function setChatSize(panel, mobile, width, height) {
    const widthProp = mobile ? "--dota-ui-plus-chat-width-mobile" : "--dota-ui-plus-chat-width";
    const heightProp = mobile ? "--dota-ui-plus-chat-height-mobile" : "--dota-ui-plus-chat-height";
    if (mobile) panel.style.removeProperty(widthProp);
    else panel.style.setProperty(widthProp, `${Math.round(width)}px`);
    panel.style.setProperty(heightProp, `${Math.round(height)}px`);
  }

  function setEventsSize(panel, mobile, width, height) {
    const widthProp = mobile ? "--dota-ui-plus-events-width-mobile" : "--dota-ui-plus-events-width";
    const heightProp = mobile ? "--dota-ui-plus-events-height-mobile" : "--dota-ui-plus-events-height";
    panel.style.setProperty(widthProp, `${Math.round(width)}px`);
    panel.style.setProperty(heightProp, `${Math.round(height)}px`);
  }

  function saveChatSize(panel, mobile) {
    const widthProp = mobile ? "--dota-ui-plus-chat-width-mobile" : "--dota-ui-plus-chat-width";
    const heightProp = mobile ? "--dota-ui-plus-chat-height-mobile" : "--dota-ui-plus-chat-height";
    const width = mobile ? getChatBounds(true).maxWidth : parseCssPixel(panel.style.getPropertyValue(widthProp));
    const height = parseCssPixel(panel.style.getPropertyValue(heightProp));
    if (!width || !height) return;
    localStorage.setItem(storageKey(mobile), JSON.stringify({ width, height }));
  }

  function saveEventsSize(panel, mobile) {
    const widthProp = mobile ? "--dota-ui-plus-events-width-mobile" : "--dota-ui-plus-events-width";
    const heightProp = mobile ? "--dota-ui-plus-events-height-mobile" : "--dota-ui-plus-events-height";
    const width = parseCssPixel(panel.style.getPropertyValue(widthProp));
    const height = parseCssPixel(panel.style.getPropertyValue(heightProp));
    if (!width || !height) return;
    localStorage.setItem(eventsStorageKey(mobile), JSON.stringify({ width, height }));
  }

  function loadChatSize(mobile) {
    try {
      const value = localStorage.getItem(storageKey(mobile));
      return value ? JSON.parse(value) : null;
    } catch {
      return null;
    }
  }

  function loadEventsSize(mobile) {
    try {
      const value = localStorage.getItem(eventsStorageKey(mobile));
      return value ? JSON.parse(value) : loadChatSize(mobile);
    } catch {
      return loadChatSize(mobile);
    }
  }

  function getChatBounds(mobile) {
    const mobileMaxWidth = Math.max(120, window.innerWidth - 20);
    const desktopMaxWidth = Math.min(560, getDesktopPanelSideAvailable());
    const hudHeight = getBottomHudHeight(mobile);

    return {
      minWidth: mobile ? Math.min(220, mobileMaxWidth) : Math.min(220, desktopMaxWidth),
      minHeight: hudHeight,
      maxWidth: mobile ? mobileMaxWidth : desktopMaxWidth,
      maxHeight: hudHeight
    };
  }

  function getEventsBounds(mobile) {
    return getChatBounds(mobile);
  }

  function getBottomHudHeight(mobile) {
    return mobile ? HUD_LAYOUT.mobileHeight : HUD_LAYOUT.desktopHeight;
  }

  function getDesktopPanelSideAvailable() {
    const hudWidth = Math.min(HUD_LAYOUT.desktopWidth, Math.max(0, window.innerWidth - HUD_LAYOUT.desktopViewportGutter));
    const sideSpace = Math.max(0, (window.innerWidth - hudWidth) / 2);
    return Math.max(0, sideSpace - 16);
  }

  function storageKey(mobile) {
    return mobile ? "dota_ui_plus_chat_size_mobile_v2" : "dota_ui_plus_chat_size_desktop_v2";
  }

  function eventsStorageKey(mobile) {
    return mobile ? "dota_ui_plus_events_size_mobile" : "dota_ui_plus_events_size_desktop_v2";
  }

  function isMobileLayout() {
    return getMobileLayoutMediaQuery().matches;
  }

  function isNativeMobileMinimapLayout() {
    return window.matchMedia(NATIVE_MOBILE_MINIMAP_MEDIA).matches;
  }

  function getMobileLayoutMediaQuery() {
    return window.matchMedia(MOBILE_LAYOUT_MEDIA);
  }

  function parseCssPixel(value) {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function setMessageTimestamp(message, timestamp, source, className) {
    const normalizedTimestamp = parseTimestampMs(timestamp) ?? Date.now();
    message.dataset.dotaUiPlusTimestamp = String(Math.round(normalizedTimestamp));
    message.dataset.dotaUiPlusTimestampSource = source;

    let time = Array.from(message.children)
      .find(child => child instanceof HTMLTimeElement && child.classList.contains(className));

    if (!(time instanceof HTMLTimeElement)) {
      time = createTimestampElement(normalizedTimestamp, className);
    } else {
      syncTimestampElement(time, normalizedTimestamp);
    }

    if (time.parentElement !== message || time !== message.firstChild) {
      message.insertBefore(time, message.firstChild);
    }
  }

  function createTimestampElement(timestamp, className) {
    const time = document.createElement("time");
    time.className = className;
    syncTimestampElement(time, parseTimestampMs(timestamp) ?? Date.now());
    return time;
  }

  function syncTimestampElement(time, timestamp) {
    const normalizedTimestamp = parseTimestampMs(timestamp) ?? Date.now();
    const date = new Date(normalizedTimestamp);
    const text = formatRelativeTimestamp(normalizedTimestamp);

    time.dataset.dotaUiPlusTimestamp = String(Math.round(normalizedTimestamp));
    time.dateTime = date.toISOString();
    time.textContent = text;
    time.title = `${formatUiDateTime(normalizedTimestamp)} (${text})`;
    scheduleRelativeTimestampRefresh();
  }

  function scheduleRelativeTimestampRefresh() {
    if (relativeTimestampRefreshTimer !== null) return;

    relativeTimestampRefreshTimer = window.setInterval(refreshRelativeTimestampElements, RELATIVE_TIMESTAMP_REFRESH_MS);
  }

  function refreshRelativeTimestampElements() {
    const elements = Array.from(document.querySelectorAll(RELATIVE_TIMESTAMP_SELECTOR))
      .filter(element => element instanceof HTMLTimeElement);

    if (elements.length === 0) {
      window.clearInterval(relativeTimestampRefreshTimer);
      relativeTimestampRefreshTimer = null;
      return;
    }

    for (const time of elements) {
      syncTimestampElement(time, time.dataset.dotaUiPlusTimestamp);
    }
  }

  function parseTimestampMs(value) {
    const number = finiteNumber(value);
    if (number === null || number <= 0) return null;

    const timestamp = number < 100000000000 ? number * 1000 : number;
    return Number.isFinite(new Date(timestamp).getTime()) ? timestamp : null;
  }

  function formatUiDateTime(timestamp) {
    const date = new Date(timestamp);
    if (!Number.isFinite(date.getTime())) return "";

    return [
      date.getFullYear(),
      pad2(date.getMonth() + 1),
      pad2(date.getDate())
    ].join("-") + " " + [
      pad2(date.getHours()),
      pad2(date.getMinutes()),
      pad2(date.getSeconds())
    ].join(":");
  }

  function formatRelativeTimestamp(timestamp, now = Date.now()) {
    const normalizedTimestamp = parseTimestampMs(timestamp) ?? now;
    const elapsedSeconds = Math.max(0, Math.floor((now - normalizedTimestamp) / 1000));
    if (elapsedSeconds <= 60) return `${elapsedSeconds}s`;

    const elapsedMinutes = Math.floor(elapsedSeconds / 60);
    if (elapsedMinutes <= 60) return `${elapsedMinutes}m`;

    const elapsedHours = Math.floor(elapsedMinutes / 60);
    if (elapsedHours <= 24) return `${elapsedHours}h`;

    const elapsedDays = Math.floor(elapsedHours / 24);
    if (elapsedDays <= 7) return `${elapsedDays}d`;

    const elapsedWeeks = Math.floor(elapsedDays / 7);
    if (elapsedWeeks <= 4) return `${elapsedWeeks}w`;

    const elapsedMonths = Math.floor(elapsedDays / 30);
    if (elapsedMonths <= 12) return `${Math.max(1, elapsedMonths)}mo`;

    return `${Math.floor(elapsedDays / 365)}y`;
  }

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }
})();
