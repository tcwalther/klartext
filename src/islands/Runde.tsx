/**
 * Eine spielbare Runde: Kartenstapel wie Instagram-Stories.
 * Bauchgefühl → Schätzen → Stimmt das? → Video → Wer fordert das? → Lücke schließen → Entscheidung → Auswertung.
 * Alles bleibt im Browser (src/lib/antworten.ts).
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { rundeNeuStarten, setzeAntwort, speichereRunde, useAntworten } from '../lib/antworten';
import { PARTEIEN } from '../lib/parteien';

type Quelle = { titel: string; herausgeber: string; jahr: number; url: string | null } | null;
type Option = { id: string; titel: string; buchstabe: string; pro: string | null; contra: string | null };
type Props = {
  frage: { id: string; kurzfrage: string; genauUrl: string; bereich: string };
  kapitel: { nr: number; von: number };
  naechste: { url: string; label: string; titel: string } | null;
  optionen: Option[];
  kurzErklaert: { typ: string; html: string }[];
  schaetzen: { frage: string; einheit: string; min: number; max: number; schritt: number; antwort: number; aufloesung: string; quelle: Quelle }[];
  stimmtDas: { aussage: string; stimmt: boolean; erklaerung: string; quelle: Quelle }[];
  texte: { rolle: 'modell' | 'idee' | 'haken'; titel: string; text: string; quelle: Quelle }[];
  regler: {
    frage: string; namen: string[]; start: number;
    stufen: { label: string; text: string; bestand: number | null; suchende: number | null; vermieter: number | null; staat: number | null; tempo: string; quelle: Quelle }[];
  } | null;
  pult: { rolle: 'einstieg' | 'schraube' | 'kapitel'; name: string; nr: number; url: string; meinung: boolean } | null;
  hundert: { frage: string; schaetz_gruppen: number[]; gruppen: { label: string; anzahl: number; text: string }[]; aufloesung: string; quelle: Quelle } | null;
  beitrag: {
    satz: number; satz_ermaessigt: number; bbg: number; pflichtgrenze: number; mindest_selbststaendig: number; pkv_schnitt: number;
    personen: { name: string; status: 'angestellt' | 'beamter' | 'selbststaendig' | 'rente'; einkommen: number; kinder: number; text: string }[];
    aufloesung: string; quelle: Quelle;
  } | null;
  zeitleiste: {
    frage: string;
    stationen: { jahr: string; titel: string; text: string; raten?: { frage: string; optionen: string[]; richtig: number } | undefined; quelle: Quelle }[];
  } | null;
  vergleich: {
    frage: string; fokus: string;
    kennzahlen: { name: string; einheit: string; besser: 'hoch' | 'niedrig' | 'neutral'; werte: { land: string; wert: number }[]; text: string; quelle: Quelle }[];
  } | null;
  kostenrechner: {
    frage: string;
    grundstueck: { min: number; max: number; start: number; schritt: number; marken: { label: string; wert: number }[] };
    bauwerk: number; nebenkosten: number;
    bausteine: { label: string; euro?: number | undefined; prozent_bauwerk?: number | undefined; hinweis: string }[];
    zins: { min: number; max: number; start: number; schritt: number };
    aufschlag: number;
    vergleich: { label: string; wert: number }[];
    aufloesung: string; quelle: Quelle;
  } | null;
  verkleinern: {
    frage: string; flaeche_alt: number; flaeche_neu: number;
    preis: { min: number; max: number; start: number; schritt: number; hinweis: string };
    modelle: { name: string; posten: { label: string; kauf: number; verkauf: number }[]; quelle: Quelle }[];
    aufloesung: string;
  } | null;
  vorhersagen: { land?: string | undefined; frage: string; optionen: string[]; richtig: number | null; aufloesung: string; quelle: Quelle }[];
  umzug: {
    person: string; text: string; alt_flaeche: number; alt_miete_qm: number; neu_miete_qm: number; min_flaeche: number;
    aufloesung: string; quelle_alt: Quelle; quelle_neu: Quelle;
  } | null;
  tausch: {
    haushalte: { id: string; name: string; zimmer: number; ort: string; will_zimmer_min: number; will_zimmer_max: number; will_ort?: string | undefined; grund: string }[];
    aufloesung: string; quelle: Quelle;
  } | null;
  schnipsel: { datei: string; untertitel: string | null; titel: string; absender: string; original_url: string; original_titel: string }[];
  zitate: { partei: string; option: string; optionTitel: string; beleg: string; seite: string; programm: string; url: string | null }[];
  ohneAussage: string[];
  luecke: { ziel: number; einheit: string; massnahmen: { id: string; titel: string; wirkung: number; wer: string; buchstabe: string | null }[] } | null;
};

type Karte =
  | { art: 'bauch'; id: string }
  | { art: 'schaetzen'; id: string; i: number }
  | { art: 'stimmt'; id: string; i: number }
  | { art: 'video'; id: string; i: number }
  | { art: 'zitat'; id: string; i: number }
  | { art: 'luecke'; id: string }
  | { art: 'vorhersage'; id: string; i: number }
  | { art: 'text'; id: string; i: number }
  | { art: 'regler'; id: string }
  | { art: 'kosten'; id: string }
  | { art: 'hundert'; id: string }
  | { art: 'beitrag'; id: string }
  | { art: 'zeitleiste'; id: string }
  | { art: 'vergleich'; id: string }
  | { art: 'verkleinern'; id: string }
  | { art: 'umzug'; id: string }
  | { art: 'tausch'; id: string }
  | { art: 'entscheidung'; id: string }
  | { art: 'auswertung'; id: string };

const fmt = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const FARBE: Record<Karte['art'], { bg: string; fg: string }> = {
  bauch: { bg: 'var(--spiel-1)', fg: '#fff' },
  schaetzen: { bg: 'var(--spiel-2)', fg: '#0b0c0c' },
  stimmt: { bg: 'var(--spiel-3)', fg: '#fff' },
  video: { bg: '#0b0c0c', fg: '#fff' },
  zitat: { bg: 'var(--spiel-4)', fg: '#fff' },
  luecke: { bg: 'var(--spiel-5)', fg: '#fff' },
  vorhersage: { bg: 'var(--spiel-3)', fg: '#fff' },
  text: { bg: '#0b0c0c', fg: '#fff' },
  regler: { bg: 'var(--spiel-1)', fg: '#fff' },
  kosten: { bg: 'var(--spiel-5)', fg: '#fff' },
  hundert: { bg: 'var(--spiel-2)', fg: '#0b0c0c' },
  beitrag: { bg: 'var(--spiel-3)', fg: '#fff' },
  zeitleiste: { bg: '#0b0c0c', fg: '#fff' },
  vergleich: { bg: 'var(--spiel-4)', fg: '#fff' },
  verkleinern: { bg: 'var(--spiel-3)', fg: '#fff' },
  umzug: { bg: 'var(--spiel-5)', fg: '#fff' },
  tausch: { bg: 'var(--spiel-4)', fg: '#fff' },
  entscheidung: { bg: 'var(--spiel-1)', fg: '#fff' },
  auswertung: { bg: 'var(--surface)', fg: 'var(--ink)' },
};
const KICKER: Record<Karte['art'], string> = {
  bauch: 'Dein Bauchgefühl',
  schaetzen: 'Schätz mal',
  stimmt: 'Stimmt das?',
  video: 'Kurz erklärt',
  zitat: 'Wer fordert das?',
  luecke: 'Schließ die Lücke',
  vorhersage: 'Gedankenexperiment',
  text: 'Kurz erklärt',
  regler: 'Dreh selbst',
  kosten: 'Rechne mal',
  hundert: 'Wenn Deutschland 100 Menschen wäre',
  beitrag: 'Rechne mal',
  zeitleiste: 'Zeitreise',
  vergleich: 'Wo steht Deutschland?',
  verkleinern: 'Rechne mal',
  umzug: 'Rechne mal',
  tausch: 'Tausch mal',
  entscheidung: 'Und jetzt?',
  auswertung: 'Geschafft',
};

const TEXT_KICKER = { modell: 'Das Grundmodell', idee: 'Die Idee', haken: 'Der Haken' } as const;

export default function Runde(p: Props) {
  const { antworten, runden, geladen } = useAntworten();
  const stand = runden[p.frage.id] ?? { ergebnisse: {} };
  const ergebnisse = stand.ergebnisse;
  const entscheidung = antworten[p.frage.id]?.wahl;

  // Kartenfolge: Abwechslung zwischen Raten und Erklären, am Ende Entscheidung und Auswertung
  const karten = useMemo<Karte[]>(() => {
    const mitMeinung = !p.pult || p.pult.meinung;
    const k: Karte[] = mitMeinung ? [{ art: 'bauch', id: 'bauch' }] : [];
    const s = p.schaetzen.map((_, i) => ({ art: 'schaetzen' as const, id: `schaetzen-${i}`, i }));
    const st = p.stimmtDas.map((_, i) => ({ art: 'stimmt' as const, id: `stimmt-${i}`, i }));
    const v = p.schnipsel.map((_, i) => ({ art: 'video' as const, id: `video-${i}`, i }));
    const z = p.zitate.map((_, i) => ({ art: 'zitat' as const, id: `zitat-${i}`, i }));
    const vh = p.vorhersagen.map((_, i) => ({ art: 'vorhersage' as const, id: `vorhersage-${i}`, i }));
    const tx = p.texte.map((t, i) => ({ art: 'text' as const, id: `text-${i}`, i, rolle: t.rolle }));
    // Stellschraube und Einstieg (Schaltpult): erst das Modell oder die Idee, dann vorhersagen und selbst drehen,
    // dann der Abgleich mit der Wirklichkeit, zuletzt der Haken und wer es fordert.
    if (p.pult) {
      k.push(...tx.filter((t) => t.rolle !== 'haken'));
      if (p.hundert) k.push({ art: 'hundert', id: 'hundert' });
      if (p.zeitleiste) k.push({ art: 'zeitleiste', id: 'zeitleiste' });
      if (p.beitrag) k.push({ art: 'beitrag', id: 'beitrag' });
      if (s[0]) k.push(s[0]);
      k.push(...vh.slice(0, 1));
      if (p.regler) k.push({ art: 'regler', id: 'regler' });
      if (p.kostenrechner) k.push({ art: 'kosten', id: 'kosten' });
      if (p.umzug) k.push({ art: 'umzug', id: 'umzug' });
      if (p.verkleinern) k.push({ art: 'verkleinern', id: 'verkleinern' });
      if (p.tausch) k.push({ art: 'tausch', id: 'tausch' });
      if (p.vergleich) k.push({ art: 'vergleich', id: 'vergleich' });
      k.push(...st, ...s.slice(1), ...vh.slice(1), ...v);
      k.push(...tx.filter((t) => t.rolle === 'haken'));
      k.push(...z);
      if (mitMeinung) k.push({ art: 'entscheidung', id: 'entscheidung' });
      k.push({ art: 'auswertung', id: 'auswertung' });
      return k;
    }
    if (s[0]) k.push(s[0]);
    k.push(...st.slice(0, 2));
    if (p.umzug) k.push({ art: 'umzug', id: 'umzug' });
    if (p.tausch) k.push({ art: 'tausch', id: 'tausch' });
    k.push(...s.slice(1));
    k.push(...vh);
    k.push(...v);
    k.push(...z);
    k.push(...st.slice(2));
    if (p.luecke) k.push({ art: 'luecke', id: 'luecke' });
    k.push({ art: 'entscheidung', id: 'entscheidung' }, { art: 'auswertung', id: 'auswertung' });
    return k;
  }, [p]);

  const [index, setIndex] = useState(0);
  const karte = karten[index]!;
  const farbe = FARBE[karte.art];

  // Muss die Karte erst beantwortet werden, bevor es weitergeht?
  const erledigt = (k: Karte) => {
    if (k.art === 'bauch') return !!stand.bauch;
    if (k.art === 'schaetzen' || k.art === 'stimmt' || k.art === 'zitat' || k.art === 'vorhersage' || k.art === 'tausch' || k.art === 'hundert') return k.id in ergebnisse;
    if (k.art === 'entscheidung') return !!entscheidung;
    return true;
  };
  const kannWeiter = erledigt(karte) && index < karten.length - 1;

  const ueberschriftRef = useRef<HTMLDivElement>(null);
  const gehe = (i: number) => {
    if (i < 0 || i >= karten.length) return;
    setIndex(i);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      ueberschriftRef.current?.focus({ preventScroll: true });
    });
  };
  const weiter = () => kannWeiter && gehe(index + 1);
  const zurueck = () => gehe(index - 1);

  // Tastatur ← → (über eine Ref, damit schnelle Tastendrücke nie einen veralteten Stand sehen)
  const nav = useRef({ weiter, zurueck });
  nav.current = { weiter, zurueck };
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      const ziel = e.target as HTMLElement;
      if (ziel.closest('input, textarea, video')) return;
      if (e.key === 'ArrowRight') nav.current.weiter();
      if (e.key === 'ArrowLeft') nav.current.zurueck();
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  }, []);

  // Wischen: nur echte, deutlich waagerechte Wischgesten mit dem Finger, nie auf Bedienelementen oder dem Video
  const start = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: PointerEvent) => {
    start.current = null;
    if (e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement).closest('input, button, a, video, [data-kein-wischen]')) return;
    start.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) < 80 || Math.abs(dx) < 2 * Math.abs(dy)) return;
    if (dx < 0) weiter();
    else zurueck();
  };

  if (!geladen) return <div class="mx-auto max-w-md px-4 py-6"><div class="h-[70dvh] rounded-[20px] bg-surface-2 animate-pulse" /></div>;

  const ergebnis = (id: string, richtig: boolean) => speichereRunde(p.frage.id, { ergebnisse: { [id]: richtig } });

  return (
    <div class="mx-auto max-w-md px-3 sm:px-4 pt-3 pb-4 flex flex-col min-h-[calc(100dvh-3.5rem)] [@media(min-width:640px)_and_(min-height:800px)]:justify-center">
      {/* Kopf: Kapitel und Fortschritt */}
      <div class="flex items-center justify-between text-xs font-semibold mb-2 gap-3">
        <span class="truncate">
          {p.pult ? (
            <a href={p.pult.url} class="underline underline-offset-2">
              ← Kapitel {p.pult.nr}: {p.pult.name}
            </a>
          ) : (
            `${p.frage.bereich} · Runde ${p.kapitel.nr} von ${p.kapitel.von}`
          )}
        </span>
        <a href={p.frage.genauUrl} class="shrink-0 text-muted underline underline-offset-2">
          Alles lesen
        </a>
      </div>
      <div class="flex gap-1 mb-3" aria-hidden="true">
        {karten.map((k, i) => (
          <span key={k.id} class="h-1.5 flex-1 rounded-full" style={{ background: i <= index ? 'var(--ink)' : 'var(--line)' }} />
        ))}
      </div>

      {/* Die Karte */}
      <section
        key={karte.id}
        class="karte flex-1 rounded-[20px] p-5 sm:p-6 flex flex-col [@media(min-width:640px)_and_(min-height:800px)]:flex-none [@media(min-width:640px)_and_(min-height:800px)]:min-h-[620px]"
        style={{ background: farbe.bg, color: farbe.fg, border: karte.art === 'auswertung' ? '1px solid var(--line)' : 'none' }}
        aria-roledescription="Karte"
        aria-label={`Karte ${index + 1} von ${karten.length}: ${KICKER[karte.art]}`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
      >
        <div ref={ueberschriftRef} tabIndex={-1} class="text-xs font-bold uppercase tracking-[0.1em] opacity-85 mb-3 outline-none">
          {karte.art === 'text' ? TEXT_KICKER[p.texte[karte.i]!.rolle] : KICKER[karte.art]}
        </div>
        {karte.art === 'bauch' && (
          <AntwortKarte
            frage={p.frage.kurzfrage}
            hinweis="Antworte spontan. Am Ende fragen wir noch einmal."
            optionen={p.optionen}
            gewaehlt={stand.bauch}
            mitWeissNicht
            onWahl={(id) => {
              speichereRunde(p.frage.id, { bauch: id });
              setTimeout(() => gehe(index + 1), 250);
            }}
          />
        )}
        {karte.art === 'schaetzen' && (
          <Schaetzen s={p.schaetzen[karte.i]!} geloest={ergebnisse[karte.id]} onLoesen={(richtig) => ergebnis(karte.id, richtig)} />
        )}
        {karte.art === 'stimmt' && (
          <StimmtDas s={p.stimmtDas[karte.i]!} ergebnis={ergebnisse[karte.id]} onAntwort={(richtig) => ergebnis(karte.id, richtig)} />
        )}
        {karte.art === 'video' && <Video v={p.schnipsel[karte.i]!} />}
        {karte.art === 'zitat' && (
          <Zitat z={p.zitate[karte.i]!} ohneAussage={p.ohneAussage} ergebnis={ergebnisse[karte.id]} onAntwort={(richtig) => ergebnis(karte.id, richtig)} />
        )}
        {karte.art === 'luecke' && p.luecke && <Luecke l={p.luecke} />}
        {karte.art === 'vorhersage' && (
          <Vorhersage v={p.vorhersagen[karte.i]!} ergebnis={ergebnisse[karte.id]} onAntwort={(richtig) => ergebnis(karte.id, richtig)} />
        )}
        {karte.art === 'text' && <TextKarte t={p.texte[karte.i]!} />}
        {karte.art === 'regler' && p.regler && <Regler r={p.regler} />}
        {karte.art === 'kosten' && p.kostenrechner && <Kostenrechner k={p.kostenrechner} />}
        {karte.art === 'hundert' && p.hundert && <Hundert h={p.hundert} geloest={ergebnisse[karte.id]} onLoesen={(r) => ergebnis(karte.id, r)} />}
        {karte.art === 'beitrag' && p.beitrag && <Beitrag b={p.beitrag} />}
        {karte.art === 'zeitleiste' && p.zeitleiste && <Zeitleiste z={p.zeitleiste} />}
        {karte.art === 'vergleich' && p.vergleich && <Vergleich v={p.vergleich} />}
        {karte.art === 'verkleinern' && p.verkleinern && <Verkleinern v={p.verkleinern} />}
        {karte.art === 'umzug' && p.umzug && <Umzug u={p.umzug} />}
        {karte.art === 'tausch' && p.tausch && <Tausch t={p.tausch} geloest={karte.id in ergebnisse} onGeloest={(ohneHilfe) => ergebnis(karte.id, ohneHilfe)} />}
        {karte.art === 'entscheidung' && (
          <AntwortKarte
            frage={p.frage.kurzfrage}
            hinweis="Nach allem, was du gesehen hast: Wie siehst du es jetzt?"
            optionen={p.optionen}
            gewaehlt={entscheidung}
            onWahl={(id) => {
              setzeAntwort(p.frage.id, id);
              speichereRunde(p.frage.id, { fertig: true });
              setTimeout(() => gehe(index + 1), 250);
            }}
          />
        )}
        {karte.art === 'auswertung' && (
          <Auswertung p={p} karten={karten} bauch={stand.bauch} entscheidung={entscheidung} ergebnisse={ergebnisse} onNeu={() => { rundeNeuStarten(p.frage.id); setzeAntwort(p.frage.id, null); gehe(0); }} />
        )}
      </section>

      {/* Navigation */}
      {karte.art !== 'auswertung' && (
        <div class="mt-3 grid grid-cols-[auto_1fr] gap-2">
          <button type="button" class="btn btn-ghost px-4 disabled:opacity-30" onClick={zurueck} disabled={index === 0} aria-label="Vorige Karte">
            ←
          </button>
          <button type="button" class="btn btn-primary disabled:opacity-40" onClick={weiter} disabled={!kannWeiter}>
            {erledigt(karte) ? 'Weiter →' : 'Erst antworten'}
          </button>
        </div>
      )}
      <p class="sr-only" aria-live="polite">
        Karte {index + 1} von {karten.length}
      </p>
    </div>
  );
}

