// Shaders du globe : jour/nuit avec lumières des villes, reflets sur les océans,
// nuages éclairés par le soleil, halo atmosphérique et arcs lumineux animés.

export const earthVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPosW = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const earthFragment = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform sampler2D waterMap;
  uniform vec3 sunDir;
  uniform float opacity;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;

  void main() {
    vec3 n = normalize(vNormalW);
    vec3 viewDir = normalize(cameraPosition - vPosW);
    float d = dot(n, sunDir);
    float dayMix = smoothstep(-0.18, 0.28, d);

    vec3 day = texture2D(dayMap, vUv).rgb * (0.25 + 1.05 * max(d, 0.0));
    vec3 night = texture2D(nightMap, vUv).rgb * vec3(1.0, 0.78, 0.5) * 1.9;
    vec3 color = mix(night, day, dayMix);

    // reflet du soleil sur l'eau
    float water = texture2D(waterMap, vUv).r;
    vec3 refl = reflect(-sunDir, n);
    float spec = pow(max(dot(refl, viewDir), 0.0), 70.0) * water * dayMix;
    color += vec3(1.0, 0.86, 0.66) * spec * 0.3;

    // liseré atmosphérique
    float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
    color += vec3(0.32, 0.56, 1.0) * rim * (0.25 + 0.75 * dayMix);

    gl_FragColor = vec4(color, opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const cloudsFragment = /* glsl */ `
  uniform sampler2D cloudMap;
  uniform vec3 sunDir;
  uniform float opacity;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;

  void main() {
    vec3 n = normalize(vNormalW);
    float d = dot(n, sunDir);
    float lit = 0.08 + 0.92 * smoothstep(-0.15, 0.4, d);
    float a = texture2D(cloudMap, vUv).r;
    gl_FragColor = vec4(vec3(lit), a * 0.82 * opacity * (0.25 + 0.75 * lit));
    #include <colorspace_fragment>
  }
`;

export const atmosphereVertex = /* glsl */ `
  varying vec3 vNormalV;
  void main() {
    vNormalV = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const atmosphereFragment = /* glsl */ `
  uniform vec3 glowColor;
  uniform float opacity;
  varying vec3 vNormalV;
  void main() {
    float intensity = pow(0.68 - dot(vNormalV, vec3(0.0, 0.0, 1.0)), 3.2);
    gl_FragColor = vec4(glowColor, 1.0) * intensity * opacity;
  }
`;

export const arcVertex = /* glsl */ `
  varying float vProgress;
  void main() {
    vProgress = uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const arcFragment = /* glsl */ `
  uniform float time;
  uniform float draw;       // 0 → 1 : tracé initial de l'arc
  uniform float highlight;  // 0 → 1 : survol
  uniform float offset;
  uniform vec3 colorA;
  uniform vec3 colorB;
  varying float vProgress;

  void main() {
    if (vProgress > draw) discard;
    // impulsion lumineuse qui voyage vers la destination
    float pulse = fract(vProgress * 1.6 - time * 0.35 + offset);
    float head = smoothstep(0.82, 1.0, pulse);
    float base = 0.22 + 0.5 * highlight;
    vec3 color = mix(colorA, colorB, vProgress);
    color = mix(color, vec3(1.0, 0.95, 0.85), highlight * 0.45);
    float alpha = base + head * (0.9 + highlight);
    // fondu aux extrémités
    alpha *= smoothstep(0.0, 0.04, vProgress) * (1.0 - smoothstep(0.96, 1.0, vProgress) * 0.5);
    gl_FragColor = vec4(color * (1.0 + head * 1.5), alpha);
  }
`;
