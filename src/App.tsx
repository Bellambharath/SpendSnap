import React, { useState } from 'react';
import { VirtualExpense, CategoryType } from './types';
import PhoneMockup from './components/PhoneMockup';
import CodeExplorer from './components/CodeExplorer';
import SetupGuide from './components/SetupGuide';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Smartphone, Code2, BookOpen, Send, Sparkles, AlertCircle, Info,
  SmartphoneIcon, Flame, Terminal, HelpCircle
} from 'lucide-react';

const INITIAL_EXPENSES: VirtualExpense[] = [
  {
    id: 'exp_1',
    amount: 1450,
    merchant: 'Zomato Food Delivery',
    category: 'FOOD',
    paymentMethod: 'Google Pay',
    date: Date.now() - 3600000 * 2, // 2 hours ago
    source: 'NOTIFICATION',
    status: 'UNCONFIRMED',
    rawNotificationText: 'Package: com.google.android.apps.nbu.paisa.user\nTitle: Google Pay\nText: Paid ₹1,450 to Zomato'
  },
  {
    id: 'exp_2',
    amount: 320,
    merchant: 'Uber Rides',
    category: 'TRAVEL',
    paymentMethod: 'PhonePe',
    date: Date.now() - 3600000 * 5, // 5 hours ago
    source: 'NOTIFICATION',
    status: 'UNCONFIRMED',
    rawNotificationText: 'Package: com.phonepe.app\nTitle: PhonePe Alert\nText: Sent Rs.320.00 to Uber Cab'
  },
  {
    id: 'exp_3',
    amount: 2490,
    merchant: 'Flipkart Retail',
    category: 'SHOPPING',
    paymentMethod: 'Paytm',
    date: Date.now() - 86400000 * 1, // Yesterday
    source: 'NOTIFICATION',
    status: 'CONFIRMED',
    note: 'Bought winter hoodie'
  },
  {
    id: 'exp_4',
    amount: 999,
    merchant: 'Jio Prepaid',
    category: 'BILLS',
    paymentMethod: 'SMS Alert',
    date: Date.now() - 86400000 * 2, // 2 days ago
    source: 'NOTIFICATION',
    status: 'CONFIRMED',
    note: 'Fiber recharge'
  },
  {
    id: 'exp_5',
    amount: 649,
    merchant: 'Netflix India',
    category: 'ENTERTAINMENT',
    paymentMethod: 'Card',
    date: Date.now() - 86400000 * 3, // 3 days ago
    source: 'MANUAL',
    status: 'CONFIRMED'
  }
];

const NOTIFICATION_TEMPLATES = [
  {
    label: 'Google Pay (Swiggy)',
    packageName: 'com.google.android.apps.nbu.paisa.user',
    title: 'Google Pay',
    text: 'Sent ₹540 to Swiggy. Transaction successful.',
    paymentMethod: 'Google Pay'
  },
  {
    label: 'PhonePe (Petrol)',
    packageName: 'com.phonepe.app',
    title: 'PhonePe Alert',
    text: 'Paid Rs.1,200.00 at HP CL Fuel. Debited from bank.',
    paymentMethod: 'PhonePe'
  },
  {
    label: 'Paytm (Amazon)',
    packageName: 'net.one97.paytm',
    title: 'Paytm App',
    text: 'Debited Rs 4,500.00 to Amazon India.',
    paymentMethod: 'Paytm'
  },
  {
    label: 'Bank SMS (Uber)',
    packageName: 'com.google.android.apps.messaging',
    title: 'HDFC Bank Alert',
    text: 'Txn Alert: Your a/c ending x2410 is debited by Rs 480.00 on 17-Jul-26. Info: Uber Ride.',
    paymentMethod: 'SMS Alert'
  },
  {
    label: 'OTP (False Positive)',
    packageName: 'com.google.android.apps.messaging',
    title: 'Bank OTP Alert',
    text: 'OTP is 482103 for transaction of INR 10,000 at Swiggy. Valid for 10 mins. Do not share.',
    paymentMethod: 'SMS Alert'
  }
];