/* ---------- Karten ---------- */

function Gross({ children }: { children: ComponentChildren }) {
  return <h2 class="text-[1.6rem] sm:text-[1.8rem] font-bold leading-[1.15] tracking-tight">{children}</h2>;
}

function Weiss({ children, ...rest }: { children: ComponentChildren } & Record<string, unknown>) {
  return (
    <button type="button" class="w-full text-left rounded-xl bg-white text-[#0b0c0c] font-semibold px-4 py-3.5 flex items-center gap-3 active:scale-[0.99] transition-transform disabled:opacity-100" {...rest}>
      {children}
    </button>
  );
}

function QuelleZeile({ q }: { q: Quelle }) {
  if (!q) return null;
  return (
    <p class="mt-3 text-xs opacity-80">
      Quelle:{' '}
      {q.url ? (
        <a href={q.url} target="_blank" rel="noopener" class="underline">
          {q.herausgeber}, {q.jahr}
        </a>
      ) : (
        `${q.herausgeber}, ${q.jahr}`
      )}
    </p>
  );
}

function AntwortKarte(props: { frage: string; hinweis: string; optionen: Option[]; gewaehlt?: string | undefined; mitWeissNicht?: boolean; onWahl: (id: string) => void }) {
  return (
    <div class="flex flex-col gap-5 flex-1">
      <Gross>{props.frage}</Gross>
      <p class="text-[0.95rem] opacity-90 -mt-2">{props.hinweis}</p>
      <div class="grid gap-2 mt-auto" role="group" aria-label="Antworten">
        {props.optionen.map((o) => (
          <Weiss key={o.id} aria-pressed={props.gewaehlt === o.id} onClick={() => props.onWahl(o.id)} style={props.gewaehlt === o.id ? { outline: '3px solid #fff', outlineOffset: '3px' } : undefined}>
            <span class="opt shrink-0">{o.buchstabe}</span>
            {o.titel}
          </Weiss>
        ))}
        {props.mitWeissNicht && (
          <button type="button" class="mt-1 py-2 text-[0.95rem] font-semibold underline underline-offset-4" aria-pressed={props.gewaehlt === 'unentschieden'} onClick={() => props.onWahl('unentschieden')}>
            Weiß ich noch nicht
          </button>
        )}
      </div>
    </div>
  );
}

