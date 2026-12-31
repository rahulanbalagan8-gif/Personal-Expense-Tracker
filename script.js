"use strict";

/* Personal Expense Tracker — vanilla JS, data in localStorage.
   Backward compatible: old items {id, description, amount, type} under the
   "transactions" key keep working; new fields (category, date) are filled
   with sensible defaults on load. */

const CATEGORIES = [
  "🍔 Food", "🚗 Transport", "🛒 Shopping", "🏠 Housing", "💡 Bills",
  "🎬 Entertainment", "🏥 Health", "🎓 Education", "💼 Salary",
  "📈 Investment", "🎁 Gift", "✨ Other"
];
const DEFAULT_CATEGORY = "✨ Other";

const $ = (id) => document.getElementById(id);
const els = {
  form: $("transaction-form"), description: $("description"), amount: $("amount"),
  type: $("type"), category: $("category"), date: $("date"),
  submitBtn: $("submit-btn"), cancelEdit: $("cancel-edit"), formHeading: $("form-heading"),
  balance: $("balance"), income: $("income"), expense: $("expense"),
  list: $("transaction-list"), empty: $("empty-state"), listSummary: $("list-summary"),
  search: $("search"), filterType: $("filter-type"),
  filterCategory: $("filter-category"), sort: $("sort"),
  budgetForm: $("budget-form"), budgetInput: $("budget-input"),
  budgetBar: $("budget-progress"), budgetWrap: $("budget-progress-wrap"), budgetText: $("budget-text"),
  statIncome: $("stat-month-income"), statExpense: $("stat-month-expense"),
  statTop: $("stat-top-category"), statAvg: $("stat-avg-daily"),
  monthlyChart: $("monthly-chart"), categoryChart: $("category-chart"),
  themeToggle: $("theme-toggle"),
  exportCsv: $("export-csv"), exportJson: $("export-json"), importJson: $("import-json")
};

function todayISO() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function normalize(tx) {
  if (!tx || typeof tx !== "object") return null;
  const amount = Number(tx.amount);
  if (!tx.description || !Number.isFinite(amount) || amount <= 0) return null;
  return {
    id: tx.id != null ? tx.id : Date.now() + Math.random(),
    description: String(tx.description),
    amount: amount,
    type: tx.type === "income" ? "income" : "expense",
    category: CATEGORIES.includes(tx.category) ? tx.category : DEFAULT_CATEGORY,
    date: /^\d{4}-\d{2}-\d{2}$/.test(tx.date || "") ? tx.date : todayISO()
  };
}
function loadTransactions() {
  try {
    const raw = JSON.parse(localStorage.getItem("transactions")) || [];
    return Array.isArray(raw) ? raw.map(normalize).filter(Boolean) : [];
  } catch (e) { return []; }
}

let transactions = loadTransactions();
let editingId = null;
let monthlyBudget = Number(localStorage.getItem("monthlyBudget")) || 0;

function saveTransactions() {
  localStorage.setItem("transactions", JSON.stringify(transactions));
}
function fmt(n) {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function monthKey(dateStr) { return (dateStr || "").slice(0, 7); }
function currentMonthKey() { return todayISO().slice(0, 7); }

/* ---------- theme ---------- */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  els.themeToggle.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";
  localStorage.setItem("theme", theme);
}
applyTheme(localStorage.getItem("theme") === "dark" ? "dark" : "light");
els.themeToggle.addEventListener("click", () => {
  applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  renderCharts();
});

/* ---------- category selects ---------- */
function fillCategorySelect(select, includeAll) {
  select.innerHTML = "";
  if (includeAll) {
    const o = document.createElement("option");
    o.value = "all"; o.textContent = "All categories";
    select.appendChild(o);
  }
  CATEGORIES.forEach((c) => {
    const o = document.createElement("option");
    o.value = c; o.textContent = c;
    select.appendChild(o);
  });
}
fillCategorySelect(els.category, false);
fillCategorySelect(els.filterCategory, true);
els.date.value = todayISO();
if (monthlyBudget > 0) els.budgetInput.value = monthlyBudget;

