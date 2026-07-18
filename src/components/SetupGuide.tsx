import React from 'react';
import { Terminal, Download, ArrowRight, Settings, Smartphone, CheckCircle, HelpCircle } from 'lucide-react';

export default function SetupGuide() {
  return (
    <div className="space-y-8 text-[#f5f5f4] selection:bg-emerald-500/20">
      <div>
        <h2 className="text-2xl font-light tracking-tight text-white mb-2">Android Studio <span className="font-bold text-emerald-500">Setup Guide</span></h2>
        <p className="text-sm text-white/40 font-sans">Follow these steps to import, compile, and run SpendSnap on your Android device or Emulator.</p>
      </div>

      {/* STEP 1 */}
      <div className="bg-[#050505] border border-white/10 rounded-xl p-6 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 left-0 h-full w-1 bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]" />
        <div className="flex items-start gap-4">
          <div className="bg-emerald-500/10 text-emerald-400 p-2.5 rounded-lg border border-emerald-500/20 shrink-0">
            <Download className="w-5.5 h-5.5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[9px] font-bold tracking-widest uppercase bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-mono border border-emerald-500/20">STEP 1</span>
              <h3 className="text-base font-semibold text-white">Export the Source Code</h3>
            </div>
            <p className="text-sm text-white/40 mb-4 font-sans leading-relaxed">
              Download the project files from this workspace using the <strong className="text-white/95 font-medium">Export ZIP</strong> or <strong className="text-white/95 font-medium">Export to GitHub</strong> option in the top-right Settings menu of Google AI Studio.
            </p>
            <div className="bg-black p-3.5 rounded-lg border border-white/5 text-xs font-mono text-white/50 flex items-center justify-between">
              <span>Output: /android/spendsnap-app/</span>
              <span className="text-emerald-400 font-semibold">Contains build.gradle.kts & app/</span>
            </div>
          </div>
        </div>
      </div>

      {/* STEP 2 */}
      <div className="bg-[#050505] border border-white/10 rounded-xl p-6 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 left-0 h-full w-1 bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]" />
        <div className="flex items-start gap-4">
          <div className="bg-emerald-500/10 text-emerald-400 p-2.5 rounded-lg border border-emerald-500/20 shrink-0">
            <Terminal className="w-5.5 h-5.5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[9px] font-bold tracking-widest uppercase bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-mono border border-emerald-500/20">STEP 2</span>
              <h3 className="text-base font-semibold text-white">Import into Android Studio</h3>
            </div>
            <p className="text-sm text-white/40 mb-3 font-sans leading-relaxed">
              Open <strong className="text-white/95 font-medium">Android Studio (Ladybug or newer)</strong> and choose <strong className="text-white/95 font-medium">Open an Existing Project</strong>. Navigate to the exported <code className="bg-black px-1.5 py-0.5 rounded text-emerald-400 font-mono text-xs border border-white/5">/android/spendsnap-app</code> folder and click OK.
            </p>
            <ul className="text-xs space-y-2 text-white/40 list-disc pl-5 font-sans leading-relaxed">
              <li>Android Studio will trigger a Gradle Sync automatically.</li>
              <li>Wait for the build to finish. It is configured with <strong className="text-emerald-400 font-medium">Target SDK 35</strong> and <strong className="text-emerald-400 font-medium">Kotlin 1.9.23 / Compose 1.6</strong>.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* STEP 3 */}
      <div className="bg-[#050505] border border-white/10 rounded-xl p-6 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 left-0 h-full w-1 bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]" />
        <div className="flex items-start gap-4">
          <div className="bg-emerald-500/10 text-emerald-400 p-2.5 rounded-lg border border-emerald-500/20 shrink-0">
            <Settings className="w-5.5 h-5.5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[9px] font-bold tracking-widest uppercase bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-mono border border-emerald-500/20">STEP 3</span>
              <h3 className="text-base font-semibold text-white">Configure Notification Listener Access</h3>
            </div>
            <p className="text-sm text-white/40 mb-3 font-sans leading-relaxed">
              Because the <code className="text-emerald-400 font-mono text-xs bg-black px-1 py-0.5 rounded border border-white/5">NotificationListenerService</code> accesses incoming device alerts, Android requires the user to grant explicit permissions via a secure system settings panel.
            </p>
            <div className="bg-black p-4 rounded-lg border border-white/5 text-sm space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/70 font-mono">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span>On your test phone or emulator:</span>
              </div>
              <p className="text-xs text-white/40 font-sans leading-relaxed">
                Go to <strong className="text-white/90 font-medium">Settings &gt; Apps &gt; Special App Access &gt; Notification Access</strong> (or search "Notification Access" in Settings).
              </p>
              <p className="text-xs text-white/40 font-sans leading-relaxed">
                Find <strong className="text-white/90 font-medium">SpendSnap</strong> and toggle the switch <strong className="text-emerald-400 font-medium font-mono uppercase text-[10px]">ON</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* STEP 4 */}
      <div className="bg-[#050505] border border-white/10 rounded-xl p-6 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 left-0 h-full w-1 bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]" />
        <div className="flex items-start gap-4">
          <div className="bg-emerald-500/10 text-emerald-400 p-2.5 rounded-lg border border-emerald-500/20 shrink-0">
            <CheckCircle className="w-5.5 h-5.5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[9px] font-bold tracking-widest uppercase bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-mono border border-emerald-500/20">STEP 4</span>
              <h3 className="text-base font-semibold text-white">Test Using the Notification Sender</h3>
            </div>
            <p className="text-sm text-white/40 mb-3 font-sans leading-relaxed">
              Testing transactional SMS / GPay pushes is notoriously difficult on fresh emulator instances. We have provided a companion <strong className="text-emerald-400 font-medium">Notification Sender</strong> utility.
            </p>
            <ul className="text-xs space-y-2 text-white/40 pl-5 list-disc font-sans leading-relaxed">
              <li>Compile and install the <strong className="text-white/90 font-medium">spendsnap-notification-sender</strong> module onto the same device.</li>
              <li>Launch it and tap any test button (GPay, Paytm, Bank SMS).</li>
              <li>A push notification will trigger. SpendSnap will immediately intercept it, parse the rupee value, find the merchant name using regex, and present a toast notification!</li>
            </ul>
          </div>
        </div>
      </div>

      {/* TROUBLESHOOTING */}
      <div className="border border-amber-500/20 bg-amber-500/5 rounded-xl p-5 text-white/60">
        <div className="flex items-center gap-2 text-amber-400 font-medium mb-2.5">
          <HelpCircle className="w-5 h-5 filter drop-shadow-[0_0_4px_rgba(245,158,11,0.3)]" />
          <span className="text-xs uppercase tracking-wider font-bold font-mono">Troubleshooting Tips</span>
        </div>
        <p className="text-xs leading-relaxed font-sans text-white/50">
          If notifications are not being captured, verify that you have granted permission to <strong className="text-white/80 font-medium">SpendSnap Notification Capture</strong>. Sometimes, Android kills services on background memory cleanup; restarting the SpendSnap app will automatically re-bind the listener service instantly.
        </p>
      </div>
    </div>
  );
}
