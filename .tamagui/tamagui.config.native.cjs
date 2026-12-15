var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// tamagui.config.ts
var tamagui_config_exports = {};
__export(tamagui_config_exports, {
  config: () => config,
  default: () => tamagui_config_default
});
module.exports = __toCommonJS(tamagui_config_exports);

// node_modules/@tamagui/animation-helpers/dist/esm/presets.native.js
var animationPresets = {
  quickest: {
    duration: 120,
    bounce: 0.2
  },
  quickestLessBouncy: {
    duration: 120,
    bounce: 0
  },
  quicker: {
    duration: 160,
    bounce: 0.25
  },
  quickerLessBouncy: {
    duration: 160,
    bounce: 0
  },
  quick: {
    duration: 220,
    bounce: 0.3
  },
  quickLessBouncy: {
    duration: 220,
    bounce: 0
  },
  medium: {
    duration: 300,
    bounce: 0.15
  },
  slow: {
    duration: 450,
    bounce: 0.1
  },
  slowest: {
    duration: 700,
    bounce: 0.1
  },
  lazy: {
    duration: 500,
    bounce: -0.2
  },
  superLazy: {
    duration: 800,
    bounce: -0.3
  },
  bouncy: {
    duration: 400,
    bounce: 0.5
  },
  superBouncy: {
    duration: 400,
    bounce: 0.75
  }
};

// node_modules/@tamagui/animations-reanimated/dist/esm/createAnimationsCompiler.mjs
var cloneAnimationValue = /* @__PURE__ */ __name((value) => {
  if (Array.isArray(value)) {
    return value.map(cloneAnimationValue);
  }
  if (value && typeof value === "object") {
    const next = {};
    for (const key in value) {
      next[key] = cloneAnimationValue(value[key]);
    }
    return next;
  }
  return value;
}, "cloneAnimationValue");
var unavailable = /* @__PURE__ */ __name((name) => () => {
  throw new Error(`@tamagui/animations-reanimated: ${name} ran during config evaluation. Only the compiler resolves this build, and it never renders or runs hooks. Reaching it from an app means the "tamagui-compiler" export condition is being applied outside the compiler's evaluation environment.`);
}, "unavailable");
function createAnimations(animationsConfig) {
  const animations = {};
  for (const key in animationsConfig) {
    animations[key] = cloneAnimationValue({
      type: "spring",
      ...animationsConfig[key]
    });
  }
  return {
    needsCustomComponent: true,
    View: "ReanimatedViewCompilerStub",
    Text: "ReanimatedTextCompilerStub",
    inputStyle: "value",
    outputStyle: "inline",
    avoidReRenders: true,
    animations,
    usePresence: unavailable("usePresence"),
    ResetPresence: unavailable("ResetPresence"),
    useAnimatedNumber: unavailable("useAnimatedNumber"),
    useAnimatedNumberReaction: unavailable("useAnimatedNumberReaction"),
    useAnimatedNumberStyle: unavailable("useAnimatedNumberStyle"),
    useAnimatedNumbersStyle: unavailable("useAnimatedNumbersStyle"),
    useAnimations: unavailable("useAnimations")
  };
}
__name(createAnimations, "createAnimations");