/* ---------- add / edit / delete ---------- */
els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const description = els.description.value.trim();
  const amount = Number(els.amount.value);
  if (!description || !Number.isFinite(amount) || amount <= 0) {
    alert("Please enter a valid description and amount.");
    return;
  }
  const data = {
    description, amount, type: els.type.value,
    category: els.category.value, date: els.date.value || todayISO()
  };
  if (editingId !== null) {
    const tx = transactions.find((t) => t.id === editingId);
    if (tx) Object.assign(tx, data);
    stopEditing();
  } else {
    transactions.push(Object.assign({ id: Date.now() }, data));
  }
  saveTransactions();
  els.form.reset();
  els.date.value = todayISO();
  render();
});
function startEditing(tx) {
  editingId = tx.id;
  els.description.value = tx.description;
  els.amount.value = tx.amount;
  els.type.value = tx.type;
  els.category.value = tx.category;
  els.date.value = tx.date;
  els.submitBtn.textContent = "Save Changes";
  els.formHeading.textContent = "✏️ Edit Transaction";
  els.cancelEdit.classList.remove("hidden");
  els.description.focus();
  window.scrollTo({ top: els.form.offsetTop - 20, behavior: "smooth" });
}
function stopEditing() {
  editingId = null;
  els.submitBtn.textContent = "Add Transaction";
  els.formHeading.textContent = "➕ Add Transaction";
  els.cancelEdit.classList.add("hidden");
}
els.cancelEdit.addEventListener("click", () => {
  stopEditing(); els.form.reset(); els.date.value = todayISO();
});
function deleteTransaction(id) {
  transactions = transactions.filter((t) => t.id !== id);
  if (editingId === id) stopEditing();
  saveTransactions(); render();
}

/* ---------- budget ---------- */
els.budgetForm.addEventListener("submit", (event) => {
  event.preventDefault();
  monthlyBudget = Math.max(0, Number(els.budgetInput.value) || 0);
  localStorage.setItem("monthlyBudget", String(monthlyBudget));
  render();
});

