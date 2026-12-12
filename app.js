// js/app.js
const STORAGE_KEY = `wedding_rsvps_${WEDDING_CONFIG.coupleNames
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "_")}`;

const state = {
  rsvps: loadRsvps(),
  isAudioPlaying: false
};

document.addEventListener("DOMContentLoaded", () => {
  hydrateInvitationContent();
  startCountdown();
  bindEnvelopeAndAudio();
  bindRsvpForm();
  renderDashboard();
});

function loadRsvps() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRsvps() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.rsvps));
}

function hydrateInvitationContent() {
  document.title = `${WEDDING_CONFIG.coupleNames} — Digital Wedding Invitation`;

  // Cover & Hero Portraits
  const bgPhoto = document.getElementById("gateBgPhoto");
  if (bgPhoto && WEDDING_CONFIG.coverPhoto) {
    bgPhoto.style.backgroundImage = `url('${WEDDING_CONFIG.coverPhoto}')`;
  }

  ["gatePortraitImg", "heroPortraitImg"].forEach((id) => {
    const img = document.getElementById(id);
    if (img && WEDDING_CONFIG.coverPhoto) {
      img.src = WEDDING_CONFIG.coverPhoto;
    }
  });

  // Text fields
  document.getElementById("gateCoupleNames").textContent = WEDDING_CONFIG.coupleNames;
  document.getElementById("gateDate").textContent = WEDDING_CONFIG.displayDate;
  document.getElementById("letterNames").textContent = WEDDING_CONFIG.coupleNames;
  document.getElementById("sealMonogram").textContent = WEDDING_CONFIG.monogram;

  document.getElementById("heroCoupleNames").textContent = WEDDING_CONFIG.coupleNames;
  document.getElementById("heroTagline").textContent = WEDDING_CONFIG.tagline;
  document.getElementById("heroDate").textContent = WEDDING_CONFIG.displayDate;
  document.getElementById("passCoupleTitle").textContent = WEDDING_CONFIG.coupleNames;

  // Audio source
  const audioEl = document.getElementById("weddingAudio");
  if (audioEl && WEDDING_CONFIG.audioTrack) {
    audioEl.src = WEDDING_CONFIG.audioTrack;
    audioEl.volume = 0;
  }

  // Love Story Cards
  const storyContainer = document.getElementById("storyTimeline");
  storyContainer.innerHTML = WEDDING_CONFIG.story
    .map(
      (item) => `
      <article class="story-card">
        <span class="story-year">${escapeHtml(item.year)}</span>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.description)}</p>
      </article>
    `
    )
    .join("");

  // Ceremony & Reception Cards
  const venuesContainer = document.getElementById("venuesGrid");
  const venueList = [WEDDING_CONFIG.ceremony, WEDDING_CONFIG.reception];
  venuesContainer.innerHTML = venueList
    .map(
      (v) => `
      <article class="venue-card">
        <h3>${escapeHtml(v.title)}</h3>
        <p class="venue-time">${escapeHtml(v.venue)} • ${escapeHtml(v.time)}</p>
        <p class="venue-address">${escapeHtml(v.address)}</p>
        <a class="btn-outline-blue" href="${encodeURI(v.mapUrl)}" target="_blank" rel="noopener noreferrer">
          Open in Google Maps
        </a>
      </article>
    `
    )
    .join("");

  // Dress Code Swatches
  const swatchesRow = document.getElementById("swatchesRow");
  swatchesRow.innerHTML = WEDDING_CONFIG.dressCode
    .map(
      (swatch) => `
      <div class="swatch-item">
        <span class="swatch-dot" style="background:${swatch.hex};"></span>
        <span>${escapeHtml(swatch.name)}</span>
      </div>
    `
    )
    .join("");
}

