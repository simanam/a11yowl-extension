import { useState, useEffect, useRef, useCallback } from 'react';

interface NarrationEntry {
  id: number;
  text: string;
  context?: string;
  direction?: string;
}

interface VoiceOption {
  name: string;
  lang: string;
}

let entryId = 0;

export default function ScreenReaderPage() {
  const [active, setActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [narrations, setNarrations] = useState<NarrationEntry[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [speed, setSpeed] = useState(1.0);
  const [hideScreen, setHideScreen] = useState(false);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const logRef = useRef<HTMLDivElement>(null);

  // Listen for narration events from content script
  useEffect(() => {
    const handler = (message: { type: string; text?: string; context?: string; direction?: string }) => {
      if (message.type === 'SCREEN_READER_NARRATION' && message.text) {
        setNarrations((prev) => [
          ...prev,
          {
            id: ++entryId,
            text: message.text!,
            context: message.context,
            direction: message.direction,
          },
        ]);
      }
    };
    chrome.runtime.onMessage.addListener(handler);
    return () => chrome.runtime.onMessage.removeListener(handler);
  }, []);

  // Auto-scroll narration log
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [narrations]);

  // Auto-start screen reader when entering the page
  useEffect(() => {
    setActive(true);
    setNarrations([]);
    chrome.runtime.sendMessage({ type: 'START_SCREEN_READER' }).catch(() => {});

    return () => {
      chrome.runtime.sendMessage({ type: 'STOP_SCREEN_READER' }).catch(() => {});
    };
  }, []);

  // Fetch voices lazily when settings panel is opened
  useEffect(() => {
    if (!showSettings || voices.length > 0) return;
    // Small delay to ensure content script + screen reader module are loaded
    const timer = setTimeout(() => {
      chrome.runtime.sendMessage({ type: 'SR_GET_VOICES' }).then((res: any) => {
        if (res?.voices) setVoices(res.voices);
      }).catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [showSettings, voices.length]);

  const navigate = useCallback((direction: 'next' | 'prev') => {
    if (!active) return;
    chrome.runtime.sendMessage({ type: 'SR_NAVIGATE', direction }).catch(() => {});
  }, [active]);

  const select = useCallback(() => {
    if (!active) return;
    chrome.runtime.sendMessage({ type: 'SR_SELECT' }).catch(() => {});
  }, [active]);

  const escape = useCallback(() => {
    if (!active) return;
    chrome.runtime.sendMessage({ type: 'SR_ESCAPE' }).catch(() => {});
    setActive(false);
  }, [active]);

  const toggleMute = useCallback(() => {
    const newMuted = !muted;
    setMuted(newMuted);
    chrome.runtime.sendMessage({ type: 'SR_SET_MUTED', muted: newMuted }).catch(() => {});
  }, [muted]);

  const handleSpeedChange = useCallback((newSpeed: number) => {
    setSpeed(newSpeed);
    chrome.runtime.sendMessage({ type: 'SR_SET_SPEED', rate: newSpeed }).catch(() => {});
  }, []);

  const handleVoiceChange = useCallback((voiceName: string) => {
    setSelectedVoice(voiceName);
    chrome.runtime.sendMessage({
      type: 'SR_SET_VOICE',
      voiceName: voiceName || null,
    }).catch(() => {});
  }, []);

  const toggleHideScreen = useCallback(() => {
    const newHide = !hideScreen;
    setHideScreen(newHide);
    chrome.runtime.sendMessage({ type: 'SR_SET_HIDE_SCREEN', hide: newHide }).catch(() => {});
  }, [hideScreen]);

  // Keyboard shortcuts when panel is focused
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!active) return;
      // Don't capture keyboard when user is in a form field
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA') return;

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          navigate('prev');
          break;
        case 'ArrowRight':
          e.preventDefault();
          navigate('next');
          break;
        case ' ':
          e.preventDefault();
          select();
          break;
        case 'Escape':
          e.preventDefault();
          escape();
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [active, navigate, select, escape]);

  return (
    <div className="flex flex-col h-[calc(100vh-120px)]">
      {/* Navigation buttons — always visible */}
      <div className="space-y-3 mb-4 shrink-0">
        <div className="grid grid-cols-4 gap-2">
          <NavButton
            label="Previous"
            icon={<ChevronLeftIcon />}
            color="purple"
            onClick={() => navigate('prev')}
            disabled={!active}
          />
          <NavButton
            label="Next"
            icon={<ChevronRightIcon />}
            color="purple"
            onClick={() => navigate('next')}
            disabled={!active}
          />
          <NavButton
            label="Select"
            icon={<SelectIcon />}
            color="purple"
            onClick={select}
            disabled={!active}
          />
          <NavButton
            label="Escape"
            icon={<EscapeIcon />}
            color="gray"
            onClick={escape}
            disabled={!active}
          />
        </div>

        {/* Keyboard shortcut hints */}
        <div className="grid grid-cols-4 gap-2">
          <KBHint label="Left" />
          <KBHint label="Right" />
          <KBHint label="Space" />
          <KBHint label="Esc" />
        </div>

        {/* How to use link + Settings button */}
        <div className="flex items-center justify-between">
          <a
            href="https://www.w3.org/WAI/perspective-videos/speech/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[#5b4fcf] hover:underline"
          >
            How to use a screen reader
          </a>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors"
          >
            <SettingsIcon />
            <span className="font-medium">Settings</span>
          </button>
        </div>
      </div>

      {/* Settings panel */}
      {showSettings && (
        <div className="shrink-0 mb-4 space-y-3 bg-gray-50 rounded-xl p-3 border border-gray-200">
          {/* Voice toggle */}
          <SettingRow label="Screen reader voice">
            <ToggleSwitch on={!muted} onToggle={toggleMute} />
          </SettingRow>

          {/* Hide screen */}
          <SettingRow label="Hide screen">
            <ToggleSwitch on={hideScreen} onToggle={toggleHideScreen} />
          </SettingRow>

          {/* Speed */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm text-gray-700">Speed: {speed.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={speed}
              onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{
                background: `linear-gradient(to right, #5b4fcf 0%, #5b4fcf ${((speed - 0.5) / 1.5) * 100}%, #d1d5db ${((speed - 0.5) / 1.5) * 100}%, #d1d5db 100%)`,
              }}
            />
          </div>

          {/* Voice selection */}
          {voices.length > 0 && (
            <div>
              <span className="text-sm text-gray-700 block mb-1.5">Voice</span>
              <select
                value={selectedVoice}
                onChange={(e) => handleVoiceChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#5b4fcf]/30"
              >
                <option value="">Default</option>
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Narration header + mute toggle — always visible */}
      <div className="flex items-center justify-between mb-2 shrink-0">
        <span className="text-sm font-semibold text-gray-700">Narration</span>
        <button
          onClick={toggleMute}
          className="flex items-center gap-1.5 text-xs text-[#5b4fcf] hover:underline"
        >
          {muted ? <MutedIcon /> : <SpeakerIcon />}
          {muted ? 'Unmute' : 'Mute'}
        </button>
      </div>

      {/* Chat-like narration log — only this scrolls */}
      <div
        ref={logRef}
        className="flex-1 overflow-y-auto space-y-1 min-h-0 pb-2"
      >
        {narrations.length === 0 && (
          <p className="text-xs text-gray-400 italic py-8 text-center">
            Screen reader will start narrating...
          </p>
        )}
        {narrations.map((entry, i) => {
          const isLatest = i === narrations.length - 1;
          return (
            <div key={entry.id}>
              {/* Direction label between entries */}
              {entry.direction && entry.direction !== 'select' && (
                <div className="flex items-center gap-2 py-1">
                  <DirectionLabel direction={entry.direction} />
                </div>
              )}
              {entry.direction === 'select' && (
                <div className="flex items-center gap-2 py-1">
                  <span className="text-[10px] font-medium text-[#5b4fcf] bg-[#5b4fcf]/10 rounded px-1.5 py-0.5 border border-[#5b4fcf]/20">
                    Select
                  </span>
                </div>
              )}
              {/* Context tag */}
              {entry.context && (
                <span className="inline-block text-[10px] font-medium text-gray-500 bg-gray-100 rounded px-1.5 py-0.5 mb-0.5">
                  {entry.context}
                </span>
              )}
              {/* Narration bubble */}
              <div
                className={`rounded-xl px-3 py-2.5 text-sm leading-relaxed ${
                  isLatest
                    ? 'bg-emerald-700 text-white'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                &ldquo;{entry.text}&rdquo;
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- Sub-components ---

function DirectionLabel({ direction }: { direction: string }) {
  if (direction === 'next') {
    return (
      <span className="text-[10px] font-medium text-gray-400 bg-white rounded px-1.5 py-0.5 border border-gray-200">
        Next
      </span>
    );
  }
  if (direction === 'prev') {
    return (
      <span className="text-[10px] font-medium text-gray-400 bg-white rounded px-1.5 py-0.5 border border-gray-200">
        Previous
      </span>
    );
  }
  if (direction === 'end') {
    return (
      <span className="text-[10px] font-medium text-amber-600 bg-amber-50 rounded px-1.5 py-0.5 border border-amber-200">
        End of page
      </span>
    );
  }
  if (direction === 'start') {
    return (
      <span className="text-[10px] font-medium text-amber-600 bg-amber-50 rounded px-1.5 py-0.5 border border-amber-200">
        Beginning of page
      </span>
    );
  }
  return null;
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-700">{label}</span>
      {children}
    </div>
  );
}

function ToggleSwitch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`relative w-[52px] h-7 rounded-full transition-colors ${
        on ? 'bg-green-500' : 'bg-gray-300'
      }`}
    >
      <span
        className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${
          on ? 'translate-x-[24px]' : 'translate-x-0.5'
        }`}
      />
      <span
        className={`absolute inset-0 flex items-center text-[10px] font-bold text-white ${
          on ? 'justify-start pl-1.5' : 'justify-end pr-1.5'
        }`}
      >
        {on ? 'ON' : 'OFF'}
      </span>
    </button>
  );
}

function NavButton({
  label,
  icon,
  color,
  onClick,
  disabled,
}: {
  label: string;
  icon: React.ReactNode;
  color: 'purple' | 'gray';
  onClick: () => void;
  disabled: boolean;
}) {
  const colors =
    color === 'purple'
      ? 'bg-[#5b4fcf] text-white hover:bg-[#4a3fb8] disabled:bg-[#5b4fcf]/40'
      : 'bg-gray-100 text-gray-500 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-300';

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex flex-col items-center justify-center gap-1 rounded-xl py-3 px-2 transition-colors ${colors}`}
    >
      {icon}
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}

function KBHint({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center">
      <kbd className="text-[10px] font-mono bg-white border border-gray-300 rounded px-2 py-0.5 text-gray-600">
        {label}
      </kbd>
    </div>
  );
}

// --- Icons ---

function ChevronLeftIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  );
}

function SelectIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="12" r="3" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v4m0 12v4m10-10h-4M6 12H2" />
    </svg>
  );
}

function EscapeIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5m7-7l-7 7 7 7" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707A1 1 0 0112 5v14a1 1 0 01-1.707.707L5.586 15z" />
    </svg>
  );
}

function MutedIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707A1 1 0 0112 5v14a1 1 0 01-1.707.707L5.586 15z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
    </svg>
  );
}
