/**
 * The shore (cathedral/shore.html), on a screen and on the emulated Quest 3. The clock is moved by hand (`go`), so slow
 * software rendering does not decide the result. The emulator proves the wiring; comfort, sound, how easily the writing
 * reads and how smoothly it all runs are for a real headset.
 */
import { expect, test, type Page } from '@playwright/test';
import { PLAYS } from './shore-plays';

interface State {
  now: number; act: string; here: string | null; shore: number; done: string[]; awake: string[]; words: string; choices: string[]; xr: boolean; over: unknown;
  scene: Record<string, unknown> | null; reading: { place: string | null; said: number; of: number } | null; head: { x: number; y: number; z: number; yaw: number }; room: number; yaw: number;
}
const OTHER = ['squares', 'cut', 'sweep', 'falling', 'necklace', 'rising', 'room', 'far'];
const state = (page: Page) => page.evaluate('window.__shore.state()') as Promise<State>;
const go = (page: Page, s: number) => page.evaluate(`window.__shore.go(${s})`);
const errors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
  const seen: string[] = [];
  errors.set(page, seen);
  page.on('pageerror', (e) => seen.push(e.message));
  page.on('console', (m) => { if ((m.type() === 'error' && /THREE|shader|WebGL/i.test(m.text())) || /^ink:/.test(m.text())) seen.push(m.text()); });
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

/** Open the shore with these places done, and stop its clock */
async function open(page: Page, done: string[] = [], other = false) {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.addInitScript(([ids, o]) => {
    if (sessionStorage.getItem('set')) return;
    sessionStorage.setItem('set', '1');
    for (const id of ids as string[]) for (const k of ['done', 'awake']) localStorage.setItem(`shore-${k}-${id}`, '1');
    if (o) localStorage.setItem('shore-side', '2');
  }, [done, other] as const);
  await page.goto('shore.html?look=headset');
  await page.waitForFunction('window.__shore');
  await page.evaluate('window.__shore.still()');
}
async function visit(page: Page, id: string) {
  await page.evaluate(`window.__shore.call('${id}')`);
  await expect.poll(async () => { await go(page, 0.5); return (await state(page)).act; }, { timeout: 40_000 }).toBe('there');
}

test('the front door of the site opens on the shore', async ({ page }) => {
  await page.goto('/?look=headset');
  await page.waitForURL(/\/shore\.html\?look=headset$/);
  await page.waitForFunction('window.__shore');
});

test('on a screen: touch the light, go in, come back; the light is not done until its place is', async ({ page }) => {
  await open(page);
  await go(page, 6);
  expect(await state(page)).toMatchObject({ act: 'shore', awake: ['bridges'], done: [], choices: [] });
  expect((await state(page)).words).toMatch(/light on the water/);
  await expect(page.locator('#say')).toHaveAttribute('data-draft', 'true'); // Claude's words, until a person approves them
  await page.mouse.click(400, 340);
  expect((await state(page)).act).toBe('coming');
  await go(page, 7);
  expect(await state(page)).toMatchObject({ act: 'there', here: 'bridges' });
  await page.getByRole('button', { name: 'Back to the shore' }).click();
  await go(page, 10);
  expect(await state(page)).toMatchObject({ act: 'shore', done: [] });
});

test('the writing comes a line at a time, only when asked for, and fades when it is let go', async ({ page }) => {
  await open(page, ['bridges']);
  await go(page, 6);
  await page.getByRole('button', { name: 'In writing' }).click();
  await go(page, 1);
  // Words in the air are touched where they hang
  await page.mouse.click(480, 247);
  await go(page, 6);
  expect((await state(page)).reading).toMatchObject({ place: 'bridges', said: 0 });
  await go(page, 30);
  expect((await state(page)).reading!.said).toBe(0); // it waits
  const { of } = (await state(page)).reading!;
  for (let k = 1; k <= of; k++) {
    const next = (await state(page)).choices.find((c) => c !== 'Let it fade')!;
    await page.locator('#words button', { hasText: next }).evaluate((b: HTMLButtonElement) => b.click());
    await go(page, 9);
    expect((await state(page)).reading!.said).toBe(k);
  }
  expect((await state(page)).choices).toEqual(['Let it fade']);
  await expect(page.locator('#reading p')).toHaveCount(of + 1); // the same words for a screen reader
  await page.locator('#c').focus();
  await page.keyboard.press('Escape');
  await go(page, 1);
  expect((await state(page)).reading).toBeNull();
});

test('a question is asked, and its light wakes once you have guessed', async ({ page }) => {
  await open(page, ['bridges']);
  await go(page, 16);
  const { choices, awake } = await state(page);
  expect(awake).toEqual(['bridges']);
  await page.evaluate(`window.__shore.press(${JSON.stringify(choices.find((c) => c !== 'In writing'))})`);
  await go(page, 3);
  expect((await state(page)).awake).toHaveLength(2);
});