function startCountdown() {
  const targetTime = new Date(WEDDING_CONFIG.weddingDateISO).getTime();

  function tick() {
    const now = Date.now();
    const diff = Math.max(0, targetTime - now);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    document.getElementById("cdDays").textContent = String(days).padStart(2, "0");
    document.getElementById("cdHours").textContent = String(hours).padStart(2, "0");
    document.getElementById("cdMinutes").textContent = String(minutes).padStart(2, "0");
    document.getElementById("cdSeconds").textContent = String(seconds).padStart(2, "0");
  }

  tick();
  setInterval(tick, 1000);
}

function bindEnvelopeAndAudio() {
  const wrapper = document.getElementById("envelopeWrapper");
  const gate = document.getElementById("envelopeGate");
  const main = document.getElementById("mainInvitation");
  const musicBtn = document.getElementById("musicToggleBtn");
  const audioEl = document.getElementById("weddingAudio");

  let opened = false;

  async function openInvitation() {
    if (opened) return;
    opened = true;

    wrapper.classList.add("open");
    await fadeInAudio(audioEl);

    setTimeout(() => {
      gate.classList.add("opening");
      main.classList.remove("hidden");
      musicBtn.classList.remove("hidden");
    }, 650);

    setTimeout(() => {
      gate.classList.add("hidden");
    }, 1450);
  }

  wrapper.addEventListener("click", openInvitation);
  wrapper.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openInvitation();
    }
  });

  musicBtn.addEventListener("click", async () => {
    if (!audioEl) return;
    if (state.isAudioPlaying) {
      audioEl.pause();
      state.isAudioPlaying = false;
      updateMusicPill(false);
    } else {
      await fadeInAudio(audioEl);
    }
  });
}

async function fadeInAudio(audioEl) {
  if (!audioEl || !WEDDING_CONFIG.audioTrack) {
    updateMusicPill(false);
    return;
  }

  try {
    if (audioEl.currentTime === 0 && WEDDING_CONFIG.audioStartSeconds > 0) {
      audioEl.currentTime = WEDDING_CONFIG.audioStartSeconds;
    }
    audioEl.volume = 0;
    await audioEl.play();
    state.isAudioPlaying = true;
    updateMusicPill(true);

    const maxVol = WEDDING_CONFIG.targetVolume ?? 0.7;
    const duration = WEDDING_CONFIG.fadeInDurationMs ?? 2000;
    const steps = 20;
    const stepTime = duration / steps;
    const volStep = maxVol / steps;

    let currentStep = 0;
    const timer = setInterval(() => {
      currentStep += 1;
      audioEl.volume = Math.min(maxVol, currentStep * volStep);
      if (currentStep >= steps || !state.isAudioPlaying) {
        clearInterval(timer);
      }
    }, stepTime);
  } catch {
    // Autoplay blocked or missing local mp3—keep invitation & UI usable
    state.isAudioPlaying = false;
    updateMusicPill(false);
  }
}

function updateMusicPill(playing) {
  const pill = document.getElementById("musicToggleBtn");
  const label = document.getElementById("musicLabel");
  if (playing) {
    pill.classList.remove("paused");
    label.textContent = "Playing Our Song";
  } else {
    pill.classList.add("paused");
    label.textContent = "Play Love Song";
  }
}

