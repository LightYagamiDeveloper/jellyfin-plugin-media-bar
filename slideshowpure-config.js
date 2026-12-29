/*
 * Jellyfin Slideshow by M0RPH3US v6.1.3
 */

const CONFIG = {
  IMAGE_SVG: {
    freshTomato() {
      const ns = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(ns, "svg");
      svg.setAttribute("xmlns", ns);
      svg.setAttribute("height", "18");
      svg.setAttribute("viewBox", "0 0 138.75 141.25");
      svg.setAttribute("width", "18");
      svg.setAttribute("version", "1.1");
      const layer1 = document.createElementNS(ns, "g");
      layer1.setAttribute("fill", "#f93208");
      const bodyPath = document.createElementNS(ns, "path");
      bodyPath.setAttribute(
        "d",
        "m20.154 40.829c-28.149 27.622-13.657 61.011-5.734 71.931 35.254 41.954 92.792 25.339 111.89-5.9071 4.7608-8.2027 22.554-53.467-23.976-78.009z",
      );
      const topPath = document.createElementNS(ns, "path");
      topPath.setAttribute(
        "d",
        "m39.613 39.265 4.7778-8.8607 28.406-5.0384 11.119 9.2082z",
      );
      layer1.append(bodyPath, topPath);
      const layer2 = document.createElementNS(ns, "g");
      const leafPath = document.createElementNS(ns, "path");
      leafPath.setAttribute(
        "d",
        "m39.436 8.5696 8.9682-5.2826 6.7569 15.479c3.7925-6.3226 13.79-16.316 24.939-4.6684-4.7281 1.2636-7.5161 3.8553-7.7397 8.4768 15.145-4.1697 31.343 3.2127 33.539 9.0911-10.951-4.314-27.695 10.377-41.771 2.334 0.009 15.045-12.617 16.636-19.902 17.076 2.077-4.996 5.591-9.994 1.474-14.987-7.618 8.171-13.874 10.668-33.17 4.668 4.876-1.679 14.843-11.39 24.448-11.425-6.775-2.467-12.29-2.087-17.814-1.475 2.917-3.961 12.149-15.197 28.625-8.476z",
      );
      leafPath.setAttribute("fill", "#02902e");
      layer2.appendChild(leafPath);
      svg.append(layer1, layer2);
      return svg;
    },
    rottenTomato() {
      const ns = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(ns, "svg");
      svg.setAttribute("xmlns", ns);
      svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
      svg.setAttribute("viewBox", "0 0 145 140");
      svg.setAttribute("width", "20");
      svg.setAttribute("height", "18");
      const path = document.createElementNS(ns, "path");
      path.setAttribute("fill", "#0fc755");
      path.setAttribute(
        "d",
        "M47.4 35.342c-13.607-7.935-12.32-25.203 2.097-31.88 26.124-6.531 29.117 13.78 22.652 30.412-6.542 24.11 18.095 23.662 19.925 10.067 3.605-18.412 19.394-26.695 31.67-16.359 12.598 12.135 7.074 36.581-17.827 34.187-16.03-1.545-19.552 19.585.839 21.183 32.228 1.915 42.49 22.167 31.04 35.865-15.993 15.15-37.691-4.439-45.512-19.505-6.8-9.307-17.321.11-13.423 6.502 12.983 19.465 2.923 31.229-10.906 30.62-13.37-.85-20.96-9.06-13.214-29.15 3.897-12.481-8.595-15.386-16.57-5.45-11.707 19.61-28.865 13.68-33.976 4.19-3.243-7.621-2.921-25.846 24.119-23.696 16.688 4.137 11.776-12.561-.63-13.633-9.245-.443-30.501-7.304-22.86-24.54 7.34-11.056 24.958-11.768 33.348 6.293 3.037 4.232 8.361 11.042 18.037 5.033 3.51-5.197 1.21-13.9-8.809-20.135z",
      );
      svg.appendChild(path);
      return svg;
    },
  },
  // ms each slide is shown before advancing. 12000 = 12s.
  shuffleInterval: 12000,
  // ms between retries when waiting on Jellyfin. 250-1000.
  retryInterval: 500,
  // px of horizontal travel before a swipe counts. Lower = twitchier.
  minSwipeDistance: 50,
  // ms between checks for the app being ready (loading screen only).
  loadingCheckInterval: 100,
  // legacy character cap for the synopsis. The CSS line-clamp does the real work.
  maxPlotLength: 360,
  // how many titles to pull from the library. Items without logo art are dropped after this.
  maxItems: 50,

  // movies per run when quotas are on. 0 = off (or none, if maxSeries > 0).
  maxMovies: 0,
  // series per run when quotas are on. 0 = off (or none, if maxMovies > 0).
  maxSeries: 0,

  // library display names the bar may draw from, e.g. ["Movies","4K Movies"]. Empty = all.
  libraries: [],

  // library display names allowed to autoplay trailers. Empty = wherever trailers are otherwise enabled.
  trailerLibraries: [],
  // slides built ahead of the current one. 1 = next only; >1 also builds the previous.
  preloadCount: 1,

  // upper bound on pagination dots. Fewer titles than this show one dot each.
  maxDots: 5,

  // leading slides that must include every item type present. 0 = off (plain proportional shuffle).
  mixTypesInFirst: 3,
  // ms of the crossfade between slides. Must match the CSS transition.
  fadeTransitionDuration: 500,
  // true|false. Ken Burns zoom and blur-in on the backdrop and logo.
  slideAnimationEnabled: true,
  // true|false. Master switch for trailer playback, local and YouTube.
  enableTrailers: true,

  // true|false. Also play trailers on the small/touch layout. Off by default; only useful if the phone layout has a landscape frame.
  allowTrailersOnTouch: false,

  // name fragments that demote a trailer (sign language, vertical crops, etc).
  trailerAlternateCutTerms: [
    "sign language",
    "asl trailer",
    "audio description",
    "audio described",
    "described audio",
    "vertical",
  ],

  // true|false. Mirror the slide onto Jellyfin's page backdrop. Intrusive: it deletes Jellyfin's own backdrop layers while active.
  syncPageBackdrop: false,
  // ms to wait for the YouTube iframe API before giving up and carrying on.
  youtubeApiLoadTimeoutMs: 8000,

  // ms the backdrop is shown before the trailer starts. 0 = immediately.
  trailerStartDelayMs: 3500,

  // ms to wait for playback to actually begin before resuming the slideshow. Guards a silent failure.
  trailerPlaybackWatchdogMs: 4000,
  // 0-100. Volume once unmuted. Trailers always start muted.
  trailerVolume: 50,

  // true|false. Show the uploader's default captions on YouTube trailers. Off by default: the trailer fills the bar behind the home rows, so captions land on top of them.
  trailerCaptions: false,

  // px. At or below this width the layout is swipe-only: no arrows, no trailer, no volume.
  touchLayoutMaxWidth: 767,

  // true|false. Black overlay hiding the app until the slideshow is ready. Not needed since the early start.
  showLoadingScreen: false,

  // ms before the overlay lifts regardless. Prevents a permanent black screen.
  loadingScreenTimeoutMs: 10000,

  // ms to wait for a signed-in user before giving up entirely.
  authWaitTimeoutMs: 30000,

  // ms between sign-in checks during the first moments. Cheap, so it is tight.
  authFastPollIntervalMs: 30,
  // ms of fast polling before backing off to retryInterval.
  authFastPollWindowMs: 8000,

  // true|false. Start from Jellyfin's stored credentials instead of waiting for window.ApiClient (~2.4s earlier).
  earlyStartFromStoredCredentials: true,

  // true|false. Paint a blurred approximation of the backdrop while the real image loads. Costs no request.
  useBlurHashPlaceholder: true,

  // "marquee" | "plate" | "classic". marquee = spec line + progress rule, panel on phone. plate = type on a tinted panel. classic = the original.
  layout: "marquee",

  // 0-1. Plate layout only. Target lightness of the panel. 0.035 holds white text near 12:1.
  plateLuminance: 0.035,
  // 0-1. Plate layout only. Lightness of the accent taken from the artwork.
  plateAccentLuminance: 0.42,

  // CSS colour. Plate panel when an item has no BlurHash to derive from.
  plateFallback: "rgb(28 30 34)",
  // CSS colour. Accent when an item has no BlurHash.
  plateAccentFallback: "rgb(150 156 166)",

  // max rows in the plate layout's spec table. Fields are added in priority order.
  plateSpecRows: 4,

  // true|false. Prefer a trailer file on the server over the YouTube embed. Avoids embed blocks and autoplay refusals.
  preferLocalTrailers: true,

  // true|false. Hold the rotation while the pointer is over the stage. Resumes mid-period, does not restart.
  pauseOnHover: true,

  // true|false. Keep the shuffled order and position for the browser session, so returning to home resumes.
  rememberOrderForSession: true,

  // true|false. Skip trailers when the browser reports a metered connection.
  respectDataSaver: true,

  // true|false. Also time Jellyfin's own rows for comparison. Costs a body-wide observer; read marks via performance.getEntriesByType('mark').
  measureStartup: false,

  // true|false. Look up trailer intros via sponsor.ajay.app. Sends the video id to a third party, so off by default.
  enableSponsorBlock: false,
};

