import { test, expect } from '@playwright/test';

const seiten = ['/', '/gesundheit/', '/gesundheit/fragen/', '/wohnen/', '/wohnen/fragen/', '/mein-bild/', '/methodik/', '/quellen/', '/feedback/'];

for (const pfad of seiten) {
  test(`${pfad} lädt ohne Fehler und ohne horizontales Scrollen`, async ({ page }) => {
    const fehler: string[] = [];
    page.on('pageerror', (e) => fehler.push(e.message));
    await page.goto(pfad);
    await expect(page.locator('h1, h2').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(fehler).toEqual([]);
  });
}

test('alle Fragen- und „Genau wissen“-Seiten laden, nichts wird abgeschnitten', async ({ page }) => {
  await page.goto('/gesundheit/');
  const fragen = await page.locator('#bereiche a[href^="/gesundheit/"]:not([href*="fragen"])').evaluateAll((as) =>
    as.map((a) => a.getAttribute('href')!),
  );
  await page.goto('/wohnen/');
  fragen.push(...(await page.locator('a.pult-karte').evaluateAll((as) => as.map((a) => a.getAttribute('href')!))));
  expect(fragen.length).toBeGreaterThan(3);
  // Jede Frage: ihre Seite (Runde oder Ebenen) und die flache Seite „Genau wissen“
  const links = fragen.flatMap((h) => [h, `${h}genau/`]);
  for (const href of links) {
    await page.goto(href);
    await expect(page.locator('h1, section.karte').first()).toBeVisible();
    // Alle Ebenen öffnen und prüfen, dass nichts rechts über seinen (ggf. abschneidenden) Container ragt.
    // Ein reiner Scrollbreiten-Test reicht nicht: Boxen mit overflow:hidden verstecken Überstand stillschweigend.
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    const abgeschnitten = await page.evaluate(() => {
      const out: string[] = [];
      for (const el of document.querySelectorAll('main *')) {
        const r = el.getBoundingClientRect();
        if (r.width === 0) continue;
        let a = el.parentElement;
        let limit = window.innerWidth;
        while (a && a !== document.body) {
          if (getComputedStyle(a).overflowX !== 'visible') {
            limit = a.getBoundingClientRect().right;
            break;
          }
          a = a.parentElement;
        }
        if (r.right > limit + 1) out.push(`${el.tagName} „${(el.textContent ?? '').trim().slice(0, 30)}“ +${Math.round(r.right - limit)}px`);
      }
      return out.slice(0, 5);
    });
    expect(abgeschnitten, href).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, href).toBeLessThanOrEqual(0);
  }
});

test('Durchlauf: führt zur ersten offenen Runde, am Ende zum Feedback', async ({ page }) => {
  await page.goto('/gesundheit/fragen/');
  await expect(page).toHaveURL(/\/gesundheit\/system-wer\/$/);
  await expect(page.locator('section.karte')).toBeVisible();

  // Alles erledigt: Kapitel ohne Meinungsfrage gelten als fertig, Runden als beantwortet
  await page.evaluate(() => {
    const ids = ['finanzierung-versicherungssystem', 'finanzierung-kostenanstieg', 'finanzierung-kassenvielfalt', 'system-beamte'];
    const fertig = ['system-wer', 'system-geschichte', 'system-alltag', 'system-ausland', 'system-vergleich'];
    localStorage.setItem('klartext:antworten:v1', JSON.stringify(Object.fromEntries(ids.map((id) => [id, { wahl: 'egal', zeit: 1 }]))));
    localStorage.setItem('klartext:runden:v1', JSON.stringify(Object.fromEntries(fertig.map((id) => [id, { ergebnisse: {}, fertig: true }]))));
  });
  await page.goto('/gesundheit/fragen/');
  await page.getByRole('link', { name: /Feedback/ }).click();
  await expect(page).toHaveURL(/\/feedback\/$/);
});

