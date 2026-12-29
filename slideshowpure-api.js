const LocalizationUtils = {
  translations: {},
  locale: null,
  isLoading: {},
  cachedLocale: null,
  chunkUrlCache: {},

  async getCurrentLocale() {
    if (this.cachedLocale) {
      return this.cachedLocale;
    }

    let locale = document.documentElement.getAttribute("lang");

    if (!locale) {
      const navLang = navigator.language || navigator.userLanguage;
      locale = navLang || "en-us";
    }

    locale = locale.toLowerCase();

    this.cachedLocale = locale;
    return locale;
  },

  findTranslationChunkUrl(locale) {
    const localePrefix = locale.split("-")[0];

    if (this.chunkUrlCache[localePrefix]) {
      return this.chunkUrlCache[localePrefix];
    }

    if (window.performance && window.performance.getEntriesByType) {
      try {
        const resources = window.performance.getEntriesByType("resource");
        for (const resource of resources) {
          const url = resource.name || resource.url;
          if (
            url &&
            url.includes(`${localePrefix}-json`) &&
            url.includes(".chunk.js")
          ) {
            this.chunkUrlCache[localePrefix] = url;
            return url;
          }
        }
      } catch (e) {
        console.warn("Error checking performance entries:", e);
      }
    }

    this.chunkUrlCache[localePrefix] = null;
    return null;
  },

  extractJsonParseLiteral(chunkText) {
    const marker = "JSON.parse(";
    const markerIndex = chunkText.indexOf(marker);
    if (markerIndex === -1) return null;

    const quoteIndex = markerIndex + marker.length;
    const quote = chunkText[quoteIndex];
    if (quote !== "'" && quote !== '"') return null;

    for (let i = quoteIndex + 1; i < chunkText.length; i++) {
      if (chunkText[i] === "\\") {
        i++;
      } else if (chunkText[i] === quote) {
        return chunkText.slice(quoteIndex + 1, i);
      }
    }
    return null;
  },

  decodeJsStringLiteral(literal) {
    const simpleEscapes = {
      n: "\n",
      t: "\t",
      r: "\r",
      b: "\b",
      f: "\f",
      v: "\v",
      0: "\0",
    };
    return literal.replace(
      /\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r\n|[\s\S])/g,
      (match, esc) => {
        if (esc.length > 1 && (esc[0] === "u" || esc[0] === "x")) {
          return String.fromCharCode(parseInt(esc.slice(1), 16));
        }
        if (esc === "\r\n" || esc === "\n" || esc === "\r") return "";
        return Object.prototype.hasOwnProperty.call(simpleEscapes, esc)
          ? simpleEscapes[esc]
          : esc;
      },
    );
  },

  async loadTranslations(locale) {
    if (this.translations[locale]) return;
    if (this.isLoading[locale]) {
      await this.isLoading[locale];
      return;
    }

    const loadPromise = (async () => {
      try {
        const chunkUrl = this.findTranslationChunkUrl(locale);
        if (!chunkUrl) {
          return;
        }

        const response = await ApiUtils.safeFetch(chunkUrl);
        if (!response.ok) {
          throw new Error(
            `Failed to fetch translations: ${response.statusText}`,
          );
        }

        const chunkText = await response.text();

        try {
          const literal = this.extractJsonParseLiteral(chunkText);
          if (literal !== null) {
            this.translations[locale] = JSON.parse(
              this.decodeJsStringLiteral(literal),
            );
            return;
          }
        } catch (e) {
          console.error("Failed to parse JSON from string literal:", e);
        }

        const replaceEscaped = (text) =>
          text
            .replace(/\\"/g, '"')
            .replace(/\\n/g, "\n")
            .replace(/\\\\/g, "\\")
            .replace(/\\'/g, "'");
        try {
          const START = /^(.*)JSON\.parse\(['"]/gms;
          const END = /['"]?\)?\s*}?(\r\n|\r|\n)?}?]?\)?;(\r\n|\r|\n)?$/gms;

          const jsonString = replaceEscaped(
            chunkText.replace(START, "").replace(END, ""),
          );
          this.translations[locale] = JSON.parse(jsonString);
          return;
        } catch (e) {
          console.error("Failed to parse JSON from standard extraction.");
        }

        let jsonMatch = chunkText.match(/JSON\.parse\(['"](.*?)['"]\)/);
        if (jsonMatch) {
          try {
            const jsonString = replaceEscaped(jsonMatch[1]);
            this.translations[locale] = JSON.parse(jsonString);
            return;
          } catch (e) {
            console.error("Failed to parse JSON from direct extraction.");
          }
        }

        const jsonStart = chunkText.indexOf("{");
        const jsonEnd = chunkText.lastIndexOf("}") + 1;
        if (jsonStart !== -1 && jsonEnd > jsonStart) {
          const jsonString = chunkText.substring(jsonStart, jsonEnd);
          try {
            this.translations[locale] = JSON.parse(jsonString);
            return;
          } catch (e) {
            console.error("Failed to parse JSON from chunk:", e);
          }
        }
      } catch (error) {
        console.error("Error loading translations:", error);
      } finally {
        this.isLoading[locale] = null;
      }
    })();

    this.isLoading[locale] = loadPromise;
    await loadPromise;
  },

  getLocalizedString(key, fallback, ...args) {
    const locale = this.cachedLocale || "en-us";
    let translated = this.translations[locale]?.[key] || fallback;

    if (args.length > 0) {
      for (let i = 0; i < args.length; i++) {
        translated = translated.split(`{${i}}`).join(args[i]);
      }
    }

    return translated;
  },
};

const ApiUtils = {

  itemFieldsQuery() {
    return [

      "fields=Overview,Genres,Taglines,RemoteTrailers,ChildCount,LocalTrailerCount",
      "enableUserData=true",
      "enableImageTypes=Backdrop,Logo,Primary",
      "enableTotalRecordCount=false",
    ].join("&");
  },

  // Absolute URL on the Jellyfin server, refusing any other origin.
  serverUrl(path) {
    const base = STATE.jellyfinData.serverAddress;
    const url = new URL(path, base);
    if (url.origin !== new URL(base).origin) {
      throw new Error(`MediaBar: refusing cross-origin URL ${url.origin}`);
    }
    return url.href;
  },

  allowedRequestUrl(rawUrl) {
    const allowedOrigins = new Set([window.location.origin, "https://sponsor.ajay.app"]);
    const serverAddress = STATE?.jellyfinData?.serverAddress;
    if (serverAddress) {
      try {
        allowedOrigins.add(new URL(serverAddress, window.location.origin).origin);
      } catch {
        // Ignore invalid server address and fall back to the page origin.
      }
    }
    const base = serverAddress || window.location.origin;
    const url = new URL(rawUrl, base);
    if (!allowedOrigins.has(url.origin)) {
      throw new Error(`MediaBar: refusing request to untrusted origin ${url.origin}`);
    }
    return url.href;
  },

  async safeFetch(rawUrl, options) {
    return fetch(this.allowedRequestUrl(rawUrl), options);
  },

  async fetchItemsByIds(ids) {
    if (!ids.length) return [];

    try {
      const response = await this.safeFetch(
        `${STATE.jellyfinData.serverAddress}/Items` +
          `?Ids=${ids.map(encodeURIComponent).join(",")}` +
          `&Recursive=true&${this.itemFieldsQuery()}`,
        { headers: this.getAuthHeaders() },
      );

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          STATE.slideshow.credentialsRejected = true;
        }
        console.warn(`Slideshow: could not load listed items (${response.status}).`);
        return [];
      }

      const { Items: items = [] } = await response.json();
      return items;
    } catch (error) {
      console.error("Error fetching listed items:", error);
      return [];
    }
  },

  async getSkipSegments(videoId) {

    if (!CONFIG.enableSponsorBlock) return 0;

    try {

      const categories = '["intro"]';
      const response = await this.safeFetch(
        `https://sponsor.ajay.app/api/skipSegments?videoID=${videoId}&categories=${categories}`,
      );

      if (response.status === 200) {
        const segments = await response.json();
        const introSegment = segments.find((s) => s.segment[0] < 5);

        if (introSegment) {
          console.log(
            `[SponsorBlock] Skipping intro for ${videoId}. Start at: ${introSegment.segment[1]}`,
          );
          return Math.ceil(introSegment.segment[1]);
        }
      }
      return 0;
    } catch (error) {
      return 0;
    }
  },

  async fetchListEntries() {
    try {
      const listFileName = `${STATE.jellyfinData.serverAddress}/web/avatars/list.txt?userId=${STATE.jellyfinData.userId}`;
      const response = await this.safeFetch(listFileName);

      if (!response.ok) {

        if (response.status !== 404) {
          console.warn(
            `Slideshow: list.txt returned ${response.status}; using library items.`,
          );
        }
        return EMPTY_LIST;
      }

      const contentType = response.headers.get("content-type") || "";
      if (/html|xml/i.test(contentType)) {
        console.warn(
          "Slideshow: list.txt returned HTML rather than a text file " +
            "(likely a proxy fallback); using library items.",
        );
        return EMPTY_LIST;
      }

      const text = await response.text();
      if (/^\s*</.test(text)) {
        console.warn(
          "Slideshow: list.txt content looks like markup; using library items.",
        );
        return EMPTY_LIST;
      }

      const ids = [];
      const filters = [];

      text
        .split(/\r?\n/)
        .map((line) => line.trim())

        .filter((line) => line && !line.startsWith("#"))
        .forEach((line) => {

          if (/^[0-9a-f-]{32,36}$/i.test(line)) {
            ids.push(line);
            return;
          }

          const filter = parseListFilter(line);
          if (filter) {
            filters.push(filter);
            return;
          }

          console.warn(
            `Slideshow: ignoring list.txt line "${line}". Expected an item id ` +
              `or one of ${Object.keys(LIST_FILTER_PARAMS).join(", ")} ` +
              `followed by ":". Prefix a line with # to comment it out.`,
          );
        });

      return { ids, filters };
    } catch (error) {
      console.error("Error fetching list.txt:", error);
      return EMPTY_LIST;
    }
  },

  async fetchItemsByFilter(filter) {
    try {
      const response = await this.safeFetch(
        `${STATE.jellyfinData.serverAddress}/Items` +
          `?IncludeItemTypes=Movie,Series&Recursive=true` +
          `&${filter.param}=${encodeURIComponent(filter.value)}` +
          `&SortBy=Random&Limit=${CONFIG.maxItems}` +
          `&${this.itemFieldsQuery()}`,
        { headers: this.getAuthHeaders() },
      );

      if (!response.ok) {
        console.warn(
          `Slideshow: ${filter.key}:${filter.value} failed (${response.status}).`,
        );
        return [];
      }

      const { Items: items = [] } = await response.json();
      if (!items.length) {
        console.warn(
          `Slideshow: ${filter.key}:${filter.value} matched nothing.`,
        );
      }
      return items;
    } catch (error) {
      console.error(`Error resolving ${filter.key}:${filter.value}:`, error);
      return [];
    }
  },

  async fetchListedItems(entries) {
    const [byId, ...byFilter] = await Promise.all([
      entries.ids.length ? this.fetchItemsByIds(entries.ids) : [],
      ...entries.filters.map((filter) => this.fetchItemsByFilter(filter)),
    ]);

    const seen = new Set();
    const merged = [];
    byId.concat(...byFilter).forEach((item) => {
      if (!item || seen.has(item.Id)) return;
      seen.add(item.Id);
      merged.push(item);
    });

    return merged;
  },

  async fetchItemPage(types, limit, library = null) {
    const query = new URLSearchParams({
      IncludeItemTypes: types,
      Recursive: "true",
      hasOverview: "true",
      imageTypes: "Logo,Backdrop",
      SortBy: "Random",
      isPlayed: "False",
      Limit: String(limit),
    });
    this.itemFieldsQuery()
      .split("&")
      .forEach((pair) => {
        const [key, value = ""] = pair.split("=");
        query.set(key, value);
      });
    if (library) query.set("ParentId", library.Id);

    const response = await this.safeFetch(this.serverUrl(`/Items?${query}`), {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {

      if (response.status === 401 || response.status === 403) {
        STATE.slideshow.credentialsRejected = true;
        console.warn(
          "Slideshow: stored credentials rejected; waiting for ApiClient.",
        );
        return [];
      }

      console.error(
        `Failed to fetch items: ${response.status} ${response.statusText}`,
      );
      return [];
    }

    const { Items: items = [] } = await response.json();

    const withLogos = items.filter((item) => item.ImageTags && item.ImageTags.Logo);

    if (library) withLogos.forEach((item) => (item.LibraryId = library.Id));

    return withLogos;
  },

  async fetchAcrossLibraries(types, limit, libraries) {
    if (!libraries.length) return await this.fetchItemPage(types, limit);

    const pages = await Promise.all(
      libraries.map((library) => this.fetchItemPage(types, limit, library)),
    );

    const merged = [];
    const longest = Math.max(0, ...pages.map((page) => page.length));
    for (let i = 0; i < longest; i++) {
      pages.forEach((page) => {
        if (i < page.length) merged.push(page[i]);
      });
    }

    return merged.slice(0, limit);
  },

  async fetchViews() {
    if (STATE.jellyfinData.views) return STATE.jellyfinData.views;

    try {
      const response = await this.safeFetch(
        `${STATE.jellyfinData.serverAddress}/Users/${STATE.jellyfinData.userId}/Views`,
        { headers: this.getAuthHeaders() },
      );
      if (!response.ok) {
        console.warn(
          `Slideshow: could not list libraries (${response.status}); using all.`,
        );
        return [];
      }
      const { Items: views = [] } = await response.json();
      STATE.jellyfinData.views = views;
      return views;
    } catch (error) {
      console.error("Error fetching libraries:", error);
      return [];
    }
  },

  async resolveLibraries(names) {
    if (!names.length) return [];

    const views = await this.fetchViews();
    if (!views.length) return [];

    const matched = [];

    names.forEach((name) => {
      const wanted = String(name).trim().toLowerCase();
      const view = views.find((v) => (v.Name || "").toLowerCase() === wanted);
      if (view) matched.push(view);
      else {
        console.warn(
          `Slideshow: no library named "${name}". Known libraries:`,
          views.map((v) => v.Name).join(", "),
        );
      }
    });

    return matched;
  },

  async fetchItemsFromServer() {
    try {
      if (!STATE.jellyfinData.accessToken) {
        console.warn("Access token not available. Skipping API request.");
        return [];
      }

      if (!STATE.jellyfinData.serverAddress) {
        console.warn("Server address not available. Skipping API request.");
        return [];
      }

      const movieQuota = Math.max(0, CONFIG.maxMovies || 0);
      const seriesQuota = Math.max(0, CONFIG.maxSeries || 0);

      let libraries = await this.resolveLibraries(CONFIG.libraries);

      const trailerLibraries = await this.resolveLibraries(
        CONFIG.trailerLibraries,
      );
      STATE.slideshow.trailerLibraryIds = new Set(
        trailerLibraries.map((view) => view.Id),
      );
      if (!libraries.length && trailerLibraries.length) {
        libraries = await this.fetchViews();
      }

      if (!movieQuota && !seriesQuota) {
        return await this.fetchAcrossLibraries(
          "Movie,Series",
          CONFIG.maxItems,
          libraries,
        );
      }

      const [movies, series] = await Promise.all([
        movieQuota
          ? this.fetchAcrossLibraries("Movie", movieQuota, libraries)
          : [],
        seriesQuota
          ? this.fetchAcrossLibraries("Series", seriesQuota, libraries)
          : [],
      ]);

      const merged = movies.concat(series);
      if (merged.length) return merged;

      if (STATE.slideshow.credentialsRejected) return [];

      console.warn(
        "Slideshow: the configured quota matched no items; using the pooled query.",
      );
      return await this.fetchAcrossLibraries(
        "Movie,Series",
        CONFIG.maxItems,
        libraries,
      );
    } catch (error) {
      console.error("Error fetching items:", error);
      return [];
    }
  },

  async fetchLocalTrailerUrl(itemId) {
    try {
      const response = await this.safeFetch(
        `${STATE.jellyfinData.serverAddress}/Items/${itemId}/LocalTrailers`,
        { headers: this.getAuthHeaders() },
      );
      if (!response.ok) return null;

      const trailers = await response.json();
      const trailer = Array.isArray(trailers) ? trailers[0] : null;
      if (!trailer?.Id) return null;

      const mediaSourceId = trailer.MediaSources?.[0]?.Id || trailer.Id;

      return (
        `${STATE.jellyfinData.serverAddress}/Videos/${trailer.Id}/stream` +
        `?static=true&mediaSourceId=${encodeURIComponent(mediaSourceId)}` +
        `&api_key=${encodeURIComponent(STATE.jellyfinData.accessToken)}`
      );
    } catch (error) {
      console.warn(`Could not resolve local trailer for ${itemId}:`, error);
      return null;
    }
  },

  getAuthHeaders() {
    return {
      Authorization: `MediaBrowser Client="${STATE.jellyfinData.appName}", Device="${STATE.jellyfinData.deviceName}", DeviceId="${STATE.jellyfinData.deviceId}", Version="${STATE.jellyfinData.appVersion}", Token="${STATE.jellyfinData.accessToken}"`,
    };
  },

  async playItem(itemId) {
    try {
      const sessionId = await this.getSessionId();
      if (!sessionId) {
        console.error("Session ID not found.");
        return false;
      }

      const playUrl = `${STATE.jellyfinData.serverAddress}/Sessions/${sessionId}/Playing?playCommand=PlayNow&itemIds=${itemId}`;
      const playResponse = await this.safeFetch(playUrl, {
        method: "POST",
        headers: this.getAuthHeaders(),
      });

      if (!playResponse.ok) {
        throw new Error(
          `Failed to send play command: ${playResponse.statusText}`,
        );
      }

      console.log("Play command sent successfully to session:", sessionId);
      return true;
    } catch (error) {
      console.error("Error sending play command:", error);
      return false;
    }
  },

  async getSessionId() {
    try {
      const response = await this.safeFetch(
        `${
          STATE.jellyfinData.serverAddress
        }/Sessions?deviceId=${encodeURIComponent(STATE.jellyfinData.deviceId)}`,
        {
          headers: this.getAuthHeaders(),
        },
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch session data: ${response.statusText}`);
      }

      const sessions = await response.json();

      if (!sessions || sessions.length === 0) {
        console.warn(
          "No sessions found for deviceId:",
          STATE.jellyfinData.deviceId,
        );
        return null;
      }

      return sessions[0].Id;
    } catch (error) {
      console.error("Error fetching session data:", error);
      return null;
    }
  },

  async toggleFavorite(itemId, button) {
    try {
      const isFavorite = button.classList.contains("favorited");

      const url = this.serverUrl(
        `/UserFavoriteItems/${encodeURIComponent(itemId)}`,
      );
      const method = isFavorite ? "DELETE" : "POST";

      const response = await this.safeFetch(url, {
        method,
        headers: {
          ...ApiUtils.getAuthHeaders(),
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to toggle favorite: ${response.statusText}`);
      }

      button.classList.toggle("favorited", !isFavorite);

      const cached = STATE.slideshow.loadedItems[itemId];
      if (cached) {
        cached.UserData = cached.UserData || {};
        cached.UserData.IsFavorite = !isFavorite;
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
    }
  },
};

class SlideTimer {

  constructor(callback, interval) {
    this.callback = callback;
    this.interval = interval;
    this.timerId = null;

    this.resumeId = null;
    this.startedAt = null;
    this.remaining = interval;
    this.start();
  }

  stop() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.resumeId) {
      clearTimeout(this.resumeId);
      this.resumeId = null;
    }
    this.remaining = this.interval;
    this.startedAt = null;
    return this;
  }

  start() {
    if (this.timerId || this.resumeId) return this;
    this.startedAt = Date.now();
    this.remaining = this.interval;
    this.timerId = setInterval(this.callback, this.interval);
    return this;
  }

  pause() {
    if (!this.timerId && !this.resumeId) return this;

    const elapsed = this.startedAt ? Date.now() - this.startedAt : 0;
    this.remaining = Math.max(0, this.interval - (elapsed % this.interval));

    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.resumeId) {
      clearTimeout(this.resumeId);
      this.resumeId = null;
    }
    return this;
  }

  resume() {
    if (this.timerId || this.resumeId) return this;

    if (this.remaining >= this.interval) return this.start();

    this.startedAt = Date.now() - (this.interval - this.remaining);
    this.resumeId = setTimeout(() => {
      this.resumeId = null;

      this.startedAt = Date.now();
      this.remaining = this.interval;
      this.timerId = setInterval(this.callback, this.interval);
      this.callback();
    }, this.remaining);
    return this;
  }

  restart() {
    return this.stop().start();
  }
}