const STORED_CONFIG_KEY = "mediabar.config";
const STORED_CONFIG_VERSION = 1;
const RATING_FRACTION_DIGITS = 1;
const CRITIC_FRACTION_DIGITS = 0;
// 100ns ticks per minute, the unit of Jellyfin's RunTimeTicks.
const TICKS_PER_MINUTE = 10000000 * 60;

// Uniform random in [0, 1) from the platform CSPRNG.
const randomUnit = () => {
  const buffer = new Uint32Array(1);
  window.crypto.getRandomValues(buffer);
  return buffer[0] / 2 ** 32;
};

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const CONFIG_RULES = {
  shuffleInterval: [2000, 600000],
  retryInterval: [50, 10000],
  minSwipeDistance: [10, 400],
  loadingCheckInterval: [16, 5000],
  maxPlotLength: [40, 4000],
  maxItems: [1, 500],
  maxMovies: [0, 500],
  maxSeries: [0, 500],
  preloadCount: [0, 10],
  maxDots: [1, 40],
  mixTypesInFirst: [0, 20],
  fadeTransitionDuration: [0, 5000],
  youtubeApiLoadTimeoutMs: [1000, 60000],
  trailerStartDelayMs: [0, 60000],
  trailerPlaybackWatchdogMs: [500, 60000],
  trailerVolume: [0, 100],
  touchLayoutMaxWidth: [320, 2000],
  loadingScreenTimeoutMs: [1000, 120000],
  authWaitTimeoutMs: [1000, 300000],
  authFastPollIntervalMs: [10, 5000],
  authFastPollWindowMs: [0, 60000],
  plateLuminance: [0, 1],
  plateAccentLuminance: [0, 1],
  plateSpecRows: [1, 8],
  layout: ["classic", "marquee", "plate"],
  plateFallback: "colour",
  plateAccentFallback: "colour",
};