// node_modules/@tamagui/themes/dist/esm/tailwind-colors.native.js
var tailwindColors = {
  white: "#ffffff",
  black: "#000000",
  "slate-50": "#f8fafc",
  "slate-100": "#f1f5f9",
  "slate-200": "#e2e8f0",
  "slate-300": "#cad5e2",
  "slate-400": "#90a1b9",
  "slate-500": "#62748e",
  "slate-600": "#45556c",
  "slate-700": "#314158",
  "slate-800": "#1d293d",
  "slate-900": "#0f172b",
  "slate-950": "#020618",
  "gray-50": "#f9fafb",
  "gray-100": "#f3f4f6",
  "gray-200": "#e5e7eb",
  "gray-300": "#d1d5dc",
  "gray-400": "#99a1af",
  "gray-500": "#6a7282",
  "gray-600": "#4a5565",
  "gray-700": "#364153",
  "gray-800": "#1e2939",
  "gray-900": "#101828",
  "gray-950": "#030712",
  "zinc-50": "#fafafa",
  "zinc-100": "#f4f4f5",
  "zinc-200": "#e4e4e7",
  "zinc-300": "#d4d4d8",
  "zinc-400": "#9f9fa9",
  "zinc-500": "#71717b",
  "zinc-600": "#52525c",
  "zinc-700": "#3f3f46",
  "zinc-800": "#27272a",
  "zinc-900": "#18181b",
  "zinc-950": "#09090b",
  "neutral-50": "#fafafa",
  "neutral-100": "#f5f5f5",
  "neutral-200": "#e5e5e5",
  "neutral-300": "#d4d4d4",
  "neutral-400": "#a1a1a1",
  "neutral-500": "#737373",
  "neutral-600": "#525252",
  "neutral-700": "#404040",
  "neutral-800": "#262626",
  "neutral-900": "#171717",
  "neutral-950": "#0a0a0a",
  "stone-50": "#fafaf9",
  "stone-100": "#f5f5f4",
  "stone-200": "#e7e5e4",
  "stone-300": "#d6d3d1",
  "stone-400": "#a6a09b",
  "stone-500": "#79716b",
  "stone-600": "#57534d",
  "stone-700": "#44403b",
  "stone-800": "#292524",
  "stone-900": "#1c1917",
  "stone-950": "#0c0a09",
  "mauve-50": "#fafafa",
  "mauve-100": "#f3f1f3",
  "mauve-200": "#e7e4e7",
  "mauve-300": "#d7d0d7",
  "mauve-400": "#a89ea9",
  "mauve-500": "#79697b",
  "mauve-600": "#594c5b",
  "mauve-700": "#463947",
  "mauve-800": "#2a212c",
  "mauve-900": "#1d161e",
  "mauve-950": "#0c090c",
  "olive-50": "#fbfbf9",
  "olive-100": "#f4f4f0",
  "olive-200": "#e8e8e3",
  "olive-300": "#d8d8d0",
  "olive-400": "#abab9c",
  "olive-500": "#7c7c67",
  "olive-600": "#5b5b4b",
  "olive-700": "#474739",
  "olive-800": "#2b2b22",
  "olive-900": "#1d1d16",
  "olive-950": "#0c0c09",
  "mist-50": "#f9fbfb",
  "mist-100": "#f1f3f3",
  "mist-200": "#e3e7e8",
  "mist-300": "#d0d6d8",
  "mist-400": "#9ca8ab",
  "mist-500": "#67787c",
  "mist-600": "#4b585b",
  "mist-700": "#394447",
  "mist-800": "#22292b",
  "mist-900": "#161b1d",
  "mist-950": "#090b0c",
  "taupe-50": "#fbfaf9",
  "taupe-100": "#f3f1f1",
  "taupe-200": "#e8e4e3",
  "taupe-300": "#d8d2d0",
  "taupe-400": "#aba09c",
  "taupe-500": "#7c6d67",
  "taupe-600": "#5b4f4b",
  "taupe-700": "#473c39",
  "taupe-800": "#2b2422",
  "taupe-900": "#1d1816",
  "taupe-950": "#0c0a09",
  "red-50": "#fef2f2",
  "red-100": "#ffe2e2",
  "red-200": "#ffc9c9",
  "red-300": "#ffa2a2",
  "red-400": "#ff6467",
  "red-500": "#fb2c36",
  "red-600": "#e7000b",
  "red-700": "#c10007",
  "red-800": "#9f0712",
  "red-900": "#82181a",
  "red-950": "#460809",
  "orange-50": "#fff7ed",
  "orange-100": "#ffedd4",
  "orange-200": "#ffd6a7",
  "orange-300": "#ffb86a",
  "orange-400": "#ff8904",
  "orange-500": "#ff6900",
  "orange-600": "#f54900",
  "orange-700": "#ca3500",
  "orange-800": "#9f2d00",
  "orange-900": "#7e2a0c",
  "orange-950": "#441306",
  "amber-50": "#fffbeb",
  "amber-100": "#fef3c6",
  "amber-200": "#fee685",
  "amber-300": "#ffd230",
  "amber-400": "#ffb900",
  "amber-500": "#fe9a00",
  "amber-600": "#e17100",
  "amber-700": "#bb4d00",
  "amber-800": "#973c00",
  "amber-900": "#7b3306",
  "amber-950": "#461901",
  "yellow-50": "#fefce8",
  "yellow-100": "#fef9c2",
  "yellow-200": "#fff085",
  "yellow-300": "#ffdf20",
  "yellow-400": "#fdc700",
  "yellow-500": "#f0b100",
  "yellow-600": "#d08700",
  "yellow-700": "#a65f00",
  "yellow-800": "#894b00",
  "yellow-900": "#733e0a",
  "yellow-950": "#432004",
  "lime-50": "#f7fee7",
  "lime-100": "#ecfcca",
  "lime-200": "#d8f999",
  "lime-300": "#bbf451",
  "lime-400": "#9ae600",
  "lime-500": "#7ccf00",
  "lime-600": "#5ea500",
  "lime-700": "#497d00",
  "lime-800": "#3c6300",
  "lime-900": "#35530e",
  "lime-950": "#192e03",
  "green-50": "#f0fdf4",
  "green-100": "#dcfce7",
  "green-200": "#b9f8cf",
  "green-300": "#7bf1a8",
  "green-400": "#05df72",
  "green-500": "#00c950",
  "green-600": "#00a63e",
  "green-700": "#008236",
  "green-800": "#016630",
  "green-900": "#0d542b",
  "green-950": "#032e15",
  "emerald-50": "#ecfdf5",
  "emerald-100": "#d0fae5",
  "emerald-200": "#a4f4cf",
  "emerald-300": "#5ee9b5",
  "emerald-400": "#00d492",
  "emerald-500": "#00bc7d",
  "emerald-600": "#009966",
  "emerald-700": "#007a55",
  "emerald-800": "#006045",
  "emerald-900": "#004f3b",
  "emerald-950": "#002c22",
  "teal-50": "#f0fdfa",
  "teal-100": "#cbfbf1",
  "teal-200": "#96f7e4",
  "teal-300": "#46ecd5",
  "teal-400": "#00d5be",
  "teal-500": "#00bba7",
  "teal-600": "#009689",
  "teal-700": "#00786f",
  "teal-800": "#005f5a",
  "teal-900": "#0b4f4a",
  "teal-950": "#022f2e",
  "cyan-50": "#ecfeff",
  "cyan-100": "#cefafe",
  "cyan-200": "#a2f4fd",
  "cyan-300": "#53eafd",
  "cyan-400": "#00d3f2",
  "cyan-500": "#00b8db",
  "cyan-600": "#0092b8",
  "cyan-700": "#007595",
  "cyan-800": "#005f78",
  "cyan-900": "#104e64",
  "cyan-950": "#053345",
  "sky-50": "#f0f9ff",
  "sky-100": "#dff2fe",
  "sky-200": "#b8e6fe",
  "sky-300": "#74d4ff",
  "sky-400": "#00bcff",
  "sky-500": "#00a6f4",
  "sky-600": "#0084d1",
  "sky-700": "#0069a8",
  "sky-800": "#00598a",
  "sky-900": "#024a70",
  "sky-950": "#052f4a",
  "blue-50": "#eff6ff",
  "blue-100": "#dbeafe",
  "blue-200": "#bedbff",
  "blue-300": "#8ec5ff",
  "blue-400": "#51a2ff",
  "blue-500": "#2b7fff",
  "blue-600": "#155dfc",
  "blue-700": "#1447e6",
  "blue-800": "#193cb8",
  "blue-900": "#1c398e",
  "blue-950": "#162456",
  "indigo-50": "#eef2ff",
  "indigo-100": "#e0e7ff",
  "indigo-200": "#c6d2ff",
  "indigo-300": "#a3b3ff",
  "indigo-400": "#7c86ff",
  "indigo-500": "#615fff",
  "indigo-600": "#4f39f6",
  "indigo-700": "#432dd7",
  "indigo-800": "#372aac",
  "indigo-900": "#312c85",
  "indigo-950": "#1e1a4d",
  "violet-50": "#f5f3ff",
  "violet-100": "#ede9fe",
  "violet-200": "#ddd6ff",
  "violet-300": "#c4b4ff",
  "violet-400": "#a684ff",
  "violet-500": "#8e51ff",
  "violet-600": "#7f22fe",
  "violet-700": "#7008e7",
  "violet-800": "#5d0ec0",
  "violet-900": "#4d179a",
  "violet-950": "#2f0d68",
  "purple-50": "#faf5ff",
  "purple-100": "#f3e8ff",
  "purple-200": "#e9d4ff",
  "purple-300": "#dab2ff",
  "purple-400": "#c27aff",
  "purple-500": "#ad46ff",
  "purple-600": "#9810fa",
  "purple-700": "#8200db",
  "purple-800": "#6e11b0",
  "purple-900": "#59168b",
  "purple-950": "#3c0366",
  "fuchsia-50": "#fdf4ff",
  "fuchsia-100": "#fae8ff",
  "fuchsia-200": "#f6cfff",
  "fuchsia-300": "#f4a8ff",
  "fuchsia-400": "#ed6aff",
  "fuchsia-500": "#e12afb",
  "fuchsia-600": "#c800de",
  "fuchsia-700": "#a800b7",
  "fuchsia-800": "#8a0194",
  "fuchsia-900": "#721378",
  "fuchsia-950": "#4b004f",
  "pink-50": "#fdf2f8",
  "pink-100": "#fce7f3",
  "pink-200": "#fccee8",
  "pink-300": "#fda5d5",
  "pink-400": "#fb64b6",
  "pink-500": "#f6339a",
  "pink-600": "#e60076",
  "pink-700": "#c6005c",
  "pink-800": "#a3004c",
  "pink-900": "#861043",
  "pink-950": "#510424",
  "rose-50": "#fff1f2",
  "rose-100": "#ffe4e6",
  "rose-200": "#ffccd3",
  "rose-300": "#ffa1ad",
  "rose-400": "#ff637e",
  "rose-500": "#ff2056",
  "rose-600": "#ec003f",
  "rose-700": "#c70036",
  "rose-800": "#a50036",
  "rose-900": "#8b0836",
  "rose-950": "#4d0218"
};