function Schaetzen({ s, geloest, onLoesen }: { s: Props['schaetzen'][number]; geloest?: boolean | undefined; onLoesen: (richtig: boolean) => void }) {
  const mitte = Math.round((s.min + s.max) / 2 / s.schritt) * s.schritt;
  const [wert, setWert] = useState(mitte);
  // Erst schätzen, dann auflösen: Die Startposition des Reglers soll nicht als Schätzung zählen.
  const [bewegt, setBewegt] = useState(false);
  const aufgeloest = geloest !== undefined;
  const abweichung = Math.abs(wert - s.antwort);
  const nah = abweichung <= Math.max(s.schritt, s.antwort * 0.2);
  const pos = (x: number) => `${((x - s.min) / (s.max - s.min)) * 100}%`;
  return (
    <div class="flex flex-col gap-5 flex-1">
      <Gross>{s.frage}</Gross>
      <div class="text-center">
        <div class="text-5xl font-bold tabular-nums">{fmt.format(wert)}</div>
        <div class="text-sm font-semibold">{s.einheit}</div>
      </div>
      <div class="relative pt-6">
        {aufgeloest && (
          <div class="absolute top-0 -translate-x-1/2 text-xs font-bold whitespace-nowrap" style={{ left: pos(s.antwort) }}>
            ▼ {fmt.format(s.antwort)}
          </div>
        )}
        <input
          type="range"
          min={s.min}
          max={s.max}
          step={s.schritt}
          value={wert}
          disabled={aufgeloest}
          onInput={(e) => {
            setWert(Number((e.target as HTMLInputElement).value));
            setBewegt(true);
          }}
          class="schieber w-full"
          aria-label={`Deine Schätzung in ${s.einheit}`}
        />
        <div class="flex justify-between text-xs font-semibold mt-1">
          <span>{fmt.format(s.min)}</span>
          <span>{fmt.format(s.max)}</span>
        </div>
      </div>
      {!aufgeloest ? (
        <button type="button" class="mt-auto rounded-xl bg-[#0b0c0c] text-white font-bold py-3.5 disabled:opacity-50" disabled={!bewegt} onClick={() => onLoesen(nah)}>
          {bewegt ? 'Auflösen' : 'Erst den Regler bewegen'}
        </button>
      ) : (
        <div class="mt-auto rounded-xl bg-white/85 text-[#0b0c0c] p-4">
          <p class="font-bold text-lg">
            {geloest ? '✓ Gut geschätzt!' : !bewegt ? '✗ Daneben.' : wert > s.antwort ? '✗ Zu hoch geschätzt.' : '✗ Zu niedrig geschätzt.'}{' '}
            <span class="font-normal text-base">Richtig: {fmt.format(s.antwort)} {s.einheit}{s.einheit.endsWith(".") ? "" : "."}</span>
          </p>
          <p class="mt-1">{s.aufloesung}</p>
          <QuelleZeile q={s.quelle} />
        </div>
      )}
    </div>
  );
}

function StimmtDas({ s, ergebnis, onAntwort }: { s: Props['stimmtDas'][number]; ergebnis?: boolean | undefined; onAntwort: (richtig: boolean) => void }) {
  const beantwortet = ergebnis !== undefined;
  return (
    <div class="flex flex-col gap-5 flex-1">
      <Gross>„{s.aussage}“</Gross>
      {!beantwortet ? (
        <div class="grid grid-cols-2 gap-2 mt-auto">
          <Weiss onClick={() => onAntwort(s.stimmt === true)}>
            <span aria-hidden="true">✓</span> Stimmt
          </Weiss>
          <Weiss onClick={() => onAntwort(s.stimmt === false)}>
            <span aria-hidden="true">✗</span> Stimmt nicht
          </Weiss>
        </div>
      ) : (
        <div class="mt-auto rounded-xl p-4 text-white" style={{ background: ergebnis ? 'var(--richtig)' : 'var(--falsch)' }}>
          <p class="font-bold text-lg">
            {ergebnis ? '✓ Richtig!' : '✗ Leider falsch.'} Die Aussage {s.stimmt ? 'stimmt' : 'stimmt nicht'}.
          </p>
          <p class="mt-1">{s.erklaerung}</p>
          <QuelleZeile q={s.quelle} />
        </div>
      )}
    </div>
  );
}

