/**
 * The sieve of light (cathedral/sieve.html), on a screen and on the emulated Quest 3. The clock is moved by
 * hand (`go`), so slow software rendering does not decide the result. The emulator proves the wiring;
 * how it feels and how smoothly it runs are for a real headset.
 */
import { expect, test, type Page } from '@playwright/test';

interface State {
  now: number; standing: number[]; calling: number; beyond: boolean; risen: boolean; words: string; xr: boolean; over: number; look: string;
  head: { x: number; y: number; z: number; yaw: number }; eye: number[]; yaw: number;
}
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const state = (page: Page) => page.evaluate('window.__sieve.state()') as Promise<State>;
const go = (page: Page, s: number) => page.evaluate(`window.__sieve.go(${s})`);
const place = (n: number): [number, number] => [2.6 * Math.sqrt(n) * Math.cos(2 * Math.PI * Math.sqrt(n)), 2.6 * Math.sqrt(n) * Math.sin(2 * Math.PI * Math.sqrt(n))];
const errors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
  const seen: string[] = [];
  errors.set(page, seen);
  page.on('pageerror', (e) => seen.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && /THREE|shader|WebGL/i.test(m.text())) seen.push(m.text()); });
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

async function open(page: Page) {
  await page.setViewportSize({ width: 640, height: 400 });
  await page.goto('sieve.html?look=headset'); // the light look: the other is slow without a graphics card
  await page.waitForFunction('window.__sieve');
  await go(page, 13);
}

test('on a screen: the whole path by mouse and keys, and it begins again', async ({ page }) => {
  await open(page);
  expect((await state(page)).standing).toHaveLength(99);
  await page.mouse.click(296, 344); // 2, in the clearing ahead
  await expect.poll(async () => (await state(page)).standing.length).toBe(50);
  await page.locator('#c').focus();
  for (const [p, left] of [[3, 34], [5, 28], [7, 25]] as const) {
    await go(page, 13);
    expect((await state(page)).calling).toBe(p);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await state(page)).standing.length).toBe(left);
  }
  await go(page, 14);
  expect(await state(page)).toMatchObject({ calling: 11, standing: PRIMES, beyond: false });
  await page.keyboard.press('Enter');
  await go(page, 9.8);
  expect(await state(page)).toMatchObject({ beyond: true, standing: PRIMES, words: 'Well, well. Who got there first?' });
  await go(page, 26);
  expect(await state(page)).toMatchObject({ risen: true, calling: 1 });
  await page.keyboard.press('Enter');
  await go(page, 13);
  expect(await state(page)).toMatchObject({ risen: false, beyond: false, calling: 2 });
  expect((await state(page)).standing).toHaveLength(99);
});

test('it says which way to turn when what calls is out of view, and never turns the view itself', async ({ page }) => {
  await open(page);
  await page.evaluate('window.__sieve.touch(2)');
  await page.evaluate('window.__sieve.turnTo(-0.9, 0.1)');
  await go(page, 14);
  const s = await state(page);
  expect(s.words).toMatch(/^Something is calling, /);
  expect(s.yaw).toBeCloseTo(-0.9, 5);
});

test('it stays inside the budget', async ({ page }) => {
  await open(page);
  const cost = (await page.evaluate('window.__sieve.cost()')) as { calls: number; triangles: number };
  expect(cost.calls).toBeLessThan(40);
  expect(cost.triangles).toBeLessThan(210_000);
});

test('the computer look reaches the screen: bloom does not lose the scene', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 200 });
  await page.goto('sieve.html?look=desk');
  await page.waitForFunction('window.__sieve');
  await page.evaluate('window.__sieve.still()');
  await go(page, 13);
  const blue = await page.evaluate(`(async () => {
    const i = new Image(); i.src = window.__sieve.picture(); await i.decode();
    const c = document.createElement('canvas'); c.width = 32; c.height = 20;
    const x = c.getContext('2d'); x.drawImage(i, 0, 0, 32, 20);
    const d = x.getImageData(0, 0, 32, 6).data; // the sky, which was black when bloom lost the scene
    let s = 0; for (let k = 2; k < d.length; k += 4) s += d[k];
    return s / (32 * 6);
  })()`);
  expect(blue).toBeGreaterThan(30);
});

