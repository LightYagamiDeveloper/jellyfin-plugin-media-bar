Object.assign(SlideshowManager, {
  togglePause() {
    STATE.slideshow.isPaused = !STATE.slideshow.isPaused;

    const paused = STATE.slideshow.isPaused;

    document
      .getElementById("slides-container")
      ?.classList.toggle("is-paused", paused);

    const currentId =
      STATE.slideshow.itemIds[STATE.slideshow.currentSlideIndex];
    const player = STATE.slideshow.players[currentId];

    if (paused) {
      STATE.slideshow.slideInterval?.pause();
      this.clearSlideTimers();
    } else {
      STATE.slideshow.slideInterval?.resume();
    }
    this.setProgressRunning(!paused);

    const pauseButton = document.querySelector(".pause-button");
    if (pauseButton) {
      const label = paused
        ? LocalizationUtils.getLocalizedString("Play", "Play")
        : LocalizationUtils.getLocalizedString("ButtonPause", "Pause");

      pauseButton.replaceChildren(
        SlideUtils.createElement("i", {
          className: `material-icons ${paused ? "play_arrow" : "pause"}`,
        }),
      );
      pauseButton.setAttribute("aria-label", label);
      pauseButton.setAttribute("title", label);
    }

    if (paused) {
      if (player && typeof player.pauseVideo === "function") {
        player.pauseVideo();
      }
    } else if (player && typeof player.playVideo === "function") {
      player.playVideo();
    }
  },

  SESSION_ORDER_KEY: "slideshowpure_order",

  applySessionOrder(items) {

    if (!CONFIG.rememberOrderForSession) {
      return SlideUtils.mixTypesInHead(
        SlideUtils.shuffleArray(items),
        CONFIG.mixTypesInFirst,
      );
    }

    try {
      const stored = JSON.parse(
        sessionStorage.getItem(this.SESSION_ORDER_KEY) || "null",
      );

      if (Array.isArray(stored?.ids) && stored.ids.length) {
        const byId = new Map(items.map((item) => [item.Id, item]));
        const ordered = stored.ids
          .map((id) => byId.get(id))
          .filter(Boolean);

        const known = new Set(ordered.map((item) => item.Id));
        const added = items.filter((item) => !known.has(item.Id));
        const result = ordered.concat(added);

        if (result.length) {
          STATE.slideshow.resumeIndex = Math.min(
            Math.max(0, stored.index || 0),
            result.length - 1,
          );
          this.persistSessionOrder(result, STATE.slideshow.resumeIndex);
          return result;
        }
      }
    } catch (error) {

    }

    const shuffled = SlideUtils.mixTypesInHead(
      SlideUtils.shuffleArray(items),
      CONFIG.mixTypesInFirst,
    );
    this.persistSessionOrder(shuffled, 0);
    return shuffled;
  },

  persistSessionOrder(items, index) {
    if (!CONFIG.rememberOrderForSession) return;
    try {
      sessionStorage.setItem(
        this.SESSION_ORDER_KEY,
        JSON.stringify({ ids: items.map((item) => item.Id), index }),
      );
    } catch (error) {

    }
  },

  persistSessionIndex(index) {
    if (!CONFIG.rememberOrderForSession) return;
    try {
      const stored = JSON.parse(
        sessionStorage.getItem(this.SESSION_ORDER_KEY) || "null",
      );
      if (!stored?.ids) return;
      stored.index = index;
      sessionStorage.setItem(this.SESSION_ORDER_KEY, JSON.stringify(stored));
    } catch (error) {

    }
  },

  initHoverPause() {
    if (!CONFIG.pauseOnHover) return;

    const container = SlideUtils.getOrCreateSlidesContainer();

    container.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      STATE.slideshow.hoverHeld = true;

      STATE.slideshow.slideInterval?.pause();
      this.clearSlideTimers();
      this.setProgressRunning(false);
    });

    container.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "touch") return;
      if (!STATE.slideshow.hoverHeld) return;
      STATE.slideshow.hoverHeld = false;

      if (
        !STATE.slideshow.isPaused &&
        !STATE.slideshow.isVideoPlaying &&
        VisibilityObserver.wasVisible
      ) {
        STATE.slideshow.slideInterval?.resume();

        this.setProgressRunning(true);
      }
    });
  },

  initTouchEvents() {
    const container = SlideUtils.getOrCreateSlidesContainer();
    let touchStartX = null;
    let touchEndX = 0;

    const startsInRail = (event) =>
      event.target instanceof Element &&
      Boolean(event.target.closest(".mb-rail"));

    container.addEventListener(
      "touchstart",
      (e) => {
        touchStartX = startsInRail(e) ? null : e.changedTouches[0].screenX;
      },
      { passive: true },
    );

    container.addEventListener(
      "touchend",
      (e) => {
        if (touchStartX === null) return;
        touchEndX = e.changedTouches[0].screenX;
        this.handleSwipe(touchStartX, touchEndX);
      },
      { passive: true },
    );
  },

  handleSwipe(startX, endX) {
    const diff = endX - startX;

    if (Math.abs(diff) < CONFIG.minSwipeDistance) {
      return;
    }

    if (diff > 0) {
      this.prevSlide();
    } else {
      this.nextSlide();
    }
  },

  initKeyboardEvents() {
    const container = SlideUtils.getOrCreateSlidesContainer();

    container.setAttribute("tabindex", "-1");
    container.addEventListener("mousedown", () => {
      container.focus({ preventScroll: true });
    });

    document.addEventListener("focusin", (event) => {
      STATE.slideshow.containerFocused = container.contains(event.target);
    });
    document.addEventListener("focusout", (event) => {
      if (!container.contains(event.relatedTarget)) {
        STATE.slideshow.containerFocused = false;
      }
    });

    document.addEventListener("keydown", (event) => {
      if (!STATE.slideshow.containerFocused) return;
      if (!VisibilityObserver.wasVisible) return;

      const active = document.activeElement;
      if (
        active &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.isContentEditable)
      ) {
        return;
      }

      const buttonRow = container.querySelector(".slide.active .button-container");
      const focusedButton =
        buttonRow && buttonRow.contains(active) ? active : null;

      switch (event.key) {
        case "ArrowRight": {
          const next = focusedButton?.nextElementSibling;
          if (next) next.focus();
          else this.nextSlide();
          event.preventDefault();
          break;
        }

        case "ArrowLeft": {
          const previous = focusedButton?.previousElementSibling;
          if (previous) previous.focus();
          else this.prevSlide();
          event.preventDefault();
          break;
        }

        case " ":
          this.togglePause();
          event.preventDefault();
          break;

        case "Enter":

          if (!focusedButton && active === container) {
            container.querySelector(".slide.active .play-button")?.click();
            event.preventDefault();
          }
          break;

        case "Escape":
          container.blur();
          STATE.slideshow.containerFocused = false;
          break;
      }
    });
  },

  setTrailerVisible(itemId, trailerContainer, on) {
    const slide = document.querySelector(`.slide[data-item-id="${itemId}"]`);
    trailerContainer?.classList.toggle("active", on);
    slide?.querySelector(".backdrop")?.classList.toggle("with-video", on);
    slide?.querySelector(".plot-container")?.classList.toggle("with-video", on);
  },

  onTrailerPlaying(itemId, trailerContainer) {

    const currentItemId =
      STATE.slideshow.itemIds[STATE.slideshow.currentSlideIndex];
    if (itemId !== currentItemId) {
      try {
        STATE.slideshow.players[itemId]?.pauseVideo();
      } catch (error) {

      }
      this.setTrailerVisible(itemId, trailerContainer, false);
      return;
    }

    clearTimeout(STATE.slideshow.trailerWatchdog);
    STATE.slideshow.trailerWatchdog = null;

    STATE.slideshow.isVideoPlaying = true;
    this.setTrailerVisible(itemId, trailerContainer, true);
    STATE.slideshow.slideInterval?.stop();

    this.setProgressRunning(false);
  },

  onTrailerEnded(itemId, trailerContainer) {
    STATE.slideshow.isVideoPlaying = false;
    this.setTrailerVisible(itemId, trailerContainer, false);
    this.nextSlide();
  },

  resumeAfterTrailer(itemId) {
    const currentItemId =
      STATE.slideshow.itemIds[STATE.slideshow.currentSlideIndex];
    if (itemId !== currentItemId) return;

    if (
      STATE.slideshow.isPaused ||
      STATE.slideshow.hoverHeld ||
      document.hidden
    ) {
      return;
    }

    const timer = STATE.slideshow.slideInterval;
    if (!timer || timer.timerId || timer.resumeId) return;

    timer.start();
    this.restartProgress(
      document.querySelector(`.slide[data-item-id="${itemId}"]`),
    );
  },

  onPlayerStateChange(event, itemId, trailerContainer) {
    if (!document.querySelector(`.slide[data-item-id="${itemId}"]`)) return;

    const YTRef = window.YT;
    if (!YTRef || !YTRef.PlayerState) return;

    if (event.data === YTRef.PlayerState.PLAYING) {
      this.onTrailerPlaying(itemId, trailerContainer);
    } else if (event.data === YTRef.PlayerState.ENDED) {
      this.onTrailerEnded(itemId, trailerContainer);
    } else if (
      event.data === YTRef.PlayerState.PAUSED ||
      event.data === YTRef.PlayerState.CUED
    ) {

      const currentItemId =
        STATE.slideshow.itemIds[STATE.slideshow.currentSlideIndex];
      if (itemId !== currentItemId) return;

      STATE.slideshow.isVideoPlaying = false;
      this.resumeAfterTrailer(itemId);
    }
  },

  onPlayerError(event, itemId, trailerContainer) {
    console.warn(
      `Trailer for ${itemId} failed with YouTube error ${event?.data}; continuing without it.`,
    );

    const slide = document.querySelector(`.slide[data-item-id="${itemId}"]`);
    trailerContainer?.classList.remove("active");
    slide?.querySelector(".backdrop")?.classList.remove("with-video");
    slide?.querySelector(".plot-container")?.classList.remove("with-video");

    STATE.slideshow.slideVideoIds[itemId] = null;

    const currentItemId =
      STATE.slideshow.itemIds[STATE.slideshow.currentSlideIndex];
    if (itemId !== currentItemId) return;

    clearTimeout(STATE.slideshow.trailerWatchdog);
    STATE.slideshow.trailerWatchdog = null;
    STATE.slideshow.isVideoPlaying = false;

    this.resumeAfterTrailer(itemId);
  },

  async loadSlideshowData() {
    try {
      STATE.slideshow.isLoading = true;

      mark("items-fetch-start");

      const listed = await ApiUtils.fetchListEntries();
      let items =
        listed.ids.length || listed.filters.length
          ? await ApiUtils.fetchListedItems(listed)
          : await ApiUtils.fetchItemsFromServer();

      if (!items.length && (listed.ids.length || listed.filters.length)) {
        console.warn(
          "Slideshow: list.txt matched no items; using library items.",
        );
        items = await ApiUtils.fetchItemsFromServer();
      }
      mark("items-fetched");

      items = this.applySessionOrder(items);

      STATE.slideshow.loadedItems = {};
      items.forEach((item) => {
        STATE.slideshow.loadedItems[item.Id] = item;
      });

      const itemIds = items.map((item) => item.Id);
      STATE.slideshow.itemIds = itemIds;
      STATE.slideshow.totalItems = itemIds.length;

      if (!itemIds.length) {
        console.warn(
          "Slideshow: no items with a Logo image were returned; nothing to show.",
        );
        SlideUtils.getOrCreateSlidesContainer().style.display = "none";
        return;
      }

      this.createPaginationDots();
      this.createMobileRail();

      STATE.slideshow.slideInterval = new SlideTimer(() => {
        if (
          !STATE.slideshow.isPaused &&
          !STATE.slideshow.isVideoPlaying &&
          VisibilityObserver.wasVisible
        ) {
          this.nextSlide();
        }
      }, CONFIG.shuffleInterval);
      STATE.slideshow.slideInterval.stop();
      STATE.slideshow.slideInterval = null; // Ensure that updateCurrentSlide doesn't restart the timer

      await this.updateCurrentSlide(STATE.slideshow.resumeIndex || 0);
    } catch (error) {
      console.error("Error loading slideshow data:", error);
    } finally {
      STATE.slideshow.isLoading = false;
    }
  },
});


