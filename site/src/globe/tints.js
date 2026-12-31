// The colors of land by height and of the sea by depth, in meters. The same stops paint the
// present-day relief picture (pipeline/relief.py); a test keeps the two in step.

export const LAND_STOPS = [[0, '#C9D2B2'], [350, '#D9D8B6'], [1200, '#E6DCBA'], [3000, '#F1EAD9'], [5200, '#F8F4EC']];
export const SEA_STOPS = [[0, '#A9DCD0'], [150, '#93CFC6'], [1000, '#5FA9B4'], [3000, '#2E7F92'], [4800, '#1A6074'], [7500, '#124F62']];
// The colors of the sea floor by its age, in million years: pale straw where the floor is new, at the
// ridges, then amber, clay and plum, to indigo for the oldest. Every stop is darker than the one before,
// so the order still reads to an eye that cannot tell the hues apart. The key on the page is the same
// stops written as a gradient (.age-bar in styles.css), and a test keeps the two in step.
export const FLOOR_AGE_STOPS = [[0, '#FFF4C2'], [20, '#F7C86B'], [40, '#EE9A56'], [65, '#D96C5B'], [100, '#A9487A'], [140, '#6C3B8A'], [180, '#3A2F78']];
// The colors and the key stop at the last stop's age: floor older than that keeps the last color. About
// six parts in a thousand of today's sea floor are older (pipeline/results/floor_age.json).
export const FLOOR_AGE_KEY_MY = FLOOR_AGE_STOPS.at(-1)[0];
export const LAND_EXAGGERATION = 34;
export const SEA_EXAGGERATION = 22;

const vec3 = (hex) => `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)).join(', ')})`;

// A GLSL function that walks a ramp: straight lines between the stops, flat beyond the ends.
export function rampGlsl(name, stops) {
  const steps = stops.slice(1).map(([at, hex], i) => {
    const from = stops[i][0];
    return `    c = mix(c, ${vec3(hex)}, clamp((v - ${from.toFixed(1)}) / ${(at - from).toFixed(1)}, 0.0, 1.0));`;
  });
  return `  vec3 ${name}(float v) {\n    vec3 c = ${vec3(stops[0][1])};\n${steps.join('\n')}\n    return c;\n  }`;
}
