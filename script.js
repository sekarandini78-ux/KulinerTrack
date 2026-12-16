// KulinerTrack — Interactive Logic
function formatRp(num) {
  if (num === null || num === undefined || isNaN(num)) return "-";
  return "Rp " + Math.round(num).toLocaleString("id-ID");
}

function formatCompactRp(num) {
  if (num === null || num === undefined || isNaN(num)) return "-";
  return Math.round(num / 1000) + "rb";
}

const allProvinces = [...new Set(DATASET_PANGAN.map(d => d.p))];
const allCommodities = [...new Set(DATASET_PANGAN.map(d => d.k))];
const orderedMonths = [
  { ym: "2026-01", label: "Jan" },
  { ym: "2026-02", label: "Feb" },
  { ym: "2026-03", label: "Mar" },
  { ym: "2026-04", label: "Apr" },
  { ym: "2026-05", label: "Mei" },
  { ym: "2026-06", label: "Jun" },
  { ym: "2026-07", label: "Jul" },
  { ym: "2026-08", label: "Agu" },
  { ym: "2026-09", label: "Sep" },
  { ym: "2026-10", label: "Okt" },
  { ym: "2026-11", label: "Nov" },
  { ym: "2026-12", label: "Des" }
];

const TIPS_BY_COMMODITY = {
  "Cabai Merah Keriting": "Cabai merah melonjak paling tajam di akhir tahun. Kunci stok cabai kering/bubuk atau pasta cabai beku 1–2 bulan sebelum puncak harga, dan tawarkan paket bundling minuman agar margin tetap aman.",
  "Bawang Merah": "Bawang merah cenderung memuncak di pertengahan tahun (sekitar Mei–Juli). Siapkan stok bawang goreng kemasan atau kupas-beku saat harga turun di awal atau akhir tahun.",
  "Bawang Putih": "Bawang putih relatif lebih terkendali dibanding cabai, namun tetap naik di pertengahan tahun. Pembelian grosir per karung saat bulan hijau bisa menghemat biaya bumbu dasar.",
  "Telur Ayam Ras": "Harga telur sering naik menjelang hari raya & kuartal kedua. Untuk usaha katering/warteg, kunci harga lewat langganan peternak langsung daripada belanja harian eceran.",
  "Minyak Goreng": "Minyak goreng mengalami kenaikan perlahan dari awal hingga akhir tahun. Gunakan teknik penyaringan minyak berkala dan cek ulang HPP gorengan tiap 3 bulan.",
  "Gula Pasir": "Gula pasir termasuk bahan paling stabil sepanjang 2026 (+8%). Kedai minuman bisa memanfaatkan stabilitas gula untuk promo paket bundling saat bahan makanan utama sedang mahal.",
  "Beras Medium": "Beras medium bergerak sangat stabil (+5% setahun), tetapi menjadi komponen modal terbesar harian. Bekerja sama dengan pemasok penggilingan lokal menjaga pasokan tetap konsisten."
};

const selectProvinsi = document.getElementById("selectProvinsi");
const selectKomoditas = document.getElementById("selectKomoditas");
const selectRankMode = document.getElementById("selectRankMode");

allProvinces.forEach(p => {
  const opt = document.createElement("option");
  opt.value = p;
  opt.textContent = p === "Semua Provinsi" ? "Semua Provinsi (Rata-Rata Nasional)" : p;
  selectProvinsi.appendChild(opt);
});

allCommodities.forEach(k => {
  const opt = document.createElement("option");
  opt.value = k;
  opt.textContent = k;
  if (k === "Cabai Merah Keriting") opt.selected = true;
  selectKomoditas.appendChild(opt);
});

let trendChartInstance = null;
let volatilityChartInstance = null;
let provinceChartInstance = null;

