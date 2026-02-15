const STORAGE_KEY = "budget-tracker-data";

const expenseForm = document.querySelector("#expense-form");
const expenseList = document.querySelector("#expense-list");
const template = document.querySelector("#expense-item-template");
const saveBudgetBtn = document.querySelector("#save-budget-btn");
const clearExpensesBtn = document.querySelector("#clear-expenses-btn");
const budgetInput = document.querySelector("#monthly-budget");

const budgetValue = document.querySelector("#budget-value");
const spentValue = document.querySelector("#spent-value");
const remainingValue = document.querySelector("#remaining-value");

const state = loadState();

setDefaultDate();
render();

saveBudgetBtn.addEventListener("click", () => {
  const nextBudget = Number.parseFloat(budgetInput.value);

  if (!Number.isFinite(nextBudget) || nextBudget < 0) {
    window.alert("Please enter a valid monthly budget.");
    return;
  }

  state.budget = round(nextBudget);
  saveState();
  render();
  budgetInput.value = "";
});

expenseForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(expenseForm);
  const description = String(formData.get("description") || "").trim();
  const category = String(formData.get("category") || "Other");
  const date = String(formData.get("date") || "");
  const amount = Number.parseFloat(String(formData.get("amount") || "0"));

  if (!description || !Number.isFinite(amount) || amount <= 0 || !date) {
    window.alert("Please fill out all fields with valid values.");
    return;
  }

  state.expenses.unshift({
    id: crypto.randomUUID(),
    description,
    category,
    date,
    amount: round(amount)
  });

  saveState();
  render();
  expenseForm.reset();
  setDefaultDate();
});

expenseList.addEventListener("click", (event) => {
  const button = event.target.closest("button.delete-btn");

  if (!button) {
    return;
  }

  const expenseId = button.dataset.id;
  state.expenses = state.expenses.filter((expense) => expense.id !== expenseId);
  saveState();
  render();
});

clearExpensesBtn.addEventListener("click", () => {
  if (state.expenses.length === 0) {
    return;
  }

  const shouldClear = window.confirm("Remove all saved expenses?");
  if (!shouldClear) {
    return;
  }

  state.expenses = [];
  saveState();
  render();
});

function render() {
  const spent = round(state.expenses.reduce((sum, expense) => sum + expense.amount, 0));
  const remaining = round(state.budget - spent);

  budgetValue.textContent = currency(state.budget);
  spentValue.textContent = currency(spent);
  remainingValue.textContent = currency(remaining);
  remainingValue.classList.toggle("negative", remaining < 0);
  remainingValue.classList.toggle("positive", remaining >= 0);

  expenseList.innerHTML = "";

  if (state.expenses.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "expense-meta";
    emptyItem.textContent = "No expenses yet. Add your first expense above.";
    expenseList.appendChild(emptyItem);
    return;
  }

  state.expenses.forEach((expense) => {
    const node = template.content.firstElementChild.cloneNode(true);
    node.querySelector(".expense-description").textContent = expense.description;
    node.querySelector(".expense-meta").textContent = `${expense.category} • ${formatDate(expense.date)}`;
    node.querySelector(".expense-amount").textContent = currency(expense.amount);

    const deleteBtn = node.querySelector(".delete-btn");
    deleteBtn.dataset.id = expense.id;

    expenseList.appendChild(node);
  });
}

function setDefaultDate() {
  const dateInput = document.querySelector("#date");
  dateInput.value = new Date().toISOString().slice(0, 10);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { budget: 0, expenses: [] };
    }

    const parsed = JSON.parse(raw);

    return {
      budget: Number.isFinite(parsed.budget) ? parsed.budget : 0,
      expenses: Array.isArray(parsed.expenses)
        ? parsed.expenses.filter(isValidExpense)
        : []
    };
  } catch {
    return { budget: 0, expenses: [] };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function currency(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(amount);
}

function formatDate(isoDate) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function isValidExpense(expense) {
  return (
    expense
    && typeof expense.id === "string"
    && typeof expense.description === "string"
    && typeof expense.category === "string"
    && typeof expense.date === "string"
    && Number.isFinite(expense.amount)
  );
}

function round(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
