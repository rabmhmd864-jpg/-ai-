import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { RafiqAppIcon } from './BrandIllustrations';

interface SplashScreenProps {
  voiceEnabled: boolean;
  onFinish: () => void;
}

const DISPLAY_DURATION_MS = 2300;
const FADE_DURATION_MS = 400;

export function SplashScreen({ voiceEnabled, onFinish }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playedRef = useRef(false);

  async function playDeveloperVoice() {
    if (!voiceEnabled || playedRef.current) return;
    playedRef.current = true;

    try {
      const audio = new Audio('/api/ai/intro-audio');
      audio.volume = 0.42;
      audioRef.current = audio;
      audio.onplay = () => {
        setIsSpeaking(true);
        setAudioBlocked(false);
      };
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => {
        setIsSpeaking(false);
        // Gentle browser speech fallback if server audio is unavailable
        try {
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            const utter = new SpeechSynthesisUtterance('AboTalib');
            utter.lang = 'en-US';
            utter.volume = 0.35;
            utter.rate = 0.9;
            utter.onstart = () => setIsSpeaking(true);
            utter.onend = () => setIsSpeaking(false);
            window.speechSynthesis.speak(utter);
          }
        } catch {
          // Ignore silently
        }
      };

      await audio.play();
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError') {
        // Browser requires a user gesture before playing audio
        playedRef.current = false;
        setAudioBlocked(true);
      }
    }
  }

  useEffect(() => {
    const speakTimer = voiceEnabled
      ? window.setTimeout(() => {
          void playDeveloperVoice();
        }, 320)
      : undefined;

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, DISPLAY_DURATION_MS);

    const doneTimer = window.setTimeout(() => {
      onFinish();
    }, DISPLAY_DURATION_MS + FADE_DURATION_MS);

    return () => {
      if (speakTimer) window.clearTimeout(speakTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [voiceEnabled, onFinish]);

  function handleInteraction() {
    if (audioBlocked && voiceEnabled) {
      void playDeveloperVoice();
      // Give the soft name pronunciation a moment to finish before dismissing
      window.setTimeout(() => {
        setExiting(true);
        window.setTimeout(() => onFinish(), FADE_DURATION_MS);
      }, 950);
      return;
    }
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => onFinish(), FADE_DURATION_MS);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleInteraction}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleInteraction();
      }}
      aria-label="تخطي شاشة الترحيب"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between px-6 py-10 select-none transition-all duration-[400ms] ease-out cursor-pointer ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(640px 420px at 50% 38%, rgba(45, 139, 255, 0.28) 0%, rgba(12, 35, 90, 0) 68%), linear-gradient(165deg, #06153C 0%, #0C235A 52%, #071947 100%)',
      }}
    >
      {/* Top bar with subtle audio status affordance */}
      <div className="w-full max-w-md flex items-center justify-end h-10">
        {voiceEnabled && audioBlocked && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-medium text-[#DDEAFF]">
            <Volume2 className="w-3.5 h-3.5" />
            <span>اضغط لسماع الصوت</span>
          </span>
        )}
        {!voiceEnabled && (
          <span className="inline-flex items-center text-white/40" aria-label="الصوت مكتوم">
            <VolumeX className="w-4 h-4" />
          </span>
        )}
      </div>

      {/* Center brand lockup */}
      <div className="flex flex-col items-center text-center gap-5">
        <div className="splash-rise-1 relative">
          <div
            className="absolute -inset-4 rounded-[32px] bg-[#2d8bff]/25 blur-2xl pointer-events-none"
            aria-hidden="true"
          />
          <RafiqAppIcon
            size={104}
            className="relative rounded-[26px] shadow-[0_20px_50px_rgba(0,0,0,0.45)] ring-1 ring-white/20"
          />
        </div>

        <div className="splash-rise-2 space-y-2">
          <div
            dir="ltr"
            className="text-4xl sm:text-[42px] font-extrabold tracking-tight leading-none"
          >
            <span className="text-white">Rafiq</span>{' '}
            <span className="text-[#38BDF8]">AI</span>
          </div>
          <p className="text-sm sm:text-[15px] font-medium text-[#C8DAFF]/90">
            رفيقك الذكي لتنظيم وقتك ومذاكرتك
          </p>
        </div>

        {/* Sleek hairline progress bar */}
        <div className="splash-rise-2 w-40 h-[3px] rounded-full bg-white/15 overflow-hidden mt-2">
          <div className="splash-progress-fill h-full w-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#60A5FA] to-[#FFFFFF]" />
        </div>
      </div>

      {/* Professional developer credit footer */}
      <footer className="splash-rise-3 flex flex-col items-center gap-1.5" dir="ltr">
        <div className="flex items-center gap-3 w-48">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/25" />
          <span className="text-[10px] font-medium tracking-[0.22em] text-[#9BB8F0]">
            DEVELOPED BY
          </span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/25" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xl sm:text-[22px] font-extrabold tracking-[0.06em] bg-gradient-to-b from-white via-[#E2EEFF] to-[#8DC8FF] bg-clip-text text-transparent">
            AboTalib
          </span>
          {isSpeaking && (
            <Volume2 className="w-4 h-4 text-[#7DD3FC]" aria-hidden="true" />
          )}
        </div>
      </footer>
    </div>
  );
}