const STRUCTURAL_CONFIG_KEYS = new Set([
  "layout",
  "maxItems",
  "maxMovies",
  "maxSeries",
  "maxDots",
  "mixTypesInFirst",
  "preloadCount",
  "plateLuminance",
  "plateAccentLuminance",
  "plateFallback",
  "plateAccentFallback",
  "plateSpecRows",
  "useBlurHashPlaceholder",
  "libraries",
  "trailerLibraries",
]);

const lockedConfigKeys = new Set();

const validateConfigValue = (key, value) => {
  const current = CONFIG[key];
  const rule = CONFIG_RULES[key];

  if (typeof current === "boolean") {
    if (typeof value === "boolean") return value;

    if (value === "true" || value === "1") return true;
    if (value === "false" || value === "0") return false;
    return null;
  }

  if (typeof current === "number") {
    const parsed = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(parsed)) return null;
    if (!Array.isArray(rule)) return parsed;
    return Math.min(rule[1], Math.max(rule[0], parsed));
  }

  if (typeof current === "string") {
    const text = String(value);
    if (Array.isArray(rule)) return rule.includes(text) ? text : null;

    if (rule === "colour") {
      return window.CSS?.supports("color", text) ? text : null;
    }
    return text;
  }

  if (Array.isArray(current)) {
    return Array.isArray(value) ? value.map(String) : null;
  }

  return null;
};

const applyImageSvgOverrides = (svgs) => {
  if (!svgs || typeof svgs !== "object") return false;

  let changed = false;
  for (const [rawKey, value] of Object.entries(svgs)) {
    const key = rawKey.charAt(0).toLowerCase() + rawKey.slice(1);
    if (!(key in CONFIG.IMAGE_SVG)) continue;
    if (typeof value !== "string" || !/^\s*<svg[\s>]/i.test(value)) continue;
    CONFIG.IMAGE_SVG[key] = value;
    changed = true;
  }
  return changed;
};

