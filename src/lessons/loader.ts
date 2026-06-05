import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import type { Lesson, TrackManifest, Challenge } from './schema.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tracksDir = path.join(__dirname, 'tracks');

export function getAvailableTracks(): TrackManifest[] {
  const tracks: TrackManifest[] = [];
  try {
    const dirs = fs.readdirSync(tracksDir);
    for (const dir of dirs) {
      const indexPath = path.join(tracksDir, dir, 'index.json');
      if (fs.existsSync(indexPath)) {
        tracks.push(JSON.parse(fs.readFileSync(indexPath, 'utf-8')) as TrackManifest);
      }
    }
  } catch { /* ignore */ }
  return tracks;
}

export function getTrackManifest(trackId: string): TrackManifest | null {
  const p = path.join(tracksDir, trackId, 'index.json');
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, 'utf-8')) as TrackManifest;
}

export function loadLevel(trackId: string, level: number): Lesson[] {
  const pad = level < 10 ? `0${level}` : `${level}`;
  const p = path.join(tracksDir, trackId, `level-${pad}.json`);
  if (!fs.existsSync(p)) return [];
  const data = JSON.parse(fs.readFileSync(p, 'utf-8')) as { lessons: Lesson[] };
  return data.lessons;
}

export function loadAllLessons(trackId: string): Lesson[] {
  const manifest = getTrackManifest(trackId);
  if (!manifest) return [];
  const all: Lesson[] = [];
  for (let i = 1; i <= manifest.levels; i++) all.push(...loadLevel(trackId, i));
  return all;
}

export function getLesson(trackId: string, lessonId: string): Lesson | null {
  return loadAllLessons(trackId).find((l) => l.id === lessonId) ?? null;
}

export function getLessonByPosition(trackId: string, level: number, lessonNum: number): Lesson | null {
  return loadLevel(trackId, level).find((l) => l.lesson === lessonNum) ?? null;
}

export function getNextLesson(trackId: string, currentId: string): Lesson | null {
  const all = loadAllLessons(trackId);
  const idx = all.findIndex((l) => l.id === currentId);
  return idx === -1 || idx >= all.length - 1 ? null : all[idx + 1];
}

export function getLevelProgress(trackId: string, level: number, completedIds: string[]): number {
  const lessons = loadLevel(trackId, level);
  if (lessons.length === 0) return 0;
  return Math.round((lessons.filter((l) => completedIds.includes(l.id)).length / lessons.length) * 100);
}

export function loadChallenges(trackId: string): Challenge[] {
  const p = path.join(tracksDir, trackId, 'challenges.json');
  if (!fs.existsSync(p)) return [];
  const data = JSON.parse(fs.readFileSync(p, 'utf-8')) as { challenges: Challenge[] };
  return data.challenges;
}
