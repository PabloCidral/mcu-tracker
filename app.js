// ============================================================================
// OPCIONAL: Cole seu firebaseConfig aqui dentro para já abrir conectado
// sem precisar configurar pelo botão no navegador:
// ============================================================================
const DEFAULT_FIREBASE_CONFIG = null;
/* Exemplo de como preencher acima se quiser fixar no código:
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "SUA_API_KEY",
  authDomain: "SEU_PROJETO.firebaseapp.com",
  projectId: "SEU_PROJETO",
  storageBucket: "SEU_PROJETO.appspot.com",
  messagingSenderId: "000000000",
  appId: "1:000000000:web:000000"
};
*/

// ============================================================================
// LISTA CRONOLÓGICA INICIAL DO MCU (93 TÍTULOS)
// ============================================================================
const INITIAL_MCU_TITLES = [
  "Olhos de Wakanda (série)",
  "Capitão América: O Primeiro Vingador",
  "Agente Carter T1 (série)",
  "Agente Carter T2 (série)",
  "Capitã Marvel",
  "Homem de Ferro",
  "Homem de Ferro 2",
  "O Incrível Hulk",
  "Thor",
  "Os Vingadores",
  "Thor: O Mundo Sombrio",
  "Homem de Ferro 3",
  "Capitão América: O Soldado Invernal",
  "Agentes da S.H.I.E.L.D. T1 (série)",
  "Guardiões da Galáxia",
  "Guardiões da Galáxia Vol. 2",
  "Eu Sou Groot T1 e T2 (curtas)",
  "Demolidor T1 (série)",
  "Jessica Jones T1 (série)",
  "Vingadores: Era de Ultron",
  "Agentes da S.H.I.E.L.D. T2 (série)",
  "Homem-Formiga",
  "Demolidor T2 (série)",
  "Luke Cage T1 (série)",
  "Punho de Ferro T1 (série)",
  "Os Defensores (série)",
  "Capitão América: Guerra Civil",
  "Viúva Negra",
  "Pantera Negra",
  "Agentes da S.H.I.E.L.D. T3 (série)",
  "Homem-Aranha: De Volta ao Lar",
  "O Justiceiro T1 (série)",
  "Doutor Estranho",
  "Fugitivos T1 (série)",
  "Manto e Adaga T1 (série)",
  "Fugitivos T2 (série)",
  "Agentes da S.H.I.E.L.D. T4 (série)",
  "Manto e Adaga T2 (série)",
  "Fugitivos T3 (série)",
  "Jessica Jones T2 (série)",
  "Inumanos (série)",
  "Luke Cage T2 (série)",
  "Punho de Ferro T2 (série)",
  "Demolidor T3 (série)",
  "Thor: Ragnarok",
  "O Justiceiro T2 (série)",
  "Jessica Jones T3 (série)",
  "Homem-Formiga e a Vespa",
  "Vingadores: Guerra Infinita",
  "Agentes da S.H.I.E.L.D. T5 (série)",
  "Agentes da S.H.I.E.L.D. T6 (série)",
  "Helstrom (série)",
  "Agentes da S.H.I.E.L.D. T7 (série)",
  "Vingadores: Ultimato",
  "Loki T1 (série)",
  "What If...? T1 (série)",
  "Marvel Zombies (série)",
  "WandaVision (série)",
  "Shang-Chi",
  "Homem-Aranha: Longe de Casa",
  "Falcão e o Soldado Invernal (série)",
  "Eternos",
  "Homem-Aranha: Sem Volta para Casa",
  "Doutor Estranho no Multiverso da Loucura",
  "Gavião Arqueiro (série)",
  "Cavaleiro da Lua (série)",
  "Pantera Negra: Wakanda para Sempre",
  "Eco (série)",
  "Mulher-Hulk (série)",
  "Ms. Marvel (série)",
  "Thor: Amor e Trovão",
  "Coração de Ferro (série)",
  "Lobisomem na Noite (especial)",
  "Guardiões da Galáxia: Especial de Festas",
  "Homem-Formiga e a Vespa: Quantumania",
  "Guardiões da Galáxia Vol. 3",
  "Invasão Secreta (série)",
  "As Marvels",
  "Loki T2 (série)",
  "What If...? T2 (série)",
  "Deadpool & Wolverine",
  "Agatha Desde Sempre (série)",
  "What If...? T3 (série)",
  "Demolidor: Renascido T1 (série)",
  "Capitão América: Admirável Mundo Novo",
  "Thunderbolts*",
  "Quarteto Fantástico: Primeiros Passos",
  "Magnum / Wonder Man (série)",
  "Demolidor: Renascido T2 (série)",
  "O Justiceiro: One Last Kill (especial)",
  "Homem-Aranha: Um Novo Dia",
  "VisionQuest (série)",
  "Vingadores: Doutor Destino"
];

