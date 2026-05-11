/**
 * Halaman statis: satu entry point untuk perilaku klien (nomor staf, tab SOP,
 * animasi ringan). Tidak ada modul bundler—jaga file ini mandiri agar mudah
 * di-deploy sebagai HTML statis.
 */
(function () {
  const CONTACT_CONSENT_ATTRIBUTE = "data-contact-consent";
  const STAFF_PHONE_ATTRIBUTE = "data-staff-phone";
  /** Durasi count-up hero; step di bawah diselaraskan dengan ~60fps (~16ms). */
  const COUNT_ANIMATION_DURATION_MS = 800;

  // --- Nomor & WhatsApp -----------------------------------------------------
  // Satu sumber (`data-staff-phone` per kartu): mengurangi salah sync antara
  // teks yang tampil dan link wa.me ketika nomor diganti.

  function normalizePhoneNumber(rawPhoneNumber) {
    const digitsOnly = String(rawPhoneNumber || "").replace(/\D/g, "");
    if (!digitsOnly) return "";
    if (digitsOnly.startsWith("62")) return digitsOnly;
    if (digitsOnly.startsWith("0")) return `62${digitsOnly.slice(1)}`;
    return `62${digitsOnly}`;
  }

  function formatPhoneForDisplay(rawPhoneNumber) {
    const normalizedPhoneNumber = normalizePhoneNumber(rawPhoneNumber);
    if (!normalizedPhoneNumber) return "-";

    const localPhoneNumber = normalizedPhoneNumber.slice(2);
    const partOne = localPhoneNumber.slice(0, 3);
    const partTwo = localPhoneNumber.slice(3, 7);
    const partThree = localPhoneNumber.slice(7);

    return `+62 ${partOne}${partTwo ? `-${partTwo}` : ""}${partThree ? `-${partThree}` : ""}`;
  }

  function applyStaffPhoneBindings() {
    const staffCards = document.querySelectorAll(`.staff-card[${STAFF_PHONE_ATTRIBUTE}]`);
    staffCards.forEach((cardElement) => {
      const rawPhoneNumber = cardElement.getAttribute(STAFF_PHONE_ATTRIBUTE);
      const normalizedPhoneNumber = normalizePhoneNumber(rawPhoneNumber);
      const formattedPhoneNumber = formatPhoneForDisplay(rawPhoneNumber);
      // wa.me mengharapkan kode negara tanpa + ; normalisasi ke 62 memastikan link valid.
      const whatsappUrl = normalizedPhoneNumber ? `https://wa.me/${normalizedPhoneNumber}` : "#";

      cardElement.querySelectorAll(".phone-display").forEach((phoneElement) => {
        phoneElement.textContent = formattedPhoneNumber;
      });

      cardElement.querySelectorAll(".btn-staff-wa").forEach((whatsappButton) => {
        whatsappButton.href = whatsappUrl;
      });
    });
  }

  function shouldHideAllStaffContacts() {
    const staffCards = document.querySelectorAll(`.staff-card[${CONTACT_CONSENT_ATTRIBUTE}]`);
    return Array.from(staffCards).some(
      (cardElement) => cardElement.getAttribute(CONTACT_CONSENT_ATTRIBUTE) === "false"
    );
  }

  function applyContactVisibilityPolicy() {
    if (!shouldHideAllStaffContacts()) return;

    // Kebijakan produk (SRS/lampiran rapat): bila salah satu staf menolak
    // publikasi kontak, semua blok kontak disembunyikan agar konsisten.
    document.querySelectorAll(".staff-contact-item, .staff-contact-actions").forEach((contactElement) => {
      contactElement.classList.add("is-hidden");
    });
  }

  // --- Tab SOP --------------------------------------------------------------
  // Mengandalkan kelas `.active` di HTML/CSS; JS hanya sinkron tombol ↔ panel.

  function activateSopTab(tabKey) {
    const targetPanelId = `tab-${tabKey}`;

    document.querySelectorAll(".tab-btn").forEach((tabButton) => {
      const isActiveTab = tabButton.dataset.tab === tabKey;
      tabButton.classList.toggle("active", isActiveTab);
    });

    document.querySelectorAll(".tab-panel").forEach((tabPanel) => {
      const isActivePanel = tabPanel.id === targetPanelId;
      tabPanel.classList.toggle("active", isActivePanel);
    });
  }

  function bindSopTabEvents() {
    document.querySelectorAll(".tab-btn").forEach((tabButton) => {
      tabButton.addEventListener("click", () => {
        const targetTabKey = tabButton.dataset.tab;
        if (!targetTabKey) return;
        activateSopTab(targetTabKey);
      });
    });
  }

  // --- Animasi --------------------------------------------------------------

  function initScrollReveal() {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("visible");
          // Berhenti observe setelah sekali terlihat: mengurangi kerja observer di scroll panjang.
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll(".reveal").forEach((revealElement) => {
      revealObserver.observe(revealElement);
    });
  }

  function animateCount(targetElement, targetValue) {
    if (!targetElement) return;

    const stepValue = targetValue / (COUNT_ANIMATION_DURATION_MS / 16);
    let currentValue = 0;

    const timerId = setInterval(() => {
      currentValue += stepValue;
      if (currentValue >= targetValue) {
        currentValue = targetValue;
        clearInterval(timerId);
      }
      targetElement.textContent = Math.floor(currentValue).toString();
    }, 16);
  }

  function initHeroStatsCounter() {
    const totalStaffCards = document.querySelectorAll(".staff-card").length;
    const totalSopTabs = document.querySelectorAll(".tab-btn").length;
    const staffCounter = document.getElementById("stat-staf");
    const sopCounter = document.getElementById("stat-sop");

    // Menunggu `load`: font/layout hero sudah stabil sebelum angka di-animate.
    window.addEventListener("load", () => {
      animateCount(staffCounter, totalStaffCards);
      animateCount(sopCounter, totalSopTabs);
    });
  }

  function initPage() {
    applyStaffPhoneBindings();
    applyContactVisibilityPolicy();
    bindSopTabEvents();
    initScrollReveal();
    initHeroStatsCounter();
  }

  initPage();
})();
