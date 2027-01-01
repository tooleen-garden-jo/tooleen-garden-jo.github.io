/* ==========================================================================
   تولين لأثاث الحدائق — منطق التفاعل والكتالوج الديناميكي
   ========================================================================== */

(function () {
  "use strict";

  const state = {
    category: "all",
    search: "",
    sort: "default"
  };

  // عناصر DOM
  const els = {
    header: document.getElementById("siteHeader"),
    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    mobileDrawer: document.getElementById("mobileDrawer"),
    priceNoticeText: document.getElementById("priceNoticeText"),
    filterTabs: document.getElementById("filterTabs"),
    catalogSearch: document.getElementById("catalogSearch"),
    catalogSort: document.getElementById("catalogSort"),
    catalogCount: document.getElementById("catalogCount"),
    productGrid: document.getElementById("productGrid"),
    reviewsGrid: document.getElementById("reviewsGrid"),
    faqList: document.getElementById("faqList"),
    quoteForm: document.getElementById("quoteForm"),
    qModel: document.getElementById("qModel"),
    qSpace: document.getElementById("qSpace"),
    qCity: document.getElementById("qCity"),
    qTiming: document.getElementById("qTiming"),
    qNotes: document.getElementById("qNotes"),
    quotePreview: document.getElementById("quotePreview"),
    copyPhoneBtn: document.getElementById("copyPhoneBtn"),
    modal: document.getElementById("productModal"),
    modalCloseBtn: document.getElementById("modalCloseBtn"),
    modalImage: document.getElementById("modalImage"),
    modalCat: document.getElementById("modalCat"),
    modalTitle: document.getElementById("modalTitle"),
    modalPrice: document.getElementById("modalPrice"),
    modalDesc: document.getElementById("modalDesc"),
    modalSpecs: document.getElementById("modalSpecs"),
    modalComponents: document.getElementById("modalComponents"),
    modalWaBtn: document.getElementById("modalWaBtn"),
    toast: document.getElementById("toast"),
    currentYear: document.getElementById("currentYear")
  };

  function buildWhatsAppUrl(message) {
    return `https://wa.me/${SITE_CONFIG.whatsappNumberIntl}?text=${encodeURIComponent(message)}`;
  }

  function formatPrice(price) {
    return Number(price).toLocaleString("en-US");
  }

  function showToast(text) {
    if (!els.toast) return;
    els.toast.textContent = text;
    els.toast.classList.add("is-show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      els.toast.classList.remove("is-show");
    }, 2400);
  }

  // ------------------------------------------------------------------
  // 1. تهيئة البيانات العامة
  // ------------------------------------------------------------------
  function initBasics() {
    if (els.priceNoticeText) {
      els.priceNoticeText.textContent = SITE_CONFIG.priceNote;
    }
    if (els.currentYear) {
      els.currentYear.textContent = String(new Date().getFullYear());
    }

    // حالة الهيدر عند التمرير
    const onScroll = () => {
      if (window.scrollY > 14) {
        els.header.classList.add("is-scrolled");
      } else {
        els.header.classList.remove("is-scrolled");
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // قائمة الجوال
    if (els.mobileMenuBtn && els.mobileDrawer) {
      els.mobileMenuBtn.addEventListener("click", () => {
        const isOpen = els.mobileDrawer.classList.toggle("is-open");
        els.mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
      });
      els.mobileDrawer.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          els.mobileDrawer.classList.remove("is-open");
          els.mobileMenuBtn.setAttribute("aria-expanded", "false");
        });
      });
    }

    // نسخ رقم الاتصال
    if (els.copyPhoneBtn) {
      els.copyPhoneBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(SITE_CONFIG.phoneDisplay);
          showToast(`تم نسخ رقم الاتصال: ${SITE_CONFIG.phoneDisplay}`);
        } catch {
          showToast(`رقم الاتصال المباشر: ${SITE_CONFIG.phoneDisplay}`);
        }
      });
    }
  }

  // ------------------------------------------------------------------
  // 2. تبويبات الفلترة والكتالوج
  // ------------------------------------------------------------------
  function renderFilters() {
    els.filterTabs.innerHTML = CATEGORIES.map((cat) => {
      const count = cat.id === "all"
        ? PRODUCTS.length
        : PRODUCTS.filter((p) => p.category === cat.id).length;
      if (cat.id !== "all" && count === 0) return "";
      const active = state.category === cat.id ? "is-active" : "";
      return `<button type="button" role="tab" aria-selected="${state.category === cat.id}" class="filter-btn ${active}" data-cat="${cat.id}">${cat.label} (${count})</button>`;
    }).join("");

    els.filterTabs.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.cat;
        renderFilters();
        renderProducts();
      });
    });
  }

  function getFilteredProducts() {
    const query = state.search.trim().toLowerCase();
    let list = PRODUCTS.filter((item) => {
      const matchCat = state.category === "all" || item.category === state.category;
      const haystack = `${item.name} ${item.categoryLabel} ${item.seats} ${item.shortDesc} ${item.woodTone}`.toLowerCase();
      const matchQuery = !query || haystack.includes(query);
      return matchCat && matchQuery;
    });

    if (state.sort === "price-asc") {
      list = [...list].sort((a, b) => a.priceJod - b.priceJod);
    } else if (state.sort === "price-desc") {
      list = [...list].sort((a, b) => b.priceJod - a.priceJod);
    } else if (state.sort === "ready") {
      list = [...list].sort((a, b) => Number(b.readyStock) - Number(a.readyStock));
    }
    return list;
  }

  function renderProducts() {
    const items = getFilteredProducts();
    els.catalogCount.textContent = `عرض ${items.length} من أصل ${PRODUCTS.length} موديل متوفر`;

    if (items.length === 0) {
      els.productGrid.innerHTML = `
        <div class="empty-state">
          <p style="margin:0 0 12px;font-weight:700;color:var(--ink);">لم نجد موديلًا يطابق بحثك الحالي.</p>
          <button type="button" class="btn btn--outline btn--sm" id="resetFiltersBtn">عرض جميع الموديلات</button>
        </div>`;
      const resetBtn = document.getElementById("resetFiltersBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          state.category = "all";
          state.search = "";
          state.sort = "default";
          els.catalogSearch.value = "";
          els.catalogSort.value = "default";
          renderFilters();
          renderProducts();
        });
      }
      return;
    }

    els.productGrid.innerHTML = items.map((p) => {
      const waMsg = `مرحبًا تولين لأثاث الحدائق،\nأرغب بالسؤال عن وتأكيد سعر:\n• الموديل: ${p.name}\n• السعر الظاهر: ${formatPrice(p.priceJod)} ${SITE_CONFIG.currency} (مبدئي)\n• السعة: ${p.seats}\nهل هو متوفر الآن؟ وكم تكلفة التوصيل؟`;
      const readyLabel = p.readyStock
        ? `تجهيز ${SITE_CONFIG.readyDeliveryText}`
        : `تفصيل ${SITE_CONFIG.customDeliveryText}`;
      return `
        <article class="product-card" data-product-id="${p.id}">
          <div class="product-card__media" data-open-modal="${p.id}" role="button" tabindex="0" aria-label="عرض تفاصيل ${p.name}">
            <img src="${p.image}" alt="${p.name} — ${p.categoryLabel}" loading="lazy" width="400" height="300" />
            ${p.badge ? `<span class="product-badge">${p.badge}</span>` : ""}
            <span class="product-badge--ready">${readyLabel}</span>
          </div>
          <div class="product-card__body">
            <div class="product-card__meta">
              <span>${p.categoryLabel}</span>
              <span>${p.seats}</span>
            </div>
            <h3 class="product-card__title">${p.name}</h3>
            <p class="product-card__desc">${p.shortDesc}</p>
            <div class="product-card__price-row">
              <div class="price-wrap">
                <span class="price-amount tabular">${formatPrice(p.priceJod)}</span>
                <span class="price-currency">${SITE_CONFIG.currency}</span>
              </div>
              <span class="price-tag-note">سعر مبدئي</span>
            </div>
            <div class="product-card__actions">
              <a href="${buildWhatsAppUrl(waMsg)}" target="_blank" rel="noopener noreferrer" class="btn btn--wa btn--sm">
                اطلب عبر واتساب
              </a>
              <button type="button" class="btn btn--outline btn--sm" data-open-modal="${p.id}">
                التفاصيل
              </button>
            </div>
          </div>
        </article>`;
    }).join("");

    els.productGrid.querySelectorAll("[data-open-modal]").forEach((el) => {
      const open = () => openProductModal(el.dataset.openModal);
      el.addEventListener("click", open);
      if (el.getAttribute("role") === "button") {
        el.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
          }
        });
      }
    });
  }

  // ------------------------------------------------------------------
  // 3. نافذة تفاصيل الموديل
  // ------------------------------------------------------------------
  function openProductModal(id) {
    const p = PRODUCTS.find((item) => item.id === id);
    if (!p) return;

    els.modalImage.src = p.image;
    els.modalImage.alt = p.name;
    els.modalCat.textContent = p.categoryLabel;
    els.modalTitle.textContent = p.name;
    els.modalPrice.textContent = `${formatPrice(p.priceJod)} ${SITE_CONFIG.currency}`;
    els.modalDesc.textContent = p.fullDesc;

    const timing = p.readyStock
      ? `جاهز خلال ${SITE_CONFIG.readyDeliveryText}`
      : `تفصيل ${SITE_CONFIG.customDeliveryText} بالاتفاق`;

    els.modalSpecs.innerHTML = `
      <div class="spec-box"><span>السعة</span><strong>${p.seats}</strong></div>
      <div class="spec-box"><span>الخشب</span><strong>${p.woodTone}</strong></div>
      <div class="spec-box"><span>لون الوسائد</span><strong>${p.cushionColor}</strong></div>
      <div class="spec-box"><span>الضمان / المدة</span><strong>ضمان ${SITE_CONFIG.warrantyYears} سنوات · ${timing}</strong></div>
    `;

    els.modalComponents.innerHTML = p.components.map((c) => `<li>${c}</li>`).join("");

    const waMsg = `مرحبًا تولين لأثاث الحدائق،\nأرغب بطلب / تأكيد سعر:\n• الموديل: ${p.name}\n• السعر المبدئي الظاهر: ${formatPrice(p.priceJod)} ${SITE_CONFIG.currency}\n• السعة: ${p.seats}\nأرجو إرسال صور عينات اللون الفعلية وتكلفة التوصيل لمنطقتي.`;
    els.modalWaBtn.href = buildWhatsAppUrl(waMsg);

    els.modal.classList.add("is-open");
    els.modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    els.modalCloseBtn.focus();
  }

  function closeProductModal() {
    els.modal.classList.remove("is-open");
    els.modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function initModal() {
    els.modalCloseBtn.addEventListener("click", closeProductModal);
    els.modal.addEventListener("click", (e) => {
      if (e.target === els.modal) closeProductModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && els.modal.classList.contains("is-open")) {
        closeProductModal();
      }
    });
  }

  // ------------------------------------------------------------------
  // 4. الآراء والأسئلة الشائعة
  // ------------------------------------------------------------------
  function renderReviews() {
    els.reviewsGrid.innerHTML = REVIEWS.map((r) => `
      <article class="review-card reveal">
        <div>
          <div class="stars" style="margin-bottom:8px;font-size:0.9rem;" aria-hidden="true">★★★★★</div>
          <p class="review-card__text">«${r.text}»</p>
        </div>
        <div class="review-card__footer">
          <span class="review-card__name">${r.name}</span>
          <span class="review-card__meta">فيسبوك · ${r.date}</span>
        </div>
      </article>
    `).join("");
  }

  function renderFaqs() {
    els.faqList.innerHTML = FAQS.map((item, idx) => `
      <details class="faq-item" ${idx === 0 ? "open" : ""}>
        <summary>${item.q}</summary>
        <div class="faq-item__body">${item.a}</div>
      </details>
    `).join("");
  }

  // ------------------------------------------------------------------
  // 5. نموذج الطلب / التسعيرة السريعة لواتساب
  // ------------------------------------------------------------------
  function composeQuoteMessage() {
    const modelVal = els.qModel.value;
    const spaceVal = els.qSpace.value;
    const cityVal = els.qCity.value;
    const timingVal = els.qTiming.value;
    const notesVal = els.qNotes.value.trim();

    let msg = `مرحبًا تولين لأثاث الحدائق،\nأرغب بتأكيد السعر والتوفر عبر واتساب:\n`;
    msg += `• الموديل: ${modelVal}\n`;
    msg += `• المساحة: ${spaceVal}\n`;
    msg += `• المدينة: ${cityVal}\n`;
    msg += `• الموعد المفضّل: ${timingVal}`;
    if (notesVal) {
      msg += `\n• تفاصيل/ألوان إضافية: ${notesVal}`;
    }
    return msg;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function updateQuotePreview() {
    const text = escapeHtml(composeQuoteMessage()).replace(/\n/g, "<br />");
    els.quotePreview.innerHTML = `<strong>معاينة رسالة واتساب:</strong><br />${text}`;
  }

  function initQuoteForm() {
    els.qModel.innerHTML =
      PRODUCTS.map((p) => `<option value="${p.name} (حوالي ${formatPrice(p.priceJod)} د.أ)">${p.name} — ${formatPrice(p.priceJod)} ${SITE_CONFIG.currency}</option>`).join("") +
      `<option value="تفصيل موديل خاص / غير متأكد بعد">تفصيل خاص / ساعدوني باختيار الموديل</option>`;

    els.qCity.innerHTML = JORDAN_CITIES.map((city) => `<option value="${city}">${city}</option>`).join("");

    [els.qModel, els.qSpace, els.qCity, els.qTiming, els.qNotes].forEach((field) => {
      field.addEventListener("input", updateQuotePreview);
      field.addEventListener("change", updateQuotePreview);
    });
    updateQuotePreview();

    els.quoteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const url = buildWhatsAppUrl(composeQuoteMessage());
      window.open(url, "_blank", "noopener,noreferrer");
    });
  }

  // ------------------------------------------------------------------
  // 6. حركة ظهور هادئة عند التمرير
  // ------------------------------------------------------------------
  function initReveal() {
    const targets = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add("is-visible"));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    targets.forEach((t) => obs.observe(t));
  }

  // التشغيل
  initBasics();
  renderFilters();
  renderProducts();
  renderReviews();
  renderFaqs();
  initModal();
  initQuoteForm();
  initReveal();

  els.catalogSearch.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderProducts();
  });

  els.catalogSort.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderProducts();
  });
})();
