import React, { useState, useEffect } from 'react';
import { VirtualExpense, CategoryType } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Wifi, Signal, Battery, ArrowLeft, Bell, Calendar as CalIcon,
  Check, Trash2, Plus, Info, Home, ArrowUpRight, CheckCircle2, ChevronRight, X, Settings
} from 'lucide-react';

interface PhoneMockupProps {
  expenses: VirtualExpense[];
  setExpenses: React.Dispatch<React.SetStateAction<VirtualExpense[]>>;
  permissionGranted: boolean;
  setPermissionGranted: React.Dispatch<React.SetStateAction<boolean>>;
  triggerToast: (msg: string) => void;
}

const CATEGORIES: { name: CategoryType; label: string; icon: string; color: string }[] = [
  { name: 'FOOD', label: 'Food', icon: '🍔', color: 'bg-amber-500' },
  { name: 'TRAVEL', label: 'Travel', icon: '🚗', color: 'bg-blue-500' },
  { name: 'SHOPPING', label: 'Shopping', icon: '🛍️', color: 'bg-rose-500' },
  { name: 'BILLS', label: 'Bills', icon: '📄', color: 'bg-purple-500' },
  { name: 'ENTERTAINMENT', label: 'Entertainment', icon: '🎬', color: 'bg-indigo-500' },
  { name: 'OTHER', label: 'Other', icon: '🏷️', color: 'bg-teal-500' },
];