export default function App() {
  const [expenses, setExpenses] = useState<VirtualExpense[]>(INITIAL_EXPENSES);
  const [permissionGranted, setPermissionGranted] = useState(true);
  const [activeTab, setActiveTab] = useState<'simulator' | 'code' | 'guide'>('simulator');
  const [toastText, setToastText] = useState<string | null>(null);

  // Push Notification Simulation States
  const [notificationBanner, setNotificationBanner] = useState<{
    appName: string;
    packageName: string;
    title: string;
    text: string;
    paymentMethod: string;
  } | null>(null);

  // Custom simulation inputs
  const [simPackage, setSimPackage] = useState('com.google.android.apps.nbu.paisa.user');
  const [simTitle, setSimTitle] = useState('Google Pay');
  const [simText, setSimText] = useState('Paid ₹350 to Starbucks via GPay');

  const triggerToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => {
      setToastText(null);
    }, 4000);
  };

  // The actual Regex parser in JS replicating the Kotlin logic!
  const parseNotification = (text: string, title: string, packageName: string) => {
    // Amount Regex matches rs., rs, inr, ₹ and digits (with decimal)
    const amountRegex = /(?:(?:Rs\.?|INR|₹)\s*([0-9,]+(?:\.[0-9]{2})?))|([0-9,]+(?:\.[0-9]{2})?\s*(?:Rupees|INR|₹))/i;
    const amountMatch = text.match(amountRegex);
    let amount = 0;

    if (amountMatch) {
      const matchedGroup = amountMatch[1] || amountMatch[2] || amountMatch[0];
      const cleanStr = matchedGroup.replace(/[^0-9.]/g, '');
      amount = parseFloat(cleanStr) || 0;
    }

    if (amount === 0) return null; // No amount found, skip

    // Merchant parser logic
    let merchant = 'Unknown Merchant';
    const lowerText = text.toLowerCase();

    const toPatterns = [
      /to\s+([A-Za-z0-9\s&']{2,25})\s*(?:via|from|on|using|ref|for|debited|spent|balance)/i,
      /paid\s+([A-Za-z0-9\s&']{2,25})/i,
      /spent\s+on\s+([A-Za-z0-9\s&']{2,25})/i,
      /sent\s+to\s+([A-Za-z0-9\s&']{2,25})/i
    ];

    for (const pattern of toPatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        const found = match[1].trim();
        if (found && !found.toLowerCase().includes('rs') && !found.toLowerCase().includes('inr')) {
          merchant = found.replace(/\s+/g, ' ');
          break;
        }
      }
    }

    if (merchant === 'Unknown Merchant' && title && title !== 'SMS' && !title.toLowerCase().includes('pay')) {
      merchant = title.trim();
    }

    // Classify category based on merchant name
    let category: CategoryType = 'OTHER';
    const mName = merchant.toLowerCase();
    if (mName.includes('swiggy') || mName.includes('zomato') || mName.includes('food') || mName.includes('restaurant') || mName.includes('starbucks') || mName.includes('chai') || mName.includes('cafe')) {
      category = 'FOOD';
    } else if (mName.includes('uber') || mName.includes('ola') || mName.includes('rapido') || mName.includes('travel') || mName.includes('fuel') || mName.includes('petrol')) {
      category = 'TRAVEL';
    } else if (mName.includes('amazon') || mName.includes('flipkart') || mName.includes('shopping') || mName.includes('store') || mName.includes('mart') || mName.includes('blinkit')) {
      category = 'SHOPPING';
    } else if (mName.includes('bill') || mName.includes('recharge') || mName.includes('electricity') || mName.includes('jio') || mName.includes('airtel')) {
      category = 'BILLS';
    } else if (mName.includes('netflix') || mName.includes('prime') || mName.includes('spotify') || mName.includes('cinema') || mName.includes('pvr')) {
      category = 'ENTERTAINMENT';
    }

    // Determine payment method from package
    let paymentMethod = 'UPI';
    if (packageName.includes('nbu.paisa')) paymentMethod = 'Google Pay';
    else if (packageName.includes('phonepe')) paymentMethod = 'PhonePe';
    else if (packageName.includes('paytm')) paymentMethod = 'Paytm';
    else if (packageName.includes('messaging') || packageName.includes('mms')) paymentMethod = 'SMS Alert';

    return { amount, merchant, category, paymentMethod };
  };

  const handlePostNotification = (notif: { packageName: string; title: string; text: string; paymentMethod: string }) => {
    // 1. Show the banner sliding down
    setNotificationBanner(notif);

    // 2. Clear banner after 3 seconds
    setTimeout(() => {
      setNotificationBanner(null);
    }, 4500);

    // 3. Skip parsing if notification capture permission is off
    if (!permissionGranted) {
      setTimeout(() => {
        triggerToast('⚠️ Capture blocked: SpendSnap Notification access is disabled!');
      }, 600);
      return;
    }

    // 4. Run parsing algorithm
    setTimeout(() => {
      // Check if text indicates a payment or transaction keyword
      const textLower = notif.text.toLowerCase();
      const keywords = ['debited', 'credited', 'paid', 'sent', 'received', 'spent', 'txn', 'transaction', 'transfer'];
      const hasKeyword = keywords.some(k => textLower.includes(k));
      const hasCurrency = textLower.includes('₹') || textLower.includes('rs') || textLower.includes('inr');

      if (!hasKeyword || !hasCurrency) {
        triggerToast('🔍 Ignored: Notification did not match payment keyword/currency rules.');
        return;
      }

      const parsed = parseNotification(notif.text, notif.title, notif.packageName);
      if (!parsed) {
        triggerToast('🔍 Ignored: Failed to parse valid currency amount.');
        return;
      }

      // Check deduplication (same amount + payee in last 60 seconds)
      const isDuplicate = expenses.some(exp => 
        exp.amount === parsed.amount && 
        exp.merchant === parsed.merchant && 
        (Date.now() - exp.date) < 60000
      );

      if (isDuplicate) {
        triggerToast('🛡️ Deduplication: Ignored duplicate transaction alert.');
        return;
      }

      // Add to unconfirmed database list
      const newCapture: VirtualExpense = {
        id: Math.random().toString(36).substr(2, 9),
        amount: parsed.amount,
        merchant: parsed.merchant,
        category: parsed.category,
        paymentMethod: parsed.paymentMethod,
        date: Date.now(),
        source: 'NOTIFICATION',
        status: 'UNCONFIRMED',
        rawNotificationText: `Package: ${notif.packageName}\nTitle: ${notif.title}\nText: ${notif.text}`
      };

      setExpenses(prev => [newCapture, ...prev]);
      triggerToast(`📸 Capture Success: Captured ₹${parsed.amount} at ${parsed.merchant}`);
    }, 1200);
  };

  const loadTemplate = (tmpl: typeof NOTIFICATION_TEMPLATES[0]) => {
    setSimPackage(tmpl.packageName);
    setSimTitle(tmpl.title);
    setSimText(tmpl.text);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#f5f5f4] flex flex-col font-sans selection:bg-emerald-500/30">
      
      {/* Top Header */}
      <header className="border-b border-white/10 bg-[#050505]/80 backdrop-blur-md px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-50">
        <div>
          <div className="flex items-center gap-3">
            <span className="text-2xl filter drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]">📸</span>
            <h1 className="text-2xl font-light tracking-tight text-white flex items-center gap-2">
              Spend<span className="font-bold text-emerald-500">Snap</span>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 uppercase tracking-widest">
                Kotlin App Generator
              </span>
            </h1>
          </div>
          <p className="text-xs uppercase tracking-widest text-white/40 mt-2">Automated Expense Intelligence • Jetpack Compose & Room DB</p>
        </div>

        {/* Global tab Switcher */}
        <div className="flex bg-white/5 border border-white/10 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('simulator')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'simulator' 
                ? 'bg-emerald-500 text-black shadow-[0_0_12px_rgba(16,185,129,0.4)] font-bold' 
                : 'text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Interactive Simulator</span>
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'code' 
                ? 'bg-emerald-500 text-black shadow-[0_0_12px_rgba(16,185,129,0.4)] font-bold' 
                : 'text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
          >
            <Code2 className="w-4 h-4" />
            <span>View Source Code</span>
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'guide' 
                ? 'bg-emerald-500 text-black shadow-[0_0_12px_rgba(16,185,129,0.4)] font-bold' 
                : 'text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Android Studio Guide</span>
          </button>
        </div>
      </header>


      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8 overflow-hidden flex flex-col">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: SIMULATOR & PLAYGROUND */}
          {activeTab === 'simulator' && (
            <motion.div
              key="simulator-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              {/* Left Column: Notification Sender Control Panel (7 cols) */}
              <div className="lg:col-span-7 space-y-6">
                
                {/* INTRO SPECS CARD */}
                <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                  <h2 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-emerald-400 filter drop-shadow-[0_0_4px_rgba(16,185,129,0.4)]" />
                    <span className="font-light tracking-wide uppercase text-xs text-white/90">How SpendSnap Captures Expenses</span>
                  </h2>
                  <p className="text-xs text-white/60 leading-relaxed font-sans">
                    SpendSnap implements a native Android <code className="bg-black/40 text-emerald-400 border border-white/5 px-1.5 py-0.5 rounded font-mono">NotificationListenerService</code>. Whenever a push notification arrives, SpendSnap parses the text in real-time. If it matches transaction patterns, it immediately saves the extracted amount and payee to your local Room database.
                  </p>
                  
                  <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-white/10 text-center">
                    <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                      <span className="text-[9px] uppercase font-bold tracking-widest text-white/40 block">Min SDK</span>
                      <span className="text-xs font-mono font-bold text-white/90 mt-1 block">26 (Android 8.0)</span>
                    </div>
                    <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                      <span className="text-[9px] uppercase font-bold tracking-widest text-white/40 block">Target SDK</span>
                      <span className="text-xs font-mono font-bold text-white/90 mt-1 block">35 (Android 15)</span>
                    </div>
                    <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                      <span className="text-[9px] uppercase font-bold tracking-widest text-white/40 block">Database</span>
                      <span className="text-xs font-mono font-bold text-white/90 mt-1 block">Room (SQL)</span>
                    </div>
                  </div>
                </div>

                {/* SIMULATED PUSH NOTIFICATION SENDER MODULE */}
                <div className="bg-white/5 p-6 rounded-2xl border border-white/10 space-y-5">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white/80 flex items-center gap-2">
                      <SmartphoneIcon className="w-4 h-4 text-emerald-400" />
                      <span>Notification Sender (Simulator App)</span>
                    </h3>
                    <p className="text-[11px] text-white/40 mt-1 font-sans">Select a quick payment template or craft a custom notification below to watch the capturing service trigger in real-time!</p>
                  </div>

                  {/* Quick Templates */}
                  <div className="space-y-2">
                    <span className="text-[9px] uppercase font-bold tracking-widest text-white/40 block px-0.5">Quick Alerts Templates</span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {NOTIFICATION_TEMPLATES.map((tmpl, idx) => (
                        <button
                          key={idx}
                          onClick={() => loadTemplate(tmpl)}
                          className="text-left bg-black/40 hover:bg-white/5 border border-white/5 hover:border-emerald-500/20 p-2 rounded-xl text-xs flex flex-col justify-between h-[68px] transition-all hover:scale-[1.02] cursor-pointer"
                        >
                          <span className="font-bold text-white/80 truncate w-full">{tmpl.label}</span>
                          <span className="text-[9px] text-white/40 truncate w-full font-mono">{tmpl.text}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom fields */}
                  <div className="space-y-4 pt-3 border-t border-white/10">
                    <span className="text-[9px] uppercase font-bold tracking-widest text-white/40 block px-0.5">Custom Notification payload</span>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] text-white/40 block mb-1 font-mono">Package Name Whitelist</label>
                        <select
                          value={simPackage}
                          onChange={(e) => {
                            setSimPackage(e.target.value);
                            // Set suitable title
                            if (e.target.value === 'com.google.android.apps.nbu.paisa.user') setSimTitle('Google Pay');
                            else if (e.target.value === 'com.phonepe.app') setSimTitle('PhonePe Alert');
                            else if (e.target.value === 'net.one97.paytm') setSimTitle('Paytm');
                            else setSimTitle('SMS Messaging');
                          }}
                          className="w-full bg-black/40 border border-white/10 px-3 py-2 rounded-xl text-xs text-white/80 outline-none focus:border-emerald-500/40 transition-colors"
                        >
                          <option value="com.google.android.apps.nbu.paisa.user">Google Pay (paisa.user)</option>
                          <option value="com.phonepe.app">PhonePe (com.phonepe.app)</option>
                          <option value="net.one97.paytm">Paytm (net.one97.paytm)</option>
                          <option value="com.google.android.apps.messaging">Google Messages (SMS)</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] text-white/40 block mb-1 font-mono">Alert Title</label>
                        <input
                          type="text"
                          value={simTitle}
                          onChange={(e) => setSimTitle(e.target.value)}
                          className="w-full bg-black/40 border border-white/10 px-3 py-2 rounded-xl text-xs text-white/80 outline-none focus:border-emerald-500/40 transition-colors font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] text-white/40 block mb-1 font-mono">Notification text</label>
                      <input
                        type="text"
                        value={simText}
                        onChange={(e) => setSimText(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 px-3 py-2.5 rounded-xl text-xs text-[#f5f5f4] outline-none font-mono focus:border-emerald-500/40 transition-colors"
                      />
                    </div>

                    <button
                      onClick={() => handlePostNotification({
                        packageName: simPackage,
                        title: simTitle,
                        text: simText,
                        paymentMethod: simPackage.includes('nbu') ? 'Google Pay' : simPackage.includes('phonepe') ? 'PhonePe' : simPackage.includes('paytm') ? 'Paytm' : 'SMS Alert'
                      })}
                      className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-3.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-[0_0_16px_rgba(16,185,129,0.2)] uppercase tracking-wider cursor-pointer"
                    >
                      <Send className="w-4 h-4 shrink-0" />
                      <span>Post Simulated Notification Alert</span>
                    </button>
                  </div>
                </div>

                {/* DEBUGGER LOGS VIEW */}
                <div className="bg-white/5 p-6 rounded-2xl border border-white/10 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-white/80 flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-emerald-400" />
                      <span className="uppercase text-[10px] tracking-wider">Device Logcat (SpendSnap captures)</span>
                    </span>
                    <span className="text-[8px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 uppercase font-bold tracking-widest">Active</span>
                  </div>

                  <div className="bg-black/50 border border-white/5 rounded-xl p-4 font-mono text-[10px] leading-relaxed text-white/50 h-32 overflow-y-auto space-y-1">
                    <div>[D/SpendSnapListener] Service initialized. Listening for special Special App Access intents...</div>
                    <div>[D/SpendSnapListener] Querying secure Settings.Secure.enabled_notification_listeners</div>
                    <div>[D/SpendSnapListener] Access listener state: <span className={permissionGranted ? "text-emerald-400 font-bold" : "text-rose-400"}>{permissionGranted ? "GRANTED" : "DENIED"}</span></div>
                    {expenses.filter(e => e.source === 'NOTIFICATION').slice(0, 3).map((e) => (
                      <div key={e.id} className="text-white/80">
                        [I/SpendSnapListener] Trigger parsed alert! Amount: ₹{e.amount} | Payee: "{e.merchant}" | Method: {e.paymentMethod} (Inserted id: {Math.floor(Math.random() * 100)})
                      </div>
                    ))}
                    <div>[D/SpendSnapListener] Waiting for incoming packet streams...</div>
                  </div>
                </div>
              </div>

              {/* Right Column: Virtual Phone Screen (5 cols) */}
              <div className="lg:col-span-5 flex justify-center sticky top-24 pb-8">
                {/* Simulated Push Notification Banner Layer on Top of Mobile Mockup */}
                <div className="relative">
                  <AnimatePresence>
                    {notificationBanner && (
                      <motion.div
                        initial={{ y: -60, opacity: 0, scale: 0.9 }}
                        animate={{ y: 16, opacity: 1, scale: 1 }}
                        exit={{ y: -60, opacity: 0, scale: 0.9 }}
                        transition={{ type: 'spring', damping: 18 }}
                        className="absolute top-0 left-4 right-4 bg-black/95 border border-white/10 rounded-2xl p-3.5 shadow-2xl z-[100] backdrop-blur flex gap-3 select-none"
                      >
                        <div className="w-9 h-9 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center rounded-xl text-base shrink-0">
                          🛎️
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center text-[10px] text-white/40 font-mono mb-0.5">
                            <span className="font-bold uppercase tracking-widest">{notificationBanner.title}</span>
                            <span>now</span>
                          </div>
                          <p className="text-xs text-white/90 leading-tight font-sans line-clamp-2">{notificationBanner.text}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <PhoneMockup
                    expenses={expenses}
                    setExpenses={setExpenses}
                    permissionGranted={permissionGranted}
                    setPermissionGranted={setPermissionGranted}
                    triggerToast={triggerToast}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 2: CODE EXPLORER */}
          {activeTab === 'code' && (
            <motion.div
              key="code-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <CodeExplorer />
            </motion.div>
          )}

          {/* TAB 3: SETUP GUIDE */}
          {activeTab === 'guide' && (
            <motion.div
              key="guide-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-3xl mx-auto"
            >
              <SetupGuide />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Floating System-Wide Toasts (React side) */}
      <AnimatePresence>
        {toastText && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#050505] text-emerald-400 border border-emerald-500/30 font-semibold px-5 py-3 rounded-2xl shadow-[0_0_24px_rgba(16,185,129,0.15)] z-[999] text-xs flex items-center gap-2.5 backdrop-blur-md"
          >
            <span className="text-base filter drop-shadow-[0_0_4px_rgba(16,185,129,0.5)]">✨</span>
            <span>{toastText}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
