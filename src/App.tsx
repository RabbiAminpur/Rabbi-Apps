import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Minus, 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  PieChart as PieChartIcon, 
  History, 
  Settings,
  X,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Target,
  Download
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip,
  Cell as RechartsCell
} from 'recharts';
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { Transaction, TransactionType, CATEGORIES, CATEGORY_COLORS, Budget } from './types';

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('fintrack_transactions');
    return saved ? JSON.parse(saved) : [];
  });

  const [budgets, setBudgets] = useState<Budget[]>(() => {
    const saved = localStorage.getItem('fintrack_budgets');
    return saved ? JSON.parse(saved) : [];
  });

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'budget'>('dashboard');

  useEffect(() => {
    localStorage.setItem('fintrack_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('fintrack_budgets', JSON.stringify(budgets));
  }, [budgets]);

  const stats = useMemo(() => {
    const now = new Date();
    const start = startOfMonth(now);
    const end = endOfMonth(now);

    const monthlyTransactions = transactions.filter(t => 
      isWithinInterval(parseISO(t.date), { start, end })
    );

    const income = monthlyTransactions
      .filter(t => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);

    const expenses = monthlyTransactions
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);

    const totalBalance = transactions.reduce((acc, t) => 
      t.type === 'income' ? acc + t.amount : acc - t.amount, 0
    );

    return { income, expenses, totalBalance, monthlyTransactions };
  }, [transactions]);

  const chartData = useMemo(() => {
    const categoryTotals: Record<string, number> = {};
    stats.monthlyTransactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
      });

    return Object.entries(categoryTotals).map(([name, value]) => ({ name, value }));
  }, [stats.monthlyTransactions]);

  const addTransaction = (t: Omit<Transaction, 'id'>) => {
    const newTransaction = { ...t, id: crypto.randomUUID() };
    setTransactions([newTransaction, ...transactions]);
    setIsAddModalOpen(false);
  };

  const deleteTransaction = (id: string) => {
    setTransactions(transactions.filter(t => t.id !== id));
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(79, 70, 229); // Indigo-600
    doc.text('FinTrack Report', 14, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${format(new Date(), 'PPP p')}`, 14, 28);
    
    // Summary
    doc.setFontSize(14);
    doc.setTextColor(26, 26, 26);
    doc.text('Financial Summary', 14, 40);
    
    autoTable(doc, {
      startY: 45,
      head: [['Metric', 'Value']],
      body: [
        ['Total Income', `$${stats.income.toLocaleString()}`],
        ['Total Expenses', `$${stats.expenses.toLocaleString()}`],
        ['Net Balance', `$${stats.totalBalance.toLocaleString()}`]
      ],
      theme: 'plain',
      styles: { fontSize: 10 },
      columnStyles: { 1: { fontStyle: 'bold' } }
    });

    // Transactions Table
    doc.setFontSize(14);
    doc.text('Transaction Details', 14, (doc as any).lastAutoTable.finalY + 15);

    const tableData = transactions.map(t => [
      format(parseISO(t.date), 'yyyy-MM-dd'),
      t.category,
      t.description || '-',
      t.type.toUpperCase(),
      `$${t.amount.toLocaleString()}`
    ]);

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 20,
      head: [['Date', 'Category', 'Description', 'Type', 'Amount']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [79, 70, 229] },
      styles: { fontSize: 9 },
      columnStyles: { 4: { halign: 'right' } }
    });

    doc.save('fintrack-financial-report.pdf');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans pb-24">
      <main className="max-w-lg mx-auto px-6 pt-6 space-y-6">
        {activeTab === 'dashboard' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Balance Card */}
            <div className="bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-3xl p-8 text-white shadow-xl shadow-indigo-100 relative overflow-hidden">
              <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
              <div className="relative z-10">
                <p className="text-indigo-100 text-sm font-medium mb-1">Total Balance</p>
                <h2 className="text-4xl font-bold tracking-tight mb-6">
                  ${stats.totalBalance.toLocaleString()}
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/10 rounded-2xl p-3 backdrop-blur-sm border border-white/10">
                    <div className="flex items-center gap-2 text-indigo-100 text-xs mb-1">
                      <ArrowUpRight size={14} className="text-emerald-400" />
                      Income
                    </div>
                    <p className="font-semibold text-lg">${stats.income.toLocaleString()}</p>
                  </div>
                  <div className="bg-white/10 rounded-2xl p-3 backdrop-blur-sm border border-white/10">
                    <div className="flex items-center gap-2 text-indigo-100 text-xs mb-1">
                      <ArrowDownRight size={14} className="text-rose-400" />
                      Expenses
                    </div>
                    <p className="font-semibold text-lg">${stats.expenses.toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Monthly Spending Chart */}
            <section className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-gray-800">Monthly Spending</h3>
                <PieChartIcon size={18} className="text-gray-400" />
              </div>
              <div className="h-48 w-full">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name] || '#CBD5E1'} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-400 text-sm italic">
                    No expenses recorded this month
                  </div>
                )}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {chartData.slice(0, 4).map((item) => (
                  <div key={item.name} className="flex items-center gap-2 text-xs text-gray-500">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[item.name] }} />
                    <span className="truncate">{item.name}</span>
                    <span className="font-medium text-gray-700">${item.value}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Recent Transactions */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-800">Recent Transactions</h3>
                <button 
                  onClick={() => setActiveTab('history')}
                  className="text-indigo-600 text-sm font-semibold hover:underline"
                >
                  See All
                </button>
              </div>
              <div className="space-y-3">
                {transactions.slice(0, 5).map((t) => (
                  <TransactionItem key={t.id} transaction={t} onDelete={deleteTransaction} />
                ))}
                {transactions.length === 0 && (
                  <div className="text-center py-12 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
                    <p className="text-gray-400 text-sm">No transactions yet. Start by adding one!</p>
                  </div>
                )}
              </div>
            </section>
          </motion.div>
        )}

        {activeTab === 'history' && (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xl text-gray-800">Transaction History</h3>
              <button 
                onClick={downloadPDF}
                className="flex items-center gap-2 bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl text-sm font-bold hover:bg-indigo-100 transition-colors"
              >
                <Download size={16} />
                Export PDF
              </button>
            </div>
            <div className="space-y-3">
              {transactions.map((t) => (
                <TransactionItem key={t.id} transaction={t} onDelete={deleteTransaction} />
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'budget' && (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xl text-gray-800">Budget Planner</h3>
              <button 
                onClick={() => setIsBudgetModalOpen(true)}
                className="text-indigo-600 p-2 bg-indigo-50 rounded-xl"
              >
                <Settings size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              {CATEGORIES.expense.map(cat => {
                const spent = transactions
                  .filter(t => t.category === cat && t.type === 'expense' && isWithinInterval(parseISO(t.date), { start: startOfMonth(new Date()), end: endOfMonth(new Date()) }))
                  .reduce((acc, t) => acc + t.amount, 0);
                const limit = budgets.find(b => b.category === cat)?.limit || 500; // Default limit for demo
                const percent = Math.min(Math.round((spent / limit) * 100), 100);

                return (
                  <div key={cat} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-3">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm" style={{ backgroundColor: CATEGORY_COLORS[cat] }}>
                          <Target size={18} />
                        </div>
                        <div>
                          <p className="font-bold text-gray-800">{cat}</p>
                          <p className="text-xs text-gray-400">Monthly Budget</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-800">${spent} / ${limit}</p>
                        <p className={cn("text-xs font-medium", percent > 90 ? "text-rose-500" : "text-emerald-500")}>
                          {percent}% used
                        </p>
                      </div>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${percent}%` }}
                        className={cn("h-full rounded-full", percent > 90 ? "bg-rose-500" : "bg-indigo-500")}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-gray-100 px-6 py-3 z-20">
        <div className="max-w-lg mx-auto flex items-center justify-between relative">
          <NavButton 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
            icon={<Wallet size={22} />} 
            label="Home" 
          />
          <NavButton 
            active={activeTab === 'history'} 
            onClick={() => setActiveTab('history')} 
            icon={<History size={22} />} 
            label="History" 
          />
          
          {/* Floating Add Button */}
          <div className="absolute -top-12 left-1/2 -translate-x-1/2">
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="w-14 h-14 bg-indigo-600 rounded-full flex items-center justify-center text-white shadow-xl shadow-indigo-200 hover:scale-110 active:scale-95 transition-transform"
            >
              <Plus size={28} />
            </button>
          </div>

          <div className="w-14" /> {/* Spacer for fab */}

          <NavButton 
            active={activeTab === 'budget'} 
            onClick={() => setActiveTab('budget')} 
            icon={<Target size={22} />} 
            label="Budget" 
          />
          <NavButton 
            active={false} 
            onClick={() => {}} 
            icon={<Settings size={22} />} 
            label="Settings" 
          />
        </div>
      </nav>

      {/* Add Transaction Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <TransactionModal 
            onClose={() => setIsAddModalOpen(false)} 
            onAdd={addTransaction} 
          />
        )}
      </AnimatePresence>

      {/* Budget Settings Modal */}
      <AnimatePresence>
        {isBudgetModalOpen && (
          <BudgetModal 
            budgets={budgets}
            onClose={() => setIsBudgetModalOpen(false)} 
            onSave={(newBudgets) => {
              setBudgets(newBudgets);
              setIsBudgetModalOpen(false);
            }} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

interface NavButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}

const NavButton: React.FC<NavButtonProps> = ({ active, onClick, icon, label }) => {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-colors",
        active ? "text-indigo-600" : "text-gray-400"
      )}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </button>
  );
}

