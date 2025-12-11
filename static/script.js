// script.js — with autocomplete suggestions and keyboard nav

const searchBtn = document.getElementById("searchBtn");
const geoBtn = document.getElementById("geoBtn");
const locationInput = document.getElementById("location");
const resultBox = document.getElementById("result");
const errorBox = document.getElementById("error");
const themeToggle = document.getElementById("themeToggle");

// result elements (same as before)
const locName = document.getElementById("locName");
const desc = document.getElementById("desc");
const iconEl = document.getElementById("icon");
const tempEl = document.getElementById("temp");
const feelsEl = document.getElementById("feels");
const humidityEl = document.getElementById("humidity");
const pressureEl = document.getElementById("pressure");
const windEl = document.getElementById("wind");
const cloudsEl = document.getElementById("clouds");
const sunriseEl = document.getElementById("sunrise");
const sunsetEl = document.getElementById("sunset");

// AUTOCOMPLETE elements: create drop-down container under the input
const acContainer = document.createElement("div");
acContainer.className = "autocomplete-list hidden";
locationInput.parentNode.insertBefore(acContainer, locationInput.nextSibling);

let acItems = [];
let acIndex = -1;
let acActive = false;
let acLastQuery = "";
let acController = null; // for aborting previous fetch

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove("hidden");
  resultBox.classList.add("hidden");
  hideAutocomplete();
}

function clearError() {
  errorBox.classList.add("hidden");
  errorBox.textContent = "";
}

function showResult(d) {
  clearError();
  locName.textContent = d.location_name || "Unknown";
  desc.textContent = (d.weather_main || "") + (d.weather_desc ? " — " + d.weather_desc : "");
  tempEl.textContent = d.temp_c != null ? Math.round(d.temp_c) + "°C" : "-";
  feelsEl.textContent = "Feels like " + (d.feels_like_c != null ? Math.round(d.feels_like_c) + "°C" : "-");
  humidityEl.textContent = (d.humidity != null ? d.humidity + "%" : "-");
  pressureEl.textContent = (d.pressure != null ? d.pressure + " hPa" : "-");
  windEl.textContent = (d.wind_speed_m_s != null ? d.wind_speed_m_s + " m/s" : "-");
  cloudsEl.textContent = (d.clouds_pct != null ? d.clouds_pct + "%" : "-");
  sunriseEl.textContent = d.sunrise || "-";
  sunsetEl.textContent = d.sunset || "-";

  if (d.icon) {
    iconEl.src = `https://openweathermap.org/img/wn/${d.icon}@4x.png`;
    iconEl.alt = d.weather_desc || "weather icon";
    iconEl.classList.remove("hidden");
  } else {
    iconEl.src = "";
    iconEl.alt = "";
    iconEl.classList.add("hidden");
  }

  resultBox.classList.remove("hidden");
}

