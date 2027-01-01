// The globe: a matte relief model with resin-clear seas, lit like an object on a table.
//
// Every vertex of the plate mesh knows its plate. Each frame the site hands the graphics chip one
// rotation per plate, in a small texture, and the vertex shader turns each vertex by its plate's
// rotation. The picture on the surface is looked up from where each point sits today, so land and
// sea floor ride with their plates.
//
// The picture has two sources. Today's surface is a painted relief picture. For the past, a stack of
// small height pictures, one per map age, says how high or deep each piece of ground was then; the
// shader reads the two ages either side of the moment on screen, blends the heights, and tints and
// shades the result. Blending heights, not colors, is what makes a shoreline move instead of fade.
//
// Axes: x points at longitude 0 on the equator, y at 90 degrees east, z at the north pole.

import { FLOOR_AGE_STOPS, LAND_EXAGGERATION, LAND_STOPS, SEA_EXAGGERATION, SEA_STOPS, rampGlsl } from './tints.js';
import { outlineStrength } from './outlines.js';
import {
  BufferAttribute, BufferGeometry, DataTexture, FloatType, FrontSide, GLSL3, LinearFilter,
  LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, NearestFilter, NoColorSpace, PerspectiveCamera,
  RGBAFormat, RepeatWrapping, ClampToEdgeWrapping, Scene, ShaderMaterial, SphereGeometry, TextureLoader,
  DataArrayTexture, RedFormat, UnsignedByteType, Vector2, Vector3, WebGLRenderer,
} from 'three';

const FOV = 26;
const MAX_PLATES = 512;
const FADE_MYR = 1.5;                 // new crust fades in over this long, so strips do not pop
const MAPS_IN_S = 0.5;                // the old maps fade in over this long when they arrive
const PLATES_IN_S = 0.35;             // the plates view comes and goes over this long
const PAST_BY_MYR = 3;                // by this age the picture is built from the old heights alone
const FUTURE_BY_MYR = 3;              // by this far ahead the sketch has taken over from today's globe
const BLOCKS = 10;                    // the scenarios move this many blocks of continent
const STROKE_PX = 6;                  // screen pixels between pencil strokes, at the least

// Studio light from the upper left, a little in front. Given in view space, so it stays put as the globe turns.
const LIGHT = new Vector3(-0.52, 0.58, 0.63).normalize();

const SHARED = /* glsl */ `
  uniform vec3 uLight;
  uniform float uShine;
  const vec3 LUMA = vec3(0.299, 0.587, 0.114);
  uniform float uDensity;        // the display's pixels to one screen pixel
  uniform float uLatitude;       // 1 draws the latitude lines, 0 leaves them out
  uniform sampler2D uPlateMap;   // each plate filled with its tint, as a flat picture of the globe at this age
  uniform float uPlates;         // 0 shows the terrain, 1 the plates view
  uniform float uFloor;          // within the plates view: 1 colors the sea floor by its age, and the plates give up their tints
  const float MINOR_PX = 0.75;
  const float EQUATOR_PX = 1.15;
  vec3 light(vec3 color, vec3 n, float wet) {
    float lit = max(dot(n, uLight), 0.0);
    vec3 c = color * (0.84 + 0.22 * lit);
    c *= 0.64 + 0.36 * pow(max(n.z, 0.0), 0.45);          // the edge of the ball falls into shade
    float r = 2.0 * dot(n, uLight) * n.z - uLight.z;        // the light's mirror image, as the eye sees it
    float gloss = pow(max(r, 0.0), 90.0) * 0.20 + pow(max(r, 0.0), 6.0) * 0.10;
    return c + gloss * wet * uShine * (1.0 - 0.85 * uPlates);
  }
  // While the sea floor is colored by its age, everything without an age is one of two quiet tones:
  // land, and water. The water is shelf seas, which lie on continents, and sea floor that has since sunk.
  const vec3 NO_AGE_LAND = vec3(0.925, 0.915, 0.885);
  const vec3 NO_AGE_SEA = vec3(0.775, 0.810, 0.825);
  // The terrain as a pale cast of itself, its shading kept.
  vec3 paleCast(vec3 c) {
    return mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), vec3(0.98, 0.975, 0.96), 0.68);
  }
  // The plates view: the terrain steps back to a pale cast of itself, its shading kept, and each
  // plate takes its tint. world: where this spot is on the globe at the age shown. sea: 1 on water, 0 on land.
  vec3 platesView(vec3 c, vec3 world, float sea) {
    if (uPlates <= 0.0) return c;
    vec2 uv = vec2(atan(world.y, world.x) / 6.28318530718 + 0.5, asin(clamp(world.z, -1.0, 1.0)) / 3.14159265359 + 0.5);
    // Two meanings of color on one globe would be one too many. While the sea floor is colored by its age,
    // the plates give up their tints.
    vec3 tint = mix(textureLod(uPlateMap, uv, 0.0).rgb, mix(NO_AGE_LAND, NO_AGE_SEA, sea), uFloor);
    return mix(c, paleCast(c) * mix(vec3(1.0), tint, 0.88) * 1.08, uPlates);
  }
  // Latitude lines, the same width at any zoom: the equator, and lighter circles every 30 degrees.
  // Only latitude is drawn. In this reference frame it is the one coordinate that is known through
  // deep time; a full grid would suggest that east-west position is known too.
  // The width is in screen pixels, not the display's own, so a line is no thinner on a dense screen.
  float lineAt(float lat, float at, float width) {
    float d = abs(lat - at) / max(fwidth(lat), 1e-5);
    float reach = 0.5 * width * uDensity;
    return 1.0 - smoothstep(reach - 0.5, reach + 0.5, d);
  }
  // They are drawn in the sea's blue over light ground and in paper over dark, never in ink: ink is
  // for today's borders and coasts, and a circle of latitude must not pass for a border.
  vec3 latitudeLines(vec3 c, vec3 world) {
    if (uLatitude <= 0.0) return c;
    float lat = degrees(asin(clamp(world.z, -1.0, 1.0)));
    float minor = max(max(lineAt(lat, 30.0, MINOR_PX), lineAt(lat, -30.0, MINOR_PX)), max(lineAt(lat, 60.0, MINOR_PX), lineAt(lat, -60.0, MINOR_PX)));
    float light = smoothstep(0.36, 0.5, dot(c, vec3(0.299, 0.587, 0.114)));
    vec3 tone = mix(vec3(0.984, 0.980, 0.969), vec3(0.078, 0.345, 0.420), light);
    c = mix(c, tone, uLatitude * minor * mix(0.46, 0.68, light));
    return mix(c, tone, uLatitude * lineAt(lat, 0.0, EQUATOR_PX) * mix(0.62, 0.86, light));
  }
`;