const applyConfig = (source, options = {}) => {
  if (!source || typeof source !== "object") return [];

  const { trusted = false, sentinel = null, label = "override" } = options;
  const changed = [];

  if (trusted && Array.isArray(source.lock)) {
    source.lock.forEach((key) => lockedConfigKeys.add(String(key)));
  }

  for (const [rawKey, value] of Object.entries(source)) {
    if (rawKey === "lock" || rawKey === "__v") continue;

    if (rawKey === "IMAGE_SVG" || rawKey === "ImageSvgs" || rawKey === "imageSvgs") {
      if (trusted && applyImageSvgOverrides(value)) changed.push("IMAGE_SVG");
      continue;
    }

    const key =
      rawKey in CONFIG ? rawKey : rawKey.charAt(0).toLowerCase() + rawKey.slice(1);

    if (!(key in CONFIG)) continue;
    if (!trusted && lockedConfigKeys.has(key)) continue;
    if (sentinel !== null && value === sentinel) continue;

    const clean = validateConfigValue(key, value);
    if (clean === null) {
      console.warn(
        `[slideshow] ignoring ${label}.${rawKey} =`,
        value,
        "(invalid; keeping",
        CONFIG[key],
        ")",
      );
      continue;
    }

    if (CONFIG[key] !== clean) {
      CONFIG[key] = clean;
      changed.push(key);
    }
  }

  return changed;
};

const readStoredConfig = () => {
  try {
    const raw = localStorage.getItem(STORED_CONFIG_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;

    if (parsed.__v !== STORED_CONFIG_VERSION) {
      localStorage.removeItem(STORED_CONFIG_KEY);
      return null;
    }
    return parsed;
  } catch {

    return null;
  }
};

const saveStoredConfig = (patch) => {
  const next = {
    ...(readStoredConfig() || {}),
    ...patch,
    __v: STORED_CONFIG_VERSION,
  };
  try {
    localStorage.setItem(STORED_CONFIG_KEY, JSON.stringify(next));
  } catch {

  }
  return next;
};

const readUrlConfig = () => {
  const found = {};
  try {
    const hash = window.location.hash;
    const hashQuery = hash.includes("?")
      ? hash.slice(hash.indexOf("?") + 1)
      : "";

    for (const params of [
      new URLSearchParams(window.location.search),
      new URLSearchParams(hashQuery),
    ]) {
      for (const [key, value] of params) {
        if (key.startsWith("ss_")) found[key.slice(3)] = value;
      }
    }
  } catch {
    return found;
  }
  return found;
};

const setConfig = (patch) => {
  saveStoredConfig(patch);
  const changed = applyConfig(patch, { label: "runtime" });

  if (changed.includes("shuffleInterval") && STATE.slideshow.slideInterval) {
    STATE.slideshow.slideInterval.interval = CONFIG.shuffleInterval;
  }

  if (changed.some((key) => STRUCTURAL_CONFIG_KEYS.has(key))) {
    resetSlideshowState();
    bootstrap();
  }
  return changed;
};

const clearStoredConfig = () => {
  try {
    localStorage.removeItem(STORED_CONFIG_KEY);
  } catch {

  }
};

applyConfig(window.MediaBarConfig, {
  trusted: true,
  sentinel: -1,
  label: "plugin",
});
applyConfig(window.SlideshowConfig, { trusted: true, label: "index.html" });

const CONFIG_SERVER_DEFAULTS = JSON.parse(JSON.stringify(CONFIG));

applyConfig(readStoredConfig(), { label: "localStorage" });
applyConfig(readUrlConfig(), { label: "url" });

const STATE = {
  jellyfinData: {
    userId: null,
    appName: null,
    appVersion: null,
    deviceName: null,
    deviceId: null,
    accessToken: null,
    serverAddress: null,

    views: null,
  },
  slideshow: {
    hasInitialized: false,
    isBootstrapping: false,
    signOutWatcherAttached: false,
    listenersAttached: false,
    isTransitioning: false,
    isPaused: false,
    currentSlideIndex: 0,
    containerFocused: false,
    slideInterval: null,
    itemIds: [],
    loadedItems: {},
    createdSlides: {},

    slideVideoIds: {},
    trailerStartTimer: null,
    trailerWatchdog: null,

    trailerLibraryIds: null,
    firstSlideShown: false,
    hoverHeld: false,
    resumeIndex: 0,
    startedFromStoredCredentials: false,
    credentialsRejected: false,
    homeRenderWatched: false,
    totalItems: 0,
    isLoading: false,
    players: {},
    ytPromise: null,
    isMuted: true,
    isVideoPlaying: false,
  },
};

// YouTube loads its caption module once playback starts, so this runs on ready and again on play.
const hideTrailerCaptions = (player) => {
  if (CONFIG.trailerCaptions) return;
  try {
    player.unloadModule("captions");
    player.unloadModule("cc");
  } catch (err) {
    // player not ready or no caption module: nothing to hide
  }
};

const loadYouTubeAPI = () => {
  if (STATE.slideshow.ytPromise) return STATE.slideshow.ytPromise;

  STATE.slideshow.ytPromise = new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve(window.YT);
      return;
    }

    let timeout;
    let settled = false;
    const previousReady = window.onYouTubeIframeAPIReady;
    const finish = (YT = null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve(YT && YT.Player ? YT : null);
    };

    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === "function") {
        previousReady();
      }
      finish(window.YT);
    };

    let tag = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!tag) {
      tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      tag.onerror = () => {
        console.warn(
          "YouTube iframe API failed to load; continuing without trailers.",
        );
        finish();
      };
      const firstScriptTag = document.getElementsByTagName("script")[0];
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    }

    timeout = setTimeout(() => {
      console.warn(
        "Timed out loading YouTube iframe API; continuing without trailers.",
      );
      finish();
    }, CONFIG.youtubeApiLoadTimeoutMs);
  });
  return STATE.slideshow.ytPromise;
};

