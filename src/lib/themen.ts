/** Die Themen von Klartext. Jeder Bereich (bereiche.yaml) gehört zu genau einem Thema. */
export const THEMEN = [
  { id: 'gesundheit', titel: 'Gesundheit', kurz: 'Wer zahlt fürs Gesundheitssystem, und warum wird es teurer?' },
  { id: 'wohnen', titel: 'Wohnen', kurz: 'Wo Wohnungen fehlen, wer wo wohnt, und was helfen könnte.' },
] as const;

export type ThemaId = (typeof THEMEN)[number]['id'];
export const THEMA_IDS = THEMEN.map((t) => t.id) as [ThemaId, ...ThemaId[]];
export const thema = (id: string) => THEMEN.find((t) => t.id === id) ?? THEMEN[0];

/** Stellschrauben im Thema Wohnen, die noch keine Runde haben (erscheinen im Schaltpult als „In Arbeit“). */
export const SCHRAUBEN_GEPLANT = [
  { name: 'Mehr bauen', kurz: 'Bauland, Vorschriften, Kosten: Was bremst, was hilft?' },
  { name: 'Eigentum fördern', kurz: 'Kaufen erleichtern, etwa über die Grunderwerbsteuer.' },
  { name: 'Mieter bezuschussen', kurz: 'Wohngeld: Wem hilft der Zuschuss am Ende?' },
];