// node_modules/@tamagui/themes/dist/esm/tokens.native.js
var mauveColors = {
  "mauve-50": "#faf9fb",
  "mauve-100": "#eceaee",
  "mauve-200": "#dfdbe3",
  "mauve-300": "#d1cdd7",
  "mauve-400": "#bab7c3",
  "mauve-500": "#a19faa",
  "mauve-600": "#8a8794",
  "mauve-700": "#6a6872",
  "mauve-800": "#54515a",
  "mauve-900": "#3d3a41",
  "mauve-950": "#1c1b1e"
};
var colorTokens = {
  ...tailwindColors,
  ...mauveColors,
  "brand-50": tailwindColors["blue-50"],
  "brand-100": tailwindColors["blue-100"],
  "brand-200": tailwindColors["blue-200"],
  "brand-300": tailwindColors["blue-300"],
  "brand-400": tailwindColors["blue-400"],
  "brand-500": tailwindColors["blue-500"],
  "brand-600": tailwindColors["blue-600"],
  "brand-700": tailwindColors["blue-700"],
  "brand-800": tailwindColors["blue-800"],
  "brand-900": tailwindColors["blue-900"],
  "brand-950": tailwindColors["blue-950"]
};
var tokens = { color: colorTokens };

// node_modules/@tamagui/shorthands/dist/esm/v6.native.js
var shorthands = createShorthands({
  text: "textAlign",
  b: "bottom",
  bg: "background",
  content: "alignContent",
  grow: "flexGrow",
  h: "height",
  items: "alignItems",
  justify: "justifyContent",
  l: "left",
  m: "margin",
  maxH: "maxHeight",
  maxW: "maxWidth",
  mb: "marginBottom",
  minH: "minHeight",
  minW: "minWidth",
  ml: "marginLeft",
  mr: "marginRight",
  mt: "marginTop",
  mx: "marginHorizontal",
  my: "marginVertical",
  p: "padding",
  pb: "paddingBottom",
  pl: "paddingLeft",
  pr: "paddingRight",
  pt: "paddingTop",
  px: "paddingHorizontal",
  py: "paddingVertical",
  r: "right",
  rounded: "borderRadius",
  select: "userSelect",
  self: "alignSelf",
  shrink: "flexShrink",
  t: "top",
  w: "width",
  z: "zIndex"
});
function createShorthands(a) {
  return a;
}
__name(createShorthands, "createShorthands");

// node_modules/@tamagui/config/dist/esm/v6-base.native.js
var import_web = require("@tamagui/core/native");
var import_internal_runtime = require("@tamagui/web/internal-runtime");

// node_modules/@tamagui/create-system-font/dist/esm/index.native.js
var import_core = require("@tamagui/core/native");
var isWeb = false;
var isNative = true;
var systemFontFamily = {
  web: '-apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  native: "System"
};
var ramp = /* @__PURE__ */ __name(function ramp2(start) {
  var out = {};
  var px = start;
  for (var i = 1; i <= 16; i++) {
    out[i] = Math.round(px);
    px *= Math.min(1.19, 1.05 + i * 0.019);
  }
  return out;
}, "ramp2");
var webSystemFontSizes = ramp(11);
var nativeSystemFontSizes = ramp(13);
var defaultSystemFontSizes = isNative ? nativeSystemFontSizes : webSystemFontSizes;
var defaultSystemFontLineHeight = /* @__PURE__ */ __name(function defaultSystemFontLineHeight2(size) {
  return isNative ? Math.round(size * 1.2 + 4) : Math.round(size * 1.35 + 3);
}, "defaultSystemFontLineHeight2");
var createSystemFont = /* @__PURE__ */ __name(function createSystemFont2() {
  var options = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
  var _options_sizes, _ref;
  var { sizeLineHeight = defaultSystemFontLineHeight, sizeSize = /* @__PURE__ */ __name(function(size2) {
    return Math.round(size2);
  }, "sizeSize"), family = isWeb ? systemFontFamily.web : systemFontFamily.native, weight = { 1: "400" }, letterSpacing = { 4: 0 } } = options;
  var font = options.font;
  var sizes = (_options_sizes = options.sizes) !== null && _options_sizes !== void 0 ? _options_sizes : defaultSystemFontSizes;
  var fontSizes = (_ref = font === null || font === void 0 ? void 0 : font.size) !== null && _ref !== void 0 ? _ref : {};
  var size = Object.fromEntries(Object.entries({
    ...sizes,
    ...fontSizes
  }).map(function(param) {
    var [key, value] = param;
    return [key, sizeSize(+value)];
  }));
  return (0, import_core.createFont)({
    family,
    lineHeight: Object.fromEntries(Object.entries(size).map(function(param) {
      var [key, value] = param;
      return [key, sizeLineHeight((0, import_core.getVariableValue)(value))];
    })),
    weight,
    letterSpacing,
    ...font,
    size
  });
}, "createSystemFont2");

// node_modules/@tamagui/config/dist/esm/fonts.native.js
var isNative2 = true;
var fonts = {
  body: createSystemFont(),
  heading: createSystemFont({
    font: { weight: {
      0: "600",
      6: "700",
      9: "800"
    } },
    sizeLineHeight: /* @__PURE__ */ __name(function headingLineHeight2(size) {
      return Math.round(isNative2 ? size * 1.2 : size * 1.12 + 5);
    }, "headingLineHeight2")
  })
};

// node_modules/@tamagui/config/dist/esm/media.native.js
var breakpoints = {
  100: 100,
  200: 200,
  xxxs: 260,
  xxs: 340,
  xs: 460,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  xxl: 1536
};
var mediaQueryForceNonOverlap = 1;
var media = {
  touchable: { minWidth: 0 },
  hoverable: { maxWidth: 0 },
  "max-xxl": { maxWidth: breakpoints.xxl - mediaQueryForceNonOverlap },
  "max-xl": { maxWidth: breakpoints.xl - mediaQueryForceNonOverlap },
  "max-lg": { maxWidth: breakpoints.lg - mediaQueryForceNonOverlap },
  "max-md": { maxWidth: breakpoints.md - mediaQueryForceNonOverlap },
  "max-sm": { maxWidth: breakpoints.sm - mediaQueryForceNonOverlap },
  "max-xs": { maxWidth: breakpoints.xs - mediaQueryForceNonOverlap },
  "max-xxs": { maxWidth: breakpoints.xxs - mediaQueryForceNonOverlap },
  "max-xxxs": { maxWidth: breakpoints.xxxs - mediaQueryForceNonOverlap },
  "max-200": { maxWidth: breakpoints["200"] - mediaQueryForceNonOverlap },
  "max-100": { maxWidth: breakpoints["100"] - mediaQueryForceNonOverlap },
  xxxs: { minWidth: breakpoints.xxxs },
  xxs: { minWidth: breakpoints.xxs },
  xs: { minWidth: breakpoints.xs },
  sm: { minWidth: breakpoints.sm },
  md: { minWidth: breakpoints.md },
  lg: { minWidth: breakpoints.lg },
  xl: { minWidth: breakpoints.xl },
  xxl: { minWidth: breakpoints.xxl },
  "max-height-lg": { maxHeight: breakpoints.lg - mediaQueryForceNonOverlap },
  "max-height-md": { maxHeight: breakpoints.md - mediaQueryForceNonOverlap },
  "max-height-sm": { maxHeight: breakpoints.sm - mediaQueryForceNonOverlap },
  "max-height-xs": { maxHeight: breakpoints.xs - mediaQueryForceNonOverlap },
  "max-height-xxs": { maxHeight: breakpoints.xxs - mediaQueryForceNonOverlap },
  "max-height-xxxs": { maxHeight: breakpoints.xxxs - mediaQueryForceNonOverlap },
  "max-height-200": { maxHeight: breakpoints["200"] - mediaQueryForceNonOverlap },
  "max-height-100": { maxHeight: breakpoints["100"] - mediaQueryForceNonOverlap },
  "height-sm": { minHeight: breakpoints.sm },
  "height-md": { minHeight: breakpoints.md },
  "height-lg": { minHeight: breakpoints.lg }
};
var mediaQueryDefaultActive = {
  touchable: true,
  hoverable: false,
  "max-xxl": true,
  "max-xl": true,
  "max-lg": true,
  "max-md": true,
  "max-sm": true,
  "max-xs": true,
  "max-xxs": false,
  "max-xxxs": false,
  xxxs: true,
  xxs: true,
  xs: true,
  sm: false,
  md: false,
  lg: false,
  xl: false,
  xxl: false,
  "max-height-sm": false,
  "max-height-md": false,
  "max-height-lg": true,
  "height-sm": true,
  "height-md": true,
  "height-lg": false
};