test('Feedback: drei Fragen antippen, Danke', async ({ page }) => {
  await page.goto('/feedback/');
  const fertig = page.getByRole('button', { name: /Fertig|Erst die drei/ });
  await expect(fertig).toBeDisabled();
  await page.getByRole('group', { name: 'Wie hat es dir gefallen?' }).getByRole('button', { name: 'Gut', exact: true }).click();
  await page.getByRole('group', { name: 'Hast du etwas gelernt?' }).getByRole('button', { name: /Ein bisschen/ }).click();
  await page.getByRole('group', { name: 'Würdest du es weiterempfehlen?' }).getByRole('button', { name: /^Ja$/ }).click();
  await page.locator('textarea').fill('Mehr Videos');
  await fertig.click();
  await expect(page.getByRole('heading', { name: 'Danke!' })).toBeVisible();
  const gespeichert = await page.evaluate(() => JSON.parse(localStorage.getItem('klartext:feedback:v1') ?? '[]'));
  expect(gespeichert[0].antworten).toEqual({ gefallen: 'Gut', gelernt: 'Ein bisschen', empfehlen: 'Ja' });
  expect(gespeichert[0].text).toBe('Mehr Videos');

  // Nächste Person: Spielstand weg, Rückmeldung bleibt
  await page.evaluate(() => localStorage.setItem('klartext:antworten:v1', JSON.stringify({ x: { wahl: 'egal', zeit: 1 } })));
  await page.getByRole('button', { name: /Nächste Person/ }).click();
  await expect(page).toHaveURL(/\/$/);
  const danach = await page.evaluate(() => [localStorage.getItem('klartext:antworten:v1'), JSON.parse(localStorage.getItem('klartext:feedback:v1') ?? '[]').length]);
  expect(danach).toEqual([null, 1]);
});

test('Hebel-Rechner: Klick auf eine Maßnahme ändert die Summe', async ({ page }) => {
  await page.goto('/gesundheit/finanzierung-kostenanstieg/genau/#zusammenhaenge');
  // Der Rechner wird erst aktiv, wenn er sichtbar ist (client:visible)
  await page.locator('#zusammenhaenge li > button[aria-pressed]').first().scrollIntoViewIfNeeded();
  await page.locator('#zusammenhaenge astro-island:not([ssr])').waitFor({ state: 'attached' });
  const rechner = page.locator('#zusammenhaenge section[aria-label]').last();
  await expect(rechner.getByText(/Ausgewählt: 0 von/)).toBeVisible();
  const erste = rechner.locator('li > button[aria-pressed]').first();
  await erste.click();
  await expect(erste).toHaveAttribute('aria-pressed', 'true');
  await expect(rechner.getByText(/Ausgewählt: 0 von/)).toHaveCount(0);
});

test('Runde: einmal komplett durchspielen bis zur Auswertung', async ({ page }) => {
  await page.goto('/gesundheit/finanzierung-kostenanstieg/');
  const karte = page.locator('section.karte');
  const kicker = () => karte.locator('div').first().innerText();
  for (let i = 0; i < 25; i++) {
    const k = (await kicker()).toUpperCase();
    if (k.includes('GESCHAFFT')) break;
    if (k.includes('BAUCHGEFÜHL') || k.includes('UND JETZT')) {
      await karte.getByRole('button', { name: /Mehr Steuergeld/ }).click();
      await page.waitForTimeout(350);
      continue;
    }
    if (k.includes('SCHÄTZ')) {
      await karte.locator('input[type=range]').press('ArrowRight');
      await karte.getByRole('button', { name: 'Auflösen' }).click();
    }
    if (k.includes('STIMMT DAS')) await karte.getByRole('button', { name: /Stimmt nicht/ }).click();
    if (k.includes('WER FORDERT')) await karte.getByRole('button', { name: 'SPD' }).click();
    if (k.includes('LÜCKE')) await karte.locator('button[aria-pressed]').first().click();
    await page.getByRole('button', { name: /Weiter/ }).click();
  }
  await expect(karte).toContainText('Überraschungen gelöst');
  await expect(karte).toContainText('Mehr Steuergeld');
  // Antwort gespeichert: nach Neuladen beginnt die Runde neu, „Mein Bild“ kennt die Antwort
  await page.goto('/mein-bild/');
  await expect(page.getByText('Mehr Steuergeld').first()).toBeVisible();
});

test('Runde: Wischen und Pfeiltasten', async ({ page }) => {
  await page.goto('/gesundheit/finanzierung-kostenanstieg/');
  const karte = page.locator('section.karte');
  await karte.getByRole('button', { name: /Weiß ich noch nicht/ }).click();
  await expect(karte).toContainText(/Schätz mal/i);
  await page.keyboard.press('ArrowLeft');
  await expect(karte).toContainText(/Bauchgefühl/i);
  await page.keyboard.press('ArrowRight');
  await expect(karte).toContainText(/Schätz mal/i);
});

test('Runde lädt nichts von YouTube oder Google', async ({ page }) => {
  const fremd: string[] = [];
  page.on('request', (r) => {
    if (/youtube|ytimg|googlevideo|doubleclick/.test(r.url())) fremd.push(r.url());
  });
  await page.goto('/gesundheit/finanzierung-kostenanstieg/');
  await page.locator('section.karte').getByRole('button', { name: /Mehr Steuergeld/ }).click();
  await page.waitForLoadState('networkidle');
  expect(fremd).toEqual([]);
});