function Video({ v }: { v: Props['schnipsel'][number] }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [gestartet, setGestartet] = useState(false);
  const abspielen = () => {
    const el = ref.current;
    if (!el) return;
    setGestartet(true);
    el.play().catch(() => {});
  };
  return (
    <div class="flex flex-col gap-4 flex-1">
      <Gross>{v.titel}</Gross>
      {/* Der ganze Videobereich ist vom Wischen ausgenommen */}
      <div data-kein-wischen class="relative rounded-xl overflow-hidden bg-black mt-auto">
        <video ref={ref} controls={gestartet} playsInline preload="metadata" class="w-full aspect-video block" src={v.datei}>
          {v.untertitel && <track kind="subtitles" srcLang="de" label="Deutsch" src={v.untertitel} default />}
        </video>
        {!gestartet && (
          <button
            type="button"
            onClick={abspielen}
            class="absolute inset-0 flex items-center justify-center bg-black/25"
            aria-label={`Video abspielen: ${v.titel}`}
          >
            <span class="flex items-center justify-center w-20 h-20 rounded-full bg-white text-black shadow-lg">
              <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true" style={{ marginLeft: '4px' }}>
                <path d="M7 4.5v15l13-7.5z" fill="currentColor" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <p class="text-xs opacity-80">
        Ausschnitt aus{' '}
        <a href={v.original_url} target="_blank" rel="noopener" class="underline">
          „{v.original_titel}“
        </a>{' '}
        ({v.absender})
      </p>
    </div>
  );
}

function Zitat({ z, ohneAussage, ergebnis, onAntwort }: { z: Props['zitate'][number]; ohneAussage: string[]; ergebnis?: boolean | undefined; onAntwort: (richtig: boolean) => void }) {
  const [tipp, setTipp] = useState<string | null>(null);
  const beantwortet = ergebnis !== undefined;
  return (
    <div class="flex flex-col gap-4 flex-1">
      <blockquote class="zitat text-[1.25rem] leading-snug">„{z.beleg}“</blockquote>
      <div class="grid grid-cols-2 gap-2 mt-auto">
        {PARTEIEN.map((partei) => {
          const istRichtig = partei === z.partei;
          const style = beantwortet
            ? istRichtig
              ? { background: 'var(--richtig)', color: '#fff' }
              : partei === tipp
                ? { background: 'var(--falsch)', color: '#fff' }
                : { opacity: 0.55 }
            : undefined;
          return (
            <Weiss
              key={partei}
              disabled={beantwortet}
              style={style}
              onClick={() => {
                setTipp(partei);
                onAntwort(istRichtig);
              }}
            >
              {beantwortet && istRichtig && <span aria-hidden="true">✓</span>}
              {beantwortet && !istRichtig && partei === tipp && <span aria-hidden="true">✗</span>}
              {partei}
            </Weiss>
          );
        })}
      </div>
      {beantwortet && (
        <div class="rounded-xl bg-white/90 text-[#0b0c0c] p-4 text-[0.95rem]">
          <p>
            <strong>{z.partei}</strong>, Wahlprogramm 2025, S. {z.seite}. Das entspricht der Antwort „{z.optionTitel}“.
          </p>
          {ohneAussage.length > 0 && <p class="mt-1 text-sm">Keine eindeutige Aussage im Programm: {ohneAussage.join(', ')}.</p>}
        </div>
      )}
    </div>
  );
}

function Luecke({ l }: { l: NonNullable<Props['luecke']> }) {
  const [an, setAn] = useState<Record<string, boolean>>({});
  const summe = l.massnahmen.filter((m) => an[m.id]).reduce((s, m) => s + m.wirkung, 0);
  const anteil = Math.min(1, summe / l.ziel);
  const geschlossen = summe >= l.ziel;
  const traeger = [...new Set(l.massnahmen.filter((m) => an[m.id]).map((m) => m.wer))];
  return (
    <div class="flex flex-col gap-4 flex-1">
      <Gross>Es fehlen {fmt.format(l.ziel)} {l.einheit}. Womit schließt du die Lücke?</Gross>
      <div aria-live="polite">
        <div class="h-4 rounded-full bg-white/25 overflow-hidden">
          <div class="h-full rounded-full bg-white transition-[width] duration-300" style={{ width: `${anteil * 100}%` }} />
        </div>
        <p class="mt-1 text-sm font-semibold">
          {fmt.format(summe)} von {fmt.format(l.ziel)} {l.einheit} {geschlossen && '· Geschlossen! ✓'}
        </p>
      </div>
      <div class="grid grid-cols-2 gap-2">
        {l.massnahmen.map((m) => {
          const ist = !!an[m.id];
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={ist}
              class="rounded-xl p-3 text-left text-sm leading-snug transition-colors"
              style={ist ? { background: '#fff', color: '#0b0c0c' } : { background: 'rgb(255 255 255 / 0.16)', color: '#fff' }}
              onClick={() => setAn({ ...an, [m.id]: !ist })}
            >
              <span class="block font-bold">{m.titel}</span>
              <span class="block mt-1 tabular-nums">+{fmt.format(m.wirkung)}</span>
            </button>
          );
        })}
      </div>
      {traeger.length > 0 && (
        <div class="rounded-xl bg-white/90 text-[#0b0c0c] p-3 text-sm">
          <strong>Wer zahlt?</strong> {traeger.join(' · ')}
        </div>
      )}
    </div>
  );
}

function Auswertung(props: { p: Props; karten: Karte[]; bauch?: string | undefined; entscheidung?: string | undefined; ergebnisse: Record<string, boolean>; onNeu: () => void }) {
  const { p, karten, bauch, entscheidung, ergebnisse } = props;
  // Gezählt wird nur, was eine richtige Antwort hat (umstrittene Gedankenexperimente nicht)
  const ratekarten = karten.filter(
    (k) => k.art === 'schaetzen' || k.art === 'stimmt' || k.art === 'zitat' || k.art === 'hundert' || (k.art === 'vorhersage' && p.vorhersagen[k.i]!.richtig !== null),
  );
  const richtig = ratekarten.filter((k) => ergebnisse[k.id]).length;
  const titel = (id?: string) => p.optionen.find((o) => o.id === id)?.titel;
  const meinung =
    !entscheidung || entscheidung === 'unentschieden'
      ? 'Du bist noch unentschieden. Das ist ein guter Grund, weiterzulesen.'
      : !bauch || bauch === 'unentschieden'
        ? `Vorher warst du unsicher, jetzt sagst du: „${titel(entscheidung)}“.`
        : bauch === entscheidung
          ? `Du bist bei „${titel(entscheidung)}“ geblieben.`
          : `Du hast deine Meinung geändert: von „${titel(bauch)}“ zu „${titel(entscheidung)}“.`;
  const gleiche = p.zitate.filter((z) => z.option === entscheidung).map((z) => z.partei);
  const mitMeinung = !p.pult || p.pult.meinung;
  // Kapitel ohne Meinungsfrage gelten mit der Auswertung als erledigt (für Durchlauf und Übersicht)
  useEffect(() => {
    if (!mitMeinung) speichereRunde(p.frage.id, { fertig: true });
  }, []);
  return (
    <div class="flex flex-col gap-5">
      <div class={`grid gap-2 ${mitMeinung ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <div class="rounded-xl p-4" style={{ background: 'var(--spiel-2)', color: '#0b0c0c' }}>
          <div class="text-3xl font-bold tabular-nums">
            {richtig}/{ratekarten.length}
          </div>
          <div class="text-sm font-semibold leading-tight">Überraschungen gelöst</div>
        </div>
        {mitMeinung && (
          <div class="rounded-xl p-4" style={{ background: 'var(--spiel-1)', color: '#fff' }}>
            <div class="text-3xl font-bold">{entscheidung && entscheidung !== 'unentschieden' ? p.optionen.find((o) => o.id === entscheidung)?.buchstabe : '?'}</div>
            <div class="text-sm font-semibold leading-tight">Deine Antwort</div>
          </div>
        )}
      </div>
      {mitMeinung && <p class="text-lg font-semibold leading-snug">{meinung}</p>}
      {gleiche.length > 0 && <p class="text-[0.95rem] text-muted">Das fordern auch: {gleiche.join(', ')}.</p>}

      <div class="border-t border-line pt-4">
        <h3 class="font-bold mb-3">Das Wichtigste in Kürze</h3>
        <ul class="space-y-3 text-[0.95rem]">
          {p.kurzErklaert.map((a, i) => (
            <li key={i} class={`aussage aussage-${a.typ}`} dangerouslySetInnerHTML={{ __html: a.html }} />
          ))}
        </ul>
      </div>

      <div class="grid gap-2 mt-2">
        {p.naechste && (
          <a href={p.naechste.url} class="btn btn-primary">
            {p.naechste.label}: {p.naechste.titel}
          </a>
        )}
        <a href={p.frage.genauUrl} class="btn btn-ghost">
          Genau wissen: alles zum Nachlesen
        </a>
        <button type="button" class="text-sm text-muted underline underline-offset-2 py-2" onClick={props.onNeu}>
          Runde neu starten
        </button>
      </div>
    </div>
  );
}

/** Gedankenexperiment: Antwort antippen, dann Auflösung. Bei umstrittenen Fragen gibt es kein Richtig oder Falsch. */
function Vorhersage({ v, ergebnis, onAntwort }: { v: Props['vorhersagen'][number]; ergebnis?: boolean | undefined; onAntwort: (richtig: boolean) => void }) {
  const [wahl, setWahl] = useState<number | null>(null);
  const beantwortet = ergebnis !== undefined;
  const umstritten = v.richtig === null;
  const farbe = umstritten ? '#fff' : ergebnis ? 'var(--richtig)' : 'var(--falsch)';
  return (
    <div class="flex flex-col gap-4 flex-1">
      {v.land && <p class="text-sm font-semibold opacity-90">Beispiel: {v.land}</p>}
      <Gross>{v.frage}</Gross>
      <div class="grid gap-2 mt-auto" role="group" aria-label="Was passiert?">
        {v.optionen.map((o, i) => {
          const istRichtig = !umstritten && i === v.richtig;
          const gewaehlt = wahl === i;
          return (
            <Weiss
              key={o}
              aria-pressed={gewaehlt}
              disabled={beantwortet}
              onClick={() => {
                setWahl(i);
                onAntwort(umstritten || i === v.richtig);
              }}
              style={
                beantwortet && istRichtig
                  ? { outline: '3px solid #fff', outlineOffset: '2px' }
                  : beantwortet && gewaehlt
                    ? { opacity: 0.75 }
                    : undefined
              }
            >
              <span class="shrink-0 w-5 text-center" aria-hidden="true">{beantwortet ? (istRichtig ? '✓' : gewaehlt ? '✗' : '') : ''}</span>
              {o}
            </Weiss>
          );
        })}
      </div>
      {beantwortet && (
        <div class="rounded-xl p-4" style={{ background: farbe, color: umstritten ? '#0b0c0c' : '#fff' }}>
          <p class="font-bold text-lg">{umstritten ? 'Darüber wird gestritten.' : ergebnis ? '✓ Gut eingeschätzt!' : '✗ Eher nicht.'}</p>
          <p class="mt-1">{v.aufloesung}</p>
          <QuelleZeile q={v.quelle} />
        </div>
      )}
    </div>
  );
}

/** Umzugsrechner: Wie klein müsste die neue Wohnung sein, damit sie nicht mehr kostet als die alte? */
function Umzug({ u }: { u: NonNullable<Props['umzug']> }) {
  const [flaeche, setFlaeche] = useState(Math.round(u.alt_flaeche * 0.6));
  const euro = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
  const qm = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const alt = u.alt_flaeche * u.alt_miete_qm;
  const neu = flaeche * u.neu_miete_qm;
  const diff = neu - alt;
  const gleich = alt / u.neu_miete_qm; // Fläche, bei der die neue Wohnung gleich viel kostet
  return (
    <div class="flex flex-col gap-4 flex-1">
      <Gross>
        {u.person} {u.text} Wie klein müsste ihre neue Wohnung sein, damit sie nicht mehr zahlt?
      </Gross>
      <div class="grid grid-cols-2 gap-2 text-[#0b0c0c]">
        <div class="rounded-xl bg-white p-3">
          <div class="text-xs font-bold uppercase tracking-wide opacity-70">Heute</div>
          <div class="text-2xl font-bold tabular-nums">{u.alt_flaeche} m²</div>
          <div class="tabular-nums">{euro.format(alt)} € im Monat</div>
          <div class="text-xs opacity-70">{qm.format(u.alt_miete_qm)} €/m², alter Vertrag</div>
        </div>
        <div class="rounded-xl bg-white p-3">
          <div class="text-xs font-bold uppercase tracking-wide opacity-70">Neue Wohnung</div>
          <div class="text-2xl font-bold tabular-nums">{flaeche} m²</div>
          <div class="tabular-nums">{euro.format(neu)} € im Monat</div>
          <div class="text-xs opacity-70">{qm.format(u.neu_miete_qm)} €/m², heute</div>
        </div>
      </div>
      <label class="block">
        <span class="sr-only">Größe der neuen Wohnung in Quadratmetern</span>
        <input
          type="range"
          class="schieber w-full"
          min={u.min_flaeche}
          max={u.alt_flaeche}
          step={1}
          value={flaeche}
          onInput={(e) => setFlaeche(Number((e.target as HTMLInputElement).value))}
        />
      </label>
      <p class="text-lg font-bold" aria-live="polite">
        {diff > 0
          ? `${euro.format(diff)} € mehr im Monat – für ${u.alt_flaeche - flaeche} m² weniger.`
          : `${euro.format(-diff)} € weniger im Monat.`}
      </p>
      <div class="mt-auto rounded-xl bg-white/15 p-4">
        <p>
          Gleich teuer wäre erst eine Wohnung mit <strong>{euro.format(gleich)} m²</strong>. {u.aufloesung}
        </p>
        <QuelleZeile q={u.quelle_alt} />
        {u.quelle_neu?.titel !== u.quelle_alt?.titel && <QuelleZeile q={u.quelle_neu} />}
      </div>
    </div>
  );
}

/** Tauschspiel: Zwei Haushalte antippen, um ihre Wohnungen zu tauschen. Passt kein Paar, hilft der Ringtausch. */
function Tausch({ t, geloest, onGeloest }: { t: NonNullable<Props['tausch']>; geloest: boolean; onGeloest: (ohneHilfe: boolean) => void }) {
  type H = (typeof t.haushalte)[number];
  const passt = (h: H, w: H) =>
    w.zimmer >= h.will_zimmer_min && w.zimmer <= h.will_zimmer_max && (!h.will_ort || h.will_ort === w.ort);
  const warum = (h: H, w: H) => {
    if (w.zimmer < h.will_zimmer_min) return `${h.name}: ${w.zimmer} Zimmer sind zu klein.`;
    if (w.zimmer > h.will_zimmer_max) return `${h.name}: ${w.zimmer} Zimmer sind zu groß.`;
    if (h.will_ort && h.will_ort !== w.ort) return `${h.name} will in ${h.will_ort} bleiben, nicht nach ${w.ort}.`;
    return '';
  };
  // Ringtausch: Jeder bekommt die Wohnung, die zu ihm passt (falls es eine solche Zuordnung gibt)
  const ring = useMemo(() => {
    const hs = t.haushalte;
    const perm = (a: number[]): number[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));
    return perm(hs.map((_, i) => i)).find((pm) => pm.every((j, i) => j !== i && passt(hs[i]!, hs[j]!))) ?? null;
  }, [t]);
  const [auswahl, setAuswahl] = useState<number | null>(null);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [versuche, setVersuche] = useState(0);
  const [fertig, setFertig] = useState(geloest);

  const tippe = (i: number) => {
    if (fertig) return;
    if (auswahl === null || auswahl === i) {
      setAuswahl(auswahl === i ? null : i);
      setMeldung(null);
      return;
    }
    const a = t.haushalte[auswahl]!;
    const b = t.haushalte[i]!;
    const gruende = [warum(a, b), warum(b, a)].filter(Boolean);
    setVersuche((v) => v + 1);
    setAuswahl(null);
    if (gruende.length === 0) {
      setMeldung({ ok: true, text: `${a.name} und ${b.name} tauschen. Beide sind zufrieden.` });
      setFertig(true);
      onGeloest(true);
    } else setMeldung({ ok: false, text: `Passt nicht. ${gruende.join(' ')}` });
  };

  return (
    <div class="flex flex-col gap-3 flex-1">
      <Gross>Tippe zwei Haushalte an, um ihre Wohnungen zu tauschen.</Gross>
      <ul class="grid gap-2">
        {t.haushalte.map((h, i) => (
          <li key={h.id}>
            <button
              type="button"
              onClick={() => tippe(i)}
              aria-pressed={auswahl === i}
              class="w-full text-left rounded-xl bg-white text-[#0b0c0c] px-4 py-3"
              style={auswahl === i ? { outline: '3px solid #fff', outlineOffset: '3px' } : undefined}
            >
              <span class="block font-bold">{h.name}</span>
              <span class="block text-sm">
                Hat: {h.zimmer} Zimmer in {h.ort} · Sucht: {h.will_zimmer_min === h.will_zimmer_max ? h.will_zimmer_min : `${h.will_zimmer_min}–${h.will_zimmer_max}`} Zimmer
                {h.will_ort ? ` in ${h.will_ort}` : ''}
              </span>
              <span class="block text-xs opacity-70">{h.grund}</span>
              {fertig && ring && <span class="block text-sm font-semibold mt-1">→ zieht in die Wohnung von {t.haushalte[ring[i]!]!.name}</span>}
            </button>
          </li>
        ))}
      </ul>
      {meldung && (
        <p class="rounded-xl p-3 font-semibold" style={{ background: meldung.ok ? 'var(--richtig)' : 'rgba(0,0,0,0.25)' }} aria-live="polite">
          {meldung.ok ? '✓ ' : '✗ '}
          {meldung.text}
        </p>
      )}
      {!fertig && versuche >= 2 && ring && (
        <button
          type="button"
          class="rounded-xl bg-white text-[#0b0c0c] font-bold py-3"
          onClick={() => {
            setFertig(true);
            setMeldung({ ok: true, text: 'Ringtausch: Jeder zieht weiter, und alle sind zufrieden.' });
            onGeloest(false);
          }}
        >
          Ringtausch versuchen
        </button>
      )}
      {fertig && (
        <div class="mt-auto rounded-xl bg-white/15 p-4">
          <p>{t.aufloesung}</p>
          <QuelleZeile q={t.quelle} />
        </div>
      )}
    </div>
  );
}

function TextKarte({ t }: { t: Props['texte'][number] }) {
  return (
    <div class="flex flex-col gap-4 flex-1">
      <Gross>{t.titel}</Gross>
      <p class="text-[1.1rem] leading-relaxed">{t.text}</p>
      {t.quelle && (
        <div class="mt-auto">
          <QuelleZeile q={t.quelle} />
        </div>
      )}
    </div>
  );
}

const WIRKUNG_TEXT: Record<string, string> = { '-2': 'deutlich schlechter', '-1': 'schlechter', '0': 'wie heute', '1': 'besser', '2': 'deutlich besser' };

/** Eine Anzeige: Balken von der Mitte nach links (schlechter) oder rechts (besser), immer mit Wort. */
function Anzeige({ wer, wert }: { wer: string; wert: number | null }) {
  const breite = wert === null ? 0 : Math.abs(wert) * 25;
  return (
    <div class="grid grid-cols-[7.2rem_1fr] items-center gap-x-3 gap-y-0.5 text-[#0b0c0c]">
      <span class="text-sm font-bold leading-tight">{wer}</span>
      <div>
        <div class="relative h-3 rounded-full bg-black/10" aria-hidden="true">
          <span class="absolute top-0 bottom-0 left-1/2 w-px bg-black/40" />
          {wert !== null && wert !== 0 && (
            <span
              class="absolute top-0 bottom-0 rounded-full transition-all duration-300"
              style={{ width: `${breite}%`, background: wert > 0 ? 'var(--richtig)' : 'var(--falsch)', ...(wert > 0 ? { left: '50%' } : { right: '50%' }) }}
            />
          )}
        </div>
        <span class="text-xs font-semibold">
          {wert === null ? '? umstritten' : `${wert > 0 ? '▲ ' : wert < 0 ? '▼ ' : ''}${WIRKUNG_TEXT[String(wert)]}`}
        </span>
      </div>
    </div>
  );
}

/** „Dreh selbst“: Stufen einer Stellschraube durchschalten und sehen, wen es wie trifft. */
function Regler({ r }: { r: NonNullable<Props['regler']> }) {
  const [i, setI] = useState(r.start);
  const st = r.stufen[i]!;
  return (
    <div class="flex flex-col gap-4 flex-1">
      <Gross>{r.frage}</Gross>
      <div>
        <input
          type="range"
          class="schieber w-full"
          min={0}
          max={r.stufen.length - 1}
          step={1}
          value={i}
          onInput={(e) => setI(Number((e.target as HTMLInputElement).value))}
          aria-label="Stufe der Stellschraube"
          aria-valuetext={st.label}
        />
        <div class="flex justify-between text-xs font-semibold mt-1 opacity-90">
          <span>{r.stufen[0]!.label}</span>
          <span class="text-right">{r.stufen[r.stufen.length - 1]!.label}</span>
        </div>
      </div>
      <div class="rounded-xl bg-white p-4 grid gap-3" aria-live="polite">
        <p class="text-[#0b0c0c] font-bold text-lg leading-tight">
          {st.label}
          {i === r.start && <span class="font-normal text-sm"> (heute)</span>}
        </p>
        <Anzeige wer={r.namen[0]!} wert={st.bestand} />
        <Anzeige wer={r.namen[1]!} wert={st.suchende} />
        <Anzeige wer={r.namen[2]!} wert={st.vermieter} />
        <Anzeige wer={r.namen[3]!} wert={st.staat} />
        <p class="text-sm text-[#0b0c0c]">
          <strong>Wirkt:</strong> {st.tempo}
        </p>
      </div>
      <div class="mt-auto rounded-xl bg-white/15 p-4">
        <p>{st.text}</p>
        <QuelleZeile q={st.quelle} />
      </div>
    </div>
  );
}

const euro0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const euro2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const prozent = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });

/** Kostenrechner Neubau: Was kostet ein Quadratmeter, und welche Kaltmiete braucht es dafür? */
function Kostenrechner({ k }: { k: NonNullable<Props['kostenrechner']> }) {
  const [grund, setGrund] = useState(k.grundstueck.start);
  const [zins, setZins] = useState(k.zins.start);
  const [an, setAn] = useState<Record<number, boolean>>({});
  const ersparnis = k.bausteine.reduce(
    (sum, b, i) => sum + (an[i] ? (b.euro ?? 0) + ((b.prozent_bauwerk ?? 0) / 100) * k.bauwerk : 0),
    0,
  );
  const bauwerk = k.bauwerk - ersparnis;
  const gesamt = grund + bauwerk + k.nebenkosten;
  const miete = (gesamt * (zins + k.aufschlag)) / 100 / 12;
  const max = Math.max(miete, ...k.vergleich.map((v) => v.wert)) * 1.1;
  const teile = [
    { label: 'Grundstück', wert: grund, farbe: '#facc15' },
    { label: 'Bauwerk', wert: bauwerk, farbe: '#fff' },
    { label: 'Nebenkosten', wert: k.nebenkosten, farbe: 'rgba(255,255,255,0.55)' },
  ];
  return (
    <div class="flex flex-col gap-4 flex-1">
      <Gross>{k.frage}</Gross>
      <div class="rounded-xl bg-white text-[#0b0c0c] p-4 grid gap-3">
        <div>
          <div class="flex h-4 rounded-full overflow-hidden border border-black/20" aria-hidden="true">
            {teile.map((t) => (
              <span key={t.label} style={{ width: `${(t.wert / gesamt) * 100}%`, background: t.farbe === '#fff' ? '#0b0c0c' : t.farbe === '#facc15' ? '#ca8a04' : '#9ca3af' }} />
            ))}
          </div>
          <p class="mt-1 text-sm">
            {teile.map((t, i) => (
              <span key={t.label}>
                {i > 0 && ' · '}
                {t.label} {euro0.format(t.wert)} €
              </span>
            ))}
          </p>
          <p class="font-bold">Zusammen {euro0.format(gesamt)} € pro m² Wohnfläche</p>
        </div>
        <label class="grid gap-1">
          <span class="text-sm font-bold">Grundstück: {euro0.format(grund)} € pro m² Wohnfläche</span>
          <input type="range" class="schieber w-full" min={k.grundstueck.min} max={k.grundstueck.max} step={k.grundstueck.schritt} value={grund}
            onInput={(e) => setGrund(Number((e.target as HTMLInputElement).value))} />
          <span class="flex justify-between text-xs">
            {k.grundstueck.marken.map((m) => (
              <button type="button" key={m.label} class="underline underline-offset-2" onClick={() => setGrund(m.wert)}>{m.label}</button>
            ))}
          </span>
        </label>
        <label class="grid gap-1">
          <span class="text-sm font-bold">Bauzins: {fmt.format(zins)} %</span>
          <input type="range" class="schieber w-full" min={k.zins.min} max={k.zins.max} step={k.zins.schritt} value={zins}
            onInput={(e) => setZins(Number((e.target as HTMLInputElement).value))} />
        </label>
        <fieldset class="grid gap-1.5">
          <legend class="text-sm font-bold mb-1">Billiger bauen:</legend>
          {k.bausteine.map((b, i) => (
            <label key={b.label} class="flex items-start gap-2 text-sm">
              <input type="checkbox" class="mt-1 size-4 accent-[#0b0c0c]" checked={!!an[i]} onChange={() => setAn({ ...an, [i]: !an[i] })} />
              <span>
                <strong>{b.label}</strong> ({b.euro ? `−${euro0.format(b.euro)} €` : `−${b.prozent_bauwerk} % Bauwerk`}). {b.hinweis}
              </span>
            </label>
          ))}
        </fieldset>
      </div>
      <div class="rounded-xl bg-white/15 p-4 grid gap-2" aria-live="polite">
        <p class="text-lg font-bold">Nötige Kaltmiete: {euro2.format(miete)} € pro m²</p>
        {[{ label: 'Neubau, so gerechnet', wert: miete, du: true }, ...k.vergleich.map((v) => ({ ...v, du: false }))].map((v) => (
          <div key={v.label} class="grid grid-cols-[8.5rem_1fr] items-center gap-2 text-sm">
            <span class={v.du ? 'font-bold' : ''}>{v.label}</span>
            <span class="flex items-center gap-2">
              <span class="h-3 rounded-full" style={{ width: `${(v.wert / max) * 100}%`, background: v.du ? '#fff' : 'rgba(255,255,255,0.5)' }} />
              <span class="tabular-nums whitespace-nowrap">{euro2.format(v.wert)} €</span>
            </span>
          </div>
        ))}
      </div>
      <div class="mt-auto rounded-xl bg-white/15 p-4">
        <p>{k.aufloesung}</p>
        <QuelleZeile q={k.quelle} />
      </div>
    </div>
  );
}

/** Eigentum verkleinern: große Wohnung verkaufen, kleinere kaufen. Was bleibt übrig, was frisst der Wechsel? */
function Verkleinern({ v }: { v: NonNullable<Props['verkleinern']> }) {
  const [preis, setPreis] = useState(v.preis.start);
  const [mi, setMi] = useState(0);
  const m = v.modelle[mi]!;
  const verkauf = v.flaeche_alt * preis;
  const kauf = v.flaeche_neu * preis;
  const kostenVerkauf = m.posten.reduce((s, p) => s + (p.verkauf / 100) * verkauf, 0);
  const kostenKauf = m.posten.reduce((s, p) => s + (p.kauf / 100) * kauf, 0);
  const rest = verkauf - kostenVerkauf - kauf - kostenKauf;
  return (
    <div class="flex flex-col gap-4 flex-1">
      <Gross>{v.frage}</Gross>
      {v.modelle.length > 1 && (
        <div class="grid gap-2" style={{ gridTemplateColumns: `repeat(${v.modelle.length}, minmax(0,1fr))` }} role="group" aria-label="Regeln">
          {v.modelle.map((mo, i) => (
            <button key={mo.name} type="button" aria-pressed={mi === i} onClick={() => setMi(i)}
              class="rounded-xl px-3 py-2.5 font-semibold"
              style={mi === i ? { background: '#fff', color: '#0b0c0c' } : { background: 'rgba(255,255,255,0.18)', color: '#fff' }}>
              {mo.name}
            </button>
          ))}
        </div>
      )}
      <label class="grid gap-1">
        <span class="text-sm font-bold">Preis pro m²: {euro0.format(preis)} € <span class="font-normal opacity-90">({v.preis.hinweis})</span></span>
        <input type="range" class="schieber w-full" min={v.preis.min} max={v.preis.max} step={v.preis.schritt} value={preis}
          onInput={(e) => setPreis(Number((e.target as HTMLInputElement).value))} />
      </label>
      <div class="rounded-xl bg-white text-[#0b0c0c] p-4 grid gap-1.5 text-[0.95rem] tabular-nums" aria-live="polite">
        <p class="flex justify-between gap-3"><span>Verkauf {v.flaeche_alt} m²</span><strong>+{euro0.format(verkauf)} €</strong></p>
        {m.posten.filter((p) => p.verkauf > 0).map((p) => (
          <p key={'v' + p.label} class="flex justify-between gap-3 text-sm"><span>– {p.label} ({prozent.format(p.verkauf)} %)</span><span>−{euro0.format((p.verkauf / 100) * verkauf)} €</span></p>
        ))}
        <p class="flex justify-between gap-3 mt-1"><span>Kauf {v.flaeche_neu} m²</span><strong>−{euro0.format(kauf)} €</strong></p>
        {m.posten.filter((p) => p.kauf > 0).map((p) => (
          <p key={'k' + p.label} class="flex justify-between gap-3 text-sm"><span>– {p.label} ({prozent.format(p.kauf)} %)</span><span>−{euro0.format((p.kauf / 100) * kauf)} €</span></p>
        ))}
        <p class="flex justify-between gap-3 border-t border-black/20 pt-1.5 mt-1 text-lg"><span class="font-bold">Bleibt für Helga</span><strong>{euro0.format(rest)} €</strong></p>
        <p class="text-sm">Davon gehen für den Wechsel drauf: <strong>{euro0.format(kostenVerkauf + kostenKauf)} €</strong></p>
      </div>
      <div class="mt-auto rounded-xl bg-white/15 p-4">
        <p>{v.aufloesung}</p>
        <QuelleZeile q={m.quelle} />
      </div>
    </div>
  );
}

const GRUPPEN_FARBEN = ['#0b0c0c', '#4338ca', '#0369a1', '#c2410c', '#a21caf', '#15803d'];

/** „Wenn Deutschland 100 Menschen wäre“: erst schätzen, dann das Bild aus 100 Menschen. */
function Hundert({ h, geloest, onLoesen }: { h: NonNullable<Props['hundert']>; geloest?: boolean | undefined; onLoesen: (richtig: boolean) => void }) {
  const [wert, setWert] = useState(50);
  const [bewegt, setBewegt] = useState(false);
  const aufgeloest = geloest !== undefined;
  const ziel = h.schaetz_gruppen.reduce((s, i) => s + h.gruppen[i]!.anzahl, 0);
  const punkte = h.gruppen.flatMap((g, gi) => Array.from({ length: g.anzahl }, () => gi));
  return (
    <div class="flex flex-col gap-4 flex-1">
      <Gross>{h.frage}</Gross>
      {!aufgeloest ? (
        <>
          <div class="text-center">
            <div class="text-5xl font-bold tabular-nums">{wert}</div>
            <div class="text-sm font-semibold">von 100</div>
          </div>
          <input type="range" class="schieber w-full" min={0} max={100} step={1} value={wert} aria-label="Deine Schätzung von 100"
            onInput={(e) => { setWert(Number((e.target as HTMLInputElement).value)); setBewegt(true); }} />
          <button type="button" class="mt-auto rounded-xl bg-[#0b0c0c] text-white font-bold py-3.5 disabled:opacity-50" disabled={!bewegt}
            onClick={() => onLoesen(Math.abs(wert - ziel) <= 3)}>
            {bewegt ? 'Auflösen' : 'Erst den Regler bewegen'}
          </button>
        </>
      ) : (
        <>
          <p class="font-bold">
            {geloest ? '✓ Gut geschätzt!' : bewegt ? (wert > ziel ? '✗ Zu hoch geschätzt.' : '✗ Zu niedrig geschätzt.') : '✗ Daneben.'} Richtig: {ziel} von 100.
          </p>
          <div class="grid grid-cols-10 gap-1 rounded-xl bg-white p-2" role="img" aria-label={h.gruppen.map((g) => `${g.anzahl} ${g.label}`).join(', ')}>
            {punkte.map((gi, i) => (
              <span key={i} class="aspect-square rounded-full" style={{ background: GRUPPEN_FARBEN[gi % GRUPPEN_FARBEN.length], opacity: h.schaetz_gruppen.includes(gi) ? 1 : 0.35 }} />
            ))}
          </div>
          <ul class="grid gap-1.5 text-[0.95rem]">
            {h.gruppen.map((g, gi) => (
              <li key={g.label} class="flex gap-2">
                <span class="mt-1 size-3.5 shrink-0 rounded-full" style={{ background: GRUPPEN_FARBEN[gi % GRUPPEN_FARBEN.length], opacity: h.schaetz_gruppen.includes(gi) ? 1 : 0.35 }} />
                <span><strong>{g.anzahl} {g.label}:</strong> {g.text}</span>
              </li>
            ))}
          </ul>
          <div class="mt-auto rounded-xl bg-white/70 p-4">
            <p>{h.aufloesung}</p>
            <QuelleZeile q={h.quelle} />
          </div>
        </>
      )}
    </div>
  );
}

const STATUS_NAME = { angestellt: 'Angestellt', beamter: 'Beamtin/Beamter', selbststaendig: 'Selbstständig', rente: 'In Rente' } as const;

/** Beitragsrechner: Was zahlt man selbst, gesetzlich und privat? */
function Beitrag({ b }: { b: NonNullable<Props['beitrag']> }) {
  const [pi, setPi] = useState(0);
  const start = b.personen[pi]!;
  const [eink, setEink] = useState(start.einkommen);
  const [kinder, setKinder] = useState(start.kinder);
  const [hamburg, setHamburg] = useState(false);
  const waehle = (i: number) => { setPi(i); setEink(b.personen[i]!.einkommen); setKinder(b.personen[i]!.kinder); setHamburg(false); };
  const status = start.status;
  const basis = Math.min(eink, b.bbg);
  // Beamte haben keinen Anspruch auf Krankengeld und zahlen den ermäßigten Satz
  const gesamt = (basis * (status === 'beamter' ? b.satz_ermaessigt : b.satz)) / 100;
  let gkvSelbst = gesamt / 2;
  let gkvHinweis = 'Die andere Hälfte zahlt der Arbeitgeber.';
  if (status === 'beamter') {
    gkvSelbst = hamburg ? gesamt / 2 : gesamt;
    gkvHinweis = (hamburg ? 'Pauschale Beihilfe: Der Dienstherr zahlt die Hälfte (z. B. in Hamburg).' : 'Kein Arbeitgeberanteil: Beamte zahlen den ganzen Beitrag selbst.') + ' Ermäßigter Satz, weil es kein Krankengeld gibt.';
  } else if (status === 'selbststaendig') {
    gkvSelbst = Math.max(gesamt, b.mindest_selbststaendig);
    gkvHinweis = 'Selbstständige zahlen den ganzen Beitrag allein, mindestens ' + euro0.format(b.mindest_selbststaendig) + ' €.';
  } else if (status === 'rente') {
    gkvHinweis = 'Die andere Hälfte zahlt die Rentenversicherung.';
  }
  const darfPrivat = status !== 'angestellt' || eink > b.pflichtgrenze;
  const pkvText =
    status === 'beamter'
      ? 'Die Beihilfe zahlt 50 bis 80 % der Behandlungskosten. Privat versichert wird nur der Rest, das ist deutlich günstiger als ein voller Beitrag.'
      : status === 'angestellt'
        ? `Im Schnitt ${euro0.format(b.pkv_schnitt)} € pro Erwachsenem, die Hälfte zahlt der Arbeitgeber.`
        : status === 'rente'
          ? `Im Schnitt ${euro0.format(b.pkv_schnitt)} € pro Erwachsenem, unabhängig von der Rente. Die Rentenversicherung gibt einen Zuschuss.`
          : `Im Schnitt ${euro0.format(b.pkv_schnitt)} € pro Erwachsenem, ganz aus eigener Tasche.`;
  return (
    <div class="flex flex-col gap-3 flex-1">
      <Gross>Was zahlt man selbst? Probier verschiedene Leute aus.</Gross>
      <div class="grid grid-cols-2 gap-2" role="group" aria-label="Person">
        {b.personen.map((p, i) => (
          <button key={p.name} type="button" aria-pressed={pi === i} onClick={() => waehle(i)}
            class="rounded-xl px-3 py-2 text-left text-sm font-semibold leading-tight"
            style={pi === i ? { background: '#fff', color: '#0b0c0c' } : { background: 'rgba(255,255,255,0.18)', color: '#fff' }}>
            {p.name}
            <span class="block font-normal opacity-80">{STATUS_NAME[p.status]}</span>
          </button>
        ))}
      </div>
      <p class="text-sm opacity-90">{start.text}</p>
      <label class="grid gap-1">
        <span class="text-sm font-bold">{status === 'rente' ? 'Rente' : 'Einkommen'}: {euro0.format(eink)} € brutto im Monat</span>
        <input type="range" class="schieber w-full" min={500} max={10000} step={50} value={eink} onInput={(e) => setEink(Number((e.target as HTMLInputElement).value))} />
      </label>
      <div class="flex items-center gap-3 text-sm font-bold">
        Kinder:
        {[0, 1, 2, 3].map((n) => (
          <button key={n} type="button" aria-pressed={kinder === n} onClick={() => setKinder(n)} class="size-9 rounded-full"
            style={kinder === n ? { background: '#fff', color: '#0b0c0c' } : { background: 'rgba(255,255,255,0.18)' }}>{n}</button>
        ))}
      </div>
      {status === 'beamter' && (
        <label class="flex items-center gap-2 text-sm">
          <input type="checkbox" class="size-4" checked={hamburg} onChange={() => setHamburg(!hamburg)} /> Land mit pauschaler Beihilfe (Hamburger Modell)
        </label>
      )}
      <div class="grid grid-cols-2 gap-2 text-[#0b0c0c]" aria-live="polite">
        <div class="rounded-xl bg-white p-3">
          <div class="text-xs font-bold uppercase tracking-wide opacity-70">Gesetzlich</div>
          <div class="text-2xl font-bold tabular-nums">{euro0.format(gkvSelbst)} €</div>
          <div class="text-xs">selbst zu zahlen im Monat</div>
          <p class="text-xs mt-1">{gkvHinweis} {kinder > 0 ? `${kinder === 1 ? 'Das Kind ist' : `Die ${kinder} Kinder sind`} kostenlos mitversichert.` : ''}</p>
        </div>
        <div class="rounded-xl bg-white p-3">
          <div class="text-xs font-bold uppercase tracking-wide opacity-70">Privat</div>
          {darfPrivat ? (
            <>
              <p class="text-xs mt-1">{pkvText}</p>
              <p class="text-xs mt-1">Beitrag nach Alter und Gesundheit beim Eintritt, nicht nach Einkommen.{kinder > 0 ? ` Für ${kinder === 1 ? 'das Kind' : `jedes der ${kinder} Kinder`} kommt ein eigener Beitrag dazu.` : ''}</p>
            </>
          ) : (
            <p class="text-sm font-bold mt-1">Nicht erlaubt. Angestellte dürfen erst ab {euro0.format(b.pflichtgrenze)} € im Monat wechseln.</p>
          )}
        </div>
      </div>
      <div class="mt-auto rounded-xl bg-white/15 p-4">
        <p>{b.aufloesung}</p>
        <QuelleZeile q={b.quelle} />
      </div>
    </div>
  );
}

/** Zeitreise: Stationen nacheinander aufdecken, an manchen erst raten. */
function Zeitleiste({ z }: { z: NonNullable<Props['zeitleiste']> }) {
  const [offen, setOffen] = useState(1);
  const [antwort, setAntwort] = useState<Record<number, number>>({});
  const sichtbar = z.stationen.slice(0, offen);
  const letzte = z.stationen[offen - 1]!;
  const wartet = !!letzte.raten && antwort[offen - 1] === undefined;
  return (
    <div class="flex flex-col gap-3 flex-1">
      <Gross>{z.frage}</Gross>
      <ol class="grid gap-3 border-l-2 border-white/40 pl-4">
        {sichtbar.map((st, i) => {
          const a = antwort[i];
          const zeigen = !st.raten || a !== undefined;
          return (
            <li key={st.jahr + st.titel} class="relative">
              <span class="absolute -left-[1.4rem] top-1 size-3 rounded-full bg-white" aria-hidden="true" />
              <p class="text-sm font-bold opacity-80">{st.jahr}</p>
              {st.raten && (i === offen - 1 || a === undefined) && (
                <div class="mt-1">
                  <p class="font-semibold">{st.raten.frage}</p>
                  <div class="mt-2 grid gap-1.5">
                    {st.raten.optionen.map((o, oi) => (
                      <button key={o} type="button" disabled={a !== undefined} onClick={() => setAntwort({ ...antwort, [i]: oi })}
                        class="rounded-lg px-3 py-2 text-left text-sm font-semibold"
                        style={a === undefined ? { background: '#fff', color: '#0b0c0c' } : oi === st.raten!.richtig ? { background: 'var(--richtig)', color: '#fff' } : a === oi ? { background: 'var(--falsch)', color: '#fff' } : { background: 'rgba(255,255,255,0.15)', color: '#fff' }}>
                        {a !== undefined && oi === st.raten!.richtig ? '✓ ' : a === oi ? '✗ ' : ''}{o}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {zeigen && (
                <div class="mt-1">
                  <p class="font-bold leading-snug">{st.titel}</p>
                  {i === offen - 1 && (
                    <>
                      <p class="text-[0.95rem] opacity-90">{st.text}</p>
                      <QuelleZeile q={st.quelle} />
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {offen < z.stationen.length && (
        <button type="button" class="mt-auto rounded-xl bg-white text-[#0b0c0c] font-bold py-3 disabled:opacity-50" disabled={wartet} onClick={() => setOffen(offen + 1)}>
          {wartet ? 'Erst raten' : `Weiter: ${z.stationen[offen]!.jahr}`}
        </button>
      )}
    </div>
  );
}

/** Ländervergleich: erst raten, ob Deutschland oben, in der Mitte oder unten liegt. */
function Vergleich({ v }: { v: NonNullable<Props['vergleich']> }) {
  const [ki, setKi] = useState(0);
  const [tipps, setTipps] = useState<Record<number, number>>({});
  const k = v.kennzahlen[ki]!;
  const sortiert = [...k.werte].sort((a, b) => b.wert - a.wert);
  const rang = sortiert.findIndex((w) => w.land === v.fokus);
  const drittel = rang < sortiert.length / 3 ? 0 : rang < (2 * sortiert.length) / 3 ? 1 : 2;
  const tipp = tipps[ki];
  const max = Math.max(...k.werte.map((w) => w.wert));
  const lage = ['bei den höchsten Werten', 'in der Mitte', 'bei den niedrigsten Werten'];
  const besserAls = k.besser === 'hoch' ? sortiert.length - 1 - rang : k.besser === 'niedrig' ? rang : null;
  return (
    <div class="flex flex-col gap-3 flex-1">
      <Gross>{v.frage}</Gross>
      <div class="flex flex-wrap gap-2" role="group" aria-label="Kennzahl">
        {v.kennzahlen.map((kz, i) => (
          <button key={kz.name} type="button" aria-pressed={ki === i} onClick={() => setKi(i)} class="rounded-full px-3 py-1.5 text-sm font-semibold"
            style={ki === i ? { background: '#fff', color: '#0b0c0c' } : { background: 'rgba(255,255,255,0.18)' }}>
            {tipps[i] !== undefined ? '✓ ' : ''}{kz.name}
          </button>
        ))}
      </div>
      {tipp === undefined ? (
        <div class="grid gap-2">
          <p class="font-semibold">{k.name}{k.einheit ? ` (${k.einheit})` : ''}: Wo liegt {v.fokus} unter {k.werte.length} Ländern?</p>
          {lage.map((l, i) => (
            <Weiss key={l} onClick={() => setTipps({ ...tipps, [ki]: i })}>{l[0]!.toUpperCase() + l.slice(1)}</Weiss>
          ))}
        </div>
      ) : (
        <>
          <p class="font-bold">
            {tipp === drittel ? '✓ Richtig eingeschätzt.' : `✗ ${v.fokus} liegt eher ${lage[drittel]}.`}
            {besserAls !== null && ` ${k.werte.length - 1 - besserAls} von ${k.werte.length - 1} Ländern schneiden besser ab.`}
          </p>
          <div class="rounded-xl bg-white text-[#0b0c0c] p-3 grid gap-1.5">
            {sortiert.map((w) => (
              <div key={w.land} class="grid grid-cols-[7rem_1fr] items-center gap-2 text-sm">
                <span class={w.land === v.fokus ? 'font-bold' : ''}>{w.land}</span>
                <span class="flex items-center gap-2">
                  <span class="h-3 rounded-full" style={{ width: `${(w.wert / max) * 75}%`, background: w.land === v.fokus ? '#a21caf' : '#9ca3af' }} />
                  <span class="tabular-nums whitespace-nowrap">{fmt.format(w.wert)}</span>
                </span>
              </div>
            ))}
          </div>
          <div class="mt-auto rounded-xl bg-white/15 p-4">
            <p>{k.text}</p>
            <QuelleZeile q={k.quelle} />
          </div>
        </>
      )}
    </div>
  );
}
