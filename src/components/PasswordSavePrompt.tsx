import { useState, useEffect } from 'react';
import { KeyRound, Eye, EyeOff, X, Check, Ban } from 'lucide-react';
import type { PasswordPromptRequest } from '../types/browser';
import { useI18n } from '../i18n';

interface PasswordSavePromptProps {
  prompt: PasswordPromptRequest | null;
  onSave: (payload: { origin: string; username: string; password: string }) => void;
  onNever: (origin: string) => void;
  onDismiss: () => void;
}

export function PasswordSavePrompt({
  prompt,
  onSave,
  onNever,
  onDismiss,
}: PasswordSavePromptProps) {
  const { isEn, dir, tr } = useI18n();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!prompt) return;
    setUsername(prompt.username || '');
    setPassword(prompt.password || '');
    setShowPassword(false);
  }, [prompt]);

  useEffect(() => {
    if (!prompt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prompt, onDismiss]);

  if (!prompt) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    onSave({
      origin: prompt.origin,
      username: username.trim() || (tr('حساب کاربری', 'Account')),
      password,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={
        prompt.isUpdate
          ? tr('به‌روزرسانی رمز عبور', 'Update password')
          : tr('ذخیره رمز عبور', 'Save password')
      }
      dir={dir}
      className={`animate-pop-in fixed top-14 ${isEn ? 'right-3 sm:right-5 text-left' : 'left-3 sm:left-5 text-right'} z-50 w-[calc(100vw-24px)] max-w-[356px] rounded-2xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700/90 shadow-2xl p-4`}
    >
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
            <KeyRound className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {prompt.isUpdate
                ? tr('رمز عبور این سایت به‌روزرسانی شود؟', 'Update saved password for this site?')
                : tr('ذخیره نام کاربری و رمز عبور؟', 'Save username and password?')}
            </h3>
            <p
              className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-code truncate mt-0.5"
              dir="ltr"
              title={prompt.origin}
            >
              {prompt.origin}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={tr('بستن پنجره ذخیره رمز', 'Close password prompt')}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
        <div className="space-y-1">
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {tr('نام کاربری یا ایمیل', 'Username or email')}
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            dir="ltr"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {tr('رمز عبور', 'Password')}
          </label>
          <div className="relative flex items-center">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              dir="ltr"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] pl-3 pr-9 py-1.5 text-xs font-mono-code text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={
                showPassword
                  ? tr('مخفی کردن رمز عبور', 'Hide password')
                  : tr('نمایش رمز عبور', 'Show password')
              }
              className="absolute right-2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1.5">
          <button
            type="submit"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.02] py-2 text-xs font-medium text-white shadow-xs transition-all duration-200"
          >
            <Check className="h-3.5 w-3.5" />
            <span>
              {prompt.isUpdate
                ? tr('به‌روزرسانی', 'Update')
                : tr('ذخیره', 'Save')}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNever(prompt.origin)}
            className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:scale-[1.02] transition-all duration-200"
          >
            <Ban className="h-3.5 w-3.5 text-rose-500" />
            <span>{tr('هرگز', 'Never')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
