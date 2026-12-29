const SlideshowManager = {

  createPaginationDots() {
    const container = SlideUtils.getOrCreateSlidesContainer();

    let dotsContainer = container.querySelector(".dots-container");
    if (!dotsContainer) {
      dotsContainer = SlideUtils.createElement("div", {
        className: "dots-container",
      });
      container.appendChild(dotsContainer);
    }

    dotsContainer.textContent = "";

    const count = Math.min(STATE.slideshow.totalItems, CONFIG.maxDots);

    dotsContainer.style.display = count > 1 ? "" : "none";

    for (let i = 0; i < count; i++) {
      dotsContainer.appendChild(
        SlideUtils.createElement("span", { className: "dot", "data-index": i }),
      );
    }

    this.updateDots();
  },

  updateDots() {
    const container = SlideUtils.getOrCreateSlidesContainer();
    const dots = container.querySelectorAll(".dot");
    const numDots = dots.length;
    if (!numDots) return;

    const currentIndex = STATE.slideshow.currentSlideIndex;
    const totalItems = STATE.slideshow.totalItems;

    const activeDotIndex =
      totalItems <= numDots
        ? currentIndex
        : Math.min(
            numDots - 1,
            Math.floor((currentIndex / totalItems) * numDots),
          );

    dots.forEach((dot, index) => {
      dot.classList.toggle("active", index === activeDotIndex);
    });

    this.syncMobileRail();
  },

  createMobileRail() {
    const container = SlideUtils.getOrCreateSlidesContainer();

    let rail = container.querySelector(".mb-rail");
    if (!rail) {
      rail = SlideUtils.createElement("nav", {
        className: "mb-rail",
        "aria-label": LocalizationUtils.getLocalizedString(
          "Featured",
          "Featured",
        ),
      });
      container.appendChild(rail);
    }

    rail.textContent = "";

    const itemIds = STATE.slideshow.itemIds;
    if (itemIds.length < 2) {
      rail.hidden = true;
      return;
    }

    const track = SlideUtils.createElement("div", {
      className: "mb-rail-track",
    });
    const serverAddress = STATE.jellyfinData.serverAddress;

    itemIds.forEach((itemId, index) => {
      const item = STATE.slideshow.loadedItems[itemId];
      if (!item) return;

      const card = SlideUtils.createElement("button", {
        className: "mb-rail-card",
        type: "button",
        "data-index": index,
        "aria-label": item.Name || "",
        onclick: (event) => {
          event.preventDefault();
          event.stopPropagation();
          this.updateCurrentSlide(index);
        },
      });

      const hasBackdrop = Boolean(
        item.BackdropImageTags?.length || item.ImageTags?.Backdrop,
      );
      const imageType = hasBackdrop ? "Backdrop" : "Primary";
      const image = SlideUtils.createElement("img", {
        className: "mb-rail-image",
        src: SlideCreator.buildImageUrl(
          item,
          imageType,
          hasBackdrop ? 0 : undefined,
          serverAddress,
          40,
        ),
        alt: "",
        loading: "lazy",
        decoding: "async",
      });

      const label = SlideUtils.createElement(
        "span",
        { className: "mb-rail-label" },
        item.Name || "",
      );

      card.append(image, label);
      track.appendChild(card);
    });

    rail.hidden = track.children.length < 2;

    const title = SlideUtils.createElement(
      "div",
      { className: "mb-rail-title" },
      LocalizationUtils.getLocalizedString("Featured", "Featured"),
    );
    rail.append(title, track);

    this.syncMobileRail();
  },

  syncMobileRail() {
    const rail = document.querySelector("#slides-container .mb-rail");
    if (!rail || rail.hidden) return;

    const index = STATE.slideshow.currentSlideIndex;

    rail.querySelectorAll(".mb-rail-card").forEach((card) => {
      const isActive = Number(card.dataset.index) === index;
      card.classList.toggle("is-active", isActive);
      if (isActive) {
        card.setAttribute("aria-current", "true");
      } else {
        card.removeAttribute("aria-current");
      }
    });

    const active = rail.querySelector(`.mb-rail-card[data-index="${index}"]`);
    const track = rail.querySelector(".mb-rail-track");
    if (!active || !track) return;

    const trackRect = track.getBoundingClientRect();
    const cardRect = active.getBoundingClientRect();
    if (cardRect.left < trackRect.left || cardRect.right > trackRect.right) {
      active.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  },

  restartProgress(slide) {
    if (!isMarqueeLayout()) return;

    const bar = slide?.querySelector(".spec-progress");
    if (!bar) return;

    bar.style.transition = "none";
    bar.style.width = "0%";
    void bar.offsetWidth;

    const running =
      !STATE.slideshow.isPaused &&
      !STATE.slideshow.hoverHeld &&
      !STATE.slideshow.isVideoPlaying;

    if (!running) return;

    bar.style.transition = `width ${CONFIG.shuffleInterval}ms linear`;
    bar.style.width = "100%";
  },

  setProgressRunning(running) {
    if (!isMarqueeLayout()) return;

    const bar = document.querySelector(".slide.active .spec-progress");
    if (!bar) return;

    if (!running) {

      const current = getComputedStyle(bar).width;
      bar.style.transition = "none";
      bar.style.width = current;
      return;
    }

    const container = bar.parentElement;
    if (!container) return;
    const done = bar.getBoundingClientRect().width;
    const total = container.getBoundingClientRect().width || 1;
    const remaining = Math.max(
      0,
      CONFIG.shuffleInterval * (1 - done / total),
    );
    bar.style.transition = `width ${remaining}ms linear`;
    bar.style.width = "100%";
  },

  repositionChrome() {
    const container = document.getElementById("slides-container");
    if (!container) return;

    const slide =
      container.querySelector(".slide.active") ||
      container.querySelector(".slide");
    if (slide) this.positionDots(slide, container);
  },

  watchContentHeight(container) {
    if (typeof ResizeObserver === "undefined") return;

    const content = container.querySelector(".slide.active .slide-content");
    if (!content) return;

    if (!this.contentObserver) {
      this.contentObserver = new ResizeObserver(() => this.repositionChrome());
    }
    this.contentObserver.disconnect();
    this.contentObserver.observe(content);
  },

  positionDots(slide, container) {
    if (!isPlateLayout() && !isMarqueeLayout()) return;

    const dots = container.querySelector(".dots-container");
    const buttons = slide?.querySelector(".button-container");
    if (!dots || !buttons) return;

    const content = slide?.querySelector(".slide-content");
    const containerTop = container.getBoundingClientRect().top;
    const anchor = Math.max(
      buttons.getBoundingClientRect().bottom,
      content ? content.getBoundingClientRect().bottom : 0,
    );

    const dotsHeight = dots.getBoundingClientRect().height || 6;
    const rows = document.querySelector(".homeSectionsContainer");
    const rowsTop = rows
      ? rows.getBoundingClientRect().top - containerTop
      : Infinity;

    const anchorTop = anchor - containerTop;
    const slack = rowsTop - anchorTop - dotsHeight;
    const gap = Math.max(
      2,
      Math.min(
        Math.round(container.clientHeight * 0.022),
        Number.isFinite(slack) ? Math.floor(slack / 2) : Infinity,
      ),
    );

    const top = Math.round(anchorTop + gap);
    dots.style.top = `${top}px`;
    dots.style.bottom = "auto";

    container.querySelectorAll(".arrow").forEach((arrow) => {
      arrow.style.top = `${top - Math.round(arrow.offsetHeight / 2) + 3}px`;
      arrow.style.bottom = "auto";
      arrow.style.transform = "none";
    });
  },

  toggleMute() {
    STATE.slideshow.isMuted = !STATE.slideshow.isMuted;

    const btnIcon = document.querySelector(".volume-toggle i");
    if (btnIcon)
      btnIcon.textContent = STATE.slideshow.isMuted
        ? "volume_off"
        : "volume_up";

    const currentId =
      STATE.slideshow.itemIds[STATE.slideshow.currentSlideIndex];
    const player = STATE.slideshow.players[currentId];

    if (player && typeof player.setVolume === "function") {
      if (STATE.slideshow.isMuted) {
        player.mute();
      } else {
        player.unMute();
        player.setVolume(50);
      }
    }
  },

  async updateCurrentSlide(index) {
    if (STATE.slideshow.isTransitioning) return;

    if (STATE.slideshow.slideInterval) STATE.slideshow.slideInterval.stop();
    this.clearSlideTimers();

    STATE.slideshow.isTransitioning = true;
    const container = SlideUtils.getOrCreateSlidesContainer();
    index = Math.max(0, Math.min(index, STATE.slideshow.totalItems - 1));
    const currentItemId = STATE.slideshow.itemIds[index];

    this.resetTrailerState(currentItemId);

    let currentSlide = document.querySelector(
      `.slide[data-item-id="${currentItemId}"]`,
    );
    if (!currentSlide)
      currentSlide = await SlideCreator.createSlideForItemId(currentItemId);

    if (!currentSlide) {
      console.warn(`Slideshow: could not build slide for ${currentItemId}.`);
      STATE.slideshow.isTransitioning = false;
      STATE.slideshow.currentSlideIndex = index;
      if (!STATE.slideshow.isPaused && STATE.slideshow.slideInterval) {
        STATE.slideshow.slideInterval.restart();
      }
      return;
    }

    const prevVisible = container.querySelector(".slide.active");
    if (prevVisible) prevVisible.classList.remove("active");

    currentSlide.classList.add("active");
    if (!STATE.slideshow.firstSlideShown) {
      STATE.slideshow.firstSlideShown = true;
      mark("first-slide-visible");

      const firstBackdrop = currentSlide.querySelector(".backdrop");
      if (firstBackdrop) {
        if (firstBackdrop.complete) mark("first-backdrop-painted");
        else
          firstBackdrop.addEventListener(
            "load",
            () => mark("first-backdrop-painted"),
            { once: true },
          );
      }
    }
    if (CONFIG.slideAnimationEnabled) {
      currentSlide.querySelector(".backdrop")?.classList.add("animate");
      currentSlide.querySelector(".logo")?.classList.add("animate");
    }

    STATE.slideshow.currentSlideIndex = index;
    this.persistSessionIndex(index);

    if (isPlateLayout()) {
      container.style.setProperty(
        "--plate",
        currentSlide.style.getPropertyValue("--plate") || CONFIG.plateFallback,
      );
      container.style.setProperty(
        "--plate-accent",
        currentSlide.style.getPropertyValue("--plate-accent") ||
          CONFIG.plateAccentFallback,
      );
    }

    this.updateDots();
    this.positionDots(currentSlide, container);
    this.restartProgress(currentSlide);
    PageBackdrop.update(currentItemId);
    this.preloadAdjacentSlides(index);
    this.pruneSlideCache();

    const videoId = STATE.slideshow.slideVideoIds[currentItemId];
    const canPlayTrailer = CONFIG.enableTrailers && Boolean(videoId);

    if (canPlayTrailer) {
      STATE.slideshow.trailerStartTimer = setTimeout(() => {
        this.startTrailer(index, currentItemId, fallbackToTimer);
      }, CONFIG.trailerStartDelayMs);
    }

    fallbackToTimer();

    function fallbackToTimer() {
      if (!STATE.slideshow.isPaused && STATE.slideshow.slideInterval) {
        STATE.slideshow.slideInterval.start();
      }
    }

    const logoImage = currentSlide.querySelector(".logo");
    if (logoImage && !logoImage.complete) {
      logoImage.addEventListener(
        "load",
        () => this.positionDots(currentSlide, container),
        { once: true },
      );
    }

    setTimeout(() => {
      STATE.slideshow.isTransitioning = false;
      this.positionDots(currentSlide, container);
      this.watchContentHeight(container);
      if (prevVisible && CONFIG.slideAnimationEnabled) {
        prevVisible.querySelector(".backdrop")?.classList.remove("animate");
        prevVisible.querySelector(".logo")?.classList.remove("animate");
      }
    }, CONFIG.fadeTransitionDuration);
  },

  startTrailer(index, itemId, resumeTimer) {

    if (STATE.slideshow.currentSlideIndex !== index) return;

    if (STATE.slideshow.isPaused || !VisibilityObserver.wasVisible) {

      return;
    }

    const player = STATE.slideshow.players[itemId];
    if (!player || typeof player.playVideo !== "function") {
      resumeTimer();
      return;
    }

    try {
      if (STATE.slideshow.isMuted) {
        player.mute();
      } else {
        player.unMute();
        player.setVolume(CONFIG.trailerVolume);
      }
      player.seekTo(0);
      player.playVideo();
    } catch (error) {
      console.warn("Trailer failed to start:", error);
      resumeTimer();
      return;
    }

    clearTimeout(STATE.slideshow.trailerWatchdog);
    STATE.slideshow.trailerWatchdog = setTimeout(() => {
      if (
        STATE.slideshow.currentSlideIndex === index &&
        !STATE.slideshow.isVideoPlaying
      ) {
        console.warn(
          `Trailer for ${itemId} did not start within ${CONFIG.trailerPlaybackWatchdogMs}ms; resuming slideshow.`,
        );
        resumeTimer();
      }
    }, CONFIG.trailerPlaybackWatchdogMs);
  },

  clearSlideTimers() {
    clearTimeout(STATE.slideshow.trailerStartTimer);
    clearTimeout(STATE.slideshow.trailerWatchdog);
    STATE.slideshow.trailerStartTimer = null;
    STATE.slideshow.trailerWatchdog = null;
  },

  resetTrailerState(keepItemId) {
    STATE.slideshow.isVideoPlaying = false;

    if (keepItemId) {
      const incoming = document.querySelector(
        `.slide[data-item-id="${keepItemId}"]`,
      );
      incoming?.querySelector(".video-container")?.classList.remove("active");
      incoming?.querySelector(".backdrop")?.classList.remove("with-video");
      incoming
        ?.querySelector(".plot-container")
        ?.classList.remove("with-video");
    }

    Object.keys(STATE.slideshow.players).forEach((itemId) => {
      if (itemId === keepItemId) return;
      const player = STATE.slideshow.players[itemId];
      try {
        if (player && typeof player.pauseVideo === "function") {
          player.pauseVideo();
          if (typeof player.seekTo === "function") player.seekTo(0);
        }
      } catch (error) {

      }
    });

    document.querySelectorAll("#slides-container .slide").forEach((slide) => {
      if (slide.getAttribute("data-item-id") === keepItemId) return;
      slide.querySelector(".video-container")?.classList.remove("active");
      slide.querySelector(".backdrop")?.classList.remove("with-video");
      slide.querySelector(".plot-container")?.classList.remove("with-video");
    });
  },

  async preloadAdjacentSlides(currentIndex) {
    const totalItems = STATE.slideshow.totalItems;
    if (!totalItems) return;

    const preloadCount = CONFIG.preloadCount;

    const nextIndex = (currentIndex + 1) % totalItems;
    const itemId = STATE.slideshow.itemIds[nextIndex];

    await SlideCreator.createSlideForItemId(itemId);

    if (preloadCount > 1) {
      const prevIndex = (currentIndex - 1 + totalItems) % totalItems;
      const prevItemId = STATE.slideshow.itemIds[prevIndex];

      SlideCreator.createSlideForItemId(prevItemId);
    }
  },

  nextSlide() {
    const currentIndex = STATE.slideshow.currentSlideIndex;
    const totalItems = STATE.slideshow.totalItems;
    const nextIndex = (currentIndex + 1) % totalItems;
    this.updateCurrentSlide(nextIndex);
  },

  prevSlide() {
    const currentIndex = STATE.slideshow.currentSlideIndex;
    const totalItems = STATE.slideshow.totalItems;

    const prevIndex = (currentIndex - 1 + totalItems) % totalItems;

    this.updateCurrentSlide(prevIndex);
  },

  pruneSlideCache() {
    const currentIndex = STATE.slideshow.currentSlideIndex;
    const totalItems = STATE.slideshow.totalItems;
    const keepRange = 2;

    Object.keys(STATE.slideshow.createdSlides).forEach((itemId) => {
      const index = STATE.slideshow.itemIds.indexOf(itemId);
      if (index === -1) return;

      const linear = Math.abs(index - currentIndex);
      const distance = totalItems
        ? Math.min(linear, totalItems - linear)
        : linear;

      if (distance > keepRange) {
        if (STATE.slideshow.players[itemId]) {
          try {
            if (typeof STATE.slideshow.players[itemId].destroy === "function") {
              STATE.slideshow.players[itemId].destroy();
            }
          } catch (e) {
            console.warn("Error destroying player:", e);
          }
          STATE.slideshow.players[itemId] = null;
        }

        const slide = document.querySelector(
          `.slide[data-item-id="${itemId}"]`,
        );
        if (slide) slide.remove();

        STATE.slideshow.createdSlides[itemId] = null;
        STATE.slideshow.slideVideoIds[itemId] = null;
      }
    });
  },

};