/* ---------- filters / sort ---------- */
[els.search, els.filterType, els.filterCategory, els.sort].forEach((el) => {
  el.addEventListener("input", renderList);
  el.addEventListener("change", renderList);
});
function visibleTransactions() {
  const q = els.search.value.trim().toLowerCase();
  const list = transactions.filter((t) =>
    (els.filterType.value === "all" || t.type === els.filterType.value) &&
    (els.filterCategory.value === "all" || t.category === els.filterCategory.value) &&
    (!q || t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
  );
  const by = {
    "date-desc": (a, b) => b.date.localeCompare(a.date) || b.id - a.id,
    "date-asc": (a, b) => a.date.localeCompare(b.date) || a.id - b.id,
    "amount-desc": (a, b) => b.amount - a.amount,
    "amount-asc": (a, b) => a.amount - b.amount,
    "name-asc": (a, b) => a.description.localeCompare(b.description)
  };
  return list.sort(by[els.sort.value] || by["date-desc"]);
}

/* ---------- render ---------- */
function render() { renderSummary(); renderList(); renderCharts(); }

function renderSummary() {
  let income = 0, expense = 0;
  transactions.forEach((t) => { if (t.type === "income") income += t.amount; else expense += t.amount; });
  els.balance.textContent = fmt(income - expense);
  els.income.textContent = fmt(income);
  els.expense.textContent = fmt(expense);

  const mk = currentMonthKey();
  const month = transactions.filter((t) => monthKey(t.date) === mk);
  const mIncome = month.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const mExpense = month.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  els.statIncome.textContent = fmt(mIncome);
  els.statExpense.textContent = fmt(mExpense);

  const byCat = {};
  month.filter((t) => t.type === "expense").forEach((t) => { byCat[t.category] = (byCat[t.category] || 0) + t.amount; });
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  els.statTop.textContent = top ? top[0] + " (" + fmt(top[1]) + ")" : "—";
  els.statAvg.textContent = fmt(mExpense / Math.max(1, new Date().getDate()));

  if (monthlyBudget > 0) {
    const pct = Math.min(100, (mExpense / monthlyBudget) * 100);
    els.budgetBar.style.width = pct + "%";
    els.budgetBar.className = "progress-bar" + (mExpense > monthlyBudget ? " over" : pct >= 80 ? " warn" : "");
    els.budgetWrap.setAttribute("aria-valuenow", String(Math.round(pct)));
    els.budgetText.textContent =
      fmt(mExpense) + " of " + fmt(monthlyBudget) + " spent this month (" + pct.toFixed(0) + "%)" +
      (mExpense > monthlyBudget ? " — over budget by " + fmt(mExpense - monthlyBudget) + " ⚠️"
                                 : " — " + fmt(monthlyBudget - mExpense) + " left 🎉");
  } else {
    els.budgetBar.style.width = "0%";
    els.budgetWrap.setAttribute("aria-valuenow", "0");
    els.budgetText.textContent = "No budget set for this month yet. Spent so far: " + fmt(mExpense) + ".";
  }
}

function renderList() {
  const list = visibleTransactions();
  els.list.innerHTML = "";
  els.empty.classList.toggle("hidden", list.length > 0);
  const shownIncome = list.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const shownExpense = list.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  els.listSummary.textContent = list.length
    ? "Showing " + list.length + " of " + transactions.length + " · +" + fmt(shownIncome) + " / −" + fmt(shownExpense)
    : "";
  list.forEach((tx) => {
    const li = document.createElement("li");
    li.className = tx.type;

    const main = document.createElement("div"); main.className = "tx-main";
    const desc = document.createElement("div"); desc.className = "tx-desc"; desc.textContent = tx.description;
    const meta = document.createElement("div"); meta.className = "tx-meta";
    meta.textContent = tx.category + " · " + tx.date + " · " + tx.type;
    main.append(desc, meta);

    const amt = document.createElement("span");
    amt.className = "tx-amount " + tx.type;
    amt.textContent = (tx.type === "income" ? "+" : "−") + fmt(tx.amount);

    const actions = document.createElement("div"); actions.className = "tx-actions";
    const editBtn = document.createElement("button");
    editBtn.type = "button"; editBtn.className = "icon-btn"; editBtn.textContent = "✏️ Edit";
    editBtn.setAttribute("aria-label", "Edit " + tx.description);
    editBtn.addEventListener("click", () => startEditing(tx));
    const delBtn = document.createElement("button");
    delBtn.type = "button"; delBtn.className = "icon-btn"; delBtn.textContent = "🗑️ Delete";
    delBtn.setAttribute("aria-label", "Delete " + tx.description);
    delBtn.addEventListener("click", () => deleteTransaction(tx.id));
    actions.append(editBtn, delBtn);

    li.append(main, amt, actions);
    els.list.appendChild(li);
  });
}

/* ---------- charts (plain canvas, no libraries) ---------- */
function chartColors() {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  return { text: dark ? "#cbd5e1" : "#475569", grid: dark ? "#334155" : "#e2e8f0",
           income: "#22c55e", expense: "#ef4444",
           palette: ["#3b82f6", "#f59e0b", "#a855f7", "#ec4899", "#14b8a6", "#f97316", "#84cc16", "#06b6d4"] };
}
function drawBars(canvas, labels, series) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width, H = canvas.height, padL = 8, padB = 34, padT = 14;
  const c = chartColors();
  ctx.clearRect(0, 0, W, H);
  ctx.font = "12px system-ui, sans-serif";
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const plotH = H - padB - padT;
  ctx.strokeStyle = c.grid; ctx.fillStyle = c.text; ctx.textAlign = "left";
  [0, 0.5, 1].forEach((f) => {
    const y = padT + plotH * (1 - f);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - 8, y); ctx.stroke();
    ctx.fillText("₹" + Math.round(max * f).toLocaleString("en-IN"), padL, y - 4);
  });
  if (!labels.length) {
    ctx.textAlign = "center";
    ctx.fillText("No data yet", W / 2, H / 2);
    return;
  }
  const groupW = (W - padL - 16) / labels.length;
  const barW = Math.min(26, (groupW - 10) / series.length);
  labels.forEach((label, i) => {
    const gx = padL + 8 + i * groupW;
    series.forEach((s, j) => {
      const h = (s.values[i] / max) * plotH;
      ctx.fillStyle = s.colors ? s.colors[i % s.colors.length] : s.color;
      ctx.fillRect(gx + j * (barW + 3), padT + plotH - h, barW, h);
    });
    ctx.fillStyle = c.text; ctx.textAlign = "center";
    ctx.fillText(label, gx + groupW / 2 - 4, H - 18);
  });
  // legend
  let lx = padL + 8;
  ctx.textAlign = "left";
  series.forEach((s) => {
    if (!s.name) return;
    ctx.fillStyle = s.color; ctx.fillRect(lx, 2, 10, 10);
    ctx.fillStyle = c.text; ctx.fillText(s.name, lx + 14, 11);
    lx += 14 + ctx.measureText(s.name).width + 18;
  });
}
function renderCharts() {
  const c = chartColors();
  const months = [], inc = [], exp = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    months.push(d.toLocaleString("en-IN", { month: "short" }));
    const inMonth = transactions.filter((t) => monthKey(t.date) === key);
    inc.push(inMonth.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0));
    exp.push(inMonth.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0));
  }
  drawBars(els.monthlyChart, months, [
    { name: "Income", color: c.income, values: inc },
    { name: "Expenses", color: c.expense, values: exp }
  ]);

  const mk = currentMonthKey(), byCat = {};
  transactions.filter((t) => t.type === "expense" && monthKey(t.date) === mk)
    .forEach((t) => { byCat[t.category] = (byCat[t.category] || 0) + t.amount; });
  const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 8);
  drawBars(els.categoryChart,
    entries.map(([k]) => k.replace(/^\S+\s/, "")),
    [{ name: "", color: c.palette[0], colors: c.palette, values: entries.map(([, v]) => v) }]);
}