// fetch weather (same as before)
async function fetchWeather(payload) {
  clearError();
  resultBox.classList.add("hidden");
  try {
    const resp = await fetch("/weather", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const js = await resp.json();
    if (!resp.ok || js.error) {
      showError(js.error || (js.details ? js.details : "Failed to fetch weather"));
      return;
    }
    showResult(js.data);
  } catch (e) {
    showError("Network error: " + e.message);
  }
}

// SUGGESTIONS: call backend /geocode?q=... (debounced)
async function fetchSuggestions(q) {
  if (!q || q.length < 2) {
    hideAutocomplete();
    return;
  }

  // avoid duplicate queries
  if (q === acLastQuery) return;
  acLastQuery = q;

  // abort previous
  if (acController) acController.abort();
  acController = new AbortController();
  const signal = acController.signal;

  try {
    const url = `/geocode?q=${encodeURIComponent(q)}&limit=6`;
    const resp = await fetch(url, { signal });
    if (!resp.ok) {
      hideAutocomplete();
      return;
    }
    const suggestions = await resp.json();
    renderAutocomplete(suggestions);
  } catch (e) {
    if (e.name === "AbortError") return;
    hideAutocomplete();
  }
}

const debouncedFetchSuggestions = debounce(fetchSuggestions, 280);

function renderAutocomplete(list) {
  acItems = Array.isArray(list) ? list : [];
  acIndex = -1;
  acContainer.innerHTML = "";
  if (!acItems.length) {
    hideAutocomplete();
    return;
  }
  acItems.forEach((it, idx) => {
    const el = document.createElement("div");
    el.className = "autocomplete-item";
    el.tabIndex = -1;
    el.setAttribute("data-idx", idx);
    el.innerHTML = `<div class="ac-title">${escapeHtml(it.display_name || it.name || "")}</div>
                    <div class="ac-sub muted">${escapeHtml(((it.state ? it.state + ", " : "") + (it.country || "")) || "")}</div>`;
    el.addEventListener("click", () => {
      selectAutocomplete(idx);
    });
    acContainer.appendChild(el);
  });
  acContainer.classList.remove("hidden");
  acActive = true;
}

// hide autocomplete
function hideAutocomplete() {
  acContainer.classList.add("hidden");
  acItems = [];
  acIndex = -1;
  acActive = false;
  acLastQuery = "";
}

// select an autocomplete item by index
function selectAutocomplete(idx) {
  const item = acItems[idx];
  if (!item) return;
  // set input display and hide list
  locationInput.value = item.display_name || item.name || "";
  hideAutocomplete();
  // call weather with lat/lon (more precise)
  if (item.lat != null && item.lon != null) {
    fetchWeather({ lat: item.lat, lon: item.lon });
  } else {
    fetchWeather({ location: locationInput.value });
  }
}

// keyboard navigation
locationInput.addEventListener("keydown", (ev) => {
  if (!acActive) return;
  const visibleItems = acContainer.querySelectorAll(".autocomplete-item");
  if (!visibleItems.length) return;

  if (ev.key === "ArrowDown") {
    ev.preventDefault();
    acIndex = Math.min(acIndex + 1, visibleItems.length - 1);
    updateHighlight(visibleItems);
  } else if (ev.key === "ArrowUp") {
    ev.preventDefault();
    acIndex = Math.max(acIndex - 1, 0);
    updateHighlight(visibleItems);
  } else if (ev.key === "Enter") {
    if (acIndex >= 0 && acIndex < acItems.length) {
      ev.preventDefault();
      selectAutocomplete(acIndex);
    }
  } else if (ev.key === "Escape") {
    hideAutocomplete();
  }
});

function updateHighlight(visibleItems) {
  visibleItems.forEach((el, i) => {
    el.classList.toggle("active", i === acIndex);
    if (i === acIndex) {
      // ensure visible
      el.scrollIntoView({ block: "nearest" });
    }
  });
}

// input handler: fetch suggestions
locationInput.addEventListener("input", (ev) => {
  const q = ev.target.value.trim();
  if (!q) {
    hideAutocomplete();
    return;
  }
  debouncedFetchSuggestions(q);
});

// clicking outside closes the list
document.addEventListener("click", (ev) => {
  if (!acContainer.contains(ev.target) && ev.target !== locationInput) {
    hideAutocomplete();
  }
});

// basic escape hatch: clear input on double-click (optional)
locationInput.addEventListener("dblclick", () => {
  locationInput.value = "";
  hideAutocomplete();
});

// normal search / geo handlers (unchanged)
searchBtn.addEventListener("click", () => {
  const loc = locationInput.value.trim();
  if (!loc) { showError("Please enter a city or try 'Use My Location'"); return; }
  fetchWeather({ location: loc });
});

geoBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showError("Geolocation not supported by browser.");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      fetchWeather({ lat, lon });
    },
    (err) => {
      showError("Unable to fetch location: " + err.message);
    },
    { timeout: 10000 }
  );
});

// theme functions (unchanged)
function setTheme(t) {
  document.body.classList.toggle("light", t === "light");
  localStorage.setItem("theme", t);
}
themeToggle.addEventListener("click", () => {
  const current = localStorage.getItem("theme") || "dark";
  const next = current === "dark" ? "light" : "dark";
  setTheme(next);
});
(function initTheme() {
  const saved = localStorage.getItem("theme");
  if (saved) setTheme(saved);
  else {
    const prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
    setTheme(prefersLight ? "light" : "dark");
  }
})();

// small util
function escapeHtml(s) {
  if (!s) return "";
  return s.replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}
