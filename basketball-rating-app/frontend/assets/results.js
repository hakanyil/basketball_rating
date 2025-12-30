const API_BASE = "http://127.0.0.1:8000/api";
const SKILLS = ["shot", "pass", "ball_control", "defense", "rebound"];

const sessionSelect = document.getElementById("session-select");
const computeButton = document.getElementById("compute-button");
const resultsMessage = document.getElementById("results-message");
const resultsTable = document.getElementById("results-table");

let players = [];

function showMessage(message, isError = false) {
  resultsMessage.textContent = message;
  resultsMessage.classList.toggle("error", isError);
  resultsMessage.style.display = "block";
  setTimeout(() => {
    resultsMessage.style.display = "none";
  }, 2500);
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    const error = new Error(detail.detail || "Request failed.");
    error.status = response.status;
    error.detail = detail.detail;
    throw error;
  }
  return response.json();
}

function updateQueryString(sessionId) {
  const url = new URL(window.location.href);
  if (sessionId) {
    url.searchParams.set("session_id", sessionId);
  } else {
    url.searchParams.delete("session_id");
  }
  window.history.replaceState({}, "", url);
}

async function loadPlayers() {
  players = await fetchJson(`${API_BASE}/players`);
}

async function loadSessions() {
  const sessions = await fetchJson(`${API_BASE}/sessions`);
  sessionSelect.innerHTML = "";
  const emptyOption = document.createElement("option");
  emptyOption.value = "";
  emptyOption.textContent = sessions.length ? "Select" : "No sessions";
  sessionSelect.appendChild(emptyOption);

  sessions.forEach((session) => {
    const option = document.createElement("option");
    option.value = session.id;
    option.textContent = `${session.id} (${session.status})`;
    sessionSelect.appendChild(option);
  });
}

function renderTable(results) {
  if (!results) {
    resultsTable.textContent = "No results to display.";
    return;
  }

  const nameMap = new Map(players.map((p) => [p.id, p.name]));
  const playerIds = Object.keys(results.overall || {});
  playerIds.sort((a, b) => results.overall[b] - results.overall[a]);

  const table = document.createElement("table");
  table.className = "table";
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  const columns = [
    "Player",
    "Shot",
    "Pass",
    "Ball Control",
    "Defense",
    "Rebound",
    "Overall",
  ];
  columns.forEach((column) => {
    const th = document.createElement("th");
    th.textContent = column;
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);

  const tbody = document.createElement("tbody");
  playerIds.forEach((playerId) => {
    const row = document.createElement("tr");
    const playerCell = document.createElement("td");
    playerCell.textContent = nameMap.get(playerId) || playerId;
    row.appendChild(playerCell);

    SKILLS.forEach((skill) => {
      const cell = document.createElement("td");
      const value = results.skills?.[skill]?.[playerId]?.rating;
      cell.textContent = value !== undefined ? value.toFixed(1) : "-";
      row.appendChild(cell);
    });

    const overallCell = document.createElement("td");
    const overallValue = results.overall?.[playerId];
    overallCell.textContent =
      overallValue !== undefined ? overallValue.toFixed(1) : "-";
    row.appendChild(overallCell);

    tbody.appendChild(row);
  });

  table.appendChild(thead);
  table.appendChild(tbody);

  resultsTable.innerHTML = "";
  resultsTable.appendChild(table);
}

async function loadResults() {
  const sessionId = sessionSelect.value;
  computeButton.disabled = !sessionId;
  resultsTable.innerHTML = "";
  if (!sessionId) {
    resultsTable.textContent = "Select a session to view results.";
    return;
  }

  try {
    const results = await fetchJson(
      `${API_BASE}/sessions/${sessionId}/results`
    );
    renderTable(results);
  } catch (error) {
    if (error.status === 404) {
      resultsTable.textContent = "No results yet. Compute to generate ratings.";
      return;
    }
    showMessage(error.message, true);
  }
}

computeButton.addEventListener("click", async () => {
  const sessionId = sessionSelect.value;
  if (!sessionId) {
    showMessage("Select a session.", true);
    return;
  }
  try {
    const results = await fetchJson(
      `${API_BASE}/sessions/${sessionId}/compute`,
      { method: "POST" }
    );
    showMessage("Results computed.");
    renderTable(results);
  } catch (error) {
    if (typeof error.detail === "object" && error.detail.missing) {
      showMessage("Missing ballots for some voters.", true);
    } else {
      showMessage(error.message, true);
    }
  }
});

sessionSelect.addEventListener("change", () => {
  updateQueryString(sessionSelect.value);
  loadResults();
});

async function init() {
  try {
    await Promise.all([loadPlayers(), loadSessions()]);
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (sessionId) {
      sessionSelect.value = sessionId;
    }
    await loadResults();
  } catch (error) {
    showMessage(error.message, true);
  }
}

init();
