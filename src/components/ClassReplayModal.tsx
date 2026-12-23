import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  History,
  Play,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { ReplaySegmentItem } from '../types/browser';
import { formatBytes } from '../utils/browserEngine';
import {
  formatReplayClock,
  sumReplayBytes,
  sumReplayDurationMs,
} from '../utils/classReplayBuffer';
import { useI18n } from '../i18n';

interface ClassReplayModalProps {
  open: boolean;
  isBuffering: boolean;
  tabTitle: string;
  bufferDurationSeconds: number;
  hasLiveAudio: boolean;
  segments: ReplaySegmentItem[];
  onClose: () => void;
  onStartBuffering: () => void;
  onStopBuffering: () => void;
  onRefreshLatest: () => Promise<void>;
  onOpenPerformanceSettings: () => void;
}

const SPEED_OPTIONS = [1, 1.25, 1.5, 2] as const;

export function ClassReplayModal({
  open,
  isBuffering,
  tabTitle,
  bufferDurationSeconds,
  hasLiveAudio,
  segments,
  onClose,
  onStartBuffering,
  onStopBuffering,
  onRefreshLatest,
  onOpenPerformanceSettings,
}: ClassReplayModalProps) {
  const { isEn, dir } = useI18n();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [refreshing, setRefreshing] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedIndex(Math.max(0, segments.length - 1));
  }, [open, segments.length]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const safeIndex = Math.max(0, Math.min(selectedIndex, Math.max(0, segments.length - 1)));
  const currentSegment = segments[safeIndex] || null;
  const totalMs = sumReplayDurationMs(segments);
  const totalBytes = sumReplayBytes(segments);

  const downloadSegment = (seg: ReplaySegmentItem, index: number) => {
    const a = document.createElement('a');
    a.href = seg.url;
    const stamp = new Date(seg.startedAt).toTimeString().slice(0, 8).replace(/:/g, '-');
    a.download = `sepanj-class-replay-${stamp}-part${index + 1}.webm`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleFlushAndJump = async () => {
    setRefreshing(true);
    try {
      await onRefreshLatest();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Class Instant Replay' : 'بازپخش لحظات اخیر کلاس'}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/70 backdrop-blur-[2px] p-2.5 sm:p-4"
    >
      <div
        dir={dir}
        className={`animate-pop-in flex flex-col w-full max-w-3xl max-h-[90dvh] overflow-hidden rounded-2xl bg-white dark:bg-[#171A22] border border-slate-200 dark:border-slate-800 shadow-2xl ${isEn ? 'text-left' : 'text-right'}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                isBuffering
                  ? 'bg-emerald-600 text-white'
                  : 'bg-indigo-100 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400'
              }`}
            >
              <History className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isEn
                    ? 'Class Instant Replay (Video + Audio)'
                    : 'بازپخش لحظات اخیر کلاس (تصویر + صدا)'}
                </h2>
                {isBuffering && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {isEn ? 'Buffering' : 'در حال نگهداری'}
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {isEn
                  ? `Target tab: ${tabTitle} · RAM buffer limit: ${bufferDurationSeconds}s`
                  : `تب هدف: ${tabTitle} · سقف بافر رم: ${bufferDurationSeconds} ثانیه`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'بستن'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Controls Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#13161D] p-3">
            <div className="flex flex-wrap items-center gap-2">
              {isBuffering ? (
                <>
                  <button
                    type="button"
                    onClick={onStopBuffering}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-2 text-xs font-medium text-white shadow-2xs"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>{isEn ? 'Stop buffer' : 'توقف بافر'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={refreshing}
                    onClick={() => void handleFlushAndJump()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 px-3 py-2 text-xs font-medium text-indigo-700 dark:text-indigo-300 disabled:opacity-60"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>
                      {refreshing
                        ? isEn
                          ? 'Preparing...'
                          : 'در حال آماده‌سازی...'
                        : isEn
                          ? 'Refresh to live second'
                          : 'به‌روزرسانی تا همین ثانیه'}
                    </span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onStartBuffering}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-medium text-white shadow-2xs"
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>
                    {isEn
                      ? `Start keeping last ${bufferDurationSeconds}s (Video + Audio)`
                      : `شروع نگهداری ${bufferDurationSeconds} ثانیه اخیر (تصویر + صدا)`}
                  </span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#191D26] px-2.5 py-1 font-mono-code">
                {formatReplayClock(totalMs)} · {formatBytes(totalBytes)}
              </span>
              <button
                type="button"
                onClick={onOpenPerformanceSettings}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#191D26] hover:border-indigo-400 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200"
              >
                {isEn ? 'RAM settings' : 'تنظیم مصرف رم'}
              </button>
            </div>
          </div>

          {/* Video + Audio Player */}
          {currentSegment ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-black aspect-video flex items-center justify-center">
                <video
                  ref={videoRef}
                  key={currentSegment.id}
                  src={currentSegment.url}
                  controls
                  autoPlay
                  playsInline
                  onLoadedMetadata={() => {
                    if (videoRef.current) videoRef.current.playbackRate = playbackSpeed;
                  }}
                  onEnded={() => {
                    if (safeIndex < segments.length - 1) {
                      setSelectedIndex(safeIndex + 1);
                    }
                  }}
                  className="h-full w-full object-contain"
                />
              </div>

              {/* Playback Speed, Audio Status & Segment Timeline */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isEn ? 'Speed:' : 'سرعت پخش:'}
                  </span>
                  <div dir="ltr" className="flex items-center gap-1">
                    {SPEED_OPTIONS.map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setPlaybackSpeed(spd)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-mono-code font-semibold transition-colors ${
                          playbackSpeed === spd
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {hasLiveAudio ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        <span>{isEn ? 'Synced audio & video' : 'صدا و تصویر هم‌زمان'}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-slate-400" />
                        <span>{isEn ? 'Waiting for tab audio...' : 'در انتظار صدای تب...'}</span>
                      </>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => downloadSegment(currentSegment, safeIndex)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Save clip (WebM)' : 'ذخیره این بخش (WebM)'}</span>
                  </button>
                </div>
              </div>

              {/* Rolling Segment Selector */}
              {segments.length > 1 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {isEn
                      ? `Recent clips (${segments.length} × 10s parts — auto-advances)`
                      : `قطعات بازه اخیر (${segments.length} بخش ۱۰ ثانیه‌ای — پخش پشت‌سرهم خودکار)`}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {segments.map((seg, idx) => {
                      const active = idx === safeIndex;
                      const timeStr = new Date(seg.startedAt).toTimeString().slice(0, 8);
                      return (
                        <button
                          key={seg.id}
                          type="button"
                          onClick={() => setSelectedIndex(idx)}
                          className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-mono-code transition-colors ${
                            active
                              ? 'border-indigo-500 bg-indigo-600 text-white font-semibold'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#13161D] text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                          }`}
                        >
                          {isEn ? `Part ${idx + 1} · ${timeStr}` : `بخش ${idx + 1} · ${timeStr}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#12151C] py-10 px-6 text-center space-y-2.5">
              <History className="h-8 w-8 mx-auto text-indigo-500/80" />
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {isBuffering
                  ? isEn
                    ? 'Capturing the first 10 seconds — click "Refresh to live second" to watch right away.'
                    : 'بافر در حال ضبط اولین ۱۰ ثانیه است؛ برای مشاهده لحظات الان دکمه «به‌روزرسانی تا همین ثانیه» را بزنید.'
                  : isEn
                    ? 'Class replay buffer is empty'
                    : 'حافظه بازپخش کلاس خالی است'}
              </div>
              <p className="max-w-lg mx-auto text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {isEn
                  ? `Once started, the browser keeps a rolling ${bufferDurationSeconds}-second video and audio buffer of this class tab in RAM only (without filling your drive), so you can jump back instantly if you miss something.`
                  : `با شروع این حالت، مرورگر به‌طور پیوسته آخرین ${bufferDurationSeconds} ثانیه از تصویر و صدای همین تب کلاس را فقط در رم (بدون پر کردن هارد) نگه می‌دارد تا اگر لحظه‌ای حواستان پرت شد یا جمله استاد را جا انداختید، فوراً برگردید و ببینید.`}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
