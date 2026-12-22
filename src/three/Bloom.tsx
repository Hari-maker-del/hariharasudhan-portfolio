// Subtle bloom on the brightest light only. Capable devices only.
import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { HalfFloatType, Vector2, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export default function Bloom() {
  const { gl, scene, camera, size, viewport } = useThree();
  const fx = useMemo(() => {
    const c = new EffectComposer(gl, new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }));
    c.addPass(new RenderPass(scene, camera)); c.addPass(new UnrealBloomPass(new Vector2(4, 4), 0.32, 0.5, 1.02)); c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera]);
  useEffect(() => { fx.setPixelRatio(viewport.dpr); fx.setSize(size.width, size.height); }, [fx, size, viewport.dpr]);
  useEffect(() => () => { fx.passes.forEach(p => p.dispose()); fx.dispose(); }, [fx]);
  useFrame(() => fx.render(), 1);
  return null;
}