// node_modules/@tamagui/config/dist/esm/settings.native.js
var selectionStyles = /* @__PURE__ */ __name(function selectionStyles2(theme) {
  return theme.color5 ? {
    backgroundColor: theme.color5,
    color: theme.color11
  } : null;
}, "selectionStyles2");
var settings = {
  mediaQueryDefaultActive,
  selectionStyles,
  defaultFont: "body",
  fastSchemeChange: true,
  shouldAddPrefersColorThemes: true,
  allowedStyleValues: "somewhat-strict-web",
  addThemeClassName: "html",
  onlyAllowShorthands: true,
  styleCompat: "web"
};

// node_modules/@tamagui/config/dist/esm/v6-tailwind-scales.generated.native.js
var tailwindSpace = {
  "0": 0,
  "1": 4,
  "2": 8,
  "3": 12,
  "4": 16,
  "5": 20,
  "6": 24,
  "7": 28,
  "8": 32,
  "9": 36,
  "10": 40,
  "11": 44,
  "12": 48,
  "14": 56,
  "16": 64,
  "20": 80,
  "24": 96,
  "28": 112,
  "32": 128,
  "36": 144,
  "40": 160,
  "44": 176,
  "48": 192,
  "52": 208,
  "56": 224,
  "60": 240,
  "64": 256,
  "72": 288,
  "80": 320,
  "96": 384,
  px: 1,
  "0.5": 2,
  "0-5": 2,
  "1.5": 6,
  "1-5": 6,
  "2.5": 10,
  "2-5": 10,
  "3.5": 14,
  "3-5": 14,
  "-px": -1,
  "-0.5": -2,
  "-0-5": -2,
  "-1": -4,
  "-1.5": -6,
  "-1-5": -6,
  "-2": -8,
  "-2.5": -10,
  "-2-5": -10,
  "-3": -12,
  "-3.5": -14,
  "-3-5": -14,
  "-4": -16,
  "-5": -20,
  "-6": -24,
  "-7": -28,
  "-8": -32,
  "-9": -36,
  "-10": -40,
  "-11": -44,
  "-12": -48,
  "-14": -56,
  "-16": -64,
  "-20": -80,
  "-24": -96,
  "-28": -112,
  "-32": -128,
  "-36": -144,
  "-40": -160,
  "-44": -176,
  "-48": -192,
  "-52": -208,
  "-56": -224,
  "-60": -240,
  "-64": -256,
  "-72": -288,
  "-80": -320,
  "-96": -384
};
var tailwindSize = {
  "0": 0,
  "1": 4,
  "2": 8,
  "3": 12,
  "4": 16,
  "5": 20,
  "6": 24,
  "7": 28,
  "8": 32,
  "9": 36,
  "10": 40,
  "11": 44,
  "12": 48,
  "14": 56,
  "16": 64,
  "20": 80,
  "24": 96,
  "28": 112,
  "32": 128,
  "36": 144,
  "40": 160,
  "44": 176,
  "48": 192,
  "52": 208,
  "56": 224,
  "60": 240,
  "64": 256,
  "72": 288,
  "80": 320,
  "96": 384,
  px: 1,
  "0.5": 2,
  "0-5": 2,
  "1.5": 6,
  "1-5": 6,
  "2.5": 10,
  "2-5": 10,
  "3.5": 14,
  "3-5": 14
};
var tailwindRadius = {
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  "2xl": 16,
  "3xl": 24,
  "4xl": 32,
  full: 9999
};
var tailwindFontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  "2xl": 24,
  "3xl": 30,
  "4xl": 36,
  "5xl": 48,
  "6xl": 60,
  "7xl": 72,
  "8xl": 96,
  "9xl": 128
};
var tailwindLineHeight = {
  xs: 16,
  sm: 20,
  base: 24,
  lg: 28,
  xl: 28,
  "2xl": 32,
  "3xl": 36,
  "4xl": 40,
  "5xl": 48,
  "6xl": 60,
  "7xl": 72,
  "8xl": 96,
  "9xl": 128
};

// node_modules/@tamagui/config/dist/esm/v6-base.native.js
var tailwindContainerSize = {
  "3xs": 256,
  "2xs": 288,
  xs: 320,
  sm: 384,
  md: 448,
  lg: 512,
  xl: 576,
  "2xl": 672,
  "3xl": 768,
  "4xl": 896,
  "5xl": 1024,
  "6xl": 1152,
  "7xl": 1280
};
var tokens2 = {
  space: tailwindSpace,
  size: tailwindSize,
  width: {
    ...tailwindSize,
    ...tailwindContainerSize
  },
  minWidth: {
    ...tailwindSize,
    ...tailwindContainerSize
  },
  maxWidth: {
    ...tailwindSize,
    ...tailwindContainerSize
  },
  inlineSize: {
    ...tailwindSize,
    ...tailwindContainerSize
  },
  minInlineSize: {
    ...tailwindSize,
    ...tailwindContainerSize
  },
  maxInlineSize: {
    ...tailwindSize,
    ...tailwindContainerSize
  },
  flexBasis: {
    ...tailwindSize,
    ...tailwindContainerSize
  },
  borderWidth: {
    0: 0,
    1: 1,
    2: 2,
    4: 4,
    8: 8
  },
  outlineWidth: {
    0: 0,
    1: 1,
    2: 2,
    4: 4,
    8: 8
  },
  outlineOffset: {
    0: 0,
    1: 1,
    2: 2,
    4: 4,
    8: 8,
    "-1": -1,
    "-2": -2,
    "-4": -4,
    "-8": -8
  },
  boxShadow: {
    "2xs": "0 1px rgb(0 0 0 / 0.05)",
    xs: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
    sm: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
    md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
    lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
    xl: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
    "2xl": "0 25px 50px -12px rgb(0 0 0 / 0.25)",
    inner: "inset 0 2px 4px 0 rgb(0 0 0 / 0.05)"
  },
  perspective: {
    dramatic: 100,
    near: 300,
    normal: 500,
    midrange: 800,
    distant: 1200
  },
  radius: {
    0: 0,
    1: 3,
    2: 5,
    3: 7,
    4: 9,
    5: 10,
    6: 16,
    7: 19,
    8: 22,
    9: 26,
    10: 34,
    11: 42,
    12: 50,
    ...tailwindRadius
  }
};
function withTailwindTypeScale(font) {
  return {
    ...font,
    size: {
      ...font.size,
      ...tailwindFontSize
    },
    lineHeight: {
      ...font.lineHeight,
      ...tailwindLineHeight
    }
  };
}
__name(withTailwindTypeScale, "withTailwindTypeScale");
var fonts2 = {
  body: withTailwindTypeScale(fonts.body),
  heading: withTailwindTypeScale(fonts.heading)
};
var selectionStyles3 = /* @__PURE__ */ __name(function selectionStyles22(theme) {
  return theme["color-5"] ? {
    backgroundColor: theme["color-5"],
    color: theme["color-11"]
  } : null;
}, "selectionStyles2");
var settings2 = {
  ...settings,
  selectionStyles: selectionStyles3
};
function themesWithColorScales(themes3, scales3) {
  var _loop = /* @__PURE__ */ __name(function(name2) {
    var scale = scales3[name2];
    if (scale.light.length !== 12 || scale.dark.length !== 12) {
      throw new Error(`color scale "${name2}" needs exactly 12 light and 12 dark values, got ${scale.light.length}/${scale.dark.length}`);
    }
    scale.light.forEach(function(value, index) {
      light3[`${name2}-${index + 1}`] = value;
    });
    scale.dark.forEach(function(value, index) {
      dark3[`${name2}-${index + 1}`] = value;
    });
  }, "_loop");
  var light3 = {};
  var dark3 = {};
  for (var name in scales3) _loop(name);
  return {
    ...themes3,
    light: (0, import_internal_runtime.copyAuthoredThemeScheme)({
      ...themes3.light,
      ...light3
    }, themes3.light),
    dark: (0, import_internal_runtime.copyAuthoredThemeScheme)({
      ...themes3.dark,
      ...dark3
    }, themes3.dark)
  };
}
__name(themesWithColorScales, "themesWithColorScales");
var alignedConfig = {
  media,
  shorthands,
  fonts: fonts2,
  settings: settings2,
  sizing: import_web.defaultSizing
};
function createV6Config(colors) {
  return {
    ...alignedConfig,
    themes: colors.scales ? themesWithColorScales(colors.themes, colors.scales) : colors.themes,
    tokens: colors.colorTokens ? {
      ...tokens2,
      color: colors.colorTokens
    } : tokens2
  };
}
__name(createV6Config, "createV6Config");

