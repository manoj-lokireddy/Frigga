import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE = 'http://localhost:5000/api';
const CATEGORIES = ['food', 'transport', 'utilities', 'entertainment', 'shopping', 'health', 'other'];

export default function App() {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [txForm, setTxForm] = useState({
    description: '',
    amount: '',
    txType: 'expense',
    category: 'food',
    date: new Date().toISOString().slice(0, 10),
  });

  const [budgetForm, setBudgetForm] = useState({
    category: 'food',
    amount: '',
    period: currentMonth,
  });

  const fetchAllData = async (month = selectedMonth) => {
    setLoading(true);
    setError('');
    try {
      const [txRes, budgetRes, summaryRes] = await Promise.all([
        axios.get(`${API_BASE}/transactions`),
        axios.get(`${API_BASE}/budgets`),
        axios.get(`${API_BASE}/summary?month=${month}`),
      ]);
      setTransactions(txRes.data.data || []);
      setBudgets(budgetRes.data.data || []);
      setSummary(summaryRes.data.data || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to connect to SpendWise server. Is port 5000 running?');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData(selectedMonth);
    setBudgetForm((prev) => ({ ...prev, period: selectedMonth }));
  }, [selectedMonth]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const matchesMonth = !selectedMonth || (t.date && t.date.startsWith(selectedMonth));
      const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;
      const matchesType =
        typeFilter === 'all' ||
        (typeFilter === 'income' && t.amount > 0) ||
        (typeFilter === 'expense' && t.amount < 0);
      return matchesMonth && matchesCategory && matchesType;
    });
  }, [transactions, selectedMonth, categoryFilter, typeFilter]);

  const categorySpendMap = useMemo(() => {
    const map = {};
    transactions.forEach((t) => {
      if (t.date && t.date.startsWith(selectedMonth) && t.amount < 0) {
        map[t.category] = (map[t.category] || 0) + Math.abs(t.amount);
      }
    });
    return map;
  }, [transactions, selectedMonth]);

  const monthBudgets = useMemo(
    () => budgets.filter((b) => b.period === selectedMonth),
    [budgets, selectedMonth]
  );

  const handleTransactionSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const numericAmount = Math.abs(parseFloat(txForm.amount));
    if (!txForm.description.trim() || isNaN(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid description and positive amount.');
      return;
    }

    const signedAmount = txForm.txType === 'expense' ? -numericAmount : numericAmount;
    const payload = {
      description: txForm.description.trim(),
      amount: signedAmount,
      category: txForm.category,
      date: txForm.date,
    };

    try {
      if (editingId) {
        await axios.put(`${API_BASE}/transactions/${editingId}`, payload);
        setEditingId(null);
      } else {
        await axios.post(`${API_BASE}/transactions`, payload);
      }
      setTxForm({
        description: '',
        amount: '',
        txType: 'expense',
        category: 'food',
        date: new Date().toISOString().slice(0, 10),
      });
      fetchAllData(selectedMonth);
    } catch (err) {
      setError(err.response?.data?.errors?.join(', ') || err.response?.data?.message || 'Error saving transaction');
    }
  };

  const handleEditClick = (tx) => {
    setEditingId(tx._id);
    setTxForm({
      description: tx.description,
      amount: Math.abs(tx.amount),
      txType: tx.amount < 0 ? 'expense' : 'income',
      category: tx.category,
      date: tx.date ? tx.date.slice(0, 10) : new Date().toISOString().slice(0, 10),
    });
  };

  const handleDeleteTransaction = async (id) => {
    try {
      await axios.delete(`${API_BASE}/transactions/${id}`);
      fetchAllData(selectedMonth);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete transaction');
    }
  };

  const handleBudgetSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const limit = parseFloat(budgetForm.amount);
    if (isNaN(limit) || limit <= 0) {
      setError('Budget limit must be a positive number.');
      return;
    }

    try {
      const existing = budgets.find(
        (b) => b.category === budgetForm.category && b.period === budgetForm.period
      );
      if (existing) {
        await axios.put(`${API_BASE}/budgets/${existing._id}`, { amount: limit });
      } else {
        await axios.post(`${API_BASE}/budgets`, {
          category: budgetForm.category,
          amount: limit,
          period: budgetForm.period,
        });
      }
      setBudgetForm((prev) => ({ ...prev, amount: '' }));
      fetchAllData(selectedMonth);
    } catch (err) {
      setError(err.response?.data?.errors?.join(', ') || err.response?.data?.message || 'Error saving budget');
    }
  };

  const handleExportCsv = () => {
    const newline = String.fromCharCode(10);
    const headers = ['Date', 'Description', 'Category', 'Type', 'Amount'];
    const rows = filteredTransactions.map((t) => [
      t.date,
      `"${t.description.split('"').join('""')}"`,
      t.category,
      t.amount >= 0 ? 'Income' : 'Expense',
      t.amount,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join(newline);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `spendwise-${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const income = summary?.transactionSummary?.income || 0;
  const expenses = summary?.transactionSummary?.expenses || 0;
  const net = summary?.transactionSummary?.net || 0;

  return (
    <div className="container">
      <header className="header">
        <div>
          <h1>SpendWise</h1>
          <p className="subtitle">Personal Expense &amp; Monthly Budget Manager</p>
        </div>
        <div className="header-controls">
          <label>
            Month:{' '}
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            />
          </label>
          <button className="btn-secondary" onClick={handleExportCsv}>
            Export CSV
          </button>
        </div>
      </header>

      {error && <div className="alert-error">{error}</div>}

      <section className="metrics-grid">
        <div className="card metric-card">
          <span className="metric-label">Total Income</span>
          <strong className="metric-value income">INR {income.toLocaleString()}</strong>
        </div>
        <div className="card metric-card">
          <span className="metric-label">Total Expenses</span>
          <strong className="metric-value expense">INR {expenses.toLocaleString()}</strong>
        </div>
        <div className="card metric-card">
          <span className="metric-label">Net Balance</span>
          <strong className={`metric-value ${net >= 0 ? 'income' : 'expense'}`}>
            INR {net.toLocaleString()}
          </strong>
        </div>
        <div className="card metric-card">
          <span className="metric-label">Total Budgeted</span>
          <strong className="metric-value">
            INR {(summary?.budgetSummary?.totalBudgeted || 0).toLocaleString()}
          </strong>
        </div>
      </section>

      <div className="main-grid">
        <div className="left-col">
          <section className="card">
            <h2>{editingId ? 'Edit Transaction' : 'Add Transaction'}</h2>
            <form onSubmit={handleTransactionSubmit} className="form-stack">
              <input
                type="text"
                placeholder="Description (e.g., Groceries, Salary)"
                value={txForm.description}
                onChange={(e) => setTxForm({ ...txForm, description: e.target.value })}
                required
              />
              <div className="form-row">
                <select
                  value={txForm.txType}
                  onChange={(e) => setTxForm({ ...txForm, txType: e.target.value })}
                >
                  <option value="expense">Expense (-)</option>
                  <option value="income">Income (+)</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="Amount"
                  value={txForm.amount}
                  onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                  required
                />
              </div>
              <div className="form-row">
                <select
                  value={txForm.category}
                  onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c.charAt(0).toUpperCase() + c.slice(1)}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={txForm.date}
                  onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                  required
                />
              </div>
              <div className="form-row">
                <button type="submit" className="btn-primary">
                  {editingId ? 'Update Transaction' : 'Add Transaction'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setEditingId(null);
                      setTxForm({
                        description: '',
                        amount: '',
                        txType: 'expense',
                        category: 'food',
                        date: new Date().toISOString().slice(0, 10),
                      });
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="card">
            <h2>Monthly Category Budgets ({selectedMonth})</h2>
            <form onSubmit={handleBudgetSubmit} className="form-row" style={{ marginBottom: '1rem' }}>
              <select
                value={budgetForm.category}
                onChange={(e) => setBudgetForm({ ...budgetForm, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                min="1"
                placeholder="Limit (INR)"
                value={budgetForm.amount}
                onChange={(e) => setBudgetForm({ ...budgetForm, amount: e.target.value })}
                required
              />
              <button type="submit" className="btn-primary">
                Save
              </button>
            </form>

            {monthBudgets.length === 0 ? (
              <p className="muted">No budgets set for {selectedMonth} yet.</p>
            ) : (
              <div className="budget-list">
                {monthBudgets.map((b) => {
                  const spent = categorySpendMap[b.category] || 0;
                  const pct = Math.min(100, Math.round((spent / b.amount) * 100));
                  const isOver = spent > b.amount;
                  return (
                    <div key={b._id} className="budget-item">
                      <div className="budget-header">
                        <span className="cap">{b.category}</span>
                        <span>
                          INR {spent.toLocaleString()} / INR {b.amount.toLocaleString()}{' '}
                          {isOver && <span className="badge-over">OVER BUDGET</span>}
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className={`progress-fill ${isOver ? 'over' : ''}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <section className="card">
          <div className="table-header">
            <h2>Transactions ({filteredTransactions.length})</h2>
            <div className="filters">
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="all">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="all">All Types</option>
                <option value="expense">Expenses</option>
                <option value="income">Income</option>
              </select>
            </div>
          </div>

          {loading ? (
            <p className="muted">Loading transactions...</p>
          ) : filteredTransactions.length === 0 ? (
            <p className="muted">No transactions match the current filters.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((t) => (
                    <tr key={t._id}>
                      <td>{t.date?.slice(0, 10)}</td>
                      <td>{t.description}</td>
                      <td>
                        <span className="pill">{t.category}</span>
                      </td>
                      <td className={t.amount >= 0 ? 'income' : 'expense'}>
                        {t.amount >= 0 ? '+' : '-'}INR {Math.abs(t.amount).toLocaleString()}
                      </td>
                      <td className="actions">
                        <button className="btn-sm" onClick={() => handleEditClick(t)}>
                          Edit
                        </button>
                        <button className="btn-sm danger" onClick={() => handleDeleteTransaction(t._id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}