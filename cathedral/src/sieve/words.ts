import * as THREE from 'three';
import { sieve, type Line } from '../copy';

/** Words on the page for a screen, or floating faintly in the world for a headset. They fade by themselves. */
export class Words {
  private until = -1;
  private shown: Line | null = null;
  private readonly canvas = document.createElement('canvas');
  private readonly tex = new THREE.CanvasTexture(this.canvas);
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  constructor(private readonly el: HTMLElement) {
    this.canvas.width = 1024;
    this.canvas.height = 128;
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5 / 8),
      new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.mesh.renderOrder = 20;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  get text(): string {
    return this.shown?.text ?? '';
  }

  say(line: Line, now: number, seconds: number): void {
    this.shown = line;
    this.until = now + seconds;
    this.el.textContent = line.text;
    this.el.dataset.draft = String(line.draft);
    this.el.classList.remove('gone');
    const x = this.canvas.getContext('2d')!;
    x.fillStyle = '#000';
    x.fillRect(0, 0, 1024, 128);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#dfe8ff';
    x.font = '300 58px "Cormorant Garamond", Georgia, serif';
    const wide = x.measureText(line.text).width;
    if (wide > 960) x.font = `300 ${Math.floor((58 * 960) / wide)}px "Cormorant Garamond", Georgia, serif`;
    x.fillText(line.text, 512, line.draft ? 50 : 64);
    if (line.draft) {
      x.fillStyle = '#7d7147';
      x.font = '600 17px monospace';
      x.fillText('DRAFT', 512, 104);
    }
    this.tex.needsUpdate = true;
    this.mesh.position.y = NaN; // placed on the next headset frame
  }

  hush(): void {
    this.until = -1;
  }

  update(now: number, dt: number, head: { x: number; y: number; z: number; yaw: number } | null): void {
    const on = !!this.shown && now < this.until;
    if (!on && this.shown) {
      this.el.classList.add('gone');
      this.shown = null;
    }
    const m = this.mesh.material;
    m.opacity += ((on && head ? 0.85 : 0) - m.opacity) * (1 - Math.exp(-dt * 2.5));
    this.mesh.visible = !!head && m.opacity > 0.01;
    // two metres ahead of where the visitor faced when it appeared, a little below the eyes, and then it stays put
    if (on && head && Number.isNaN(this.mesh.position.y)) {
      this.mesh.position.set(head.x + 2 * Math.sin(head.yaw), head.y - 0.42, head.z + 2 * Math.cos(head.yaw));
      this.mesh.rotation.y = head.yaw + Math.PI;
    }
  }
}

/** Which way to turn to face something, or nothing when it is already ahead */
export function whichWay(yaw: number, dx: number, dz: number, halfView: number): Line | null {
  const d = Math.hypot(dx, dz) || 1;
  const ahead = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d;
  if (ahead > Math.cos(halfView)) return null;
  if (ahead < -0.5) return sieve.behind();
  return dz * Math.sin(yaw) - dx * Math.cos(yaw) > 0 ? sieve.right() : sieve.left();
}
