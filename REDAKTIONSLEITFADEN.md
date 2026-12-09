# Redaktionsleitfaden

Klartext ist eine politisch neutrale Plattform. Sie soll Menschen helfen, sich eine **eigene** Meinung zu bilden und konstruktiv darüber zu sprechen. Sie wirbt für keine Position und keine Partei. Dieser Leitfaden gilt für alle Inhalte, egal ob von Menschen oder mit Hilfe eines Sprachmodells geschrieben.

## 1. Grundsätze

1. **Alle sehen dasselbe.** Inhalte liegen versioniert in diesem Repository. Es gibt keine personalisierten Antworten.
2. **Daten und Meinungen sind sichtbar getrennt.** Jede Aussage hat einen Typ (siehe unten).
3. **Fairness zwischen Optionen.** Jede Option bekommt die stärkste Version ihrer Argumente („steelmanning“), ungefähr gleich viel Platz und die gleiche sprachliche Sorgfalt. Testfrage: *Würde ein überzeugter Anhänger dieser Option sagen, dass sie hier fair dargestellt ist?*
4. **Keine Empfehlung.** Klartext sagt nie, welche Option richtig ist. Auch Formulierungen wie „Experten sind sich einig“ sind nur zulässig, wenn das belegt ist, und dann als Fakt mit Quelle.
5. **Unsicherheit benennen.** Wenn die Datenlage dünn oder umstritten ist, wird das gesagt (`unsicherheit`).
6. **Entwurf bleibt Entwurf.** Neue oder mit Sprachmodellen erstellte Inhalte haben `status: entwurf`, bis ein Mensch sie geprüft hat. Entwürfe werden auf der Seite als solche gekennzeichnet.

## 2. Aussage-Typen

| Typ | Bedeutung | Pflicht |
|---|---|---|
| `fakt` | Überprüfbare Tatsache: Zahl, Gesetzeslage, Ereignis | mindestens eine Quelle |
| `schaetzung` | Prognose, Modellrechnung, Hochrechnung, Studienergebnis mit Spannbreite | mindestens eine Quelle, möglichst `unsicherheit` |
| `wertung` | Argument, das auf einer Abwägung oder einem Wert beruht | keine Quelle nötig, aber sachlich formuliert |
| `position` | Was ein bestimmter Akteur fordert oder behauptet | `wer` (z. B. „GKV-Spitzenverband“), möglichst Quelle |

Argumente (`pro`/`contra`) sind meistens `wertung` oder `position`. Enthält ein Argument eine Zahl, wird diese Zahl als eigener `fakt` belegt oder das Argument selbst wird zur Aussage mit Quelle.

## 3. Quellenhierarchie

Bevorzugt, in dieser Reihenfolge:
1. Amtliche Statistik und Gesetze: Destatis, BMG, Bundesgesetzblatt, gesetze-im-internet.de, Bundestag-Drucksachen
2. Wissenschaftliche Gutachten: Sachverständigenrat Gesundheit & Pflege, Regierungskommission Krankenhaus, IGES, RWI, WIdO, Zi
3. Internationale Organisationen: OECD (Health at a Glance, Health Statistics), WHO, European Observatory on Health Systems and Policies
4. Selbstverwaltung und Verbände (immer als Interessenträger kenntlich): GKV-Spitzenverband, DKG, KBV, PKV-Verband, Deutscher Pflegerat
5. Qualitätsjournalismus nur für Ereignisse, nicht für Zahlen

Jede Quelle braucht `id`, `titel`, `herausgeber`, `jahr`, `art` und möglichst eine `url`. **Nie eine Quelle oder URL erfinden.** Wenn sich eine Zahl nicht belegen lässt, wird sie weggelassen.

## 4. Formulierungsregeln