function getStats(prov, kom) {
  const rows = DATASET_PANGAN.filter(d => d.p === prov && d.k === kom && d.h !== null);
  if (rows.length === 0) return { avg: 0, min: 0, minB: "-", max: 0, maxB: "-", spread: 0 };
  let sum = 0;
  let minRow = rows[0];
  let maxRow = rows[0];
  rows.forEach(r => {
    sum += r.h;
    if (r.h < minRow.h) minRow = r;
    if (r.h > maxRow.h) maxRow = r;
  });
  const avg = sum / rows.length;
  const spread = ((maxRow.h - minRow.h) / minRow.h) * 100;
  return {
    avg,
    min: minRow.h,
    minB: minRow.b,
    max: maxRow.h,
    maxB: maxRow.b,
    spread
  };
}

function renderSmartCalendar(prov, kom, stats) {
  document.getElementById("calTitle").textContent = `${kom} — ${prov}`;
  const strip = document.getElementById("monthStrip");
  strip.innerHTML = "";

  const range = stats.max - stats.min;

  orderedMonths.forEach(m => {
    const found = DATASET_PANGAN.find(d => d.p === prov && d.k === kom && d.ym === m.ym);
    const val = found ? found.h : null;

    let cls = "is-null";
    let statusText = "Kosong";

    if (val !== null && range > 0) {
      const ratio = (val - stats.min) / range;
      if (ratio <= 0.33) {
        cls = "is-low";
        statusText = "Nyetok";
      } else if (ratio >= 0.68) {
        cls = "is-high";
        statusText = "Mahal";
      } else {
        cls = "is-mid";
        statusText = "Normal";
      }
    } else if (val !== null) {
      cls = "is-low";
      statusText = "Stabil";
    }

    const tile = document.createElement("div");
    tile.className = `m-tile ${cls}`;
    tile.title = val !== null ? `${m.label} 2026: ${formatRp(val)}` : `${m.label} 2026: Data tidak tersedia`;
    tile.innerHTML = `
      <span class="m-name">${m.label}</span>
      <span class="m-price">${formatCompactRp(val)}</span>
      <span class="m-tag">${statusText}</span>
    `;
    strip.appendChild(tile);
  });
}

function syncQuickChips(prov) {
  document.querySelectorAll(".chip-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.prov === prov);
  });
}

function syncPresetButtons(kom) {
  document.querySelectorAll(".preset-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.kom === kom);
  });
}