// node_modules/tamagui/dist/esm/createTamagui.native.js
var import_core2 = require("@tamagui/core/native");
var createTamagui = process.env.NODE_ENV !== "development" ? import_core2.createTamagui : function(conf) {
  var tamaguiConfig = (0, import_core2.createTamagui)(conf);
  var expected = Object.keys(tamaguiConfig.tokensParsed.size);
  for (var _i = 0, _iter = ["radius", "zIndex"]; _i < _iter.length; _i++) {
    var name = _iter[_i];
    var tokenSet = tamaguiConfig.tokensParsed[name];
    var received = Object.keys(tokenSet);
    if (received.length > 0 && !received.some(function(rk) {
      return expected.includes(rk);
    })) {
      throw new Error(`
createTamagui() invalid tokens.${name}:

Received: ${received.join(", ")}

Expected a subset of: ${expected.join(", ")}

`);
    }
  }
  return tamaguiConfig;
};

// node_modules/@tamagui/create-theme/dist/esm/createThemes.native.js
function createThemes(tokens4, tree3, options) {
  var rootKeys = Object.keys(tree3).filter(function(key) {
    return key !== "children";
  });
  if (rootKeys.length !== 2 || !("light" in tree3) || !("dark" in tree3)) {
    throw new Error('createThemes tree must have exactly the roots "light" and "dark"');
  }
  var themes3 = {};
  var deduped = /* @__PURE__ */ new Map();
  var add = /* @__PURE__ */ __name(function add1(name, definition, parent, inheritedChildren) {
    var _options_getTheme;
    var resolvedDefinition = typeof definition === "function" ? definition({ parent }) : definition;
    if (resolvedDefinition === null) return;
    var { values, children, ...recipeFields } = resolvedDefinition;
    var recipe = {
      ...parent,
      ...recipeFields
    };
    var unresolved = {
      ...options === null || options === void 0 ? void 0 : (_options_getTheme = options.getTheme) === null || _options_getTheme === void 0 ? void 0 : _options_getTheme.call(options, {
        recipe,
        name,
        tokens: tokens4
      }),
      ...values
    };
    var resolved = {};
    for (var key in unresolved) {
      var value = unresolved[key];
      var token = tokens4.color[value];
      if (token !== void 0) {
        resolved[key] = token;
        continue;
      }
      var isColor = value === "transparent" || /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value) || /^(?:rgb|rgba|hsl|hsla)\(\s*[^)]+\)$/i.test(value);
      if (isColor) {
        resolved[key] = value;
        continue;
      }
      var nearest = "";
      var nearestDistance = Number.POSITIVE_INFINITY;
      for (var tokenName in tokens4.color) {
        var previous = Array.from({ length: tokenName.length + 1 }, function(_, index) {
          return index;
        });
        for (var valueIndex = 0; valueIndex < value.length; valueIndex++) {
          var diagonal = previous[0];
          previous[0] = valueIndex + 1;
          for (var tokenIndex = 0; tokenIndex < tokenName.length; tokenIndex++) {
            var above = previous[tokenIndex + 1];
            previous[tokenIndex + 1] = Math.min(previous[tokenIndex] + 1, above + 1, diagonal + (value[valueIndex] === tokenName[tokenIndex] ? 0 : 1));
            diagonal = above;
          }
        }
        var distance = previous[tokenName.length];
        if (distance < nearestDistance) {
          nearest = tokenName;
          nearestDistance = distance;
        }
      }
      throw new Error(`Invalid color value "${value}" for theme "${name}" key "${key}".${nearest ? ` Did you mean token "${nearest}"?` : ""}`);
    }
    var scheme = recipe.scheme;
    if (scheme === "light" || scheme === "dark") {
      Object.defineProperty(resolved, /* @__PURE__ */ Symbol.for("tamagui.theme.scheme"), { value: scheme });
    }
    var identity = JSON.stringify([scheme === "light" || scheme === "dark" ? scheme : void 0, Object.keys(resolved).sort().map(function(key2) {
      return [key2, resolved[key2]];
    })]);
    themes3[name] = deduped.get(identity) || resolved;
    deduped.set(identity, themes3[name]);
    var childSets = [inheritedChildren, children];
    var _iteratorNormalCompletion = true, _didIteratorError = false, _iteratorError = void 0;
    try {
      for (var _iterator = childSets[Symbol.iterator](), _step; !(_iteratorNormalCompletion = (_step = _iterator.next()).done); _iteratorNormalCompletion = true) {
        var childSet = _step.value;
        if (!childSet) continue;
        for (var childName in childSet) {
          var fullName = `${name}_${childName}`;
          if (fullName in themes3) {
            throw new Error(`Duplicate generated theme name "${fullName}"`);
          }
          add(fullName, childSet[childName], recipe);
        }
      }
    } catch (err) {
      _didIteratorError = true;
      _iteratorError = err;
    } finally {
      try {
        if (!_iteratorNormalCompletion && _iterator.return != null) {
          _iterator.return();
        }
      } finally {
        if (_didIteratorError) {
          throw _iteratorError;
        }
      }
    }
  }, "add1");
  add("light", tree3.light, {}, tree3.children);
  add("dark", tree3.dark, {}, tree3.children);
  return themes3;
}
__name(createThemes, "createThemes");