test('the first shore leads to the other, and back', async ({ page }) => {
  await open(page, ['bridges', 'sieve', 'sky', 'lights', 'stars', 'turn', 'still', 'ring']);
  await go(page, 65);
  await page.getByRole('button', { name: 'Cross to the other shore' }).click();
  await go(page, 10);
  expect(await state(page)).toMatchObject({ act: 'shore', shore: 1 });
  await page.getByRole('button', { name: 'Cross to the first shore' }).click();
  await go(page, 10);
  expect(await state(page)).toMatchObject({ act: 'shore', shore: 0 });
});

test.describe('every place can be played to its end, inside the budget', () => {
  for (const [id, play] of Object.entries(PLAYS)) {
    test(id, async ({ page }) => {
      await open(page, [id, OTHER.includes(id) ? 'squares' : 'bridges'], OTHER.includes(id));
      await go(page, 3);
      await visit(page, id);
      const inPage = (v: unknown): unknown => {
        // a place gives its spots in the picture it is pointed at in, 1600 wide; this page is 960
        if (Array.isArray(v)) return v.length === 3 && typeof v[2] === 'boolean' ? [v[0] * 0.6, v[1] * 0.6, v[2]] : v.map(inPage);
        return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, inPage(x)])) : v;
      };
      await (play as (h: object) => Promise<void>)({
        p: page,
        go: (s: number) => go(page, s),
        st: async () => { const s = await state(page); return { ...(inPage(s.scene) as object), words: s.words }; },
        ok: (what: string, yes: unknown, seen: unknown = '') => expect(!!yes, `${what} ${String(seen)}`).toBe(true),
        click: (q: number[]) => page.mouse.click(q[0]!, q[1]!),
        touch: (w: unknown) => page.evaluate(`window.__shore.touch(${JSON.stringify(w)})`),
        key: async (k: string) => { await page.locator('#c').focus(); await page.keyboard.press(k); },
      });
      const cost = (await page.evaluate('window.__shore.cost()')) as { calls: number; triangles: number };
      expect(cost.calls).toBeLessThan(40);
      expect(cost.triangles).toBeLessThan(250_000);
    });
  }
});

test('the computer look reaches the screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 200 });
  await page.goto('shore.html?look=desk');
  await page.waitForFunction('window.__shore');
  await page.evaluate('window.__shore.still()');
  await go(page, 8);
  const blue = await page.evaluate(`(async () => {
    const i = new Image(); i.src = window.__shore.picture(); await i.decode();
    const c = document.createElement('canvas'); c.width = 32; c.height = 20;
    const x = c.getContext('2d'); x.drawImage(i, 0, 0, 32, 20);
    const d = x.getImageData(0, 0, 32, 6).data;
    let s = 0; for (let k = 2; k < d.length; k += 4) s += d[k];
    return s / (32 * 6);
  })()`);
  expect(blue).toBeGreaterThan(30);
});

