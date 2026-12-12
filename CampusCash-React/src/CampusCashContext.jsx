
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback
} from "react";

const CampusCashContext = createContext();

export const CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Education",
  "Entertainment",
  "Bills",
  "Other"
];

const STORAGE_KEY = "campusCashDataV2";

function loadInitialData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return {
        expenses: [],
        pocketMoneyByMonth: {},
        budgetsByMonth: {},
        savingsGoalsByMonth: {}
      };
    }

    const data = JSON.parse(saved);

    return {
      expenses: Array.isArray(data.expenses)
        ? data.expenses.map((expense) => ({
            ...expense,
            id: expense.id || crypto.randomUUID(),
            amount: Number(expense.amount) || 0,
            category: CATEGORIES.includes(expense.category)
              ? expense.category
              : "Other",
            needsWants: expense.needsWants === "Want"
              ? "Want"
              : "Need"
          }))
        : [],

      pocketMoneyByMonth: data.pocketMoneyByMonth ||
        (data.pocketMoney != null
          ? {
              [new Date().toISOString().slice(0, 7)]:
                Number(data.pocketMoney) || 0
            }
          : {}),

      budgetsByMonth: data.budgetsByMonth || {},
      savingsGoalsByMonth: data.savingsGoalsByMonth || {}
    };
  } catch (error) {
    console.error("Unable to load CampusCash data:", error);

    return {
      expenses: [],
      pocketMoneyByMonth: {},
      budgetsByMonth: {},
      savingsGoalsByMonth: {}
    };
  }
}

export function CampusCashProvider({ children }) {
  const [data, setData] = useState(loadInitialData);

  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error("Unable to save data:", error);
      setToast({
        message: "Unable to save data. Check browser storage.",
        type: "error"
      });
    }
  }, [data]);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  const monthKey = useCallback((date = new Date()) => {
    return (
      date.getFullYear() +
      "-" +
      String(date.getMonth() + 1).padStart(2, "0")
    );
  }, []);

  const getExpenses = useCallback(
    (month) => {
      return data.expenses.filter(
        (expense) => expense.date?.slice(0, 7) === month
      );
    },
    [data.expenses]
  );

  const getPocketMoney = useCallback(
    (month) => {
      return Number(data.pocketMoneyByMonth[month]) || 0;
    },
    [data.pocketMoneyByMonth]
  );

  const addPocketMoney = (month, amount) => {
    setData((previous) => ({
      ...previous,
      pocketMoneyByMonth: {
        ...previous.pocketMoneyByMonth,
        [month]:
          (Number(previous.pocketMoneyByMonth[month]) || 0) + amount
      }
    }));
  };

  const updatePocketMoney = (month, amount) => {
    setData((previous) => ({
      ...previous,
      pocketMoneyByMonth: {
        ...previous.pocketMoneyByMonth,
        [month]: amount
      }
    }));
  };

  const removePocketMoney = (month) => {
    updatePocketMoney(month, 0);
  };

  const addExpense = (expense) => {
    setData((previous) => ({
      ...previous,
      expenses: [
        ...previous.expenses,
        {
          ...expense,
          id: crypto.randomUUID()
        }
      ]
    }));

    notify("Expense added successfully!");
  };

  const updateExpense = (id, updatedExpense) => {
    setData((previous) => ({
      ...previous,
      expenses: previous.expenses.map((expense) =>
        expense.id === id
          ? { ...expense, ...updatedExpense }
          : expense
      )
    }));

    notify("Expense updated successfully!");
  };

  const deleteExpense = (id) => {
    setData((previous) => ({
      ...previous,
      expenses: previous.expenses.filter(
        (expense) => expense.id !== id
      )
    }));

    notify("Expense deleted successfully!");
  };

  const getBudgets = useCallback(
    (month) => data.budgetsByMonth[month] || {},
    [data.budgetsByMonth]
  );

  const saveBudget = (month, category, amount) => {
    setData((previous) => ({
      ...previous,
      budgetsByMonth: {
        ...previous.budgetsByMonth,
        [month]: {
          ...(previous.budgetsByMonth[month] || {}),
          [category]: amount
        }
      }
    }));

    notify("Budget saved successfully!");
  };

  const removeBudget = (month, category) => {
    setData((previous) => {
      const updated = { ...(previous.budgetsByMonth[month] || {}) };

      delete updated[category];

      return {
        ...previous,
        budgetsByMonth: {
          ...previous.budgetsByMonth,
          [month]: updated
        }
      };
    });

    notify("Budget removed!");
  };

  const getSavingsGoal = (month) => {
    return Number(data.savingsGoalsByMonth[month]) || 0;
  };

  const saveSavingsGoal = (month, amount) => {
    setData((previous) => ({
      ...previous,
      savingsGoalsByMonth: {
        ...previous.savingsGoalsByMonth,
        [month]: amount
      }
    }));

    notify("Savings goal updated!");
  };

  const value = {
    expenses: data.expenses,
    toast,
    setToast,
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
  };

  return (
    <CampusCashContext.Provider value={value}>
      {children}
    </CampusCashContext.Provider>
  );
}

export function useCampusCash() {
  return useContext(CampusCashContext);
}