/* ---------- export / import ---------- */
function download(filename, content, mime) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: mime }));
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function csvCell(v) {
  const s = String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
els.exportCsv.addEventListener("click", () => {
  const rows = [["date", "description", "category", "type", "amount"]];
  visibleTransactions().forEach((t) => rows.push([t.date, t.description, t.category, t.type, t.amount]));
  download("expenses.csv", rows.map((r) => r.map(csvCell).join(",")).join("\n"), "text/csv");
});
els.exportJson.addEventListener("click", () => {
  download("expenses.json", JSON.stringify(transactions, null, 2), "application/json");
});
els.importJson.addEventListener("change", () => {
  const file = els.importJson.files[0];
  if (!file) return;
  file.text().then((text) => {
    const parsed = JSON.parse(text);
    const items = (Array.isArray(parsed) ? parsed : parsed.transactions || [])
      .map(normalize).filter(Boolean);
    if (!items.length) { alert("No valid transactions found in that file."); return; }
    if (!confirm("Import " + items.length + " transactions? They will be added to your current list.")) return;
    const seen = new Set(transactions.map((t) => t.id));
    items.forEach((t) => { if (seen.has(t.id)) t.id = Date.now() + Math.random(); transactions.push(t); });
    saveTransactions(); render();
    alert("Imported " + items.length + " transactions ✅");
  }).catch(() => alert("Could not read that file — please choose a valid JSON export."));
  els.importJson.value = "";
});

render();