- Kurze Sätze, Alltagssprache, Fachbegriffe beim ersten Auftreten erklären.
- Neutral benennen: „Bündelung von Leistungen“ statt „Kliniksterben“ oder „Strukturbereinigung“. Wenn Akteure eigene Kampfbegriffe nutzen, als Zitat einer `position` kennzeichnen.
- Optionen sind echte Alternativen, keine Strohmänner. Wo es sinnvoll ist, gibt es eine Mitte oder eine dritte Option.
- `gewinnt` / `kostet`: konkrete Gruppen oder Güter in Stichworten, z. B. „Beitragszahler“, „Patienten auf dem Land“, „Versorgungsqualität bei komplexen Eingriffen“.
- Zahlen mit Stand-Jahr angeben. Deutsche Schreibweise: 1.234,5.

### Sprache: sachlich, genau, unaufgeregt

Klartext soll klingen wie ein gutes Sachbuch oder ein sorgfältiger Zeitungsartikel – nicht wie Werbung und nicht wie ein Chatbot. Maßstab: Ein Deutschlehrer liest den Text und hat nichts anzustreichen.

**Vermeiden – typische Muster maschinell geschriebener Texte:**
- Griffige Werbe-Untertitel, die nichts aussagen („Drei Bilder, die fast jede Debatte erklären.“). Ein Untertitel sagt, was folgt – oder er fällt weg.
- Der Gedankenstrich als Allzweckwerkzeug („X – und Y“, „Am Ende zahlt immer jemand – …“). Höchstens einer pro Absatz, und nur, wo ein Komma, Punkt oder Doppelpunkt schlechter wäre.
- Dreierreihen aus Gewohnheit („schnell, einfach, verständlich“), „nicht nur …, sondern auch …“, rhetorische Fragen, Pathos („entscheidend“, „zentral“, „Kernfrage“, „Spannungsfeld“, „im Fokus“).
- Doppelpunkt-Sätze mit Pointe („Die Antwort: …“), Sätze, die mit „Denn“ oder „Und“ beginnen, um Spannung zu erzeugen.
- Übertriebener Fettdruck. Fett nur für den einen Begriff, um den es in der Aussage geht – oder gar nicht.
- Anglizismen und Denglisch, wo es ein gängiges deutsches Wort gibt.
- Füllwörter und Weichmacher („durchaus“, „letztlich“, „im Grunde“, „quasi“, „ein Stück weit“).

**Stattdessen:**
- Vollständige, grammatisch saubere Sätze; Subjekt und Verb nah beieinander; ein Gedanke pro Satz.
- Konkrete Verben statt Substantivketten („Die Kassen zahlen weniger“ statt „Es kommt zu einer Reduktion der Ausgaben seitens der Kassen“).
- Korrekte Zeichensetzung (Kommas vor Nebensätzen und erweiterten Infinitiven), deutsche Anführungszeichen „…“, Gedankenstrich „–“ mit Leerzeichen, Bindestrich ohne.
- Positionen in indirekter Rede stehen im Konjunktiv I („Der Verband sagt, die Reform gehe zu weit“); Konjunktiv II nur, wo Konjunktiv I und Indikativ gleich lauten („…, die Kliniken hätten zu wenig Geld“).
- Einheitliche Anrede: Die Oberfläche duzt; Sachtexte sprechen niemanden an.
- Gleiche Dinge gleich benennen (nicht abwechselnd „Kassen“, „Krankenversicherungen“, „GKV“ ohne Grund).

### Gestaltung und Farbe

- Grundsatz: schwarz auf weiß. Es gibt keine Akzentfarbe, weil in Deutschland fast jede Farbe parteipolitisch belegt ist.
- Farbe nur mit Funktion, etwa für die vier Aussage-Typen oder, wo es einmal richtig und falsch gibt, Grün und Rot.
- Farbe ist nie das einzige Merkmal: Immer kommt eine Form, ein Symbol oder ein Wort dazu, damit die Seite auch bei Farbenblindheit funktioniert.
- Keine Parteifarben als Schmuck, auch nicht in Diagrammen.

## 5. Die Zwiebel – Ebenen einer Frage

