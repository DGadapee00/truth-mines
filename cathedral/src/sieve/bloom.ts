import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/** The computer's picture: bloom, then tone, a soft vignette and a little grain so dark skies do not band */
export function bloomPicture(renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) {
  // The scene is smoothed in a target of its own. A smoothed target cannot be drawn onto twice here:
  // super-three discards its samples once they are resolved, and bloom would land on black.
  const smooth = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }));
  composer.addPass(new TexturePass(smooth.texture));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.62, 0.72, 0.32));
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, t: { value: 0 }, open: { value: 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float t,open;varying vec2 u;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}
    void main(){vec3 c=texture2D(tDiffuse,u).rgb;vec2 q=u-.5;c*=1.-dot(q,q)*.75;c=aces(c*1.35)*open;
     c=pow(c,vec3(1./2.2));c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.014;gl_FragColor=vec4(c,1.);}`,
  });
  composer.addPass(grade);
  return {
    size(w: number, h: number, ratio: number) {
      smooth.setSize(Math.floor(w * ratio), Math.floor(h * ratio));
      composer.setPixelRatio(ratio);
      composer.setSize(w, h);
    },
    render(now: number) {
      grade.uniforms.t!.value = now;
      grade.uniforms.open!.value = Math.min(1, now / 2.5);
      renderer.setRenderTarget(smooth);
      renderer.render(scene, cam);
      renderer.setRenderTarget(null);
      composer.render();
    },
  };
}