function updateDashboard() {
  const prov = selectProvinsi.value;
  const kom = selectKomoditas.value;
  const rankMode = selectRankMode.value;

  syncQuickChips(prov);
  syncPresetButtons(kom);

  // 1. Update 4 KPI Cards
  const stats = getStats(prov, kom);
  document.getElementById("kpiAvg").textContent = formatRp(stats.avg);
  document.getElementById("kpiAvgSub").textContent = `${kom} • ${prov}`;
  document.getElementById("kpiMin").textContent = formatRp(stats.min);
  document.getElementById("kpiMinMonth").textContent = `Termurah pada ${stats.minB}`;
  document.getElementById("kpiMax").textContent = formatRp(stats.max);
  document.getElementById("kpiMaxMonth").textContent = `Tertinggi pada ${stats.maxB}`;
  document.getElementById("kpiSpread").textContent = `+${stats.spread.toFixed(1)}%`;

  const badgeEl = document.getElementById("kpiRiskBadge");
  if (stats.spread >= 40) {
    badgeEl.textContent = "Lonjakan Ekstrem • Wajib Stok";
    badgeEl.style.background = "#fdf0ed";
    badgeEl.style.color = "#d95338";
  } else if (stats.spread >= 15) {
    badgeEl.textContent = "Naik-Turun Musiman";
    badgeEl.style.background = "#fef5eb";
    badgeEl.style.color = "#d47e24";
  } else {
    badgeEl.textContent = "Relatif Stabil";
    badgeEl.style.background = "#e9f5f2";
    badgeEl.style.color = "#247a68";
  }

  // 2. Render Kalender Belanja Pintar 12 Bulan
  renderSmartCalendar(prov, kom, stats);

  // 3. Grafik 1: Tren Bulanan
  const provSeries = orderedMonths.map(m => {
    const found = DATASET_PANGAN.find(d => d.p === prov && d.k === kom && d.ym === m.ym);
    return found ? found.h : null;
  });
  const natSeries = orderedMonths.map(m => {
    const found = DATASET_PANGAN.find(d => d.p === "Semua Provinsi" && d.k === kom && d.ym === m.ym);
    return found ? found.h : null;
  });

  if (trendChartInstance) trendChartInstance.destroy();
  const datasetsTrend = [
    {
      label: `${kom} (${prov})`,
      data: provSeries,
      borderColor: "#d95338",
      backgroundColor: "rgba(217, 83, 56, 0.12)",
      borderWidth: 3,
      pointRadius: 4,
      pointHoverRadius: 6,
      tension: 0.3,
      fill: true,
      spanGaps: true
    }
  ];
  if (prov !== "Semua Provinsi") {
    datasetsTrend.push({
      label: `${kom} (Rata-Rata Nasional)`,
      data: natSeries,
      borderColor: "#247a68",
      borderDash: [6, 4],
      borderWidth: 2.2,
      pointRadius: 3,
      tension: 0.3,
      fill: false,
      spanGaps: true
    });
  }

  trendChartInstance = new Chart(document.getElementById("trendChart"), {
    type: "line",
    data: {
      labels: orderedMonths.map(m => m.label),
      datasets: datasetsTrend
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        tooltip: {
          callbacks: {
            label: ctx => `${ctx.dataset.label}: ${formatRp(ctx.parsed.y)}`
          }
        }
      },
      scales: {
        y: {
          ticks: { callback: val => "Rp " + val.toLocaleString("id-ID") },
          grid: { color: "#f2ede5" }
        },
        x: { grid: { display: false } }
      }
    }
  });

  // 4. Grafik 2: Peringkat Volatilitas Bahan Dapur
  const volList = allCommodities.map(k => {
    const s = getStats(prov, k);
    return { kom: k, spread: Number(s.spread.toFixed(1)) };
  }).sort((a, b) => b.spread - a.spread);

  if (volatilityChartInstance) volatilityChartInstance.destroy();
  volatilityChartInstance = new Chart(document.getElementById("volatilityChart"), {
    type: "bar",
    data: {
      labels: volList.map(v => v.kom),
      datasets: [{
        label: "Lonjakan Harga (%)",
        data: volList.map(v => v.spread),
        backgroundColor: volList.map(v => v.spread >= 40 ? "#d95338" : v.spread >= 15 ? "#e5943c" : "#247a68"),
        borderRadius: 8
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => `Naik: +${ctx.parsed.x}%` } }
      },
      scales: {
        x: {
          ticks: { callback: val => val + "%" },
          grid: { color: "#f2ede5" }
        },
        y: { grid: { display: false } }
      }
    }
  });

  // 5. Grafik 3: Peringkat Provinsi Termahal vs Termurah
  const provOnly = allProvinces.filter(p => p !== "Semua Provinsi");
  const provAvgs = provOnly.map(p => {
    const s = getStats(p, kom);
    return { prov: p, avg: Math.round(s.avg) };
  }).sort((a, b) => rankMode === "top10" ? b.avg - a.avg : a.avg - b.avg).slice(0, 10);

  if (provinceChartInstance) provinceChartInstance.destroy();
  provinceChartInstance = new Chart(document.getElementById("provinceChart"), {
    type: "bar",
    data: {
      labels: provAvgs.map(item => item.prov),
      datasets: [{
        label: `Rata-rata Harga ${kom}`,
        data: provAvgs.map(item => item.avg),
        backgroundColor: rankMode === "top10" ? "#d95338" : "#247a68",
        borderRadius: 8
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => formatRp(ctx.parsed.x) } }
      },
      scales: {
        x: {
          ticks: { callback: val => "Rp " + (val / 1000) + "rb" },
          grid: { color: "#f2ede5" }
        },
        y: { grid: { display: false } }
      }
    }
  });

  updateSimulator(stats, prov, kom);
}