// ============================================================================
// ESTADO DA APLICAÇÃO
// ============================================================================
const STORAGE_KEY = "mcu_tracker_data_v1";
const FB_CONFIG_KEY = "mcu_tracker_fb_config";

let mcuItems = [];
let currentFilter = "all";
let searchQuery = "";
let db = null;
let unsubscribeFirestore = null;
let isRemoteUpdate = false;

// ============================================================================
// INICIALIZAÇÃO
// ============================================================================
document.addEventListener("DOMContentLoaded", () => {
  loadLocalData();
  setupEventListeners();
  renderAll();

  const savedFb = localStorage.getItem(FB_CONFIG_KEY);
  const configToUse = DEFAULT_FIREBASE_CONFIG || (savedFb ? JSON.parse(savedFb) : null);

  if (configToUse) {
    connectToFirebase(configToUse);
  }
});

function detectType(title) {
  const lower = title.toLowerCase();
  if (lower.includes("(série)")) return "serie";
  if (lower.includes("(especial)") || lower.includes("(curtas)")) return "especial";
  return "filme";
}

function loadLocalData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      mcuItems = JSON.parse(raw);
      return;
    } catch (e) {
      console.error("Erro ao ler dados locais:", e);
    }
  }

  mcuItems = INITIAL_MCU_TITLES.map((title, index) => ({
    id: index + 1,
    title,
    type: detectType(title),
    pabloWatched: false,
    nickWatched: false,
    pabloRating: null,
    nickRating: null
  }));
  saveLocalData();
}

function saveLocalData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(mcuItems));
}

// ============================================================================
// SINCRONIZAÇÃO FIREBASE FIRESTORE
// ============================================================================
function parseFirebaseConfigInput(rawText) {
  const cleaned = rawText
    .replace(/const\s+\w+\s*=\s*/g, "")
    .replace(/;+\s*$/g, "")
    .trim();

  // Permite colar tanto JSON estrito quanto objeto JS copiado direto do Firebase
  const fn = new Function(`return (${cleaned});`);
  const obj = fn();
  if (!obj || !obj.projectId || !obj.apiKey) {
    throw new Error("Configuração inválida. Verifique se copiou todo o bloco firebaseConfig.");
  }
  return obj;
}

function connectToFirebase(config) {
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(config);
    }
    db = firebase.firestore();

    const docRef = db.collection("mcu_tracker").doc("shared_list");

    if (unsubscribeFirestore) unsubscribeFirestore();

    unsubscribeFirestore = docRef.onSnapshot(
      (doc) => {
        setSyncStatus(true, "Sincronizado (Nuvem)");
        if (doc.exists && Array.isArray(doc.data().items)) {
          isRemoteUpdate = true;
          mcuItems = doc.data().items;
          saveLocalData();
          renderAll();
          isRemoteUpdate = false;
        } else {
          // Primeira vez no banco: envia os dados locais para a nuvem
          pushToFirestore();
        }
      },
      (error) => {
        console.error("Erro Firestore:", error);
        setSyncStatus(false, "Erro na Nuvem (Modo Local)");
      }
    );
  } catch (err) {
    console.error(err);
    alert("Não foi possível conectar ao Firebase: " + err.message);
    setSyncStatus(false, "Modo Local");
  }
}

function pushToFirestore() {
  if (!db || isRemoteUpdate) return;
  db.collection("mcu_tracker")
    .doc("shared_list")
    .set({
      items: mcuItems,
      updatedAt: new Date().toISOString()
    })
    .catch((err) => console.error("Erro ao salvar na nuvem:", err));
}

function persistChanges() {
  saveLocalData();
  pushToFirestore();
  renderAll();
}

function setSyncStatus(isOnline, label) {
  const badge = document.getElementById("sync-status");
  const text = document.getElementById("sync-text");
  badge.classList.toggle("online", isOnline);
  badge.classList.toggle("offline", !isOnline);
  text.textContent = label;
}

// ============================================================================
// CÁLCULOS DE STATUS, PROGRESSO E MÉDIAS
// ============================================================================
function getObservation(item) {
  if (item.pabloWatched && item.nickWatched) {
    return { text: "Ok", css: "obs-ok", cardCss: "status-ok" };
  }
  if (!item.pabloWatched && !item.nickWatched) {
    return { text: "Verem Juntos", css: "obs-together", cardCss: "status-together" };
  }
  return { text: "Somente 1 ver", css: "obs-one", cardCss: "status-one" };
}

