import React, { useState, useRef, useEffect, useCallback } from 'react';
import { CheckCircle2, XCircle, ChevronLeft, ChevronRight, RotateCcw, PenTool } from 'lucide-react';
import { useStore } from '../store/useStore';
import { cn } from '../lib/utils';

export const SpellingMode: React.FC = () => {
  const { getSpellingCurrentWord, recordSpellingAttempt, spellingGoNext, spellingGoPrev, getFilteredWords, spellingCurrentIndex, errorBook, getSpellingStats } = useStore();
  const word = getSpellingCurrentWord();
  const filteredWords = getFilteredWords();
  const stats = getSpellingStats();
  const [input, setInput] = useState('');
  const [result, setResult] = useState<'correct' | 'wrong' | null>(null);
  const [diffChars, setDiffChars] = useState<{ char: string; correct: boolean }[]>([]);
  const [showAnswer, setShowAnswer] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInput('');
    setResult(null);
    setDiffChars([]);
    setShowAnswer(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  }, [word?.id]);

  const handleSubmit = useCallback(() => {
    if (!word || !input.trim()) return;
    const isCorrect = recordSpellingAttempt(word.id, input);
    if (isCorrect) {
      setResult('correct');
      setDiffChars([]);
    } else {
      setResult('wrong');
      const correct = word.word.toLowerCase();
      const typed = input.trim().toLowerCase();
      const maxLen = Math.max(correct.length, typed.length);
      const diffs: { char: string; correct: boolean }[] = [];
      for (let i = 0; i < maxLen; i++) {
        const expected = correct[i] || '';
        const actual = typed[i] || '';
        if (expected && actual && expected === actual) {
          diffs.push({ char: expected, correct: true });
        } else {
          diffs.push({ char: expected || actual, correct: false });
        }
      }
      setDiffChars(diffs);
    }
  }, [word, input, recordSpellingAttempt]);

  const handleNext = useCallback(() => {
    spellingGoNext();
  }, [spellingGoNext]);

  const handlePrev = useCallback(() => {
    spellingGoPrev();
  }, [spellingGoPrev]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (result) {
        handleNext();
      } else {
        handleSubmit();
      }
    }
  }, [result, handleNext, handleSubmit]);

  const wordEntry = word ? errorBook[word.id] : null;

  if (!word) {
    return (
      <div className="w-full max-w-3xl mx-auto">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-900/50 via-primary-800/30 to-primary-900/50 border border-primary-700/30 backdrop-blur-xl p-10 md:p-16 shadow-card">
          <div className="flex flex-col items-center justify-center text-center">
            <PenTool size={40} className="text-accent-400 mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">没有可练习的单词</h3>
            <p className="text-primary-300/70 text-sm">请确认词库中有单词，或调整筛选条件</p>
          </div>
        </div>
      </div>
    );
  }

  const currentDisplay = Math.min(spellingCurrentIndex + 1, filteredWords.length);

  return (
    <div className="w-full max-w-3xl mx-auto animate-fade-in-up">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-900/60 via-primary-800/40 to-primary-900/60 border border-primary-700/30 backdrop-blur-xl p-6 md:p-8 shadow-card">
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary-400/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-accent-500/20 to-accent-600/10 border border-accent-500/30">
                <PenTool size={20} className="text-accent-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-lg">拼写模式</h3>
                <p className="text-primary-300/70 text-sm">看释义，拼单词</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm text-primary-300/70">
                  第 <span className="text-accent-400 font-semibold">{currentDisplay}</span> / {filteredWords.length} 词
                </div>
              </div>
              {stats.totalAttempts > 0 && (
                <div className="text-right">
                  <div className="text-xs text-primary-400/60">正确率</div>
                  <div className={cn(
                    'text-lg font-bold',
                    stats.correctRate >= 80 ? 'text-success-400' : stats.correctRate >= 50 ? 'text-accent-400' : 'text-danger-400'
                  )}>
                    {stats.correctRate}%
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mb-8 p-6 rounded-2xl bg-white/[0.03] border border-white/[0.06]">
            <h4 className="text-sm font-semibold text-accent-400 mb-3 uppercase tracking-wider">释义</h4>
            <p className="text-xl md:text-2xl text-white/95 font-medium leading-relaxed">
              {word.meaning}
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              {word.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/5 text-primary-200 border border-white/10">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm text-primary-300/80 mb-2 font-medium">输入英文单词</label>
            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => { if (!result) setInput(e.target.value); }}
                onKeyDown={handleKeyDown}
                disabled={result !== null}
                placeholder="在此输入拼写..."
                className={cn(
                  'w-full px-5 py-4 rounded-xl text-lg font-display tracking-wide',
                  'bg-primary-950/60 border-2 text-white placeholder-primary-500/40',
                  'focus:outline-none transition-all duration-300',
                  'disabled:cursor-not-allowed',
                  result === 'correct'
                    ? 'border-success-500/60 bg-success-500/5 focus:border-success-500'
                    : result === 'wrong'
                      ? 'border-danger-500/60 bg-danger-500/5 focus:border-danger-500'
                      : 'border-primary-700/40 focus:border-accent-500/60'
                )}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
              {result && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                  {result === 'correct' ? (
                    <CheckCircle2 size={24} className="text-success-400" />
                  ) : (
                    <XCircle size={24} className="text-danger-400" />
                  )}
                </div>
              )}
            </div>
          </div>

          {result === 'correct' && (
            <div className="mb-6 p-4 rounded-xl bg-success-500/10 border border-success-500/30 animate-fade-in-up">
              <div className="flex items-center gap-3">
                <CheckCircle2 size={24} className="text-success-400" />
                <div>
                  <p className="text-success-300 font-semibold">拼写正确！</p>
                  <p className="text-success-400/70 text-sm">{word.word}</p>
                </div>
              </div>
            </div>
          )}

          {result === 'wrong' && (
            <div className="mb-6 animate-fade-in-up">
              <div className="p-4 rounded-xl bg-danger-500/10 border border-danger-500/30 mb-3">
                <div className="flex items-center gap-3 mb-3">
                  <XCircle size={24} className="text-danger-400" />
                  <p className="text-danger-300 font-semibold">拼写错误</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm text-primary-300/70">正确拼写：</span>
                  <div className="flex gap-0.5">
                    {diffChars.map((dc, i) => (
                      <span
                        key={i}
                        className={cn(
                          'inline-flex items-center justify-center w-8 h-10 rounded-lg text-lg font-display font-bold',
                          dc.correct
                            ? 'bg-success-500/20 text-success-300 border border-success-500/30'
                            : 'bg-danger-500/20 text-danger-300 border border-danger-500/30'
                        )}
                      >
                        {dc.char}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              {!showAnswer && (
                <button
                  onClick={() => setShowAnswer(true)}
                  className="text-sm text-accent-400 hover:text-accent-300 underline underline-offset-2"
                >
                  查看完整例句
                </button>
              )}
              {showAnswer && (
                <p className="text-sm text-primary-300/70 italic leading-relaxed mt-2">
                  {word.example}
                </p>
              )}
            </div>
          )}

          {wordEntry && wordEntry.wrongCount > 0 && !result && (
            <div className="mb-4 flex items-center gap-2 text-xs text-danger-400/80 bg-danger-500/5 px-3 py-2 rounded-lg border border-danger-500/20">
              <XCircle size={14} />
              <span>此词曾错 <strong>{wordEntry.wrongCount}</strong> 次，注意拼写</span>
            </div>
          )}

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={handlePrev}
              className="flex items-center justify-center w-12 h-12 rounded-2xl bg-primary-900/50 border border-primary-700/40 text-primary-300 hover:text-white hover:bg-primary-800/60 transition-all duration-300 active:scale-95"
              aria-label="上一个"
            >
              <ChevronLeft size={22} strokeWidth={2.5} />
            </button>

            {result ? (
              <button
                onClick={() => { handleNext(); }}
                className="flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-semibold text-base bg-gradient-to-br from-accent-500/90 to-accent-600 text-white border border-accent-400/30 transition-all duration-300 hover:shadow-glow-amber hover:-translate-y-0.5 active:scale-[0.97]"
              >
                下一个
                <ChevronRight size={18} />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={!input.trim()}
                className="flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-semibold text-base bg-gradient-to-br from-accent-500/90 to-accent-600 text-white border border-accent-400/30 transition-all duration-300 hover:shadow-glow-amber hover:-translate-y-0.5 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none"
              >
                <CheckCircle2 size={20} />
                提交
              </button>
            )}

            <button
              onClick={() => {
                setInput('');
                setResult(null);
                setDiffChars([]);
                setShowAnswer(false);
                setTimeout(() => inputRef.current?.focus(), 50);
              }}
              className="flex items-center justify-center w-12 h-12 rounded-2xl bg-primary-900/50 border border-primary-700/40 text-primary-300 hover:text-white hover:bg-primary-800/60 transition-all duration-300 active:scale-95"
              aria-label="重试"
            >
              <RotateCcw size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