export default function PhoneMockup({
  expenses,
  setExpenses,
  permissionGranted,
  setPermissionGranted,
  triggerToast
}: PhoneMockupProps) {
  const [activeTab, setActiveTab] = useState<'tracker' | 'dashboard'>('tracker');
  const [showSettings, setShowSettings] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [activeReviewExpense, setActiveReviewExpense] = useState<VirtualExpense | null>(null);

  // Manual Form States
  const [manualAmount, setManualAmount] = useState('');
  const [manualMerchant, setManualMerchant] = useState('');
  const [manualCategory, setManualCategory] = useState<CategoryType>('OTHER');
  const [manualNote, setManualNote] = useState('');

  // Review Form States
  const [reviewAmount, setReviewAmount] = useState('');
  const [reviewMerchant, setReviewMerchant] = useState('');
  const [reviewCategory, setReviewCategory] = useState<CategoryType>('OTHER');
  const [reviewNote, setReviewNote] = useState('');

  // Auto-fill review forms when an expense is clicked
  useEffect(() => {
    if (activeReviewExpense) {
      setReviewAmount(activeReviewExpense.amount.toString());
      setReviewMerchant(activeReviewExpense.merchant);
      setReviewCategory(activeReviewExpense.category);
      setReviewNote(activeReviewExpense.note || '');
    }
  }, [activeReviewExpense]);

  // Unconfirmed vs Confirmed Expenses
  const unconfirmedList = expenses.filter(e => e.status === 'UNCONFIRMED');
  const confirmedList = expenses.filter(e => e.status === 'CONFIRMED');

  // Calculations
  const totalSpent = confirmedList.reduce((sum, item) => sum + item.amount, 0);

  // Category summary share
  const categoryBreakdown = CATEGORIES.map(cat => {
    const amount = confirmedList
      .filter(item => item.category === cat.name)
      .reduce((sum, item) => sum + item.amount, 0);
    const percentage = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;
    return { ...cat, amount, percentage };
  }).sort((a, b) => b.amount - a.amount);

  // Top Merchants list
  const merchantSummary = confirmedList.reduce((acc, curr) => {
    const merchant = curr.merchant.trim() || 'Unknown';
    acc[merchant] = (acc[merchant] || 0) + curr.amount;
    return acc;
  }, {} as Record<string, number>);

  const top3Merchants = Object.entries(merchantSummary)
    .map(([name, val]) => ({ name, value: val }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);

  // Format currency
  const formatRupee = (num: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(num);
  };

  // Group confirmed expenses by date
  const groupExpensesByDate = () => {
    const groups: Record<string, VirtualExpense[]> = {};
    confirmedList.forEach(exp => {
      const dateStr = new Date(exp.date).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      if (!groups[dateStr]) groups[dateStr] = [];
      groups[dateStr].push(exp);
    });
    return Object.entries(groups);
  };

  const handleQuickConfirm = (e: React.MouseEvent, exp: VirtualExpense) => {
    e.stopPropagation();
    setExpenses(prev =>
      prev.map(item =>
        item.id === exp.id ? { ...item, status: 'CONFIRMED' } : item
      )
    );
    triggerToast(`Confirmed ${formatRupee(exp.amount)} at ${exp.merchant}`);
  };

  const handleDeleteExpense = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setExpenses(prev => prev.filter(item => item.id !== id));
    triggerToast('Transaction removed');
  };

  const handleReviewSave = () => {
    if (!activeReviewExpense) return;
    const amount = parseFloat(reviewAmount) || activeReviewExpense.amount;
    const merchant = reviewMerchant.trim() || activeReviewExpense.merchant;

    setExpenses(prev =>
      prev.map(item =>
        item.id === activeReviewExpense.id
          ? {
              ...item,
              amount,
              merchant,
              category: reviewCategory,
              note: reviewNote.trim() || undefined,
              status: 'CONFIRMED'
            }
          : item
      )
    );

    setActiveReviewExpense(null);
    triggerToast(`Saved ${formatRupee(amount)} to ${merchant}`);
  };

  const handleManualSave = () => {
    const amount = parseFloat(manualAmount);
    if (isNaN(amount) || amount <= 0) return;

    const newExp: VirtualExpense = {
      id: Math.random().toString(36).substr(2, 9),
      amount,
      merchant: manualMerchant.trim() || 'Manual Expense',
      category: manualCategory,
      paymentMethod: 'Cash',
      date: Date.now(),
      note: manualNote.trim() || undefined,
      source: 'MANUAL',
      status: 'CONFIRMED'
    };

    setExpenses(prev => [newExp, ...prev]);
    setShowManualEntry(false);
    // Clear states
    setManualAmount('');
    setManualMerchant('');
    setManualCategory('OTHER');
    setManualNote('');

    triggerToast(`Added manual expense: ${formatRupee(amount)}`);
  };

  return (
    <div className="relative w-[380px] h-[780px] bg-black rounded-[48px] border-[10px] border-white/10 shadow-2xl flex flex-col overflow-hidden ring-4 ring-white/5 selection:bg-emerald-500/20">
      
      {/* Top camera pill notch */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 w-32 h-5 bg-black rounded-full z-50 flex items-center justify-center">
        <div className="w-3 h-3 bg-white/10 rounded-full border border-white/5" />
      </div>

      {/* StatusBar */}
      <div className="h-10 bg-black px-6 pt-3 flex justify-between items-center text-[11px] text-white/40 font-mono select-none z-40">
        <span>10:43 AM</span>
        <div className="flex items-center gap-1.5">
          <Signal className="w-3.5 h-3.5 text-white/40" />
          <Wifi className="w-3.5 h-3.5 text-white/40" />
          <Battery className="w-4 h-4 text-white/40 rotate-90" />
        </div>
      </div>

      {/* Virtual Device Screens Containment */}
      <div className="flex-1 bg-[#050505] relative flex flex-col overflow-hidden text-[#f5f5f4]">
        <AnimatePresence mode="wait">
          {/* 1. MOCK SETTINGS PANEL SCREEN */}
          {showSettings ? (
            <motion.div
              key="settings"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute inset-0 bg-[#050505] z-50 flex flex-col p-6"
            >
              <div className="flex items-center gap-3 mb-6">
                <button 
                  onClick={() => setShowSettings(false)}
                  className="p-1 hover:bg-white/5 rounded-full"
                >
                  <ArrowLeft className="w-5 h-5 text-white/60" />
                </button>
                <h3 className="font-semibold text-xs uppercase tracking-wider text-white/80 font-mono">Notification Access</h3>
              </div>

              <p className="text-xs text-white/40 mb-6 font-sans">
                Grant access to SpendSnap to capture payment alerts. This replicates the secure Android system panel.
              </p>

              <div className="bg-white/5 rounded-xl p-4 border border-white/10 flex items-center justify-between mb-4">
                <div>
                  <h4 className="text-xs font-semibold text-white/90">SpendSnap Capture</h4>
                  <p className="text-[10px] text-white/40">Reads incoming payment tray alerts</p>
                </div>
                <button
                  onClick={() => {
                    setPermissionGranted(!permissionGranted);
                    triggerToast(permissionGranted ? 'Notification capture disabled' : 'Notification capture enabled');
                  }}
                  className={`w-11 h-6 rounded-full transition-colors flex items-center p-0.5 cursor-pointer ${
                    permissionGranted ? 'bg-emerald-500 justify-end' : 'bg-white/10 justify-start'
                  }`}
                >
                  <div className="w-5 h-5 rounded-full bg-black shadow" />
                </button>
              </div>

              <div className="mt-auto bg-white/5 p-4 rounded-xl border border-white/10 text-[11px] text-white/40 leading-relaxed font-sans">
                ℹ️ Standard UPI applications (GPay, PhonePe, Paytm) trigger safe alerts. SpendSnap extracts solely amount and merchants. 100% offline.
              </div>
            </motion.div>
          ) : !permissionGranted ? (
            /* 2. ONBOARDING SCREEN */
            <motion.div
              key="onboarding"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#050505] z-30 flex flex-col p-6 text-center justify-between"
            >
              <div className="pt-8">
                <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center rounded-3xl mx-auto mb-6 shadow-[0_0_16px_rgba(16,185,129,0.15)]">
                  <Bell className="w-10 h-10" />
                </div>
                <h2 className="text-xl font-light tracking-tight text-white mb-2">Spend<span className="font-bold text-emerald-500">Snap</span></h2>
                <p className="text-xs text-white/40 leading-relaxed px-2 font-sans">
                  An intelligent, notification-capturing offline expense tracker. Automatically reads GPay, PhonePe, and Paytm notifications.
                </p>
              </div>

              <div className="space-y-4">
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-left space-y-3">
                  <div className="flex gap-2.5 items-start">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-[11px] font-sans">
                      <span className="font-semibold block text-white/90">Zero Manual Hassle</span>
                      <span className="text-white/40">Capture expenses the second you pay in stores.</span>
                    </div>
                  </div>
                  <div className="flex gap-2.5 items-start">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-[11px] font-sans">
                      <span className="font-semibold block text-white/90">100% Secure & Offline</span>
                      <span className="text-white/40">All data stays in your secure local device database.</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pb-4">
                <button
                  onClick={() => setShowSettings(true)}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold py-3 px-4 rounded-xl transition-all font-sans uppercase tracking-wider cursor-pointer"
                >
                  Enable Notification Listener
                </button>
                <button
                  onClick={() => setPermissionGranted(true)}
                  className="w-full text-white/40 hover:text-white/60 text-[11px] font-medium font-sans cursor-pointer"
                >
                  Skip and Use Manual Mode Only
                </button>
              </div>
            </motion.div>
          ) : (
            /* 3. MAIN APPLICATION SCREEN (TRACKER & DASHBOARD) */
            <motion.div
              key="app"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col bg-[#050505]"
            >
              {/* Top Action App Bar */}
              <div className="px-5 py-5 border-b border-white/10 bg-[#050505] flex items-center justify-between">
                <div>
                  <h1 className="text-base font-light text-white tracking-tight flex items-center gap-1.5">
                    <span>Spend<span className="font-bold text-emerald-500">Snap</span></span>
                    <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full uppercase tracking-wider border border-emerald-500/20">Offline</span>
                  </h1>
                  <span className="text-[10px] text-white/40 font-sans">Capture & log transaction alerts</span>
                </div>

                <button 
                  onClick={() => setShowSettings(true)}
                  className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-white/60 transition-colors cursor-pointer border border-white/10"
                  title="Configure listener access"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>

              {/* Main Tab Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-5">
                {activeTab === 'tracker' ? (
                  <>
                    {/* Captures Banner Alert if not granted */}
                    {!permissionGranted && (
                      <div className="bg-rose-500/5 border border-rose-500/20 rounded-xl p-3 flex gap-2.5 items-start">
                        <X className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-semibold text-rose-300">Tray Capture Off</h4>
                          <p className="text-[10px] text-rose-400/80 leading-snug font-sans">
                            No listener granted. Automatic SMS/UPI captures won't function. Tap settings to configure.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* UNCONFIRMED EXPENSES REVIEW SECTION */}
                    {unconfirmedList.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="flex justify-between items-center px-1">
                          <h3 className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Needs Review ({unconfirmedList.length})</h3>
                          <span className="text-[9px] uppercase tracking-wider text-white/40 font-mono">Tap to categorize</span>
                        </div>

                        <div className="space-y-2">
                          {unconfirmedList.map(exp => (
                            <motion.div
                              key={exp.id}
                              initial={{ scale: 0.95, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.9, opacity: 0 }}
                              onClick={() => setActiveReviewExpense(exp)}
                              className="bg-emerald-500/5 border border-emerald-500/20 hover:border-emerald-500/40 p-3.5 rounded-xl flex items-center justify-between cursor-pointer transition-all"
                            >
                              <div className="flex-1 min-w-0 pr-3">
                                <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 mb-2 inline-block font-mono">
                                  Captured via {exp.paymentMethod}
                                </span>
                                <h4 className="text-xs font-semibold text-white/90 truncate">{exp.merchant}</h4>
                                <p className="text-[10px] text-white/40 mt-0.5 line-clamp-1 font-sans">{exp.note || 'Ready to review and confirm'}</p>
                              </div>

                              <div className="flex items-center gap-2.5">
                                <span className="text-sm font-light italic font-serif text-emerald-400">
                                  {formatRupee(exp.amount)}
                                </span>
                                <div className="flex gap-1">
                                  <button
                                    onClick={(e) => handleDeleteExpense(e, exp.id)}
                                    className="p-1.5 bg-white/5 hover:bg-white/10 text-rose-400 rounded-lg cursor-pointer border border-white/5"
                                    title="Ignore"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={(e) => handleQuickConfirm(e, exp)}
                                    className="p-1.5 bg-emerald-500 hover:bg-emerald-400 text-black rounded-lg cursor-pointer"
                                    title="Quick Confirm"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* CONFIRMED TRANSACTION HISTORY LIST */}
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-widest px-1">Recent Activity</h3>
                      
                      {confirmedList.length === 0 ? (
                        <div className="text-center py-12 text-white/30 space-y-2">
                          <p className="text-xs font-sans">No confirmed transactions found.</p>
                          <p className="text-[10px] text-white/20 font-sans">Post simulated alerts or add a manual transaction!</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {groupExpensesByDate().map(([dateStr, items]) => (
                            <div key={dateStr} className="space-y-2">
                              <span className="text-[9px] font-bold text-white/30 tracking-widest uppercase block px-1 sticky top-0 bg-black/95 py-1 z-10 border-b border-white/5">{dateStr}</span>
                              <div className="space-y-1.5">
                                {items.map(exp => {
                                  const categoryDetails = CATEGORIES.find(c => c.name === exp.category) || CATEGORIES[5];
                                  return (
                                    <div
                                      key={exp.id}
                                      className="bg-white/5 hover:bg-white/10 p-3 rounded-xl border border-white/10 flex items-center justify-between transition-all"
                                    >
                                      <div className="flex items-center gap-3 min-w-0 flex-1 pr-3">
                                        <span className="text-xl shrink-0 filter drop-shadow-[0_0_4px_rgba(255,255,255,0.2)]">{categoryDetails.icon}</span>
                                        <div className="min-w-0">
                                          <h4 className="text-xs font-medium text-white/90 truncate">{exp.merchant}</h4>
                                          <div className="flex items-center gap-1.5 mt-0.5">
                                            <span className="text-[9px] uppercase tracking-wider text-white/40 font-mono">{categoryDetails.label}</span>
                                            {exp.note && (
                                              <>
                                                <span className="text-white/20 text-[9px]">•</span>
                                                <span className="text-[9px] text-white/40 font-sans truncate max-w-[120px]">{exp.note}</span>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-3">
                                        <div className="text-right">
                                          <span className="text-sm font-light italic font-serif text-white/90 block">
                                            {formatRupee(exp.amount)}
                                          </span>
                                          <span className="text-[8px] text-white/40 font-mono uppercase tracking-wider block">{exp.paymentMethod}</span>
                                        </div>
                                        <button
                                          onClick={(e) => handleDeleteExpense(e, exp.id)}
                                          className="p-1 hover:bg-white/10 text-white/30 hover:text-rose-400 rounded transition-colors cursor-pointer"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  /* TAB 2: DASHBOARD STATISTICS */
                  <div className="space-y-5">
                    {/* TOTAL MONTHLY CARD */}
                    <div className="bg-white/5 p-5 rounded-2xl border border-white/10 text-center space-y-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
                      <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest block font-mono">Total Spent This Month</span>
                      <h2 className="text-3xl font-light italic font-serif text-white tracking-tight">{formatRupee(totalSpent)}</h2>
                      <div className="text-[9px] text-white/30 font-sans">Auto-aggregated from {confirmedList.length} confirmed payments</div>
                    </div>

                    {/* CATEGORIES PROGRESS BAR LIST */}
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-widest px-1">Categories</h3>
                      <div className="space-y-3.5 bg-white/5 border border-white/10 rounded-2xl p-4.5">
                        {categoryBreakdown.map(cat => (
                          <div key={cat.name} className="space-y-1.5">
                            <div className="flex justify-between items-center text-xs">
                              <div className="flex items-center gap-1.5">
                                <span className="filter drop-shadow-[0_0_2px_rgba(255,255,255,0.15)]">{cat.icon}</span>
                                <span className="text-[11px] font-semibold text-white/80 font-sans">{cat.label}</span>
                              </div>
                              <span className="font-semibold text-white/90 font-mono text-[11px]">{formatRupee(cat.amount)}</span>
                            </div>
                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-emerald-500 rounded-full transition-all duration-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]"
                                style={{ width: `${cat.percentage}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-[8px] text-white/30 font-mono">
                              <span>{cat.percentage.toFixed(0)}% of expenses</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* TOP MERCHANTS */}
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-widest px-1">Top Merchants</h3>
                      <div className="space-y-2">
                        {top3Merchants.length === 0 ? (
                          <p className="text-[10px] text-white/30 italic text-center py-4 font-sans">No data to display merchant breakdown.</p>
                        ) : (
                          top3Merchants.map((m, idx) => (
                            <div 
                              key={m.name}
                              className="bg-white/5 border border-white/10 rounded-xl p-3 flex justify-between items-center transition-all hover:bg-white/10"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="text-[9px] font-bold text-emerald-400 font-mono bg-emerald-500/10 w-5 h-5 flex items-center justify-center rounded border border-emerald-500/20">
                                  #{idx + 1}
                                </span>
                                <span className="text-xs font-semibold text-white/80">{m.name}</span>
                              </div>
                              <span className="text-xs font-light italic font-serif text-white/95">{formatRupee(m.value)}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Floating Action Button for Manual Entry */}
              {activeTab === 'tracker' && (
                <button
                  onClick={() => setShowManualEntry(true)}
                  className="absolute bottom-20 right-5 w-12 h-12 bg-white text-black font-bold rounded-full flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer border border-white/20 hover:bg-emerald-400"
                  title="Manual Entry"
                >
                  <Plus className="w-5 h-5" />
                </button>
              )}

              {/* Bottom Navigation Bar */}
              <div className="h-16 bg-black border-t border-white/10 flex justify-around items-center select-none">
                <button
                  onClick={() => setActiveTab('tracker')}
                  className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                    activeTab === 'tracker' ? 'text-emerald-400' : 'text-white/40 hover:text-white/60'
                  }`}
                >
                  <Home className="w-4 h-4" />
                  <span className="text-[9px] font-semibold uppercase tracking-wider font-mono">Tracker</span>
                </button>
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                    activeTab === 'dashboard' ? 'text-emerald-400' : 'text-white/40 hover:text-white/60'
                  }`}
                >
                  <Info className="w-4 h-4" />
                  <span className="text-[9px] font-semibold uppercase tracking-wider font-mono">Dashboard</span>
                </button>
              </div>

              {/* 4. MANUAL ENTRY SLIDE-UP MODAL */}
              <AnimatePresence>
                {showManualEntry && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.8 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setShowManualEntry(false)}
                      className="absolute inset-0 bg-black/80 backdrop-blur-sm z-40"
                    />
                    <motion.div
                      initial={{ y: '100%' }}
                      animate={{ y: 0 }}
                      exit={{ y: '100%' }}
                      transition={{ type: 'spring', damping: 20 }}
                      className="absolute bottom-0 inset-x-0 bg-[#050505] rounded-t-[32px] border-t border-white/10 z-50 p-6 flex flex-col max-h-[90%] overflow-y-auto shadow-2xl"
                    >
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-light tracking-tight text-sm text-white">Add Expense <span className="font-bold text-emerald-500">Manually</span></h3>
                        <button 
                          onClick={() => setShowManualEntry(false)}
                          className="p-1.5 hover:bg-white/5 rounded-full text-white/40 hover:text-white/80 cursor-pointer transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-4 text-xs">
                        <div>
                          <label className="text-[9px] uppercase font-bold tracking-wider text-white/40 block mb-1.5 font-mono">Amount (₹)</label>
                          <input
                            type="number"
                            placeholder="0.00"
                            value={manualAmount}
                            onChange={(e) => setManualAmount(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 focus:border-emerald-500/40 px-4 py-2.5 rounded-xl font-mono text-white outline-none text-xs transition-colors"
                            autoFocus
                          />
                        </div>

                        <div>
                          <label className="text-[9px] uppercase font-bold tracking-wider text-white/40 block mb-1.5 font-mono">Merchant / Payee</label>
                          <input
                            type="text"
                            placeholder="e.g. Swiggy, Uber, Chai Point"
                            value={manualMerchant}
                            onChange={(e) => setManualMerchant(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 focus:border-emerald-500/40 px-4 py-2.5 rounded-xl text-white outline-none text-xs font-sans transition-colors"
                          />
                        </div>

                        <div>
                          <label className="text-[9px] uppercase font-bold tracking-wider text-white/40 block mb-2 font-mono">Category</label>
                          <div className="grid grid-cols-3 gap-2">
                            {CATEGORIES.map(cat => (
                              <button
                                key={cat.name}
                                onClick={() => setManualCategory(cat.name)}
                                className={`py-2 px-1 rounded-xl text-[10px] font-semibold border transition-all text-center flex flex-col items-center justify-center gap-1 cursor-pointer ${
                                  manualCategory === cat.name
                                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.15)]'
                                    : 'bg-white/5 border-white/10 text-white/40 hover:text-white/80 hover:bg-white/10'
                                }`}
                              >
                                <span className="text-base filter drop-shadow-[0_0_2px_rgba(255,255,255,0.1)]">{cat.icon}</span>
                                <span>{cat.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="text-[9px] uppercase font-bold tracking-wider text-white/40 block mb-1.5 font-mono">Optional Note</label>
                          <input
                            type="text"
                            placeholder="Add brief description"
                            value={manualNote}
                            onChange={(e) => setManualNote(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 focus:border-emerald-500/40 px-4 py-2.5 rounded-xl text-white outline-none text-xs font-sans transition-colors"
                          />
                        </div>

                        <button
                          onClick={handleManualSave}
                          className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-3 rounded-xl transition-all text-xs uppercase tracking-wider mt-2 font-sans cursor-pointer"
                        >
                          Save Transaction
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>

              {/* 5. UNCONFIRMED TRANSACTION DETAIL REVIEW MODAL */}
              <AnimatePresence>
                {activeReviewExpense && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.8 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setActiveReviewExpense(null)}
                      className="absolute inset-0 bg-black/80 backdrop-blur-sm z-45"
                    />
                    <motion.div
                      initial={{ y: '100%' }}
                      animate={{ y: 0 }}
                      exit={{ y: '100%' }}
                      transition={{ type: 'spring', damping: 20 }}
                      className="absolute bottom-0 inset-x-0 bg-[#050505] rounded-t-[32px] border-t border-white/10 z-50 p-6 flex flex-col max-h-[90%] overflow-y-auto shadow-2xl"
                    >
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-light tracking-tight text-sm text-white">Review <span className="font-bold text-emerald-500">Captured Alert</span></h3>
                        <button 
                          onClick={() => setActiveReviewExpense(null)}
                          className="p-1.5 hover:bg-white/5 rounded-full text-white/40 hover:text-white/80 cursor-pointer transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-4 text-xs">
                        <div>
                          <label className="text-[9px] uppercase font-bold tracking-wider text-white/40 block mb-1.5 font-mono">Amount (₹)</label>
                          <input
                            type="number"
                            value={reviewAmount}
                            onChange={(e) => setReviewAmount(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 focus:border-emerald-500/40 px-4 py-2.5 rounded-xl font-mono text-white outline-none text-xs transition-colors"
                          />
                        </div>

                        <div>
                          <label className="text-[9px] uppercase font-bold tracking-wider text-white/40 block mb-1.5 font-mono">Merchant / Payee</label>
                          <input
                            type="text"
                            value={reviewMerchant}
                            onChange={(e) => setReviewMerchant(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 focus:border-emerald-500/40 px-4 py-2.5 rounded-xl text-white outline-none text-xs font-sans transition-colors"
                          />
                        </div>

                        <div>
                          <label className="text-[9px] uppercase font-bold tracking-wider text-white/40 block mb-2 font-mono">Category</label>
                          <div className="grid grid-cols-3 gap-2">
                            {CATEGORIES.map(cat => (
                              <button
                                key={cat.name}
                                onClick={() => setReviewCategory(cat.name)}
                                className={`py-2 px-1 rounded-xl text-[10px] font-semibold border transition-all text-center flex flex-col items-center justify-center gap-1 cursor-pointer ${
                                  reviewCategory === cat.name
                                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.15)]'
                                    : 'bg-white/5 border-white/10 text-white/40 hover:text-white/80 hover:bg-white/10'
                                }`}
                              >
                                <span className="text-base filter drop-shadow-[0_0_2px_rgba(255,255,255,0.1)]">{cat.icon}</span>
                                <span>{cat.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="text-[9px] uppercase font-bold tracking-wider text-white/40 block mb-1.5 font-mono">Optional Note</label>
                          <input
                            type="text"
                            placeholder="Add brief description"
                            value={reviewNote}
                            onChange={(e) => setReviewNote(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 focus:border-emerald-500/40 px-4 py-2.5 rounded-xl text-white outline-none text-xs font-sans transition-colors"
                          />
                        </div>

                        {activeReviewExpense.rawNotificationText && (
                          <div className="bg-white/5 p-3.5 rounded-xl border border-white/10">
                            <span className="text-[8px] uppercase font-bold tracking-wider text-white/40 block mb-1.5 font-mono">Captured Raw Notification Text:</span>
                            <p className="text-[9px] font-mono text-white/60 leading-relaxed bg-black/60 p-2.5 rounded-lg border border-white/5 whitespace-pre-line max-h-24 overflow-y-auto">
                              {activeReviewExpense.rawNotificationText}
                            </p>
                          </div>
                        )}

                        <div className="flex gap-3 mt-2">
                          <button
                            onClick={(e) => {
                              handleDeleteExpense(e, activeReviewExpense.id);
                              setActiveReviewExpense(null);
                            }}
                            className="flex-1 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 font-bold py-3 rounded-xl transition-colors cursor-pointer"
                          >
                            Dismiss
                          </button>
                          <button
                            onClick={handleReviewSave}
                            className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-3 rounded-xl transition-all uppercase tracking-wider cursor-pointer"
                          >
                            Confirm Save
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Virtual Device Chin Bar */}
      <div className="h-6 bg-black flex items-center justify-center select-none z-40">
        <div className="w-28 h-1 bg-white/20 rounded-full" />
      </div>
    </div>
  );
}
