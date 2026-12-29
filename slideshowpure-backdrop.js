const VisibilityObserver = {
  wasVisible: false,
  pending: false,
  lastDisplay: null,

  scheduleUpdate() {
    if (this.pending) return;
    this.pending = true;

    const run = () => {
      if (!this.pending) return;
      this.pending = false;
      this.updateVisibility();
    };

    requestAnimationFrame(run);
    setTimeout(run, 250);
  },

  updateVisibility() {
    const container = document.getElementById("slides-container");
    if (!container) return;

    const activeTab = document.querySelector(".emby-tab-button-active");
    const hash = window.location.hash;
    const onHome = hash === "#/home.html" || hash === "#/home";

    const isVisible =
      onHome &&
      (activeTab ? activeTab.getAttribute("data-index") === "0" : true);

    const display = isVisible ? "block" : "none";
    if (display !== this.lastDisplay) {
      container.style.display = display;
      this.lastDisplay = display;
    }

    if (isVisible === this.wasVisible) return;

    if (isVisible) {
      SlideshowManager.updateCurrentSlide(STATE.slideshow.currentSlideIndex);
    } else {
      if (STATE.slideshow.slideInterval) STATE.slideshow.slideInterval.stop();
      SlideshowManager.clearSlideTimers();
      destroyAllPlayers();
      container.querySelectorAll(".slide").forEach((slide) => slide.remove());
      STATE.slideshow.createdSlides = {};
      STATE.slideshow.slideVideoIds = {};
      PageBackdrop.clear();
    }

    this.wasVisible = isVisible;
  },

  handleClick(event) {
    const target = event.target;
    if (
      target.closest(".emby-tab-button") ||
      target.closest(".pageTabButton") ||
      target.closest(".navMenuOption")
    ) {
      VisibilityObserver.scheduleUpdate();
    }
  },

  init() {
    const observer = new MutationObserver(() => this.scheduleUpdate());
    observer.observe(document.body, { childList: true, subtree: true });
    document.body.addEventListener("click", this.handleClick.bind(this));
    window.addEventListener("hashchange", () => this.scheduleUpdate());

    this.updateVisibility();
  },
};

const PageBackdrop = {
  LAYER_CLASS: "slideshow-page-backdrop",
  observer: null,
  isWriting: false,
  currentItemId: null,

  surface: null,
  prevInlineImage: null,
  addedWithBackdrop: false,

  getSurface() {
    const bg = document.querySelector(".backgroundContainer");
    if (!bg) return null;
    if (document.querySelector(".backdropContainer .backdropImage")) return null;
    return bg;
  },

  updateSurface(surface, itemId, src) {
    if (this.surface !== surface) {
      this.surface = surface;
      this.prevInlineImage = surface.style.backgroundImage || "";
      this.addedWithBackdrop = !surface.classList.contains("withBackdrop");
    }
    if (this.currentItemId === itemId) return;

    surface.style.backgroundImage = `url("${src.replace(/"/g, "%22")}")`;
    surface.classList.add("withBackdrop");
    this.currentItemId = itemId;
  },

  restoreSurface() {
    if (!this.surface) return;
    if (this.prevInlineImage) {
      this.surface.style.backgroundImage = this.prevInlineImage;
    } else {
      this.surface.style.removeProperty("background-image");
    }

    if (this.addedWithBackdrop) {
      this.surface.classList.remove("withBackdrop");
    }
    this.surface = null;
    this.prevInlineImage = null;
    this.addedWithBackdrop = false;
  },

  getOrCreateContainer() {
    let container = document.querySelector(".backdropContainer");
    if (!container) {
      container = SlideUtils.createElement("div", {
        className: "backdropContainer",
      });
      document.body.insertBefore(container, document.body.firstChild);
    }
    return container;
  },

  getOrCreateLayer(container) {
    let layer = container.querySelector(`.${this.LAYER_CLASS}`);
    if (!layer || !layer.isConnected) {
      layer = SlideUtils.createElement("div", {
        className: `backdropImage ${this.LAYER_CLASS}`,
      });
      container.appendChild(layer);
    }
    return layer;
  },

  removeRotatorLayers(container) {
    const layers = container.querySelectorAll(".backdropImage");
    layers.forEach((layer) => {
      if (!layer.classList.contains(this.LAYER_CLASS)) {
        layer.remove();
      }
    });

    const slideshowLayer = container.querySelector(`.${this.LAYER_CLASS}`);
    if (slideshowLayer && slideshowLayer !== container.lastElementChild) {
      container.appendChild(slideshowLayer);
    }
  },

  startObserver(container) {
    if (this.observer) return;

    this.observer = new MutationObserver(() => {

      if (this.isWriting) return;

      this.isWriting = true;
      try {
        this.removeRotatorLayers(container);
      } finally {
        this.isWriting = false;
      }
    });

    this.observer.observe(container, { childList: true });
  },

  stopObserver() {
    if (!this.observer) return;
    this.observer.disconnect();
    this.observer = null;
  },

  update(itemId) {
    if (!CONFIG.syncPageBackdrop) return;

    const item = STATE.slideshow.loadedItems[itemId];

    if (!item) return;

    const src = SlideCreator.buildImageUrl(
      item,
      "Backdrop",
      0,
      STATE.jellyfinData.serverAddress,
      60,
    );
    if (!src) return;

    const surface = this.getSurface();
    if (surface) {
      this.updateSurface(surface, itemId, src);
      return;
    }

    const container = this.getOrCreateContainer();

    this.isWriting = true;
    try {
      const layer = this.getOrCreateLayer(container);

      if (this.currentItemId !== itemId || layer.style.backgroundImage === "") {
        layer.style.backgroundImage = `url("${src.replace(/"/g, "%22")}")`;
        layer.classList.remove("backdropImageFadeIn");

        void layer.offsetWidth;
        layer.classList.add("backdropImageFadeIn");
        this.currentItemId = itemId;
      }

      this.removeRotatorLayers(container);
    } finally {
      this.isWriting = false;
    }

    document
      .querySelector(".backgroundContainer")
      ?.classList.add("withBackdrop");
    this.startObserver(container);
  },

  clear() {
    this.stopObserver();
    this.currentItemId = null;

    if (this.surface) {
      this.restoreSurface();
      return;
    }

    const slideshowLayer = document.querySelector(`.${this.LAYER_CLASS}`);
    if (!slideshowLayer) return;

    slideshowLayer.remove();
    document
      .querySelector(".backgroundContainer")
      ?.classList.remove("withBackdrop");
  },
};