// Reading the old height pictures: the tints, the byte-to-meters rule, and the relief shading.
const PAST = /* glsl */ `
  uniform vec3 uLayers;          // the pictures either side of this moment, and how far between them
  uniform float uMaps;           // rises to 1 once the pictures for this moment have arrived
  uniform float uPast;           // 0: today's painted relief. 1: the picture built from the old heights
  uniform float uZMax;
  uniform float uDetail;
${rampGlsl('landTint', LAND_STOPS)}
${rampGlsl('seaTint', SEA_STOPS)}
  // A stored byte as a height in meters: fine steps near sea level, coarse far from it.
  float meters(float stored) {
    float s = (stored * 255.0 - 128.0) / 127.0;
    return sign(s) * s * s * uZMax;
  }
  // Height in meters at a spot of a stack of pictures, some part of the way from the earlier age to the
  // later. Each age is turned into meters first and the meters are blended, so a shore crosses a
  // spot when the blended height does, not when the stored bytes do.
  float heightIn(sampler2DArray pictures, vec2 uv, float part) {
    return mix(meters(texture(pictures, vec3(uv, uLayers.x)).r), meters(texture(pictures, vec3(uv, uLayers.y)).r), part);
  }
  // How brightly a slope is lit from the north-west of its own map, the way printed relief maps are.
  float shade(vec2 slope, float exaggeration) {
    vec3 n = normalize(vec3(-slope.x * exaggeration, -slope.y * exaggeration, 1.0));
    return clamp(dot(n, vec3(-0.5, 0.5, 0.7071)), 0.0, 1.0) - 0.7071;
  }
  float seaShine(float z, float land) {
    return (1.0 - land) * (0.25 + 0.75 * sqrt(clamp(-z / 6000.0, 0.0, 1.0)));
  }
  const vec3 ICE_TINT = vec3(0.957, 0.965, 0.961);
`;

