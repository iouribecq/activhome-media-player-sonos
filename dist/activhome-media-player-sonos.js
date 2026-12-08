// Activhome Media Player Sonos - v0.1.23
// CHANGELOG v0.1.23 : correctif éditeur visuel vide avec les versions récentes de
// Home Assistant (zone de dessin de l'éditeur créée dès sa construction).
// Favoris Sonos : navigateur Activhome unique sur toutes les plateformes.
(() => {
  const VERSION = "0.1.23";

  function fireEvent(node, type, detail = {}, options = {}) {
    const ev = new CustomEvent(type, {
      bubbles: options.bubbles ?? true,
      composed: options.composed ?? true,
      cancelable: options.cancelable ?? false,
      detail,
    });
    node.dispatchEvent(ev);
    return ev;
  }

  function clampInt(n, min, max, fallback = min) {
    const x = Number(n);
    if (!Number.isFinite(x)) return fallback;
    return Math.min(max, Math.max(min, Math.round(x)));
  }

  function getThemeVars(hass, themeName) {
    const themes = hass?.themes?.themes;
    if (!themes || !themeName) return null;
    const theme = themes[themeName];
    if (!theme) return null;
    if (theme.modes && (theme.modes.light || theme.modes.dark)) {
      const modeKey = hass.themes?.darkMode ? "dark" : "light";
      return theme.modes[modeKey] || theme.modes.light || theme.modes.dark || null;
    }
    return theme;
  }

  function clearTheme(el, prevVars) {
    if (!el || !prevVars) return;
    Object.keys(prevVars).forEach((k) => {
      el.style.removeProperty(k.startsWith("--") ? k : `--${k}`);
    });
  }

  function applyTheme(el, hass, themeName, prevVars) {
    clearTheme(el, prevVars);
    const vars = getThemeVars(hass, themeName);
    if (!vars) return null;
    Object.entries(vars).forEach(([key, val]) => {
      el.style.setProperty(key.startsWith("--") ? key : `--${key}`, String(val));
    });
    return vars;
  }

  function stylePresetCss(styleName) {
    switch (String(styleName || "activhome").toLowerCase()) {
      case "transparent":
        return `ha-card { background: transparent; border: none; box-shadow: none; }`;
      case "glass":
        return `ha-card {
          background: rgba(255,255,255,.10);
          border: 1px solid rgba(255,255,255,.14);
          border-radius: 16px;
          box-shadow: none;
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
        }`;
      case "dark_glass":
        return `ha-card {
          background: rgba(15,15,15,.58);
          border: 1px solid rgba(255,255,255,.12);
          border-radius: 16px;
          box-shadow: 0 8px 20px rgba(0,0,0,.42);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }`;
      case "solid":
        return `ha-card {
          background: var(--card-background-color, rgba(20,20,20,.90));
          border-radius: 16px;
          box-shadow: none;
        }`;
      case "neon_pulse":
        return `ha-card {
          border-radius: 16px;
          background: rgba(10,10,10,.46);
          border: 1px solid rgba(255,0,180,.45);
          box-shadow: 0 0 12px rgba(255,0,180,.50), 0 8px 20px rgba(0,0,0,.4);
          animation: ahmp_neon_pulse 12s linear infinite;
          backdrop-filter: blur(8px) brightness(1.08);
          -webkit-backdrop-filter: blur(8px) brightness(1.08);
        }
        @keyframes ahmp_neon_pulse {
          0%,100% { border-color: rgba(255,0,180,.55); box-shadow: 0 0 12px rgba(255,0,180,.55),0 8px 20px rgba(0,0,0,.4); }
          25% { border-color: rgba(0,180,255,.55); box-shadow: 0 0 12px rgba(0,180,255,.55),0 8px 20px rgba(0,0,0,.4); }
          50% { border-color: rgba(0,255,120,.55); box-shadow: 0 0 12px rgba(0,255,120,.55),0 8px 20px rgba(0,0,0,.4); }
          75% { border-color: rgba(255,140,0,.55); box-shadow: 0 0 12px rgba(255,140,0,.55),0 8px 20px rgba(0,0,0,.4); }
        }`;
      case "neon_glow":
        return `ha-card {
          --ah-accent: var(--ah-accent-color, #FFD700);
          border-radius: 16px;
          background: rgba(10,10,10,.46);
          border: 1px solid color-mix(in oklab, var(--ah-accent) 60%, transparent);
          box-shadow:
            0 0 10px color-mix(in oklab, var(--ah-accent) 55%, transparent),
            0 0 20px color-mix(in oklab, var(--ah-accent) 30%, transparent),
            0 8px 20px rgba(0,0,0,.4);
          backdrop-filter: blur(6px) brightness(1.08);
          -webkit-backdrop-filter: blur(6px) brightness(1.08);
        }`;
      case "primary_breathe":
        return `ha-card {
          --ah-accent: var(--ah-accent-color, var(--primary-color));
          border-radius: 16px;
          background: linear-gradient(120deg,
            color-mix(in oklab, var(--ah-accent) 20%, rgba(12,12,12,.56)),
            rgba(12,12,12,.56));
          border: 1px solid color-mix(in oklab, var(--ah-accent) 60%, transparent);
          box-shadow: 0 0 10px color-mix(in oklab, var(--ah-accent) 40%, transparent),0 8px 20px rgba(0,0,0,.40);
          animation: ahmp_breathe 5.5s ease-in-out infinite;
        }
        @keyframes ahmp_breathe {
          0%,100% { filter: brightness(1); }
          50% { filter: brightness(1.13); }
        }`;
      case "primary_tint":
        return `ha-card {
          --ah-accent: var(--ah-accent-color, var(--primary-color));
          border-radius: 16px;
          background: linear-gradient(120deg,
            color-mix(in oklab, var(--ah-accent) 16%, rgba(10,10,10,.55)),
            rgba(10,10,10,.55));
          border: 1px solid color-mix(in oklab, var(--ah-accent) 45%, transparent);
          box-shadow: none;
        }`;
      case "activhome":
      default:
        return `ha-card {
          background-color: rgba(0,0,0,.40);
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 16px;
          box-shadow: none;
        }`;
    }
  }

  class ActivhomeMediaPlayerCard extends HTMLElement {
    constructor() {
      super();
      this._config = null;
      this._hass = null;
      this._rendered = false;
      this._appliedThemeVars = null;
      this._pendingVolume = null;
      this._dragVolume = null;
      this._editingVolume = false;
    }

    set hass(hass) {
      this._hass = hass;
      if (!this.shadowRoot || !this._rendered) this._render();
      else this._update();
    }

    setConfig(config) {
      if (!config?.entity) throw new Error("activhome-media-player-sonos: 'entity' is required");
      if (!String(config.entity).startsWith("media_player.")) {
        throw new Error("activhome-media-player-sonos: entity must be a media_player");
      }

      this._config = {
        entity: config.entity,
        name: "",
        theme: "",
        style: "activhome",
        accent_color: "",
        card_style: "",
        artwork: "side",
        artwork_width: 118,
        name_font_size: 20,
        media_font_size: 16,
        icon_size: 28,
        volume_step: 1,
        show_mute: true,
        show_volume_minus: true,
        show_volume_slider: true,
        show_volume_percent: true,
        show_volume_plus: true,
        show_previous: true,
        show_play_pause: true,
        show_next: true,
        show_stop: true,
        show_repeat: true,
        show_shuffle: true,
        show_group: true,
        show_media_browser: true,
        show_source_menu: false,
        ...config,
      };
      this._render();
    }

    connectedCallback() {
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      this._render();
    }

    getCardSize() { return 2; }

    _state() {
      return this._hass?.states?.[this._config?.entity];
    }

    _actualVolume() {
      const v = this._state()?.attributes?.volume_level;
      return typeof v === "number" ? clampInt(v * 100, 0, 100, 0) : null;
    }

    _displayVolume() {
      if (this._dragVolume != null) return this._dragVolume;
      if (this._pendingVolume) {
        const actual = this._actualVolume();
        if (actual === this._pendingVolume.value) {
          this._pendingVolume = null;
          return actual;
        }
        if (Date.now() - this._pendingVolume.ts < 2200) return this._pendingVolume.value;
        this._pendingVolume = null;
      }
      return this._actualVolume();
    }

    _service(service, data = {}) {
      if (!this._hass || !this._config?.entity) return;
      return this._hass.callService("media_player", service, {
        entity_id: this._config.entity,
        ...data,
      });
    }

    _setVolume(pct) {
      const v = clampInt(pct, 0, 100, 0);
      this._pendingVolume = { value: v, ts: Date.now() };
      this._paintVolume(v);
      this._service("volume_set", { volume_level: v / 100 });
    }

    _stepVolume(delta) {
      const current = this._displayVolume();
      if (current == null) return;
      this._setVolume(current + delta);
    }

    _moreInfo() {
      fireEvent(this, "hass-more-info", { entityId: this._config.entity });
    }

    _closeBodyOverlay(id) {
      document.getElementById(id)?.remove();
    }

    _createBodyOverlay(id, title, contentHtml, { width = "min(760px, 92vw)", height = "auto" } = {}) {
      this._closeBodyOverlay(id);

      const host = document.createElement("div");
      host.id = id;
      host.style.cssText = [
        "position:fixed",
        "inset:0",
        "z-index:2147483647",
        "display:grid",
        "place-items:center",
        "padding:16px",
        "box-sizing:border-box"
      ].join(";");

      const shadow = host.attachShadow({ mode: "open" });
      shadow.innerHTML = `
        <style>
          :host { all: initial; }
          .backdrop {
            position:absolute;
            inset:0;
            background:rgba(0,0,0,.68);
            backdrop-filter:blur(4px);
            -webkit-backdrop-filter:blur(4px);
          }
          .dialog {
            position:relative;
            z-index:1;
            width:${width};
            height:${height};
            max-width:calc(100vw - 24px);
            max-height:calc(100vh - 24px);
            display:flex;
            flex-direction:column;
            overflow:hidden;
            border-radius:18px;
            background:var(--card-background-color,#1c1c1c);
            color:var(--primary-text-color,#fff);
            box-shadow:0 18px 70px rgba(0,0,0,.65);
            border:1px solid rgba(255,255,255,.16);
            font-family:var(--paper-font-body1_-_font-family,Roboto,Arial,sans-serif);
          }
          .header {
            display:flex;
            align-items:center;
            gap:12px;
            padding:14px 14px 12px 18px;
            border-bottom:1px solid rgba(255,255,255,.12);
            flex:0 0 auto;
          }
          .title {
            flex:1;
            min-width:0;
            font-size:20px;
            line-height:1.2;
            font-weight:600;
          }
          .close {
            width:40px;
            height:40px;
            display:grid;
            place-items:center;
            border:0;
            border-radius:50%;
            background:transparent;
            color:inherit;
            cursor:pointer;
            font-size:28px;
            line-height:1;
          }
          .body {
            min-height:0;
            flex:1 1 auto;
            overflow:auto;
          }
        </style>
        <div class="backdrop"></div>
        <div class="dialog">
          <div class="header">
            <div class="title">${title}</div>
            <button class="close" type="button" aria-label="Fermer">×</button>
          </div>
          <div class="body">${contentHtml}</div>
        </div>
      `;

      document.body.appendChild(host);

      const close = () => host.remove();
      shadow.querySelector(".backdrop")?.addEventListener("click", close);
      shadow.querySelector(".close")?.addEventListener("click", close);

      const esc = (ev) => {
        if (ev.key === "Escape") {
          document.removeEventListener("keydown", esc);
          close();
        }
      };
      document.addEventListener("keydown", esc);

      return { host, shadow, close };
    }

    async _browseMedia(contentId, contentType) {
      const msg = {
        type: "media_player/browse_media",
        entity_id: this._config.entity,
      };
      if (contentId != null) msg.media_content_id = contentId;
      if (contentType != null) msg.media_content_type = contentType;
      return this._hass.callWS(msg);
    }

    _mediaChildren(item) {
      return Array.isArray(item?.children) ? item.children : [];
    }

    _findMediaChild(children, titles) {
      const wanted = titles.map((x) => String(x).trim().toLowerCase());
      return children.find((x) =>
        wanted.includes(String(x?.title || "").trim().toLowerCase())
      );
    }

    async _sonosFavoritesRoot() {
      let root = await this._browseMedia();

      // Selon le lecteur/provider, browse_media peut déjà démarrer dans Sonos.
      let children = this._mediaChildren(root);
      const sonos = this._findMediaChild(children, ["Sonos"]);
      if (sonos?.can_expand) {
        root = await this._browseMedia(
          sonos.media_content_id,
          sonos.media_content_type
        );
        children = this._mediaChildren(root);
      }

      const favorites = this._findMediaChild(children, [
        "Favorites",
        "Favoris",
        "Sonos Favorites",
        "Favoris Sonos",
      ]);

      if (favorites?.can_expand) {
        return this._browseMedia(
          favorites.media_content_id,
          favorites.media_content_type
        );
      }

      // Certains Sonos exposent directement Favorites comme racine demandable.
      try {
        return await this._browseMedia("favorites", "");
      } catch (_) {
        return root;
      }
    }

    _mediaItemIcon(item) {
      if (item?.can_expand) return "📁";
      const cls = String(item?.media_class || "").toLowerCase();
      if (cls.includes("album")) return "💿";
      if (cls.includes("playlist")) return "♫";
      if (cls.includes("radio")) return "◉";
      return "▶";
    }

    async _showActivhomeMediaBrowser() {
      const { shadow, close } = this._createBodyOverlay(
        "activhome-media-favorites-overlay",
        "Favoris Sonos",
        `
          <style>
            .mediaBrowser { min-height:420px; }
            .loading,.empty,.error {
              padding:36px 18px;
              text-align:center;
              opacity:.72;
              font-size:15px;
            }
            .levelHeader {
              display:flex;
              align-items:center;
              gap:8px;
              min-height:44px;
              padding:6px 12px;
              border-bottom:1px solid rgba(255,255,255,.10);
            }
            .back {
              min-width:40px;
              height:36px;
              border:0;
              border-radius:10px;
              background:transparent;
              color:inherit;
              font:inherit;
              font-size:22px;
            }
            .levelTitle {
              font-size:15px;
              font-weight:600;
              opacity:.85;
            }
            .searchWrap {
              padding:12px 14px 0;
            }
            .searchInput {
              width:100%;
              box-sizing:border-box;
              min-height:42px;
              padding:0 14px;
              border:1px solid rgba(255,255,255,.14);
              border-radius:12px;
              background:rgba(255,255,255,.045);
              color:inherit;
              font:inherit;
              font-size:15px;
              outline:none;
            }
            .searchInput:focus {
              border-color:var(--primary-color,#03a9f4);
              box-shadow:0 0 0 2px color-mix(in oklab,var(--primary-color,#03a9f4) 18%,transparent);
            }
            .items {
              display:grid;
              grid-template-columns:repeat(auto-fill,minmax(150px,1fr));
              gap:12px;
              padding:14px;
            }
            .item {
              min-height:128px;
              display:flex;
              flex-direction:column;
              justify-content:space-between;
              gap:12px;
              padding:16px;
              border:1px solid rgba(255,255,255,.13);
              border-radius:14px;
              background:rgba(255,255,255,.035);
              color:inherit;
              text-align:left;
              font:inherit;
            }
            .itemIcon { font-size:34px; line-height:1; opacity:.9; }
            .itemTitle {
              font-size:15px;
              line-height:1.25;
              font-weight:500;
              overflow:hidden;
              display:-webkit-box;
              -webkit-line-clamp:2;
              -webkit-box-orient:vertical;
            }
            .itemPath {
              font-size:12px;
              line-height:1.2;
              opacity:.58;
              margin-top:-6px;
              overflow:hidden;
              text-overflow:ellipsis;
              white-space:nowrap;
            }
            .browseAction {
              position:absolute; top:8px; right:8px; width:34px; height:34px;
              border-radius:50%; display:grid; place-items:center;
              background:rgba(0,0,0,.48); border:1px solid rgba(255,255,255,.20);
              color:#fff; font-size:26px; line-height:1; z-index:2;
            }
            .item { position:relative; cursor:pointer; }
            .playFeedback {
              min-height:360px; display:flex; flex-direction:column; align-items:center;
              justify-content:center; gap:8px; text-align:center; padding:24px;
            }
            .playFeedbackIcon { font-size:46px; color:#4caf50; }
            .playFeedbackTitle { font-size:20px; font-weight:700; }
            .playFeedbackMedia { font-size:15px; opacity:.78; max-width:520px; }
            @media (max-width:600px) {
              .items { grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; padding:10px; }
              .item { min-height:112px; padding:13px; }
            }
          </style>
          <div class="mediaBrowser">
            <div class="loading">Chargement des Favoris Sonos…</div>
          </div>
        `,
        { width: "min(900px, 94vw)", height: "min(760px, 86vh)" }
      );

      const browser = shadow.querySelector(".mediaBrowser");
      const historyStack = [];
      let rootLevel = null;
      let globalIndexPromise = null;

      const buildGlobalIndex = async () => {
        if (globalIndexPromise) return globalIndexPromise;

        globalIndexPromise = (async () => {
          const results = [];
          const visited = new Set();

          const walk = async (level, path = [], depth = 0) => {
            if (!level || depth > 6) return;

            const children = this._mediaChildren(level);
            for (const item of children) {
              const title = String(item?.title || "Sans titre");
              const itemPath = [...path, title];

              if (item?.can_play) {
                results.push({ item, path: path.join(" › ") });
              }

              if (item?.can_expand) {
                const key = `${item.media_content_type || ""}|${item.media_content_id || ""}`;
                if (visited.has(key)) continue;
                visited.add(key);

                try {
                  const next = await this._browseMedia(
                    item.media_content_id,
                    item.media_content_type
                  );
                  await walk(next, itemPath, depth + 1);
                } catch (err) {
                  console.debug("Activhome Media Player Sonos: global favorite branch skipped", err);
                }
              }
            }
          };

          await walk(rootLevel, [], 0);
          return results;
        })();

        return globalIndexPromise;
      };

      const playItem = async (item) => {
        if (!item?.can_play) return;
        await this._hass.callService(
          "media_player",
          "play_media",
          {
            media_content_id: item.media_content_id,
            media_content_type: item.media_content_type,
          },
          { entity_id: this._config.entity }
        );
        const title = String(item?.title || "Média");
        browser.innerHTML = `
          <div class="playFeedback">
            <div class="playFeedbackIcon">✓</div>
            <div class="playFeedbackTitle">Lecture lancée</div>
            <div class="playFeedbackMedia">${title}</div>
          </div>`;
        setTimeout(() => close(), 1400);
      };

      const renderLevel = async (level, pushCurrent = null) => {
        if (pushCurrent) historyStack.push(pushCurrent);

        const children = this._mediaChildren(level);
        const title = level?.title || "Favoris Sonos";
        const isRoot = level === rootLevel;
        let searchToken = 0;

        const paint = (filterText = "", globalResults = null) => {
          const normalized = String(filterText || "").trim().toLocaleLowerCase();
          const localVisible = normalized
            ? children.filter((item) =>
                String(item?.title || "").toLocaleLowerCase().includes(normalized)
              )
            : children;

          const visible = isRoot && normalized && Array.isArray(globalResults)
            ? globalResults
            : localVisible.map((item) => ({ item, path: "" }));

          browser.innerHTML = `
            <div class="levelHeader">
              ${historyStack.length ? '<button class="back" type="button" aria-label="Retour">‹</button>' : ""}
              <div class="levelTitle">${title}</div>
            </div>
            ${children.length > 1 ? `
              <div class="searchWrap">
                <input
                  class="searchInput"
                  type="search"
                  autocomplete="off"
                  spellcheck="false"
                  placeholder="${isRoot ? "Rechercher dans tous les favoris…" : `Rechercher dans ${title}…`}"
                  value="${String(filterText || "").replaceAll('"', '&quot;')}"
                >
              </div>` : ""}
            <div class="items">
              ${visible.length ? visible.map(({ item, path }, i) => `
                <button class="item" type="button" data-index="${i}">
                  ${(item?.can_expand && item?.can_play) ? `<span class="browseAction" data-browse-index="${i}" title="Parcourir" aria-label="Parcourir">›</span>` : ""}
                  <span class="itemIcon">${this._mediaItemIcon(item)}</span>
                  <span class="itemTitle">${item?.title || "Sans titre"}</span>
                  ${path ? `<span class="itemPath">${path}</span>` : ""}
                </button>
              `).join("") : '<div class="empty">Aucun résultat.</div>'}
            </div>
          `;

          browser.querySelector(".back")?.addEventListener("click", async () => {
            const previous = historyStack.pop();
            if (previous) await renderLevel(previous);
          });

          const search = browser.querySelector(".searchInput");
          search?.addEventListener("input", async (ev) => {
            const value = ev.target.value || "";
            const token = ++searchToken;
            const query = value.trim().toLocaleLowerCase();

            if (isRoot && query) {
              browser.querySelector(".items").innerHTML = '<div class="loading">Recherche dans tous les favoris…</div>';
              const index = await buildGlobalIndex();
              if (token !== searchToken) return;

              const matches = index.filter(({ item, path }) => {
                const haystack = `${item?.title || ""} ${path || ""}`.toLocaleLowerCase();
                return haystack.includes(query);
              });
              paint(value, matches);
            } else {
              paint(value);
            }

            const nextSearch = browser.querySelector(".searchInput");
            if (nextSearch) {
              nextSearch.focus();
              try { nextSearch.setSelectionRange(value.length, value.length); } catch (_) {}
            }
          });

          browser.querySelectorAll(".browseAction").forEach((browse) => {
            browse.addEventListener("click", async (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              const entry = visible[Number(browse.dataset.browseIndex)];
              const item = entry?.item;
              if (!item?.can_expand) return;
              try {
                const next = await this._browseMedia(item.media_content_id, item.media_content_type);
                await renderLevel(next, level);
              } catch (err) {
                console.error("Activhome Media Player Sonos: browse_media failed", err);
              }
            });
          });

          browser.querySelectorAll(".item").forEach((button) => {
            button.addEventListener("click", async () => {
              const entry = visible[Number(button.dataset.index)];
              const item = entry?.item;
              if (!item) return;

              if (item.can_play) {
                try {
                  button.disabled = true;
                  await playItem(item);
                } catch (err) {
                  console.error("Activhome Media Player Sonos: play_media failed", err);
                  button.disabled = false;
                }
                return;
              }

              if (item.can_expand) {
                button.disabled = true;
                try {
                  const next = await this._browseMedia(item.media_content_id, item.media_content_type);
                  await renderLevel(next, level);
                } catch (err) {
                  console.error("Activhome Media Player Sonos: browse_media failed", err);
                  button.disabled = false;
                }
              }
            });
          });
        };

        paint();
      };

      try {
        rootLevel = await this._sonosFavoritesRoot();
        await renderLevel(rootLevel);
      } catch (err) {
        console.error("Activhome Media Player Sonos: Favoris Sonos indisponibles", err);
        browser.innerHTML =
          '<div class="error">Impossible de charger les Favoris Sonos.</div>';
      }
    }

    _showMediaBrowser() {
      this._showActivhomeMediaBrowser();
    }

    _groupingPlayers() {
      const GROUPING = 524288;
      return Object.values(this._hass?.states || {})
        .filter((st) =>
          st.entity_id?.startsWith("media_player.") &&
          (Number(st.attributes?.supported_features || 0) & GROUPING) !== 0 &&
          !["unavailable", "unknown"].includes(st.state)
        )
        .sort((a, b) =>
          String(a.attributes?.friendly_name || a.entity_id)
            .localeCompare(String(b.attributes?.friendly_name || b.entity_id))
        );
    }

    _showGroupDialog() {
      const target = this._state();
      if (!target) return;

      this._closeBodyOverlay("activhome-group-overlay");

      const currentMembers = new Set(
        Array.isArray(target.attributes?.group_members)
          ? target.attributes.group_members
          : [target.entity_id]
      );
      currentMembers.add(target.entity_id);

      const players = this._groupingPlayers()
        .filter((st) => st.entity_id !== target.entity_id);

      const rowsHtml = players.map((st) => {
        const checked = currentMembers.has(st.entity_id) ? "checked" : "";
        return `
          <label class="ahGroupRow">
            <input type="checkbox" class="ahGroupCheck" value="${st.entity_id}" ${checked}>
            <span>${st.attributes?.friendly_name || st.entity_id}</span>
          </label>
        `;
      }).join("") || '<div class="ahGroupEmpty">Aucun autre lecteur compatible.</div>';

      const { host: overlay, shadow, close } = this._createBodyOverlay(
        "activhome-group-overlay",
        "Lecteurs multimédias",
        `
          <style>
            .groupWrap { padding:8px 12px 0; }
            .subtitle {
              padding:2px 10px 10px;
              font-size:13px;
              opacity:.65;
              white-space:nowrap;
              overflow:hidden;
              text-overflow:ellipsis;
            }
            .ahGroupRow {
              display:flex;
              align-items:center;
              gap:12px;
              min-height:48px;
              padding:0 10px;
              border-radius:10px;
              cursor:pointer;
              font-size:16px;
            }
            .ahGroupRow:hover { background:rgba(255,255,255,.07); }
            .ahGroupCheck {
              width:20px;
              height:20px;
              accent-color:#03a9f4;
            }
            .ahGroupEmpty {
              padding:20px 8px;
              opacity:.65;
              text-align:center;
            }
            .footer {
              display:flex;
              justify-content:flex-end;
              gap:10px;
              padding:12px 16px 14px;
              border-top:1px solid rgba(255,255,255,.12);
              margin-top:8px;
            }
            .cancel,.apply {
              min-height:40px;
              padding:0 16px;
              border-radius:10px;
              font:inherit;
              font-weight:600;
              cursor:pointer;
            }
            .cancel {
              border:1px solid rgba(255,255,255,.20);
              background:var(--secondary-background-color,rgba(255,255,255,.08));
              color:inherit;
            }
            .apply {
              border:0;
              background:#03a9f4;
              color:#fff;
            }
          </style>
          <div class="groupWrap">
            <div class="subtitle">${target.attributes?.friendly_name || target.entity_id}</div>
            ${rowsHtml}
          </div>
          <div class="footer">
            <button class="cancel" type="button">Annuler</button>
            <button class="apply" type="button">Appliquer</button>
          </div>
        `,
        { width: "min(460px, 92vw)", height: "auto" }
      );

      shadow.querySelector(".cancel")?.addEventListener("click", close);

      shadow.querySelector(".apply")?.addEventListener("click", async () => {
        const selected = [...shadow.querySelectorAll(".ahGroupCheck:checked")]
          .map((el) => el.value);

        const previous = [...currentMembers]
          .filter((id) => id !== target.entity_id);

        const removed = previous.filter((id) => !selected.includes(id));

        const status = shadow.querySelector(".subtitle");

        try {
          for (const id of removed) {
            await this._hass.callService(
              "media_player",
              "unjoin",
              {},
              { entity_id: id }
            );
          }

          if (selected.length > 0) {
            await this._hass.callService(
              "media_player",
              "join",
              { group_members: selected },
              { entity_id: target.entity_id }
            );
          } else if (previous.length > 0) {
            await this._hass.callService(
              "media_player",
              "unjoin",
              {},
              { entity_id: target.entity_id }
            );
          }

          close();
        } catch (err) {
          console.error("Activhome Media Player Sonos: group action failed", err);
          if (status) status.textContent = `Erreur : ${err?.message || err}`;
        }
      });
    }

    _toggleMute() {
      const st = this._state();
      if (!st) return;
      this._service("volume_mute", {
        is_volume_muted: !Boolean(st.attributes?.is_volume_muted),
      });
    }


    _render() {
      if (!this.shadowRoot || !this._config) return;

      const c = this._config;
      const accent = c.accent_color ? `--ah-accent-color:${c.accent_color};` : "";
      const artSide = c.artwork === "side";
      const artBg = c.artwork === "background";

      this.shadowRoot.innerHTML = `
        <style>
          :host {
            display:block;
            position:relative;
            z-index:0;
            color:var(--primary-text-color,#fff);
            --ahmp-name-size:${clampInt(c.name_font_size, 12, 36, 20)}px;
            --ahmp-media-size:${clampInt(c.media_font_size, 11, 30, 16)}px;
            --ahmp-icon-size:${clampInt(c.icon_size, 18, 42, 28)}px;
            --ahmp-art-width:${clampInt(c.artwork_width, 70, 220, 118)}px;
            --ahmp-control-size:42px;
            --ahmp-radius:16px;
          }
          :host(.source-open) {
            z-index:10000;
          }
          :host(.source-open) ha-card {
            z-index:10000;
          }
          ${stylePresetCss(c.style)}
          ha-card {
            ${accent}
            position:relative;
            overflow:visible;
            min-width:0;
            background-clip:padding-box;
            container-type:inline-size;
            container-name:ahmp-card;
          }
          .artBg {
            position:absolute; inset:0;
            background-size:cover; background-position:center;
            opacity:.58;
            filter:saturate(1.12);
            pointer-events:none;
            border-radius:var(--ahmp-radius);
            clip-path:inset(0 round var(--ahmp-radius));
          }
          .artBg::after {
            content:"";
            position:absolute; inset:0;
            background:linear-gradient(90deg,rgba(0,0,0,.78),rgba(0,0,0,.48));
          }
          .visualClip {
            position:relative;
            border-radius:var(--ahmp-radius);
          }
          .visualClip::before {
            content:"";
            position:absolute;
            inset:0;
            border-radius:var(--ahmp-radius);
            overflow:hidden;
            pointer-events:none;
          }
          .body {
            position:relative;
            display:grid;
            grid-template-columns:minmax(0,1fr) ${artSide ? "var(--ahmp-art-width)" : "0px"};
            min-height:150px;
            z-index:1;
          }
          .main {
            min-width:0;
            display:grid;
            align-content:center;
            gap:10px;
            padding:14px 14px 12px 16px;
          }
          .identity {
            min-width:0;
            display:flex;
            flex-direction:column;
            gap:3px;
          }
          .identityTop {
            min-width:0;
            display:flex;
            align-items:center;
            gap:8px;
          }
          .identityTop .nameBtn { flex:1 1 auto; }
          .headerActions {
            margin-left:auto;
            display:flex;
            align-items:center;
            gap:4px;
            flex:0 0 auto;
          }
          .headerBtn { width:36px; height:36px; }
          .headerBtn ha-icon { --mdc-icon-size:24px; }

          .nameBtn {
            appearance:none; border:0; background:none; padding:0;
            color:inherit; text-align:left; cursor:pointer;
            font:inherit; min-width:0;
          }
          .name {
            font-size:var(--ahmp-name-size);
            font-weight:600;
            line-height:1.15;
            overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
          }
          .media {
            font-size:var(--ahmp-media-size);
            opacity:.78;
            line-height:1.25;
            overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
          }
          .controls {
            display:flex;
            align-items:center;
            gap:4px;
            min-width:0;
            flex-wrap:wrap;
          }
          .iconBtn {
            width:var(--ahmp-control-size);
            height:var(--ahmp-control-size);
            display:grid; place-items:center;
            border:0; border-radius:50%;
            background:transparent;
            color:inherit;
            padding:0;
            cursor:pointer;
            flex:0 0 auto;
          }
          .iconBtn:hover { background:rgba(255,255,255,.08); }
          .iconBtn ha-icon { --mdc-icon-size:var(--ahmp-icon-size); }
          .iconBtn.active {
            color:var(--ah-accent-color,var(--primary-color,#FFD700));
            background:color-mix(in oklab,var(--ah-accent-color,var(--primary-color,#FFD700)) 16%,transparent);
          }
          .iconBtn[disabled] { opacity:.35; pointer-events:none; }
          .volumeRow {
            display:grid;
            grid-template-columns:
              ${c.show_mute ? "42px " : ""}
              ${c.show_volume_minus ? "42px " : ""}
              ${c.show_volume_slider ? "minmax(90px,1fr) " : ""}
              ${c.show_volume_percent ? "58px " : ""}
              ${c.show_volume_plus ? "42px" : ""};
            align-items:center;
            gap:4px;
            min-width:0;
          }
          .slider {
            -webkit-appearance:none;
            appearance:none;
            width:100%;
            height:28px;
            background:transparent;
            cursor:pointer;
            min-width:0;
          }
          .slider::-webkit-slider-runnable-track {
            height:6px; border-radius:999px;
            background:
              linear-gradient(
                to right,
                var(--primary-color) 0,
                var(--primary-color) var(--ahmp-vol,0%),
                color-mix(in oklab, var(--primary-text-color) 25%, transparent) var(--ahmp-vol,0%),
                color-mix(in oklab, var(--primary-text-color) 25%, transparent) 100%
              );
          }
          .slider::-webkit-slider-thumb {
            -webkit-appearance:none;
            width:18px; height:18px; margin-top:-6px;
            border:none;
            border-radius:50%;
            background:var(--primary-color);
            box-shadow:0 0 0 2px color-mix(in oklab, var(--primary-color) 18%, transparent);
          }
          .slider::-moz-range-track {
            height:6px;
            border:none;
            border-radius:999px;
            background:color-mix(in oklab, var(--primary-text-color) 25%, transparent);
          }
          .slider::-moz-range-progress {
            height:6px; border-radius:999px;
            background:var(--primary-color);
          }
          .slider::-moz-range-thumb {
            width:18px; height:18px;
            border:none;
            border-radius:50%;
            background:var(--primary-color);
          }
          .volPct,.volInput {
            width:58px; height:38px;
            border:0; border-radius:8px;
            background:transparent; color:inherit;
            font:inherit; font-size:var(--ahmp-media-size); font-weight:600;
            text-align:center; padding:0;
            box-sizing:border-box;
          }
          .volPct { cursor:pointer; }
          .volInput {
            outline:1px solid color-mix(in oklab,var(--ah-accent-color,var(--primary-color,#FFD700)) 65%,transparent);
            background:rgba(0,0,0,.20);
          }
          .art {
            min-width:0;
            background-size:cover;
            background-position:center;
            border-radius:0 var(--ahmp-radius) var(--ahmp-radius) 0;
            overflow:hidden;
          }
          .art.has-artwork {
            border-left:1px solid rgba(255,255,255,.08);
          }
          .inactive { opacity:.55; }
          .unavailable .controls,.unavailable .volumeRow { pointer-events:none; opacity:.35; }
          .unavailable .nameBtn { pointer-events:auto; opacity:1; }

          @container ahmp-card (max-width:430px) {
            .body {
              grid-template-columns:1fr;
            }
            .art { display:none; }
            .main { padding:12px; gap:8px; }
            .volumeRow {
              grid-template-columns:
                ${c.show_mute ? "38px " : ""}
                ${c.show_volume_minus ? "38px " : ""}
                ${c.show_volume_slider ? "minmax(70px,1fr) " : ""}
                ${c.show_volume_percent ? "52px " : ""}
                ${c.show_volume_plus ? "38px" : ""};
              gap:2px;
            }
            :host { --ahmp-control-size:38px; }
            .headerBtn { width:34px; height:34px; }
            .headerBtn ha-icon { --mdc-icon-size:22px; }
            .volPct,.volInput { width:52px; }
          }

          @container ahmp-card (max-width:330px) {
            .volumeRow {
              grid-template-columns:38px minmax(0,1fr) 52px 38px;
              grid-template-areas:
                ${c.show_mute ? '"mute slider pct plus"' : '"minus slider pct plus"'};
            }
            .mute { grid-area:mute; }
            .minus { grid-area:minus; }
            .slider { grid-area:slider; }
            .volPct,.volInput { grid-area:pct; }
            .plus { grid-area:plus; }
            .main { padding:10px; }
          }

          @media (hover:none) and (pointer:coarse) {
            .iconBtn { min-width:44px; min-height:44px; }
            .volPct,.volInput { min-height:44px; }
          }

          ${c.card_style || ""}
        </style>

        <ha-card>
          <div class="visualClip">
            ${artBg ? '<div class="artBg"></div>' : ""}
            <div class="body">
              <div class="main">
                <div class="identity">
                  <div class="identityTop">
                    <button class="nameBtn" type="button"><div class="name"></div></button>
                    <div class="headerActions">
                      ${c.show_group ? '<button class="iconBtn headerBtn groupBtn" type="button" title="Grouper les lecteurs"><ha-icon icon="mdi:speaker-multiple"></ha-icon></button>' : ""}
                      ${c.show_media_browser ? '<button class="iconBtn headerBtn mediaBtn" type="button" title="Favoris Sonos"><ha-icon icon="mdi:play-box-multiple"></ha-icon></button>' : ""}
                    </div>
                  </div>
                  <div class="media"></div>
                </div>

                <div class="controls transport">
                  ${c.show_previous ? '<button class="iconBtn previous" type="button" title="Précédent"><ha-icon icon="mdi:skip-previous"></ha-icon></button>' : ""}
                  ${c.show_play_pause ? '<button class="iconBtn playPause" type="button" title="Lecture / pause"><ha-icon></ha-icon></button>' : ""}
                  ${c.show_next ? '<button class="iconBtn next" type="button" title="Suivant"><ha-icon icon="mdi:skip-next"></ha-icon></button>' : ""}
                  ${c.show_repeat ? '<button class="iconBtn repeat" type="button" title="Répétition : désactivée"><ha-icon icon="mdi:repeat"></ha-icon></button>' : ""}
                  ${c.show_shuffle ? '<button class="iconBtn shuffle" type="button" title="Lecture aléatoire : désactivée"><ha-icon icon="mdi:shuffle"></ha-icon></button>' : ""}
                  ${c.show_stop ? '<button class="iconBtn stop" type="button" title="Stop"><ha-icon icon="mdi:stop"></ha-icon></button>' : ""}
                </div>

                <div class="volumeRow">
                  ${c.show_mute ? '<button class="iconBtn mute" type="button" title="Muet"><ha-icon></ha-icon></button>' : ""}
                  ${c.show_volume_minus ? '<button class="iconBtn minus" type="button" title="Volume -"><ha-icon icon="mdi:volume-minus"></ha-icon></button>' : ""}
                  ${c.show_volume_slider ? '<input class="slider" type="range" min="0" max="100" step="1" aria-label="Volume">' : ""}
                  ${c.show_volume_percent ? '<button class="volPct" type="button" title="Saisir le volume"></button>' : ""}
                  ${c.show_volume_plus ? '<button class="iconBtn plus" type="button" title="Volume +"><ha-icon icon="mdi:volume-plus"></ha-icon></button>' : ""}
                </div>
              </div>
              ${artSide ? '<div class="art"></div>' : ""}
            </div>
          </div>
        </ha-card>
      `;

      this._rendered = true;
      this._bind();
      this._update(true);
    }

    _bind() {
      const q = (s) => this.shadowRoot.querySelector(s);
      q(".nameBtn")?.addEventListener("click", () => this._moreInfo());
      q(".groupBtn")?.addEventListener("click", () => this._showGroupDialog());
      q(".mediaBtn")?.addEventListener("click", () => this._showMediaBrowser());
      q(".previous")?.addEventListener("click", () => this._service("media_previous_track"));
      q(".next")?.addEventListener("click", () => this._service("media_next_track"));
      q(".repeat")?.addEventListener("click", () => this._cycleRepeat());
      q(".shuffle")?.addEventListener("click", () => this._toggleShuffle());
      q(".stop")?.addEventListener("click", () => this._service("media_stop"));
      q(".playPause")?.addEventListener("click", () => this._service("media_play_pause"));
      q(".mute")?.addEventListener("click", () => this._toggleMute());
      q(".minus")?.addEventListener("click", () => this._stepVolume(-Math.abs(Number(this._config.volume_step) || 1)));
      q(".plus")?.addEventListener("click", () => this._stepVolume(Math.abs(Number(this._config.volume_step) || 1)));

      const slider = q(".slider");
      if (slider) {
        slider.addEventListener("input", (ev) => {
          this._dragVolume = clampInt(ev.target.value, 0, 100, 0);
          this._paintVolume(this._dragVolume);
        });
        slider.addEventListener("change", (ev) => {
          const value = clampInt(ev.target.value, 0, 100, 0);
          this._dragVolume = null;
          this._setVolume(value);
        });
      }

      q(".volPct")?.addEventListener("click", () => this._beginVolumeEdit());
    }

    _toggleShuffle() {
      const st = this._state();
      if (!st) return;
      const current = Boolean(st.attributes?.shuffle);
      this._service("shuffle_set", { shuffle: !current });
    }

    _cycleRepeat() {
      const st = this._state();
      if (!st) return;
      const current = String(st.attributes?.repeat || "off").toLowerCase();
      const next = current === "off" ? "all" : current === "all" ? "one" : "off";
      this._service("repeat_set", { repeat: next });
    }

    _beginVolumeEdit() {
      if (this._editingVolume) return;
      const btn = this.shadowRoot.querySelector(".volPct");
      if (!btn) return;

      this._editingVolume = true;
      const current = this._displayVolume() ?? 0;
      const input = document.createElement("input");
      input.className = "volInput";
      input.type = "number";
      input.inputMode = "numeric";
      input.min = "0";
      input.max = "100";
      input.step = "1";
      input.value = String(current);
      input.setAttribute("aria-label", "Volume en pourcentage");

      const finish = (commit) => {
        if (!this._editingVolume) return;
        this._editingVolume = false;
        const raw = String(input.value ?? "").trim();
        const value = Number(raw);
        const replacement = document.createElement("button");
        replacement.className = "volPct";
        replacement.type = "button";
        replacement.title = "Saisir le volume";
        input.replaceWith(replacement);
        replacement.addEventListener("click", () => this._beginVolumeEdit());

        if (commit && raw !== "" && Number.isFinite(value)) this._setVolume(value);
        else this._paintVolume(this._displayVolume() ?? 0);
      };

      input.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") finish(true);
        else if (ev.key === "Escape") finish(false);
      });
      input.addEventListener("blur", () => finish(true), { once: true });

      btn.replaceWith(input);

      try { input.focus(); } catch (_) {}
      requestAnimationFrame(() => {
        try { input.select(); } catch (_) {}
      });
    }

    _paintVolume(value) {
      const v = clampInt(value, 0, 100, 0);
      const slider = this.shadowRoot.querySelector(".slider");
      const pct = this.shadowRoot.querySelector(".volPct");
      if (slider) {
        slider.value = String(v);
        slider.style.setProperty("--ahmp-vol", `${v}%`);
      }
      if (pct) pct.textContent = `${v} %`;
    }

    _update(force = false) {
      if (!this._rendered || !this._config || !this._hass) return;
      const st = this._state();
      const card = this.shadowRoot.querySelector("ha-card");
      if (!card) return;

      if (force || this._lastTheme !== this._config.theme) {
        this._appliedThemeVars = applyTheme(card, this._hass, this._config.theme, this._appliedThemeVars);
        this._lastTheme = this._config.theme;
      }

      const body = this.shadowRoot.querySelector(".body");
      if (!st) {
        body?.classList.add("unavailable");
        this.shadowRoot.querySelector(".name").textContent = this._config.name || this._config.entity;
        this.shadowRoot.querySelector(".media").textContent = "Entité indisponible";
        return;
      }

      body?.classList.toggle("unavailable", ["unavailable","unknown"].includes(st.state));
      body?.classList.toggle("inactive", st.state === "off");

      const attrs = st.attributes || {};
      const name = this._config.name || attrs.friendly_name || this._config.entity;
      const title = attrs.media_title || attrs.media_channel || attrs.app_name || "";
      const artist = attrs.media_artist || attrs.media_album_name || "";
      const mediaText = [title, artist].filter(Boolean).join(" — ") || (
        st.state === "playing" ? "Lecture" :
        st.state === "paused" ? "Pause" :
        st.state === "idle" ? "Inactif" :
        st.state === "off" ? "Éteint" :
        st.state
      );

      this.shadowRoot.querySelector(".name").textContent = name;
      this.shadowRoot.querySelector(".media").textContent = mediaText;

      const picture = attrs.entity_picture;
      const url = picture ? (picture.startsWith("http") ? picture : this._hass.hassUrl(picture)) : "";
      const art = this.shadowRoot.querySelector(".art");
      const bg = this.shadowRoot.querySelector(".artBg");
      if (art) {
        art.style.backgroundImage = url ? `url("${url}")` : "none";
        art.classList.toggle("has-artwork", Boolean(url));
      }
      if (bg) bg.style.backgroundImage = url ? `url("${url}")` : "none";

      const playIcon = this.shadowRoot.querySelector(".playPause ha-icon");
      if (playIcon) playIcon.setAttribute("icon", st.state === "playing" ? "mdi:pause" : "mdi:play");

      const muteIcon = this.shadowRoot.querySelector(".mute ha-icon");
      if (muteIcon) muteIcon.setAttribute("icon", attrs.is_volume_muted ? "mdi:volume-off" : "mdi:volume-high");

      const volume = this._displayVolume();
      if (volume != null && !this._editingVolume) this._paintVolume(volume);

      const repeatValue = String(attrs.repeat || "off").toLowerCase();
      const repeatBtn = this.shadowRoot.querySelector(".repeat");
      const repeatIcon = repeatBtn?.querySelector("ha-icon");
      if (repeatBtn) {
        repeatBtn.classList.toggle("active", repeatValue !== "off");
        repeatBtn.title =
          repeatValue === "one"
            ? "Répétition : un titre"
            : repeatValue === "all"
              ? "Répétition : tous"
              : "Répétition : désactivée";
      }
      if (repeatIcon) {
        repeatIcon.setAttribute("icon", repeatValue === "one" ? "mdi:repeat-once" : "mdi:repeat");
      }

      const shuffleValue = Boolean(attrs.shuffle);
      const shuffleBtn = this.shadowRoot.querySelector(".shuffle");
      if (shuffleBtn) {
        shuffleBtn.classList.toggle("active", shuffleValue);
        shuffleBtn.title = shuffleValue
          ? "Lecture aléatoire : activée"
          : "Lecture aléatoire : désactivée";
      }

      const supported = Number(attrs.supported_features || 0);
      const prev = this.shadowRoot.querySelector(".previous");
      const next = this.shadowRoot.querySelector(".next");
      const repeat = this.shadowRoot.querySelector(".repeat");
      const shuffle = this.shadowRoot.querySelector(".shuffle");
      if (prev) prev.disabled = supported ? (supported & 16) === 0 : false;
      if (next) next.disabled = supported ? (supported & 32) === 0 : false;
      if (shuffle) shuffle.disabled = supported ? (supported & 32768) === 0 : false;
      if (repeat) repeat.disabled = supported ? (supported & 262144) === 0 : false;
    }

    static getConfigElement() {
      return document.createElement("activhome-media-player-sonos-editor");
    }

    static getStubConfig() {
      return {
        type: "custom:activhome-media-player-sonos",
        entity: "media_player.example",
        name: "Salon",
        style: "neon_glow",
        accent_color: "#FFD700",
        artwork: "side",
      };
    }
  }

  class ActivhomeMediaPlayerCardEditor extends HTMLElement {
    constructor() {
      super();
      // v0.1.23 : zone de dessin créée tout de suite, quel que soit l'ordre d'appel de HA
      this.attachShadow({ mode: "open" });
    }

    set hass(hass) {
      this._hass = hass;
      if (this._form) {
        this._form.hass = hass;
        this._refreshThemeOptions();
      }
    }

    setConfig(config) {
      this._config = {
        entity: "",
        name: "",
        theme: "",
        style: "activhome",
        accent_color: "",
        card_style: "",
        artwork: "side",
        artwork_width: 118,
        name_font_size: 20,
        media_font_size: 16,
        icon_size: 28,
        volume_step: 1,
        show_mute: true,
        show_volume_minus: true,
        show_volume_slider: true,
        show_volume_percent: true,
        show_volume_plus: true,
        show_previous: true,
        show_play_pause: true,
        show_next: true,
        show_stop: true,
        show_repeat: true,
        show_shuffle: true,
        show_group: true,
        show_media_browser: true,
        show_source_menu: false,
        ...config,
      };
      this._ensure();
      this._refresh();
    }

    connectedCallback() {
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      this._ensure();
      this._refresh();
    }

    _ensure() {
      if (this._rendered) return;
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      this._rendered = true;
      this.shadowRoot.innerHTML = `
        <style>
          .wrap{display:grid;gap:12px}
          .note{opacity:.72;font-size:.9em;line-height:1.35}
        </style>
        <div class="wrap">
          <ha-form></ha-form>
          <div class="note">
            Le sélecteur d'entité Home Assistant permet de rechercher directement un media_player.
            Le volume peut afficher simultanément mute, −, slider, pourcentage et +.
          </div>
        </div>
      `;
      this._form = this.shadowRoot.querySelector("ha-form");
      if (this._hass) this._form.hass = this._hass;

      this._schema = [
        { name:"entity", label:"Lecteur", required:true, selector:{ entity:{ domain:"media_player" } } },
        { name:"name", label:"Nom affiché (optionnel)", selector:{ text:{} } },
        { name:"theme", label:"Thème Home Assistant", selector:{ select:{ options:[{label:"Aucun",value:""}], mode:"dropdown" } } },
        { name:"style", label:"Style Activhome", selector:{ select:{ options:[
          {label:"Activhome",value:"activhome"},
          {label:"Neon Glow",value:"neon_glow"},
          {label:"Neon Pulse",value:"neon_pulse"},
          {label:"Glass",value:"glass"},
          {label:"Dark glass",value:"dark_glass"},
          {label:"Solid",value:"solid"},
          {label:"Transparent",value:"transparent"},
          {label:"Primary + Breathe",value:"primary_breathe"},
          {label:"Primary Tint",value:"primary_tint"},
        ], mode:"dropdown" } } },
        { name:"accent_color", label:"Couleur accent (optionnel)", selector:{ text:{} } },
        { name:"artwork", label:"Artwork", selector:{ select:{ options:[
          {label:"Pochette à droite",value:"side"},
          {label:"Pochette en fond",value:"background"},
          {label:"Aucun",value:"none"},
        ], mode:"dropdown" } } },
        { name:"artwork_width", label:"Largeur artwork latéral (px)", selector:{ number:{min:70,max:220,step:1,mode:"box"} } },
        { name:"name_font_size", label:"Taille du nom (px)", selector:{ number:{min:12,max:36,step:1,mode:"box"} } },
        { name:"media_font_size", label:"Taille des infos média (px)", selector:{ number:{min:11,max:30,step:1,mode:"box"} } },
        { name:"icon_size", label:"Taille des icônes (px)", selector:{ number:{min:18,max:42,step:1,mode:"box"} } },
        { name:"volume_step", label:"Pas des boutons volume (%)", selector:{ number:{min:1,max:10,step:1,mode:"box"} } },
        { name:"show_mute", label:"Afficher mute", selector:{ boolean:{} } },
        { name:"show_volume_minus", label:"Afficher volume −", selector:{ boolean:{} } },
        { name:"show_volume_slider", label:"Afficher slider volume", selector:{ boolean:{} } },
        { name:"show_volume_percent", label:"Afficher pourcentage", selector:{ boolean:{} } },
        { name:"show_volume_plus", label:"Afficher volume +", selector:{ boolean:{} } },
        { name:"show_previous", label:"Afficher précédent", selector:{ boolean:{} } },
        { name:"show_play_pause", label:"Afficher lecture/pause", selector:{ boolean:{} } },
        { name:"show_next", label:"Afficher suivant", selector:{ boolean:{} } },
        { name:"show_repeat", label:"Afficher répétition", selector:{ boolean:{} } },
        { name:"show_shuffle", label:"Afficher lecture aléatoire", selector:{ boolean:{} } },
        { name:"show_stop", label:"Afficher stop", selector:{ boolean:{} } },
        { name:"show_group", label:"Afficher bouton Groupe", selector:{ boolean:{} } },
        { name:"show_media_browser", label:"Afficher bouton Médias", selector:{ boolean:{} } },
        { name:"card_style", label:"CSS avancé (optionnel)", selector:{ text:{multiline:true} } },
      ];

      this._form.schema = this._schema;
      this._form.addEventListener("value-changed", (ev) => {
        const v = ev.detail?.value || {};
        this._config = { ...this._config, ...v, type:"custom:activhome-media-player-sonos" };
        this._emit();
      });
    }

    _refreshThemeOptions() {
      if (!this._schema || !this._form) return;
      const names = Object.keys(this._hass?.themes?.themes || {}).sort((a,b)=>a.localeCompare(b));
      const f = this._schema.find(x => x.name === "theme");
      if (f?.selector?.select) {
        f.selector.select.options = [{label:"Aucun",value:""}].concat(names.map(x=>({label:x,value:x})));
        this._form.schema = this._schema;
      }
    }

    _refresh() {
      if (!this._form || !this._config) return;
      this._refreshThemeOptions();
      this._form.data = { ...this._config };
    }

    _emit() {
      const clean = { ...this._config, type:"custom:activhome-media-player-sonos" };
      ["name","theme","accent_color","card_style"].forEach(k => {
        if (clean[k] === "" || clean[k] == null) delete clean[k];
      });
      fireEvent(this, "config-changed", { config: clean });
    }
  }

  if (!customElements.get("activhome-media-player-sonos")) {
    customElements.define("activhome-media-player-sonos", ActivhomeMediaPlayerCard);
  }
  if (!customElements.get("activhome-media-player-sonos-editor")) {
    customElements.define("activhome-media-player-sonos-editor", ActivhomeMediaPlayerCardEditor);
  }

  window.customCards = window.customCards || [];
  if (!window.customCards.find(c => c.type === "activhome-media-player-sonos")) {
    window.customCards.push({
      type: "activhome-media-player-sonos",
      name: "Activhome Media Player Sonos",
      description: "Lecteur multimédia Activhome avec artwork, transport, groupement, Favoris Sonos, repeat, shuffle, volume complet, thèmes et éditeur visuel.",
      preview: true,
    });
  }

  console.info(
    `%c ACTIVHOME MEDIA PLAYER SONOS %c v${VERSION} `,
    "background:#111;color:#fff;padding:2px 6px;border-radius:4px 0 0 4px;",
    "background:#FFD700;color:#111;padding:2px 6px;border-radius:0 4px 4px 0;"
  );
})();