test.describe('in the headset', () => {
  const ctl = 'window.IWER_DEVICE.controllers.right';
  const stick = (page: Page, x: number, y: number) => page.evaluate(`${ctl}.updateAxes('thumbstick', ${x}, ${y})`);
  const trigger = (page: Page, v: number) => page.evaluate(`${ctl}.updateButtonValue('trigger', ${v})`);

  async function enter(page: Page) {
    await expect(page.locator('#enter-vr')).toBeVisible();
    await page.click('#enter-vr');
    await expect.poll(async () => (await state(page)).xr, { timeout: 30_000 }).toBe(true);
    await page.evaluate("window.IWER_DEVICE.controlMode = 'programmatic'");
    await expect.poll(async () => (await state(page)).head.y).toBeGreaterThan(1);
  }

  /** Point the right hand from (0, 1.3, 0) in the room at a place in the world */
  async function aim(page: Page, x: number, y: number, z: number) {
    const { head } = await state(page);
    const a = head.yaw + Math.PI; // how the room is turned
    const [dx, dy, dz] = [x - head.x, y - 1.3, z - head.z];
    const l = [dx * Math.cos(a) - dz * Math.sin(a), dy, dx * Math.sin(a) + dz * Math.cos(a)] as const;
    const n = Math.hypot(...l);
    const yaw = Math.atan2(-l[0], -l[2]) / 2;
    const pitch = Math.asin(l[1] / n) / 2;
    const q = [Math.cos(yaw) * Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch), -Math.sin(yaw) * Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    await page.evaluate(`(() => { const c = ${ctl}; c.position.set(0, 1.3, 0); c.quaternion.set(${q.join(',')}); })()`);
  }

  test('Enter VR is offered when the headset is slow to appear, or is switched on after the page opened', async ({ page }) => {
    await page.route(/iwsdk|iwer/i, async (r) => { await new Promise((done) => setTimeout(done, 2500)); await r.continue(); });
    await open(page);
    await expect(page.locator('#enter-vr')).toBeVisible();
    await page.evaluate("navigator.xr.isSessionSupported = async () => false; navigator.xr.dispatchEvent(new Event('devicechange'))");
    await expect(page.locator('#enter-vr')).toBeHidden();
    await page.evaluate("navigator.xr.isSessionSupported = async () => true; navigator.xr.dispatchEvent(new Event('devicechange'))");
    await expect(page.locator('#enter-vr')).toBeVisible();
  });

  test('you arrive where you stood, from the first moment, before the headset has said where it is', async ({ page }) => {
    await open(page);
    const before = await state(page);
    await expect(page.locator('#enter-vr')).toBeVisible();
    // a slow start: the first frame, which says where the head is, comes a second late
    await page.evaluate(`(() => {
      const ask = navigator.xr.requestSession.bind(navigator.xr);
      navigator.xr.requestSession = async (...a) => {
        const s = await ask(...a), raf = s.requestAnimationFrame.bind(s);
        let held = false;
        s.requestAnimationFrame = (f) => (held ? raf(f) : ((held = true), setTimeout(() => raf(f), 1000)));
        return s;
      };
    })()`);
    const first = (await page.evaluate(`new Promise((done) => {
      const look = () => { const s = window.__sieve.state(); if (s.xr) done(s); else setTimeout(look, 0); };
      document.querySelector('#enter-vr').click(); look();
    })`)) as State;
    expect(Math.hypot(first.head.x - before.eye[0]!, first.head.z - before.eye[2]!)).toBeLessThan(0.05);
    expect(Math.cos(first.head.yaw - before.yaw)).toBeGreaterThan(0.999);
  });

  test('point and pull the trigger; the same numbers stand after stepping out and back in', async ({ page }) => {
    await open(page);
    await enter(page);
    expect(await state(page)).toMatchObject({ look: 'headset', calling: 2 });
    const [x, z] = place(2);
    await aim(page, x, 0.7, z);
    await expect.poll(async () => (await state(page)).over).toBe(2);
    await trigger(page, 1);
    await expect.poll(async () => (await state(page)).standing.length).toBe(50);
    await trigger(page, 0);
    await page.evaluate('window.__sieve.touch(3)');
    expect((await state(page)).standing).toHaveLength(34);

    // the headset comes off in the middle
    await page.evaluate('window.__sieve.leave()');
    await expect.poll(async () => (await state(page)).xr).toBe(false);
    await expect(page.locator('#note')).toHaveText(/frames a second|Too short a visit/);
    await go(page, 13);
    expect((await state(page)).standing).toHaveLength(34);
    await page.evaluate('window.__sieve.touch(5)');
    await enter(page);
    expect((await state(page)).standing).toHaveLength(28);
  });

  test('a hand reaching into a pillar touches it once', async ({ page }) => {
    await open(page);
    await enter(page);
    const [x, z] = place(2);
    await page.evaluate(`window.__sieve.stand(${x + 0.95}, ${z})`);
    const { head } = await state(page);
    const a = head.yaw + Math.PI;
    const [dx, dz] = [x - head.x, z - head.z];
    await page.evaluate(`${ctl}.position.set(${dx * Math.cos(a) - dz * Math.sin(a)}, 0.8, ${dx * Math.sin(a) + dz * Math.cos(a)})`);
    await expect.poll(async () => (await state(page)).standing.length).toBe(50);
  });

  test('the stick snaps 30 degrees and never slides; forward aims, and letting go lands', async ({ page }) => {
    await open(page);
    await enter(page);
    const before = (await state(page)).head;
    await stick(page, 1, 0);
    await expect.poll(async () => (await state(page)).head.yaw).toBeCloseTo(before.yaw - Math.PI / 6, 3);
    await page.waitForTimeout(1200); // held: no second turn, no movement
    const held = (await state(page)).head;
    expect(held.yaw).toBeCloseTo(before.yaw - Math.PI / 6, 3);
    expect(Math.hypot(held.x - before.x, held.z - before.z)).toBeLessThan(1e-3);
    await stick(page, 0, 0);
    await page.waitForTimeout(400);

    await aim(page, before.x + 1.5, 0, before.z - 1.5);
    await stick(page, 0, -1);
    await page.waitForTimeout(1200); // aiming moves nothing
    const aiming = (await state(page)).head;
    expect(Math.hypot(aiming.x - before.x, aiming.z - before.z)).toBeLessThan(1e-3);
    await stick(page, 0, 0);
    await expect.poll(async () => { const { head } = await state(page); return Math.hypot(head.x - before.x - 1.5, head.z - before.z + 1.5); }).toBeLessThan(0.15);
  });
});