const mark = (name) => {
  try {
    performance.mark(`sspure:${name}`);
  } catch (error) {

  }
};

const markJellyfinHomeRender = () => {

  if (!CONFIG.measureStartup) return;
  if (STATE.slideshow.homeRenderWatched) return;
  STATE.slideshow.homeRenderWatched = true;

  const alreadyRendered = () =>
    document.querySelector(".homeSectionsContainer .sectionTitle, .homeSectionsContainer .card");

  if (alreadyRendered()) {
    mark("jellyfin-home-rows");
    return;
  }

  const observer = new MutationObserver(() => {
    if (!alreadyRendered()) return;
    mark("jellyfin-home-rows");
    observer.disconnect();
  });
  observer.observe(document.body, { childList: true, subtree: true });

  setTimeout(() => observer.disconnect(), 30000);
};

const isUserLoggedIn = () => {
  try {
    const apiClient = window.ApiClient;
    return Boolean(
      apiClient &&
        typeof apiClient.isLoggedIn === "function" &&
        apiClient.isLoggedIn() &&
        apiClient.accessToken() &&
        apiClient.getCurrentUserId(),
    );
  } catch (error) {
    console.error("Error checking login status:", error);
    return false;
  }
};

const hasUsableCredentials = () => {
  try {
    const apiClient = window.ApiClient;
    return Boolean(
      apiClient &&
        typeof apiClient.accessToken === "function" &&
        apiClient.accessToken() &&
        apiClient.serverAddress() &&
        apiClient.getCurrentUserId(),
    );
  } catch (error) {
    return false;
  }
};

const readStoredCredentials = () => {
  if (!CONFIG.earlyStartFromStoredCredentials) return null;

  try {
    const raw = localStorage.getItem("jellyfin_credentials");
    if (!raw) return null;

    const server = JSON.parse(raw)?.Servers?.[0];
    if (!server?.AccessToken || !server?.UserId) return null;

    const serverAddress =
      server.ManualAddress || server.LocalAddress || window.location.origin;
    if (!serverAddress) return null;

    return {
      userId: server.UserId,
      accessToken: server.AccessToken,
      serverAddress: serverAddress.replace(/\/$/, ""),
      serverId: server.Id || null,
    };
  } catch (error) {
    return null;
  }
};

