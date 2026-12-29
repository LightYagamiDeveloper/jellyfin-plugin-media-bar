const SettingsPanel = {
  element: null,
  controls: new Map(),
  isOpen: false,
  pausedByPanel: false,

  FIELDS: [
    {
      key: "layout",
      label: "Layout",
      type: "choice",
      options: [
        ["plate", "Plate"],
        ["marquee", "Marquee"],
        ["classic", "Classic"],
      ],
    },
    {

      key: "contentMode",
      label: "Display",
      type: "choice",
      locks: ["maxMovies", "maxSeries"],
      options: [
        ["all", "Everything"],
        ["movies", "Movies"],
        ["series", "TV shows"],
        ["even", "Even mix"],
      ],
      read: () => {
        const movies = CONFIG.maxMovies;
        const series = CONFIG.maxSeries;
        if (!movies && !series) return "all";
        if (movies && !series) return "movies";
        if (!movies && series) return "series";

        return "even";
      },
      write: (value) => {
        const total = CONFIG.maxItems;
        const half = Math.max(1, Math.round(total / 2));
        if (value === "movies") return { maxMovies: total, maxSeries: 0 };
        if (value === "series") return { maxMovies: 0, maxSeries: total };
        if (value === "even") return { maxMovies: half, maxSeries: half };
        return { maxMovies: 0, maxSeries: 0 };
      },
    },
    {

      key: "libraries",
      label: "Libraries",
      type: "multichoice",
    },
    {
      key: "shuffleInterval",
      label: "Slide duration",
      type: "range",
      min: 3000,
      max: 60000,
      step: 1000,
      format: (value) => `${Math.round(value / 1000)}s`,
    },
    { key: "slideAnimationEnabled", label: "Motion effects", type: "switch" },

    { key: "syncPageBackdrop", label: "Sync page backdrop", type: "switch" },
    { key: "pauseOnHover", label: "Pause on hover", type: "switch" },
    { key: "enableTrailers", label: "Trailers", type: "switch" },

    {
      key: "allowTrailersOnTouch",
      label: "Trailers on phones",
      type: "switch",
    },
    {
      key: "trailerVolume",
      label: "Trailer volume",
      type: "range",
      min: 0,
      max: 100,
      step: 5,
      format: (value) => `${value}%`,
    },
    { key: "trailerCaptions", label: "Trailer captions", type: "switch" },
    {
      key: "trailerLibraries",
      label: "Trailers from",
      type: "multichoice",
    },
    {
      key: "rememberOrderForSession",
      label: "Resume where I left off",
      type: "switch",
    },
    { key: "respectDataSaver", label: "Respect data saver", type: "switch" },
  ],

  build() {
    if (this.element) return this.element;

    const panel = SlideUtils.createElement("div", {
      className: "ss-settings",
      role: "dialog",
      "aria-label": "Slideshow settings",
      "aria-hidden": "true",
    });

    const header = SlideUtils.createElement("div", {
      className: "ss-settings-head",
    });
    header.appendChild(SlideUtils.createElement("h2", {}, "Slideshow"));
    const closeButton = SlideUtils.createElement("button", {
      className: "ss-settings-close",
      type: "button",
      "aria-label": "Close settings",
      onclick: () => this.close(),
    });
    closeButton.appendChild(
      SlideUtils.createElement("i", { className: "material-icons" }, "close"),
    );
    header.appendChild(closeButton);
    panel.append(header);

    const body = SlideUtils.createElement("div", { className: "ss-settings-body" });
    this.FIELDS.forEach((field) => body.append(this.buildRow(field)));
    panel.append(body);

    const footer = SlideUtils.createElement("div", { className: "ss-settings-foot" });
    footer.append(
      SlideUtils.createElement("button", {
        className: "ss-settings-reset",
        type: "button",
        textContent: "Reset to server defaults",
        onclick: () => this.reset(),
      }),
    );
    panel.append(footer);

    panel.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key === "Escape") this.close();
    });

    document.body.append(panel);
    this.element = panel;
    return panel;
  },

  buildRow(field) {
    const locked = (field.locks || [field.key]).some((key) =>
      lockedConfigKeys.has(key),
    );
    const row = SlideUtils.createElement("div", {
      className: `ss-set-row${locked ? " is-locked" : ""}`,
    });
    const label = SlideUtils.createElement("span", {
      className: "ss-set-label",
      textContent: field.label,
    });
    row.append(label);

    if (field.type === "switch") {
      const input = SlideUtils.createElement("input", {
        type: "checkbox",
        className: "ss-switch",
        disabled: locked,
        onchange: (event) => this.commit(field.key, event.target.checked),
      });
      row.append(input);
      this.controls.set(field.key, input);
    }

    if (field.type === "range") {
      const readout = SlideUtils.createElement("span", {
        className: "ss-set-value",
      });
      const input = SlideUtils.createElement("input", {
        type: "range",
        className: "ss-range",
        min: String(field.min),
        max: String(field.max),
        step: String(field.step),
        disabled: locked,

        oninput: (event) => {
          readout.textContent = field.format(Number(event.target.value));
        },
        onchange: (event) => this.commit(field.key, Number(event.target.value)),
      });
      row.append(readout, input);
      this.controls.set(field.key, input);
      input.dataset.readout = "1";
      input._readout = readout;
      input._format = field.format;
    }

    if (field.type === "choice") {
      const group = SlideUtils.createElement("div", { className: "ss-choice" });
      const buttons = field.options.map(([value, text]) => {
        const button = SlideUtils.createElement("button", {
          className: "ss-choice-btn",
          type: "button",
          textContent: text,
          disabled: locked,
          onclick: () => this.commit(field.key, value),
        });
        button.dataset.value = value;
        group.append(button);
        return button;
      });
      row.classList.add("is-stacked");
      row.append(group);
      this.controls.set(field.key, { group, buttons });
    }

    if (field.type === "multichoice") {
      const group = SlideUtils.createElement("div", { className: "ss-multi" });
      const boxes = new Map();
      row.classList.add("is-stacked");
      row.append(group);
      this.controls.set(field.key, { group, boxes });

      this.populateMultichoice(field, group, boxes, locked);
    }

    if (locked) {
      row.append(
        SlideUtils.createElement("span", {
          className: "ss-set-note",
          textContent: "Set by your server administrator",
        }),
      );
    }
    return row;
  },

  async populateMultichoice(field, group, boxes, locked) {
    if (boxes.size) return;

    const views = await ApiUtils.fetchViews();

    if (!views.length) {
      group.append(
        SlideUtils.createElement("span", {
          className: "ss-set-note",
          textContent: "Could not read your libraries.",
        }),
      );
      return;
    }

    views.forEach((view) => {
      const item = SlideUtils.createElement("label", {
        className: "ss-multi-item",
      });
      const input = SlideUtils.createElement("input", {
        type: "checkbox",
        className: "ss-multi-box",
        disabled: locked,
        onchange: () => this.commitMultichoice(field.key),
      });
      item.append(
        input,
        SlideUtils.createElement("span", { textContent: view.Name }),
      );
      group.append(item);
      boxes.set(view.Name, input);
    });

    this.sync();
  },

  commitMultichoice(key) {
    const control = this.controls.get(key);
    const names = [...control.boxes]
      .filter(([, input]) => input.checked)
      .map(([name]) => name);

    if (!names.length) {
      this.sync();
      return;
    }

    this.commit(key, names.length === control.boxes.size ? [] : names);
  },

  commit(key, value) {
    const field = this.FIELDS.find((entry) => entry.key === key);
    setConfig(field?.write ? field.write(value) : { [key]: value });

    this.sync();
  },

  sync() {
    this.controls.forEach((control, key) => {
      const field = this.FIELDS.find((entry) => entry.key === key);
      const value = field?.read ? field.read() : CONFIG[key];

      if (control instanceof HTMLInputElement) {
        if (control.type === "checkbox") {
          control.checked = Boolean(value);
        } else {
          control.value = String(value);
          if (control._readout) {
            control._readout.textContent = control._format(Number(value));
          }
        }
        return;
      }

      if (control.boxes) {
        const chosen = new Set((value || []).map(String));
        control.boxes.forEach((input, name) => {
          input.checked = chosen.size === 0 || chosen.has(name);
        });
        return;
      }

      control.buttons.forEach((button) => {
        const active = button.dataset.value === String(value);
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
    });

    const volume = this.controls.get("trailerVolume");
    if (volume instanceof HTMLInputElement) {
      const off = !CONFIG.enableTrailers;
      volume.disabled = off || lockedConfigKeys.has("trailerVolume");
      volume.closest(".ss-set-row")?.classList.toggle("is-inactive", off);
    }

    const trailerLibs = this.controls.get("trailerLibraries");
    if (trailerLibs?.boxes) {
      const off = !CONFIG.enableTrailers;
      const locked = lockedConfigKeys.has("trailerLibraries");
      trailerLibs.boxes.forEach((input) => {
        input.disabled = off || locked;
      });
      trailerLibs.group
        .closest(".ss-set-row")
        ?.classList.toggle("is-inactive", off);
    }
  },

  reset() {
    clearStoredConfig();
    applyConfig(CONFIG_SERVER_DEFAULTS, { trusted: true, label: "reset" });
    resetSlideshowState();
    bootstrap();
    this.sync();
  },

  open() {
    this.build();
    this.sync();
    this.isOpen = true;
    this.element.classList.add("is-open");

    document
      .getElementById("slides-container")
      ?.classList.add("settings-open");
    this.element.setAttribute("aria-hidden", "false");

    if (!STATE.slideshow.isPaused) {
      STATE.slideshow.slideInterval?.pause();
      this.pausedByPanel = true;
    }

    this.element.querySelector(".ss-settings-close")?.focus();
    document.addEventListener("pointerdown", this.onOutsidePointer, true);
  },

  close() {
    if (!this.element) return;
    this.isOpen = false;
    this.element.classList.remove("is-open");
    document
      .getElementById("slides-container")
      ?.classList.remove("settings-open");
    this.element.setAttribute("aria-hidden", "true");

    if (this.pausedByPanel) {
      if (!STATE.slideshow.isPaused) STATE.slideshow.slideInterval?.resume();
      this.pausedByPanel = false;
    }
    document.removeEventListener("pointerdown", this.onOutsidePointer, true);
    document.querySelector(".ss-settings-toggle")?.focus();
  },

  toggle() {
    this.isOpen ? this.close() : this.open();
  },

  onOutsidePointer: (event) => {
    const panel = SettingsPanel.element;
    if (!panel || !SettingsPanel.isOpen) return;
    if (panel.contains(event.target)) return;
    if (event.target.closest?.(".ss-settings-toggle")) return;
    SettingsPanel.close();
  },
};

const initArrowNavigation = () => {
  const container = SlideUtils.getOrCreateSlidesContainer();

  const leftArrow = SlideUtils.createElement(
    "div",
    {
      className: "arrow left-arrow",
      role: "button",
      tabIndex: "0",
      "aria-label": LocalizationUtils.getLocalizedString("Previous", "Previous"),
      onclick: (e) => {
        e.preventDefault();
        e.stopPropagation();
        SlideshowManager.prevSlide();
      },
    },
    SlideUtils.createElement("i", { className: "material-icons chevron_left" }),
  );

  const rightArrow = SlideUtils.createElement(
    "div",
    {
      className: "arrow right-arrow",
      role: "button",
      tabIndex: "0",
      "aria-label": LocalizationUtils.getLocalizedString("Next", "Next"),
      onclick: (e) => {
        e.preventDefault();
        e.stopPropagation();
        SlideshowManager.nextSlide();
      },
    },
    SlideUtils.createElement("i", { className: "material-icons chevron_right" }),
  );

  const volumeBtn = SlideUtils.createElement(
    "div",
    {
      className: "volume-toggle ss-chrome",
      onclick: (e) => {
        e.preventDefault();
        e.stopPropagation();
        SlideshowManager.toggleMute();
      },
    },
    SlideUtils.createElement("i", { className: "material-icons" }, "volume_off"),
  );

  const pauseButton = SlideUtils.createElement(
    "div",
    {
      className: "pause-button ss-chrome",
      tabIndex: "0",
      "aria-label": LocalizationUtils.getLocalizedString("ButtonPause", "Pause"),
      title: LocalizationUtils.getLocalizedString("ButtonPause", "Pause"),
      onclick: (e) => {
        e.preventDefault();
        e.stopPropagation();
        SlideshowManager.togglePause();
      },
    },
    SlideUtils.createElement("i", { className: "material-icons" }, "pause"),
  );

  const settingsBtn = SlideUtils.createElement(
    "div",
    {
      className: "ss-settings-toggle ss-chrome",
      role: "button",
      tabIndex: "0",
      "aria-label": "Slideshow settings",
      title: "Slideshow settings",
      onclick: (e) => {
        e.preventDefault();
        e.stopPropagation();
        SettingsPanel.toggle();
      },
      onkeydown: (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        e.stopPropagation();
        SettingsPanel.toggle();
      },
    },
    SlideUtils.createElement("i", { className: "material-icons" }, "settings"),
  );

  container.append(leftArrow, rightArrow, volumeBtn, pauseButton, settingsBtn);
};

const isTouchLayout = () =>
  window.matchMedia(`(max-width: ${CONFIG.touchLayoutMaxWidth}px)`).matches;

const isPlateLayout = () => CONFIG.layout === "plate";

const isMarqueeLayout = () => CONFIG.layout === "marquee";

const slidesInit = async () => {
  if (STATE.slideshow.hasInitialized) {
    console.log("⚠️ Slideshow already initialized, skipping");
    return;
  }
  STATE.slideshow.hasInitialized = true;

  try {
    console.log("🌟 Initializing Enhanced Jellyfin Slideshow");

    await SlideshowManager.loadSlideshowData();

    LayoutSync.init();

    SlideshowManager.initTouchEvents();
    SlideshowManager.initHoverPause();
    initArrowNavigation();

    if (!STATE.slideshow.listenersAttached) {
      STATE.slideshow.listenersAttached = true;
      SlideshowManager.initKeyboardEvents();
      initPageVisibilityHandler();
      VisibilityObserver.init();
    } else {
      VisibilityObserver.updateVisibility();
    }

    console.log("✅ Enhanced Jellyfin Slideshow initialized successfully");
  } catch (error) {
    console.error("Error initializing slideshow:", error);
    STATE.slideshow.hasInitialized = false;
  }
};

const initPageVisibilityHandler = () => {
  let wasVideoPlayingBeforeHide = false;

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      console.log("Tab inactive - pausing slideshow and videos");
      wasVideoPlayingBeforeHide = STATE.slideshow.isVideoPlaying;

      if (STATE.slideshow.slideInterval) {
        STATE.slideshow.slideInterval.pause();
      }
      SlideshowManager.setProgressRunning(false);
      const currentItemId =
        STATE.slideshow.itemIds[STATE.slideshow.currentSlideIndex];
      if (currentItemId && STATE.slideshow.players[currentItemId]) {
        const player = STATE.slideshow.players[currentItemId];
        if (typeof player.pauseVideo === "function") {
          try {
            player.pauseVideo();
            STATE.slideshow.isVideoPlaying = false;
          } catch (e) {
            console.warn("Error pausing video on tab hide:", e);
          }
        }
      }
    } else {
      console.log("Tab active - resuming slideshow");
      if (!STATE.slideshow.isPaused && VisibilityObserver.wasVisible) {
        const currentItemId =
          STATE.slideshow.itemIds[STATE.slideshow.currentSlideIndex];
        if (
          wasVideoPlayingBeforeHide &&
          currentItemId &&
          STATE.slideshow.players[currentItemId]
        ) {
          const player = STATE.slideshow.players[currentItemId];
          if (typeof player.playVideo === "function") {
            try {
              player.playVideo();
              STATE.slideshow.isVideoPlaying = true;
            } catch (e) {
              console.warn("Error resuming video on tab show:", e);
              if (STATE.slideshow.slideInterval) {
                STATE.slideshow.slideInterval.resume();
              }
              SlideshowManager.setProgressRunning(true);
            }
          }
        } else {
          if (STATE.slideshow.slideInterval) {
            STATE.slideshow.slideInterval.resume();
          }
          SlideshowManager.setProgressRunning(true);
        }
        wasVideoPlayingBeforeHide = false;
      }
    }
  });
};

window.slideshowPure = {
  CONFIG,
  STATE,
  SlideUtils,
  ApiUtils,
  BlurHash,
  SlideCreator,
  SlideshowManager,
  VisibilityObserver,
  PageBackdrop,
  initSlideshowData: () => {
    SlideshowManager.loadSlideshowData();
  },
  nextSlide: () => {
    SlideshowManager.nextSlide();
  },
  prevSlide: () => {
    SlideshowManager.prevSlide();
  },

  reset: () => resetSlideshowState(),
  bootstrap: () => bootstrap(),

  setConfig,
  clearConfig: clearStoredConfig,
  applyConfig,
  configRules: CONFIG_RULES,
  settings: SettingsPanel,
};
