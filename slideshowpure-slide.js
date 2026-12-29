const SlideCreator = {

  buildImageUrl(item, imageType, index, serverAddress, quality) {
    const itemId = item.Id;
    let tag = null;

    if (imageType === "Backdrop") {
      if (
        item.BackdropImageTags &&
        Array.isArray(item.BackdropImageTags) &&
        item.BackdropImageTags.length > 0
      ) {
        const backdropIndex = index !== undefined ? index : 0;
        if (backdropIndex < item.BackdropImageTags.length) {
          tag = item.BackdropImageTags[backdropIndex];
        }
      }
      if (!tag && item.ImageTags && item.ImageTags.Backdrop) {
        tag = item.ImageTags.Backdrop;
      }
    } else {
      if (item.ImageTags && item.ImageTags[imageType]) {
        tag = item.ImageTags[imageType];
      }
    }

    let baseUrl;
    if (index !== undefined) {
      baseUrl = `${serverAddress}/Items/${itemId}/Images/${imageType}/${index}`;
    } else {
      baseUrl = `${serverAddress}/Items/${itemId}/Images/${imageType}`;
    }

    if (tag) {
      const qualityParam = quality !== undefined ? `&quality=${quality}` : "";
      return `${baseUrl}?tag=${tag}${qualityParam}`;
    } else {
      const qualityParam = quality !== undefined ? quality : 90;
      return `${baseUrl}?quality=${qualityParam}`;
    }
  },

  selectTrailerVideoId(remoteTrailers) {
    if (!Array.isArray(remoteTrailers) || remoteTrailers.length === 0) {
      return null;
    }

    const rankName = (name) => {
      const text = (name || "").toLowerCase();
      const isAlternateCut = CONFIG.trailerAlternateCutTerms.some((term) =>
        text.includes(term),
      );

      let rank;
      if (text.includes("official trailer")) rank = 5;
      else if (text.includes("final trailer") || text.includes("main trailer"))
        rank = 4;
      else if (text.includes("trailer")) rank = 3;
      else if (text.includes("teaser")) rank = 2;
      else rank = 1;

      return isAlternateCut ? rank - 0.5 : rank;
    };

    let best = null;

    for (const trailer of remoteTrailers) {
      let videoId = null;
      try {
        const urlObj = new URL(trailer.Url);
        const host = urlObj.hostname.replace(/^www\./, "");
        if (host === "youtu.be") {
          videoId = urlObj.pathname.split("/")[1] || null;
        } else if (
          (host === "youtube.com" || host === "m.youtube.com") &&
          urlObj.pathname.startsWith("/embed/")
        ) {
          videoId = urlObj.pathname.split("/")[2] || null;
        } else {
          videoId = urlObj.searchParams.get("v");
        }
      } catch (e) {}

      if (!videoId) continue;

      const rank = rankName(trailer.Name);
      if (!best || rank > best.rank) {
        best = { videoId, rank };
      }
    }

    return best ? best.videoId : null;
  },

  createSlideElement(item, title) {
    if (!item || !item.Id) {
      console.error("Invalid item data:", item);
      return null;
    }

    const itemId = item.Id;
    const serverAddress = STATE.jellyfinData.serverAddress;

    const slide = SlideUtils.createElement("div", {
      className: "slide",
      "data-item-id": itemId,
    });

    let videoId = null;
    let hasLocalTrailer = false;
    let trailerContainer = null;

    if (
      CONFIG.enableTrailers &&
      (CONFIG.allowTrailersOnTouch || !isTouchLayout()) &&
      !isDataSaverOn() &&
      trailersAllowedFor(item)
    ) {

      hasLocalTrailer =
        CONFIG.preferLocalTrailers && (item.LocalTrailerCount || 0) > 0;
      videoId = hasLocalTrailer
        ? null
        : this.selectTrailerVideoId(item.RemoteTrailers);

      if (hasLocalTrailer || videoId) {
        trailerContainer = SlideUtils.createElement("div", {
          className: "video-container",
          id: `trailer-${item.Id}`,
        });

        const playerDiv = SlideUtils.createElement("div", {
          className: "video-player",
          id: `yt-player-${item.Id}`,
        });

        trailerContainer.appendChild(playerDiv);
        slide.appendChild(trailerContainer);
      }
    }

    if (isPlateLayout()) {
      const plate = BlurHash.plateColours(item);
      slide.style.setProperty("--plate", plate?.plate || CONFIG.plateFallback);
      slide.style.setProperty(
        "--plate-accent",
        plate?.accent || CONFIG.plateAccentFallback,
      );
    }

    const backdrop = SlideUtils.createElement("img", {
      className: "backdrop high-quality",
      src: this.buildImageUrl(item, "Backdrop", 0, serverAddress, 60),
      alt: "",

      "aria-hidden": "true",
      loading: "eager",
    });

    const backdropOverlay = SlideUtils.createElement("div", {
      className: "backdrop-overlay",
    });

    const backdropContainer = SlideUtils.createElement("div", {
      className: "backdrop-container",
    });

    if (CONFIG.useBlurHashPlaceholder) {
      const backdropTag =
        item.BackdropImageTags?.[0] || item.ImageTags?.Backdrop;
      const placeholder = BlurHash.toDataURL(
        BlurHash.forItem(item, "Backdrop", backdropTag),
      );
      if (placeholder) {

        backdrop.style.backgroundImage = `url("${placeholder}")`;
        backdrop.classList.add("awaiting-image");
        const reveal = () => backdrop.classList.remove("awaiting-image");
        if (backdrop.complete) reveal();
        else {
          backdrop.addEventListener("load", reveal, { once: true });

          backdrop.addEventListener(
            "error",
            () => backdrop.classList.add("image-failed"),
            { once: true },
          );
        }
      }
    }

    backdropContainer.append(backdrop, backdropOverlay);

    const logo = SlideUtils.createElement("img", {
      className: "logo high-quality",
      src: this.buildImageUrl(item, "Logo", undefined, serverAddress, 40),
      alt: item.Name,
      loading: "eager",
    });

    const logoContainer = SlideUtils.createElement("div", {
      className: "logo-container",
    });
    logoContainer.appendChild(logo);

    const featuredContent = SlideUtils.createElement(
      "div",
      {
        className: "featured-content",
      },
      title,
    );

    const plotElement = SlideUtils.createElement(
      "div",
      { className: "plot" },
      item.Overview || "",
    );

    const plotContainer = SlideUtils.createElement("div", {
      className: "plot-container",
    });
    plotContainer.appendChild(plotElement);

    const posterContainer = SlideUtils.createElement("div", {
      className: "poster-container",
    });
    if (item.ImageTags && item.ImageTags.Primary) {
      const poster = SlideUtils.createElement("img", {
        className: "poster high-quality",
        src: this.buildImageUrl(item, "Primary", undefined, serverAddress, 70),
        alt: item.Name,
        loading: "eager",
      });
      posterContainer.appendChild(poster);
    } else {
      posterContainer.style.display = "none";
    }

    const taglineText =
      Array.isArray(item.Taglines) && item.Taglines.length
        ? item.Taglines[0]
        : "";
    const taglineElement = SlideUtils.createElement(
      "div",
      { className: "tagline" },
      taglineText,
    );
    if (!taglineText) taglineElement.style.display = "none";

    const gradientOverlay = SlideUtils.createElement("div", {
      className: "gradient-overlay",
    });

    const infoContainer = SlideUtils.createElement("div", {
      className: "info-container",
    });

    const ratingInfo = this.createRatingInfo(item);
    infoContainer.appendChild(ratingInfo);

    const genreElement = SlideUtils.createElement("div", {
      className: "genre",
    });
    const genres = SlideUtils.buildGenres(item.Genres);
    if (genres) genreElement.appendChild(genres);
    else genreElement.style.display = "none";

    const buttonContainer = SlideUtils.createElement("div", {
      className: "button-container",
    });

    const playButton = this.createPlayButton(itemId);
    const detailButton = this.createDetailButton(itemId);
    const favoriteButton = this.createFavoriteButton(item);

    detailButton.appendChild(
      SlideUtils.createElement(
        "span",
        { className: "action-label" },
        LocalizationUtils.getLocalizedString("Details", "Details"),
      ),
    );
    favoriteButton.appendChild(
      SlideUtils.createElement(
        "span",
        { className: "action-label" },
        LocalizationUtils.getLocalizedString("Favorite", "Favorite"),
      ),
    );

    if (isMarqueeLayout() || isPlateLayout()) {
      buttonContainer.append(playButton, detailButton, favoriteButton);
    } else {
      buttonContainer.append(detailButton, playButton, favoriteButton);
    }

    const content = SlideUtils.createElement("div", {
      className: "slide-content",
    });

    if (isMarqueeLayout()) {

      const rail = SlideUtils.createElement("div", {
        className: "spec-rail",
      });
      rail.appendChild(
        SlideUtils.createElement("span", { className: "spec-progress" }),
      );

      content.append(
        posterContainer,
        logoContainer,
        taglineElement,
        rail,
        this.createSpecLine(item),
        plotContainer,
        buttonContainer,
      );
    } else if (isPlateLayout()) {

      const position = STATE.slideshow.itemIds.indexOf(itemId);
      const eyebrow = SlideUtils.createElement(
        "div",
        { className: "plate-eyebrow" },
        position >= 0 && STATE.slideshow.totalItems
          ? `${LocalizationUtils.getLocalizedString("Featured", "Featured")} · ${String(position + 1).padStart(2, "0")} / ${String(STATE.slideshow.totalItems).padStart(2, "0")}`
          : LocalizationUtils.getLocalizedString("Featured", "Featured"),
      );

      const specs = this.createSpecTable(item);
      content.append(eyebrow, logoContainer, plotContainer);
      if (specs) content.appendChild(specs);
      content.appendChild(buttonContainer);
    } else {
      content.append(
        logoContainer,
        infoContainer,
        genreElement,
        plotContainer,
        buttonContainer,
      );
    }

    slide.append(backdropContainer);

    if (isPlateLayout()) {
      slide.appendChild(SlideUtils.createElement("div", { className: "plate" }));
    }

    slide.append(gradientOverlay, featuredContent, content);

    return { slide, videoId, hasLocalTrailer, trailerContainer };
  },

  createSpecTable(item) {
    const table = SlideUtils.createElement("dl", { className: "plate-specs" });

    const rows = [];
    const add = (label, value) => {
      if (value !== null && value !== undefined && value !== "") {
        rows.push([label, value]);
      }
    };

    if (typeof item.CommunityRating === "number") {
      add(
        LocalizationUtils.getLocalizedString("Rating", "Rating"),
        item.CommunityRating.toFixed(1),
      );
    }
    if (typeof item.CriticRating === "number") {
      add(
        LocalizationUtils.getLocalizedString("Critics", "Critics"),
        `${item.CriticRating.toFixed(0)}%`,
      );
    }
    if (typeof item.PremiereDate === "string") {
      const year = new Date(item.PremiereDate).getFullYear();
      if (!Number.isNaN(year)) {
        add(LocalizationUtils.getLocalizedString("Year", "Year"), String(year));
      }
    }

    if (item.ChildCount) {
      const seasonText =
        item.ChildCount <= 1
          ? LocalizationUtils.getLocalizedString("Season", "Season")
          : LocalizationUtils.getLocalizedString(
              "TypeOptionPluralSeason",
              "Seasons",
            );
      add(seasonText, String(item.ChildCount));
    } else if (typeof item.RunTimeTicks === "number" && item.RunTimeTicks > 0) {
      const totalMinutes = Math.round(item.RunTimeTicks / TICKS_PER_MINUTE);
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      add(
        LocalizationUtils.getLocalizedString("Runtime", "Runtime"),
        hours ? `${hours}h ${minutes}m` : `${minutes}m`,
      );
    }

    if (Array.isArray(item.Genres) && item.Genres.length) {
      add(
        LocalizationUtils.getLocalizedString("Genres", "Genre"),
        item.Genres.slice(0, 2).join(", "),
      );
    }
    if (typeof item.OfficialRating === "string" && item.OfficialRating) {
      add(
        LocalizationUtils.getLocalizedString("ParentalRating", "Rated"),
        item.OfficialRating,
      );
    }

    rows.length = Math.min(rows.length, CONFIG.plateSpecRows);

    rows.forEach(([label, value], index) => {
      const row = SlideUtils.createElement("div", {
        className: index === rows.length - 1 ? "spec-row is-last" : "spec-row",
      });
      row.appendChild(
        SlideUtils.createElement("dt", { className: "spec-label" }, label),
      );
      row.appendChild(
        SlideUtils.createElement("dd", { className: "spec-value" }, value),
      );
      table.appendChild(row);
    });

    for (let i = rows.length; i < CONFIG.plateSpecRows; i++) {
      const filler = SlideUtils.createElement("div", {
        className: "spec-row is-placeholder",
        "aria-hidden": "true",
      });
      filler.appendChild(
        SlideUtils.createElement("dt", { className: "spec-label" }, " "),
      );
      filler.appendChild(
        SlideUtils.createElement("dd", { className: "spec-value" }, " "),
      );
      table.appendChild(filler);
    }

    return table;
  },

  createSpecLine(item) {
    const line = SlideUtils.createElement("div", { className: "spec-line" });

    const parts = [];
    const push = (kind, value) => {
      if (value) parts.push([kind, value]);
    };

    if (typeof item.PremiereDate === "string") {
      const year = new Date(item.PremiereDate).getFullYear();
      if (!Number.isNaN(year)) push("year", String(year));
    }
    if (typeof item.CommunityRating === "number") {
      const rating = document.createDocumentFragment();
      rating.appendChild(
        SlideUtils.createElement("span", {
          className: "material-icons community-rating-star star",
          "aria-hidden": "true",
        }),
      );
      rating.appendChild(
        document.createTextNode(
          SlideUtils.formatNumber(item.CommunityRating, RATING_FRACTION_DIGITS),
        ),
      );
      push("rating", rating);
    }
    if (typeof item.CriticRating === "number") {
      const critics = document.createDocumentFragment();
      const iconValue =
        item.CriticRating < 60
          ? CONFIG.IMAGE_SVG.rottenTomato
          : CONFIG.IMAGE_SVG.freshTomato;
      const icon = typeof iconValue === "function" ? iconValue() : SlideUtils.svgNode(iconValue);
      if (icon) critics.appendChild(icon);
      critics.appendChild(
        document.createTextNode(
          `${SlideUtils.formatNumber(item.CriticRating, CRITIC_FRACTION_DIGITS)}%`,
        ),
      );
      push("critics", critics);
    }

    if (item.ChildCount) {
      const seasonText =
        item.ChildCount <= 1
          ? LocalizationUtils.getLocalizedString("Season", "Season")
          : LocalizationUtils.getLocalizedString(
              "TypeOptionPluralSeason",
              "Seasons",
            );
      push("runtime", `${item.ChildCount} ${seasonText}`);
    } else if (typeof item.RunTimeTicks === "number" && item.RunTimeTicks > 0) {

      const totalMinutes = Math.round(item.RunTimeTicks / TICKS_PER_MINUTE);
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      push("runtime", hours ? `${hours}h ${minutes}m` : `${minutes}m`);
    }

    if (Array.isArray(item.Genres) && item.Genres.length) {
      push("genre", item.Genres.slice(0, 2).join(" · "));
    }

    parts.forEach(([kind, content]) => {
      const span = SlideUtils.createElement("span", {
        className: `spec-item spec-${kind}`,
      });
      if (typeof content === "string") span.textContent = content;
      else span.appendChild(content);
      line.appendChild(span);
    });

    if (typeof item.OfficialRating === "string" && item.OfficialRating) {
      line.appendChild(
        SlideUtils.createElement(
          "span",
          { className: "spec-cert" },
          item.OfficialRating,
        ),
      );
    }

    return line;
  },

  createRatingInfo(item) {
    const {
      CommunityRating: communityRating,
      CriticRating: criticRating,
      OfficialRating: ageRating,
      PremiereDate: premiereDate,
      RunTimeTicks: runtime,
      ChildCount: seasonCount,
    } = item;

    const miscInfo = SlideUtils.createElement("div", {
      className: "misc-info",
    });

    const fields = [];

    if (typeof communityRating === "number") {
      const starRating = SlideUtils.createElement("div", {
        className: "star-rating-container",
      });
      starRating.appendChild(
        SlideUtils.createElement("span", {
          className: "material-icons community-rating-star star",
          "aria-hidden": "true",
        }),
      );
      starRating.appendChild(
        document.createTextNode(
          SlideUtils.formatNumber(communityRating, RATING_FRACTION_DIGITS),
        ),
      );
      fields.push(starRating);
    }

    if (typeof criticRating === "number") {
      const criticRatingElement = SlideUtils.createElement("div", {
        className: "critic-rating",
      });
      const iconValue =
        criticRating < 60
          ? CONFIG.IMAGE_SVG.rottenTomato
          : CONFIG.IMAGE_SVG.freshTomato;
      const icon = typeof iconValue === "function" ? iconValue() : SlideUtils.svgNode(iconValue);
      if (icon) criticRatingElement.appendChild(icon);
      criticRatingElement.appendChild(
        document.createTextNode(
          `${SlideUtils.formatNumber(criticRating, CRITIC_FRACTION_DIGITS)}%`,
        ),
      );
      fields.push(criticRatingElement);
    }

    if (typeof premiereDate === "string") {
      const year = new Date(premiereDate).getFullYear();
      if (!Number.isNaN(year)) {
        fields.push(
          SlideUtils.createElement(
            "div",
            { className: "date" },
            String(year),
          ),
        );
      }
    }

    if (typeof ageRating === "string" && ageRating) {
      fields.push(
        SlideUtils.createElement(
          "div",
          {
            className: "age-rating mediaInfoOfficialRating",

            "aria-label": `Content rated ${ageRating}`,
            title: `Rating: ${ageRating}`,
          },
          ageRating,
        ),
      );
    }

    if (seasonCount) {
      const seasonText =
        seasonCount <= 1
          ? LocalizationUtils.getLocalizedString("Season", "Season")
          : LocalizationUtils.getLocalizedString(
              "TypeOptionPluralSeason",
              "Seasons",
            );
      fields.push(
        SlideUtils.createElement(
          "div",
          { className: "runTime" },
          `${seasonCount} ${seasonText}`,
        ),
      );
    } else if (typeof runtime === "number" && runtime > 0) {
      const endTime = new Date(Date.now() + runtime / 10000);
      const formattedEndTime = endTime.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      fields.push(
        SlideUtils.createElement(
          "div",
          { className: "runTime" },
          LocalizationUtils.getLocalizedString(
            "EndsAtValue",
            "Ends at {0}",
            formattedEndTime,
          ),
        ),
      );
    }

    fields.forEach((field, index) => {
      if (index > 0) miscInfo.appendChild(SlideUtils.createSeparator());
      miscInfo.appendChild(field);
    });

    return miscInfo;
  },

  createPlayButton(itemId) {

    const button = SlideUtils.createElement("button", {
      className: "detailButton btnPlay play-button",
      tabIndex: "0",
      onclick: (e) => {
        e.preventDefault();
        e.stopPropagation();
        ApiUtils.playItem(itemId);
      },
    });

    button.appendChild(
      SlideUtils.createElement(
        "span",
        { className: "play-text" },
        LocalizationUtils.getLocalizedString("Play", "Play"),
      ),
    );

    return button;
  },

  createDetailButton(itemId) {
    return SlideUtils.createElement("button", {
      className: "detailButton detail-button",
      tabIndex: "0",
      onclick: (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (window.Emby && window.Emby.Page) {
          window.Emby.Page.show(
            `/details?id=${itemId}&serverId=${STATE.jellyfinData.serverId}`,
          );
        } else {
          window.location.hash = `#/details?id=${encodeURIComponent(itemId)}&serverId=${encodeURIComponent(STATE.jellyfinData.serverId)}`;
        }
      },
    });
  },

  createFavoriteButton(item) {
    const isFavorite = item.UserData && item.UserData.IsFavorite === true;

    const button = SlideUtils.createElement("button", {
      className: `favorite-button ${isFavorite ? "favorited" : ""}`,
      tabIndex: "0",
      onclick: async (e) => {
        e.preventDefault();
        e.stopPropagation();
        await ApiUtils.toggleFavorite(item.Id, button);
      },
    });

    return button;
  },

  async createSlideForItemId(itemId) {
    try {
      if (STATE.slideshow.createdSlides[itemId]) {
        return document.querySelector(`.slide[data-item-id="${itemId}"]`);
      }

      const container = SlideUtils.getOrCreateSlidesContainer();

      const item = STATE.slideshow.loadedItems[itemId];
      if (!item || !item.Id) {
        console.warn(`Slideshow: no item data for ${itemId}, skipping slide.`);
        return null;
      }

      const slideParts = this.createSlideElement(
        item,
        item.Type === "Movie" ? "Movie" : "TV Show",
      );
      if (!slideParts) return null;

      const { slide, videoId, hasLocalTrailer, trailerContainer } = slideParts;

      container.appendChild(slide);
      STATE.slideshow.createdSlides[itemId] = true;

      STATE.slideshow.slideVideoIds[itemId] = videoId || null;

      if (hasLocalTrailer) {
        const trailerUrl = await ApiUtils.fetchLocalTrailerUrl(itemId);

        if (trailerUrl && document.getElementById(`trailer-${itemId}`)) {
          const video = SlideUtils.createElement("video", {
            className: "local-trailer",
            src: trailerUrl,

            muted: "",
            playsinline: "",
            preload: "metadata",
            disablepictureinpicture: "",
            tabIndex: "-1",
          });
          video.muted = true;

          video.addEventListener("playing", () =>
            SlideshowManager.onTrailerPlaying(itemId, trailerContainer),
          );
          video.addEventListener("ended", () =>
            SlideshowManager.onTrailerEnded(itemId, trailerContainer),
          );
          video.addEventListener("error", () =>
            SlideshowManager.onPlayerError(
              { data: "local" },
              itemId,
              trailerContainer,
            ),
          );

          const host = document.getElementById(`yt-player-${itemId}`);
          if (host) {
            host.textContent = "";
            host.appendChild(video);
          }
          STATE.slideshow.players[itemId] = createLocalPlayer(video);
          STATE.slideshow.slideVideoIds[itemId] = `local:${itemId}`;
        } else {

          STATE.slideshow.slideVideoIds[itemId] = null;
        }
      } else if (videoId) {
        const startTime = await ApiUtils.getSkipSegments(videoId);

        loadYouTubeAPI().then((YT) => {
          if (!YT) return;
          if (!document.getElementById(`trailer-${itemId}`)) return;

          STATE.slideshow.players[itemId] = new YT.Player(
            `yt-player-${itemId}`,
            {
              videoId: videoId,
              playerVars: {
                autoplay: 0,
                controls: 0,
                disablekb: 1,
                fs: 0,
                iv_load_policy: 3,
                modestbranding: 1,
                rel: 0,
                showinfo: 0,
                start: startTime,
              },
              events: {
                onStateChange: (e) => {
                  if (e.data === YT.PlayerState.PLAYING) hideTrailerCaptions(e.target);
                  SlideshowManager.onPlayerStateChange(
                    e,
                    itemId,
                    trailerContainer,
                  );
                },
                onReady: (e) => {
                  e.target.mute();
                  hideTrailerCaptions(e.target);
                },

                onError: (e) =>
                  SlideshowManager.onPlayerError(e, itemId, trailerContainer),
              },
            },
          );
        });
      }

      return slide;
    } catch (error) {
      console.error("Error creating slide for item:", error, itemId);
      return null;
    }
  },
};

