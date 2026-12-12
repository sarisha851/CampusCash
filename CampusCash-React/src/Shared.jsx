
import { useEffect, useState } from "react";
import { useCampusCash, CATEGORIES } from "./CampusCashContext";

// MODAL

export function Modal({ title, children, onClose }) {
  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  return (
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <h2>{title}</h2>
          <button onClick={onClose} aria-label="Close modal">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// TOAST

export function Toast() {
  const { toast, setToast } = useCampusCash();

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      setToast(null);
    }, 3000);

    return () => clearTimeout(timer);
  }, [toast, setToast]);

  if (!toast) return null;

  return (
    <div className={`toast ${toast.type}`} role="status">
      {toast.message}
      <button onClick={() => setToast(null)}>×</button>
    </div>
  );
}

// EXPENSE FORM

export function ExpenseForm({ initialData, onSave, onCancel }) {
  const [description, setDescription] = useState(
    initialData?.description || ""
  );

  const [amount, setAmount] = useState(
    initialData?.amount || ""
  );

  const [category, setCategory] = useState(
    initialData?.category || "Food"
  );

  const [needsWants, setNeedsWants] = useState(
    initialData?.needsWants || "Need"
  );

  const [date, setDate] = useState(
    initialData?.date || new Date().toISOString().slice(0, 10)
  );

  const handleSubmit = (event) => {
    event.preventDefault();

    const numericAmount = Number(amount);

    if (!description.trim()) {
      alert("Please enter a description.");
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      alert("Amount must be greater than zero.");
      return;
    }

    if (!date) {
      alert("Please select a date.");
      return;
    }

    onSave({
      description: description.trim(),
      amount: Math.round(numericAmount * 100) / 100,
      category,
      needsWants,
      date
    });
  };

  return (
    <form onSubmit={handleSubmit} className="expense-form">
      <label>
        Description
        <input
          value={description}
          maxLength="100"
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Canteen lunch"
          required
        />
      </label>

      <label>
        Amount (₹)
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
      </label>

      <label>
        Category
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>

      <label>
        Type
        <select
          value={needsWants}
          onChange={(e) => setNeedsWants(e.target.value)}
        >
          <option value="Need">Need</option>
          <option value="Want">Want</option>
        </select>
      </label>

      <label>
        Date
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </label>

      <div className="form-actions">
        <button
          type="button"
          className="button secondary"
          onClick={onCancel}
        >
          Cancel
        </button>

        <button type="submit" className="button primary">
          {initialData ? "Save Changes" : "Add Expense"}
        </button>
      </div>
    </form>
  );
}

// EXPENSE CARD

export function ExpenseCard({ expense, onEdit, onDelete }) {
  return (
    <div className="entry">
      <div className="entry-top">
        <div>
          <div className="entry-name">
            {expense.description}
          </div>

          <div className="entry-meta">
            {expense.category} · {expense.date} · {expense.needsWants}
          </div>
        </div>

        <div className="entry-amount">
          ₹{expense.amount.toFixed(2)}
        </div>
      </div>

      <div className="entry-actions">
        <button className="small-button" onClick={onEdit}>
          Edit
        </button>

        <button className="small-button delete" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
}

// PAGINATION

export function Pagination({ page, totalPages, setPage }) {
  if (totalPages <= 1) return null;

  return (
    <div className="pagination">
      <button
        disabled={page === 1}
        onClick={() => setPage(page - 1)}
      >
        Previous
      </button>

      <span>
        Page {page} of {totalPages}
      </span>

      <button
        disabled={page === totalPages}
        onClick={() => setPage(page + 1)}
      >
        Next
      </button>
    </div>
  );
}

// CURRENCY OPTIONS

const currencies = [
  { code: "INR", name: "Indian Rupee" },
  { code: "USD", name: "US Dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" },
  { code: "AUD", name: "Australian Dollar" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "JPY", name: "Japanese Yen" },
  { code: "SGD", name: "Singapore Dollar" },
  { code: "AED", name: "UAE Dirham" },
  { code: "CHF", name: "Swiss Franc" }
];

// REST API: CURRENCY EXCHANGE AND CONVERTER



export function CurrencyWidget() {
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("INR");

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [updatedDate, setUpdatedDate] = useState("");

  const currencies = [
    "USD", "INR", "EUR", "GBP", "JPY", "AUD", "CAD"
  ];

  // Convert currency using API
  const convertCurrency = async () => {
    if (!amount || Number(amount) <= 0) {
      setError("Please enter a valid amount.");
      return;
    }

    if (from === to) {
      setResult(Number(amount));
      setError("");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const url =
        `https://api.frankfurter.dev/v1/latest?amount=${amount}&base=${from}&symbols=${to}`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Conversion failed.");
      }

      const data = await response.json();

      setResult(data.rates[to]);
      setUpdatedDate(data.date);

    } catch (err) {
      setError("Unable to convert currency. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch conversion when component loads
  useEffect(() => {
    convertCurrency();
  }, []);

  // Swap currencies
  const swapCurrencies = () => {
    setFrom(to);
    setTo(from);
    setResult(null);
  };

  return (
    <div className="api-widget">

      <h3>Currency Converter</h3>
      <p className="muted">
        Convert money between different currencies.
      </p>

      <label>Enter Amount</label>
      <input
        type="number"
        min="0.01"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />

      <label>From Currency</label>
      <select
        value={from}
        onChange={(e) => {
          setFrom(e.target.value);
          setResult(null);
        }}
      >
        {currencies.map((currency) => (
          <option key={currency} value={currency}>
            {currency}
          </option>
        ))}
      </select>

      <button onClick={swapCurrencies}>
        ⇅ Swap Currencies
      </button>

      <label>To Currency</label>
      <select
        value={to}
        onChange={(e) => {
          setTo(e.target.value);
          setResult(null);
        }}
      >
        {currencies.map((currency) => (
          <option key={currency} value={currency}>
            {currency}
          </option>
        ))}
      </select>

      <button
        className="button primary"
        onClick={convertCurrency}
        disabled={loading}
      >
        Convert Currency
      </button>

      {loading && <p>Converting currency...</p>}

      {error && <p className="error-text">{error}</p>}

      {result !== null && !loading && (
        <div className="conversion-result">
          <h3>
            {Number(amount).toLocaleString()} {from}
            {" = "}
            {Number(result).toFixed(2)} {to}
          </h3>

          <p>Last updated: {updatedDate || "Not available"}</p>
        </div>
      )}

    </div>
  );
}