0. **Frage** + Optionen in je einem Satz
1. **Worum geht’s?** 3–6 Aussagen, in zwei Minuten lesbar (Regeln unten)
2. **Wie hängt das zusammen?** Die Mechanismen hinter dem Streit: Ursachen, Wirkungen, Größenordnungen. Optional mit Wirkungskette (`kette`) und Hebel-Rechner (`rechner`)
3. **Argumente & Zielkonflikte**: pro/contra je Option, dazu Zielkonflikte über alle Optionen
4. **Fakten & Daten**: Kennzahlen, Diagramme
5. **Geschichte**: Was wurde schon versucht, was kam heraus?
6. **Andere Länder**: Ansatz, Ergebnis und **Vergleichbarkeit** (warum übertragbar oder nicht)
7. **Quellen**: wird automatisch aus allen Belegen erzeugt

Ebenen 2 und 4–6 sind optional, solange ein Bereich noch im Aufbau ist.

### Kurzfassung nach Zeitbudget

Viele Menschen wollen eine Frage beantworten, nicht einen Artikel lesen. Deshalb bekommt jede Frage eine Kurzfassung, die vor allem anderen steht. Die Seite zeigt dann drei Stufen: **Kurz erklärt** (30 Sekunden), **Verstehen** (10 Minuten) und **Genau wissen** (alle übrigen Ebenen).

- `kurzfrage`: höchstens 12 Wörter, Alltagssprache („Die Krankenkassen haben zu wenig Geld. Was soll passieren?“).
- Antwort-`titel`: 2–4 Wörter, ohne Fachbegriffe („Mehr Steuergeld“ statt „Mehr Steuermittel“).
- `kurz_erklaert`: höchstens drei Sätze, je höchstens 25 Wörter, mit Quelle. Lieber ungenau und verständlich als vollständig; die genaue Fassung steht eine Stufe tiefer.
- `kurz_pro` / `kurz_contra` je Antwort: eine Zeile, höchstens 12 Wörter, gleich sorgfältig für alle Antworten.
- `video`: höchstens ein Erklärvideo (3–15 Minuten) für „Verstehen“, längere Videos in `videos_tief` für „Genau wissen“. Nur nach redaktioneller Freigabe.
- Videos müssen **erklären, nicht beschreiben**: Sie zeigen, *warum* etwas passiert, welche Mechanismen wirken und welche Möglichkeiten es gibt. Nachrichtenbeiträge, die nur melden, *dass* etwas passiert („Krankenkassen werden teurer“), und Verbraucherbeiträge („So sparst du beim Kassenwechsel“) sind ungeeignet, weil sie nichts erklären, was die Leser nicht schon wissen. Bevorzugt sachliche Erklärformate (öffentlich-rechtliche Angebote, Bundeszentrale für politische Bildung). Politikerinnen und Politiker nur im Paket, etwa je Fraktion eine Rede aus derselben Bundestagsdebatte. YouTube-Videos werden erst nach einem Klick geladen.

### Ebene 1: Verstehen statt merken

Ebene 1 soll ein **mentales Modell** vermitteln, keinen Datensatz. Niemand merkt sich beim Lesen fünf Zahlen, aber jeder merkt sich „etwa jeder dritte Euro geht ins Krankenhaus“.

- Höchstens **eine** Zahl pro Aussage, gerundet und möglichst als Verhältnis oder Vergleich: „jeder dritte“, „doppelt so viele wie in Frankreich“, „seit 20 Jahren steigend“.
- Exakte Zahlen, Jahresangaben und Spannbreiten gehören in das Feld `genau`. Sie werden auf Wunsch aufgeklappt. Die Quelle bleibt an der Aussage.
- Erkläre **warum**, nicht nur **was**: Jede Aussage sollte einen Zusammenhang sichtbar machen („Weil die Beiträge an den Löhnen hängen, …“).
- Positionen von Akteuren gehören nicht in Ebene 1, sondern in Ebene 3.

### Ebene 2: Mechanismen statt Phrasen

Talkshow-Argumente („die Lohnnebenkosten belasten die Wirtschaft“) sind Positionen. Ebene 2 erklärt, **was tatsächlich passiert**: Welche Treiber wirken, wie groß sie sind, welche Stellschraube wie viel bewegt und wer die Last trägt. Über die Arithmetik soll man sich einigen können, auch wenn man die Werte unterschiedlich gewichtet.

