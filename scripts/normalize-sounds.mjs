#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, renameSync, statSync, unlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AUDIO_EXTENSIONS = new Set([".mp3", ".ogg", ".wav"]);
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const EXTENSION_DIR = path.resolve(SCRIPT_DIR, "..");
const SOUNDS_DIR = path.join(EXTENSION_DIR, "assets", "sounds");
const DRY_RUN = process.argv.includes("--dry-run");

const BANDS = {
  hit: {
    label: "low-hit",
    lufs: -32,
    fallbackMeanDb: -34,
    fallbackPeakDb: -12
  },
  spell: {
    label: "medium-spell",
    lufs: -26,
    fallbackMeanDb: -28,
    fallbackPeakDb: -9
  },
  announcer: {
    label: "high-announcer",
    lufs: -23,
    fallbackMeanDb: -25,
    fallbackPeakDb: -7
  }
};

const ROOT_SOUND_GROUPS = new Map([
  ["base_under_attack", "announcer"],
  ["enemy_middle_tower_killed", "announcer"],
  ["game_over", "announcer"],
  ["game_start", "announcer"],
  ["player_joined", "announcer"],
  ["space_marine_death", "announcer"],
  ["space_marine_spawn", "announcer"],
  ["space_marine_stim", "spell"],
  ["recall", "spell"]
]);

function main() {
  assertTool("ffmpeg");
  assertTool("ffprobe");

  const soundFiles = walkFiles(SOUNDS_DIR)
    .filter(file => AUDIO_EXTENSIONS.has(path.extname(file).toLowerCase()))
    .filter(file => !file.includes(".normalized.tmp"))
    .sort((a, b) => a.localeCompare(b));

  if (soundFiles.length === 0) {
    console.log(`No audio files found under ${path.relative(process.cwd(), SOUNDS_DIR)}`);
    return;
  }

  if (DRY_RUN) {
    console.log("Dry run: measuring only, no files will be rewritten.");
  }

  for (const file of soundFiles) {
    const bandKey = classifySound(file);
    const band = BANDS[bandKey];
    const before = measureLoudnorm(file, band.lufs);
    const method = DRY_RUN
      ? "measure"
      : normalizeSound(file, band, before);
    const after = DRY_RUN ? before : measureLoudnorm(file, band.lufs);
    const afterI = finiteNumber(after.input_i);
    const afterText = afterI === null ? "unmeasurable" : `${afterI.toFixed(1)} LUFS`;
    console.log(`${formatRelative(file)} ${band.label} ${method} -> ${afterText}`);
  }
}

function assertTool(tool) {
  const result = spawnSync(tool, ["-version"], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`${tool} is required in PATH to normalize extension sound effects.`);
  }
}

function walkFiles(dir) {
  return readdirSync(dir).flatMap(name => {
    const file = path.join(dir, name);
    return statSync(file).isDirectory() ? walkFiles(file) : [file];
  });
}

function classifySound(file) {
  const relative = path.relative(SOUNDS_DIR, file).replaceAll(path.sep, "/");
  const basename = path.basename(file, path.extname(file)).toLowerCase();

  if (relative.startsWith("killstreak/")) return "announcer";
  if (ROOT_SOUND_GROUPS.has(basename)) return ROOT_SOUND_GROUPS.get(basename);
  if (basename.includes("hit")) return "hit";
  if (basename.includes("kill") || basename.includes("killed") || basename.includes("death") || basename.includes("spawn")) {
    return "announcer";
  }

  return "spell";
}

function normalizeSound(file, band, before) {
  if (isUsableLoudnormMeasurement(before)) {
    normalizeWithLoudnorm(file, band.lufs, before);
    return "loudnorm";
  }

  const gain = normalizeWithVolumeFallback(file, band);
  return `volume ${gain.toFixed(1)} dB`;
}

function normalizeWithLoudnorm(file, targetLufs, before) {
  const filter = [
    `loudnorm=I=${targetLufs}`,
    "TP=-2",
    "LRA=7",
    `measured_I=${before.input_i}`,
    `measured_LRA=${before.input_lra}`,
    `measured_TP=${before.input_tp}`,
    `measured_thresh=${before.input_thresh}`,
    `offset=${before.target_offset}`,
    "linear=true",
    "print_format=summary"
  ].join(":");

  encodeWithFilter(file, filter);
}

