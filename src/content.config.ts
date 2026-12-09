/**
 * Inhaltsschema von Klartext.
 *
 * Das Schema ist bewusst streng: Jede Tatsachenbehauptung braucht eine Quelle,
 * jede Position braucht einen Absender. Verstöße lassen den Build scheitern.
 * Querverweise (Quellen-IDs, verknüpfte Fragen, Spannungen) werden zusätzlich
 * in src/lib/content.ts geprüft.
 */
import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';
import { PARTEIEN } from './lib/parteien';
import { THEMA_IDS } from './lib/themen';

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'nur a-z, 0-9 und Bindestriche');

/** Art einer Aussage – wird überall als Badge angezeigt. */
export const aussageTypen = ['fakt', 'schaetzung', 'wertung', 'position'] as const;

const quelle = z.object({
  id: slug,
  titel: z.string(),
  herausgeber: z.string(),
  jahr: z.number().int().min(1800).max(2100),
  url: z.url().optional(),
  art: z.enum(['amtlich', 'wissenschaft', 'gutachten', 'verband', 'partei', 'gesetz', 'presse', 'international']),
});

/**
 * Eine einzelne Aussage. Text ist Inline-Markdown.
 * - fakt / schaetzung: mindestens eine Quelle
 * - position: `wer` ist Pflicht (z. B. „Deutsche Krankenhausgesellschaft“)
 */
const aussage = z
  .object({
    typ: z.enum(aussageTypen),
    text: z.string().min(1),
    quellen: z.array(slug).default([]),
    wer: z.string().optional(),
    unsicherheit: z.string().optional(),
    // Exakte Zahlen zum Aufklappen. `text` bleibt verständlich und gerundet.
    genau: z.string().optional(),
  })
  .superRefine((a, ctx) => {
    if ((a.typ === 'fakt' || a.typ === 'schaetzung') && a.quellen.length === 0) {
      ctx.addIssue({ code: 'custom', message: `Aussage vom Typ „${a.typ}“ braucht eine Quelle: ${a.text.slice(0, 80)}` });
    }
    if (a.typ === 'position' && !a.wer) {
      ctx.addIssue({ code: 'custom', message: `Position braucht „wer“: ${a.text.slice(0, 80)}` });
    }
  });

const videoSchema = z.object({
  titel: z.string(),
  absender: z.string(),
  dauer: z.string(), // z. B. „8 Min.“
  jahr: z.number().int().optional(), // nur, wenn sicher bekannt
  url: z.url(),
  youtube_id: z.string().regex(/^[A-Za-z0-9_-]{11}$/).optional(), // dann per Klick einbettbar
});

const kennzahl = z.object({
  label: z.string(),
  wert: z.string(), // als Text, damit „ca. 1.870“ oder „7,8 je 1.000 EW“ möglich ist
  stand: z.string(), // z. B. „2023“
  quelle: slug,
  hinweis: z.string().optional(),
});

const diagramm = z.object({
  titel: z.string(),
  einheit: z.string(),
  stand: z.string(),
  quelle: slug,
  hinweis: z.string().optional(),
  werte: z.array(z.object({ label: z.string(), wert: z.number(), hervorheben: z.boolean().default(false) })).min(2),
});

const option = z.object({
  id: slug,
  titel: z.string(), // 2–5 Wörter
  kurz: z.string(), // ein Satz, Ebene 0
  pro: z.array(aussage).min(1),
  contra: z.array(aussage).min(1),
  // Kurzfassung (Stufe „Verstehen“): je eine Zeile dafür und dagegen, höchstens ~12 Wörter
  kurz_pro: z.string().max(120).optional(),
  kurz_contra: z.string().max(120).optional(),
  gewinnt: z.array(z.string()).default([]), // Wer/was profitiert (Stichworte)
  kostet: z.array(z.string()).default([]), // Wer/was trägt die Last (Stichworte)
});

