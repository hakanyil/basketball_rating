const API_BASE = "http://127.0.0.1:8000/api";

const playersList = document.getElementById("players-list");
const playerForm = document.getElementById("player-form");
const playerNameInput = document.getElementById("player-name");
const playerMessage = document.getElementById("player-message");
const sessionSelect = document.getElementById("session-select");
const sessionCreateButton = document.getElementById("session-create");
const sessionMessage = document.getElementById("session-message");
const voteLink = document.getElementById("vote-link");
const resultsLink = document.getElementById("results-link");

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("error", isError);
  element.style.display = "block";
  setTimeout(() => {
    element.style.display = "none";
  }, 2000);
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(detail.detail || "Request failed.");
  }
  return response.json();
}

async function loadPlayers() {
  const players = await fetchJson(`${API_BASE}/players`);
  playersList.innerHTML = "";
  if (players.length === 0) {
    const item = document.createElement("li");
    item.textContent = "No players yet.";
    playersList.appendChild(item);
    return;
  }

  players.forEach((player) => {
    const item = document.createElement("li");
    item.textContent = player.name || player.id;
    playersList.appendChild(item);
  });
}

function updateLinks() {
  const sessionId = sessionSelect.value;
  if (sessionId) {
    voteLink.href = `vote.html?session_id=${sessionId}`;
    resultsLink.href = `results.html?session_id=${sessionId}`;
  } else {
    voteLink.href = "vote.html";
    resultsLink.href = "results.html";
  }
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

  updateLinks();
}

playerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = playerNameInput.value.trim();
  if (!name) {
    return;
  }
  try {
    await fetchJson(`${API_BASE}/players`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    playerNameInput.value = "";
    await loadPlayers();
    showMessage(playerMessage, "Player added.");
  } catch (error) {
    showMessage(playerMessage, error.message, true);
  }
});

sessionCreateButton.addEventListener("click", async () => {
  try {
    const session = await fetchJson(`${API_BASE}/sessions`, { method: "POST" });
    await loadSessions();
    sessionSelect.value = session.id;
    updateLinks();
    showMessage(sessionMessage, `Session ${session.id} created.`);
  } catch (error) {
    showMessage(sessionMessage, error.message, true);
  }
});

sessionSelect.addEventListener("change", updateLinks);

async function init() {
  try {
    await Promise.all([loadPlayers(), loadSessions()]);
  } catch (error) {
    showMessage(playerMessage, error.message, true);
  }
}

init();