// 6. Kalkulator Modal & Saran Khusus
function updateSimulator(stats, prov, kom) {
  document.getElementById("simKomName").textContent = kom;
  document.getElementById("simProvName").textContent = prov;

  const qty = parseFloat(document.getElementById("inputKebutuhan").value) || 0;
  const porsi = parseFloat(document.getElementById("inputPorsi").value) || 1;

  const costMin = qty * stats.min;
  const costMax = qty * stats.max;
  const extra = costMax - costMin;
  const extraPerPorsi = extra / porsi;

  document.getElementById("simCostMin").textContent = formatRp(costMin);
  document.getElementById("simMinNote").textContent = `Patokan bulan ${stats.minB}`;
  document.getElementById("simCostMax").textContent = formatRp(costMax);
  document.getElementById("simMaxNote").textContent = `Puncak bulan ${stats.maxB}`;
  document.getElementById("simExtraCost").textContent = "+" + formatRp(extra);
  document.getElementById("simPerPorsi").textContent =
    `Setara nambah modal ${formatRp(extraPerPorsi)} per porsi`;

  document.getElementById("smartTipText").textContent =
    TIPS_BY_COMMODITY[kom] || "Pantau tren bulanan dan sisihkan dana cadangan saat memasuki bulan dengan harga puncak.";
}

// Event Listeners Filter & Chips
selectProvinsi.addEventListener("change", updateDashboard);
selectKomoditas.addEventListener("change", updateDashboard);
selectRankMode.addEventListener("change", updateDashboard);

document.querySelectorAll(".chip-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    selectProvinsi.value = btn.dataset.prov;
    updateDashboard();
  });
});

document.querySelectorAll(".preset-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    selectKomoditas.value = btn.dataset.kom;
    document.getElementById("inputKebutuhan").value = btn.dataset.qty;
    document.getElementById("inputPorsi").value = btn.dataset.porsi;
    updateDashboard();
  });
});

["inputKebutuhan", "inputPorsi"].forEach(id => {
  document.getElementById(id).addEventListener("input", () => {
    const prov = selectProvinsi.value;
    const kom = selectKomoditas.value;
    updateSimulator(getStats(prov, kom), prov, kom);
  });
});

// Modal Identitas Tim (Simpan ke localStorage)
const teamModal = document.getElementById("teamModal");
const inputTeamName = document.getElementById("inputTeamName");
const inputCampusName = document.getElementById("inputCampusName");
const inputMembers = document.getElementById("inputMembers");

function applyTeamIdentity(team, campus, members) {
  document.getElementById("navTeamLabel").textContent = `${team} • ${campus}`;
  document.getElementById("footerTeamDesc").innerHTML =
    `Dikembangkan oleh <strong>${team}</strong> (${members} — ${campus}) • Subtema: Ekonomi dan UMKM.`;
}

function loadSavedTeam() {
  try {
    const saved = JSON.parse(localStorage.getItem("kulinertrack_team"));
    if (saved && saved.team) {
      inputTeamName.value = saved.team;
      inputCampusName.value = saved.campus || "Universitas YARSI";
      inputMembers.value = saved.members || "Dwi Sekar Andini & Rekan Tim";
      applyTeamIdentity(saved.team, inputCampusName.value, inputMembers.value);
    }
  } catch (e) {}
}

document.getElementById("btnOpenTeamModal").addEventListener("click", () => {
  teamModal.hidden = false;
});

document.getElementById("btnCloseTeamModal").addEventListener("click", () => {
  teamModal.hidden = true;
});

teamModal.addEventListener("click", e => {
  if (e.target === teamModal) teamModal.hidden = true;
});

document.getElementById("btnSaveTeam").addEventListener("click", () => {
  const team = inputTeamName.value.trim() || "ByteSisters";
  const campus = inputCampusName.value.trim() || "Universitas YARSI";
  const members = inputMembers.value.trim() || "Dwi Sekar Andini & Rekan Tim";
  try {
    localStorage.setItem("kulinertrack_team", JSON.stringify({ team, campus, members }));
  } catch (e) {}
  applyTeamIdentity(team, campus, members);
  teamModal.hidden = true;
});

// Inisialisasi
loadSavedTeam();
updateDashboard();
