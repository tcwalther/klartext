import { test, expect } from '@playwright/test';

const seiten = ['/', '/gesundheit/', '/gesundheit/fragen/', '/mein-bild/', '/methodik/', '/quellen/'];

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
  expect(fragen.length).toBeGreaterThan(0);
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

test('Durchlauf: Runden zuerst, dann unentschieden → tiefer → entscheiden → Mein Bild', async ({ page }) => {
  // Der Durchlauf beginnt mit den Runden: er leitet direkt zum Kartenstapel weiter
  await page.goto('/gesundheit/fragen/');
  await expect(page).toHaveURL(/\/gesundheit\/finanzierung-[a-z-]+\/$/);
  await expect(page.locator('section.karte')).toBeVisible();

  // Fragen ohne Runde laufen weiter im Durchlauf
  await page.goto('/gesundheit/fragen/?frage=krankenhaus-standorte');
  const frage = await page.locator('h2').first().innerText();
  await page.locator('label.wahl', { hasText: 'noch nicht entscheiden' }).click();
  await expect(page.getByRole('heading', { name: /Kurz erklärt|Worum geht’s\?/ })).toBeVisible();

  // Fragen ohne Runde: Ebenen, Quellen und Antwortbox
  await page.goto('/gesundheit/krankenhaus-standorte/#argumente');
  await expect(page.locator('#argumente')).toHaveAttribute('open', '');

  // Quelle anklicken öffnet die Quellen-Ebene
  const ref = page.locator('#argumente .src-ref, #worum-gehts .src-ref').first();
  if (await ref.count()) {
    await ref.click();
    await expect(page.locator('#quellen')).toHaveAttribute('open', '');
  }

  // Entscheiden: erste echte Option in der oberen Antwortbox
  const box = page.getByRole('region', { name: 'Deine Einschätzung' }).first();
  const option = box.getByRole('radio').first();
  await box.locator('label.wahl').first().click();
  await expect(option).toBeChecked();
  // Zurücksetzen hebt die Auswahl wieder auf
  await box.getByRole('button', { name: 'Antwort zurücksetzen' }).click();
  await expect(option).not.toBeChecked();
  await box.locator('label.wahl').first().click();
  await expect(option).toBeChecked();

  await page.goto('/mein-bild/');
  await expect(page.getByText('mit Position')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Deine Antworten' })).toBeVisible();
  expect(frage.length).toBeGreaterThan(0);
});

test('Durchlauf: Pfeiltasten wechseln die Auswahl, ohne weiterzuspringen', async ({ page }) => {
  await page.goto('/gesundheit/fragen/?frage=krankenhaus-standorte');
  const erste = page.getByRole('radio').first();
  const frage = await page.locator('h2').first().innerText();
  await erste.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio').nth(1)).toBeChecked();
  await page.waitForTimeout(400);
  expect(await page.locator('h2').first().innerText()).toBe(frage);
  // Ein Klick dagegen geht zur nächsten Frage
  await page.locator('label.wahl').nth(2).click();
  await expect(page.locator('h2').first()).not.toHaveText(frage);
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
    if (k.includes('SCHÄTZ')) await karte.getByRole('button', { name: 'Auflösen' }).click();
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
