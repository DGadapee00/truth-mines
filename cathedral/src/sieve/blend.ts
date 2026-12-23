import * as THREE from 'three';

/** Light laid over light. `add` for the look that ends in bloom; `screen` for the headset, where it must not burn out. */
export const BlendFactors = {
  add: { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const,
  screen: { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor } as const,
};