interface TransactionItemProps {
  transaction: Transaction;
  onDelete: (id: string) => void;
}

const TransactionItem: React.FC<TransactionItemProps> = ({ transaction, onDelete }) => {
  return (
    <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between group">
      <div className="flex items-center gap-4">
        <div 
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-sm"
          style={{ backgroundColor: CATEGORY_COLORS[transaction.category] || '#CBD5E1' }}
        >
          {transaction.type === 'income' ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
        </div>
        <div>
          <p className="font-bold text-gray-800 leading-none mb-1">{transaction.description || transaction.category}</p>
          <p className="text-xs text-gray-400 font-medium">{transaction.category} • {format(parseISO(transaction.date), 'MMM dd, yyyy')}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <p className={cn(
          "font-bold text-lg",
          transaction.type === 'income' ? "text-emerald-500" : "text-rose-500"
        )}>
          {transaction.type === 'income' ? '+' : '-'}${transaction.amount.toLocaleString()}
        </p>
        <button 
          onClick={() => onDelete(transaction.id)}
          className="p-2 text-gray-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

interface BudgetModalProps {
  budgets: Budget[];
  onClose: () => void;
  onSave: (b: Budget[]) => void;
}

const BudgetModal: React.FC<BudgetModalProps> = ({ budgets, onClose, onSave }) => {
  const [localBudgets, setLocalBudgets] = useState<Budget[]>(() => {
    // Initialize with all categories
    const initial = CATEGORIES.expense.map(cat => {
      const existing = budgets.find(b => b.category === cat);
      return existing || { category: cat, limit: 500 };
    });
    return initial;
  });

  const handleUpdateLimit = (category: string, limit: string) => {
    const val = parseFloat(limit) || 0;
    setLocalBudgets(prev => prev.map(b => b.category === category ? { ...b, limit: val } : b));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="relative w-full max-w-lg bg-white rounded-t-[40px] sm:rounded-[40px] p-8 shadow-2xl overflow-hidden max-h-[80vh] flex flex-col"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Set Budgets</h2>
          <button onClick={onClose} className="p-2 bg-gray-50 rounded-full text-gray-400">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
          {localBudgets.map(budget => (
            <div key={budget.category} className="flex items-center justify-between gap-4 bg-gray-50 p-4 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: CATEGORY_COLORS[budget.category] }} />
                <span className="font-bold text-gray-700">{budget.category}</span>
              </div>
              <div className="relative w-32">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">$</span>
                <input 
                  type="number"
                  value={budget.limit}
                  onChange={(e) => handleUpdateLimit(budget.category, e.target.value)}
                  className="w-full bg-white border-none rounded-xl py-2 pl-7 pr-3 text-right font-bold focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          ))}
        </div>

        <button 
          onClick={() => onSave(localBudgets)}
          className="w-full bg-indigo-600 text-white py-5 rounded-[24px] font-bold text-lg shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all mt-6"
        >
          Save Budgets
        </button>
      </motion.div>
    </div>
  );
}
interface TransactionModalProps {
  onClose: () => void;
  onAdd: (t: Omit<Transaction, 'id'>) => void;
}

const TransactionModal: React.FC<TransactionModalProps> = ({ onClose, onAdd }) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !category) return;
    onAdd({
      amount: parseFloat(amount),
      category,
      description,
      date,
      type
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="relative w-full max-w-lg bg-white rounded-t-[40px] sm:rounded-[40px] p-8 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-gray-800">Add Transaction</h2>
          <button onClick={onClose} className="p-2 bg-gray-50 rounded-full text-gray-400">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Type Selector */}
          <div className="flex p-1.5 bg-gray-50 rounded-2xl">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={cn(
                "flex-1 py-3 rounded-xl font-bold text-sm transition-all",
                type === 'expense' ? "bg-white text-rose-500 shadow-sm" : "text-gray-400"
              )}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={cn(
                "flex-1 py-3 rounded-xl font-bold text-sm transition-all",
                type === 'income' ? "bg-white text-emerald-500 shadow-sm" : "text-gray-400"
              )}
            >
              Income
            </button>
          </div>

          {/* Amount Input */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Amount</label>
            <div className="relative">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-300">$</span>
              <input 
                type="number" 
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full bg-gray-50 border-none rounded-3xl py-6 pl-12 pr-6 text-3xl font-bold focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-gray-200"
                autoFocus
              />
            </div>
          </div>

          {/* Category Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Category</label>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORIES[type].map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "py-3 px-2 rounded-2xl text-xs font-bold border-2 transition-all",
                    category === cat 
                      ? "border-indigo-600 bg-indigo-50 text-indigo-600" 
                      : "border-gray-50 bg-gray-50 text-gray-500 hover:border-gray-200"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Description & Date */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Note</label>
              <input 
                type="text" 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What for?"
                className="w-full bg-gray-50 border-none rounded-2xl py-4 px-5 text-sm font-medium focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Date</label>
              <div className="relative">
                <Calendar size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="date" 
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-gray-50 border-none rounded-2xl py-4 pl-11 pr-4 text-sm font-medium focus:ring-2 focus:ring-indigo-500 transition-all"
                />
              </div>
            </div>
          </div>

          <button 
            type="submit"
            className="w-full bg-indigo-600 text-white py-5 rounded-[24px] font-bold text-lg shadow-xl shadow-indigo-100 hover:bg-indigo-700 active:scale-[0.98] transition-all mt-4"
          >
            Save Transaction
          </button>
        </form>
      </motion.div>
    </div>
  );
}