- `kette`: 2–5 Stufen, z. B. *Treiber → Wohin das Geld geht → Folge → Stellschrauben*. Kurze Stichworte, je ein Satz Erklärung.
- `rechner`: nur, wenn sich die Hebel in einer gemeinsamen Einheit vergleichen lassen (z. B. Mrd. € pro Jahr). Jede Wirkung braucht eine Quelle; Schätzungen sind als solche markiert. `wer_traegt` sagt in einfachen Worten, wer bezahlt.

## 6. Parteipositionen

Berücksichtigt werden die Parteien im aktuellen Bundestag (derzeit AfD, CDU/CSU, Die Linke, Grüne, SPD), in alphabetischer Reihenfolge. Grundlage ist das Wahlprogramm zur letzten Bundestagswahl. Zuordnungen nur mit wörtlichem Beleg aus dem Wahl- oder Grundsatzprogramm im Feld `beleg` und der Seitenzahl im Feld `seite`. Alle Parteien werden mit demselben Maßstab geprüft. Übertragen werden die Zuordnungen mit `npm run merge:parteien <ordner>`. Eine Partei wird nur dann einer Option zugeordnet, wenn das Programm eindeutig ist. Sonst lieber weglassen. Parteipositionen werden Nutzerinnen und Nutzern erst nach ihrer eigenen Antwort gezeigt.

## 7. Spannungen

Spannungen beschreiben Antwortkombinationen, die sich gegenseitig unter Druck setzen (z. B. mehr Leistungen *und* niedrigere Beiträge). Sie sind **keine** Widersprüche, die man jemandem vorhält. Jede Spannung erklärt in `aufloesung`, wie man beides trotzdem zusammen wollen kann.

## 8. Beispiel (gekürzt)

```yaml
bereich: krankenhaeuser
reihenfolge: 1
status: entwurf
stand: "2026-11-25"
titel: Wo sollen Operationen stattfinden?
frage: Sollen komplizierte Eingriffe auf weniger, spezialisierte Kliniken konzentriert werden?
optionen:
  - id: konzentrieren
    titel: Stärker konzentrieren
    kurz: Komplexe Eingriffe nur noch in Kliniken mit viel Erfahrung und Ausstattung.
    pro:
      - typ: wertung
        text: Wer einen Eingriff häufig macht, macht ihn im Schnitt besser.
    contra:
      - typ: wertung
        text: Längere Anfahrtswege belasten Patienten und Angehörige.
    gewinnt: [Behandlungsqualität bei komplexen Eingriffen]
    kostet: [Wohnortnähe]
  - id: ...
erklaerung:
  - typ: fakt
    text: In Deutschland gibt es rund … Krankenhäuser.
    quellen: [destatis-krankenhaeuser-2023]
zielkonflikte:
  - typ: wertung
    text: Qualität durch Spezialisierung steht gegen Erreichbarkeit.
quellen:
  - id: destatis-krankenhaeuser-2023
    titel: Grunddaten der Krankenhäuser 2023
    herausgeber: Statistisches Bundesamt
    jahr: 2024
    url: https://www.destatis.de/...
    art: amtlich
```

Das vollständige Schema steht in `src/content.config.ts`.

## 9. Spielkarten (Runden)

Eine Runde zeigt nur eine Auswahl. Diese Auswahl darf nicht kippen, auch wenn jede einzelne Karte stimmt.

- **Ausgewogen auswählen.** Bei „Stimmt das?“ stützen gleich viele Karten die eine wie die andere Seite der Frage. Mindestens eine Karte zeigt, warum die naheliegende Lösung schwieriger ist, als sie klingt (Übergang, Recht, Nebenwirkungen, Größenordnung).
- **Gleich viele richtige und falsche Aussagen,** damit man nicht raten kann.
- **Prüffrage:** Wer die Runde spielt und vorher keine Meinung hatte, darf am Ende nicht nur bei einer Antwort landen können. Lesen eine Testerin oder ein Tester aus der Runde eine Empfehlung heraus, wird die Auswahl überarbeitet.
- **Interessenquellen nennen.** Stammt eine Zahl von einem Verband, steht das in der Erklärung („laut einem Institut der Privatversicherer“).
- **Kurz:** Aussage höchstens 140 Zeichen, Erklärung höchstens 220, ein Gedanke pro Karte.
- **Zitate verraten nichts.** Ein Zitat im Parteiquiz darf den Namen der Partei nicht enthalten (der Build prüft das).
- **Gedankenexperimente** („Was passiert, wenn …?“) stützen sich auf Erfahrungen anderer Länder oder Studien. Ist die Übertragung auf Deutschland nicht belegt, ist die Karte „umstritten“ (`richtig: null`): Die Auflösung nennt dann beide Seiten, und die Karte zählt nicht als Überraschung.
- **Rechner und Spiele** (Umzugsrechner, Tauschspiel, Lücke) sollen einen Mechanismus erlebbar machen, nicht eine Lösung nahelegen. Die Auflösung nennt, was in der Wirklichkeit dagegen spricht oder dafür.

