const STORAGE_KEY = "iet_transactions_v1";
const THEME_KEY = "iet_theme_v1";

const els = {
  form: document.getElementById("transaction-form"),
  description: document.getElementById("description"),
  amount: document.getElementById("amount"),
  type: document.getElementById("type"),
  category: document.getElementById("category"),
  date: document.getElementById("date"),
  error: document.getElementById("form-error"),
  list: document.getElementById("transaction-list"),
  emptyState: document.getElementById("empty-state"),
  totalIncome: document.getElementById("total-income"),
  totalExpenses: document.getElementById("total-expenses"),
  balance: document.getElementById("balance"),
  filterType: document.getElementById("filter-type"),
  filterCategory: document.getElementById("filter-category"),
  themeToggle: document.getElementById("theme-toggle"),
  exportCsv: document.getElementById("export-csv"),
};

const loadTransactions = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

let transactions = loadTransactions();
const saveTransactions = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);

const validateInput = ({ description, amount, type, category, date }) => {
  if (!description.trim()) return "Please enter a description.";
  if (!Number.isFinite(amount) || amount <= 0) return "Amount must be a positive number.";
  if (!type || !category) return "Please select both type and category.";
  if (!date) return "Please choose a valid date.";
  return "";
};

const computeSummary = (items) =>
  items.reduce(
    (acc, { type, amount }) => {
      if (type === "income") acc.income += amount;
      else acc.expense += amount;
      acc.balance = acc.income - acc.expense;
      return acc;
    },
    { income: 0, expense: 0, balance: 0 }
  );

const getFilteredTransactions = () => {
  const typeFilter = els.filterType.value;
  const categoryFilter = els.filterCategory.value;
  return transactions.filter((tx) => {
    const matchesType = typeFilter === "all" || tx.type === typeFilter;
    const matchesCategory = categoryFilter === "all" || tx.category === categoryFilter;
    return matchesType && matchesCategory;
  });
};

const renderSummary = () => {
  const { income, expense, balance } = computeSummary(transactions);
  els.totalIncome.textContent = formatCurrency(income);
  els.totalExpenses.textContent = formatCurrency(expense);
  els.balance.textContent = formatCurrency(balance);
};

const renderList = () => {
  const visible = getFilteredTransactions();
  els.list.innerHTML = "";
  els.emptyState.hidden = visible.length > 0;

  visible.forEach(({ id, description, amount, type, category, date }) => {
    const li = document.createElement("li");
    li.className = `tx-item ${type}`;

    const left = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = description;

    const meta = document.createElement("div");
    meta.className = "tx-meta";
    meta.textContent = `${category} · ${date} · ${type.toUpperCase()}`;
    left.append(title, meta);

    const right = document.createElement("div");
    right.className = "tx-right";

    const amt = document.createElement("span");
    amt.className = `amount ${type}`;
    amt.style.fontSize = "1rem";
    amt.textContent = `${type === "income" ? "+" : "-"}${formatCurrency(amount)}`;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-delete";
    delBtn.textContent = "Delete";
    delBtn.setAttribute("aria-label", `Delete ${description}`);
    delBtn.addEventListener("click", () => deleteTransaction(id));

    right.append(amt, delBtn);
    li.append(left, right);
    els.list.appendChild(li);
  });
};

const deleteTransaction = (id) => {
  transactions = transactions.filter((tx) => tx.id !== id);
  saveTransactions();
  renderSummary();
  renderList();
};

const exportToCsv = () => {
  if (!transactions.length) return;
  const headers = ["id", "description", "amount", "type", "category", "date"];
  const rows = transactions.map((tx) =>
    headers.map((key) => `"${String(tx[key]).replaceAll('"', '""')}"`).join(",")
  );
  const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "transactions.csv";
  a.click();
  URL.revokeObjectURL(url);
};

const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  const isDark = theme === "dark";
  els.themeToggle.textContent = isDark ? "Light Mode" : "Dark Mode";
  els.themeToggle.setAttribute("aria-pressed", String(isDark));
};

els.form.addEventListener("submit", (e) => {
  e.preventDefault();
  const entry = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    description: els.description.value,
    amount: Number(els.amount.value),
    type: els.type.value,
    category: els.category.value,
    date: els.date.value,
  };
  const validationMessage = validateInput(entry);
  if (validationMessage) {
    els.error.textContent = validationMessage;
    return;
  }
  els.error.textContent = "";
  transactions = [{ ...entry, description: entry.description.trim() }, ...transactions];
  saveTransactions();
  renderSummary();
  renderList();
  els.form.reset();
  els.date.valueAsDate = new Date();
});

els.filterType.addEventListener("change", renderList);
els.filterCategory.addEventListener("change", renderList);
els.exportCsv.addEventListener("click", exportToCsv);
els.themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
});

els.date.valueAsDate = new Date();
applyTheme(localStorage.getItem(THEME_KEY) || "light");
renderSummary();
renderList();