import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Loader2, Mic, Send, Square } from 'lucide-react';

interface VoiceComposerBarProps {
  onSubmitText: (text: string, source: 'voice' | 'text') => Promise<void>;
  isScheduling: boolean;
  onStatusError: (message: string) => void;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result ?? '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الملف الصوتي.'));
    reader.readAsDataURL(blob);
  });
}

export function VoiceComposerBar({
  onSubmitText,
  isScheduling,
  onStatusError,
}: VoiceComposerBarProps) {
  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [lastSource, setLastSource] = useState<'voice' | 'text'>('text');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

  const isBusy = isScheduling || isTranscribing;

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  async function transcribeAudioBlob(blob: Blob) {
    setIsTranscribing(true);
    try {
      const audioBase64 = await blobToBase64(blob);
      const response = await fetch('/api/ai/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: blob.type || 'audio/webm',
        }),
      });
      const data = (await response.json()) as { transcript?: string; error?: string };
      if (!response.ok || !data.transcript) {
        onStatusError(data.error ?? 'تعذر تحويل الصوت إلى نص.');
        return;
      }
      const clean = data.transcript.trim();
      setText(clean);
      setLastSource('voice');
      await onSubmitText(clean, 'voice');
      setText('');
    } catch {
      onStatusError('تعذر الاتصال بخدمة تحويل الصوت. حاول مرة أخرى أو اكتب مهامك يدوياً.');
    } finally {
      setIsTranscribing(false);
    }
  }

  async function toggleRecording() {
    if (isBusy) return;

    if (isRecording) {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);
      setRecordingSeconds(0);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onStatusError('المتصفح لا يدعم تسجيل الصوت هنا. يمكنك كتابة مهامك مباشرة.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        if (blob.size > 200) {
          void transcribeAudioBlob(blob);
        } else {
          onStatusError('التسجيل قصير جداً. اضغط الميكروفون وتحدث بوضوح.');
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      onStatusError('يرجى السماح بالوصول إلى الميكروفون لتسجيل مهامك بالصوت.');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned || isBusy || isRecording) return;
    await onSubmitText(cleaned, lastSource);
    setText('');
    setLastSource('text');
  }

  const mm = String(Math.floor(recordingSeconds / 60)).padStart(2, '0');
  const ss = String(recordingSeconds % 60).padStart(2, '0');

  return (
    <div className="w-full space-y-2">
      <form
        onSubmit={handleSubmit}
        className="rafiq-input-bar rounded-full px-2.5 py-2 flex items-center gap-2.5 transition-shadow"
      >
        {/* Right side (first in RTL): Send Button */}
        <button
          type="submit"
          disabled={isBusy || isRecording || !text.trim()}
          aria-label="إرسال المهام للذكاء الاصطناعي"
          className="w-11 h-11 rounded-full bg-gradient-to-br from-[#2b82ff] to-[#145ae8] text-white flex items-center justify-center shrink-0 shadow-md hover:brightness-105 active:scale-95 transition-all disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer"
        >
          {isScheduling ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-[18px] h-[18px] -rotate-12" />
          )}
        </button>

        {/* Center input */}
        <label htmlFor="rafiq-task-input" className="sr-only">
          اكتب أو تحدث بمهامك الدراسية
        </label>
        <input
          id="rafiq-task-input"
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setLastSource('text');
          }}
          disabled={isBusy || isRecording}
          placeholder={
            isRecording
              ? `جاري التسجيل... ${mm}:${ss}`
              : isTranscribing
                ? 'جاري تحويل صوتك إلى نص...'
                : isScheduling
                  ? 'جاري تنظيم جدولك بالذكاء الاصطناعي...'
                  : 'اكتب أو تحدث هنا...'
          }
          className="flex-1 min-w-0 bg-transparent text-center text-[#0c235a] placeholder:text-[#637497] text-[15px] md:text-base font-medium outline-none disabled:opacity-80"
        />

        {/* Left side (last in RTL): Microphone Button */}
        <button
          type="button"
          onClick={() => void toggleRecording()}
          disabled={isBusy}
          aria-label={isRecording ? 'إيقاف التسجيل الصوتي' : 'تحدث لتسجيل المهام بالصوت'}
          className={`relative w-11 h-11 rounded-full flex items-center justify-center shrink-0 shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
            isRecording
              ? 'bg-[#E11D48] text-white'
              : 'bg-gradient-to-br from-[#2b82ff] to-[#145ae8] text-white hover:brightness-105'
          }`}
        >
          {isRecording && (
            <span
              className="recording-pulse absolute inset-0 rounded-full bg-[#E11D48]/60 pointer-events-none"
              aria-hidden="true"
            />
          )}
          {isTranscribing ? (
            <Loader2 className="w-5 h-5 animate-spin relative z-10" />
          ) : isRecording ? (
            <Square className="w-4 h-4 fill-current relative z-10" />
          ) : (
            <Mic className="w-5 h-5 relative z-10" />
          )}
        </button>
      </form>

      {(isRecording || isTranscribing || isScheduling) && (
        <p className="text-center text-xs font-medium text-[#1D63F2] tabular-nums" aria-live="polite">
          {isRecording
            ? `استمع إليك الآن (${mm}:${ss}) — اضغط زر الإيقاف لترتيب الجدول تلقائياً`
            : isTranscribing
              ? 'يتم الآن تحويل التسجيل الصوتي إلى نص عربي دقيق...'
              : 'يقوم Rafiq AI الآن بترتيب دروسك ومهامك حسب الأولوية...'}
        </p>
      )}
    </div>
  );
}