const LayoutSync = {
  attached: false,
  published: {},

  publish(name, value) {
    if (this.published[name] === value) return false;
    this.published[name] = value;
    document.documentElement.style.setProperty(name, value);
    return true;
  },

  update() {
    const page = document.querySelector(".page");
    if (!page) return;

    const offset = Math.max(
      0,
      Math.round(
        page.getBoundingClientRect().top + document.scrollingElement.scrollTop,
      ),
    );

    let moved = this.publish("--slideshow-page-offset", `${offset}px`);

    const rows = document.querySelector(".homeSectionsContainer");
    const stage = document.getElementById("slides-container");
    if (rows && stage) {
      const rowsTop = Math.round(
        rows.getBoundingClientRect().top - stage.getBoundingClientRect().top,
      );
      if (rowsTop > 0) {
        moved = this.publish("--slideshow-rows-top", `${rowsTop}px`) || moved;
      }
    }

    if (moved) SlideshowManager.repositionChrome();
  },

  init() {
    this.update();
    if (this.attached) return;
    this.attached = true;

    window.addEventListener("resize", () => this.update(), { passive: true });
    window.addEventListener("hashchange", () => this.update());

    document.fonts?.ready
      ?.then(() => this.update())
      .catch((error) => console.warn("Font readiness check failed:", error));

    const ready = () =>
      document.querySelector(".page") &&
      document.querySelector(".homeSectionsContainer");

    if (ready()) {
      this.observeRows();
      return;
    }

    const observer = new MutationObserver(() => {
      if (!ready()) return;
      this.update();
      this.observeRows();
      observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 30000);
  },

  observeRows() {
    if (this.rowsObserver || typeof ResizeObserver === "undefined") return;

    const rows = document.querySelector(".homeSectionsContainer");
    if (!rows) return;

    this.rowsObserver = new ResizeObserver(() => this.update());
    this.rowsObserver.observe(rows);

    const page = document.querySelector(".page");
    if (page) this.rowsObserver.observe(page);
  },
};