test('Wohnen: Umzugsrechner, Tauschspiel und Gedankenexperiment', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  await page.goto('/wohnen/wohnen-verteilung/');
  const karte = page.locator('section.karte');
  const art = async () => ((await karte.getAttribute('aria-label')) ?? '').split(': ')[1] ?? '';
  const gesehen = { umzug: false, tausch: false, gedanke: false, regler: false };
  for (let i = 0; i < 30; i++) {
    const k = await art();
    if (k === 'Geschafft') break;
    if (k === 'Dein Bauchgefühl' || k === 'Und jetzt?') {
      await karte.getByRole('button', { name: /Tauschen erleichtern/ }).click();
      await page.waitForTimeout(350);
      continue;
    }
    if (k === 'Schätz mal') {
      await karte.locator('input[type=range]').press('ArrowRight');
      await karte.getByRole('button', { name: 'Auflösen' }).click();
    }
    if (k === 'Stimmt das?') await karte.getByRole('button', { name: /Stimmt nicht/ }).click();
    if (k === 'Wer fordert das?') await karte.getByRole('button', { name: 'SPD' }).click();
    if (k === 'Rechne mal') {
      await karte.locator('input[type=range]').fill('50');
      await expect(karte).toContainText('140 € mehr im Monat');
      gesehen.umzug = true;
    }
    if (k === 'Tausch mal') {
      const h = karte.locator('ul button');
      await h.nth(0).click();
      await h.nth(1).click();
      await expect(karte).toContainText('Passt nicht');
      await h.nth(1).click();
      await h.nth(2).click();
      await karte.getByRole('button', { name: /Ringtausch/ }).click();
      await expect(karte).toContainText('zieht in die Wohnung von');
      gesehen.tausch = true;
    }
    if (k === 'Dreh selbst') {
      const regler = karte.locator('input[type=range]');
      await expect(karte).toContainText('(heute)');
      await regler.fill('2');
      await expect(karte).toContainText('Recht auf Tausch zur alten Miete');
      await expect(karte).toContainText('umstritten');
      gesehen.regler = true;
    }
    if (k === 'Gedankenexperiment') {
      await karte.getByRole('group', { name: 'Was passiert?' }).getByRole('button').first().click();
      gesehen.gedanke = true;
    }
    await page.getByRole('button', { name: /Weiter/ }).click();
  }
  await expect(karte).toContainText('Überraschungen gelöst');
  expect(gesehen).toEqual({ umzug: true, tausch: true, gedanke: true, regler: true });
  // Nach dem Kapitel geht es zum nächsten; in der Übersicht ist es als erledigt markiert
  await karte.getByRole('link', { name: /Nächstes Kapitel/ }).click();
  await expect(page).toHaveURL(/\/wohnen\/wohnen-bauen\/$/);
  await page.goto('/wohnen/');
  await expect(page.locator('a.pult-karte[data-frage="wohnen-verteilung"]')).toContainText('Erledigt');
  expect(fehler).toEqual([]);
});

/** Spielt ein Wohnen-Kapitel bis zur gesuchten Kartenart durch und gibt die Karte zurück. */
async function bisKarte(page: import('@playwright/test').Page, url: string, ziel: string) {
  await page.goto(url);
  const karte = page.locator('section.karte');
  for (let i = 0; i < 20; i++) {
    const kicker = (await karte.locator('div').first().innerText()).trim().toUpperCase();
    const art = ((await karte.getAttribute('aria-label')) ?? '').split(': ')[1] ?? '';
    if (art === ziel && (await karte.locator('input[type=range]').count()) > 0 && kicker === 'RECHNE MAL') return karte;
    if (kicker === 'DEIN BAUCHGEFÜHL') {
      await karte.getByRole('button', { name: /Weiß ich noch nicht/ }).click();
      await page.waitForTimeout(350);
      continue;
    }
    if (kicker === 'SCHÄTZ MAL') {
      await karte.locator('input[type=range]').press('ArrowRight');
      await karte.getByRole('button', { name: 'Auflösen' }).click();
    }
    if (kicker === 'STIMMT DAS?') await karte.getByRole('button', { name: /Stimmt nicht/ }).click();
    if (kicker === 'GEDANKENEXPERIMENT') await karte.getByRole('group', { name: 'Was passiert?' }).getByRole('button').first().click();
    await page.getByRole('button', { name: /Weiter/ }).click();
  }
  throw new Error(`Karte ${ziel} nicht gefunden`);
}