function updateStats() {
  const total = mcuItems.length || 1;
  const pabloDone = mcuItems.filter((i) => i.pabloWatched).length;
  const nickDone = mcuItems.filter((i) => i.nickWatched).length;
  const togetherDone = mcuItems.filter((i) => i.pabloWatched && i.nickWatched).length;
  const pendingTogether = mcuItems.filter((i) => !i.pabloWatched && !i.nickWatched).length;

  const pabloPct = Math.round((pabloDone / total) * 100);
  const nickPct = Math.round((nickDone / total) * 100);
  const togetherPct = Math.round((togetherDone / total) * 100);

  document.getElementById("pablo-count").textContent = `${pabloDone}/${mcuItems.length} (${pabloPct}%)`;
  document.getElementById("pablo-bar").style.width = `${pabloPct}%`;

  document.getElementById("nick-count").textContent = `${nickDone}/${mcuItems.length} (${nickPct}%)`;
  document.getElementById("nick-bar").style.width = `${nickPct}%`;

  document.getElementById("together-count").textContent = `${togetherDone}/${mcuItems.length} (${togetherPct}%)`;
  document.getElementById("together-bar").style.width = `${togetherPct}%`;
  document.getElementById("pending-together-count").textContent = pendingTogether;

  // Médias das notas (0 a 10)
  const pabloRatings = mcuItems.map((i) => i.pabloRating).filter((r) => r !== null && r !== undefined);
  const nickRatings = mcuItems.map((i) => i.nickRating).filter((r) => r !== null && r !== undefined);

  document.getElementById("pablo-avg").textContent = pabloRatings.length
    ? `${(pabloRatings.reduce((a, b) => a + b, 0) / pabloRatings.length).toFixed(1)} / 10`
    : "—";

  document.getElementById("nick-avg").textContent = nickRatings.length
    ? `${(nickRatings.reduce((a, b) => a + b, 0) / nickRatings.length).toFixed(1)} / 10`
    : "—";
}

// ============================================================================
// RENDERIZAÇÃO DA LISTA E ESTRELAS (0 A 10 COM MEIA ESTRELA)
// ============================================================================
function renderStarSVG(fillType, uniqueId) {
  // fillType: "full" | "half" | "empty"
  if (fillType === "full") {
    return `<svg viewBox="0 0 24 24"><path fill="#fbbf24" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;
  }
  if (fillType === "half") {
    return `<svg viewBox="0 0 24 24">
      <defs>
        <linearGradient id="half-${uniqueId}">
          <stop offset="50%" stop-color="#fbbf24"/>
          <stop offset="50%" stop-color="#334155"/>
        </linearGradient>
      </defs>
      <path fill="url(#half-${uniqueId})" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 24 24"><path fill="#334155" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;
}

function buildStarsHTML(itemId, userKey, currentRating) {
  const score = currentRating ?? 0;
  let starsHTML = `<div class="stars-widget">`;

  for (let starIndex = 1; starIndex <= 5; starIndex++) {
    const leftScore = starIndex * 2 - 1; // 1, 3, 5, 7, 9
    const rightScore = starIndex * 2;    // 2, 4, 6, 8, 10

    let fillType = "empty";
    if (score >= rightScore) fillType = "full";
    else if (score >= leftScore) fillType = "half";

    const uid = `${itemId}-${userKey}-${starIndex}`;

    starsHTML += `
      <span class="star-unit" title="Dar nota ${leftScore} ou ${rightScore}">
        <span class="star-half-left" data-action="rate" data-id="${itemId}" data-user="${userKey}" data-score="${leftScore}"></span>
        <span class="star-half-right" data-action="rate" data-id="${itemId}" data-user="${userKey}" data-score="${rightScore}"></span>
        ${renderStarSVG(fillType, uid)}
      </span>
    `;
  }

  starsHTML += `</div>`;

  const displayValue = currentRating !== null && currentRating !== undefined ? `${currentRating}/10` : "—";
  const clearBtn =
    currentRating !== null && currentRating !== undefined
      ? `<button class="btn-clear-rating" data-action="clear-rate" data-id="${itemId}" data-user="${userKey}" title="Limpar nota">×</button>`
      : "";

  return `
    <div class="rating-row">
      ${starsHTML}
      <span class="rating-value">${displayValue}</span>
      ${clearBtn}
    </div>
  `;
}

function getFilteredItems() {
  return mcuItems.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.id) === searchQuery.trim();

    if (!matchesSearch) return false;

    if (currentFilter === "together") return !item.pabloWatched && !item.nickWatched;
    if (currentFilter === "only-one") return item.pabloWatched !== item.nickWatched;
    if (currentFilter === "done") return item.pabloWatched && item.nickWatched;
    if (currentFilter === "pablo-pending") return !item.pabloWatched;
    if (currentFilter === "nick-pending") return !item.nickWatched;

    return true;
  });
}