test.describe('in the headset', () => {
  const ctl = 'window.IWER_DEVICE.controllers.right';
  const trigger = async (page: Page) => {
    await page.evaluate(`${ctl}.updateButtonValue('trigger', 1)`);
    await page.waitForTimeout(250);
    await page.evaluate(`${ctl}.updateButtonValue('trigger', 0)`);
  };
  async function enter(page: Page) {
    await expect(page.locator('#enter-vr')).toBeVisible();
    await page.click('#enter-vr');
    await expect.poll(async () => (await state(page)).xr, { timeout: 30_000 }).toBe(true);
    await page.evaluate("window.IWER_DEVICE.controlMode = 'programmatic'");
    await expect.poll(async () => (await state(page)).head.y).toBeGreaterThan(1);
  }
  /** Point the right hand from (0, 1.3, 0) in the room at a place in the world, which may be built larger than the room */
  async function aim(page: Page, [x, y, z]: readonly number[]) {
    const { head, room } = await state(page);
    const a = head.yaw + Math.PI;
    const [dx, dy, dz] = [x! - head.x, y! - 1.3 / room, z! - head.z];
    const l = [dx * Math.cos(a) - dz * Math.sin(a), dy, dx * Math.sin(a) + dz * Math.cos(a)] as const;
    const yaw = Math.atan2(-l[0], -l[2]) / 2;
    const pitch = Math.asin(l[1] / Math.hypot(...l)) / 2;
    const q = [Math.cos(yaw) * Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch), -Math.sin(yaw) * Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    await page.evaluate(`(() => { const c = ${ctl}; c.position.set(0, 1.3, 0); c.quaternion.set(${q.join(',')}); })()`);
  }
  async function press(page: Page, name: string) {
    const where = () => page.evaluate(`window.__shore.where(${JSON.stringify(name)})`) as Promise<number[] | null>;
    await expect.poll(where, { timeout: 30_000 }).not.toBeNull();
    // new words may still be gliding to their place
    await expect.poll(async () => { await aim(page, (await where())!); await page.waitForTimeout(150); return (await state(page)).over; }, { timeout: 30_000 }).toBe(name);
    await trigger(page);
  }

  test('point at the light and pull the trigger; you stand in the place at your own height, and nothing turns you', async ({ page }) => {
    await open(page);
    await go(page, 6);
    await enter(page);
    await aim(page, [1.89, 1.9, 15.28]);
    await expect.poll(async () => (await state(page)).over).toBe('bridges');
    const before = await state(page);
    await trigger(page);
    await expect.poll(async () => (await state(page)).act).toBe('coming');
    expect((await state(page)).head).toEqual(before.head); // the light comes; you do not move
    await expect.poll(async () => { await go(page, 0.3); return (await state(page)).act; }, { timeout: 30_000 }).toBe('there');
    const there = await state(page);
    expect(there.head.y * there.room).toBeCloseTo(1.6, 1); // built larger, seen from the height of a person
    // the stick never slides or carries you off here: there is nowhere to go to
    await page.evaluate(`${ctl}.updateAxes('thumbstick', 0, -1)`);
    await page.waitForTimeout(800);
    await page.evaluate(`${ctl}.updateAxes('thumbstick', 0, 0)`);
    await page.waitForTimeout(400);
    expect((await state(page)).head).toEqual(there.head);
    await press(page, 'Back to the shore');
    await expect.poll(async () => { await go(page, 0.5); return (await state(page)).act; }, { timeout: 30_000 }).toBe('shore');
    expect((await state(page)).room).toBe(1);
  });

  test('the writing hangs where it was opened while you turn your head', async ({ page }) => {
    await open(page, ['bridges']);
    await go(page, 6);
    await enter(page);
    await press(page, 'In writing');
    await press(page, 'The seven bridges');
    await go(page, 5);
    await press(page, 'Why?');
    expect((await state(page)).reading).toMatchObject({ place: 'bridges', said: 1 });
    await go(page, 6);
    const hangs = () => page.evaluate("window.__shore.where('And then?')");
    const was = await hangs();
    await page.evaluate('window.IWER_DEVICE.quaternion.set(0, Math.sin(0.4), 0, Math.cos(0.4))');
    await expect.poll(async () => Math.abs((await state(page)).head.yaw)).toBeGreaterThan(0.5);
    await go(page, 2);
    const now = (await hangs()) as number[];
    (was as number[]).forEach((v, i) => expect(now[i]).toBeCloseTo(v, 2));
    await page.evaluate('window.IWER_DEVICE.quaternion.set(0, 0, 0, 1)'); // aim() counts from where the head faces
    await expect.poll(async () => Math.abs((await state(page)).head.yaw)).toBeLessThan(0.01);
    await press(page, 'Let it fade');
    expect((await state(page)).reading).toBeNull();
  });

  test('hold the trigger and draw the ring in by hand; what it finds stays found', async ({ page }) => {
    await open(page, ['still', 'bridges']);
    await go(page, 5);
    await enter(page);
    await visit(page, 'still');
    await go(page, 41);
    const { ring, centre } = (await state(page)).scene as { ring: number[]; centre: number[] };
    const { head } = await state(page);
    // The place says where its things are in a picture 1600 by 900, 50 degrees high, tilted as its first view is
    const pitch = (await page.evaluate('window.__shore.pitch()')) as number;
    const world = (px: number, py: number) => {
      const t = Math.tan((25 * Math.PI) / 180) / 450;
      const [right, up] = [(px - 800) * t, (450 - py) * t];
      return [head.x - right * 20, head.y + (up * Math.cos(pitch) + Math.sin(pitch)) * 20, head.z + (Math.cos(pitch) - up * Math.sin(pitch)) * 20];
    };
    await aim(page, world(ring[0]!, ring[1]!));
    await page.waitForTimeout(300);
    await page.evaluate(`${ctl}.updateButtonValue('trigger', 1)`);
    await page.waitForTimeout(300);
    for (const f of [0.9, 0.8, 0.72]) {
      await aim(page, world(centre[0]! + (ring[0]! - centre[0]!) * f, centre[1]!));
      await page.waitForTimeout(250);
    }
    await go(page, 1);
    expect((await state(page)).scene).toMatchObject({ found: 1 });
    await page.evaluate(`${ctl}.updateButtonValue('trigger', 0)`);
    await go(page, 2);
    expect(await state(page)).toMatchObject({ act: 'there', scene: { found: 1 } });
  });

  test('cross from one shore to the other', async ({ page }) => {
    await open(page, ['bridges', 'sieve', 'sky', 'lights', 'stars', 'turn', 'still', 'ring']);
    await go(page, 5);
    await enter(page);
    await go(page, 65);
    await press(page, 'Cross to the other shore');
    await expect.poll(async () => { await go(page, 0.5); const s = await state(page); return `${s.act} ${s.shore}`; }, { timeout: 30_000 }).toBe('shore 1');
    const { head, room } = await state(page);
    expect([head.y, room]).toEqual([expect.closeTo(1.6, 2), 1]);
  });
});
