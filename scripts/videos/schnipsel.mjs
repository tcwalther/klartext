#!/usr/bin/env node
/**
 * Schneidet einen Video-Schnipsel samt sauberen Untertiteln.
 *
 *   node scripts/videos/schnipsel.mjs <youtube-id> <start mm:ss> <ende mm:ss> <name>
 *
 * Erwartet videos-roh/<id>.mp4 und videos-roh/<id>.de.vtt (mit yt-dlp geladen, siehe README).
 * Schreibt public/schnipsel/<name>.mp4 (720p, H.264, ~1 Mbit/s) und public/schnipsel/<name>.vtt.
 * Automatische YouTube-Untertitel wiederholen Zeilen; hier wird jede Zeile nur einmal übernommen
 * und bis zur nächsten Zeile angezeigt.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const [id, startArg, endeArg, name] = process.argv.slice(2);
if (!id || !startArg || !endeArg || !name) {
  console.error('Aufruf: node scripts/videos/schnipsel.mjs <id> <start mm:ss> <ende mm:ss> <name>');
  process.exit(1);
}
const zuSek = (t) => t.split(':').reduce((s, x) => s * 60 + parseFloat(x), 0);
const start = zuSek(startArg);
const ende = zuSek(endeArg);
const zeit = (s) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sek = (s % 60).toFixed(3).padStart(6, '0');
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${sek}`;
};

// Bekannte Hörfehler der automatischen Untertitel (Namen, Großschreibung)
const KORREKTUREN = [
  [/Berbelbas Bars|Berbel ?[Bb]ass?/g, 'Bärbel Bas'],
  [/entlasten zu wollen\. mit/g, 'entlasten zu wollen, mit'],
  [/Euro\. Staatliche Ausgaben und staatliche$/g, 'Euro.'],
  [/Klingball/g, 'Klingbeil'],
  [/Nina Wagen|Nina Wen\b/g, 'Nina Warken'],
  [/Ökonom Dennis Heckel/g, 'Ökonomen Dennis Häckl'],
  [/versicherte Stemmen/g, 'Versicherte stemmen'],
  [/Krankenhäuser\. fast/g, 'Krankenhäuser. Fast'],
];
const korrigiere = (t) => KORREKTUREN.reduce((x, [re, ersatz]) => x.replace(re, ersatz), t);

// 1. Zeilen mit Startzeit aus der Roh-VTT
const vtt = readFileSync(`videos-roh/${id}.de.vtt`, 'utf8');
const zeilen = [];
const gesehen = new Set();
for (const block of vtt.split(/\n\n+/)) {
  const m = block.match(/(\d\d:\d\d:\d\d\.\d+) --> (\d\d:\d\d:\d\d\.\d+)/);
  if (!m) continue;
  const teile = block.split('\n');
  const text = teile.slice(teile.findIndex((l) => l.includes('-->')) + 1);
  for (const roh of text) {
    const z = roh.replace(/<[^>]+>/g, '').replace(/\[musik\]/gi, '').trim();
    if (!z || gesehen.has(z)) continue;
    gesehen.add(z);
    zeilen.push({ t: zuSek(m[1]), text: z });
  }
}

// 2. Nur der Ausschnitt; je zwei Zeilen zu einem Untertitel zusammenfassen (ruhiger zu lesen)
const imSchnitt = zeilen.filter((z) => z.t >= start - 0.5 && z.t < ende);
const cues = [];
for (let i = 0; i < imSchnitt.length; i += 2) {
  const a = imSchnitt[i];
  const b = imSchnitt[i + 1];
  const von = Math.max(0, a.t - start);
  const bis = Math.min(ende - start, (imSchnitt[i + 2]?.t ?? ende) - start);
  cues.push(`${zeit(von)} --> ${zeit(bis)}\n${korrigiere(`${a.text}${b ? '\n' + b.text : ''}`)}`);
}
mkdirSync('public/schnipsel', { recursive: true });
writeFileSync(`public/schnipsel/${name}.vtt`, `WEBVTT\n\n${cues.join('\n\n')}\n`);

// 3. Video schneiden (neu kodiert, damit der Schnitt framegenau ist)
execFileSync(
  'ffmpeg',
  [
    '-y', '-loglevel', 'error',
    '-ss', String(start), '-to', String(ende), '-i', `videos-roh/${id}.mp4`,
    '-vf', 'scale=-2:720',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-profile:v', 'main', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '96k', '-ac', '2',
    '-movflags', '+faststart',
    `public/schnipsel/${name}.mp4`,
  ],
  { stdio: 'inherit' },
);
console.log(`✓ public/schnipsel/${name}.mp4 und .vtt (${cues.length} Untertitel, ${Math.round(ende - start)} s)`);