function renderAll() {
  updateStats();

  const listEl = document.getElementById("mcu-list");
  const filtered = getFilteredItems();

  if (!filtered.length) {
    listEl.innerHTML = `<p style="text-align:center; color:#94a3b8; padding:2rem;">Nenhum título encontrado com esse filtro.</p>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((item) => {
      const obs = getObservation(item);
      const typeLabel = item.type === "serie" ? "Série" : item.type === "especial" ? "Especial" : "Filme";

      return `
        <article class="mcu-item ${obs.cardCss}">
          <div class="item-info">
            <div class="item-title-row">
              <span class="item-number">#${item.id}</span>
              <h3 class="item-title">${item.title}</h3>
              <span class="type-tag">${typeLabel}</span>
            </div>
            <span class="obs-badge ${obs.css}">${obs.text}</span>
          </div>

          <div class="users-controls">
            <div class="user-box">
              <label class="check-label">
                <input type="checkbox" data-action="toggle" data-id="${item.id}" data-user="pablo" ${item.pabloWatched ? "checked" : ""} />
                <span>Pablo</span>
              </label>
              ${buildStarsHTML(item.id, "pablo", item.pabloRating)}
            </div>

            <div class="user-box">
              <label class="check-label">
                <input type="checkbox" data-action="toggle" data-id="${item.id}" data-user="nick" ${item.nickWatched ? "checked" : ""} />
                <span>Nick</span>
              </label>
              ${buildStarsHTML(item.id, "nick", item.nickRating)}
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

// ============================================================================
// EVENTOS DE INTERAÇÃO
// ============================================================================
function setupEventListeners() {
  // Busca
  document.getElementById("search-input").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderAll();
  });

  // Filtros
  document.getElementById("filter-pills").addEventListener("click", (e) => {
    const btn = e.target.closest(".pill");
    if (!btn) return;
    document.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderAll();
  });

  // Checkboxes e Estrelas na lista
  document.getElementById("mcu-list").addEventListener("change", (e) => {
    if (e.target.dataset.action === "toggle") {
      const id = Number(e.target.dataset.id);
      const user = e.target.dataset.user;
      const item = mcuItems.find((i) => i.id === id);
      if (!item) return;

      if (user === "pablo") item.pabloWatched = e.target.checked;
      if (user === "nick") item.nickWatched = e.target.checked;
      persistChanges();
    }
  });

  document.getElementById("mcu-list").addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;

    const action = target.dataset.action;
    const id = Number(target.dataset.id);
    const user = target.dataset.user;
    const item = mcuItems.find((i) => i.id === id);
    if (!item) return;

    if (action === "rate") {
      const score = Number(target.dataset.score);
      if (user === "pablo") item.pabloRating = score;
      if (user === "nick") item.nickRating = score;
      persistChanges();
    } else if (action === "clear-rate") {
      if (user === "pablo") item.pabloRating = null;
      if (user === "nick") item.nickRating = null;
      persistChanges();
    }
  });

  // Abrir/Fechar Modais
  document.getElementById("btn-open-firebase").addEventListener("click", () => {
    const saved = localStorage.getItem(FB_CONFIG_KEY);
    if (saved) {
      document.getElementById("firebase-config-input").value = saved;
    }
    document.getElementById("modal-firebase").classList.remove("hidden");
  });

  document.getElementById("btn-open-add").addEventListener("click", () => {
    document.getElementById("modal-add").classList.remove("hidden");
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.close).classList.add("hidden");
    });
  });

  // Salvar Configuração Firebase
  document.getElementById("btn-save-firebase").addEventListener("click", () => {
    const raw = document.getElementById("firebase-config-input").value;
    try {
      const parsed = parseFirebaseConfigInput(raw);
      localStorage.setItem(FB_CONFIG_KEY, JSON.stringify(parsed, null, 2));
      connectToFirebase(parsed);
      document.getElementById("modal-firebase").classList.add("hidden");
    } catch (err) {
      alert(err.message);
    }
  });

  document.getElementById("btn-disconnect-firebase").addEventListener("click", () => {
    localStorage.removeItem(FB_CONFIG_KEY);
    if (unsubscribeFirestore) unsubscribeFirestore();
    db = null;
    setSyncStatus(false, "Modo Local");
    document.getElementById("modal-firebase").classList.add("hidden");
  });

  // Adicionar Novo Título
  document.getElementById("form-add-item").addEventListener("submit", (e) => {
    e.preventDefault();
    const titleInput = document.getElementById("new-item-title");
    const typeInput = document.getElementById("new-item-type");
    const title = titleInput.value.trim();
    if (!title) return;

    const nextId = mcuItems.length ? Math.max(...mcuItems.map((i) => i.id)) + 1 : 1;
    mcuItems.push({
      id: nextId,
      title,
      type: typeInput.value,
      pabloWatched: false,
      nickWatched: false,
      pabloRating: null,
      nickRating: null
    });

    titleInput.value = "";
    document.getElementById("modal-add").classList.add("hidden");
    persistChanges();
  });
}