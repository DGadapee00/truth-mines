import * as THREE from 'three';
import type { SieveLightFile } from '../../../core/sieveLight';

/** Every numeral on one sheet, ten to a row, 121 in the last row */
export function numeralSheet(file: SieveLightFile): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 2000;
  c.height = 2200;
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  const draw = () => {
    const x = c.getContext('2d')!;
    x.fillStyle = '#000';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#fff';
    x.font = '400 96px Marcellus, Georgia, serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    file.numbers.forEach((m, i) => x.fillText(String(m.n), ((i % 10) + 0.5) * 200, (Math.floor(i / 10) + 0.5) * 200));
    tex.needsUpdate = true;
  };
  draw();
  void Promise.all([document.fonts.load('400 96px Marcellus', '0123456789'), document.fonts.load('300 58px "Cormorant Garamond"')]).then(draw).catch(() => {});
  return tex;
}