## 10. Planspiel in Kapiteln (Thema Wohnen)

Ein Thema kann statt einzelner Runden ein Planspiel in Kapiteln sein. Jedes Kapitel erklärt einen Mechanismus, den man selbst ausprobiert: Kosten rechnen, tauschen, an einer Stellschraube drehen. Fakten und Parteipositionen kommen danach, als Abgleich.

- **Jede Stellschraube läuft gleich ab:** die Idee, eine Vorhersage, „Dreh selbst“, der Abgleich mit der Wirklichkeit, der Haken, wer es fordert.
- **„Dreh selbst“ zeigt Stufen, keine Formel.** Jede Stufe ist ein Fall, den es gibt oder gab (ein Gesetz, eine Stadt, ein Land), mit Quelle.
- **Immer dieselben vier Anzeigen:** Mieter mit Vertrag, Suchende, Vermieter, Staatskasse, dazu das Tempo. Die Werte (−2 bis +2 gegenüber heute) sind redaktionelle Urteile und brauchen einen Beleg im Text der Stufe. Fehlt er oder widersprechen sich Studien, steht „umstritten“ (`null`).
- **Der Haken** nennt die Nebenwirkung, die Befürworter gern weglassen. Jede Stellschraube hat einen, auch die, die gut klingt.
- **Rechner sind Modelle, keine Prognosen.** Jede Annahme steht auf der Karte (etwa „Annahme, kein Durchschnittswert“ oder „abgestimmt auf die Rechnung der ARGE Kiel“). Ein Rechner darf vereinfachen, aber keine Zahl erfinden.
- **Thesen von Nutzern und Testern sind Input, kein Inhalt.** Bevor eine Behauptung in ein Kapitel kommt, wird sie geprüft, auch gegen Gegenbelege. Beispiele aus Gesprächen (eine bestimmte Stadt, ein Bekannter) werden nicht wörtlich übernommen, wenn sie für die meisten Menschen keine Bedeutung haben.

## 11. Verstehen vor Meinung (Kapitel ohne Meinungsfrage)

Manche Kapitel sollen erklären, wie etwas funktioniert, bevor man darüber streitet. Sie haben keine Bauchgefühl- und Entscheidungskarte (`pult.meinung: false`) und gelten mit der Auswertung als erledigt.

- **Irrtümer richtig korrigieren:** den Irrtum einmal nennen, dann den Fakt, dann den Mechanismus, warum es so ist. Korrekturen nach diesem Muster wirken nachweislich, die Sorge, eine Wiederholung des Irrtums verfestige ihn, ist kaum belegt.
- **Erst raten, dann auflösen.** Die Vorhersage macht neugierig und zeigt einem selbst, was man falsch dachte.
- **Eine wiederkehrende Darstellung** (etwa „Wenn Deutschland 100 Menschen wäre“) und **feste Personen** (Tim, Lena, Familie Kaya) statt abstrakter Gruppen.
- **Debatte und Entscheidung trennen.** Wo öffentlich über das eine gestritten und politisch das andere beschlossen wird, sagt das Kapitel es ausdrücklich.
- **Keine Erfolgsmessung behaupten, die es nicht gibt.** Für viele Fragen gibt es keine Umfrage, was die Menschen wissen. Dann schreiben wir nicht „die meisten glauben …“.
