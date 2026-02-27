/**
 * Smart Citizen — site → Telegram bot helper
 * Полный рабочий main.js
 *
 * ВАЖНО: username бота (без @)
 * Ваш бот: @aqyldy_qala_bot
 */
const BOT_USERNAME = "aqyldy_qala_bot";
const START_PARAM = "from_site";

const BOT_LINK = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(START_PARAM)}`;

// Если вдруг username не заменили
const SAFE_BOT_LINK = BOT_USERNAME === "YOUR_BOT_USERNAME" ? "https://t.me/" : BOT_LINK;

// ----------------- helpers -----------------
function el(id) { return document.getElementById(id); }

function isMobileLike() {
  return matchMedia("(pointer:coarse)").matches;
}

// безопасно открыть ссылку (меньше блокировок)
function openLink(url) {
  // лучше location.href (особенно на мобилках), чем window.open
  window.location.href = url;
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  // fallback: старый способ
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

// ----------------- bind common bot links -----------------
function bindBotLinks() {
  const ids = ["openBotTop","openBotHero","openBotCta","openBotFooter","openBotMobile","openBotMap"];
  ids.forEach((id) => {
    const a = el(id);
    if (a) a.setAttribute("href", SAFE_BOT_LINK);
  });

  const botLinkText = el("botLinkText");
  if (botLinkText) botLinkText.textContent = SAFE_BOT_LINK;
}

// ----------------- FAQ -----------------
function initFAQ() {
  const faqItems = document.querySelectorAll(".faqItem");
  faqItems.forEach((item) => {
    const btn = item.querySelector(".faqBtn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const isOpen = item.classList.contains("open");
      faqItems.forEach((i) => i.classList.remove("open"));
      if (!isOpen) item.classList.add("open");
    });
  });
}

// ----------------- mobile menu -----------------
function initMobileMenu() {
  const burger = el("burger");
  const menu = el("mobileMenu");
  if (!burger || !menu) return;

  burger.addEventListener("click", () => menu.classList.toggle("open"));
  menu.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => menu.classList.remove("open"))
  );
}

// ----------------- smooth scroll -----------------
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const href = a.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

// ----------------- QR (real image) -----------------
function renderQR() {
  const qrBox = el("qrBox");
  if (!qrBox) return;

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(SAFE_BOT_LINK)}`;

  const img = new Image();
  img.alt = "QR";
  img.style.cssText = "width:140px;height:140px;border-radius:16px";
  img.onload = () => { qrBox.innerHTML = ""; qrBox.appendChild(img); };
  img.onerror = () => { qrBox.innerHTML = `QR недоступен<br><span class="qrSub">Скопируйте ссылку ниже</span>`; };
  img.src = qrUrl;
}

// ----------------- state -----------------
const state = {
  category: "Освещение",
  city: "Петропавловск",
  desc: "",
  lat: null,
  lng: null,
  photoFile: null,
};

function syncOutput() {
  const outCategory = el("outCategory");
  const outCity = el("outCity");
  const outCoords = el("outCoords");

  if (outCategory) outCategory.textContent = state.category || "—";
  if (outCity) outCity.textContent = state.city || "—";

  if (outCoords) {
    if (state.lat != null && state.lng != null) {
      outCoords.textContent = `${state.lat.toFixed(6)}, ${state.lng.toFixed(6)}`;
    } else {
      outCoords.textContent = "—";
    }
  }

  const latInput = el("latInput");
  const lngInput = el("lngInput");
  if (latInput) latInput.value = state.lat != null ? state.lat.toFixed(6) : "";
  if (lngInput) lngInput.value = state.lng != null ? state.lng.toFixed(6) : "";
}

function buildDraftText() {
  const coordsText =
    state.lat != null && state.lng != null
      ? `${state.lat.toFixed(6)}, ${state.lng.toFixed(6)}`
      : "точка не выбрана";

  const osmLink =
    state.lat != null && state.lng != null
      ? `https://www.openstreetmap.org/?mlat=${state.lat.toFixed(6)}&mlon=${state.lng.toFixed(6)}#map=18/${state.lat.toFixed(6)}/${state.lng.toFixed(6)}`
      : "—";

  return `🟦 Aqyldy Qala — обращение
Категория: ${state.category || "—"}
Город/район: ${state.city || "—"}
Координаты: ${coordsText}
Карта: ${osmLink}

Описание:
${state.desc || "—"}

📌 Дальше:
1) Прикрепите фото (если есть)
2) Отправьте геолокацию точкой в Telegram`;
}

/**
 * Открытие Telegram “как максимально похоже на отправку”
 * 1) копируем текст
 * 2) пытаемся открыть бота с подставленным text=
 * 3) fallback: share/url
 */
