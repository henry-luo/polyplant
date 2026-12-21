// Reuse the Plant shaders shipped with the landscape meshes. Map Lambda
// scene uniforms to three.js, then encode linear output for the active target.
import * as THREE from 'three';

const aliases = `
#define model_matrix modelMatrix
#define view_matrix viewMatrix
#define projection_matrix projectionMatrix
#define camera_position cameraPosition
#define instance_matrix instanceMatrix
#define fragment_color gl_FragColor
`;
const vertex = `
attribute vec3 plantTint;
#ifdef BARK
attribute vec3 joint;
attribute float youngSkin;
out vec3 parentChart;
out float skin;
#endif
#ifdef RIND
out vec3 rindPosition;
#endif
out vec3 world,plantNormal,pigment;
out vec2 texcoord;
uniform float seconds, wind;
void main() {
  mat4 pose=modelMatrix;
  #ifdef USE_INSTANCING
    pose*=instanceMatrix;
  #endif
  vec3 p=position;
  #ifdef CANOPY
    // Bend about each planted root. A spatial wave couples neighbouring
    // crowns and the finer flutter increases towards the shoot tips.
    float phase=dot(pose[3].xz,vec2(.78,.47));
    float h=max(p.y,0.);
    float sway=sin(1.5*seconds+phase)+.32*sin(2.8*seconds+phase*.8);
    p.x+=wind*h*.041*sway;
    #ifndef BARK
      p.xz+=wind*min(h,1.)*.022*vec2(sin(dot(p,vec3(3.))+4.*seconds+phase),cos(h*6.+3.*seconds+phase));
    #endif
  #endif
  world=(pose*vec4(p,1.)).xyz;
  plantNormal=normalize(transpose(inverse(mat3(pose)))*normal);
  pigment=plantTint;
  #ifdef CANOPY
    pigment*=vec3(.97,1.,1.05)*(.98+.17*normalize(instanceMatrix[0].xz).x);
  #endif
  #ifdef BARK
    parentChart=joint;
    skin=youngSkin;
  #endif
  #ifdef RIND
    rindPosition=p;
  #endif
  texcoord=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;

const uniforms = values => Object.fromEntries(Object.entries(values).map(([k, value]) => [k, { value }]));
const irradiance = (rgb, intensity) => new THREE.Color(rgb).multiplyScalar(intensity);
export function daylight({ site, view }, sun, clock, reflection) {
  const wind = view.wind.strength;
  return {
    ...uniforms({
      sunDirection: new THREE.Vector3(...site.sun).normalize(),
      sunColour: irradiance(0xfff3d7, view.sunIntensity), skyColour: irradiance(0xe5f5ff, view.skyIntensity),
      groundColour: irradiance(0xffddbf, view.groundBounceIntensity), plantExposure: view.exposure,
      scene_shadow_matrix: sun.shadow.matrix, scene_shadow_map: null, scene_shadow_active: 1,
      scene_shadow_size: sun.shadow.mapSize.x, normalBias: Math.min(.033, site.spacing * .008),
      hazeRange: site.hazeRange, hazeColour: site.hazeColour?.map(v => v / 255) ??
        new THREE.Color(view.background).convertLinearToSRGB(),
      wind, breeze: wind, bloomWind: .08 * wind, grassWind: .29 * wind,
      reflectionMap: reflection?.texture, rockArea: [-22, -12, 20, 38],
    }),
    seconds: clock, tide: clock, lakeTime: clock, bloomTime: clock, grassTime: clock,
  };
}

export function material(glsl, id, shared, draw, maps) {
  const { kind, name } = draw;
  const flags = { STAND: 1 };
  let vs = vertex, fs;
  const values = { ...maps };
  switch (kind) {
    case 'wood':
    case 'foliage':
      flags.CANOPY = 1;
      if (maps.normalMap) flags.RELIEF = 1;
      if (kind === 'wood') {
        flags.BARK = flags.LAYERED_BARK = 1;
        values.barkDepth = .009;
        fs = glsl['bark.frag'];
      } else {
        Object.assign(values, { leafTransmission: draw.transmission, leafOpacity: 1, baseRoughness: draw.roughness, undersideMix: 0 });
        fs = glsl['leaf.frag'];
      }
      break;
    case 'fruit':
      flags.RIND = 1;
      values.rindFinish = draw.rind;
      fs = glsl['rind.frag'];
      break;
    case 'card':
      flags.PLANT_COVERAGE = 1;
      if (name === 'Cosmos') flags.COSMOS = 1;
      values.cutoff = draw.cutoff;
      values.span = draw.span;
      vs = glsl['lakeside_bloom.vert'];
      fs = glsl['lakeside_bloom.frag'];
      break;
    case 'flower':
      values.species = draw.species;
      vs = 'attribute vec3 plantTint;\n' + glsl['lagoon_flower.vert'];
      fs = glsl['lagoon_flower.frag'];
      break;
    case 'grass':
      vs = 'attribute vec3 plantTint;\n' + glsl['grass.vert'];
      fs = glsl['ground.frag'];
      break;
    case 'rock':
      flags.SHORE = flags.RELIEF = 1;
      values.waterLevel = id === 'autumn' ? -10 : -.38;
      values.polished = name === 'River Basalt' ? 1 : 0;
      values.stoneTint = values.polished ? [1.95, 1.84, 1.73] : name === 'Granite Boulder' ? [.49, .54, .60] : [.58, .64, .7];
      fs = glsl['lakeside_rock.frag'];
      break;
    case 'ground':
      flags.SHORE = 1;
      fs = (id === 'lakeside' ? '' : glsl.lagoon_noise) + glsl[id + '.frag'];
      break;
    case 'sky':
      vs = 'out vec3 world; void main(){ world=position+cameraPosition; gl_Position=projectionMatrix*viewMatrix*vec4(world,1.); }';
      fs = glsl.lagoon_noise + glsl['lagoon_sky.frag'];
      break;
  }
  const lighting = kind === 'sky' ? '' : glsl.display + glsl.light;
  const mat = new THREE.ShaderMaterial({
    name: name ?? kind, uniforms: { ...shared, ...uniforms(values) }, defines: flags,
    vertexShader: aliases + vs,
    fragmentShader: aliases + `
      precision highp sampler2DShadow;
      uniform mat4 projectionMatrix;
      #define main shadePlant
      ${lighting}
      ${fs}
      #undef main
      void main() {
        shadePlant();
        #include <colorspace_fragment>
      }`,
    side: kind === 'ground' ? THREE.FrontSide : THREE.DoubleSide,
    transparent: kind === 'card', premultipliedAlpha: kind === 'card', forceSinglePass: true,
  });
  return mat;
}
