const API_BASE = "http://127.0.0.1:8000/api";
const SKILLS = ["shot", "pass", "ball_control", "defense", "rebound"];
const GAP_OPTIONS = ["EQUAL", "BAD", "VERY_BAD"];

const sessionSelect = document.getElementById("session-select");
const voterSelect = document.getElementById("voter-select");
const skillSelect = document.getElementById("skill-select");
const rankingContainer = document.getElementById("ranking");
const submitButton = document.getElementById("submit-ballot");
const voteMessage = document.getElementById("vote-message");

let players = [];
let ranking = [];
let gaps = [];

function showMessage(message, isError = false) {
  voteMessage.textContent = message;
  voteMessage.classList.toggle("error", isError);
  voteMessage.style.display = "block";
  setTimeout(() => {
    voteMessage.style.display = "none";
  }, 2500);
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(detail.detail || "Request failed.");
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
  voterSelect.innerHTML = "";
  const emptyOption = document.createElement("option");
  emptyOption.value = "";
  emptyOption.textContent = players.length ? "Select" : "No players";
  voterSelect.appendChild(emptyOption);

  players.forEach((player) => {
    const option = document.createElement("option");
    option.value = player.id;
    option.textContent = player.name || player.id;
    voterSelect.appendChild(option);
  });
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

function loadSkills() {
  skillSelect.innerHTML = "";
  SKILLS.forEach((skill) => {
    const option = document.createElement("option");
    option.value = skill;
    option.textContent = skill.replace("_", " ");
    skillSelect.appendChild(option);
  });
}

function resetRanking() {
  const voterId = voterSelect.value;
  if (!voterId) {
    ranking = [];
    gaps = [];
    renderRanking();
    return;
  }

  ranking = players.filter((player) => player.id !== voterId).map((p) => p.id);
  gaps = Array(Math.max(ranking.length - 1, 0)).fill("BAD");
  renderRanking();
}

function moveRanking(index, direction) {
  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= ranking.length) {
    return;
  }
  const temp = ranking[index];
  ranking[index] = ranking[newIndex];
  ranking[newIndex] = temp;
  renderRanking();
}

function renderRanking() {
  rankingContainer.innerHTML = "";
  if (!voterSelect.value) {
    rankingContainer.textContent = "Select a voter to rank other players.";
    return;
  }
  if (ranking.length === 0) {
    rankingContainer.textContent = "No other players to rank.";
    return;
  }

  const nameMap = new Map(players.map((p) => [p.id, p.name]));

  ranking.forEach((playerId, index) => {
    const row = document.createElement("div");
    row.className = "rank-row";

    const order = document.createElement("div");
    order.textContent = `${index + 1}.`;

    const name = document.createElement("div");
    name.textContent = nameMap.get(playerId) || playerId;

    const upButton = document.createElement("button");
    upButton.textContent = "Up";
    upButton.className = "secondary";
    upButton.disabled = index === 0;
    upButton.addEventListener("click", () => moveRanking(index, -1));

    const downButton = document.createElement("button");
    downButton.textContent = "Down";
    downButton.className = "secondary";
    downButton.disabled = index === ranking.length - 1;
    downButton.addEventListener("click", () => moveRanking(index, 1));

    const actions = document.createElement("div");
    actions.className = "rank-actions";
    actions.appendChild(upButton);
    actions.appendChild(downButton);

    row.appendChild(order);
    row.appendChild(name);
    row.appendChild(actions);
    rankingContainer.appendChild(row);

    if (index < ranking.length - 1) {
      const gapRow = document.createElement("div");
      gapRow.className = "gap-row";
      const gapSelect = document.createElement("select");
      GAP_OPTIONS.forEach((gap) => {
        const option = document.createElement("option");
        option.value = gap;
        option.textContent = gap;
        gapSelect.appendChild(option);
      });
      gapSelect.value = gaps[index] || "BAD";
      gapSelect.addEventListener("change", () => {
        gaps[index] = gapSelect.value;
      });
      gapRow.appendChild(gapSelect);
      rankingContainer.appendChild(gapRow);
    }
  });
}

submitButton.addEventListener("click", async () => {
  const sessionId = sessionSelect.value;
  const voterId = voterSelect.value;
  const skill = skillSelect.value;

  if (!sessionId) {
    showMessage("Select a session.", true);
    return;
  }
  if (!voterId) {
    showMessage("Select a voter.", true);
    return;
  }
  if (ranking.length === 0) {
    showMessage("No ranking to submit.", true);
    return;
  }

  const payload = {
    voter_id: voterId,
    skill,
    ranking,
    gaps,
  };

  try {
    await fetchJson(`${API_BASE}/sessions/${sessionId}/ballots`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    showMessage("Ballot saved.");
  } catch (error) {
    showMessage(error.message, true);
  }
});

sessionSelect.addEventListener("change", () => {
  updateQueryString(sessionSelect.value);
});

voterSelect.addEventListener("change", resetRanking);

async function init() {
  try {
    loadSkills();
    await Promise.all([loadPlayers(), loadSessions()]);
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (sessionId) {
      sessionSelect.value = sessionId;
    }
    resetRanking();
  } catch (error) {
    showMessage(error.message, true);
  }
}

init();