const initJellyfinData = () => {
  try {

    if (hasUsableCredentials()) {
      const apiClient = window.ApiClient;
      STATE.jellyfinData = {
        userId: apiClient.getCurrentUserId() || null,
        appName: apiClient.appName() || "Jellyfin Web",
        appVersion: apiClient.appVersion() || "unknown",
        deviceName: apiClient.deviceName() || "Browser",
        deviceId: apiClient.deviceId() || null,
        accessToken: apiClient.accessToken() || null,
        serverId: apiClient.serverId() || null,
        serverAddress: apiClient.serverAddress() || null,
      };
      STATE.slideshow.startedFromStoredCredentials = false;
    } else {

      const stored = readStoredCredentials();
      if (!stored) return false;

      STATE.jellyfinData = {
        userId: stored.userId,
        appName: "Jellyfin Web",
        appVersion: "unknown",
        deviceName: "Browser",
        deviceId: localStorage.getItem("_deviceId2") || null,
        accessToken: stored.accessToken,
        serverId: stored.serverId,
        serverAddress: stored.serverAddress,
      };
      STATE.slideshow.startedFromStoredCredentials = true;
    }

    return Boolean(
      STATE.jellyfinData.userId &&
        STATE.jellyfinData.accessToken &&
        STATE.jellyfinData.serverAddress,
    );
  } catch (error) {
    console.error("Error reading Jellyfin client data:", error);
    return false;
  }
};

const initLocalization = async () => {
  try {
    const locale = await LocalizationUtils.getCurrentLocale();
    await LocalizationUtils.loadTranslations(locale);
    console.log("✅ Localization initialized");
  } catch (error) {
    console.error("Error initializing localization:", error);
  }
};

const initLoadingScreen = () => {
  if (!CONFIG.showLoadingScreen) return;

  const currentPath = window.location.href.toLowerCase();
  const isHomePage =
    currentPath.includes("/web/#/home.html") ||
    currentPath.includes("/web/#/home") ||
    currentPath.includes("/web/index.html#/home.html") ||
    currentPath.endsWith("/web/index.html#/home") ||
    currentPath.endsWith("/web/");

  if (!isHomePage) return;

  const loadingDiv = document.createElement("div");
  loadingDiv.className = "bar-loading";
  loadingDiv.id = "page-loader";

  const loaderContent = document.createElement("div");
  loaderContent.className = "loader-content";

  const splashLogo = document.createElement("div");
  splashLogo.className = "splashLogo";
  const loaderHeading = document.createElement("h1");
  loaderHeading.appendChild(splashLogo);
  loaderContent.appendChild(loaderHeading);

  const progressContainer = document.createElement("div");
  progressContainer.className = "progress-container";
  ["progress-bar", "progress-gap", "unfilled-bar"].forEach((name) => {
    const bar = document.createElement("div");
    bar.className = name;
    bar.id = name;
    progressContainer.appendChild(bar);
  });
  loaderContent.appendChild(progressContainer);

  loadingDiv.appendChild(loaderContent);
  document.body.appendChild(loadingDiv);

  requestAnimationFrame(() => {
    document.querySelector(".bar-loading h1 div").style.opacity = "1";
  });

  const progressBar = document.getElementById("progress-bar");
  const unfilledBar = document.getElementById("unfilled-bar");

  let progress = 0;
  let lastIncrement = 5;

  const progressInterval = setInterval(() => {
    if (progress < 95) {
      lastIncrement = Math.max(0.5, lastIncrement * 0.98);
      const randomFactor = 0.8 + randomUnit() * 0.4;
      const increment = lastIncrement * randomFactor;
      progress += increment;
      progress = Math.min(progress, 95);

      progressBar.style.width = `${progress}%`;
      unfilledBar.style.width = `${100 - progress}%`;
    }
  }, 150);

  const checkInterval = setInterval(() => {
    const loginFormLoaded = document.querySelector(".manualLoginForm");
    const activeTab = document.querySelector(".pageTabContent.is-active");

    if (loginFormLoaded) {
      finishLoading();
      return;
    }

    if (activeTab) {
      const tabIndex = activeTab.getAttribute("data-index");

      if (tabIndex === "0") {
        const homeSections = document.querySelector(".homeSectionsContainer");
        const slidesContainer = document.querySelector("#slides-container");

        if (homeSections && slidesContainer) {
          finishLoading();
        }
      } else {
        if (
          activeTab.children.length > 0 ||
          activeTab.innerText.trim().length > 0
        ) {
          finishLoading();
        }
      }
    }
  }, CONFIG.loadingCheckInterval);

  let finished = false;
  const finishLoading = () => {
    if (finished) return;
    finished = true;

    clearInterval(progressInterval);
    clearInterval(checkInterval);
    clearTimeout(safetyTimeout);

    progressBar.style.transition = prefersReducedMotion()
      ? "none"
      : "width 300ms ease-in-out";
    progressBar.style.width = "100%";
    unfilledBar.style.width = "0%";

    const loader = document.getElementById("page-loader");
    if (!loader) return;

    setTimeout(() => {
      loader.style.opacity = "0";
      setTimeout(() => loader.remove(), 300);
    }, 300);
  };

  const safetyTimeout = setTimeout(() => {
    console.warn(
      "Loading screen timed out after " +
        CONFIG.loadingScreenTimeoutMs +
        "ms; removing overlay.",
    );
    finishLoading();
  }, CONFIG.loadingScreenTimeoutMs);
};

