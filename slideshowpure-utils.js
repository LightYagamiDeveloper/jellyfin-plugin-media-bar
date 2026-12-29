const SlideUtils = {

  shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(randomUnit() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
  },

  mixTypesInHead(items, windowSize) {
    if (!windowSize || items.length <= windowSize) return items;

    const result = [...items];
    const presentTypes = new Set(result.map((item) => item.Type));
    if (presentTypes.size < 2) return result;

    for (const type of presentTypes) {
      const head = result.slice(0, windowSize);
      if (head.some((item) => item.Type === type)) continue;

      const from = result.findIndex(
        (item, index) => index >= windowSize && item.Type === type,
      );
      if (from === -1) continue;

      const counts = {};
      head.forEach((item) => {
        counts[item.Type] = (counts[item.Type] || 0) + 1;
      });
      const spare = head
        .map((item, index) => (counts[item.Type] > 1 ? index : -1))
        .filter((index) => index !== -1);
      if (!spare.length) break;

      const to = spare[Math.floor(randomUnit() * spare.length)];
      [result[from], result[to]] = [result[to], result[from]];
    }

    return result;
  },

  createSeparator() {
    const separator = document.createElement("i");
    separator.className = "material-icons fiber_manual_record separator-icon";
    return separator;
  },

  formatNumber(value, fractionDigits) {
    const locale =
      LocalizationUtils.cachedLocale || navigator.language || undefined;
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(value);
  },

  svgNode(markup) {
    try {
      const parsed = new DOMParser().parseFromString(markup, "image/svg+xml");
      if (parsed.querySelector("parsererror")) {
        console.warn("Unable to parse SVG icon; skipping it.");
        return null;
      }
      return document.importNode(parsed.documentElement, true);
    } catch (error) {
      console.warn("Unable to parse SVG icon:", error);
      return null;
    }
  },

  createElement(tag, attributes = {}, content = null) {
    const element = document.createElement(tag);

    Object.entries(attributes).forEach(([key, value]) => {
      if (key === "style" && typeof value === "object") {
        Object.entries(value).forEach(([prop, val]) => {
          element.style[prop] = val;
        });
      } else if (key === "className") {
        element.className = value;
      } else if (key === "textContent") {
        element.textContent = value;
      } else if (key.startsWith("on") && typeof value === "function") {
        element.addEventListener(key.slice(2), value);
      } else if (typeof value === "boolean") {

        element[key] = value;
      } else {
        element.setAttribute(key, value);
      }
    });

    if (content) {
      if (typeof content === "string") {
        element.textContent = content;
      } else {
        element.appendChild(content);
      }
    }

    return element;
  },

  getOrCreateSlidesContainer() {
    let container = document.getElementById("slides-container");
    if (!container) {
      container = this.createElement("div", { id: "slides-container" });
      document.body.appendChild(container);
    }

    container.classList.toggle("layout-plate", CONFIG.layout === "plate");
    container.classList.toggle("layout-marquee", CONFIG.layout === "marquee");

    const root = document.documentElement;
    root.classList.toggle("sspure-plate", CONFIG.layout === "plate");
    root.classList.toggle("sspure-marquee", CONFIG.layout === "marquee");

    return container;
  },

  buildGenres(genresArray) {
    if (!Array.isArray(genresArray) || genresArray.length === 0) return null;

    const genres = genresArray.slice(0, 3).filter(Boolean);
    if (!genres.length) return null;

    const fragment = document.createDocumentFragment();
    genres.forEach((genre, index) => {
      if (index > 0) fragment.appendChild(this.createSeparator());
      const span = document.createElement("span");
      span.textContent = genre;
      fragment.appendChild(span);
    });
    return fragment;
  },
};

const isDataSaverOn = () => {
  if (!CONFIG.respectDataSaver) return false;
  try {
    return Boolean(navigator.connection?.saveData);
  } catch (error) {
    return false;
  }
};

const LIST_FILTER_PARAMS = {
  genre: "Genres",
  tag: "Tags",
  studio: "Studios",
  year: "Years",
  person: "Person",
  rating: "OfficialRatings",
};

const EMPTY_LIST = Object.freeze({ ids: [], filters: [] });

const parseListFilter = (line) => {
  const colon = line.indexOf(":");
  if (colon < 1) return null;

  const key = line.slice(0, colon).trim().toLowerCase();
  const param = LIST_FILTER_PARAMS[key];
  if (!param) return null;

  const value = line
    .slice(colon + 1)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .join("|");

  if (!value) return null;
  return { key, param, value };
};

const trailersAllowedFor = (item) => {
  const allowed = STATE.slideshow.trailerLibraryIds;
  if (!allowed || !allowed.size) return true;
  if (!item.LibraryId) return true;
  return allowed.has(item.LibraryId);
};