test('Wohnen: Kostenrechner reagiert auf Grundstück, Zins und Bausteine', async ({ page }) => {
  const karte = await bisKarte(page, '/wohnen/wohnen-bauen/', 'Rechne mal');
  await expect(karte).toContainText('Nötige Kaltmiete: 19,28 €');
  await karte.getByRole('button', { name: /günstig/ }).click();
  await expect(karte).not.toContainText('Nötige Kaltmiete: 19,28 €');
  await karte.getByRole('checkbox', { name: /Keine Tiefgarage/ }).check();
  await expect(karte).toContainText('Zusammen');
});

test('Wohnen: Helga als Eigentümerin, Berlin gegen Stockholm', async ({ page }) => {
  await page.goto('/wohnen/wohnen-eigentum/');
  const karte = page.locator('section.karte');
  for (let i = 0; i < 20; i++) {
    if ((await karte.getByRole('group', { name: 'Regeln' }).count()) > 0) break;
    const kicker = (await karte.locator('div').first().innerText()).trim().toUpperCase();
    if (kicker === 'DEIN BAUCHGEFÜHL') {
      await karte.getByRole('button', { name: /Weiß ich noch nicht/ }).click();
      await page.waitForTimeout(350);
      continue;
    }
    if (kicker === 'SCHÄTZ MAL') {
      await karte.locator('input[type=range]').press('ArrowRight');
      await karte.getByRole('button', { name: 'Auflösen' }).click();
    }
    if (kicker === 'STIMMT DAS?') await karte.getByRole('button', { name: /Stimmt nicht/ }).click();
    if (kicker === 'GEDANKENEXPERIMENT') await karte.getByRole('group', { name: 'Was passiert?' }).getByRole('button').first().click();
    await page.getByRole('button', { name: /Weiter/ }).click();
  }
  // 90 m² × 5.000 € verkaufen, 50 m² kaufen. Berlin: 3,57 % + 11,57 % Nebenkosten
  await expect(karte).toContainText('Davon gehen für den Wechsel drauf: 44.990 €');
  await karte.getByRole('button', { name: 'Stockholm' }).click();
  await expect(karte).toContainText('Davon gehen für den Wechsel drauf: 7.650 €');
});

test('Gesundheit: 100 Menschen, Zeitreise und Ländervergleich', async ({ page }) => {
  const fehler: string[] = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  await page.goto('/gesundheit/system-wer/');
  const karte = page.locator('section.karte');
  await page.getByRole('button', { name: /Weiter/ }).click();
  await karte.locator('input[type=range]').fill('11');
  await karte.getByRole('button', { name: 'Auflösen' }).click();
  await expect(karte).toContainText('Gut geschätzt');
  await expect(karte).toContainText('6 privat mit Beihilfe');

  await page.goto('/gesundheit/system-geschichte/');
  await expect(karte).toContainText('Arbeiter oder Angestellter?');
  await page.getByRole('button', { name: /Weiter/ }).click();
  await expect(karte.getByRole('button', { name: /Erst raten/ })).toBeDisabled();
  await karte.getByRole('button', { name: /Arbeiter in Fabriken/ }).click();
  await expect(karte).toContainText('Bismarcks Krankenkasse für Arbeiter');
  await karte.getByRole('button', { name: /^Weiter: 1883/ }).click();
  await expect(karte).toContainText('Viele Kassen von Anfang an');
  await karte.getByRole('button', { name: /^Weiter: 1884/ }).click();
  await expect(karte).toContainText('Techniker gründen eine eigene Kasse');

  await page.goto('/gesundheit/system-vergleich/');
  await page.getByRole('button', { name: /Weiter/ }).click();
  await karte.getByRole('button', { name: 'In der Mitte' }).click();
  await expect(karte).toContainText('Deutschland liegt eher bei den höchsten Werten');
  expect(fehler).toEqual([]);
});

test('Gesundheit: Beitragsrechner zeigt, warum Beamte privat sind', async ({ page }) => {
  await page.goto('/gesundheit/system-beamte/');
  const karte = page.locator('section.karte');
  await karte.getByRole('button', { name: /Weiß ich noch nicht/ }).click();
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: /Weiter/ }).click();
  // Tim, Beamter, 4.500 €: voller ermäßigter Beitrag 16,9 %
  await expect(karte).toContainText('761 €');
  await karte.getByRole('checkbox').check();
  await expect(karte).toContainText('380 €');
  await karte.getByRole('button', { name: /Familie Kaya/ }).click();
  await expect(karte).toContainText('Nicht erlaubt');
  await expect(karte).toContainText('Die 2 Kinder sind kostenlos mitversichert');
});
