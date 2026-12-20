// Plant's daylight.ls and backdrop shaders. Three's standard material
// applies the Lambert 1/pi, so the lights take linear irradiance directly.
import * as THREE from 'three';

export const lights = {
  open: { sun: 1.65, sky: 0xf5faff, ground: 0xc2bea9, fill: 2.35, scatter: 0.18 },
  forest: { sun: 2.35, sky: 0xfffdf6, ground: 0x939b82, fill: 1.55, scatter: 0 },
};

// Thin leaves transmit some of the hemisphere on the opposite side.
// Use the leaf pigment and ORM occlusion just as in Plant's light.glsl.
export function leafLight(material, transmission, scatter) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.transmissionGain = { value: transmission };
    shader.uniforms.skyScatter = scatter;
    shader.fragmentShader = 'uniform float transmissionGain, skyScatter;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
      vec3 thin = mix(diffuseColor.rgb, sqrt(max(diffuseColor.rgb, vec3(0.))), .33);
      vec3 back = getHemisphereLightIrradiance(hemisphereLights[0], -normal);
      float gain = skyScatter * transmissionGain;
      #ifdef USE_AOMAP
        gain *= ambientOcclusion;
      #endif
      outgoingLight += back * thin * (1. - clamp(diffuseColor.rgb, 0., 1.)) * gain;
      #include <opaque_fragment>`);
  };
}

// A full-screen gradient with a shadow projected onto the virtual floor.
// Bind the sun's current PCF map after the shadow pass, including on the
// first frame. The viewing ray follows orbit, pan, zoom and aspect changes.
export function studioBackdrop(sun) {
  const uniforms = {
    span: { value: 1 }, ground: { value: true }, floorY: { value: 0 },
    sunDepth: { value: null }, sunMatrix: { value: sun.shadow.matrix },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, depthWrite: false,
    vertexShader: `
      varying vec2 screen;
      varying vec3 ray;
      void main() {
        screen = uv;
        vec2 xy = position.xy / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
        ray = transpose(mat3(viewMatrix)) * vec3(xy, -1.);
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
    fragmentShader: `
      varying vec2 screen;
      varying vec3 ray;
      uniform float span, floorY;
      uniform bool ground;
      uniform highp sampler2DShadow sunDepth;
      uniform mat4 sunMatrix;
      float shadow(vec3 point) {
        float r = length(point.xz) / span;
        if (r > 1.6) return 0.;
        float contact = .62 * exp(-r*r*570.) + .22 * exp(-r*r*19.);
        vec4 h = sunMatrix * vec4(point + vec3(0., span*.0006, 0.), 1.);
        vec3 pos = h.xyz / h.w;
        if (any(lessThan(pos.xy, vec2(.05))) || any(greaterThan(pos.xy, vec2(.95)))) return contact;
        float radius = mix(.003, .033, smoothstep(0., .4, r));
        float angle = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
        vec2 v = vec2(cos(angle), sin(angle));
        float blocked = 0.;
        for (int i = 0; i < 32; i++) {
          vec2 shift = v * radius * sqrt((float(i) + .5) / 32.);
          blocked += 1. - texture(sunDepth, vec3(pos.xy + shift, min(1., pos.z - .00025)));
          v = mat2(-.73737,.67549,-.67549,-.73737) * v;
        }
        return min(.86, contact + .31 * (1. - smoothstep(.75, 1.6, r)) * blocked / 32.);
      }
      void main() {
        vec2 p = screen - vec2(.51, .39);
        float wash = (1. - smoothstep(.40, .96, screen.y)) * (1. - .50 * dot(p,p));
        vec3 surface = mix(vec3(.039,.052,.051), vec3(.265,.296,.249), wash * wash);
        if (ground && cameraPosition.y > floorY && ray.y < 0.) {
          surface *= 1. - shadow(cameraPosition + ray * ((floorY - cameraPosition.y) / ray.y));
        }
        gl_FragColor = vec4(surface, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = 1;
  backdrop.onBeforeRender = () => { uniforms.sunDepth.value = sun.shadow.map.depthTexture; };
  return backdrop;
}
