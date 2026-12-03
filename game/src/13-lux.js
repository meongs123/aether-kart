// 13-lux.js — luxury render layer (STANDAR §8.3): GLSL gradient sky dome.
// A big inverted sphere with a fragment shader: deep indigo zenith -> warm
// gold horizon band (the track's sky colours) + a sun disc + wide glow.
// Deterministic: no time uniform, no clock, colours come from the track data.
// The dome replaces the old canvas-gradient scene.background (render.js).
// fog:false (custom shader has no fog chunks) and depthWrite:false with
// renderOrder -1, so it always sits behind the world; radius 700 < far 800.
function hexRgb(hex) {
  return [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
}
function mix3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function buildSkyDome(track) {
  const top = mix3(hexRgb(track.sky), [0.17, 0.23, 0.43], 0.5); // dusk indigo zenith
  const mid = hexRgb(track.sky);
  const bot = hexRgb(track.skyBottom);
  const geo = new THREE.SphereGeometry(700, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      topColor: { value: new THREE.Vector3(top[0], top[1], top[2]) },
      midColor: { value: new THREE.Vector3(mid[0], mid[1], mid[2]) },
      botColor: { value: new THREE.Vector3(bot[0], bot[1], bot[2]) },
      sunDir: { value: new THREE.Vector3(0.55, 0.42, -0.72).normalize() },
      sunColor: { value: new THREE.Vector3(1.0, 0.85, 0.55) },
    },
    vertexShader: [
      'varying vec3 vDir;',
      'void main() {',
      '  vDir = normalize(position);',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  gl_Position = projectionMatrix * mv;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 topColor; uniform vec3 midColor; uniform vec3 botColor;',
      'uniform vec3 sunDir; uniform vec3 sunColor;',
      'varying vec3 vDir;',
      'void main() {',
      '  float h = clamp(vDir.y, -1.0, 1.0);',
      '  vec3 col = mix(botColor, midColor, smoothstep(-0.05, 0.28, h));',
      '  col = mix(col, topColor, smoothstep(0.28, 0.75, h));',
      '  float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);',
      '  col += sunColor * (pow(s, 220.0) * 1.4 + pow(s, 18.0) * 0.38 + pow(s, 4.0) * 0.12);',
      '  gl_FragColor = vec4(col, 1.0);',
      '}',
    ].join('\n'),
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.renderOrder = -1;
  dome.userData.isSkyDome = true;
  return dome;
}