function bindRsvpForm() {
  const form = document.getElementById("rsvpForm");
  const partnerGroup = document.getElementById("partnerFieldGroup");
  const partnerInput = document.getElementById("partnerName");
  const dietaryGroup = document.getElementById("dietaryFieldGroup");
  const passCard = document.getElementById("vipPassCard");
  const resetBtn = document.getElementById("resetRsvpBtn");

  form.querySelectorAll('input[name="attendance"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const mode = radio.value;
      const isCouple = mode === "couple";
      const isDecline = mode === "decline";

      partnerGroup.classList.toggle("hidden", !isCouple);
      partnerInput.required = isCouple;
      if (!isCouple) partnerInput.value = "";

      dietaryGroup.classList.toggle("hidden", isDecline);
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const guestName = document.getElementById("guestName").value.trim();
    const contact = document.getElementById("guestContact").value.trim();
    const mode = form.querySelector('input[name="attendance"]:checked').value;
    const partnerName = partnerInput.value.trim();
    const dietary = document.getElementById("dietaryNotes").value.trim();

    if (!guestName) return;
    if (mode === "couple" && !partnerName) {
      partnerInput.focus();
      return;
    }

    const isAttending = mode !== "decline";
    const partySize = isAttending ? (mode === "couple" ? 2 : 1) : 0;
    const tableNumber = isAttending ? assignTableNumber(partySize) : null;
    const passCode = isAttending ? generatePassCode(tableNumber) : "DECLINED";

    const record = {
      id: Date.now(),
      guestName,
      contact,
      isAttending,
      partySize,
      partnerName: mode === "couple" ? partnerName : "",
      dietary: isAttending ? dietary || "None" : "—",
      tableNumber,
      passCode
    };

    state.rsvps.push(record);
    saveRsvps();
    renderDashboard();

    if (isAttending) {
      const displayGuests =
        mode === "couple" ? `${guestName} & ${partnerName}` : guestName;
      document.getElementById("passGuestNames").textContent = displayGuests;
      document.getElementById("passPartyType").textContent =
        mode === "couple" ? "Couple (+1) • 2 Seats" : "Individual Guest • 1 Seat";
      document.getElementById("passTableNumber").textContent = String(
        tableNumber
      ).padStart(2, "0");
      document.getElementById("passCodeDisplay").textContent = passCode;

      form.classList.add("hidden");
      passCard.classList.remove("hidden");
      passCard.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      alert(`Thank you, ${guestName}. We have recorded your response and will miss you on our special day.`);
      form.reset();
      partnerGroup.classList.add("hidden");
      dietaryGroup.classList.remove("hidden");
    }
  });

  resetBtn.addEventListener("click", () => {
    passCard.classList.add("hidden");
    form.reset();
    partnerGroup.classList.add("hidden");
    dietaryGroup.classList.remove("hidden");
    form.classList.remove("hidden");
  });
}

function assignTableNumber(seatsNeeded) {
  const capacity = WEDDING_CONFIG.seatsPerTable || 10;
  const seatMap = new Map();

  state.rsvps
    .filter((r) => r.isAttending && r.tableNumber != null)
    .forEach((r) => {
      const current = seatMap.get(r.tableNumber) || 0;
      seatMap.set(r.tableNumber, current + r.partySize);
    });

  let table = 1;
  while (true) {
    const occupied = seatMap.get(table) || 0;
    if (occupied + seatsNeeded <= capacity) {
      return table;
    }
    table += 1;
  }
}

function generatePassCode(tableNumber) {
  const cleanMono = WEDDING_CONFIG.monogram.replace(/[^a-zA-Z]/g, "").toUpperCase() || "WED";
  const rand = Math.floor(100 + Math.random() * 900);
  return `${cleanMono}-T${String(tableNumber).padStart(2, "0")}-${rand}`;
}

function renderDashboard() {
  const attending = state.rsvps.filter((r) => r.isAttending);
  const totalSeats = attending.reduce((sum, r) => sum + r.partySize, 0);
  const activeTables = new Set(attending.map((r) => r.tableNumber)).size;

  document.getElementById("statSeats").textContent = totalSeats;
  document.getElementById("statTables").textContent = activeTables;

  const tbody = document.getElementById("guestListBody");
  if (attending.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="color:#94a3b8;text-align:center;">
          No confirmed guests yet—submit the RSVP form above to test live table assignment.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = attending
    .sort((a, b) => (a.tableNumber || 999) - (b.tableNumber || 999))
    .map((r) => {
      const names = r.partnerName ? `${r.guestName} & ${r.partnerName}` : r.guestName;
      const partyLabel = r.partySize === 2 ? "Couple (+1)" : "Solo (1)";
      return `
        <tr>
          <td>${escapeHtml(names)}</td>
          <td>${partyLabel}</td>
          <td><strong>Table ${String(r.tableNumber).padStart(2, "0")}</strong></td>
          <td><code>${escapeHtml(r.passCode)}</code></td>
          <td>${escapeHtml(r.dietary)}</td>
        </tr>
      `;
    })
    .join("");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}