const PLATE_VERTEX = /* glsl */ `
  in float aPlate;
  in float aUntil;
  in float aSince;
  uniform sampler2D uRotations;
  uniform float uAge;
  uniform float uAgeScale;
  out vec3 vPresent;
  out vec3 vWorld;
  out vec3 vNormal;
  out float vAlpha;
  vec3 turn(vec4 q, vec3 v) {
    vec3 t = 2.0 * cross(q.xyz, v);
    return v + q.w * t + cross(q.xyz, t);
  }
  void main() {
    vec3 p = normalize(position);
    vec4 q = texelFetch(uRotations, ivec2(int(aPlate + 0.5), 0), 0);
    float until = aUntil / uAgeScale;
    float since = aSince / uAgeScale;
    float alpha = 1.0 - smoothstep(until, until + ${FADE_MYR.toFixed(1)}, uAge);
    if (since > 0.0) alpha *= smoothstep(since - ${FADE_MYR.toFixed(1)}, since, uAge);
    if (q.w > 1.5) alpha = 0.0;                              // the model has no rotation this far back
    vec3 world = q.w > 1.5 ? p : turn(q, p);
    vPresent = p;
    vWorld = world;
    vNormal = mat3(viewMatrix) * world;
    vAlpha = alpha;
    gl_Position = alpha <= 0.002 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const PLATE_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp sampler2DArray;
  uniform sampler2D uRelief;
  uniform sampler2D uWater;
  uniform sampler2DArray uHeights;
  uniform sampler2DArray uKnown;
  uniform sampler2D uOutlines;   // today's coasts and borders, as signed distances in kilometers
  uniform vec3 uOutline;         // how strongly to draw coasts and borders, 0 to 1 each, and the distance a full byte stands for
  uniform vec2 uPixel;           // one pixel of a height picture, as a share of the picture
  uniform float uLod;
  uniform float uAge;
  uniform sampler2D uFloorAge;   // today's sea floor and its age, laid out as the relief picture is (pipeline/floor_age.py)
  uniform float uFloorStep;      // million years to one step of that picture's red channel
${rampGlsl('floorTint', FLOOR_AGE_STOPS)}
  in vec3 vPresent;
  in vec3 vWorld;
  in vec3 vNormal;
  in float vAlpha;
  out vec4 fragColor;
  ${SHARED}
  ${PAST}
  // x: how far the old maps are used here, 0 to 1. y: how much of an ice sheet lay here, 0 to 1.
  // z: how far toward the later age the height is taken.
  // Where only one of the two ages has a reading, the other holds a placeholder depth. It must not
  // pull the height toward itself and draw a sea that was never mapped: the height comes from the
  // age that has a reading, and the old-map picture as a whole fades toward today's surface instead.
  vec3 knownAndIce(vec2 uv) {
    float a = texture(uKnown, vec3(uv, uLayers.x)).r * 255.0;
    float b = texture(uKnown, vec3(uv, uLayers.y)).r * 255.0;
    float ice = mix(max(a - 1.0, 0.0), max(b - 1.0, 0.0), uLayers.z) / 254.0;
    float early = smoothstep(0.25, 0.75, min(a, 1.0)) * (1.0 - uLayers.z);
    float late = smoothstep(0.25, 0.75, min(b, 1.0)) * uLayers.z;
    return vec3(early + late, smoothstep(0.3, 0.7, ice), late / max(early + late, 1e-4));
  }
  void main() {
    vec3 p = normalize(vPresent);
    float lat = asin(clamp(p.z, -1.0, 1.0));
    vec2 uv = vec2(atan(p.y, p.x) / 6.28318530718 + 0.5, 0.5 - lat / 3.14159265359);
    vec3 color = textureLod(uRelief, uv, uLod).rgb;
    float wet = textureLod(uWater, uv, max(uLod - 1.0, 0.0)).r;
    // Before the record of ancient shorelines begins, only the blocks are known: flat tones, no relief.
    vec3 plain = mix(vec3(0.886, 0.855, 0.757), mix(vec3(0.60, 0.80, 0.78), vec3(0.24, 0.52, 0.59), smoothstep(0.25, 0.8, wet)), step(0.04, wet));
    float shine = smoothstep(0.05, 0.3, wet);
    float ice = 0.0;
    vec2 slope = vec2(0.0);
    if (uMaps > 0.0) {
      vec3 mask = knownAndIce(uv);
      float past = uPast * uMaps * mask.x;                    // no reading: today's surface stays, carried back
      float z = heightIn(uHeights, uv, mask.z);
      // Slopes, east and north, in meters per meter. Near the poles of the map a pixel covers little
      // ground east to west, so the step is widened there to span the same ground as anywhere else.
      float narrow = max(cos(lat), 0.08);
      vec2 east = vec2(uPixel.x / narrow, 0.0);
      vec2 north = vec2(0.0, -uPixel.y);
      slope = vec2(
        (heightIn(uHeights, uv + east, mask.z) - heightIn(uHeights, uv - east, mask.z)) / (4.0 * 3.14159265359 * 6371000.0 * east.x * max(cos(lat), 0.02)),
        (heightIn(uHeights, uv + north, mask.z) - heightIn(uHeights, uv - north, mask.z)) / (2.0 * 3.14159265359 * 6371000.0 * uPixel.y));
      float land = clamp(z / max(fwidth(z), 1.0) + 0.5, 0.0, 1.0);        // a shoreline about a pixel soft
      vec3 dry = landTint(max(z, 0.0)) * (0.80 + 0.62 * shade(slope, ${(LAND_EXAGGERATION * 3).toFixed(1)}));
      vec3 sea = seaTint(max(-z, 0.0)) * (0.92 + 0.55 * shade(slope, ${(SEA_EXAGGERATION * 3).toFixed(1)}));
      // Sea floor that still exists keeps its measured shapes as it rides back. The old maps give its
      // depth then, far too coarsely for a seamount; today's picture has the shapes. So what today's
      // picture shows beyond a broad blur of itself, the ridges, fracture zones and seamount chains,
      // is laid over the old sea. Only well out from today's shores, where that blur is all water.
      float shapes = clamp(dot(color, LUMA) / max(dot(textureLod(uRelief, uv, uLod + 3.0).rgb, LUMA), 0.04), 0.55, 1.7);
      float openSea = smoothstep(0.42, 0.62, textureLod(uWater, uv, uLod + 2.0).r);
      sea *= mix(1.0, shapes, openSea);
      color = mix(color, mix(sea, dry, land), past);
      shine = mix(shine, seaShine(z, land), past);
      ice = mask.y * uMaps;
    }
    color = mix(plain, color, uDetail);
    // An ice sheet: white, with a little of the ground's shape showing through.
    vec3 frozen = ICE_TINT * (0.93 + 0.5 * shade(slope, ${(LAND_EXAGGERATION * 1.5).toFixed(1)}));
    color = mix(color, frozen, ice * uDetail);
    shine *= 1.0 - ice;
    vec3 terrain = color;
    color = platesView(color, normalize(vWorld), smoothstep(0.02, 0.2, shine));      // water has a shine of its own, and land none
    if (uFloor * uPlates > 0.0) {
      // The sea floor by its age. The picture is a map of today, and rides back on the plates with the
      // floor it describes. So a strip's age at the time shown is its age today less the time gone back.
      // Floor that has since sunk is on no plate here: the pass under this one draws it, without a color.
      vec2 floorAge = textureLod(uFloorAge, uv, uLod).rg;
      float then = max(floorAge.r * 255.0 * uFloorStep - max(uAge, 0.0), 0.0);
      float isFloor = smoothstep(0.35, 0.65, floorAge.g);
      color = mix(color, paleCast(terrain) * floorTint(then) * 1.06, isFloor * uFloor * uPlates);
    }
    if (uOutline.x + uOutline.y > 0.0) {
      // Today's coasts and borders, carried on the plates. The picture says how far the nearest line
      // is; a line is drawn where that is under about a pixel on the screen, in ink on light ground
      // and in paper on dark. Borders are drawn on today's land only, and stop short of the coast.
      vec3 km = (texture(uOutlines, uv).rgb * 255.0 - 128.0) / 127.0 * uOutline.z;
      float perPixel = max(length(dFdx(vWorld)), length(dFdy(vWorld))) * 6371.0;
      // The picture stores no distance beyond a cap. On a small globe, or near the globe's edge, one
      // pixel can span more ground than the cap, and a capped reading would pass for "a line is near".
      // So a reading near the cap never draws a line, and "inland" is judged within what is stored.
      float far = uOutline.z * 0.9;
      float coast = (1.0 - smoothstep(0.3, 1.1, abs(km.r) / perPixel)) * (1.0 - smoothstep(0.8 * far, far, abs(km.r)));
      float inland = smoothstep(min(1.2 * perPixel, 0.4 * far), min(2.6 * perPixel, 0.8 * far), -km.r);
      float nearest = min(abs(km.g), abs(km.b));
      float border = (1.0 - smoothstep(0.15, 0.85, nearest / perPixel)) * (1.0 - smoothstep(0.8 * far, far, nearest)) * inland;
      float bright = dot(color, vec3(0.299, 0.587, 0.114));
      vec3 tone = mix(vec3(0.984, 0.980, 0.969), vec3(0.106, 0.114, 0.118), smoothstep(0.36, 0.5, bright));
      color = mix(color, tone, max(coast * 0.5 * uOutline.x, border * 0.4 * uOutline.y));
    }
    fragColor = vec4(light(latitudeLines(color, normalize(vWorld)), normalize(vNormal), shine), vAlpha);
  }
`;

