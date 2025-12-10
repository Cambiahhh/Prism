import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface OrbProps {
  hue: number;
  turbulence: number;
}

const vertexShader = `
uniform float uTime;
uniform float uTurbulence;
varying vec2 vUv;
varying float vDisplacement;
varying vec3 vNormal;
varying vec3 vViewPosition;

// Simplex Noise (Clean & Performant)
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) { 
  const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
  const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy) );
  vec3 x0 = v - i + dot(i, C.xxx) ;
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min( g.xyz, l.zxy );
  vec3 i2 = max( g.xyz, l.zxy );
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i); 
  vec4 p = permute( permute( permute( 
             i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0 )) 
           + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
  float n_ = 0.142857142857;
  vec3  ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_ );
  vec4 x = x_ *ns.x + ns.yyyy;
  vec4 y = y_ *ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4( x.xy, y.xy );
  vec4 b1 = vec4( x.zw, y.zw );
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
  vec3 p0 = vec3(a0.xy,h.x);
  vec3 p1 = vec3(a0.zw,h.y);
  vec3 p2 = vec3(a1.xy,h.z);
  vec3 p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), 
                                dot(p2,x2), dot(p3,x3) ) );
}

void main() {
  vUv = uv;
  vNormal = normalize(normalMatrix * normal);
  
  // Dynamic turbulence parameters
  float noiseFreq = 1.0 + uTurbulence * 3.0;
  float noiseAmp = 0.1 + uTurbulence * 0.5;
  float speed = uTime * (0.2 + uTurbulence * 1.0);

  float noise = snoise(position * noiseFreq + vec3(speed));
  
  vDisplacement = noise;
  vec3 newPosition = position + normal * (noise * noiseAmp);
  
  vec4 mvPosition = modelViewMatrix * vec4(newPosition, 1.0);
  vViewPosition = -mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
}
`;

const fragmentShader = `
uniform float uHue;
uniform float uTurbulence;
varying float vDisplacement;
varying vec3 vNormal;
varying vec3 vViewPosition;

vec3 hsv2rgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

void main() {
    vec3 viewDir = normalize(vViewPosition);
    vec3 normal = normalize(vNormal);

    // Color logic
    float h = uHue + vDisplacement * 0.15; // More color variation
    float s = 0.6 + uTurbulence * 0.4;
    float v = 0.8 + vDisplacement * 0.3;

    vec3 baseColor = hsv2rgb(vec3(h, s, v));
    
    // Fresnel Effect for "Glassy/Nebula" feel
    float fresnel = pow(1.0 - dot(viewDir, normal), 2.5);
    
    // Inner Glow
    float glow = pow(0.6 - dot(normal, viewDir), 3.0);

    // Composition
    vec3 finalColor = mix(baseColor, vec3(1.0), fresnel * 0.4);
    finalColor += baseColor * glow * 1.5; // Add radioactive glow

    gl_FragColor = vec4(finalColor, 0.7 + uTurbulence * 0.3); // Transparency
}
`;

const Orb: React.FC<OrbProps> = ({ hue, turbulence }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { viewport } = useThree();
  
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uHue: { value: hue },
    uTurbulence: { value: turbulence }
  }), []);

  useFrame((state) => {
    if (meshRef.current) {
      const material = meshRef.current.material as THREE.ShaderMaterial;
      material.uniforms.uTime.value = state.clock.getElapsedTime();
      
      // Interpolate for smoothness
      material.uniforms.uHue.value = THREE.MathUtils.lerp(material.uniforms.uHue.value, hue, 0.05);
      material.uniforms.uTurbulence.value = THREE.MathUtils.lerp(material.uniforms.uTurbulence.value, turbulence, 0.05);
      
      // Gentle floating rotation
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.15;
    }
  });

  // Responsive scaling based on viewport width
  const scale = Math.min(viewport.width, viewport.height) * 0.35;

  return (
    <mesh ref={meshRef} scale={[scale, scale, scale]}>
      <sphereGeometry args={[1, 128, 128]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent={true}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

export default Orb;
