
const screens = {
  login: document.getElementById("login-screen"),
  register: document.getElementById("register-screen"),
  dashboard: document.getElementById("dashboard-screen"),
};

function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove("active"));
  screens[name].classList.add("active");
}


document.getElementById("to-register").onclick = () => showScreen("register");
document.getElementById("to-login").onclick = () => showScreen("login");

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const logoutBtn = document.getElementById("logout-btn");



const USERS_KEY = "bt_users_v1";
const SESSION_KEY = "bt_session_v1";

let users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
let sessionUser = localStorage.getItem(SESSION_KEY) || null;

function key(k) {
  return `${sessionUser}_${k}`;
}

let categories = [];
let expenses = [];
let salary = 0;


function loadUserData() {
  categories = JSON.parse(localStorage.getItem(key("categories")) || "[]");
  expenses = JSON.parse(localStorage.getItem(key("expenses")) || "[]");
  salary = parseFloat(localStorage.getItem(key("salary")) || "0") || 0;
}

function saveUserData() {
  localStorage.setItem(key("categories"), JSON.stringify(categories));
  localStorage.setItem(key("expenses"), JSON.stringify(expenses));
  localStorage.setItem(key("salary"), salary);
}


loginForm.onsubmit = e => {
  e.preventDefault();

  let u = document.getElementById("login-username").value.trim();
  let p = document.getElementById("login-password").value;

  let user = users.find(x => x.username === u && x.password === p);
  if (!user) return alert("Invalid username or password");

  sessionUser = u;
  localStorage.setItem(SESSION_KEY, u);

  loadUserData();
  renderAll();
  showScreen("dashboard");
};


registerForm.onsubmit = e => {
  e.preventDefault();

  let u = document.getElementById("reg-username").value.trim();
  let p = document.getElementById("reg-password").value;
  let p2 = document.getElementById("reg-password2").value;

  if (!u || !p) return alert("All fields required");
  if (p !== p2) return alert("Passwords do not match");
  if (users.some(x => x.username === u)) return alert("Username already exists");

  users.push({ username: u, password: p });
  localStorage.setItem(USERS_KEY, JSON.stringify(users));

  alert("Account created!");
  showScreen("login");
};


logoutBtn.onclick = () => {
  localStorage.removeItem(SESSION_KEY);
  sessionUser = null;
  showScreen("login");
};


const salaryInput = document.getElementById("salary-input");
const categoriesContainer = document.getElementById("categories-container");
const expCategory = document.getElementById("exp-category");
const expAmount = document.getElementById("exp-amount");
const expMonth = document.getElementById("exp-month");
const expenseTable = document.getElementById("expense-table");
const barMonth = document.getElementById("bar-month");

expMonth.value = new Date().toISOString().slice(0, 7);


document.getElementById("save-salary").onclick = () => {
  salary = parseFloat(salaryInput.value) || 0;
  saveUserData();
  alert("Salary saved!");
  updateCharts();
};


document.getElementById("add-category").onclick = () => {
  categories.push({ name: "", budget: 0 });
  saveUserData();
  renderCategories();
  renderCategoryDropdown();
  updateCharts();
};

function renderCategories() {
  categoriesContainer.innerHTML = "";

  categories.forEach((c, i) => {
    const row = document.createElement("div");
    row.style.cssText = "display:grid; grid-template-columns:1fr 100px 60px; gap:8px;";

    row.innerHTML = `
      <input value="${c.name}" placeholder="Category">
      <input type="number" value="${c.budget}" placeholder="Budget">
      <button class="btn delete small">X</button>
    `;

    const [nameInput, budgetInput, delBtn] = row.children;

    nameInput.oninput = e => {
      categories[i].name = e.target.value;
      saveUserData();
      renderCategoryDropdown();
      updateCharts();
    };

    budgetInput.oninput = e => {
      categories[i].budget = parseFloat(e.target.value) || 0;
      saveUserData();
      updateCharts();
    };

    delBtn.onclick = () => {
      categories.splice(i, 1);
      saveUserData();
      renderCategories();
      renderCategoryDropdown();
      updateCharts();
    };

    categoriesContainer.appendChild(row);
  });
}

function renderCategoryDropdown() {
  expCategory.innerHTML = "";
  categories
    .filter(c => c.name.trim())
    .forEach(c => {
      let o = document.createElement("option");
      o.value = c.name;
      o.textContent = c.name;
      expCategory.appendChild(o);
    });
}


document.getElementById("add-expense").onclick = () => {
  let amount = parseFloat(expAmount.value);
  let category = expCategory.value;
  let month = expMonth.value;

  if (!amount || amount <= 0) return alert("Invalid amount");
  if (!category) return alert("Select category");
  if (!month) return alert("Select month");

  expenses.push({ amount, category, month });
  saveUserData();
  renderExpenses();
  updateCharts();
  expAmount.value = "";
};

function renderExpenses() {
  expenseTable.innerHTML = "";

  expenses.forEach((ex, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${ex.amount.toFixed(2)}</td>
      <td>${ex.category}</td>
      <td>${ex.month}</td>
      <td><button class="btn delete small">Delete</button></td>
    `;

    tr.querySelector("button").onclick = () => {
      expenses.splice(i, 1);
      saveUserData();
      renderExpenses();
      updateCharts();
    };

    expenseTable.appendChild(tr);
  });
}


let pieChart, barChart;

function initCharts() {
  pieChart = new Chart(document.getElementById("pieChart"), {
    type: "pie",
    data: { labels: [], datasets: [{ data: [], backgroundColor: [] }] }
  });

  barChart = new Chart(document.getElementById("barChart"), {
    type: "bar",
    data: {
      labels: [],
      datasets: [
        { label: "Budget", data: [], backgroundColor: "rgba(0,123,255,0.7)" },
        { label: "Spent", data: [], backgroundColor: "rgba(255,99,132,0.7)" }
      ]
    },
    options: { responsive: true, scales: { y: { beginAtZero: true } } }
  });
}

function updateCharts() {
 
  let totals = {};
  categories.forEach(c => totals[c.name] = 0);
  expenses.forEach(e => totals[e.category] += e.amount);

  pieChart.data.labels = Object.keys(totals);
  pieChart.data.datasets[0].data = Object.values(totals);
  pieChart.data.datasets[0].backgroundColor =
    pieChart.data.labels.map(() => `hsl(${Math.random() * 360}, 70%, 60%)`);
  pieChart.update();

  
  let month = barMonth.value || new Date().toISOString().slice(0, 7);
  barMonth.value = month;

 
  barMonth.innerHTML = "";
  let uniqueMonths = [...new Set(expenses.map(e => e.month))];
  uniqueMonths.forEach(m => {
    let opt = document.createElement("option");
    opt.value = m;
    opt.textContent = m;
    barMonth.appendChild(opt);
  });

  let spentByCat = {};
  categories.forEach(c => spentByCat[c.name] = 0);
  expenses
    .filter(e => e.month === month)
    .forEach(e => spentByCat[e.category] += e.amount);

  barChart.data.labels = categories.map(c => c.name);
  barChart.data.datasets[0].data = categories.map(c => c.budget);
  barChart.data.datasets[1].data = categories.map(c => spentByCat[c.name]);
  barChart.update();
}

barMonth.onchange = updateCharts;


function renderAll() {
  salaryInput.value = salary;
  renderCategories();
  renderCategoryDropdown();
  renderExpenses();
  updateCharts();
}

initCharts();

if (sessionUser) {
  loadUserData();
  renderAll();
  showScreen("dashboard");
} else {
  showScreen("login");
}
