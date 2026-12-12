import {useState, useEffect,useMemo,useCallback,useRef,lazy,Suspense} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Chart as ChartJS, ArcElement,Tooltip,Legend,CategoryScale,LinearScale,BarElement} from "chart.js";
import { Doughnut, Bar } from "react-chartjs-2";
import {useCampusCash,CATEGORIES} from "../CampusCashContext";
import { Modal, Toast, ExpenseForm, ExpenseCard, Pagination }from "../Shared";

const CurrencyWidget = lazy(() =>
  import("../Shared").then((module) => ({
    default: module.CurrencyWidget
  }))
);

ChartJS.register(ArcElement,Tooltip,Legend,CategoryScale,LinearScale,BarElement);

const COLORS = [
  "#6c4ab6",
  "#e7a84b",
  "#3f8f6d",
  "#d46b85",
  "#4e91c7",
  "#8a7b68",
  "#a9a0bb"
];

function money(value) {
  return "₹" + Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    expenses,
    notify,
    monthKey,
    getExpenses,
    getPocketMoney,
    addPocketMoney,
    updatePocketMoney,
    removePocketMoney,
    addExpense,
    updateExpense,
    deleteExpense,
    getBudgets,
    saveBudget,
    removeBudget,
    getSavingsGoal,
    saveSavingsGoal
  } = useCampusCash();

  const [selectedMonth, setSelectedMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [modal, setModal] = useState(null);

  const [editingExpense, setEditingExpense] = useState(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [filterCategory, setFilterCategory] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const [page, setPage] = useState(1);

  const [budgetCategory, setBudgetCategory] = useState("Food");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [monthlyBudgetInput, setMonthlyBudgetInput] = useState("");

  const [moneyAmount, setMoneyAmount] = useState("");

  const [savingsInput, setSavingsInput] = useState("");

  const searchRef = useRef(null);
  const lowBalanceAlertShown = useRef({});

  const key = monthKey(selectedMonth);

  const currentMonthExpenses = useMemo(
    () => getExpenses(key),
    [getExpenses, key]
  );

  const totalSpent = useMemo(
    () => currentMonthExpenses.reduce(
      (sum, item) => sum + item.amount,
      0
    ),
    [currentMonthExpenses]
  );

  const pocketMoney = getPocketMoney(key);

  const balance = pocketMoney - totalSpent;

  // Show one low-balance warning per month.
  useEffect(() => {
    if (pocketMoney <= 0) return;
    if (lowBalanceAlertShown.current[key]) return;

    if (balance < 0) {
      notify(
        `You have exceeded your pocket money by ${money(Math.abs(balance))}!`,
        "error"
      );
      lowBalanceAlertShown.current[key] = true;
    } else if (balance <= pocketMoney * 0.2) {
      notify(
        `Low balance alert! Only ${money(balance)} is left.`,
        "error"
      );
      lowBalanceAlertShown.current[key] = true;
    }
  }, [balance, pocketMoney, key, notify]);

  const previousDate = new Date(
    selectedMonth.getFullYear(),
    selectedMonth.getMonth() - 1,
    1
  );

  const previousKey = monthKey(previousDate);

  const previousExpenses = getExpenses(previousKey);

  const previousTotal = previousExpenses.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const monthLabel = selectedMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  const currentPath = location.pathname.split("/").pop();

  const activePage = [
    "entries",
    "budget",
    "analytics",
    "savings"
  ].includes(currentPath)
    ? currentPath
    : "overview";

  const pageTitles = {
    overview: "Overview",
    entries: "All Entries",
    budget: "Category Budgets",
    analytics: "Spending Analytics",
    savings: "Savings Goals"
  };

  const changeMonth = (direction) => {
    setSelectedMonth((previous) =>
      new Date(
        previous.getFullYear(),
        previous.getMonth() + direction,
        1
      )
    );

    setPage(1);
  };

  // Expense operations

  const openAddExpense = () => {
    setEditingExpense(null);
    setModal("expense");
  };

  const openEditExpense = (expense) => {
    setEditingExpense(expense);
    setModal("expense");
  };

  const handleExpenseSave = (formData) => {
    if (editingExpense) {
      updateExpense(editingExpense.id, formData);
    } else {
      addExpense(formData);
    }

    setModal(null);
    setEditingExpense(null);
  };

  const handleDeleteExpense = (id) => {
    if (window.confirm("Are you sure you want to delete this expense?")) {
      deleteExpense(id);
    }
  };

  // Pocket money operations

  const handleMoneySubmit = (event) => {
    event.preventDefault();

    const amount = Number(moneyAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      notify("Enter a valid amount.", "error");
      return;
    }

    if (modal === "addMoney") {
      addPocketMoney(key, amount);
    } else {
      updatePocketMoney(key, amount);
      notify("Pocket money updated!");
    }

    setMoneyAmount("");
    setModal(null);
  };

  const handleRemoveMoney = () => {
    if (pocketMoney === 0) {
      notify("No pocket money recorded.", "error");
      return;
    }

    if (window.confirm("Remove this month's pocket money?")) {
      removePocketMoney(key);
      notify("Pocket money removed!");
    }
  };

  // Category totals

  const categoryTotals = useMemo(() => {
    return currentMonthExpenses.reduce((result, expense) => {
      result[expense.category] =
        (result[expense.category] || 0) + expense.amount;

      return result;
    }, {});
  }, [currentMonthExpenses]);

  const sortedCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1]);

  // Financial insights

  const largestExpense = useMemo(() => {
    return currentMonthExpenses.reduce(
      (largest, expense) =>
        !largest || expense.amount > largest.amount
          ? expense
          : largest,
      null
    );
  }, [currentMonthExpenses]);

  const daysElapsed =
    key === monthKey(new Date())
      ? new Date().getDate()
      : new Date(
          selectedMonth.getFullYear(),
          selectedMonth.getMonth() + 1,
          0
        ).getDate();

  const dailyAverage = totalSpent / Math.max(daysElapsed, 1);

  const spendingPercentage = pocketMoney > 0
    ? (totalSpent / pocketMoney) * 100
    : 0;

  const budgets = getBudgets(key);

  const monthlyBudget = Number(budgets["__monthly__"] || 0);

  const monthlyBudgetPercentage = monthlyBudget > 0
    ? Math.min((totalSpent / monthlyBudget) * 100, 100)
    : 0;

  const monthlyBudgetRemaining = monthlyBudget - totalSpent;

  const remainingBudget = Object.entries(budgets)
    .filter(([category]) => category !== "__monthly__")
    .reduce((total, [category, limit]) => {
      return total + Math.max(
        0,
        Number(limit) - (categoryTotals[category] || 0)
      );
    }, 0);
      const filteredExpenses = useMemo(() => {
    let result = currentMonthExpenses.filter((expense) => {
      const query = debouncedSearch.toLowerCase();

      const matchesSearch =
        expense.description.toLowerCase().includes(query) ||
        expense.category.toLowerCase().includes(query);

      const matchesCategory =
        filterCategory === "all" ||
        expense.category === filterCategory;

      return matchesSearch && matchesCategory;
    });

    result = [...result];

    if (sortBy === "newest") {
      result.sort((a, b) => b.date.localeCompare(a.date));
    }

    if (sortBy === "oldest") {
      result.sort((a, b) => a.date.localeCompare(b.date));
    }

    if (sortBy === "amountHigh") {
      result.sort((a, b) => b.amount - a.amount);
    }

    if (sortBy === "amountLow") {
      result.sort((a, b) => a.amount - b.amount);
    }

    if (sortBy === "name") {
      result.sort((a, b) =>
        a.description.localeCompare(b.description)
      );
    }

    return result;
  }, [
    currentMonthExpenses,
    debouncedSearch,
    filterCategory,
    sortBy
  ]);

  const totalPages = Math.ceil(filteredExpenses.length / 5);

  const paginatedExpenses = filteredExpenses.slice(
    (page - 1) * 5,
    page * 5
  );

  // CATEGORY BUDGET OPERATIONS

  const handleMonthlyBudgetSubmit = (event) => {
    event.preventDefault();

    const amount = Number(monthlyBudgetInput);

    if (!Number.isFinite(amount) || amount <= 0) {
      notify("Enter a valid monthly spending limit.", "error");
      return;
    }

    saveBudget(key, "__monthly__", amount);
    setMonthlyBudgetInput("");
    notify("Monthly spending limit saved successfully.");
  };

  const handleBudgetSubmit = (event) => {
    event.preventDefault();

    const amount = Number(budgetAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      notify("Enter a valid budget.", "error");
      return;
    }

    saveBudget(key, budgetCategory, amount);

    setBudgetAmount("");
  };

  // SAVINGS GOALS

  const savingsGoal = getSavingsGoal(key);

  const actualSavings = Math.max(balance, 0);

  const savingsPercentage = savingsGoal > 0
    ? Math.min((actualSavings / savingsGoal) * 100, 100)
    : 0;

  const handleSavingsSubmit = (event) => {
    event.preventDefault();

    const amount = Number(savingsInput);

    if (
      savingsInput.trim() === "" ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      notify("Enter a valid savings goal.", "error");
      return;
    }

    saveSavingsGoal(key, amount);
    setSavingsInput("");
  };

  // ANALYTICS DATA

  const categoryChartData = {
    labels: sortedCategories.map(([category]) => category),

    datasets: [
      {
        data: sortedCategories.map(([, amount]) => amount),
        backgroundColor: sortedCategories.map(
          ([category]) => COLORS[CATEGORIES.indexOf(category)]
        ),
        borderWidth: 2,
        borderColor: "#ffffff"
      }
    ]
  };

  const monthlyChartData = useMemo(() => {
    const labels = [];
    const values = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date(
        selectedMonth.getFullYear(),
        selectedMonth.getMonth() - i,
        1
      );

      const month = monthKey(date);

      const total = expenses
        .filter((expense) => expense.date.slice(0, 7) === month)
        .reduce((sum, expense) => sum + expense.amount, 0);

      labels.push(
        date.toLocaleDateString("en-IN", {
          month: "short",
          year: "2-digit"
        })
      );

      values.push(total);
    }

    return {
      labels,
      datasets: [
        {
          label: "Monthly spending",
          data: values,
          backgroundColor: "#6c4ab6",
          borderRadius: 6
        }
      ]
    };
  }, [expenses, selectedMonth, monthKey]);

  const needsTotal = currentMonthExpenses
    .filter((expense) => expense.needsWants === "Need")
    .reduce((sum, expense) => sum + expense.amount, 0);

  const wantsTotal = currentMonthExpenses
    .filter((expense) => expense.needsWants === "Want")
    .reduce((sum, expense) => sum + expense.amount, 0);

  const previousDifference = totalSpent - previousTotal;

  const previousPercentage = previousTotal > 0
    ? Math.abs(previousDifference / previousTotal * 100)
    : 0;

  // Navigation

  const navItems = [
    ["overview", "Overview"],
    ["entries", "All Entries"],
    ["budget", "Budgets"],
    ["analytics", "Analytics"],
    ["savings", "Savings"]
  ];

  const user = JSON.parse(
    localStorage.getItem("campusCashCurrentUser") || "null"
  );

  const handleLogout = () => {
    localStorage.removeItem("campusCashCurrentUser");
    navigate("/login");
  };

  return (
    <div className="app">

      {/* SIDEBAR */}

      <aside className="sidebar">
        <div className="brand">
          Campus<span>Cash</span>
        </div>

        <p className="sidebar-caption">
          STUDENT EXPENSE PORTAL
        </p>

        <nav>
          {navItems.map(([path, label]) => (
            <Link
              key={path}
              to={`/app/${path}`}
              className={
                activePage === path
                  ? "nav-btn active"
                  : "nav-btn"
              }
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <p>Know where your pocket money goes.</p>

          <p className="user-name">
            {user?.name || "Student"}
          </p>

          <button className="nav-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main>
        <header className="topbar">
          <div>
            <p className="eyebrow">
              YOUR MONEY, IN CONTROL
            </p>

            <h1>{pageTitles[activePage]}</h1>
          </div>

          <div className="month-switch">
            <button
              onClick={() => changeMonth(-1)}
              aria-label="Previous month"
            >
              ‹
            </button>

            <span>{monthLabel}</span>

            <button
              onClick={() => changeMonth(1)}
              aria-label="Next month"
            >
              ›
            </button>
          </div>
        </header>

        {/* OVERVIEW */}

        {activePage === "overview" && (
          <>
            <section className="hero">
              <div>
                <p className="muted-light">
                  Pocket money left this month
                </p>

                <h2>{money(balance)}</h2>

                <div className="button-row">
                  <button
                    className="button light-button"
                    onClick={() => setModal("addMoney")}
                  >
                    + Add pocket money
                  </button>

                  <button
                    className="button ghost-button"
                    onClick={() => {
                      setMoneyAmount(String(pocketMoney));
                      setModal("editMoney");
                    }}
                  >
                    Edit
                  </button>

                  <button
                    className="button ghost-button"
                    onClick={handleRemoveMoney}
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="hero-stats">
                <div>
                  <span>Pocket money</span>
                  <strong>{money(pocketMoney)}</strong>
                </div>

                <div>
                  <span>Total spent</span>
                  <strong>{money(totalSpent)}</strong>
                </div>
              </div>
            </section>

            <div className="two-columns">
              <section className="panel">
                <h2>Where it went</h2>

                {sortedCategories.length === 0 && (
                  <p className="empty">
                    No expenses this month yet.
                  </p>
                )}

                {sortedCategories.map(([category, amount]) => (
                  <div className="category-row" key={category}>
                    <div className="category-heading">
                      <span>{category}</span>
                      <strong>{money(amount)}</strong>
                    </div>

                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width:
                            `${totalSpent > 0
                              ? amount / totalSpent * 100
                              : 0}%`
                        }}
                      />
                    </div>
                  </div>
                ))}
              </section>

              <section className="panel">
                <h2>Recent entries</h2>

                {currentMonthExpenses.length === 0 && (
                  <p className="empty">
                    Your recent expenses will appear here.
                  </p>
                )}

                {[...currentMonthExpenses]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .slice(0, 5)
                  .map((expense) => (
                    <ExpenseCard
                      key={expense.id}
                      expense={expense}
                      onEdit={() => openEditExpense(expense)}
                      onDelete={() => handleDeleteExpense(expense.id)}
                    />
                  ))}
              </section>
            </div>

            <section className="panel">
              <h2>Financial insights</h2>

              <div className="insights-grid">
                <div className="insight">
                  <span>Highest spending category</span>
                  <strong>
                    {sortedCategories[0]?.[0] || "—"}
                  </strong>
                </div>

                <div className="insight">
                  <span>Largest expense</span>
                  <strong>
                    {money(largestExpense?.amount || 0)}
                  </strong>
                  <small>
                    {largestExpense?.description || "No expenses yet"}
                  </small>
                </div>

                <div className="insight">
                  <span>Average per day</span>
                  <strong>{money(dailyAverage)}</strong>
                </div>

                <div className="insight">
                  <span>Pocket money spent</span>
                  <strong>{spendingPercentage.toFixed(1)}%</strong>
                </div>

                <div className="insight">
                  <span>Remaining category budgets</span>
                  <strong>{money(remainingBudget)}</strong>
                </div>

                <div className="insight">
                  <span>Previous month spending</span>
                  <strong>{money(previousTotal)}</strong>
                  <small>
                    {previousTotal > 0
                      ? `${previousPercentage.toFixed(1)}% ${
                          previousDifference > 0
                            ? "more"
                            : previousDifference < 0
                              ? "less"
                              : "same"
                        } than last month`
                      : "No previous-month spending"}
                  </small>
                </div>
              </div>
            </section>

            <section className="panel">
              <h2>Useful financial information</h2>
              <Suspense fallback={<p>Loading currency information...</p>}>
                <CurrencyWidget />
              </Suspense>
            </section>
          </>
        )}
                {/* ALL ENTRIES */}

        {activePage === "entries" && (
          <>
            <div className="summary-grid">
              <div className="summary-card">
                <span>Total entries</span>
                <strong>{currentMonthExpenses.length}</strong>
              </div>

              <div className="summary-card">
                <span>Total spent</span>
                <strong>{money(totalSpent)}</strong>
              </div>

              <div className="summary-card">
                <span>Average expense</span>
                <strong>
                  {money(
                    currentMonthExpenses.length
                      ? totalSpent / currentMonthExpenses.length
                      : 0
                  )}
                </strong>
              </div>
            </div>

            <section className="panel">
              <h2>Search and manage expenses</h2>

              <div className="filter-grid">
                <label>
                  Search expenses
                  <input
                    ref={searchRef}
                    type="search"
                    value={search}
                    placeholder="Search description or category"
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>

                <label>
                  Category
                  <select
                    value={filterCategory}
                    onChange={(e) => {
                      setFilterCategory(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All categories</option>

                    {CATEGORIES.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Sort by
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="amountHigh">Amount: high to low</option>
                    <option value="amountLow">Amount: low to high</option>
                    <option value="name">Description: A-Z</option>
                  </select>
                </label>
              </div>

              <p className="muted">
                Showing {filteredExpenses.length} of{" "}
                {currentMonthExpenses.length} expenses.
              </p>

              <button
                className="button primary"
                onClick={openAddExpense}
              >
                + Add expense
              </button>

              {paginatedExpenses.length === 0 && (
                <p className="empty">
                  No expenses match your search.
                </p>
              )}

              {paginatedExpenses.map((expense) => (
                <ExpenseCard
                  key={expense.id}
                  expense={expense}
                  onEdit={() => openEditExpense(expense)}
                  onDelete={() => handleDeleteExpense(expense.id)}
                />
              ))}

              <Pagination
                page={page}
                totalPages={totalPages}
                setPage={setPage}
              />
            </section>
          </>
        )}

        {/* CATEGORY BUDGETS */}

        {activePage === "budget" && (
          <section className="panel">
            <h2>Monthly Budget Planner</h2>

            <p className="muted">
              Set an overall monthly spending limit and separate limits for each category.
            </p>

            <div className="monthly-budget-card">
              <h3>Overall monthly spending limit</h3>

              <form
                className="budget-form"
                onSubmit={handleMonthlyBudgetSubmit}
              >
                <label>
                  Monthly limit (₹)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={monthlyBudgetInput}
                    onChange={(e) => setMonthlyBudgetInput(e.target.value)}
                    placeholder={monthlyBudget ? String(monthlyBudget) : "Enter monthly limit"}
                    required
                  />
                </label>

                <button className="button primary">
                  Save monthly limit
                </button>
              </form>

              {monthlyBudget > 0 ? (
                <>
                  <div className="budget-head">
                    <strong>{money(totalSpent)} spent of {money(monthlyBudget)}</strong>
                    <span className={monthlyBudgetRemaining < 0 ? "budget-status over" : "budget-status"}>
                      {monthlyBudgetRemaining < 0
                        ? `Over by ${money(Math.abs(monthlyBudgetRemaining))}`
                        : `${money(monthlyBudgetRemaining)} remaining`}
                    </span>
                  </div>

                  <div className="monthly-progress-track">
                    <div
                      className={`progress-fill ${totalSpent > monthlyBudget ? "budget-fill-over" : ""}`}
                      style={{ width: `${monthlyBudgetPercentage}%` }}
                    />
                  </div>

                  <p className="budget-note">
                    {monthlyBudgetPercentage.toFixed(1)}% of your monthly limit used
                  </p>
                </>
              ) : (
                <p className="muted">You have not set an overall monthly limit yet.</p>
              )}
            </div>

            <h3>Category-wise budgets</h3>

            <form
              className="budget-form"
              onSubmit={handleBudgetSubmit}
            >
              <label>
                Category
                <select
                  value={budgetCategory}
                  onChange={(e) => setBudgetCategory(e.target.value)}
                >
                  {CATEGORIES.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>

              <label>
                Monthly limit (₹)
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={budgetAmount}
                  onChange={(e) => setBudgetAmount(e.target.value)}
                  required
                />
              </label>

              <button className="button primary">
                Save budget
              </button>
            </form>

            {Object.entries(budgets)
              .filter(([category]) => category !== "__monthly__")
              .map(([category, limit]) => {
              const spent = categoryTotals[category] || 0;
              const remaining = limit - spent;
              const over = spent > limit;

              return (
                <div className="budget-card" key={category}>
                  <div className="budget-head">
                    <strong>{category}</strong>

                    <span className={over ? "budget-status over" : "budget-status"}>
                      {over
                        ? `Over by ${money(spent - limit)}`
                        : `${money(remaining)} remaining`}
                    </span>
                  </div>

                  <div className="progress-track">
                    <div
                      className={`progress-fill ${over ? "budget-fill-over" : ""}`}
                      style={{
                        width: `${Math.min(spent / limit * 100, 100)}%`
                      }}
                    />
                  </div>

                  <p className="budget-note">
                    Spent {money(spent)} of {money(limit)}
                  </p>

                  <div className="budget-actions">
                    <button
                      className="small-button"
                      onClick={() => {
                        setBudgetCategory(category);
                        setBudgetAmount(String(limit));
                      }}
                    >
                      Edit limit
                    </button>

                    <button
                      className="small-button delete"
                      onClick={() => {
                        if (window.confirm(`Remove ${category} budget?`)) {
                          removeBudget(key, category);
                        }
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}
                {/* ANALYTICS */}

       
        {/* ANALYTICS */}

        {activePage === "analytics" && (
          <>
            {/* SUMMARY CARDS */}

            <div className="summary-grid">
              <div className="summary-card">
                <span>Total spending</span>
                <strong>{money(totalSpent)}</strong>
                <small>{monthLabel}</small>
              </div>

              <div className="summary-card">
                <span>Number of expenses</span>
                <strong>{currentMonthExpenses.length}</strong>
                <small>Recorded entries</small>
              </div>

              <div className="summary-card">
                <span>Average expense</span>
                <strong>
                  {money(
                    currentMonthExpenses.length > 0
                      ? totalSpent / currentMonthExpenses.length
                      : 0
                  )}
                </strong>
                <small>Per transaction</small>
              </div>

              <div className="summary-card">
                <span>Remaining balance</span>
                <strong>{money(balance)}</strong>
                <small>From pocket money</small>
              </div>
            </div>

            {/* CATEGORY CHART */}

            <section className="panel">
              <h2>Category-wise Spending</h2>
              <p className="muted">
                See which categories take the largest part of your pocket money.
              </p>

              {sortedCategories.length === 0 ? (
                <p className="empty">
                  No expenses available. Add expenses to see your analytics.
                </p>
              ) : (
                <>
                  <div className="chart-container">
                    <Doughnut
                      data={categoryChartData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: {
                            position: "bottom"
                          }
                        }
                      }}
                    />
                  </div>

                  <div className="analytics-category-list">
                    {sortedCategories.map(([category, amount], index) => (
                      <div className="analytics-category" key={category}>
                        <div className="analytics-category-heading">
                          <span>
                            <span
                              className="category-dot"
                              style={{
                                backgroundColor:
                                  COLORS[CATEGORIES.indexOf(category)] || "#999"
                              }}
                            />
                            {category}
                          </span>

                          <strong>{money(amount)}</strong>
                        </div>

                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${totalSpent > 0 ? (amount / totalSpent) * 100 : 0}%`,
                              backgroundColor:
                                COLORS[CATEGORIES.indexOf(category)] || "#999"
                            }}
                          />
                        </div>

                        <small>
                          {totalSpent > 0
                            ? ((amount / totalSpent) * 100).toFixed(1)
                            : 0}% of total spending
                        </small>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* MONTHLY CHART */}

            <section className="panel">
              <h2>Monthly Spending Trend</h2>
              <p className="muted">
                Compare your spending over the last six months.
              </p>

              <div className="chart-container">
                <Bar
                  data={monthlyChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        display: true,
                        position: "bottom"
                      }
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: {
                          callback: (value) => "₹" + value
                        }
                      }
                    }
                  }}
                />
              </div>
            </section>

            {/* MONTHLY COMPARISON */}

            <section className="panel">
              <h2>Monthly Comparison</h2>

              <div className="two-columns">
                <div className="insight">
                  <span>Current month</span>
                  <strong>{money(totalSpent)}</strong>
                  <small>{monthLabel}</small>
                </div>

                <div className="insight">
                  <span>Previous month</span>
                  <strong>{money(previousTotal)}</strong>
                  <small>
                    {previousDate.toLocaleDateString("en-IN", {
                      month: "long",
                      year: "numeric"
                    })}
                  </small>
                </div>
              </div>

              <div className="comparison-result">
                {previousTotal === 0 ? (
                  <p>No previous month spending data available.</p>
                ) : previousDifference > 0 ? (
                  <p className="error-text">
                    Your spending increased by {money(previousDifference)}
                    {" "}({previousPercentage.toFixed(1)}%) compared with last month.
                  </p>
                ) : previousDifference < 0 ? (
                  <p className="success-text">
                    Great! Your spending decreased by {money(Math.abs(previousDifference))}
                    {" "}({previousPercentage.toFixed(1)}%) compared with last month.
                  </p>
                ) : (
                  <p>Your spending is the same as last month.</p>
                )}
              </div>
            </section>

            {/* NEEDS VS WANTS */}

            <section className="panel">
              <h2>Needs vs. Wants</h2>
              <p className="muted">
                Understand how much you spend on essential and non-essential items.
              </p>

              <div className="two-columns">
                <div className="insight">
                  <span>Needs</span>
                  <strong>{money(needsTotal)}</strong>
                  <small>
                    {totalSpent > 0
                      ? ((needsTotal / totalSpent) * 100).toFixed(1)
                      : 0}% of total spending
                  </small>
                </div>

                <div className="insight">
                  <span>Wants</span>
                  <strong>{money(wantsTotal)}</strong>
                  <small>
                    {totalSpent > 0
                      ? ((wantsTotal / totalSpent) * 100).toFixed(1)
                      : 0}% of total spending
                  </small>
                </div>
              </div>

              <div className="needs-wants-bar">
                <div
                  className="needs-bar"
                  style={{
                    width: `${totalSpent > 0 ? (needsTotal / totalSpent) * 100 : 0}%`
                  }}
                />

                <div
                  className="wants-bar"
                  style={{
                    width: `${totalSpent > 0 ? (wantsTotal / totalSpent) * 100 : 0}%`
                  }}
                />
              </div>
            </section>

            {/* TOP SPENDING CATEGORY */}

            <section className="panel">
              <h2>Spending Insights</h2>

              <div className="insights-grid">
                <div className="insight">
                  <span>Highest spending category</span>
                  <strong>{sortedCategories[0]?.[0] || "None"}</strong>
                  <small>
                    {money(sortedCategories[0]?.[1] || 0)}
                  </small>
                </div>

                <div className="insight">
                  <span>Largest single expense</span>
                  <strong>{money(largestExpense?.amount || 0)}</strong>
                  <small>
                    {largestExpense?.description || "No expenses recorded"}
                  </small>
                </div>

                <div className="insight">
                  <span>Daily average spending</span>
                  <strong>{money(dailyAverage)}</strong>
                  <small>Based on days elapsed in the month</small>
                </div>

                <div className="insight">
                  <span>Monthly budget remaining</span>
                  <strong>
                    {monthlyBudget > 0
                      ? money(monthlyBudgetRemaining)
                      : "Not set"}
                  </strong>
                  <small>
                    {monthlyBudget > 0
                      ? "Based on your overall monthly limit"
                      : "Set a budget in the Budgets section"}
                  </small>
                </div>
              </div>
            </section>
          </>
        )}


        {/* SAVINGS */}

        {activePage === "savings" && (
          <section className="panel">
            <h2>Monthly savings goal</h2>

            <p className="muted">
              Set a monthly target and track your progress.
            </p>

            <form onSubmit={handleSavingsSubmit}>
              <label>
                Savings goal (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={savingsInput}
                  onChange={(e) => setSavingsInput(e.target.value)}
                  placeholder="Enter savings goal"
                />
              </label>

              <button className="button primary">
                Save savings goal
              </button>
            </form>

            <div className="insights-grid savings-grid">
              <div className="insight">
                <span>Savings goal</span>
                <strong>{money(savingsGoal)}</strong>
              </div>

              <div className="insight">
                <span>Actual savings</span>
                <strong>{money(actualSavings)}</strong>
              </div>

              <div className="insight">
                <span>Still needed</span>
                <strong>{money(Math.max(savingsGoal - actualSavings, 0))}</strong>
              </div>
            </div>

            <div className="progress-track savings-track">
              <div
                className="progress-fill"
                style={{ width: `${savingsPercentage}%` }}
              />
            </div>

            <p className="muted">
              {savingsPercentage.toFixed(1)}% of savings goal achieved
            </p>

            <p className="success-text">
              {savingsGoal === 0
                ? "Set a goal to start tracking savings."
                : actualSavings >= savingsGoal
                  ? "Congratulations! You reached your savings goal."
                  : balance < 0
                    ? "Your expenses exceed your pocket money."
                    : `${money(savingsGoal - actualSavings)} more needed.`}
            </p>
          </section>
        )}

        <footer>CampusCash · Made for students</footer>
      </main>

      {/* MOBILE NAVIGATION */}

      <nav className="mobile-nav">
        {navItems.map(([path, label]) => (
          <Link
            key={path}
            to={`/app/${path}`}
            className={activePage === path ? "nav-btn active" : "nav-btn"}
          >
            {label}
          </Link>
        ))}
      </nav>

      {/* EXPENSE MODAL */}

      {modal === "expense" && (
        <Modal
          title={editingExpense ? "Edit expense" : "Add an expense"}
          onClose={() => setModal(null)}
        >
          <ExpenseForm
            initialData={editingExpense}
            onSave={handleExpenseSave}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}

      {/* POCKET MONEY MODAL */}

      {(modal === "addMoney" || modal === "editMoney") && (
        <Modal
          title={
            modal === "addMoney"
              ? "Add pocket money"
              : "Edit pocket money"
          }
          onClose={() => setModal(null)}
        >
          <form onSubmit={handleMoneySubmit}>
            <label>
              Amount (₹)
              <input
                type="number"
                min={modal === "addMoney" ? "0.01" : "0"}
                step="0.01"
                value={moneyAmount}
                onChange={(e) => setMoneyAmount(e.target.value)}
                required
              />
            </label>

            <button className="button primary">
              Save
            </button>
          </form>
        </Modal>
      )}

      <Toast />
    </div>
  );
}

export default Dashboard;