function normalizeWithVolumeFallback(file, band) {
  const stats = measureVolume(file);
  const meanGain = band.fallbackMeanDb - stats.mean;
  const peakGainLimit = band.fallbackPeakDb - stats.max;
  const gain = Math.min(meanGain, peakGainLimit);

  encodeWithFilter(file, `volume=${gain.toFixed(2)}dB`);
  return gain;
}

function encodeWithFilter(file, filter) {
  const ext = path.extname(file).toLowerCase();
  const tmp = file.replace(new RegExp(`${escapeRegExp(ext)}$`, "i"), `.normalized.tmp${ext}`);
  const sampleRate = probeSampleRate(file);
  const args = [
    "-hide_banner",
    "-nostdin",
    "-y",
    "-i",
    file,
    "-map_metadata",
    "0",
    "-vn",
    "-af",
    filter,
    "-ar",
    sampleRate,
    ...codecArgs(ext),
    tmp
  ];

  if (existsSync(tmp)) unlinkSync(tmp);

  try {
    run("ffmpeg", args);
    renameSync(tmp, file);
  } catch (error) {
    if (existsSync(tmp)) unlinkSync(tmp);
    throw error;
  }
}

function codecArgs(ext) {
  if (ext === ".mp3") return ["-codec:a", "libmp3lame", "-q:a", "2"];
  if (ext === ".ogg") return ["-codec:a", "libvorbis", "-q:a", "5"];
  if (ext === ".wav") return ["-codec:a", "pcm_s16le"];
  throw new Error(`Unsupported audio extension: ${ext}`);
}

function probeSampleRate(file) {
  const output = run("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "a:0",
    "-show_entries",
    "stream=sample_rate",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    file
  ]).trim();
  const sampleRate = Number(output);
  return Number.isFinite(sampleRate) && sampleRate > 0 ? String(sampleRate) : "44100";
}

function measureLoudnorm(file, targetLufs) {
  const output = run("ffmpeg", [
    "-hide_banner",
    "-nostats",
    "-nostdin",
    "-i",
    file,
    "-af",
    `loudnorm=I=${targetLufs}:TP=-2:LRA=7:print_format=json`,
    "-f",
    "null",
    "-"
  ]);
  const match = output.match(/\{\s*"input_i"[\s\S]*?\}/);
  if (!match) throw new Error(`Could not parse loudnorm JSON for ${formatRelative(file)}\n${output}`);
  return JSON.parse(match[0]);
}

function measureVolume(file) {
  const output = run("ffmpeg", [
    "-hide_banner",
    "-nostats",
    "-nostdin",
    "-i",
    file,
    "-af",
    "volumedetect",
    "-f",
    "null",
    "-"
  ]);
  const mean = output.match(/mean_volume:\s*(-?\d+(?:\.\d+)?) dB/);
  const max = output.match(/max_volume:\s*(-?\d+(?:\.\d+)?) dB/);
  if (!mean || !max) throw new Error(`Could not parse volumedetect output for ${formatRelative(file)}\n${output}`);

  return {
    mean: Number(mean[1]),
    max: Number(max[1])
  };
}

function isUsableLoudnormMeasurement(data) {
  return finiteNumber(data.input_i) !== null &&
    finiteNumber(data.input_lra) !== null &&
    finiteNumber(data.input_tp) !== null &&
    finiteNumber(data.input_thresh) !== null &&
    finiteNumber(data.target_offset) !== null;
}

function finiteNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: path.resolve(EXTENSION_DIR, ".."),
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024
  });
  if (result.status !== 0) {
    throw new Error(`${command} failed for ${args.join(" ")}\n${result.stderr || result.stdout}`);
  }
  return `${result.stdout || ""}${result.stderr || ""}`;
}

function formatRelative(file) {
  return path.relative(path.resolve(EXTENSION_DIR, ".."), file);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

main();