const resetSlideshowState = () => {
  console.log("🔄 Resetting slideshow state...");

  if (STATE.slideshow.slideInterval) {
    STATE.slideshow.slideInterval.stop();
  }

  destroyAllPlayers();

  PageBackdrop.clear();

  const container = document.getElementById("slides-container");
  if (container) {
    container.remove();
  }

  STATE.slideshow.hasInitialized = false;
  STATE.slideshow.isTransitioning = false;
  STATE.slideshow.isPaused = false;
  STATE.slideshow.currentSlideIndex = 0;
  STATE.slideshow.containerFocused = false;
  STATE.slideshow.slideInterval = null;
  STATE.slideshow.itemIds = [];
  STATE.slideshow.loadedItems = {};
  STATE.slideshow.createdSlides = {};
  STATE.slideshow.totalItems = 0;
  STATE.slideshow.isVideoPlaying = false;
  STATE.slideshow.trailerLibraryIds = null;

  STATE.jellyfinData.views = null;
};

const destroyAllPlayers = () => {
  Object.keys(STATE.slideshow.players).forEach((itemId) => {
    const player = STATE.slideshow.players[itemId];
    if (player && typeof player.destroy === "function") {
      try {
        player.destroy();
      } catch (error) {
        console.warn("Error destroying player:", error);
      }
    }
  });
  STATE.slideshow.players = {};
  STATE.slideshow.isVideoPlaying = false;
};

const waitForSignIn = () => {
  if (isUserLoggedIn()) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const deadline = Date.now() + CONFIG.authWaitTimeoutMs;
    const started = Date.now();

    const tick = () => {

      if (isUserLoggedIn() || readStoredCredentials()) {
        mark("credentials-available");
        resolve();
        return;
      }

      if (Date.now() > deadline) {
        reject(new Error("Timed out waiting for sign-in"));
        return;
      }

      const elapsed = Date.now() - started;
      const interval =
        elapsed < CONFIG.authFastPollWindowMs
          ? CONFIG.authFastPollIntervalMs
          : CONFIG.retryInterval;
      setTimeout(tick, interval);
    };

    tick();
  });
};

const bootstrap = async () => {
  if (STATE.slideshow.hasInitialized || STATE.slideshow.isBootstrapping) return;
  STATE.slideshow.isBootstrapping = true;

  mark("bootstrap-start");
  markJellyfinHomeRender();
  initLoadingScreen();
  watchForSignOut();

  try {
    await waitForSignIn();
    mark("signed-in");

    if (!initJellyfinData()) {
      console.warn("Slideshow: ApiClient data incomplete, not starting.");
      return;
    }

    await initLocalization();
    mark("localization-ready");

    await slidesInit();

    if (
      STATE.slideshow.credentialsRejected &&
      STATE.slideshow.startedFromStoredCredentials
    ) {
      STATE.slideshow.credentialsRejected = false;
      resetSlideshowState();
      STATE.slideshow.isBootstrapping = false;

      await new Promise((resolve) => {
        const waitForApiClient = () => {
          if (hasUsableCredentials()) resolve();
          else setTimeout(waitForApiClient, CONFIG.retryInterval);
        };
        waitForApiClient();
      });

      console.log("Slideshow: retrying with ApiClient credentials.");
      await bootstrap();
    }
  } catch (error) {
    console.warn("Slideshow: not starting —", error.message);
  } finally {
    STATE.slideshow.isBootstrapping = false;
  }
};

const watchForSignOut = () => {
  if (STATE.slideshow.signOutWatcherAttached) return;
  STATE.slideshow.signOutWatcherAttached = true;

  window.addEventListener("hashchange", () => {
    if (STATE.slideshow.hasInitialized && !isUserLoggedIn()) {
      console.log("Slideshow: signed out, tearing down.");
      resetSlideshowState();
    } else if (!STATE.slideshow.hasInitialized && isUserLoggedIn()) {
      bootstrap();
    }
  });
};

bootstrap();

