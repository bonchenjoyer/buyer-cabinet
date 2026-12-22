import { stages, getScenario, money, filterItems } from "./model.js";

const el = id => document.getElementById(id);
let order;
let view;
let selectedStage = "matching";
let activeFilter = "all";
let search = "";

function setText(id, text) {
  el(id).textContent = text;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function renderTimeline() {
  el("timeline").innerHTML = stages.map((stage, index) => {
    const status = index < view.stage ? "done" : index === view.stage ? "current" : "future";
    const indicator = status === "done" ? "✓" : index + 1;
    const label = status === "done" ? "пройден" : status === "current" ? "текущий этап" : "предстоит";
    return `<li class="step ${status}" ${status === "current" ? 'aria-current="step"' : ""}>
      <span class="step-dot" aria-hidden="true">${indicator}</span>
      <span class="step-label">${stage.label}</span>
      <span class="sr-only">, ${label}</span>
    </li>`;
  }).join("");
}

function renderSummary() {
  const hasOffer = view.matchedCount > 0;
  setText("summary-price", hasOffer ? money(view.total) : "—");
  setText("summary-note", view.summaryNote);
  setText("match-count", `${view.matchedCount} из ${view.items.length}`);
  const progress = el("match-progress");
  progress.max = view.items.length;
  progress.value = view.matchedCount;
  progress.setAttribute("aria-label", `Подобрано ${view.matchedCount} из ${view.items.length} позиций`);
  setText("payment-status", view.paymentLabel);
  el("payment-status").className = `payment-chip ${view.paymentTone}`;

  el("invoice-link").hidden = !view.invoiceAvailable;
  el("invoice-disabled").hidden = view.invoiceAvailable;
  setText("invoice-note", view.invoiceAvailable ? "Учебный счёт " + order.invoice.number + " · 9 позиций. Не для оплаты." : "Счёт появится после подбора.");
  setText("footer-total-label", hasOffer ? "Итого по подобранным позициям" : "Итого");
  setText("footer-total", hasOffer ? money(view.total) : "—");
}

function renderItems() {
  const items = filterItems(view.items, activeFilter, search);
  el("positions-body").innerHTML = items.map(item => {
    const pending = item.status === "pending";
    const proposal = pending
      ? '<span class="pending-chip"><span></span> Ожидает подбора</span><small class="item-detail">Предложение уточняется</small>'
      : `<strong>${escapeHtml(item.supplierName)}</strong><small class="item-detail">Арт. ${escapeHtml(item.supplierSku)}</small>`;
    return `<tr class="${pending ? "pending-row" : ""}">
      <td class="row-number" data-label="Позиция">${item.id}</td>
      <td class="client-cell" data-label="Ваша заявка">${escapeHtml(item.clientName)}</td>
      <td class="offer-cell" data-label="Предложение поставщика">${proposal}</td>
      <td class="numeric" data-label="Кол-во">${item.quantity} <span class="unit">${escapeHtml(item.unit)}</span></td>
      <td class="numeric price-cell" data-label="Цена">${money(item.unitPriceKopecks)}</td>
      <td class="numeric amount-cell" data-label="Сумма">${pending ? "—" : money(item.quantity * item.unitPriceKopecks)}</td>
      <td class="eta-cell" data-label="Отгрузка">${escapeHtml(item.shippingEta ?? "Уточняется")}</td>
    </tr>`;
  }).join("");
  el("empty").hidden = items.length > 0;
  setText("result-count", `Показано ${items.length} из ${view.items.length} позиций`);
  document.querySelectorAll(".filter").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === activeFilter));
  });
}

function updateState() {
  view = getScenario(order, selectedStage);
  setText("status-title", view.title);
  setText("status-chip", view.badge);
  el("status-chip").className = `status-chip ${view.stage === 2 ? "attention" : view.stage === 3 ? "complete" : "working"}`;
  setText("status-description", view.description);
  setText("action-title", view.actionTitle);
  setText("action-description", view.action);
  setText("positions-subtitle", view.pendingCount
    ? `${view.matchedCount} из ${view.items.length} подобраны · ${view.pendingCount} на подборе. Итог может измениться.`
    : `Подобраны все ${view.items.length} позиций.`);
  setText("count-all", view.items.length);
  setText("count-matched", view.matchedCount);
  setText("count-pending", view.pendingCount);
  renderTimeline();
  renderSummary();
  renderItems();
}

function resetFilters() {
  search = "";
  activeFilter = "all";
  el("search").value = "";
}

async function start() {
  el("load-error").hidden = true;
  try {
    const response = await fetch("./data/order.json");
    if (!response.ok) throw new Error("Не удалось получить данные");
    order = await response.json();
    setText("page-title", `Заявка № ${order.number}`);
    setText("intro-payer", order.payer.name);
    for (const [field, key] of Object.entries({ name: "name", inn: "inn", kpp: "kpp", address: "address", email: "email" })) {
      setText(`payer-${field}`, order.payer[key]);
    }
    createScenarioOptions();
    el("scenario").disabled = false;
    selectScenario("matching");
    el("order-content").hidden = false;
  } catch (error) {
    console.error(error);
    setText("page-title", "Заявка");
    el("load-error").hidden = false;
  }
}

function createScenarioOptions() {
  el("scenario-menu").replaceChildren(...stages.map(stage => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "scenario-option";
    option.dataset.state = stage.id;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    option.tabIndex = -1;
    option.textContent = stage.label;
    return option;
  }));
}

function selectScenario(state) {
  selectedStage = state;
  setText("scenario-text", stages.find(stage => stage.id === state).label);
  el("scenario-menu").querySelectorAll(".scenario-option").forEach(option => {
    option.setAttribute("aria-selected", String(option.dataset.state === state));
  });
  resetFilters();
  updateState();
}

function openScenario() {
  el("scenario-menu").hidden = false;
  el("scenario").setAttribute("aria-expanded", "true");
  el("scenario-menu").querySelector('[aria-selected="true"]').focus();
}

function closeScenario(restoreFocus = false) {
  el("scenario-menu").hidden = true;
  el("scenario").setAttribute("aria-expanded", "false");
  if (restoreFocus) el("scenario").focus();
}

el("scenario").addEventListener("click", () => {
  if (el("scenario-menu").hidden) openScenario();
  else closeScenario(true);
});
el("scenario").addEventListener("keydown", event => {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    openScenario();
  } else if (event.key === "Escape") {
    closeScenario(true);
  }
});
el("scenario-menu").addEventListener("click", event => {
  const option = event.target.closest("[data-state]");
  if (!option) return;
  selectScenario(option.dataset.state);
  closeScenario(true);
});
el("scenario-menu").addEventListener("keydown", event => {
  const options = [...el("scenario-menu").querySelectorAll(".scenario-option")];
  const index = options.indexOf(document.activeElement);
  if (event.key === "Escape") {
    event.preventDefault();
    closeScenario(true);
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    options[(index + direction + options.length) % options.length].focus();
  } else if (event.key === "Home" || event.key === "End") {
    event.preventDefault();
    options[event.key === "Home" ? 0 : options.length - 1].focus();
  }
});
for (const eventName of ["pointerdown", "focusin"]) {
  document.addEventListener(eventName, event => {
    if (!el("scenario-picker").contains(event.target) && !el("scenario-menu").hidden) {
      closeScenario();
    }
  });
}
el("filters").addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  renderItems();
});
el("search").addEventListener("input", event => {
  search = event.target.value;
  renderItems();
});
el("reset-filter").addEventListener("click", () => {
  resetFilters();
  renderItems();
  el("search").focus();
});
el("retry").addEventListener("click", start);

start();