const BASE_VERTEX = /* glsl */ `
  out vec3 vNormal;
  out vec3 vWorld;
  void main() {
    vWorld = normalize(position);
    vNormal = mat3(viewMatrix) * normalize(position);
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

// Under the plates: the cracks between them, and sea floor that has since sunk into the mantle.
// Both are filled from the old maps by the pipeline (base.py), smoother the farther from any plate.
// This picture is in the globe's own frame and rides nothing, so it carries no relief shading: a
// shaded ridge that stood still while the plates moved would look like a fault in the globe.
const BASE_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp sampler2DArray;
  uniform sampler2DArray uFill;
  uniform sampler2DArray uFillIce;
  in vec3 vNormal;
  in vec3 vWorld;
  out vec4 fragColor;
  ${SHARED}
  ${PAST}
  void main() {
    vec3 w = normalize(vWorld);
    vec3 color = vec3(0.118, 0.392, 0.467);
    float shine = 1.0;
    if (uMaps > 0.0) {
      vec2 uv = vec2(atan(w.y, w.x) / 6.28318530718 + 0.5, 0.5 - asin(clamp(w.z, -1.0, 1.0)) / 3.14159265359);
      float z = heightIn(uFill, uv, uLayers.z);
      float land = clamp(z / max(fwidth(z), 1.0) + 0.5, 0.0, 1.0);
      float ice = smoothstep(0.3, 0.7, mix(texture(uFillIce, vec3(uv, uLayers.x)).r, texture(uFillIce, vec3(uv, uLayers.y)).r, uLayers.z));
      vec3 filled = mix(mix(seaTint(max(-z, 0.0)) * 0.92, landTint(max(z, 0.0)) * 0.80, land), ICE_TINT * 0.93, ice);
      float on = uPast * uDetail * uMaps;
      color = mix(color, filled, on);
      shine = mix(shine, seaShine(z, land) * (1.0 - ice), on);
    }
    fragColor = vec4(light(latitudeLines(platesView(color, w, smoothstep(0.02, 0.2, shine)), w), normalize(vNormal), shine), 1.0);
  }
`;

// The future: a pencil sketch on paper, not a relief model. The scenarios say where ten blocks of
// continent go, and nothing about shores, mountains or sea floor, so the globe stops showing any.
//
// There is no mesh for it. For every pixel the shader asks each block "is your ground here?": it
// turns the pixel back by that block's rotation and looks up whether today's ground at that spot
// rides the block. Land is today's land, carried along; strokes of hatching are fixed to each block
// and turn with it. Where two blocks answer yes the strokes cross: the published blocks are rigid
// and run into each other, and the drawing shows that instead of hiding it.
const FUTURE_VERTEX = /* glsl */ `
  out vec3 vNormal;
  out vec3 vWorld;
  out vec3 vView;
  void main() {
    vWorld = normalize(position);
    vNormal = mat3(viewMatrix) * normalize(position);
    vec4 seen = viewMatrix * vec4(position, 1.0);
    vView = seen.xyz;
    gl_Position = projectionMatrix * seen;
  }
`;

