#!/usr/bin/env node
/**
 * Macht aus automatischen YouTube-Untertiteln (.vtt mit rollierenden Zeilen) ein lesbares
 * Transkript mit Zeitmarken: eine Zeile je neuem Text.
 *   node scripts/videos/transkript.mjs videos-roh/<id>.de.vtt
 */
import { readFileSync } from 'node:fs';

const vtt = readFileSync(process.argv[2], 'utf8');
const sek = (t) => t.split(':').reduce((s, x) => s * 60 + parseFloat(x), 0);
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const gesehen = new Set();
for (const block of vtt.split(/\n\n+/)) {
  const m = block.match(/(\d\d:\d\d:\d\d\.\d+) --> (\d\d:\d\d:\d\d\.\d+)/);
  if (!m) continue;
  const zeilen = block
    .split('\n')
    .slice(block.split('\n').findIndex((l) => l.includes('-->')) + 1)
    .map((l) => l.replace(/<[^>]+>/g, '').trim())
    .filter(Boolean);
  for (const z of zeilen) {
    if (gesehen.has(z)) continue;
    gesehen.add(z);
    console.log(`${fmt(sek(m[1]))} ${z}`);
  }
}
