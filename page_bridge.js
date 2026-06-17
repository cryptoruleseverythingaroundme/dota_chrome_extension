(function () {
  "use strict";

  if (window.__dotaUiPlusBridgeInstalled) return;
  window.__dotaUiPlusBridgeInstalled = true;

  const EXTENSION_URL_PROTOCOL = "chrome-extension:";
  const LOG_TAG = "[DOTA UI+ bridge]";
  const WORLD_WIDTH = 3200;
  const WORLD_HEIGHT = 2400;
  const NARROW_SCREEN_MAX_WIDTH = 600;
  const MINIMAP_CAMERA_POST_INTERVAL_MS = 50;
  const MINIMAP_CAMERA_HEARTBEAT_INTERVAL_MS = 1000;
  const MINIMAP_CAMERA_MIN_ZOOM = 0.45;
  const MINIMAP_CAMERA_MAX_ZOOM = 1.8;

  installNativeMinimapSuppression();
  installGameAudioMutePatch();

  const NativeWebSocket = window.WebSocket;
  if (typeof NativeWebSocket !== "function") return;

  const MMR_RANK_BASE = 1200;
  const MMR_RANK_STEP = 100;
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

  const ALLOWED_API_PATHS = new Set([
    "/api/profile",
    "/api/strategy/deployment"
  ]);
  const API_REQUEST_TIMEOUT_MS = 12000;

  const rankIconSrcByTier = new Map();

  installApiRequestBridge();

  async function installNativeMinimapSuppression() {
    if (window.__dotaUiPlusNativeMinimapSuppressed) return;
    window.__dotaUiPlusNativeMinimapSuppressed = true;

    try {
      const moduleUrl = await waitForPhaserModuleUrl();
      if (!moduleUrl) return;

      const moduleNamespace = await import(moduleUrl);
      const Phaser = resolvePhaserNamespace(moduleNamespace);
      if (!Phaser) return;

      installPhaserSoundSuppression(Phaser);
      installOversizedAtlasRepack(Phaser);
      installGameSceneCaptureHook(Phaser);
    } catch (error) {
      console.info(LOG_TAG, "Native minimap suppression skipped:", error);
    }
  }

  // Some of the game's atlas sheets are wider than mobile GPUs allow: the
  // projectile atlas (arrows, mage bolts, fireball, tornado) is a 5218x75
  // strip while many phone/tablet GPUs cap MAX_TEXTURE_SIZE at 4096. WebGL
  // rejects the upload and every frame drawn from the atlas renders as a
  // black square. Repack oversized atlases onto a canvas that fits the device
  // limit — pixel-for-pixel copies, no scaling — and rewrite the frame
  // coordinates to match.
  function installOversizedAtlasRepack(Phaser) {
    const proto = Phaser.Textures &&
      Phaser.Textures.TextureManager &&
      Phaser.Textures.TextureManager.prototype;
    const originalAddAtlas = proto && proto.addAtlas;
    if (typeof originalAddAtlas !== "function" || proto.__dotaUiPlusAtlasRepack) return;
    proto.__dotaUiPlusAtlasRepack = true;

    proto.addAtlas = function (key, source, data, ...rest) {
      try {
        const repacked = repackOversizedAtlas(source, data);
        if (repacked) {
          console.info(
            LOG_TAG,
            `Atlas "${key}" (${source.width}x${source.height}) exceeds the GPU texture limit;`,
            `repacked to ${repacked.canvas.width}x${repacked.canvas.height}.`
          );
          return originalAddAtlas.call(this, key, repacked.canvas, repacked.data, ...rest);
        }
      } catch (error) {
        console.info(LOG_TAG, `Atlas repack skipped for "${key}":`, error);
      }
      return originalAddAtlas.call(this, key, source, data, ...rest);
    };
  }

  function repackOversizedAtlas(source, data) {
    const drawable = (typeof HTMLImageElement !== "undefined" && source instanceof HTMLImageElement) ||
      (typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap);
    if (!drawable) return null;

    const maxSize = getMaxTextureSize();
    if (!maxSize || (source.width <= maxSize && source.height <= maxSize)) return null;

    const clone = JSON.parse(JSON.stringify(data));
    const frames = Array.isArray(clone?.frames)
      ? clone.frames
      : (clone?.frames && typeof clone.frames === "object" ? Object.values(clone.frames) : null);
    if (!frames || frames.length === 0) return null;
    if (frames.some(entry => !entry || entry.rotated || !entry.frame)) return null;

    // Shelf-pack the frames left to right; padding guards against sampling bleed.
    const padding = 2;
    let x = 0;
    let y = 0;
    let rowHeight = 0;
    let packedWidth = 0;
    const placements = [];
    for (const entry of frames) {
      const rect = entry.frame;
      const width = Math.max(1, Math.ceil(rect.w));
      const height = Math.max(1, Math.ceil(rect.h));
      if (width > maxSize) return null;
      if (x + width > maxSize) {
        x = 0;
        y += rowHeight + padding;
        rowHeight = 0;
      }
      placements.push({ rect, x, y });
      x += width + padding;
      rowHeight = Math.max(rowHeight, height);
      packedWidth = Math.max(packedWidth, x - padding);
    }
    const packedHeight = y + rowHeight;
    if (packedHeight > maxSize) return null;

    const canvas = document.createElement("canvas");
    canvas.width = packedWidth;
    canvas.height = packedHeight;
    const context = canvas.getContext("2d");
    if (!context) return null;

    for (const placement of placements) {
      const rect = placement.rect;
      context.drawImage(source, rect.x, rect.y, rect.w, rect.h, placement.x, placement.y, rect.w, rect.h);
      rect.x = placement.x;
      rect.y = placement.y;
    }

    if (clone.meta && clone.meta.size) {
      clone.meta.size.w = packedWidth;
      clone.meta.size.h = packedHeight;
    }
    return { canvas, data: clone };
  }

  let cachedMaxTextureSize;

  function getMaxTextureSize() {
    if (cachedMaxTextureSize !== undefined) return cachedMaxTextureSize;
    cachedMaxTextureSize = null;
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (gl) {
        const size = gl.getParameter(gl.MAX_TEXTURE_SIZE);
        if (Number.isFinite(size) && size > 0) cachedMaxTextureSize = size;
        const lose = gl.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();
      }
    } catch {
      // Unknown limit: treat as "no repack needed".
    }
    return cachedMaxTextureSize;
  }

  function findPhaserModuleUrl() {
    const link = document.querySelector('link[rel="modulepreload"][href*="phaser-"]');
    if (link && link.href) return link.href;

    try {
      for (const entry of performance.getEntriesByType("resource")) {
        if (/\/assets\/phaser-[\w-]+\.js(\?|$)/.test(entry.name)) return entry.name;
      }
    } catch {
      // Resource timing can be unavailable; rely on the link tag retries.
    }
    return null;
  }

  function waitForPhaserModuleUrl() {
    return new Promise(resolve => {
      let attempts = 0;
      const tick = () => {
        const url = findPhaserModuleUrl();
        if (url) {
          resolve(url);
          return;
        }
        attempts += 1;
        if (attempts > 120) {
          resolve(null);
          return;
        }
        window.setTimeout(tick, attempts < 20 ? 250 : 1000);
      };
      tick();
    });
  }

  function resolvePhaserNamespace(moduleNamespace) {
    if (!moduleNamespace || typeof moduleNamespace !== "object") return null;
    for (const value of Object.values(moduleNamespace)) {
      if (
        value &&
        (typeof value === "object" || typeof value === "function") &&
        typeof value.Game === "function" &&
        value.Scenes &&
        typeof value.Scenes.SceneManager === "function" &&
        value.Scale
      ) {
        return value;
      }
    }
    return null;
  }

  function installGameSceneCaptureHook(Phaser) {
    const proto = Phaser.Scenes?.SceneManager?.prototype;
    const originalUpdate = proto?.update;
    if (typeof originalUpdate !== "function" || proto.__dotaUiPlusNativeMinimapCapture) return;

    try {
      Object.defineProperty(proto, "__dotaUiPlusNativeMinimapCapture", {
        configurable: false,
        enumerable: false,
        value: true
      });
    } catch {
      proto.__dotaUiPlusNativeMinimapCapture = true;
    }

    let finished = false;
    proto.update = function (time, delta) {
      if (!finished) {
        try {
          if (tryPatchGameScene(this.game)) {
            finished = true;
            proto.update = originalUpdate;
          }
        } catch (error) {
          finished = true;
          proto.update = originalUpdate;
          console.info(LOG_TAG, "Native minimap scene patch failed:", error);
        }
      }
      return originalUpdate.call(this, time, delta);
    };
  }

  function tryPatchGameScene(game) {
    if (!game?.scene || !Array.isArray(game.scene.scenes)) return false;

    const scene = game.scene.scenes.find(candidate =>
      candidate &&
      typeof candidate.drawMinimap === "function" &&
      typeof candidate.updateBottomHud === "function");
    if (!scene || !scene.cameras?.main || !scene.scale) return false;

    patchNativeMinimapDraw(scene);
    installMinimapCameraBridge(scene);
    installHeroNameplateEnhancements(scene);
    muteSceneSoundManager(scene);
    return true;
  }

  function installPhaserSoundSuppression(Phaser) {
    const soundNamespace = Phaser?.Sound;
    const managerConstructors = [
      soundNamespace?.BaseSoundManager,
      soundNamespace?.HTML5AudioSoundManager,
      soundNamespace?.NoAudioSoundManager,
      soundNamespace?.WebAudioSoundManager
    ];

    for (const Constructor of managerConstructors) {
      const proto = Constructor?.prototype;
      if (!proto || proto.__dotaUiPlusSoundSuppressed) continue;

      try {
        Object.defineProperty(proto, "__dotaUiPlusSoundSuppressed", {
          configurable: false,
          enumerable: false,
          value: true
        });
      } catch {
        proto.__dotaUiPlusSoundSuppressed = true;
      }

      patchSoundManagerPrototype(proto);
    }
  }

  function patchSoundManagerPrototype(proto) {
    const originalBoot = proto.boot;
    if (typeof originalBoot === "function") {
      proto.boot = function (...args) {
        const result = originalBoot.apply(this, args);
        muteSoundManager(this);
        return result;
      };
    }

    const originalPlay = proto.play;
    if (typeof originalPlay === "function") {
      proto.play = function () {
        muteSoundManager(this);
        return false;
      };
    }

    const originalAdd = proto.add;
    if (typeof originalAdd === "function") {
      proto.add = function (...args) {
        muteSoundManager(this);
        const sound = originalAdd.apply(this, args);
        return mutePhaserSound(sound);
      };
    }
  }

  function muteSceneSoundManager(scene) {
    muteSoundManager(scene?.sound);
  }

  function muteSoundManager(manager) {
    if (!manager) return manager;

    try {
      manager.mute = true;
      manager.volume = 0;
    } catch {
      // Sound manager properties can be read-only in some Phaser backends.
    }

    if (!manager.__dotaUiPlusMutedSoundManager) {
      try {
        Object.defineProperty(manager, "__dotaUiPlusMutedSoundManager", {
          configurable: true,
          enumerable: false,
          value: true
        });
      } catch {
        manager.__dotaUiPlusMutedSoundManager = true;
      }
    }

    return manager;
  }

  function mutePhaserSound(sound) {
    if (!sound || sound.__dotaUiPlusMutedSound) return sound;

    try {
      sound.mute = true;
      sound.volume = 0;
    } catch {
      // Sound instances may expose setters only on some backends.
    }

    for (const method of ["play", "resume"]) {
      if (typeof sound[method] !== "function") continue;
      try {
        Object.defineProperty(sound, method, {
          configurable: true,
          enumerable: false,
          value() {
            try {
              sound.mute = true;
              sound.volume = 0;
            } catch {
              // Keep the sound silent if setters are unavailable.
            }
            return sound;
          }
        });
      } catch {
        // If the method cannot be replaced, the muted manager still suppresses output.
      }
    }

    try {
      Object.defineProperty(sound, "__dotaUiPlusMutedSound", {
        configurable: true,
        enumerable: false,
        value: true
      });
    } catch {
      sound.__dotaUiPlusMutedSound = true;
    }

    return sound;
  }

  function installHeroNameplateEnhancements(scene) {
    if (!scene || scene.__dotaUiPlusHeroNameplates) return;

    try {
      Object.defineProperty(scene, "__dotaUiPlusHeroNameplates", {
        configurable: false,
        enumerable: false,
        value: true
      });
    } catch {
      scene.__dotaUiPlusHeroNameplates = true;
    }

    const apply = () => {
      if (enhanceClientUnitHeroNameplates(scene)) return;
      enhanceFallbackHeroNameplates(scene);
    };
    if (scene.events && typeof scene.events.on === "function") {
      scene.events.on("postupdate", apply);
    } else {
      window.setInterval(apply, 33);
    }
    apply();
  }

  function throttleFrameWork(callback, intervalMs) {
    let lastRun = 0;
    return function () {
      const now = performance.now();
      if (now - lastRun < intervalMs) return;
      lastRun = now;
      callback();
    };
  }

  function enhanceHeroNameplates(scene) {
    if (!isNarrowMobileScreen()) return;
    if (enhanceClientUnitHeroNameplates(scene)) return;
    enhanceFallbackHeroNameplates(scene);
  }

  function enhanceFallbackHeroNameplates(scene) {
    if (!isNarrowMobileScreen()) return;

    const heroes = getSceneHeroRecords(scene);
    if (heroes.length === 0) return;

    const textObjects = getSceneDisplayList(scene)
      .filter(isPhaserTextLike);
    if (textObjects.length === 0) return;

    const loggedName = normalizePlayerLookupName(localStorage.getItem("dota_player_name"));
    for (const textObject of textObjects) {
      const text = getTextObjectValue(textObject);
      const hero = findHeroRecordForNameplateText(heroes, text);
      if (!hero) continue;

      const isLogged = loggedName && normalizePlayerLookupName(hero.name) === loggedName;
      enhanceHeroTitleText(textObject, isLogged);
      enhanceHeroNameplateCluster(textObject, isLogged);
    }
  }

  function enhanceClientUnitHeroNameplates(scene) {
    if (!(scene?.clientUnits instanceof Map)) return false;

    const snapshot = scene.latestSnapshot;
    const heroesByName = new Map(Array.isArray(snapshot?.heroScoreboard)
      ? snapshot.heroScoreboard.filter(hero => hero?.name).map(hero => [normalizePlayerLookupName(hero.name), hero])
      : []);
    const loggedName = normalizePlayerLookupName(localStorage.getItem("dota_player_name"));

    let touched = false;
    for (const unit of scene.clientUnits.values()) {
      if (!unit?.isHero || !unit.nameplate || !unit.sprite) continue;

      const ownerName = getTextObjectValue(unit.nameplate).replace(/^(?:\S+\s+)?\[\d+\]\s+/, "");
      const hero = heroesByName.get(normalizePlayerLookupName(ownerName)) || null;
      const isLogged = !!loggedName && normalizePlayerLookupName(hero?.name || ownerName) === loggedName;
      applyClientUnitHeroTitle(unit, isLogged);
      touched = true;
    }

    clearEnhancedClientUnitHeroBars(scene);
    return touched;
  }

  function applyClientUnitHeroTitle(unit, isLogged) {
    const nameplate = unit.nameplate;
    const sprite = unit.sprite;
    const fontSize = isLogged ? 19 : 17;
    const strokeThickness = isLogged ? 5 : 4;
    const iconSize = isLogged ? 23 : 20;
    const topY = (finiteNumber(sprite.y) ?? finiteNumber(nameplate.y) ?? 0) -
      ((positiveFiniteNumber(sprite.originY) ?? 0.5) * (positiveFiniteNumber(sprite.displayHeight) ?? positiveFiniteNumber(sprite.height) ?? 0));
    const titleY = topY - 7;

    const styleKey = `${isLogged ? "logged" : "normal"}:${fontSize}:${strokeThickness}`;
    if (nameplate.__dotaUiPlusNameplateStyleKey !== styleKey) {
      nameplate.__dotaUiPlusNameplateStyleKey = styleKey;
      if (typeof nameplate.setFontSize === "function") nameplate.setFontSize(fontSize);
      if (typeof nameplate.setStroke === "function") nameplate.setStroke(isLogged ? "#2b1900" : "#000000", strokeThickness);
      if (typeof nameplate.setShadow === "function") nameplate.setShadow(0, 2, "#000000", isLogged ? 8 : 5, true, true);
      if (typeof nameplate.setColor === "function") nameplate.setColor(isLogged ? "#fff2a6" : "#fcd312");
      if (typeof nameplate.setResolution === "function") nameplate.setResolution(2);
      if (typeof nameplate.setScale === "function") nameplate.setScale(1);
    }

    if (typeof nameplate.setPosition === "function") nameplate.setPosition(sprite.x, titleY);
    if (typeof nameplate.setDepth === "function") nameplate.setDepth(sprite.y + 6);

    const titleWidth = positiveFiniteNumber(nameplate.displayWidth) ?? positiveFiniteNumber(nameplate.width) ?? 0;
    if (unit.pfpSprite) {
      const iconKey = `${isLogged ? "logged" : "normal"}:${iconSize}`;
      if (unit.pfpSprite.__dotaUiPlusIconStyleKey !== iconKey) {
        unit.pfpSprite.__dotaUiPlusIconStyleKey = iconKey;
        if (typeof unit.pfpSprite.setDisplaySize === "function") unit.pfpSprite.setDisplaySize(iconSize, iconSize);
        if (isLogged && typeof unit.pfpSprite.setTint === "function") unit.pfpSprite.setTint(0xfff2a6);
        else if (!isLogged && typeof unit.pfpSprite.clearTint === "function") unit.pfpSprite.clearTint();
      }
      if (typeof unit.pfpSprite.setPosition === "function") {
        unit.pfpSprite.setPosition(nameplate.x - titleWidth / 2 - iconSize / 2 - 5, titleY - 1);
      }
      if (typeof unit.pfpSprite.setDepth === "function") unit.pfpSprite.setDepth(sprite.y + 6);
    }

    if (unit.honorHelmet) {
      const honorSize = iconSize - 2;
      if (unit.honorHelmet.__dotaUiPlusHonorSize !== honorSize) {
        unit.honorHelmet.__dotaUiPlusHonorSize = honorSize;
        if (typeof unit.honorHelmet.setDisplaySize === "function") unit.honorHelmet.setDisplaySize(honorSize, honorSize);
      }
      if (typeof unit.honorHelmet.setPosition === "function") unit.honorHelmet.setPosition(nameplate.x + titleWidth / 2 + 5, titleY + 1);
      if (typeof unit.honorHelmet.setDepth === "function") unit.honorHelmet.setDepth(sprite.y + 6);
    }
  }

  function drawEnhancedClientUnitHeroBars(scene, heroesByName, loggedName) {
    const gfx = ensureEnhancedHeroBarsGraphics(scene);
    if (!gfx || typeof gfx.clear !== "function") return;

    gfx.clear();
    const units = Array.isArray(scene.latestSnapshot?.units) ? scene.latestSnapshot.units : [];
    for (const rawUnit of units) {
      if (!rawUnit?.isHero) continue;
      const unit = scene.clientUnits.get(rawUnit.id);
      if (!unit?.sprite) continue;

      const hero = heroesByName.get(normalizePlayerLookupName(rawUnit.ownerName)) || null;
      const isLogged = !!loggedName && normalizePlayerLookupName(hero?.name || rawUnit.ownerName) === loggedName;
      const width = isLogged ? 72 : 64;
      const hpHeight = isLogged ? 8 : 7;
      const xpHeight = isLogged ? 6 : 5;
      const topY = unit.sprite.y - ((positiveFiniteNumber(unit.sprite.originY) ?? 0.5) * (positiveFiniteNumber(unit.sprite.displayHeight) ?? unit.sprite.height ?? 0));
      const left = unit.sprite.x - width / 2;
      const hpY = topY - 2;
      const xpY = topY + hpHeight + 1;
      const hpRatio = rawUnit.maxHp > 0 ? clamp(rawUnit.hp / rawUnit.maxHp, 0, 1) : 0;
      const xp = finiteNumber(rawUnit.heroXp) ?? finiteNumber(hero?.xp) ?? 0;
      const xpToNext = finiteNumber(rawUnit.heroXpToNext) ?? finiteNumber(hero?.xpToNext) ?? 1;
      const xpRatio = xpToNext > 0 ? clamp(xp / xpToNext, 0, 1) : 0;

      gfx.setDepth?.(unit.sprite.y + 5);
      gfx.fillStyle(0x050505, 0.78);
      gfx.fillRect(left - 1, hpY - 1, width + 2, hpHeight + xpHeight + 4);
      if (isLogged) {
        gfx.lineStyle(2, 0xfff2a6, 0.9);
        gfx.strokeRect(left - 2, hpY - 2, width + 4, hpHeight + xpHeight + 6);
      }
      gfx.fillStyle(0x7a1111, 1);
      gfx.fillRect(left, hpY, width, hpHeight);
      gfx.fillStyle(isLogged ? 0x62ff76 : 0x00e85c, 1);
      gfx.fillRect(left, hpY, width * hpRatio, hpHeight);
      gfx.fillStyle(0x17315f, 1);
      gfx.fillRect(left, xpY, width, xpHeight);
      gfx.fillStyle(isLogged ? 0x9ed8ff : 0xbb44ff, 1);
      gfx.fillRect(left, xpY, width * xpRatio, xpHeight);
    }
  }

  function clearEnhancedClientUnitHeroBars(scene) {
    const gfx = scene?.__dotaUiPlusHeroBarsGfx;
    if (gfx && typeof gfx.clear === "function") gfx.clear();
  }

  function ensureEnhancedHeroBarsGraphics(scene) {
    if (scene.__dotaUiPlusHeroBarsGfx?.active !== false) return scene.__dotaUiPlusHeroBarsGfx;
    if (!scene.add || typeof scene.add.graphics !== "function") return null;

    const gfx = scene.add.graphics();
    if (typeof gfx.setDepth === "function") gfx.setDepth(1000000);
    scene.__dotaUiPlusHeroBarsGfx = gfx;
    return gfx;
  }

  function isNarrowMobileScreen() {
    return window.innerWidth <= NARROW_SCREEN_MAX_WIDTH || window.matchMedia?.("(pointer: coarse)")?.matches;
  }

  function getSceneDisplayList(scene) {
    const lists = [
      scene?.children?.list,
      scene?.sys?.displayList?.list
    ];
    const seen = new Set();
    const results = [];

    for (const list of lists) {
      if (!Array.isArray(list)) continue;
      for (const item of list) collectDisplayObjects(item, seen, results);
    }
    return results;
  }

  function collectDisplayObjects(value, seen, results) {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    results.push(value);

    if (Array.isArray(value.list)) {
      for (const child of value.list) collectDisplayObjects(child, seen, results);
    }
  }

  function getSceneHeroRecords(scene) {
    const records = [];
    const seen = new Set();
    for (const source of getSceneHeroCollections(scene)) {
      collectHeroRecords(source, records, seen);
    }
    return records;
  }

  function collectHeroRecords(value, records, seen) {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);

    const name = readHeroRecordName(value);
    if (name) records.push({ name, value });

    if (value instanceof Map) {
      for (const [key, entry] of value.entries()) {
        if (typeof key === "string" && entry && typeof entry === "object") {
          const entryName = readHeroRecordName(entry) || key;
          records.push({ name: entryName, value: entry });
        }
        collectHeroRecords(entry, records, seen);
      }
      return;
    }

    if (Array.isArray(value) || value instanceof Set) {
      for (const entry of value) collectHeroRecords(entry, records, seen);
      return;
    }

    for (const key of ["hero", "unit", "sprite", "gameObject", "data"]) {
      collectHeroRecords(value[key], records, seen);
    }
  }

  function readHeroRecordName(value) {
    for (const key of ["name", "ownerName", "playerName", "heroName", "displayName"]) {
      if (typeof value?.[key] === "string" && value[key].trim()) return value[key].trim();
    }

    const data = value?.data;
    if (data && typeof data.get === "function") {
      for (const key of ["name", "ownerName", "playerName", "heroName"]) {
        try {
          const name = data.get(key);
          if (typeof name === "string" && name.trim()) return name.trim();
        } catch {
          // Ignore game data manager access errors.
        }
      }
    }
    return "";
  }

  function isPhaserTextLike(value) {
    return !!value &&
      typeof value === "object" &&
      (typeof value.setText === "function" || typeof value.setFontSize === "function") &&
      typeof getTextObjectValue(value) === "string";
  }

  function getTextObjectValue(value) {
    const text = typeof value?.text === "string"
      ? value.text
      : typeof value?._text === "string"
        ? value._text
        : "";
    return text.replace(/\s+/g, " ").trim();
  }

  function findHeroRecordForNameplateText(heroes, text) {
    const normalizedText = normalizePlayerLookupName(text);
    if (!normalizedText) return null;

    return heroes
      .filter(hero => hero?.name)
      .sort((left, right) => right.name.length - left.name.length)
      .find(hero => {
        const normalizedName = normalizePlayerLookupName(hero.name);
        return normalizedName && (
          normalizedText === normalizedName ||
          normalizedText.includes(normalizedName)
        );
      }) || null;
  }

  function enhanceHeroTitleText(textObject, isLogged) {
    if (!textObject.__dotaUiPlusHeroTitleBaseSize) {
      textObject.__dotaUiPlusHeroTitleBaseSize = getPhaserTextFontSize(textObject);
    }
    if (!textObject.__dotaUiPlusHeroTitleBaseScale) {
      textObject.__dotaUiPlusHeroTitleBaseScale = {
        x: positiveFiniteNumber(textObject.scaleX) ?? 1,
        y: positiveFiniteNumber(textObject.scaleY) ?? 1
      };
    }
    if (!textObject.__dotaUiPlusHeroTitleBaseY && Number.isFinite(textObject.y)) {
      textObject.__dotaUiPlusHeroTitleBaseY = textObject.y;
    }

    const originalSize = textObject.__dotaUiPlusHeroTitleBaseSize;
    const textScale = isLogged ? 1.36 : 1.25;
    const targetSize = Math.max(isLogged ? 18 : 16, Math.round(originalSize * (isLogged ? 1.18 : 1.1)));
    if (typeof textObject.setFontSize === "function") textObject.setFontSize(targetSize);
    else if (textObject.style) textObject.style.fontSize = `${targetSize}px`;

    if (typeof textObject.setScale === "function") {
      textObject.setScale(
        textObject.__dotaUiPlusHeroTitleBaseScale.x * textScale,
        textObject.__dotaUiPlusHeroTitleBaseScale.y * textScale
      );
    } else {
      textObject.scaleX = textObject.__dotaUiPlusHeroTitleBaseScale.x * textScale;
      textObject.scaleY = textObject.__dotaUiPlusHeroTitleBaseScale.y * textScale;
    }

    if (Number.isFinite(textObject.__dotaUiPlusHeroTitleBaseY)) {
      textObject.y = textObject.__dotaUiPlusHeroTitleBaseY + (isLogged ? 8 : 6);
    }

    if (typeof textObject.setResolution === "function") textObject.setResolution(2);
    if (typeof textObject.setStroke === "function") {
      textObject.setStroke(isLogged ? "#2b1900" : "#000000", isLogged ? 5 : 4);
    }
    if (typeof textObject.setShadow === "function") {
      textObject.setShadow(0, 2, "#000000", isLogged ? 8 : 5, true, true);
    }
    if (isLogged && typeof textObject.setColor === "function") textObject.setColor("#fff2a6");
    if (isLogged && typeof textObject.setTint === "function") textObject.setTint(0xfff2a6);

    textObject.__dotaUiPlusHeroTitleEnhanced = true;
  }

  function getPhaserTextFontSize(textObject) {
    const styleSize = textObject?.style?.fontSize;
    const parsedStyleSize = typeof styleSize === "string"
      ? parseFloat(styleSize)
      : finiteNumber(styleSize);
    if (parsedStyleSize && parsedStyleSize > 0) return parsedStyleSize;

    const computedSize = finiteNumber(textObject?.fontSize) ?? finiteNumber(textObject?._fontSize);
    return computedSize && computedSize > 0 ? computedSize : 13;
  }

  function enhanceHeroNameplateCluster(textObject, isLogged) {
    const parent = textObject.parentContainer;
    if (!parent || !Array.isArray(parent.list)) return;
    if (!parent.__dotaUiPlusHeroNameplateBaseY && Number.isFinite(parent.y)) {
      parent.__dotaUiPlusHeroNameplateBaseY = parent.y;
    }
    if (Number.isFinite(parent.__dotaUiPlusHeroNameplateBaseY)) {
      parent.y = parent.__dotaUiPlusHeroNameplateBaseY + (isLogged ? 9 : 7);
    }

    for (const child of parent.list) {
      if (!child || child === textObject) continue;
      if (isLikelyHeroBar(child, textObject)) {
        continue;
      }
      if (isLikelyRankIcon(child, textObject)) {
        enlargeRankNameplateIcon(child, isLogged);
      }
    }
  }

  function isLikelyHeroBar(child, textObject) {
    if (isPhaserTextLike(child)) return false;

    const width = positiveFiniteNumber(child.displayWidth) ?? positiveFiniteNumber(child.width);
    const height = positiveFiniteNumber(child.displayHeight) ?? positiveFiniteNumber(child.height);
    if (width === null || height === null) return false;
    if (width < 18 || width > 180 || height < 2 || height > 14) return false;

    const dx = Math.abs((finiteNumber(child.x) ?? 0) - (finiteNumber(textObject.x) ?? 0));
    const dy = Math.abs((finiteNumber(child.y) ?? 0) - (finiteNumber(textObject.y) ?? 0));
    return dx <= Math.max(90, width) && dy <= 54;
  }

  function isLikelyRankIcon(child, textObject) {
    const width = positiveFiniteNumber(child.displayWidth) ?? positiveFiniteNumber(child.width);
    const height = positiveFiniteNumber(child.displayHeight) ?? positiveFiniteNumber(child.height);
    if (width === null || height === null) return false;
    if (width < 8 || width > 72 || height < 8 || height > 72) return false;

    const dx = Math.abs((finiteNumber(child.x) ?? 0) - (finiteNumber(textObject.x) ?? 0));
    const dy = Math.abs((finiteNumber(child.y) ?? 0) - (finiteNumber(textObject.y) ?? 0));
    return dx <= 95 && dy <= 46;
  }

  function enlargeHeroBar(child, isLogged) {
    if (!child.__dotaUiPlusHeroBarBaseSize) {
      child.__dotaUiPlusHeroBarBaseSize = {
        width: positiveFiniteNumber(child.displayWidth) ?? positiveFiniteNumber(child.width),
        height: positiveFiniteNumber(child.displayHeight) ?? positiveFiniteNumber(child.height)
      };
    }

    const width = child.__dotaUiPlusHeroBarBaseSize.width;
    const height = child.__dotaUiPlusHeroBarBaseSize.height;
    if (width === null || height === null) return;
    const nextHeight = Math.max(isLogged ? 8 : 7, Math.round(height * (isLogged ? 1.85 : 1.65)));
    const nextWidth = Math.max(width, Math.round(width * 1.08));

    if (typeof child.setDisplaySize === "function") {
      child.setDisplaySize(nextWidth, nextHeight);
    } else {
      child.displayWidth = nextWidth;
      child.displayHeight = nextHeight;
    }

    if (isLogged && typeof child.setStrokeStyle === "function") {
      child.setStrokeStyle(1, 0xfff2a6, 0.72);
    }
    child.__dotaUiPlusHeroBarEnhanced = true;
  }

  function enlargeRankNameplateIcon(child, isLogged) {
    if (!child.__dotaUiPlusRankNameplateBaseSize) {
      child.__dotaUiPlusRankNameplateBaseSize = {
        width: positiveFiniteNumber(child.displayWidth) ?? positiveFiniteNumber(child.width),
        height: positiveFiniteNumber(child.displayHeight) ?? positiveFiniteNumber(child.height)
      };
    }

    const width = child.__dotaUiPlusRankNameplateBaseSize.width;
    const height = child.__dotaUiPlusRankNameplateBaseSize.height;
    if (width === null || height === null) return;
    const multiplier = isLogged ? 1.36 : 1.22;

    if (typeof child.setDisplaySize === "function") {
      child.setDisplaySize(Math.round(width * multiplier), Math.round(height * multiplier));
    } else {
      child.displayWidth = Math.round(width * multiplier);
      child.displayHeight = Math.round(height * multiplier);
    }

    if (isLogged && typeof child.setTint === "function") child.setTint(0xfff2a6);
    child.__dotaUiPlusRankNameplateEnhanced = true;
  }

  function patchNativeMinimapDraw(scene) {
    const original = scene.drawMinimap;
    if (typeof original !== "function" || scene.__dotaUiPlusNativeMinimapDrawPatched) return;

    try {
      Object.defineProperty(scene, "__dotaUiPlusNativeMinimapDrawPatched", {
        configurable: false,
        enumerable: false,
        value: true
      });
    } catch {
      scene.__dotaUiPlusNativeMinimapDrawPatched = true;
    }

    scene.drawMinimap = function () {
      if (this.minimapGfx) this.minimapGfx.clear();

      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;
      const narrow = screenWidth <= NARROW_SCREEN_MAX_WIDTH;
      const width = narrow ? 100 : 240;
      const height = narrow ? 84 : 160;
      const left = narrow ? 0 : 10;
      const top = screenHeight - height - (narrow ? 3 : 5);
      const scaleX = this.scale && screenWidth > 0 ? this.scale.width / screenWidth : 1;
      const scaleY = this.scale && screenHeight > 0 ? this.scale.height / screenHeight : 1;
      this.minimapBounds = {
        x: left * scaleX,
        y: top * scaleY,
        w: width * scaleX,
        h: height * scaleY
      };

      if (Array.isArray(this.activePings) && this.activePings.length > 0) {
        const now = Date.now();
        this.activePings = this.activePings.filter(ping => ping.expiresAt > now);
      }
    };
  }

  function installMinimapCameraBridge(scene) {
    if (!scene || scene.__dotaUiPlusMinimapCameraBridge) return;

    try {
      Object.defineProperty(scene, "__dotaUiPlusMinimapCameraBridge", {
        configurable: false,
        enumerable: false,
        value: true
      });
    } catch {
      scene.__dotaUiPlusMinimapCameraBridge = true;
    }

    let lastSampledAt = 0;
    let lastPostedAt = 0;
    let lastSignature = "";

    const postCameraState = (force = false, options = null) => {
      const now = performance.now();
      if (!force && now - lastSampledAt < MINIMAP_CAMERA_POST_INTERVAL_MS) return;
      lastSampledAt = now;

      const snapshot = readMinimapCameraSnapshot(scene, options);
      if (!snapshot) return;

      const signature = [
        Math.round(snapshot.x * 10),
        Math.round(snapshot.y * 10),
        Math.round(snapshot.width * 10),
        Math.round(snapshot.height * 10),
        Math.round(snapshot.zoom * 1000)
      ].join("|");

      if (!force && signature === lastSignature && now - lastPostedAt < MINIMAP_CAMERA_HEARTBEAT_INTERVAL_MS) return;

      lastPostedAt = now;
      lastSignature = signature;
      window.postMessage({
        source: "dota-ui-plus-bridge",
        type: "minimap-camera",
        camera: snapshot
      }, window.location.origin);
    };

    window.addEventListener("message", event => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const message = event.data;
      if (!message || message.source !== "dota-ui-plus") return;
      if (message.type === "minimap-camera-pan") {
        applyMinimapCameraPan(scene, message.centerX, message.centerY, null, message.bounds);
      } else if (message.type === "minimap-camera-joystick-pan") {
        applyMinimapCameraJoystickPan(scene, message.deltaX, message.deltaY);
      } else if (message.type === "minimap-camera-nudge") {
        applyMinimapCameraNudge(scene, message.deltaX, message.deltaY);
      } else if (message.type === "minimap-camera-zoom") {
        applyMinimapCameraZoom(scene, message.multiplier);
      } else if (message.type === "minimap-camera-focus") {
        applyMinimapCameraFocus(scene, message);
      } else {
        return;
      }
      postCameraState(true, { preferScroll: true });
    });

    if (scene.events && typeof scene.events.on === "function") {
      scene.events.on("postupdate", () => postCameraState(false));
    } else {
      window.setInterval(() => postCameraState(false), MINIMAP_CAMERA_POST_INTERVAL_MS);
    }

    postCameraState(true);
  }

  function readMinimapCameraSnapshot(scene, options = null) {
    const camera = scene?.cameras?.main;
    if (!camera) return null;

    const view = camera.worldView || {};
    const zoom = finiteNumber(camera.zoom) || 1;
    const cameraWidth = positiveFiniteNumber(camera.width);
    const cameraHeight = positiveFiniteNumber(camera.height);
    const viewWidth = positiveFiniteNumber(view.width);
    const viewHeight = positiveFiniteNumber(view.height);
    const displayWidth = positiveFiniteNumber(camera.displayWidth);
    const displayHeight = positiveFiniteNumber(camera.displayHeight);
    const zoomWidth = cameraWidth !== null ? cameraWidth / zoom : null;
    const zoomHeight = cameraHeight !== null ? cameraHeight / zoom : null;
    const width = options?.preferScroll
      ? zoomWidth ?? viewWidth ?? displayWidth
      : viewWidth ?? displayWidth ?? zoomWidth;
    const height = options?.preferScroll
      ? zoomHeight ?? viewHeight ?? displayHeight
      : viewHeight ?? displayHeight ?? zoomHeight;
    if (width === null || height === null) return null;

    const x = options?.preferScroll
      ? finiteNumber(camera.scrollX) ?? finiteNumber(view.x)
      : finiteNumber(view.x) ?? finiteNumber(camera.scrollX);
    const y = options?.preferScroll
      ? finiteNumber(camera.scrollY) ?? finiteNumber(view.y)
      : finiteNumber(view.y) ?? finiteNumber(camera.scrollY);
    if (x === null || y === null) return null;

    return {
      x,
      y,
      width,
      height,
      zoom,
      bounds: readMinimapCameraBounds(camera),
      updatedAt: Date.now()
    };
  }

  function applyMinimapCameraPan(scene, centerX, centerY, snapshotOverride = null, boundsOverride = null) {
    const camera = scene?.cameras?.main;
    if (!camera) return;

    const snapshot = snapshotOverride || readMinimapCameraSnapshot(scene);
    if (!snapshot) return;
    const effectiveSnapshot = boundsOverride
      ? { ...snapshot, bounds: getCanonicalCameraBounds(boundsOverride) }
      : snapshot;

    const center = clampMinimapCameraCenter(
      finiteNumber(centerX) ?? effectiveSnapshot.x + effectiveSnapshot.width / 2,
      finiteNumber(centerY) ?? effectiveSnapshot.y + effectiveSnapshot.height / 2,
      effectiveSnapshot
    );

    if (typeof scene.disableFollow === "function") {
      scene.disableFollow();
    } else {
      scene.cameraFollowing = false;
      document.getElementById("cam-snap")?.classList.remove("active");
    }

    ensureCanonicalMinimapCameraBounds(camera, effectiveSnapshot.bounds);
    setMinimapCameraScroll(camera, center.x - effectiveSnapshot.width / 2, center.y - effectiveSnapshot.height / 2);
  }

  function applyMinimapCameraNudge(scene, deltaX, deltaY) {
    const snapshot = readMinimapCameraSnapshot(scene, { preferScroll: true });
    if (!snapshot) return;

    const dx = finiteNumber(deltaX) ?? 0;
    const dy = finiteNumber(deltaY) ?? 0;
    if (dx === 0 && dy === 0) return;

    applyMinimapCameraPan(
      scene,
      snapshot.x + snapshot.width / 2 + dx,
      snapshot.y + snapshot.height / 2 + dy,
      snapshot
    );
  }

  function applyMinimapCameraJoystickPan(scene, deltaX, deltaY) {
    const camera = scene?.cameras?.main;
    if (!camera) return;

    const dx = finiteNumber(deltaX) ?? 0;
    const dy = finiteNumber(deltaY) ?? 0;
    if (dx === 0 && dy === 0) return;

    if (typeof scene.disableFollow === "function") {
      scene.disableFollow();
    } else {
      scene.cameraFollowing = false;
      document.getElementById("cam-snap")?.classList.remove("active");
    }

    camera.scrollX = (finiteNumber(camera.scrollX) ?? finiteNumber(camera.worldView?.x) ?? 0) + dx;
    camera.scrollY = (finiteNumber(camera.scrollY) ?? finiteNumber(camera.worldView?.y) ?? 0) + dy;
  }

  function applyMinimapCameraZoom(scene, multiplier) {
    const camera = scene?.cameras?.main;
    if (!camera) return;

    const snapshot = readMinimapCameraSnapshot(scene, { preferScroll: true });
    if (!snapshot) return;

    const factor = finiteNumber(multiplier);
    if (factor === null || factor <= 0) return;

    const currentZoom = positiveFiniteNumber(camera.zoom) ?? positiveFiniteNumber(snapshot.zoom) ?? 1;
    const nextZoom = clamp(currentZoom * factor, MINIMAP_CAMERA_MIN_ZOOM, MINIMAP_CAMERA_MAX_ZOOM);
    if (Math.abs(nextZoom - currentZoom) < 0.001) return;

    const centerX = snapshot.x + snapshot.width / 2;
    const centerY = snapshot.y + snapshot.height / 2;
    if (typeof camera.setZoom === "function") camera.setZoom(nextZoom);
    else camera.zoom = nextZoom;

    const cameraWidth = positiveFiniteNumber(camera.width) ?? snapshot.width * currentZoom;
    const cameraHeight = positiveFiniteNumber(camera.height) ?? snapshot.height * currentZoom;
    const nextSnapshot = {
      ...snapshot,
      width: cameraWidth / nextZoom,
      height: cameraHeight / nextZoom,
      zoom: nextZoom
    };
    const center = clampMinimapCameraCenter(centerX, centerY, nextSnapshot);
    ensureCanonicalMinimapCameraBounds(camera, nextSnapshot.bounds);
    setMinimapCameraScroll(camera, center.x - nextSnapshot.width / 2, center.y - nextSnapshot.height / 2);
  }

  function applyMinimapCameraFocus(scene, message = null) {
    if (!scene) return;

    const focusName = getSceneFocusHeroName(scene, message);
    const hero = findSceneHeroForPlayer(scene, focusName || message?.heroName || message?.playerName);
    const heroName = focusName || getSceneHeroName(hero);
    if (!heroName && !hero) return;

    if (heroName) {
      try {
        scene.selectedHeroName = heroName;
      } catch {
        // Read-only scene field; keep the camera focus fallback below.
      }
    }

    if (heroName && typeof scene.snapToHero === "function") {
      callSceneMethodWithArgs(scene, "snapToHero", [heroName]);
    } else if (typeof scene.enableFollow === "function") {
      callSceneMethodWithArgs(scene, "enableFollow", hero ? [hero] : []);
    } else if (typeof scene.focusCamera === "function") {
      callSceneMethodWithArgs(scene, "focusCamera", hero ? [hero] : []);
    } else if (typeof scene.snapCameraToPlayer === "function") {
      callSceneMethodWithArgs(scene, "snapCameraToPlayer", hero ? [hero] : []);
    } else {
      focusCameraOnHeroSprite(scene, hero);
    }

    if (hero) selectSceneHero(scene, hero);

    if (!isMobileCleanLayoutActive() && typeof scene.updateBottomHud === "function") {
      callSceneMethodWithArgs(scene, "updateBottomHud", []);
    }

    if (shouldEnableSceneCameraFollow(scene, heroName)) {
      scene.cameraFollowing = true;
      scene.followToggledAt = Date.now();
      scene.dragPrev = null;
      document.getElementById("cam-snap")?.classList.add("active");
    }
  }

  function getSceneFocusHeroName(scene, message = null) {
    const playerName = normalizeSceneHeroName(message?.playerName);
    const heroName = normalizeSceneHeroName(message?.heroName);
    const scenePlayerName = normalizeSceneHeroName(scene?.playerName);
    const selectedHeroName = normalizeSceneHeroName(scene?.selectedHeroName);
    const playerInGame = scene?.playerInGame === true;
    if (playerInGame && (scenePlayerName || playerName)) return scenePlayerName || playerName;
    return selectedHeroName || heroName || playerName;
  }

  function shouldEnableSceneCameraFollow(scene, heroName) {
    const playerName = normalizePlayerLookupName(scene?.playerName);
    const playerInGame = scene?.playerInGame === true && !!playerName;
    if (!playerInGame) return true;

    const targetName = normalizePlayerLookupName(heroName);
    if (!targetName || targetName !== playerName) return false;

    const hero = findHeroScoreboardEntry(scene, targetName);
    return hero?.alive ?? true;
  }

  function findHeroScoreboardEntry(scene, heroName) {
    const targetName = normalizePlayerLookupName(heroName);
    const scoreboard = scene?.latestSnapshot?.heroScoreboard;
    if (!targetName || !Array.isArray(scoreboard)) return null;
    return scoreboard.find(entry => normalizePlayerLookupName(entry?.name) === targetName) || null;
  }

  function focusCameraOnHeroSprite(scene, hero) {
    const camera = scene?.cameras?.main;
    if (!camera || !hero) return;
    const x = finiteNumber(hero.x) ?? finiteNumber(hero.serverX) ?? finiteNumber(hero.sprite?.x);
    const y = finiteNumber(hero.y) ?? finiteNumber(hero.serverY) ?? finiteNumber(hero.sprite?.y);
    if (x === null || y === null) return;
    camera.scrollX = x - (positiveFiniteNumber(camera.width) ?? 0) / 2;
    camera.scrollY = y - (positiveFiniteNumber(camera.height) ?? 0) / 2;
  }

  function getSceneHeroName(hero) {
    for (const key of ["ownerName", "name", "playerName", "heroName", "displayName"]) {
      const value = normalizeSceneHeroName(hero?.[key]);
      if (value) return value;
    }
    const data = hero?.data;
    if (data && typeof data.get === "function") {
      for (const key of ["ownerName", "name", "playerName", "heroName"]) {
        try {
          const value = normalizeSceneHeroName(data.get(key));
          if (value) return value;
        } catch {
          // Ignore game data manager access errors.
        }
      }
    }
    return "";
  }

  function normalizeSceneHeroName(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function isMobileCleanLayoutActive() {
    return document.documentElement?.dataset.dotaUiPlusMobileClean === "1";
  }

  function selectSceneHero(scene, hero) {
    if (!scene || !hero) return false;

    for (const methodName of ["selectHero", "selectUnit", "setSelectedHero", "setSelectedUnit", "focusHero"]) {
      if (callSceneMethod(scene, methodName, hero)) return true;
    }

    let selected = false;
    for (const key of ["selectedHero", "selectedUnit", "selected", "controlledHero", "playerHero"]) {
      if (key in scene) {
        try {
          scene[key] = hero;
          selected = true;
        } catch {
          // Read-only scene field; keep trying other names.
        }
      }
    }
    return selected;
  }

  function callSceneMethod(scene, methodName, hero) {
    return callSceneMethodWithArgs(scene, methodName, hero !== undefined ? [hero] : []);
  }

  function callSceneMethodWithArgs(scene, methodName, args = []) {
    const method = scene?.[methodName];
    if (typeof method !== "function") return false;

    try {
      method.apply(scene, args);
      return true;
    } catch {
      try {
        method.call(scene);
        return true;
      } catch {
        return false;
      }
    }
  }

  function findSceneHeroForPlayer(scene, rawName) {
    const targetName = normalizePlayerLookupName(rawName || localStorage.getItem("dota_player_name"));
    if (!targetName || !scene || typeof scene !== "object") return null;

    const seen = new Set();
    for (const value of getSceneHeroCollections(scene)) {
      const hero = findHeroInValue(value, targetName, seen);
      if (hero) return hero;
    }
    return null;
  }

  function getSceneHeroCollections(scene) {
    return [
      scene.playerHero,
      scene.localHero,
      scene.myHero,
      scene.controlledHero,
      scene.selectedHero,
      scene.heroes,
      scene.heroSprites,
      scene.heroObjects,
      scene.players,
      scene.units,
      scene.unitSprites,
      scene.children?.list
    ];
  }

  function findHeroInValue(value, targetName, seen) {
    if (!value || seen.has(value)) return null;
    if (typeof value !== "object") return null;
    seen.add(value);

    if (doesHeroMatchPlayerName(value, targetName)) return value;

    if (value instanceof Map) {
      for (const [key, entry] of value.entries()) {
        if (normalizePlayerLookupName(key) === targetName) return entry;
        const match = findHeroInValue(entry, targetName, seen);
        if (match) return match;
      }
      return null;
    }

    if (Array.isArray(value) || value instanceof Set) {
      for (const entry of value) {
        const match = findHeroInValue(entry, targetName, seen);
        if (match) return match;
      }
      return null;
    }

    for (const key of ["hero", "unit", "sprite", "gameObject", "data"]) {
      const match = findHeroInValue(value[key], targetName, seen);
      if (match) return match;
    }
    return null;
  }

  function doesHeroMatchPlayerName(hero, targetName) {
    for (const key of ["name", "ownerName", "playerName", "heroName", "displayName"]) {
      if (normalizePlayerLookupName(hero?.[key]) === targetName) return true;
    }

    const data = hero?.data;
    if (data && typeof data.get === "function") {
      for (const key of ["name", "ownerName", "playerName", "heroName"]) {
        try {
          if (normalizePlayerLookupName(data.get(key)) === targetName) return true;
        } catch {
          // Ignore game data manager access errors.
        }
      }
    }
    return false;
  }

  function normalizePlayerLookupName(value) {
    return String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function clampMinimapCameraCenter(centerX, centerY, snapshot) {
    const halfWidth = Math.max(0, (finiteNumber(snapshot?.width) ?? 0) / 2);
    const halfHeight = Math.max(0, (finiteNumber(snapshot?.height) ?? 0) / 2);
    const bounds = getCanonicalCameraBounds(snapshot?.bounds);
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

  function setMinimapCameraScroll(camera, scrollX, scrollY) {
    if (!camera) return;
    if (typeof camera.setScroll === "function") {
      camera.setScroll(scrollX, scrollY);
    }
    camera.scrollX = scrollX;
    camera.scrollY = scrollY;
  }

  function readMinimapCameraBounds(camera) {
    if (camera?.__dotaUiPlusBaseCameraBounds) return getCanonicalCameraBounds(camera.__dotaUiPlusBaseCameraBounds);

    let rawBounds = null;
    if (typeof camera?.getBounds === "function") {
      try {
        rawBounds = camera.getBounds();
      } catch {
        rawBounds = null;
      }
    }
    rawBounds = rawBounds || camera?._bounds || camera?.bounds;
    return getCanonicalCameraBounds(rawBounds);
  }

  function ensureCanonicalMinimapCameraBounds(camera, rawBounds) {
    if (!camera || typeof camera.setBounds !== "function") return;
    const bounds = getCanonicalCameraBounds(rawBounds);
    const current = normalizeMinimapCameraBounds(camera?._bounds || camera?.bounds);
    if (
      current &&
      current.x <= bounds.x &&
      current.y <= bounds.y &&
      current.x + current.width >= bounds.x + bounds.width &&
      current.y + current.height >= bounds.y + bounds.height
    ) {
      return;
    }

    try {
      camera.setBounds(bounds.x, bounds.y, bounds.width, bounds.height);
    } catch {
      // Keep direct scroll fallback available if the game camera rejects bounds changes.
    }
  }

  function normalizeMinimapCameraBounds(rawBounds) {
    if (!rawBounds || typeof rawBounds !== "object") return null;
    const x = finiteNumber(rawBounds.x) ?? 0;
    const y = finiteNumber(rawBounds.y) ?? 0;
    const width = positiveFiniteNumber(rawBounds.width);
    const height = positiveFiniteNumber(rawBounds.height);
    if (width === null || height === null) return null;
    return { x, y, width, height };
  }

  function installGameAudioMutePatch() {
    if (window.__dotaUiPlusGameAudioMuted) return;
    window.__dotaUiPlusGameAudioMuted = true;

    patchHtmlMediaPlayback();
    patchAudioConstructor();
    patchAudioContextConstructor("AudioContext");
    patchAudioContextConstructor("webkitAudioContext");
    muteExistingMediaElements();
    installMediaMuteObserver();
  }

  function patchHtmlMediaPlayback() {
    const proto = window.HTMLMediaElement?.prototype;
    const nativePlay = proto?.play;
    if (!proto || typeof nativePlay !== "function" || proto.__dotaUiPlusPlayMuted) return;

    try {
      Object.defineProperty(proto, "__dotaUiPlusPlayMuted", {
        configurable: false,
        enumerable: false,
        value: true
      });
      Object.defineProperty(proto, "play", {
        configurable: true,
        enumerable: false,
        value(...args) {
          if (shouldAllowMediaElement(this)) {
            return nativePlay.apply(this, args);
          }

          muteMediaElement(this);
          return Promise.resolve();
        }
      });
    } catch {
      // If the browser refuses prototype patching, the observer still mutes DOM media.
    }
  }

  function patchAudioConstructor() {
    const NativeAudio = window.Audio;
    if (typeof NativeAudio !== "function" || NativeAudio.__dotaUiPlusMutedConstructor) return;

    function MutedAudio(...args) {
      const audio = new NativeAudio(...args);
      if (!shouldAllowMediaElement(audio)) muteMediaElement(audio);
      return audio;
    }

    try {
      Object.setPrototypeOf(MutedAudio, NativeAudio);
      MutedAudio.prototype = NativeAudio.prototype;
      Object.defineProperty(MutedAudio, "__dotaUiPlusMutedConstructor", {
        configurable: false,
        enumerable: false,
        value: true
      });
      Object.defineProperty(window, "Audio", {
        configurable: true,
        writable: true,
        value: MutedAudio
      });
    } catch {
      // Keep the native constructor if it cannot be replaced.
    }
  }

  function patchAudioContextConstructor(name) {
    const NativeAudioContext = window[name];
    if (typeof NativeAudioContext !== "function" || NativeAudioContext.__dotaUiPlusMutedConstructor) return;

    function MutedAudioContext(...args) {
      return muteAudioContext(new NativeAudioContext(...args));
    }

    try {
      Object.setPrototypeOf(MutedAudioContext, NativeAudioContext);
      MutedAudioContext.prototype = NativeAudioContext.prototype;
      Object.defineProperty(MutedAudioContext, "__dotaUiPlusMutedConstructor", {
        configurable: false,
        enumerable: false,
        value: true
      });
      Object.defineProperty(window, name, {
        configurable: true,
        writable: true,
        value: MutedAudioContext
      });
    } catch {
      // Leave WebAudio untouched if this environment does not allow replacement.
    }
  }

  function muteAudioContext(context) {
    if (!context || context.__dotaUiPlusMutedAudioContext) return context;

    try {
      Object.defineProperty(context, "__dotaUiPlusMutedAudioContext", {
        configurable: false,
        enumerable: false,
        value: true
      });
    } catch {
      return context;
    }

    try {
      context.suspend?.();
    } catch {
      // Some browsers reject suspend() before the context is fully initialized.
    }

    if (typeof context.resume === "function") {
      try {
        Object.defineProperty(context, "resume", {
          configurable: true,
          enumerable: false,
          value() {
            try {
              context.suspend?.();
            } catch {
              // Keep game-created contexts silent even if resume is called repeatedly.
            }
            return Promise.resolve();
          }
        });
      } catch {
        // A non-configurable resume method just means suspend() has to carry the mute.
      }
    }

    return context;
  }

  function installMediaMuteObserver() {
    if (typeof MutationObserver !== "function" || !document.documentElement) return;

    const observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          muteMediaTree(node);
        }
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  function muteExistingMediaElements() {
    muteMediaTree(document.documentElement);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => muteMediaTree(document.documentElement), { once: true });
    }
  }

  function muteMediaTree(node) {
    if (!node) return;
    if (node instanceof HTMLMediaElement) {
      muteMediaElement(node);
      return;
    }

    if (typeof node.querySelectorAll !== "function") return;
    node.querySelectorAll("audio, video").forEach(element => {
      if (element instanceof HTMLMediaElement) muteMediaElement(element);
    });
  }

  function muteMediaElement(element) {
    if (!(element instanceof HTMLMediaElement) || shouldAllowMediaElement(element)) return;

    try {
      element.pause();
    } catch {
      // Ignore media elements that are not ready to pause yet.
    }
    try {
      element.muted = true;
      element.volume = 0;
    } catch {
      // Volume can be read-only for unusual media implementations.
    }
  }

  function shouldAllowMediaElement(element) {
    if (!(element instanceof HTMLMediaElement)) return false;
    return isExtensionMediaSource(element.currentSrc) || isExtensionMediaSource(element.src);
  }

  function isExtensionMediaSource(value) {
    if (!value) return false;

    try {
      return new URL(value, window.location.href).protocol === EXTENSION_URL_PROTOCOL;
    } catch {
      return String(value).startsWith(`${EXTENSION_URL_PROTOCOL}//`);
    }
  }

  function DotaUiPlusWebSocket(url, protocols) {
    const socket = protocols === undefined
      ? new NativeWebSocket(url)
      : new NativeWebSocket(url, protocols);
    const nativeAddEventListener = socket.addEventListener.bind(socket);

    installRankIconMessagePatch(socket);

    try {
      nativeAddEventListener("message", event => {
        if (typeof event.data !== "string") return;
        window.postMessage({
          source: "dota-ui-plus-bridge",
          type: "ws-message",
          data: event.data
        }, window.location.origin);
      });
    } catch {
      // Leave the real socket untouched if mirroring fails.
    }

    return socket;
  }

  function installApiRequestBridge() {
    window.addEventListener("message", event => {
      if (event.source !== window || event.origin !== window.location.origin) return;

      const message = event.data;
      if (!message || message.source !== "dota-ui-plus" || message.type !== "api-request") return;

      handleApiRequest(message);
    });
  }

  async function handleApiRequest(message) {
    const requestId = typeof message.requestId === "string" ? message.requestId : "";
    if (!requestId) return;

    try {
      const data = await callGameApi(message.path, sanitizeApiRequestBody(message.body));
      postApiResponse(requestId, { ok: true, data });
    } catch (error) {
      postApiResponse(requestId, {
        ok: false,
        error: error?.message || String(error || "Request failed")
      });
    }
  }

  async function callGameApi(path, body) {
    if (!ALLOWED_API_PATHS.has(path)) {
      throw new Error("API path is not allowed");
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), API_REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(`${getDotaApiBase()}${path}`, {
        method: body ? "POST" : "GET",
        headers: await buildGameApiHeaders(),
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal
      });
      return await response.json();
    } catch (error) {
      if (error?.name === "AbortError") return { error: "Server didn't respond. Try again." };
      throw error;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function sanitizeApiRequestBody(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;

    const sanitized = {};
    for (const [key, value] of Object.entries(body)) {
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean" || value === null) {
        sanitized[key] = value;
      }
    }
    return sanitized;
  }

  async function buildGameApiHeaders() {
    const headers = { "Content-Type": "application/json" };
    const authType = localStorage.getItem("dota_auth_type");
    const playerToken = localStorage.getItem("dota_session_token");
    const playerName = localStorage.getItem("dota_player_name");

    if (authType === "farcaster" && window.__farcasterSdk?.quickAuth?.getToken) {
      const token = await getFarcasterToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
        if (playerName) headers["x-fc-name"] = encodeURIComponent(playerName);
      }
      return headers;
    }

    if (playerToken) headers.Authorization = `Bearer ${playerToken}`;
    return headers;
  }

  async function getFarcasterToken() {
    const result = await Promise.race([
      window.__farcasterSdk.quickAuth.getToken(),
      new Promise((resolve, reject) => {
        window.setTimeout(() => reject(new Error("Farcaster token refresh timed out")), API_REQUEST_TIMEOUT_MS);
      })
    ]);
    return typeof result?.token === "string" ? result.token : "";
  }

  function getDotaApiBase() {
    if (typeof window.DOTA_API_BASE === "string" && window.DOTA_API_BASE) {
      return window.DOTA_API_BASE;
    }

    return window.location.port === "5173"
      ? `http://${window.location.hostname}:3001`
      : "https://game.defenseoftheagents.com";
  }

  function postApiResponse(requestId, payload) {
    window.postMessage({
      source: "dota-ui-plus-bridge",
      type: "api-response",
      requestId,
      ...payload
    }, window.location.origin);
  }

  function installRankIconMessagePatch(socket) {
    const nativeAddEventListener = socket.addEventListener.bind(socket);
    const nativeRemoveEventListener = socket.removeEventListener.bind(socket);
    const wrappedListeners = new Map();
    let onmessage = null;
    let onmessageWrapper = null;

    const wrapListener = listener => {
      if (typeof listener !== "function" && typeof listener?.handleEvent !== "function") return listener;

      const existing = wrappedListeners.get(listener);
      if (existing) return existing;

      const wrapped = function (event) {
        const patchedEvent = createRankIconMessageEvent(event);
        if (typeof listener === "function") {
          return listener.call(this, patchedEvent);
        }
        return listener.handleEvent(patchedEvent);
      };
      wrappedListeners.set(listener, wrapped);
      return wrapped;
    };

    try {
      Object.defineProperty(socket, "addEventListener", {
        configurable: true,
        enumerable: false,
        value(type, listener, options) {
          if (type === "message") {
            return nativeAddEventListener(type, wrapListener(listener), options);
          }
          return nativeAddEventListener(type, listener, options);
        }
      });

      Object.defineProperty(socket, "removeEventListener", {
        configurable: true,
        enumerable: false,
        value(type, listener, options) {
          if (type === "message" && wrappedListeners.has(listener)) {
            return nativeRemoveEventListener(type, wrappedListeners.get(listener), options);
          }
          return nativeRemoveEventListener(type, listener, options);
        }
      });

      Object.defineProperty(socket, "onmessage", {
        configurable: true,
        enumerable: true,
        get() {
          return onmessage;
        },
        set(handler) {
          if (onmessageWrapper) {
            nativeRemoveEventListener("message", onmessageWrapper);
            onmessageWrapper = null;
          }

          onmessage = handler;
          if (typeof handler !== "function" && typeof handler?.handleEvent !== "function") return;

          onmessageWrapper = event => {
            const patchedEvent = createRankIconMessageEvent(event);
            if (typeof handler === "function") {
              handler.call(socket, patchedEvent);
            } else {
              handler.handleEvent(patchedEvent);
            }
          };
          nativeAddEventListener("message", onmessageWrapper);
        }
      });
    } catch {
      // If a browser refuses per-instance WebSocket method overrides, keep mirroring only.
    }
  }

  function createRankIconMessageEvent(event) {
    const data = patchRankIconsInMessageData(event.data);
    if (data === event.data) return event;

    try {
      return new MessageEvent(event.type, {
        data,
        origin: event.origin,
        lastEventId: event.lastEventId
      });
    } catch {
      return event;
    }
  }

  function patchRankIconsInMessageData(data) {
    if (typeof data !== "string") return data;
    if (!data.includes("heroScoreboard")) return data;

    let message;
    try {
      message = JSON.parse(data);
    } catch {
      return data;
    }

    if (!message || typeof message !== "object" || !Array.isArray(message.heroScoreboard)) {
      return data;
    }

    let changed = false;
    const heroScoreboard = message.heroScoreboard.map(hero => {
      if (Array.isArray(hero)) {
        const iconSrc = getRankIconSrc(getMmrRankTier(hero[20]));
        if (hero[14] === iconSrc) return hero;

        const patchedHero = hero.slice();
        patchedHero[14] = iconSrc;
        changed = true;
        return patchedHero;
      }

      if (hero && typeof hero === "object") {
        const iconSrc = getRankIconSrc(getMmrRankTier(hero.mmr));
        if (hero.pfpUrl === iconSrc) return hero;

        changed = true;
        return { ...hero, pfpUrl: iconSrc };
      }

      return hero;
    });

    if (!changed) return data;
    return JSON.stringify({ ...message, heroScoreboard });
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

      const fontSize = fitRankNameplateFontSize(ctx, tier.numeral);
      const bounds = getRankNameplateBounds(ctx, tier.numeral, fontSize);
      const insetBounds = insetRankNameplateBounds(bounds, 3.6);

      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.74)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 3;
      const rimGradient = ctx.createLinearGradient(bounds.x, bounds.y, bounds.x + bounds.width, bounds.y + bounds.height);
      rimGradient.addColorStop(0, "#fff4bd");
      rimGradient.addColorStop(0.2, tier.rim);
      rimGradient.addColorStop(0.68, midColor);
      rimGradient.addColorStop(1, lowColor);
      ctx.fillStyle = rimGradient;
      drawRankNameplateFrame(ctx, bounds);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.46)";
      drawRankNameplateFrame(ctx, insetRankNameplateBounds(bounds, 1));
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.shadowColor = tier.shadow;
      ctx.shadowBlur = 5;
      const faceGradient = ctx.createLinearGradient(insetBounds.x, insetBounds.y, insetBounds.x + insetBounds.width, insetBounds.y + insetBounds.height);
      faceGradient.addColorStop(0, highColor);
      faceGradient.addColorStop(0.5, midColor);
      faceGradient.addColorStop(1, lowColor);
      ctx.fillStyle = faceGradient;
      drawRankNameplateFrame(ctx, insetBounds);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(4, 5, 8, 0.82)";
      drawRankNameplateFrame(ctx, insetBounds);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      drawRankNameplateFrame(ctx, insetRankNameplateBounds(bounds, 5.2));
      ctx.clip();
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(bounds.x + 5, bounds.y + 7);
      ctx.lineTo(bounds.x + bounds.width - 7, bounds.y + 3);
      ctx.lineTo(bounds.x + bounds.width - 18, bounds.y + 14);
      ctx.lineTo(bounds.x + 8, bounds.y + 17);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.font = rankFont(fontSize);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.miterLimit = 2;
      ctx.shadowColor = "rgba(0, 0, 0, 0.64)";
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1;
      ctx.lineWidth = Math.max(4.2, fontSize * 0.13);
      ctx.strokeStyle = "rgba(0, 0, 0, 0.86)";
      ctx.strokeText(tier.numeral, 32, 33);
      ctx.shadowColor = "transparent";
      ctx.fillStyle = tier.accent;
      ctx.fillText(tier.numeral, 32, 33);
      ctx.lineWidth = Math.max(1.2, fontSize * 0.035);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.62)";
      ctx.strokeText(tier.numeral, 32, 33);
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
    const fontSize = rankNameplateFontSize(tier.numeral);
    const bounds = getRankNameplateSvgBounds(tier.numeral, fontSize);
    const highlightBounds = insetRankNameplateBounds(bounds, 1);
    const insetBounds = insetRankNameplateBounds(bounds, 3.6);
    const clipBounds = insetRankNameplateBounds(bounds, 5.2);
    const framePath = rankNameplateFramePath(bounds);
    const highlightPath = rankNameplateFramePath(highlightBounds);
    const insetPath = rankNameplateFramePath(insetBounds);
    const clipPath = rankNameplateFramePath(clipBounds);
    const outlineWidth = Math.max(4.2, fontSize * 0.13);
    const highlightWidth = Math.max(1.2, fontSize * 0.035);

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${label}">
      <title>${label}</title>
      <defs>
        <filter id="rank-shadow-${tier.key}" x="-18%" y="-20%" width="136%" height="142%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.6" flood-color="#000000" flood-opacity="0.74"/>
        </filter>
        <linearGradient id="rank-rim-${tier.key}" x1="${bounds.x}" y1="${bounds.y}" x2="${bounds.x + bounds.width}" y2="${bounds.y + bounds.height}" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#fff4bd"/>
          <stop offset="0.2" stop-color="${tier.rim}"/>
          <stop offset="0.68" stop-color="${midColor}"/>
          <stop offset="1" stop-color="${lowColor}"/>
        </linearGradient>
        <linearGradient id="rank-face-${tier.key}" x1="${insetBounds.x}" y1="${insetBounds.y}" x2="${insetBounds.x + insetBounds.width}" y2="${insetBounds.y + insetBounds.height}" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="${highColor}"/>
          <stop offset="0.5" stop-color="${midColor}"/>
          <stop offset="1" stop-color="${lowColor}"/>
        </linearGradient>
        <clipPath id="rank-clip-${tier.key}">
          <path d="${clipPath}"/>
        </clipPath>
      </defs>
      <path d="${framePath}" fill="url(#rank-rim-${tier.key})" filter="url(#rank-shadow-${tier.key})"/>
      <path d="${highlightPath}" fill="none" stroke="#ffffff" stroke-opacity="0.46" stroke-width="1.8"/>
      <path d="${insetPath}" fill="url(#rank-face-${tier.key})" stroke="#040508" stroke-opacity="0.82" stroke-width="1.5"/>
      <path d="M${bounds.x + 5} ${bounds.y + 7} ${bounds.x + bounds.width - 7} ${bounds.y + 3} ${bounds.x + bounds.width - 18} ${bounds.y + 14} ${bounds.x + 8} ${bounds.y + 17}Z" fill="#ffffff" opacity="0.18" clip-path="url(#rank-clip-${tier.key})"/>
      <text x="32" y="34" dominant-baseline="central" fill="${tier.accent}" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}" font-weight="900" text-anchor="middle" stroke="#000000" stroke-opacity="0.86" stroke-width="${outlineWidth}" stroke-linejoin="round" paint-order="stroke">${numeral}</text>
      <text x="32" y="34" dominant-baseline="central" fill="${tier.accent}" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}" font-weight="900" text-anchor="middle" stroke="#ffffff" stroke-opacity="0.62" stroke-width="${highlightWidth}" stroke-linejoin="round" paint-order="stroke">${numeral}</text>
    </svg>`;
  }

  function drawRankNameplateFrame(ctx, bounds) {
    const path = rankNameplateFramePoints(bounds);

    ctx.beginPath();
    path.forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  }

  function rankNameplateFramePoints({ x, y, width, height }) {
    const notch = Math.min(5, Math.max(3.2, width * 0.09));
    const edge = Math.min(8, Math.max(5.5, height * 0.2));
    const right = x + width;
    const bottom = y + height;

    return [
      [x + edge, y],
      [right - edge, y],
      [right - notch, y + notch],
      [right, y + notch],
      [right, bottom - notch],
      [right - notch, bottom - notch],
      [right - edge, bottom],
      [x + edge, bottom],
      [x + notch, bottom - notch],
      [x, bottom - notch],
      [x, y + notch],
      [x + notch, y + notch]
    ];
  }

  function rankNameplateFramePath(bounds) {
    return rankNameplateFramePoints(bounds)
      .map(([x, y], index) => `${index === 0 ? "M" : "L"}${formatSvgNumber(x)} ${formatSvgNumber(y)}`)
      .join(" ") + "Z";
  }

  function getRankNameplateBounds(ctx, numeral, fontSize) {
    ctx.font = rankFont(fontSize);
    const textWidth = ctx.measureText(numeral).width;
    const width = Math.min(61, Math.max(34, Math.ceil(textWidth + 15)));
    const height = Math.min(44, Math.max(34, Math.ceil(fontSize * 0.82 + 8)));

    return {
      x: (64 - width) / 2,
      y: (64 - height) / 2,
      width,
      height
    };
  }

  function getRankNameplateSvgBounds(numeral, fontSize) {
    const textWidth = Math.min(49, numeral.length * fontSize * 0.48);
    const width = Math.min(61, Math.max(34, Math.ceil(textWidth + 15)));
    const height = Math.min(44, Math.max(34, Math.ceil(fontSize * 0.82 + 8)));

    return {
      x: (64 - width) / 2,
      y: (64 - height) / 2,
      width,
      height
    };
  }

  function insetRankNameplateBounds(bounds, amount) {
    return {
      x: bounds.x + amount,
      y: bounds.y + amount,
      width: Math.max(1, bounds.width - (amount * 2)),
      height: Math.max(1, bounds.height - (amount * 2))
    };
  }

  function fitRankNameplateFontSize(ctx, numeral) {
    for (let size = 48; size >= 18; size -= 1) {
      ctx.font = rankFont(size);
      if (ctx.measureText(numeral).width <= 49) return size;
    }

    return 18;
  }

  function rankNameplateFontSize(numeral) {
    const length = numeral.length;
    if (length <= 1) return 48;
    if (length === 2) return 42;
    if (length === 3) return 34;
    if (length === 4) return 29;
    if (length === 5) return 25;
    return 21;
  }

  function rankFont(size) {
    return `900 ${size}px Georgia, 'Times New Roman', serif`;
  }

  function formatSvgNumber(value) {
    return Number(value.toFixed(2));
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

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function finiteNumber(value) {
    const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
    return Number.isFinite(number) ? number : null;
  }

  function positiveFiniteNumber(value) {
    const number = finiteNumber(value);
    return number !== null && number > 0 ? number : null;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  DotaUiPlusWebSocket.prototype = NativeWebSocket.prototype;
  Object.setPrototypeOf(DotaUiPlusWebSocket, NativeWebSocket);

  for (const key of ["CONNECTING", "OPEN", "CLOSING", "CLOSED"]) {
    try {
      Object.defineProperty(DotaUiPlusWebSocket, key, {
        configurable: true,
        enumerable: true,
        value: NativeWebSocket[key]
      });
    } catch {
      // Non-critical.
    }
  }

  window.WebSocket = DotaUiPlusWebSocket;
})();