const FUTURE_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp sampler2DArray;
  uniform sampler2DArray uBlocks;            // one picture per block: full where today's ground rides it
  uniform vec4 uBlockTurn[${BLOCKS}];        // where each block has been turned to
  uniform vec3 uBlockGrain[${BLOCKS}];       // the direction of each block's pencil strokes
  uniform vec4 uBlockCap[${BLOCKS}];         // a circle that holds all of each block's ground: its middle, and the cosine of its reach
  uniform float uFuture;                     // 0: today's globe shows. 1: the sketch
  uniform vec2 uStrokes;                     // strokes to one radius of the globe, and how far the finer set between them has come in
  uniform float uRim;                        // how near the edge of the ball the pencil ring is drawn
  uniform float uHasOutlines;
  uniform float uStepBack;                   // 1 while the plates view draws over the sketch: its own lines step back
  uniform sampler2D uWater;
  uniform sampler2D uOutlines;
  uniform vec3 uOutline;
  uniform float uLod;
  in vec3 vNormal;
  in vec3 vWorld;
  in vec3 vView;
  out vec4 fragColor;
  ${SHARED}
  const vec3 PAPER = vec3(0.984, 0.980, 0.969);
  const vec3 PENCIL = vec3(0.165, 0.176, 0.184);
  const vec3 WASH = vec3(0.792, 0.857, 0.875);
  // Undo a turn: where on today's globe is the ground that q carries to v?
  vec3 turnBack(vec4 q, vec3 v) {
    vec3 t = 2.0 * cross(v, q.xyz);
    return v + q.w * t + cross(t, q.xyz);
  }
  // Pencil strokes: thin lines at even steps of s, and a finer set between them that comes in as
  // the globe is enlarged, so the hatching is about as dense on the screen at any zoom.
  // perPixel: how much s changes across one pixel.
  float strokesAt(float s, float perPixel) {
    float u = s * uStrokes.x;
    float px = max(perPixel * uStrokes.x, 1e-4);
    float off = abs(fract(u) - 0.5);
    float reach = 0.3 * uDensity;
    float coarse = 1.0 - smoothstep(reach - 0.45, reach + 0.45, off / px);
    float fine = 1.0 - smoothstep(reach - 0.45, reach + 0.45, (0.5 - off) / px);
    // toward the edge of the ball the strokes close up; there they become an even tone
    return mix(max(coarse, fine * uStrokes.y), 0.42, smoothstep(0.16, 0.4, px * uDensity));
  }
  void main() {
    vec3 w = normalize(vWorld);
    vec3 n = normalize(vNormal);
    float perPixel = max(length(dFdx(vWorld)), length(dFdy(vWorld)));
    float km = perPixel * 6371.0;                               // the ground across one pixel
    float soft = clamp(perPixel / 0.0087 * 0.3, 0.05, 0.45);   // a block's picture has half-degree cells
    float far = uOutline.z * 0.9;
    float edge = min(km, 0.45 * far);
    float lineReach = 0.5 * uDensity;
    float ground = 0.0;
    float hatch = 0.0;
    float coast = 0.0;
    float cut = 0.0;
    float border = 0.0;
    for (int k = 0; k < ${BLOCKS}; k += 1) {
      vec3 p = turnBack(uBlockTurn[k], w);
      if (dot(p, uBlockCap[k].xyz) < uBlockCap[k].w) continue;      // nowhere near this block: most pixels, for most blocks
      float lat = asin(clamp(p.z, -1.0, 1.0));
      vec2 uv = vec2(atan(p.y, p.x) / 6.28318530718 + 0.5, 0.5 - lat / 3.14159265359);
      float stored = textureLod(uBlocks, vec3(uv, float(k)), 0.0).r;
      float rides = smoothstep(0.5 - soft, 0.5 + soft, stored);
      if (rides <= 0.0) continue;
      float dry;
      float shore = 0.0;
      float line = 0.0;
      if (uHasOutlines > 0.5) {
        // today's coasts and borders, as distances: the same picture the past draws them from
        vec3 d = (textureLod(uOutlines, uv, 0.0).rgb * 255.0 - 128.0) / 127.0 * uOutline.z;
        dry = clamp(0.5 - d.r / edge, 0.0, 1.0);
        shore = (1.0 - smoothstep(lineReach - 0.5, lineReach + 0.5, abs(d.r) / km)) * (1.0 - smoothstep(0.8 * far, far, abs(d.r)));
        float inland = smoothstep(min(1.2 * km, 0.4 * far), min(2.6 * km, 0.8 * far), -d.r);
        float nearest = min(abs(d.g), abs(d.b));
        line = (1.0 - smoothstep(0.15, 0.85, nearest / km)) * (1.0 - smoothstep(0.8 * far, far, nearest)) * inland;
      } else {
        dry = 1.0 - smoothstep(0.02, 0.06, textureLod(uWater, uv, uLod).r);
      }
      float land = rides * dry;
      // straight, even strokes: a waver put in by formula reads as wood grain, not as a hand
      float s = dot(p, uBlockGrain[k]);
      float stroke = strokesAt(s, perPixel * sqrt(max(1.0 - s * s, 0.04)));
      ground += land;
      hatch = hatch + land * stroke - hatch * land * stroke;
      coast = max(coast, rides * shore);
      // where a block ends on land, it was cut from a neighbor: a lighter line marks the cut
      cut = max(cut, dry * (1.0 - smoothstep(0.0, 1.0, abs(stored - 0.5) / (soft * 1.3))));
      border = max(border, land * line);
    }
    vec3 c = mix(WASH, PAPER, clamp(ground, 0.0, 1.0));
    c = mix(c, PAPER * 0.93, clamp(ground - 1.0, 0.0, 1.0) * 0.7);        // two blocks deep
    // With the plates view on, the sketched ridges and trenches are drawn over this in ink. The sketch's
    // own pencil steps back so they can be told from coasts, as the terrain does in the past.
    float own = 1.0 - 0.6 * uStepBack;
    c = mix(c, PENCIL, hatch * 0.24 * own);
    c = mix(c, PENCIL, border * 0.34 * uOutline.y * own);
    c = mix(c, PENCIL, max(coast * 0.86, cut * 0.42) * own);
    c = light(latitudeLines(c, w), n, 0.0);
    // a pencil ring round the ball, as a drawing of a globe has
    float facing = dot(n, normalize(-vView));
    c = mix(c, PENCIL, (1.0 - smoothstep(0.55 * uRim, uRim, facing)) * 0.85);
    fragColor = vec4(c, uFuture);
  }