const createLocalPlayer = (video) => ({
  isLocal: true,
  element: video,
  playVideo() {

    const started = video.play();
    if (started && typeof started.catch === "function") {
      started.catch(() => {
        video.dispatchEvent(new Event("error"));
      });
    }
  },
  pauseVideo() {
    video.pause();
  },
  seekTo(seconds) {
    try {
      video.currentTime = seconds || 0;
    } catch (error) {

    }
  },
  mute() {
    video.muted = true;
  },
  unMute() {
    video.muted = false;
  },
  setVolume(percent) {
    video.volume = Math.max(0, Math.min(1, (percent || 0) / 100));
  },
  getPlayerState() {
    return video.paused ? 2 : 1;
  },
  destroy() {
    try {
      video.pause();
      video.removeAttribute("src");
      video.load();
      video.remove();
    } catch (error) {

    }
  },
});

/*
 * BlurHash decoder adapted from the Wolt TypeScript implementation:
 * https://github.com/woltapp/blurhash/tree/master/TypeScript
 *
 * MIT License
 * Copyright (c) 2018 Wolt Enterprises
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
const BlurHash = {
  DIGITS:
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~",

  decode83(str, start, end) {
    let value = 0;
    for (let i = start; i < end; i++) {
      const digit = this.DIGITS.indexOf(str[i]);
      if (digit === -1) return NaN;
      value = value * 83 + digit;
    }
    return value;
  },

  toLinear(value) {
    const v = value / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  },

  fromLinear(value) {
    const v = Math.max(0, Math.min(1, value));
    return Math.round(
      (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255,
    );
  },

  decodeDC(value) {
    return [
      this.toLinear(value >> 16),
      this.toLinear((value >> 8) & 255),
      this.toLinear(value & 255),
    ];
  },

  decodeAC(value, maxValue) {
    const quant = (v) => {
      const n = Math.floor(v);
      return Math.sign(n - 9) * Math.pow(Math.abs(n - 9) / 9, 2) * maxValue;
    };
    return [
      quant(value / (19 * 19)),
      quant((value / 19) % 19),
      quant(value % 19),
    ];
  },

  toDataURL(hash, width = 32, height = 18) {
    try {
      if (typeof hash !== "string" || hash.length < 6) return null;

      const sizeFlag = this.decode83(hash, 0, 1);
      const numX = (sizeFlag % 9) + 1;
      const numY = Math.floor(sizeFlag / 9) + 1;
      if (hash.length !== 4 + 2 * numX * numY) return null;

      const maxValue = (this.decode83(hash, 1, 2) + 1) / 166;
      const colours = new Array(numX * numY);
      colours[0] = this.decodeDC(this.decode83(hash, 2, 6));
      for (let i = 1; i < colours.length; i++) {
        const from = 4 + i * 2;
        colours[i] = this.decodeAC(
          this.decode83(hash, from, from + 2),
          maxValue,
        );
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) return null;

      const imageData = context.createImageData(width, height);
      const pixels = imageData.data;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let r = 0;
          let g = 0;
          let b = 0;
          for (let j = 0; j < numY; j++) {
            for (let i = 0; i < numX; i++) {
              const basis =
                Math.cos((Math.PI * x * i) / width) *
                Math.cos((Math.PI * y * j) / height);
              const colour = colours[i + j * numX];
              r += colour[0] * basis;
              g += colour[1] * basis;
              b += colour[2] * basis;
            }
          }
          const index = 4 * (x + y * width);
          pixels[index] = this.fromLinear(r);
          pixels[index + 1] = this.fromLinear(g);
          pixels[index + 2] = this.fromLinear(b);
          pixels[index + 3] = 255;
        }
      }

      context.putImageData(imageData, 0, 0);
      return canvas.toDataURL();
    } catch (error) {
      return null;
    }
  },

  plateColours(item) {
    const hashes = item?.ImageBlurHashes?.Backdrop;
    const hash = hashes ? Object.values(hashes)[0] : null;
    if (typeof hash !== "string" || hash.length < 6) return null;

    try {
      const dc = this.decodeDC(this.decode83(hash, 2, 6));
      if (dc.some((channel) => Number.isNaN(channel))) return null;

      const luminance = 0.2126 * dc[0] + 0.7152 * dc[1] + 0.0722 * dc[2];
      const pin = (target) => {
        const scale = target / (luminance || 1e-6);
        return dc.map((channel) => Math.min(1, channel * scale));
      };
      const toCss = (linear) =>
        `rgb(${linear.map((channel) => this.fromLinear(channel)).join(" ")})`;

      return {
        plate: toCss(pin(CONFIG.plateLuminance)),
        accent: toCss(pin(CONFIG.plateAccentLuminance)),
      };
    } catch (error) {
      return null;
    }
  },

  forItem(item, imageType, tag) {
    const hashes = item?.ImageBlurHashes?.[imageType];
    if (!hashes) return null;
    if (tag && hashes[tag]) return hashes[tag];
    const first = Object.values(hashes)[0];
    return typeof first === "string" ? first : null;
  },
};

