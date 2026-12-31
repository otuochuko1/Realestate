(() => {
  const state = {
    mode: "all", // all | sale | rent
    query: "",
    type: "all", // all | house | condo | apartment
    beds: 0,
    maxPrice: "",
    openHouseOnly: false,
    sort: "featured",
  };

  let lastFocusedEl = null;

  // DOM Elements
  const siteHeader = document.getElementById("siteHeader");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mainNav = document.getElementById("mainNav");

  const searchForm = document.getElementById("searchForm");
  const modeButtons = document.querySelectorAll(".mode-btn");
  const locationInput = document.getElementById("locationInput");
  const typeSelect = document.getElementById("typeSelect");
  const bedsSelect = document.getElementById("bedsSelect");
  const priceSelect = document.getElementById("priceSelect");
  const sortSelect = document.getElementById("sortSelect");

  const quickPills = document.querySelectorAll(".pill");
  const activeFiltersEl = document.getElementById("activeFilters");
  const listingsHeading = document.getElementById("listingsHeading");
  const resultCount = document.getElementById("resultCount");
  const propertyGrid = document.getElementById("propertyGrid");
  const emptyState = document.getElementById("emptyState");
  const resetEmptyBtn = document.getElementById("resetEmptyBtn");

  const neighborhoodGrid = document.getElementById("neighborhoodGrid");

  const modal = document.getElementById("propertyModal");
  const modalContent = document.getElementById("modalContent");
  const modalClose = document.getElementById("modalClose");

  const contactForm = document.getElementById("contactForm");
  const contactFeedback = document.getElementById("contactFeedback");

  // Formatting Helpers
  function formatPrice(property) {
    const formatted = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(property.price);
    return property.mode === "rent" ? `${formatted} <span>/ mo</span>` : formatted;
  }

  function formatPlainPrice(amount, mode) {
    if (mode === "rent" || amount <= 20000) {
      return `Up to $${Number(amount).toLocaleString("en-US")}/mo`;
    }
    const millions = amount / 1_000_000;
    return `Up to $${millions % 1 === 0 ? millions.toFixed(0) : millions.toFixed(1)}M`;
  }

  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Price Dropdown Synchronization
  function populatePriceOptions() {
    const options = PRICE_OPTIONS[state.mode] || PRICE_OPTIONS.all;
    const prevValue = state.maxPrice;
    priceSelect.innerHTML = options
      .map((opt) => `<option value="${opt.value}">${opt.label}</option>`)
      .join("");

    const stillValid = options.some((opt) => opt.value === prevValue);
    state.maxPrice = stillValid ? prevValue : "";
    priceSelect.value = state.maxPrice;
  }

  // Filtering & Sorting
  function getFilteredProperties() {
    const q = state.query.trim().toLowerCase();

    const filtered = PROPERTIES.filter((item) => {
      if (state.mode !== "all" && item.mode !== state.mode) return false;
      if (state.type !== "all" && item.type !== state.type) return false;
      if (state.beds > 0 && item.beds < state.beds) return false;
      if (state.openHouseOnly && item.highlight !== "Open House") return false;

      if (state.maxPrice !== "") {
        const cap = Number(state.maxPrice);
        if (state.mode === "all" && cap <= 20000) {
          if (item.mode !== "rent" || item.price > cap) return false;
        } else {
          if (item.price > cap) return false;
        }
      }

      if (q) {
        const searchable = `${item.title} ${item.address} ${item.neighborhood} ${item.city} ${item.type}`.toLowerCase();
        if (!searchable.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...filtered];
    switch (state.sort) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        sorted.sort((a, b) => b.listedDate.localeCompare(a.listedDate));
        break;
      case "sqft-desc":
        sorted.sort((a, b) => b.sqft - a.sqft);
        break;
      default:
        sorted.sort((a, b) => a.featuredOrder - b.featuredOrder);
        break;
    }

    return sorted;
  }

  // UI Sync
  function syncControls() {
    modeButtons.forEach((btn) => {
      const isActive = btn.dataset.mode === state.mode;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    locationInput.value = state.query;
    typeSelect.value = state.type;
    bedsSelect.value = String(state.beds);
    sortSelect.value = state.sort;

    quickPills.forEach((pill) => {
      const key = pill.dataset.quick;
      let active = false;
      if (key === "all") active = state.type === "all" && !state.openHouseOnly;
      else if (key === "open-house") active = state.openHouseOnly;
      else active = state.type === key && !state.openHouseOnly;
      pill.classList.toggle("is-active", active);
    });

    if (state.mode === "sale") listingsHeading.textContent = "Residences for Sale";
    else if (state.mode === "rent") listingsHeading.textContent = "Residences for Lease";
    else listingsHeading.textContent = "Curated Residences";
  }

  function renderActiveFilterChips() {
    const chips = [];
    if (state.mode !== "all") {
      chips.push({ key: "mode", label: state.mode === "sale" ? "Buy" : "Rent" });
    }
    if (state.query.trim()) {
      chips.push({ key: "query", label: `“${state.query.trim()}”` });
    }
    if (state.type !== "all") {
      chips.push({ key: "type", label: capitalize(state.type) });
    }
    if (state.beds > 0) {
      chips.push({ key: "beds", label: `${state.beds}+ Beds` });
    }
    if (state.maxPrice !== "") {
      chips.push({ key: "maxPrice", label: formatPlainPrice(Number(state.maxPrice), state.mode) });
    }
    if (state.openHouseOnly) {
      chips.push({ key: "openHouseOnly", label: "Open House" });
    }

    if (chips.length === 0) {
      activeFiltersEl.innerHTML = "";
      return;
    }

    activeFiltersEl.innerHTML =
      chips
        .map(
          (chip) => `
        <span class="filter-chip">
          ${escapeHtml(chip.label)}
          <button type="button" data-clear-chip="${chip.key}" aria-label="Remove ${escapeHtml(chip.label)} filter">&times;</button>
        </span>`
        )
        .join("") +
      `<button type="button" class="clear-all-link" data-clear-all="true">Clear all</button>`;
  }

  function renderListings() {
    const items = getFilteredProperties();
    resultCount.textContent = `Showing ${items.length} ${items.length === 1 ? "residence" : "residences"}`;

    if (items.length === 0) {
      propertyGrid.innerHTML = "";
      emptyState.hidden = false;
    } else {
      emptyState.hidden = true;
      propertyGrid.innerHTML = items
        .map((p) => {
          const modeLabel = p.mode === "sale" ? "For Sale" : "For Rent";
          const modeClass = p.mode === "sale" ? "badge-sale" : "badge-rent";
          const highlightBadge = p.highlight
            ? `<span class="badge badge-highlight">${escapeHtml(p.highlight)}</span>`
            : "";

          return `
            <article class="property-card" tabindex="0" role="button" data-property-id="${p.id}" aria-label="View details for ${escapeHtml(p.title)}">
              <div class="card-media">
                <img src="${p.image}" alt="${escapeHtml(p.title)} in ${escapeHtml(p.neighborhood)}" loading="lazy" />
                <div class="card-badges">
                  <span class="badge ${modeClass}">${modeLabel}</span>
                  ${highlightBadge}
                </div>
              </div>
              <div class="card-body">
                <div class="card-price-row">
                  <div class="card-price">${formatPrice(p)}</div>
                  <span class="card-type">${capitalize(p.type)}</span>
                </div>
                <h3 class="card-title">${escapeHtml(p.title)}</h3>
                <p class="card-address">${escapeHtml(p.neighborhood)}, ${escapeHtml(p.city)}</p>
                <div class="card-specs">
                  <span class="spec-item">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M3 10v9M21 10v9M3 14h18M6 10V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3" />
                    </svg>
                    ${p.beds} ${p.beds === 1 ? "Bed" : "Beds"}
                  </span>
                  <span class="spec-item">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3zM6 12V6a2 2 0 0 1 4 0v1" />
                    </svg>
                    ${p.baths} Baths
                  </span>
                  <span class="spec-item">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="4" y="4" width="16" height="16" rx="1" />
                      <path d="M4 10h16M10 4v16" />
                    </svg>
                    ${p.sqft.toLocaleString("en-US")} sq ft
                  </span>
                </div>
              </div>
            </article>
          `;
        })
        .join("");
    }

    syncControls();
    renderActiveFilterChips();
  }

  function renderNeighborhoods() {
    neighborhoodGrid.innerHTML = NEIGHBORHOODS.map((n) => {
      const count = PROPERTIES.filter((p) => p.neighborhood === n.name).length;
      return `
        <button type="button" class="neighborhood-card" data-neighborhood="${escapeHtml(n.name)}">
          <img src="${n.image}" alt="${escapeHtml(n.name)} architecture" loading="lazy" />
          <div class="neighborhood-overlay">
            <span class="neighborhood-meta">${count} ${count === 1 ? "Residence" : "Residences"}</span>
            <h3 class="neighborhood-name">${escapeHtml(n.name)}</h3>
            <p class="neighborhood-desc">${escapeHtml(n.tagline)}</p>
          </div>
        </button>
      `;
    }).join("");
  }

  function resetAllFilters() {
    state.mode = "all";
    state.query = "";
    state.type = "all";
    state.beds = 0;
    state.maxPrice = "";
    state.openHouseOnly = false;
    state.sort = "featured";
    populatePriceOptions();
    renderListings();
  }

  // Modal Logic
  function openModal(propertyId) {
    const property = PROPERTIES.find((p) => p.id === propertyId);
    if (!property) return;

    lastFocusedEl = document.activeElement;
    const modeLabel = property.mode === "sale" ? "For Sale" : "For Rent";
    const modeClass = property.mode === "sale" ? "badge-sale" : "badge-rent";

    modalContent.innerHTML = `
      <div class="modal-media">
        <img src="${property.image}" alt="${escapeHtml(property.title)}" />
      </div>
      <div class="modal-body">
        <div class="modal-badges">
          <span class="badge ${modeClass}">${modeLabel}</span>
          <span class="badge badge-highlight">${capitalize(property.type)}</span>
        </div>

        <h2 class="modal-title" id="modalTitle">${escapeHtml(property.title)}</h2>
        <p class="modal-address">${escapeHtml(property.address)} · ${escapeHtml(property.neighborhood)}, ${escapeHtml(property.city)}</p>
        <p class="modal-price">${formatPrice(property)}</p>

        <div class="modal-specs-grid">
          <div class="modal-spec">
            <span class="modal-spec-label">Bedrooms / Baths</span>
            <span class="modal-spec-value">${property.beds} Beds · ${property.baths} Baths</span>
          </div>
          <div class="modal-spec">
            <span class="modal-spec-label">Interior Area</span>
            <span class="modal-spec-value">${property.sqft.toLocaleString("en-US")} sq ft</span>
          </div>
          <div class="modal-spec">
            <span class="modal-spec-label">Year Built</span>
            <span class="modal-spec-value">${property.yearBuilt}</span>
          </div>
          <div class="modal-spec">
            <span class="modal-spec-label">Parking</span>
            <span class="modal-spec-value">${escapeHtml(property.parking)}</span>
          </div>
        </div>

        <p class="modal-description">${escapeHtml(property.description)}</p>

        <ul class="modal-highlights">
          ${property.amenities.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}
        </ul>

        <div class="modal-agent">
          <div>
            <div class="agent-name">${escapeHtml(property.agent.name)}</div>
            <div class="agent-role">${escapeHtml(property.agent.role)}</div>
          </div>
          <a class="agent-phone" href="tel:${property.agent.phone.replace(/[^\d+]/g, "")}">${escapeHtml(property.agent.phone)}</a>
        </div>

        <form class="tour-form" id="tourForm">
          <input type="text" name="visitorName" placeholder="Your name" required />
          <input type="email" name="visitorEmail" placeholder="Email for private tour scheduling" required />
          <button type="submit" class="btn btn-primary">Request Private Viewing</button>
          <p class="tour-feedback" id="tourFeedback" role="status" aria-live="polite" hidden></p>
        </form>
      </div>
    `;

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modalClose.focus();

    const tourForm = document.getElementById("tourForm");
    const tourFeedback = document.getElementById("tourFeedback");
    tourForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!tourForm.checkValidity()) {
        tourForm.reportValidity();
        return;
      }
      const name = tourForm.visitorName.value.trim();
      tourFeedback.textContent = `Thank you, ${name}. ${property.agent.name} will follow up shortly to arrange your viewing.`;
      tourFeedback.hidden = false;
      tourForm.reset();
    });
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  // Event Listeners
  window.addEventListener("scroll", () => {
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 40);
  }, { passive: true });

  mobileMenuBtn.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("is-open");
    mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
  });

  document.querySelectorAll("[data-nav-mode]").forEach((link) => {
    link.addEventListener("click", () => {
      state.mode = link.dataset.navMode;
      state.openHouseOnly = false;
      populatePriceOptions();
      renderListings();
      mainNav.classList.remove("is-open");
      mobileMenuBtn.setAttribute("aria-expanded", "false");
    });
  });

  mainNav.querySelectorAll("a:not([data-nav-mode])").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("is-open");
      mobileMenuBtn.setAttribute("aria-expanded", "false");
    });
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.mode;
      populatePriceOptions();
      renderListings();
    });
  });

  locationInput.addEventListener("input", () => {
    state.query = locationInput.value;
    renderListings();
  });

  typeSelect.addEventListener("change", () => {
    state.type = typeSelect.value;
    state.openHouseOnly = false;
    renderListings();
  });

  bedsSelect.addEventListener("change", () => {
    state.beds = Number(bedsSelect.value);
    renderListings();
  });

  priceSelect.addEventListener("change", () => {
    state.maxPrice = priceSelect.value;
    renderListings();
  });

  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value;
    renderListings();
  });

  searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    state.query = locationInput.value;
    state.type = typeSelect.value;
    state.beds = Number(bedsSelect.value);
    state.maxPrice = priceSelect.value;
    renderListings();
    document.getElementById("listings").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  quickPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const key = pill.dataset.quick;
      if (key === "all") {
        state.type = "all";
        state.openHouseOnly = false;
      } else if (key === "open-house") {
        state.type = "all";
        state.openHouseOnly = true;
      } else {
        state.type = key;
        state.openHouseOnly = false;
      }
      renderListings();
    });
  });

  activeFiltersEl.addEventListener("click", (e) => {
    const clearAll = e.target.closest("[data-clear-all]");
    if (clearAll) {
      resetAllFilters();
      return;
    }

    const chipBtn = e.target.closest("[data-clear-chip]");
    if (!chipBtn) return;

    const key = chipBtn.dataset.clearChip;
    if (key === "mode") {
      state.mode = "all";
      populatePriceOptions();
    } else if (key === "query") state.query = "";
    else if (key === "type") state.type = "all";
    else if (key === "beds") state.beds = 0;
    else if (key === "maxPrice") state.maxPrice = "";
    else if (key === "openHouseOnly") state.openHouseOnly = false;

    renderListings();
  });

  resetEmptyBtn.addEventListener("click", resetAllFilters);

  propertyGrid.addEventListener("click", (e) => {
    const card = e.target.closest("[data-property-id]");
    if (card) openModal(card.dataset.propertyId);
  });

  propertyGrid.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const card = e.target.closest("[data-property-id]");
      if (card) {
        e.preventDefault();
        openModal(card.dataset.propertyId);
      }
    }
  });

  neighborhoodGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-neighborhood]");
    if (!btn) return;
    resetAllFilters();
    state.query = btn.dataset.neighborhood;
    renderListings();
    document.getElementById("listings").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  modalClose.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!contactForm.checkValidity()) {
      contactForm.reportValidity();
      return;
    }
    const name = contactForm.name.value.trim();
    contactFeedback.textContent = `Thank you, ${name}. An advisor from RealEstate will reach out within one business day.`;
    contactFeedback.hidden = false;
    contactForm.reset();
  });

  // Init
  populatePriceOptions();
  renderNeighborhoods();
  renderListings();
})();