const fragen = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/fragen' }),
  schema: z.object({
    bereich: slug,
    reihenfolge: z.number().int(),
    status: z.enum(['entwurf', 'geprueft']),
    stand: z.string(), // Datum der letzten inhaltlichen Prüfung, YYYY-MM-DD
    titel: z.string(), // Überschrift, neutral formuliert
    frage: z.string(), // Ebene 0: die Entscheidungsfrage
    // Kurzfassung nach Zeitbudget. Ist `kurz_erklaert` gesetzt, zeigt die Seite drei Stufen:
    // Kurz erklärt (30 Sekunden) → Verstehen (10 Minuten) → Genau wissen (alles Übrige).
    kurzfrage: z.string().max(90).optional(), // höchstens ~12 Wörter
    kurz_erklaert: z.array(aussage).min(1).max(3).optional(),
    // Erklärvideo für „Verstehen“ (3–15 Minuten), vorher redaktionell freigegeben
    video: videoSchema.optional(),
    // Längere Videos für „Genau wissen“
    videos_tief: z.array(videoSchema).default([]),
    // Spielbare Runde (Kartenstapel). Ist sie gesetzt, zeigt die Fragenseite die Runde;
    // die langen Inhalte stehen dann auf /genau/. Siehe Leitfaden „Spielkarten“.
    runde: z
      .object({
        schaetzen: z
          .array(
            z.object({
              frage: z.string().max(110),
              einheit: z.string(), // z. B. „Mio. Menschen“
              min: z.number(),
              max: z.number(),
              schritt: z.number().positive(),
              antwort: z.number(),
              aufloesung: z.string().max(220), // ein, zwei Sätze nach dem Schätzen
              quelle: slug,
            }),
          )
          .default([]),
        stimmt_das: z
          .array(
            z.object({
              aussage: z.string().max(140),
              stimmt: z.boolean(),
              erklaerung: z.string().max(220),
              quelle: slug,
            }),
          )
          .default([]),
        schnipsel: z
          .array(
            z.object({
              datei: z.string(), // unter public/schnipsel/
              untertitel: z.string().optional(), // .vtt unter public/schnipsel/
              titel: z.string().max(90), // worum es in dem Ausschnitt geht
              absender: z.string(),
              original_url: z.url(),
              original_titel: z.string(),
            }),
          )
          .default([]),
        // Textkarten: das Grundmodell (Einstieg), die Idee einer Stellschraube, ihr Haken
        texte: z
          .array(
            z.object({
              rolle: z.enum(['modell', 'idee', 'haken']),
              titel: z.string().max(90),
              text: z.string().max(440),
              quelle: slug.optional(),
            }),
          )
          .default([]),
        // „Dreh selbst“: Stufen einer Stellschraube mit ihren belegten Wirkungen.
        // Werte von -2 (deutlich schlechter) bis +2 (deutlich besser) gegenüber heute; null = umstritten/nicht belegt.
        regler: z
          .object({
            frage: z.string().max(110),
            // Namen der vier Anzeigen (Reihenfolge: bestand, suchende, vermieter, staat)
            namen: z.array(z.string().max(24)).length(4).default(['Mieter mit Vertrag', 'Suchende', 'Vermieter', 'Staatskasse']),
            start: z.number().int().min(0), // Index der Stufe „wie heute“
            stufen: z
              .array(
                z.object({
                  label: z.string().max(50),
                  text: z.string().max(300),
                  bestand: z.number().int().min(-2).max(2).nullable(), // Mieter mit Vertrag
                  suchende: z.number().int().min(-2).max(2).nullable(),
                  vermieter: z.number().int().min(-2).max(2).nullable(),
                  staat: z.number().int().min(-2).max(2).nullable(), // Staatskasse
                  tempo: z.string().max(40), // „sofort“, „nach Jahren“
                  quelle: slug,
                }),
              )
              .min(2)
              .max(5),
          })
          .optional(),
        // Kostenrechner Neubau: Herstellkosten zusammenstellen und sehen, welche Kaltmiete nötig ist (vereinfachtes Modell)
        kostenrechner: z
          .object({
            frage: z.string().max(110),
            grundstueck: z.object({
              min: z.number(), max: z.number(), start: z.number(), schritt: z.number().positive(),
              marken: z.array(z.object({ label: z.string(), wert: z.number() })).default([]),
            }),
            bauwerk: z.number().positive(), // €/m² Wohnfläche
            nebenkosten: z.number().nonnegative(), // übrige Kosten €/m² Wohnfläche
            bausteine: z.array(
              z.object({
                label: z.string().max(60),
                euro: z.number().optional(), // Ersparnis in €/m² Wohnfläche
                prozent_bauwerk: z.number().optional(), // Ersparnis in % des Bauwerks
                hinweis: z.string().max(140),
              }),
            ),
            zins: z.object({ min: z.number(), max: z.number(), start: z.number(), schritt: z.number().positive() }),
            aufschlag: z.number().nonnegative(), // Prozent pro Jahr zusätzlich zum Zins (Abnutzung, Tilgung)
            vergleich: z.array(z.object({ label: z.string().max(50), wert: z.number() })).default([]),
            aufloesung: z.string().max(320),
            quelle: slug,
          })
          .optional(),
        // Eigentum verkleinern: alte Wohnung verkaufen, kleinere kaufen, alle Nebenkosten einzeln
        verkleinern: z
          .object({
            frage: z.string().max(120),
            flaeche_alt: z.number().positive(),
            flaeche_neu: z.number().positive(),
            preis: z.object({ min: z.number(), max: z.number(), start: z.number(), schritt: z.number().positive(), hinweis: z.string() }),
            modelle: z
              .array(
                z.object({
                  name: z.string().max(40),
                  posten: z.array(z.object({ label: z.string().max(40), kauf: z.number(), verkauf: z.number() })),
                  quelle: slug,
                }),
              )
              .min(1),
            aufloesung: z.string().max(320),
          })
          .optional(),
        // „Wenn Deutschland 100 Menschen wäre“: erst eine Gruppe schätzen, dann das Bild aus 100 Menschen
        hundert: z
          .object({
            frage: z.string().max(110),
            schaetz_gruppen: z.array(z.number().int().min(0)), // Indizes der Gruppen, deren Summe geschätzt wird
            gruppen: z
              .array(z.object({ label: z.string().max(40), anzahl: z.number().int().min(0), text: z.string().max(160) }))
              .min(2)
              .max(6),
            aufloesung: z.string().max(300),
            quelle: slug,
          })
          .optional(),
        // Beitragsrechner: Was zahlt man selbst, gesetzlich und privat, je nach Lage?
        beitrag: z
          .object({
            satz: z.number(), // allgemeiner Beitragssatz plus durchschnittlicher Zusatzbeitrag, in %
            satz_ermaessigt: z.number(), // ermäßigter Satz (ohne Krankengeld) plus Zusatzbeitrag, z. B. für Beamte
            bbg: z.number(), // Beitragsbemessungsgrenze €/Monat
            pflichtgrenze: z.number(), // Versicherungspflichtgrenze €/Monat
            mindest_selbststaendig: z.number(), // Mindestbeitrag freiwillig versicherter Selbstständiger €/Monat
            pkv_schnitt: z.number(), // Durchschnittsbeitrag PKV ohne Beihilfe €/Monat
            personen: z
              .array(
                z.object({
                  name: z.string().max(40),
                  status: z.enum(['angestellt', 'beamter', 'selbststaendig', 'rente']),
                  einkommen: z.number(),
                  kinder: z.number().int().min(0),
                  text: z.string().max(140),
                }),
              )
              .min(2),
            aufloesung: z.string().max(320),
            quelle: slug,
          })
          .optional(),
        // Zeitleiste: Stationen, an manchen erst raten, was passierte
        zeitleiste: z
          .object({
            frage: z.string().max(110),
            stationen: z
              .array(
                z.object({
                  jahr: z.string().max(12),
                  titel: z.string().max(80),
                  text: z.string().max(260),
                  raten: z.object({ frage: z.string().max(120), optionen: z.array(z.string().max(60)).min(2).max(3), richtig: z.number().int().min(0) }).optional(),
                  quelle: slug,
                }),
              )
              .min(3)
              .max(14),
          })
          .optional(),
        // Ländervergleich: erst raten, wo Deutschland steht, dann die Werte
        vergleich: z
          .object({
            frage: z.string().max(110),
            fokus: z.string(), // z. B. „Deutschland“
            kennzahlen: z
              .array(
                z.object({
                  name: z.string().max(50),
                  einheit: z.string().max(30),
                  besser: z.enum(['hoch', 'niedrig', 'neutral']),
                  werte: z.array(z.object({ land: z.string().max(30), wert: z.number() })).min(3),
                  text: z.string().max(240),
                  quelle: slug,
                }),
              )
              .min(1)
              .max(5),
          })
          .optional(),
        // Gedankenexperiment: Was passiert, wenn …? Oft mit Erfahrungen anderer Länder.
        // `richtig` ist der Index der Antwort, die die Belege stützen, oder null, wenn es umstritten ist.
        vorhersagen: z
          .array(
            z.object({
              land: z.string().optional(), // z. B. „Schweden“
              frage: z.string().max(160),
              optionen: z.array(z.string().max(70)).min(2).max(4),
              richtig: z.number().int().min(0).nullable(),
              aufloesung: z.string().max(300),
              quelle: slug,
            }),
          )
          .default([]),
        // Umzugsrechner: alte Wohnung mit altem Mietvertrag gegen eine kleinere zum heutigen Preis
        umzug: z
          .object({
            person: z.string(), // „Frau K., 74“
            text: z.string().max(140), // „wohnt seit 1995 allein auf 90 m² in Berlin.“
            alt_flaeche: z.number().positive(),
            alt_miete_qm: z.number().positive(), // Nettokaltmiete €/m²
            neu_miete_qm: z.number().positive(),
            min_flaeche: z.number().positive(),
            aufloesung: z.string().max(260),
            quelle_alt: slug,
            quelle_neu: slug,
          })
          .optional(),
        // Tauschspiel: Haushalte mit Wohnung und Wunsch. Ziel: alle zufrieden.
        tausch: z
          .object({
            haushalte: z
              .array(
                z.object({
                  id: slug,
                  name: z.string(), // „Frau K., 74“
                  zimmer: z.number().int().positive(),
                  ort: z.string(), // Bezirk
                  will_zimmer_min: z.number().int().positive(),
                  will_zimmer_max: z.number().int().positive(),
                  will_ort: z.string().optional(),
                  grund: z.string().max(80), // warum sie umziehen wollen
                }),
              )
              .min(3)
              .max(4),
            aufloesung: z.string().max(300),
            quelle: slug,
          })
          .optional(),
      })
      .optional(),
    // Schaltpult (Thema Wohnen): Einstieg oder Stellschraube mit Namen für die Übersicht
    // meinung: false = Kapitel zum Verstehen, ohne Bauchgefühl und Entscheidung (dann sind keine Antwortoptionen nötig)
    pult: z.object({ rolle: z.enum(['einstieg', 'schraube', 'kapitel']), name: z.string().max(40), kurz: z.string().max(110), meinung: z.boolean().default(true) }).optional(),
    optionen: z.array(option).max(4).default([]),

    // Ebene 1 – Worum geht's? (in zwei Minuten lesbar)
    erklaerung: z.array(aussage).min(2),
    // Ebene 2 – Wie hängt das zusammen? Mechanismen statt Positionen.
    zusammenhaenge: z
      .object({
        // Kernmechanismus in 2–4 Aussagen
        erklaerung: z.array(aussage).min(1),
        // Wirkungskette in Stufen, z. B. Treiber → Ausgabenblöcke → Folge → Stellschrauben
        kette: z
          .array(
            z.object({
              titel: z.string(),
              punkte: z.array(z.object({ label: z.string(), text: z.string() })).min(1),
            }),
          )
          .min(2)
          .max(5)
          .optional(),
        // Hebel-Rechner: Wie viel bringt welche Maßnahme? Alle Wirkungen belegt.
        rechner: z
          .object({
            titel: z.string(),
            einheit: z.string(), // z. B. „Mrd. € pro Jahr“
            ziel: z.object({ label: z.string(), wert: z.number().positive(), stand: z.string(), quelle: slug, hinweis: z.string().optional() }),
            massnahmen: z
              .array(
                z.object({
                  id: slug,
                  titel: z.string(),
                  option: slug.optional(), // zu welcher Antwortoption die Maßnahme gehört
                  wer_traegt: z.string(), // wer die Last trägt – in einfachen Worten
                  varianten: z
                    .array(z.object({ label: z.string(), wirkung: z.number().nonnegative() }))
                    .min(1),
                  typ: z.enum(['fakt', 'schaetzung']),
                  quelle: slug,
                  hinweis: z.string().optional(),
                }),
              )
              .min(2),
          })
          .optional(),
      })
      .optional(),
    // Ebene 3 – Zielkonflikte über alle Optionen hinweg
    zielkonflikte: z.array(aussage).min(1),
    // Ebene 4 – Fakten & Daten
    daten: z
      .object({
        kennzahlen: z.array(kennzahl).default([]),
        diagramme: z.array(diagramm).default([]),
        aussagen: z.array(aussage).default([]),
      })
      .optional(),
    // Ebene 5 – Geschichte: Was wurde schon versucht?
    geschichte: z
      .object({
        ereignisse: z.array(
          z.object({ jahr: z.string(), titel: z.string(), text: z.string(), quellen: z.array(slug).min(1) }),
        ),
        bilanz: z.array(aussage).default([]),
      })
      .optional(),
    // Ebene 6 – Andere Länder
    laender: z
      .object({
        beispiele: z.array(
          z.object({
            land: z.string(),
            ansatz: z.string(),
            text: z.string(),
            vergleichbarkeit: z.enum(['hoch', 'mittel', 'gering']),
            vergleichbarkeit_text: z.string(),
            quellen: z.array(slug).min(1),
          }),
        ),
        diagramme: z.array(diagramm).default([]),
        fazit: z.array(aussage).default([]),
      })
      .optional(),

    verknuepft: z.array(z.object({ frage: slug, grund: z.string() })).default([]),
    // Parteipositionen: nur mit Quelle (Wahlprogramm + Seite). Werden erst nach der eigenen Antwort gezeigt.
    parteien: z
      .array(
        z.object({
          partei: z.enum(PARTEIEN),
          option: slug,
          beleg: z.string().min(20), // wörtliches Zitat aus dem Programm
          seite: z.string(), // Seitenzahl im PDF
          quelle: slug,
        }),
      )
      .default([]),
    quellen: z.array(quelle).min(1),
  }),
});