// node_modules/@tamagui/themes/dist/esm/builder.native.js
var shades = [
  50,
  100,
  200,
  300,
  400,
  500,
  600,
  700,
  800,
  900,
  950
];
var shadows = {
  light: {
    "shadow-1": "rgba(0, 0, 0, 0.03)",
    "shadow-2": "rgba(0, 0, 0, 0.06)",
    "shadow-3": "rgba(0, 0, 0, 0.1)",
    "shadow-4": "rgba(0, 0, 0, 0.17)",
    "shadow-5": "rgba(0, 0, 0, 0.26)",
    "shadow-6": "rgba(0, 0, 0, 0.36)",
    "shadow-7": "rgba(0, 0, 0, 0.5)"
  },
  dark: {
    "shadow-1": "rgba(0, 0, 0, 0.15)",
    "shadow-2": "rgba(0, 0, 0, 0.23)",
    "shadow-3": "rgba(0, 0, 0, 0.33)",
    "shadow-4": "rgba(0, 0, 0, 0.45)",
    "shadow-5": "rgba(0, 0, 0, 0.65)",
    "shadow-6": "rgba(0, 0, 0, 0.8)",
    "shadow-7": "rgba(0, 0, 0, 0.9)"
  }
};
var light = {
  background: 50,
  "background-hover": "white",
  "background-press": 100,
  "background-focus": "white",
  "background-active": "white",
  "border-color": 200,
  "border-color-hover": 300,
  "border-color-press": 200,
  "border-color-focus": 300,
  color: 950,
  "color-hover": 950,
  "color-press": 950,
  "color-focus": 950,
  "placeholder-color": 600,
  "outline-color": 400,
  "shadow-color": "shadow-3",
  "accent-background": "brand-600",
  "accent-color": "brand-50"
};
var dark = {
  ...light,
  background: 950,
  "background-hover": 900,
  "background-press": "black",
  "background-focus": 900,
  "background-active": 900,
  "border-color": 800,
  "border-color-hover": 700,
  "border-color-press": 800,
  "border-color-focus": 700,
  color: 50,
  "color-hover": 50,
  "color-press": 50,
  "color-focus": 50,
  "placeholder-color": 500,
  "shadow-color": "shadow-3"
};
var boldLight = {
  background: 600,
  "background-hover": 500,
  "background-press": 700,
  "background-focus": 500,
  "background-active": 500,
  "border-color": 700,
  "border-color-hover": 600,
  "border-color-press": 700,
  "border-color-focus": 600,
  color: 50,
  "color-hover": 50,
  "color-press": 50,
  "color-focus": 50,
  "placeholder-color": 200,
  "outline-color": 400,
  "shadow-color": "shadow-3",
  "accent-background": "brand-50",
  "accent-color": "brand-700"
};
var boldDark = {
  ...boldLight,
  background: 500,
  "background-hover": 400,
  "background-press": 600,
  "background-focus": 400,
  "background-active": 400,
  "border-color": 600,
  "border-color-hover": 500,
  "border-color-press": 600,
  "border-color-focus": 500,
  "shadow-color": "shadow-3"
};
var tintLight = {
  background: 100,
  "background-hover": 50,
  "background-press": 200,
  "background-focus": 50,
  "background-active": 50,
  "border-color": 300,
  "border-color-hover": 400,
  "border-color-press": 300,
  "border-color-focus": 400,
  color: 700,
  "color-hover": 700,
  "color-press": 700,
  "color-focus": 700,
  "placeholder-color": 400,
  "outline-color": 400,
  "shadow-color": "shadow-3",
  "accent-background": "brand-600",
  "accent-color": "brand-50"
};
var tintDark = {
  ...tintLight,
  background: 900,
  "background-hover": 800,
  "background-press": 950,
  "background-focus": 800,
  "background-active": 800,
  "border-color": 700,
  "border-color-hover": 600,
  "border-color-press": 700,
  "border-color-focus": 600,
  color: 200,
  "color-hover": 200,
  "color-press": 200,
  "color-focus": 200,
  "placeholder-color": 500,
  "outline-color": 600,
  "shadow-color": "shadow-3"
};
var ladder = [
  "white",
  ...shades,
  "black"
];
function raise(scale, steps) {
  return Object.fromEntries(Object.entries(scale).map(function(param) {
    var [key, value] = param;
    if (!key.startsWith("background") && !key.startsWith("border-color")) {
      return [key, value];
    }
    var index = ladder.indexOf(value);
    if (index === -1) return [key, value];
    return [key, ladder[Math.max(0, Math.min(ladder.length - 1, index + steps))]];
  }));
}
__name(raise, "raise");
var levelSteps = [
  0,
  1,
  2,
  3
];
var tintSteps = [
  0,
  1,
  2,
  2
];
var tintType = {
  light: [
    700,
    800,
    900,
    900
  ],
  dark: [
    200,
    100,
    50,
    50
  ]
};
function tintLevel(scale, scheme, level) {
  var steps = scheme === "light" ? tintSteps[level - 1] : -tintSteps[level - 1];
  var color = tintType[scheme][level - 1];
  return {
    ...raise(scale, steps),
    color,
    "color-hover": color,
    "color-press": color,
    "color-focus": color
  };
}
__name(tintLevel, "tintLevel");
function activeScale(scale) {
  var background = scale["background-active"];
  return {
    ...scale,
    background,
    "background-hover": background,
    "background-press": background,
    "background-focus": background,
    "border-color-hover": scale["border-color"],
    "border-color-press": scale["border-color"],
    "border-color-focus": scale["border-color"],
    "color-hover": scale.color,
    "color-press": scale.color,
    "color-focus": scale.color
  };
}
__name(activeScale, "activeScale");
var scales = {
  normal: {
    light: {
      1: light,
      2: raise(light, levelSteps[1]),
      3: raise(light, levelSteps[2]),
      4: raise(light, levelSteps[3])
    },
    dark: {
      1: dark,
      2: raise(dark, -levelSteps[1]),
      3: raise(dark, -levelSteps[2]),
      4: raise(dark, -levelSteps[3])
    }
  },
  bold: {
    light: {
      1: boldLight,
      2: boldLight,
      3: boldLight,
      4: boldLight
    },
    dark: {
      1: boldDark,
      2: boldDark,
      3: boldDark,
      4: boldDark
    }
  },
  tint: {
    light: {
      1: tintLight,
      2: tintLevel(tintLight, "light", 2),
      3: tintLevel(tintLight, "light", 3),
      4: tintLevel(tintLight, "light", 4)
    },
    dark: {
      1: tintDark,
      2: tintLevel(tintDark, "dark", 2),
      3: tintLevel(tintDark, "dark", 3),
      4: tintLevel(tintDark, "dark", 4)
    }
  }
};
function rampReversed(scheme, scale) {
  if (scale) {
    var background = ladder.indexOf(scale.background);
    var color = ladder.indexOf(scale.color);
    if (background !== -1 && color !== -1) return background > color;
  }
  return scheme === "dark";
}
__name(rampReversed, "rampReversed");
function ramp3(palette, scheme, scale) {
  var ordered = rampReversed(scheme, scale) ? [...shades].reverse() : shades;
  return Object.fromEntries(ordered.map(function(shade, index) {
    return [`color-${index + 1}`, `${palette}-${shade}`];
  }));
}
__name(ramp3, "ramp");
function fromShades(palette, scale) {
  return Object.fromEntries(Object.entries(scale).map(function(param) {
    var [key, value] = param;
    return [key, typeof value === "number" ? `${palette}-${value}` : value];
  }));
}
__name(fromShades, "fromShades");
function channels(color) {
  var value = color.trim().toLowerCase();
  var hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(value);
  if (hex) {
    var digits = hex[1].length < 6 ? hex[1].split("").map(function(digit) {
      return digit + digit;
    }).join("") : hex[1];
    return [
      0,
      2,
      4
    ].map(function(offset) {
      return parseInt(digits.slice(offset, offset + 2), 16);
    });
  }
  var fn = /^(rgba?|hsla?)\((.+)\)$/.exec(value);
  if (!fn) return null;
  var parts = fn[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  var numbers = parts.slice(0, 3).map(function(part) {
    return Number.parseFloat(part);
  });
  if (numbers.some(function(number) {
    return Number.isNaN(number);
  })) return null;
  if (fn[1].startsWith("rgb")) return numbers;
  var [hue, saturation, lightness] = [
    numbers[0],
    numbers[1] / 100,
    numbers[2] / 100
  ];
  var chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  var x = chroma * (1 - Math.abs(hue / 60 % 2 - 1));
  var sector = Math.floor((hue % 360 + 360) % 360 / 60);
  var [r, g, b] = [
    [
      chroma,
      x,
      0
    ],
    [
      x,
      chroma,
      0
    ],
    [
      0,
      chroma,
      x
    ],
    [
      0,
      x,
      chroma
    ],
    [
      x,
      0,
      chroma
    ],
    [
      chroma,
      0,
      x
    ]
  ][sector];
  var m = lightness - chroma / 2;
  return [
    (r + m) * 255,
    (g + m) * 255,
    (b + m) * 255
  ];
}
__name(channels, "channels");
function luminance(color) {
  var rgb = channels(color);
  if (!rgb) return null;
  var [r, g, b] = rgb.map(function(channel) {
    var unit = channel / 255;
    return unit <= 0.03928 ? unit / 12.92 : Math.pow((unit + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
__name(luminance, "luminance");
function contrast(a, b) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
__name(contrast, "contrast");
var MIN_TEXT_CONTRAST = 4.5;
var MIN_PLACEHOLDER_CONTRAST = 3;
var mirroredShade = {
  50: 950,
  100: 900,
  200: 800,
  300: 700,
  400: 600,
  500: 500,
  600: 400,
  700: 300,
  800: 200,
  900: 100,
  950: 50
};
function readable(theme, colors, bold) {
  var pairs = [["accent-background", ["accent-color"]]];
  if (bold) pairs.push(["background", [
    "color",
    "color-hover",
    "color-press",
    "color-focus"
  ]]);
  var valueOf = /* @__PURE__ */ __name(function valueOf2(token) {
    var _colors_token;
    return luminance((_colors_token = colors[token]) !== null && _colors_token !== void 0 ? _colors_token : token);
  }, "valueOf2");
  var _iteratorNormalCompletion = true, _didIteratorError = false, _iteratorError = void 0;
  try {
    for (var _iterator = pairs[Symbol.iterator](), _step; !(_iteratorNormalCompletion = (_step = _iterator.next()).done); _iteratorNormalCompletion = true) {
      var [fill, keys] = _step.value;
      var fillLuminance = valueOf(theme[fill]);
      if (fillLuminance === null) continue;
      var _iteratorNormalCompletion1 = true, _didIteratorError1 = false, _iteratorError1 = void 0;
      try {
        for (var _iterator1 = keys[Symbol.iterator](), _step1; !(_iteratorNormalCompletion1 = (_step1 = _iterator1.next()).done); _iteratorNormalCompletion1 = true) {
          var key = _step1.value;
          var named = theme[key];
          var match = /^(.*)-(\d+)$/.exec(named);
          var shade = match ? Number(match[2]) : null;
          if (!match || !shade || !(shade in mirroredShade)) continue;
          var mirrored = `${match[1]}-${mirroredShade[shade]}`;
          var namedLuminance = valueOf(named);
          var mirroredLuminance = mirrored in colors ? valueOf(mirrored) : null;
          if (namedLuminance === null || mirroredLuminance === null) continue;
          var namedContrast = contrast(fillLuminance, namedLuminance);
          if (namedContrast >= MIN_TEXT_CONTRAST) continue;
          if (contrast(fillLuminance, mirroredLuminance) > namedContrast) theme[key] = mirrored;
        }
      } catch (err) {
        _didIteratorError1 = true;
        _iteratorError1 = err;
      } finally {
        try {
          if (!_iteratorNormalCompletion1 && _iterator1.return != null) {
            _iterator1.return();
          }
        } finally {
          if (_didIteratorError1) {
            throw _iteratorError1;
          }
        }
      }
    }
  } catch (err) {
    _didIteratorError = true;
    _iteratorError = err;
  } finally {
    try {
      if (!_iteratorNormalCompletion && _iterator.return != null) {
        _iterator.return();
      }
    } finally {
      if (_didIteratorError) {
        throw _iteratorError;
      }
    }
  }
  var background = valueOf(theme.background);
  var named1 = /^(.*)-(\d+)$/.exec(theme["placeholder-color"]);
  var type = /^(.*)-(\d+)$/.exec(theme.color);
  if (background !== null && named1 && type && named1[1] === type[1]) {
    var from = shades.indexOf(Number(named1[2]));
    var to = shades.indexOf(Number(type[2]));
    var direction = Math.sign(to - from);
    for (var i = from; from !== -1 && to !== -1 && i !== to + direction; i += direction) {
      var candidate = `${named1[1]}-${shades[i]}`;
      var candidateLuminance = valueOf(candidate);
      if (candidateLuminance !== null && contrast(background, candidateLuminance) >= MIN_PLACEHOLDER_CONTRAST) {
        theme["placeholder-color"] = candidate;
        break;
      }
    }
  }
  return theme;
}
__name(readable, "readable");
function getTheme(param) {
  var { recipe, tokens: themeTokens } = param;
  var _recipe_treatment, _recipe_level;
  var resting = scales[(_recipe_treatment = recipe.treatment) !== null && _recipe_treatment !== void 0 ? _recipe_treatment : "normal"][recipe.scheme][(_recipe_level = recipe.level) !== null && _recipe_level !== void 0 ? _recipe_level : 1];
  var scale = recipe.active ? activeScale(resting) : resting;
  var schemeShadows = shadows[recipe.scheme];
  return readable({
    ...ramp3(recipe.palette, recipe.scheme, scale),
    ...fromShades(recipe.palette, scale),
    ...schemeShadows,
    "shadow-color": schemeShadows[scale["shadow-color"]]
  }, themeTokens.color, recipe.treatment === "bold");
}
__name(getTheme, "getTheme");
function createLevels(max, depth) {
  if (depth === 0) return {};
  var raiseLevel = /* @__PURE__ */ __name(function raiseLevel2(by) {
    return function(param) {
      var { parent } = param;
      var _parent_level;
      var current = (_parent_level = parent.level) !== null && _parent_level !== void 0 ? _parent_level : 1;
      var level = Math.min(current + by, max);
      if (level === current) return null;
      return {
        level,
        children: createLevels(max, depth - 1)
      };
    };
  }, "raiseLevel2");
  return {
    level2: raiseLevel(1),
    level3: raiseLevel(2),
    level4: raiseLevel(3)
  };
}
__name(createLevels, "createLevels");
function levels() {
  var max = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : 4;
  return createLevels(max, 4);
}
__name(levels, "levels");
var tree = {
  light: {
    scheme: "light",
    palette: "mauve"
  },
  dark: {
    scheme: "dark",
    palette: "mauve"
  },
  children: {
    ...levels(),
    accent: {
      palette: "brand",
      treatment: "tint",
      children: levels(3)
    },
    brand: /* @__PURE__ */ __name(function brand(param) {
      var { parent } = param;
      return {
        scheme: parent.scheme === "light" ? "dark" : "light",
        children: levels()
      };
    }, "brand"),
    inverse: /* @__PURE__ */ __name(function inverse(param) {
      var { parent } = param;
      return {
        scheme: parent.scheme === "light" ? "dark" : "light",
        children: levels()
      };
    }, "inverse"),
    active: {
      active: true,
      children: levels()
    },
    black: {
      scheme: "dark",
      children: levels()
    },
    white: {
      scheme: "light",
      children: levels()
    },
    red: {
      palette: "red",
      treatment: "tint",
      children: levels(3)
    },
    yellow: {
      palette: "yellow",
      treatment: "tint",
      children: levels(3)
    },
    green: {
      palette: "green",
      treatment: "tint",
      children: levels(3)
    }
  }
};
var themes = createThemes(tokens, tree, { getTheme });

// tamagui.theme.ts
var tokens3 = {
  color: {
    ...colorTokens,
    "base-light-50": "hsla(220, 14%, 99%, 1)",
    "base-light-100": "hsla(220, 14%, 93%, 1)",
    "base-light-200": "hsla(220, 14%, 87%, 1)",
    "base-light-300": "hsla(220, 14%, 81%, 1)",
    "base-light-400": "hsla(220, 14%, 75%, 1)",
    "base-light-500": "hsla(220, 14%, 68%, 1)",
    "base-light-600": "hsla(220, 14%, 62%, 1)",
    "base-light-700": "hsla(220, 14%, 56%, 1)",
    "base-light-800": "hsla(220, 10%, 54%, 1)",
    "base-light-900": "hsla(220, 10%, 42%, 1)",
    "base-light-950": "hsla(220, 14%, 1%, 1)",
    "base-dark-50": "hsla(220, 14%, 99%, 1)",
    "base-dark-100": "hsla(220, 10%, 64%, 1)",
    "base-dark-200": "hsla(220, 10%, 48%, 1)",
    "base-dark-300": "hsla(220, 14%, 44%, 1)",
    "base-dark-400": "hsla(220, 14%, 38%, 1)",
    "base-dark-500": "hsla(220, 14%, 32%, 1)",
    "base-dark-600": "hsla(220, 14%, 26%, 1)",
    "base-dark-700": "hsla(220, 14%, 20%, 1)",
    "base-dark-800": "hsla(220, 14%, 14%, 1)",
    "base-dark-900": "hsla(220, 14%, 8%, 1)",
    "base-dark-950": "hsla(220, 14%, 2%, 1)",
    "accent-light-50": "hsla(212, 92%, 40%, 1)",
    "accent-light-100": "hsla(212, 92%, 43%, 1)",
    "accent-light-200": "hsla(212, 92%, 46%, 1)",
    "accent-light-300": "hsla(212, 92%, 49%, 1)",
    "accent-light-400": "hsla(212, 92%, 53%, 1)",
    "accent-light-500": "hsla(212, 92%, 56%, 1)",
    "accent-light-600": "hsla(212, 92%, 59%, 1)",
    "accent-light-700": "hsla(212, 92%, 62%, 1)",
    "accent-light-800": "hsla(212, 92%, 65%, 1)",
    "accent-light-900": "hsla(212, 92%, 95%, 1)",
    "accent-light-950": "hsla(212, 92%, 95%, 1)",
    "accent-dark-50": "hsla(212, 92%, 95%, 1)",
    "accent-dark-100": "hsla(212, 92%, 90%, 1)",
    "accent-dark-200": "hsla(212, 92%, 60%, 1)",
    "accent-dark-300": "hsla(212, 92%, 57%, 1)",
    "accent-dark-400": "hsla(212, 92%, 54%, 1)",
    "accent-dark-500": "hsla(212, 92%, 51%, 1)",
    "accent-dark-600": "hsla(212, 92%, 48%, 1)",
    "accent-dark-700": "hsla(212, 92%, 44%, 1)",
    "accent-dark-800": "hsla(212, 92%, 41%, 1)",
    "accent-dark-900": "hsla(212, 92%, 38%, 1)",
    "accent-dark-950": "hsla(212, 92%, 35%, 1)"
  }
};
var light2 = {
  background: 50,
  "background-hover": 100,
  "background-press": 50,
  "background-focus": 100,
  "background-active": "white",
  "border-color": 200,
  "border-color-hover": 300,
  "border-color-press": 200,
  "border-color-focus": 300,
  color: 950,
  "color-hover": 950,
  "color-press": 950,
  "color-focus": 950,
  "placeholder-color": 500,
  "outline-color": 400,
  "shadow-color": "shadow-4",
  "accent-background": "accent-light-600",
  "accent-color": "accent-light-50"
};
var dark2 = {
  background: 950,
  "background-hover": 900,
  "background-press": 950,
  "background-focus": 900,
  "background-active": 900,
  "border-color": 800,
  "border-color-hover": 700,
  "border-color-press": 800,
  "border-color-focus": 700,
  color: 50,
  "color-hover": 50,
  "color-press": 50,
  "color-focus": 50,
  "placeholder-color": 500,
  "outline-color": 400,
  "shadow-color": "shadow-4",
  "accent-background": "accent-dark-500",
  "accent-color": "accent-dark-100"
};
var scales2 = {
  light: {
    1: light2,
    2: raise(light2, 1),
    3: raise(light2, 2),
    4: raise(light2, 3)
  },
  dark: {
    1: dark2,
    2: raise(dark2, -1),
    3: raise(dark2, -2),
    4: raise(dark2, -3)
  }
};
var tree2 = {
  light: { scheme: "light", palette: "base-light" },
  dark: { scheme: "dark", palette: "base-dark" },
  children: {
    ...levels(),
    accent: /* @__PURE__ */ __name(({ parent }) => ({
      palette: parent.scheme === "dark" ? "accent-dark" : "accent-light",
      level: 1,
      children: levels()
    }), "accent"),
    inverse: /* @__PURE__ */ __name(({ parent }) => {
      const scheme = parent.scheme === "light" ? "dark" : "light";
      return {
        scheme,
        palette: scheme === "dark" ? "base-dark" : "base-light",
        level: 1,
        children: levels()
      };
    }, "inverse")
  }
};
function getTheme2({ recipe }) {
  const scale = scales2[recipe.scheme][recipe.level ?? 1];
  const schemeShadows = shadows[recipe.scheme];
  return {
    ...ramp3(recipe.palette, recipe.scheme, scale),
    ...fromShades(recipe.palette, scale),
    ...schemeShadows,
    "shadow-color": schemeShadows[scale["shadow-color"]]
  };
}
__name(getTheme2, "getTheme");
var themes2 = createThemes(tokens3, tree2, { getTheme: getTheme2 });

// tamagui.config.ts
var base = createV6Config({ themes: themes2, colorTokens: tokens3.color });
var config = createTamagui({
  ...base,
  settings: { ...base.settings, onlyAllowShorthands: false },
  animations: createAnimations(animationPresets)
});
var tamagui_config_default = config;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  config
});