async function goToTelegramWithDraft(draftText) {
  // 1) копируем (надежный шаг)
  const copied = await copyToClipboard(draftText);

  // 2) пробуем deep link (часто работает на мобилках)
  // В некоторых клиентах Telegram text= игнорируется — это нормально.
  const deepLink =
    `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(START_PARAM)}&text=${encodeURIComponent(draftText)}`;

  // 3) fallback share-url (если deepLink не подставит текст)
  const shareUrl =
    `https://t.me/share/url?url=${encodeURIComponent(SAFE_BOT_LINK)}&text=${encodeURIComponent(draftText)}`;

  if (isMobileLike()) {
    // На мобилке лучше сразу deepLink, он ведёт прямо в чат с ботом
    openLink(deepLink);

    // Если пользователь вернулся назад/не сработало — пусть будет запасной вариант:
    // (Не делаем setTimeout с window.open, чтобы не ловить блокировки)
    // Можно показать подсказку:
    if (copied) {
      // минимально
      // alert("Текст скопирован. Если он не подставился в Telegram — вставьте вручную и отправьте.");
    }
    return;
  }

  // Десктоп:
  // 1) открываем shareUrl в новой вкладке (иногда телеграм-веб)
  // 2) и сразу открываем бота (одна вкладка)
  // Но две вкладки могут блокироваться. Поэтому делаем один переход:
  // открываем бота (надежнее), а текст уже в буфере.
  if (copied) {
    alert("Текст обращения скопирован. Сейчас открою бота — вставьте (Ctrl+V) и отправьте.");
  } else {
    alert("Сейчас открою бота. Если текст не вставился — скопируйте его с сайта и отправьте.");
  }
  openLink(SAFE_BOT_LINK);

  // Если прям хочешь оставлять shareUrl — можешь вместо SAFE_BOT_LINK открыть shareUrl:
  // openLink(shareUrl);
}

// ----------------- demo form -----------------
function initDemoForm() {
  const categorySelect = el("categorySelect");
  const cityInput = el("cityInput");
  const descInput = el("descInput");
  const photoInput = el("photoInput");
  const photoPreview = el("photoPreview");
  const resetBtn = el("resetDraft");
  const openWithDraft = el("openBotWithDraft");
  const useMyLocationBtn = el("useMyLocation");

  if (categorySelect) {
    categorySelect.addEventListener("change", () => {
      state.category = categorySelect.value;
      syncOutput();
    });
  }

  if (cityInput) {
    cityInput.addEventListener("input", () => {
      state.city = cityInput.value.trim();
      syncOutput();
    });
  }

  if (descInput) {
    descInput.addEventListener("input", () => {
      state.desc = descInput.value.trim();
    });
  }

  if (photoInput && photoPreview) {
    photoInput.addEventListener("change", () => {
      const file = photoInput.files && photoInput.files[0];
      state.photoFile = file || null;

      if (!file) {
        photoPreview.innerHTML =
          `<div class="photoPlaceholder">Нажмите или перетащите фото<br><span class="photoSub">JPG / PNG</span></div>`;
        return;
      }

      const url = URL.createObjectURL(file);
      photoPreview.innerHTML = `<img src="${url}" alt="Фото проблемы">`;
    });

    // drag & drop (Safari-friendly)
    const drop = photoPreview.closest(".photoDrop");
    if (drop) {
      drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.style.opacity = "0.9"; });
      drop.addEventListener("dragleave", () => { drop.style.opacity = "1"; });
      drop.addEventListener("drop", (e) => {
        e.preventDefault();
        drop.style.opacity = "1";

        const file = e.dataTransfer.files && e.dataTransfer.files[0];
        if (!file) return;

        const dt = new DataTransfer();
        dt.items.add(file);
        photoInput.files = dt.files;
        photoInput.dispatchEvent(new Event("change"));
      });
    }
  }

  if (useMyLocationBtn) {
    useMyLocationBtn.addEventListener("click", () => {
      if (!navigator.geolocation) {
        alert("Геолокация не поддерживается в вашем браузере.");
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setPoint(latitude, longitude, true);
        },
        () => alert("Не удалось получить местоположение. Разрешите доступ к геолокации.")
      );
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      state.category = "Освещение";
      state.city = "Петропавловск";
      state.desc = "";
      state.lat = null;
      state.lng = null;
      state.photoFile = null;

      if (categorySelect) categorySelect.value = state.category;
      if (cityInput) cityInput.value = state.city;
      if (descInput) descInput.value = "";
      if (photoInput) photoInput.value = "";
      if (photoPreview) photoPreview.innerHTML =
        `<div class="photoPlaceholder">Нажмите или перетащите фото<br><span class="photoSub">JPG / PNG</span></div>`;

      // reset marker
      if (marker && map) {
        map.removeLayer(marker);
        marker = null;
      }

      syncOutput();
    });
  }

  if (openWithDraft) {
    openWithDraft.addEventListener("click", async (e) => {
      e.preventDefault();

      const draftText = buildDraftText();
      await goToTelegramWithDraft(draftText);
    });
  }

  syncOutput();
}

// ----------------- Leaflet map -----------------
let map = null;
let marker = null;

function setPoint(lat, lng, pan = false) {
  state.lat = lat;
  state.lng = lng;
  syncOutput();

  if (!map) return;

  if (!marker) {
    marker = L.marker([lat, lng], { draggable: true }).addTo(map);
    marker.on("dragend", () => {
      const p = marker.getLatLng();
      state.lat = p.lat;
      state.lng = p.lng;
      syncOutput();
    });
  } else {
    marker.setLatLng([lat, lng]);
  }

  if (pan) map.setView([lat, lng], Math.max(map.getZoom(), 15));
}

function initLeafletMap() {
  const mapEl = el("leafletMap");
  if (!mapEl || typeof L === "undefined") return;

  // default: Petropavl
  const startLat = 54.8726;
  const startLng = 69.1430;

  const mobile = isMobileLike();
  map = L.map("leafletMap", { scrollWheelZoom: !mobile }).setView([startLat, startLng], 12);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
  }).addTo(map);

  map.on("click", (e) => {
    setPoint(e.latlng.lat, e.latlng.lng, false);
  });
}

// ----------------- init -----------------
const yearEl = el("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

bindBotLinks();
initFAQ();
initMobileMenu();
renderQR();
initSmoothScroll();
initDemoForm();
window.addEventListener("load", initLeafletMap);