/**
 * Spannungen: Antwortkombinationen, die sich gegenseitig unter Druck setzen.
 * Werden auf „Mein Bild“ angezeigt, wenn alle Antworten zutreffen.
 * Ton: erklärend, nie belehrend – Spannungen sind legitim auflösbar.
 */
const spannungen = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/spannungen' }),
  schema: z.object({
    eintraege: z.array(
      z.object({
        id: slug,
        wenn: z.array(z.object({ frage: slug, option: slug })).min(2),
        titel: z.string(),
        text: z.string(),
        aufloesung: z.string(), // Wie man beides trotzdem zusammen wollen kann
      }),
    ),
  }),
});

const bereiche = defineCollection({
  loader: file('./src/content/bereiche.yaml'),
  schema: z.object({
    thema: z.enum(THEMA_IDS).default('gesundheit'),
    titel: z.string(),
    kurz: z.string(),
    reihenfolge: z.number().int(),
  }),
});

/** Systemkarte: Kennzahlen zum Gesamtsystem. */
const system = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/system' }),
  schema: z.object({
    stand: z.string(),
    status: z.enum(['entwurf', 'geprueft']),
    // Das Wichtigste auf einen Blick: wenige merkbare Aussagen, genaue Zahlen in `genau`
    kernaussagen: z.array(aussage).max(6).default([]),
    // Wohin ein Euro geht – als ein gestapelter Balken
    ausgabenanteile: z
      .object({
        titel: z.string(),
        einheit: z.string(),
        stand: z.string(),
        quelle: slug,
        anteile: z.array(z.object({ label: z.string(), wert: z.number().positive(), text: z.string() })).min(2),
      })
      .optional(),
    // Wer entscheidet – grob in Ebenen
    steuerung: z.array(z.object({ titel: z.string(), text: z.string(), wer: z.string() })).default([]),
    kennzahlen: z.array(kennzahl.extend({ bereich: slug.optional() })),
    geldfluss: z.array(z.object({ von: z.string(), an: z.string(), betrag: z.string(), text: z.string(), quelle: slug })),
    akteure: z.array(z.object({ name: z.string(), rolle: z.string() })),
    quellen: z.array(quelle).min(1),
  }),
});

export const collections = { fragen, spannungen, bereiche, system };
