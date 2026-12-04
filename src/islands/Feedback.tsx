/**
 * Schnelles Feedback nach den Runden. Drei Fragen mit je einem Tipp, ein freies Feld.
 * Es gibt (noch) keinen Server: Die Antworten bleiben auf diesem Gerät. Für Tests im Gespräch reicht das,
 * weil man dem Gegenüber über die Schulter schaut.
 */
import { useState } from 'preact/hooks';
import { allesLoeschen } from '../lib/antworten';

const KEY = 'klartext:feedback:v1';

type Frage = { id: string; frage: string; farbe: string; text: string; antworten: string[] };
const FRAGEN: Frage[] = [
  { id: 'gefallen', frage: 'Wie hat es dir gefallen?', farbe: 'var(--spiel-1)', text: '#fff', antworten: ['Gar nicht', 'Geht so', 'Gut', 'Sehr gut'] },
  { id: 'gelernt', frage: 'Hast du etwas gelernt?', farbe: 'var(--spiel-3)', text: '#fff', antworten: ['Nein', 'Ein bisschen', 'Ja, viel'] },
  { id: 'empfehlen', frage: 'Würdest du es weiterempfehlen?', farbe: 'var(--spiel-4)', text: '#fff', antworten: ['Nein', 'Vielleicht', 'Ja'] },
];

type Eintrag = { zeit: number; antworten: Record<string, string>; text: string };

function lese(): Eintrag[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

function speichere(e: Eintrag) {
  try {
    const alle: Eintrag[] = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    const i = alle.findIndex((x) => x.zeit === e.zeit);
    if (i >= 0) alle[i] = e;
    else alle.push(e);
    localStorage.setItem(KEY, JSON.stringify(alle));
  } catch {
    /* privater Modus: dann eben nicht */
  }
}

export default function Feedback() {
  const [eintrag, setEintrag] = useState<Eintrag>(() => ({ zeit: Date.now(), antworten: {}, text: '' }));
  const [fertig, setFertig] = useState(false);

  const setze = (aenderung: Partial<Eintrag>) => {
    const neu = { ...eintrag, ...aenderung, antworten: { ...eintrag.antworten, ...(aenderung.antworten ?? {}) } };
    setEintrag(neu);
    speichere(neu);
  };
  const alleBeantwortet = FRAGEN.every((f) => eintrag.antworten[f.id]);

  if (fertig) {
    return (
      <div class="karte rounded-[20px] p-6 text-center" style={{ background: 'var(--richtig)', color: '#fff' }}>
        <p class="text-5xl" aria-hidden="true">✓</p>
        <h2 class="mt-3 text-[1.6rem] font-bold leading-tight">Danke!</h2>
        <p class="mt-2 opacity-90">Das hilft sehr. Erzähl gern auch direkt, was dir aufgefallen ist.</p>
        <ul class="mt-5 text-left bg-white/15 rounded-xl px-4 py-3 text-[0.95rem] space-y-1">
          {FRAGEN.map((f) => (
            <li key={f.id}>
              {f.frage} <strong>{eintrag.antworten[f.id]}</strong>
            </li>
          ))}
          {eintrag.text && <li class="pt-1 italic">„{eintrag.text}“</li>}
        </ul>
        {/* Für Tests mit dem eigenen Handy: Spielstand löschen, Rückmeldungen behalten */}
        <button
          type="button"
          class="mt-6 w-full rounded-xl bg-white text-[#0b0c0c] font-bold px-5 py-3.5"
          onClick={() => {
            allesLoeschen();
            location.href = '/';
          }}
        >
          Nächste Person: alles zurücksetzen
        </button>
        <p class="mt-2 text-xs opacity-85">Löscht Antworten und Runden auf diesem Gerät. Die Rückmeldungen bleiben.</p>
        <Alle />
      </div>
    );
  }

  return (
    <div class="flex flex-col gap-3">
      {FRAGEN.map((f) => (
        <section key={f.id} class="rounded-[20px] p-5" style={{ background: f.farbe, color: f.text }} aria-labelledby={`fb-${f.id}`}>
          <h2 id={`fb-${f.id}`} class="text-[1.3rem] font-bold leading-tight">
            {f.frage}
          </h2>
          <div class="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${f.antworten.length > 3 ? 2 : f.antworten.length}, minmax(0, 1fr))` }} role="group" aria-labelledby={`fb-${f.id}`}>
            {f.antworten.map((a) => {
              const an = eintrag.antworten[f.id] === a;
              return (
                <button
                  key={a}
                  type="button"
                  aria-pressed={an}
                  onClick={() => setze({ antworten: { [f.id]: a } })}
                  class="rounded-xl px-2 py-3 font-semibold leading-tight"
                  style={an ? { background: '#fff', color: '#0b0c0c', outline: '3px solid #fff', outlineOffset: '2px' } : { background: 'rgba(255,255,255,0.18)', color: '#fff' }}
                >
                  {an && '✓ '}
                  {a}
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <section class="rounded-[20px] p-5 bg-surface-2" aria-labelledby="fb-text">
        <h2 id="fb-text" class="text-[1.15rem] font-bold leading-tight">
          Was hat gestört oder gefehlt? <span class="font-normal text-muted">(freiwillig)</span>
        </h2>
        <textarea
          class="mt-3 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-base"
          rows={3}
          value={eintrag.text}
          onInput={(e) => setze({ text: (e.target as HTMLTextAreaElement).value })}
          aria-labelledby="fb-text"
        />
      </section>

      <button type="button" class="btn btn-primary w-full mt-1 disabled:opacity-40" disabled={!alleBeantwortet} onClick={() => setFertig(true)}>
        {alleBeantwortet ? 'Fertig' : 'Erst die drei Fragen antippen'}
      </button>
      <p class="text-xs text-muted text-center">Deine Antworten bleiben auf diesem Gerät. Es gibt keinen Server, der sie sammelt.</p>
    </div>
  );
}

/** Alle Rückmeldungen, die auf diesem Gerät abgegeben wurden (für den, der die Tests macht). */
function Alle() {
  const alle = lese().filter((e) => Object.keys(e.antworten).length > 0).reverse();
  if (alle.length < 2) return null;
  const zeit = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  return (
    <details class="mt-5 text-left bg-white/15 rounded-xl px-4 py-3 text-[0.9rem]">
      <summary class="cursor-pointer font-semibold">Alle Rückmeldungen auf diesem Gerät ({alle.length})</summary>
      <ul class="mt-3 space-y-3">
        {alle.map((e) => (
          <li key={e.zeit} class="border-t border-white/25 pt-2">
            <span class="opacity-80">{zeit.format(e.zeit)}:</span> {FRAGEN.map((f) => e.antworten[f.id] ?? '–').join(' · ')}
            {e.text && <span class="block italic">„{e.text}“</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}