`;

export function webglAvailable() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

export class Globe {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;      // colors are worked in display space throughout
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(FOV, 1, 0.1, 50);
    this.camera.up.set(0, 0, 1);
    this.view = { lon: -95, lat: 22, zoom: 1 };
    this.size = { width: 1, height: 1, radius: 1, ratio: 1 };
    this.rotations = new Float32Array(MAX_PLATES * 4);
    this.rotationTexture = new DataTexture(this.rotations, MAX_PLATES, 1, RGBAFormat, FloatType);
    this.rotationTexture.minFilter = NearestFilter;
    this.rotationTexture.magFilter = NearestFilter;
    this.uniforms = {
      uRotations: { value: this.rotationTexture }, uAge: { value: 0 }, uAgeScale: { value: 10 },
      uRelief: { value: null }, uWater: { value: null }, uLod: { value: 0 }, uDetail: { value: 1 },
      uHeights: { value: null }, uKnown: { value: null }, uFill: { value: null }, uFillIce: { value: null },
      uLayers: { value: new Vector3(0, 0, 0) },
      uOutlines: { value: null }, uOutline: { value: new Vector3(0, 0, 64) },
      uPixel: { value: new Vector2(1 / 512, 1 / 256) }, uMaps: { value: 0 }, uPast: { value: 0 }, uZMax: { value: 7500 },
      uLight: { value: LIGHT }, uShine: { value: 1 }, uDensity: { value: 1 }, uLatitude: { value: 1 },
      uPlateMap: { value: null }, uPlates: { value: 0 },
      uFloorAge: { value: null }, uFloorStep: { value: 1 }, uFloor: { value: 0 },
      uBlocks: { value: null }, uBlockTurn: { value: new Float32Array(BLOCKS * 4).map((_, i) => (i % 4 === 3 ? 1 : 0)) },
      uBlockGrain: { value: new Float32Array(BLOCKS * 3) }, uBlockCap: { value: new Float32Array(BLOCKS * 4) }, uFuture: { value: 0 }, uStrokes: { value: new Vector2(16, 0) },
      uRim: { value: 0.14 }, uHasOutlines: { value: 0 }, uStepBack: { value: 0 },
    };
    const base = new Mesh(new SphereGeometry(0.9985, 96, 64), new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: BASE_VERTEX, fragmentShader: BASE_FRAGMENT, uniforms: this.uniforms,
      side: FrontSide, depthTest: false, depthWrite: false,
    }));
    base.renderOrder = 0;
    this.scene.add(base);
    this.base = base;
    // The future's sketch, drawn over everything else once time passes today. It waits for its data.
    this.sketch = new Mesh(new SphereGeometry(1, 96, 64), new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: FUTURE_VERTEX, fragmentShader: FUTURE_FRAGMENT, uniforms: this.uniforms,
      side: FrontSide, transparent: true, depthTest: false, depthWrite: false,
    }));
    this.sketch.renderOrder = 2;
    this.sketch.visible = false;
    this.scene.add(this.sketch);
    this.scratch = new Vector3();
    this.mapsWanted = 0;
    this.heightsWanted = 0;
    this.heightsIn = 0;         // how far the heights of the age on screen have been brought in
    this.pastAtAge = 0;
    this.platesWanted = 0;
    this.floorWanted = 0;
    this.outlines = null;
    this.outlinesOn = true;
  }

  // mesh: from loadMesh. Builds the one draw call that is every plate.
  setMesh(mesh) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(mesh.position, 3, true));
    g.setAttribute('aPlate', new BufferAttribute(mesh.plate, 1));
    g.setAttribute('aUntil', new BufferAttribute(mesh.until, 1));
    g.setAttribute('aSince', new BufferAttribute(mesh.since, 1));
    g.setIndex(new BufferAttribute(mesh.index, 1));
    this.uniforms.uAgeScale.value = mesh.ageScale;
    const plates = new Mesh(g, new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: PLATE_VERTEX, fragmentShader: PLATE_FRAGMENT, uniforms: this.uniforms,
      side: FrontSide, transparent: true, depthTest: false, depthWrite: false,
    }));
    plates.frustumCulled = false;       // vertices move in the shader, so the stored bounds mean nothing
    plates.renderOrder = 1;
    this.scene.add(plates);
    this.plates = plates;
  }

  async loadPictures(reliefUrl, waterUrl) {
    const loader = new TextureLoader();
    const [relief, water] = await Promise.all([loader.loadAsync(reliefUrl), loader.loadAsync(waterUrl)]);
    for (const t of [relief, water]) {
      t.flipY = false;                  // row 0 is the north pole
      t.colorSpace = NoColorSpace;
      t.wrapS = RepeatWrapping;
      t.wrapT = ClampToEdgeWrapping;
      t.minFilter = LinearMipmapLinearFilter;
      t.magFilter = LinearFilter;
      t.generateMipmaps = true;
      t.needsUpdate = true;
    }
    this.uniforms.uRelief.value = relief;
    this.uniforms.uWater.value = water;
    this.reliefWidth = relief.image.width;
  }

  // Whether the latitude lines are drawn. The poles are marked either way.
  setLatitude(on) {
    this.uniforms.uLatitude.value = on ? 1 : 0;
  }

  // outlines: from loadOutlines, or null until it arrives. on: whether the visitor wants them drawn.
  setOutlines(outlines, on) {
    if (outlines) {
      this.outlines = outlines;
      this.uniforms.uHasOutlines.value = 1;
    }
    this.outlinesOn = on;
    this.drawOutlines(this.uniforms.uAge.value);
  }

  drawOutlines(age) {
    const u = this.uniforms;
    if (!this.outlines) return;
    const { coast, borders } = outlineStrength(age, this.outlinesOn);
    u.uOutlines.value = this.outlines.texture;
    u.uOutline.value.set(coast, borders, this.outlines.maxKm);
  }

  // paleo: a Paleo (see paleo.js). Its pictures arrive later; until then the globe carries today's surface back.
  setPaleo(paleo) {
    this.paleo = paleo;
  }

  // age in million years; rotations already filled by fillRotations for that age.
  setAge(age) {
    const u = this.uniforms;
    u.uAge.value = age;
    u.uDetail.value = 1 - smoothstep(500, 560, age);
    this.rotationTexture.needsUpdate = true;
    this.drawOutlines(age);
    const past = this.paleo?.at(age);
    this.mapsWanted = past ? 1 : 0;
    this.heightsWanted = past?.heights ? 1 : 0;
    if (!past) {
      u.uMaps.value = 0;
      return;
    }
    const [width, height] = this.paleo.meta.size;
    u.uHeights.value = this.paleo.heights;
    u.uKnown.value = this.paleo.known;
    u.uFill.value = this.paleo.fill;
    u.uFillIce.value = this.paleo.fillIce;
    u.uPixel.value.set(1 / width, 1 / height);
    u.uZMax.value = this.paleo.meta.z_max;
    u.uLayers.value.set(past.lower, past.upper, past.between);
    // Today is the painted relief, which is sharper. The old heights take over within the first few
    // million years, once this age's own pictures are in; until then only its ice is drawn (easeMaps).
    this.pastAtAge = smoothstep(0, PAST_BY_MYR, age);
    if (!this.heightsWanted) this.heightsIn = 0;
    u.uPast.value = this.pastAtAge * this.heightsIn;
  }

  // The blocks the future scenarios move. masks: from blockMasks, one picture per block.
  // grains: from strokeGrains. caps: from blockCaps.
  setBlocks(masks, width, height, grains, caps) {
    const texture = new DataArrayTexture(masks, width, height, BLOCKS);
    texture.format = RedFormat;
    texture.type = UnsignedByteType;
    texture.colorSpace = NoColorSpace;
    texture.minFilter = LinearFilter;
    texture.magFilter = LinearFilter;
    texture.wrapS = RepeatWrapping;
    texture.wrapT = ClampToEdgeWrapping;
    texture.generateMipmaps = false;
    texture.unpackAlignment = 1;
    texture.needsUpdate = true;
    this.uniforms.uBlocks.value = texture;
    this.uniforms.uBlockGrain.value.set(grains);
    this.uniforms.uBlockCap.value.set(caps);
  }

  // ahead: million years from today, 0 or more. turns: each block's rotation then, [x, y, z, w] each.
  // Just past today the sketch comes in over today's globe; a few million years on it stands alone.
  setFuture(ahead, turns) {
    const u = this.uniforms;
    const strength = u.uBlocks.value ? smoothstep(0, FUTURE_BY_MYR, ahead) : 0;
    u.uFuture.value = strength;
    if (turns) turns.forEach((q, b) => u.uBlockTurn.value.set(q, b * 4));
    this.sketch.visible = strength > 0;
    this.base.visible = strength < 1;
    if (this.plates) this.plates.visible = strength < 1;
  }

  // The plates view comes and goes over a third of a second. map: the PlateMap's texture.
  setPlates(map, on) {
    if (map) this.uniforms.uPlateMap.value = map;
    this.platesWanted = on && this.uniforms.uPlateMap.value ? 1 : 0;
  }

  easePlates(dt) {
    const u = this.uniforms.uPlates;
    if (u.value === this.platesWanted) return false;
    const step = dt / PLATES_IN_S;
    u.value = this.platesWanted ? Math.min(1, u.value + step) : Math.max(0, u.value - step);
    return u.value !== this.platesWanted;
  }

  // The picture of the sea floor's ages, and how many million years one step of it stands for. It is
  // fetched when the visitor first asks for the ages, not before.
  async loadFloorAge(url, step) {
    const t = await new TextureLoader().loadAsync(url);
    t.flipY = false;                    // row 0 is the north pole
    t.colorSpace = NoColorSpace;        // the bytes are ages, not colors
    t.wrapS = RepeatWrapping;
    t.wrapT = ClampToEdgeWrapping;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    this.uniforms.uFloorAge.value = t;
    this.uniforms.uFloorStep.value = step;
    return t.image;                     // for the card, which reads one place's age from the same picture
  }

  // Within the plates view, the sea floor colored by its age. It comes and goes as the view itself does.
  setFloor(on) {
    this.floorWanted = on && this.uniforms.uFloorAge.value ? 1 : 0;
  }

  easeFloor(dt) {
    const u = this.uniforms.uFloor;
    if (u.value === this.floorWanted) return false;
    const step = dt / PLATES_IN_S;
    u.value = this.floorWanted ? Math.min(1, u.value + step) : Math.max(0, u.value - step);
    return u.value !== this.floorWanted;
  }

  // The old maps arrive after the first view: first the ice, then, when the visitor first uses the
  // page, the heights of each age. Each is brought in over a moment, not switched on.
  // Returns true while there is more to do.
  easeMaps(dt) {
    const u = this.uniforms.uMaps;
    if (u.value !== this.mapsWanted) u.value = this.mapsWanted ? Math.min(1, u.value + dt / MAPS_IN_S) : 0;
    if (this.heightsIn !== this.heightsWanted) {
      this.heightsIn = this.heightsWanted ? Math.min(1, this.heightsIn + dt / MAPS_IN_S) : 0;
      this.uniforms.uPast.value = this.pastAtAge * this.heightsIn;
    }
    return u.value !== this.mapsWanted || this.heightsIn !== this.heightsWanted;
  }

  resize(width, height, ratio) {
    this.size.width = width;
    this.size.height = height;
    this.size.ratio = ratio;
    this.renderer.setPixelRatio(ratio);
    this.uniforms.uDensity.value = ratio;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.place();
  }

  // Put the camera where the view says. The globe keeps a fixed share of the smaller side of the stage.
  place() {
    const { width, height } = this.size;
    const { lon, lat, zoom } = this.view;
    const radius = Math.min(width, height) * 0.445 * zoom;
    const tanA = (radius * Math.tan((FOV * Math.PI) / 360)) / (height / 2);
    const distance = 1 / Math.sin(Math.atan(tanA));
    const cl = Math.cos((lat * Math.PI) / 180);
    this.camera.position.set(cl * Math.cos((lon * Math.PI) / 180) * distance, cl * Math.sin((lon * Math.PI) / 180) * distance, Math.sin((lat * Math.PI) / 180) * distance);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.size.radius = radius;
    this.distance = distance;
    // pencil strokes: a power of two of them to the radius, and the next finer set part of the way in
    const level = Math.log2(Math.max(radius / STROKE_PX, 1));
    this.uniforms.uStrokes.value.set(2 ** Math.floor(level), smoothstep(0.15, 0.85, level - Math.floor(level)));
    this.uniforms.uRim.value = Math.sqrt(3.4 / Math.max(radius, 1));
    if (this.reliefWidth) this.uniforms.uLod.value = Math.max(0, Math.min(4, Math.log2(this.reliefWidth / (2 * Math.PI * radius * this.size.ratio))));
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  // Where a point of the globe (unit vector) falls on the stage, in CSS pixels. `front` is false
  // when the point is round the far side.
  toScreen(v) {
    const c = this.camera.position;
    const front = (v[0] * c.x + v[1] * c.y + v[2] * c.z) / this.distance > 1 / this.distance;
    const p = this.scratch.set(v[0], v[1], v[2]).project(this.camera);
    return { x: (p.x * 0.5 + 0.5) * this.size.width, y: (0.5 - p.y * 0.5) * this.size.height, front };
  }

  // The point of the globe under a stage position, as a unit vector, or null off the globe.
  fromScreen(x, y) {
    const p = this.scratch.set((x / this.size.width) * 2 - 1, 1 - (y / this.size.height) * 2, 0.5).unproject(this.camera);
    const o = this.camera.position;
    const dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z;
    const len = Math.hypot(dx, dy, dz);
    const ux = dx / len, uy = dy / len, uz = dz / len;
    const b = o.x * ux + o.y * uy + o.z * uz;
    const disc = b * b - (o.x * o.x + o.y * o.y + o.z * o.z - 1);
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc);
    return [o.x + ux * t, o.y + uy * t, o.z + uz * t];
  }
}

function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
