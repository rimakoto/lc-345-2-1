import React from 'react';
import { Trophy, Clock, BookOpen, ChevronRight, Sparkles, AlertOctagon, XCircle, Trash2, TrendingDown } from 'lucide-react';
import { useStore, ErrorBookEntry } from '../store/useStore';
import { Word } from '../data/words';
import { cn } from '../lib/utils';

interface WordItemProps {
  word: Word;
  index: number;
  status: 'mastered' | 'pending' | 'new';
  reviewCount: number;
}

const WordItem: React.FC<WordItemProps> = ({ word, index, status, reviewCount }) => {
  const { goToIndex, setCurrentView, setLearnMode } = useStore();

  const handleClick = () => {
    setLearnMode('study');
    if (status === 'mastered') {
      setCurrentView('mastered');
    } else {
      setCurrentView('study');
    }
    setTimeout(() => goToIndex(index), 50);
  };

  const statusStyles = {
    mastered: 'border-success-500/30 bg-success-500/5 hover:bg-success-500/10',
    pending: 'border-danger-500/30 bg-danger-500/5 hover:bg-danger-500/10',
    new: 'border-primary-600/30 bg-primary-800/20 hover:bg-primary-700/30',
  };

  const statusBadge = {
    mastered: <span className="w-2 h-2 rounded-full bg-success-400 shadow-[0_0_8px_rgba(16,185,129,0.6)]"></span>,
    pending: <span className="w-2 h-2 rounded-full bg-danger-400 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)]"></span>,
    new: <span className="w-2 h-2 rounded-full bg-primary-400 animate-pulse shadow-[0_0_8px_rgba(99,102,241,0.6)]"></span>,
  };

  return (
    <button
      onClick={handleClick}
      className={cn(
        'group w-full text-left p-3.5 rounded-xl border transition-all duration-300',
        'flex items-center gap-3 hover:-translate-y-0.5',
        statusStyles[status]
      )}
    >
      {statusBadge[status]}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="font-display text-base font-semibold text-white truncate">
            {word.word}
          </h4>
          {reviewCount > 0 && (
            <span className="text-[10px] font-medium text-primary-400/60 bg-primary-800/40 px-1.5 py-0.5 rounded">
              ×{reviewCount}
            </span>
          )}
        </div>
        <p className="text-xs text-primary-300/70 truncate mt-0.5">
          {word.meaning}
        </p>
      </div>
      <ChevronRight size={16} className="text-primary-500 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
    </button>
  );
};

interface ErrorWordItemProps {
  word: Word & ErrorBookEntry;
}

const ErrorWordItem: React.FC<ErrorWordItemProps> = ({ word }) => {
  const { removeFromErrorBook, setLearnMode, spellingCurrentIndex, getFilteredWords, setSpellingCurrentIndex, setDictationCurrentIndex, dictationCurrentIndex } = useStore();

  const handlePractice = () => {
    const words = getFilteredWords();
    const idx = words.findIndex(w => w.id === word.wordId);
    if (idx >= 0) {
      setSpellingCurrentIndex(idx);
      setDictationCurrentIndex(idx);
    }
    setLearnMode('spelling');
  };

  const totalAttempts = word.correctCount + word.wrongCount;
  const correctRate = totalAttempts > 0 ? Math.round((word.correctCount / totalAttempts) * 100) : 0;

  return (
    <div className="group relative p-4 rounded-xl border transition-all duration-300 border-danger-500/30 bg-danger-500/5 hover:bg-danger-500/10 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="font-display text-base font-semibold text-white truncate">
              {word.word}
            </h4>
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-danger-500/20 border border-danger-500/30">
              <XCircle size={12} className="text-danger-400" />
              <span className="text-[11px] font-bold text-danger-300">错{word.wrongCount}次</span>
            </div>
          </div>
          <p className="text-xs text-primary-300/70 truncate">
            {word.meaning}
          </p>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); removeFromErrorBook(word.wordId); }}
          className="flex-shrink-0 p-1.5 rounded-lg text-primary-500 hover:text-danger-400 hover:bg-danger-500/10 transition-colors"
          title="从易错本移除"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div className="flex items-center gap-3 mb-2">
        <div className="flex-1 h-1.5 rounded-full bg-primary-900/60 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${correctRate}%`,
              background: correctRate >= 80
                ? 'linear-gradient(90deg, #10b981, #34d399)'
                : correctRate >= 50
                ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                : 'linear-gradient(90deg, #ef4444, #f87171)'
            }}
          />
        </div>
        <span className={cn(
          'text-xs font-bold whitespace-nowrap',
          correctRate >= 80 ? 'text-success-400' : correctRate >= 50 ? 'text-accent-400' : 'text-danger-400'
        )}>
          {correctRate}%
        </span>
      </div>

      {word.wrongAttempts.length > 0 && (
        <div className="mb-3">
          <p className="text-[11px] text-primary-400/60 mb-1.5">最近错误拼写：</p>
          <div className="flex flex-wrap gap-1.5">
            {word.wrongAttempts.map((attempt, i) => (
              <span
                key={i}
                className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono bg-danger-500/10 text-danger-300/80 border border-danger-500/20 line-through"
              >
                {attempt}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[11px] text-primary-400/60">
          <span>练习{totalAttempts}次</span>
          <span className="text-success-400/70">✓{word.correctCount}</span>
          <span className="text-danger-400/70">✗{word.wrongCount}</span>
        </div>
        <button
          onClick={handlePractice}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-gradient-to-r from-accent-500/90 to-accent-600 text-white hover:shadow-glow-amber transition-all active:scale-95"
        >
          <TrendingDown size={12} />
          练习
        </button>
      </div>
    </div>
  );
};

export const WordLists: React.FC = () => {
  const { getFilteredWords, getMasteredWords, getPendingWords, progress, getErrorBookWords, learnMode } = useStore();
  const allWords = getFilteredWords();
  const masteredWords = getMasteredWords();
  const pendingWords = getPendingWords();
  const errorBookWords = getErrorBookWords();
  
  const newWords = allWords.filter(w => !progress[w.id]);
  const stillPending = pendingWords.filter(w => progress[w.id]?.status === 'pending');
  
  const combinedPending = [...stillPending, ...newWords];

  const renderSection = (
    title: string,
    icon: React.ReactNode,
    iconColor: string,
    words: Word[],
    source: 'all' | 'mastered' | 'pending' = 'all',
    emptyText: string
  ) => {
    let listToUse: Word[];
    if (source === 'mastered') {
      listToUse = masteredWords;
    } else if (source === 'pending') {
      listToUse = combinedPending;
    } else {
      listToUse = allWords;
    }
    
    const items = listToUse.filter(w => words.includes(w)).slice(0, 6);

    return (
      <div className="flex-1 min-w-[280px]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className={cn('p-2 rounded-lg border', iconColor)}>
              {icon}
            </div>
            <div>
              <h3 className="text-white font-semibold">{title}</h3>
              <p className="text-primary-400/60 text-xs">{words.length} 个单词</p>
            </div>
          </div>
          {words.length > 6 && (
            <span className="text-xs text-primary-400/60 bg-primary-800/30 px-2 py-1 rounded-lg">
              +{words.length - 6} 更多
            </span>
          )}
        </div>

        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1 custom-scrollbar">
          {items.length > 0 ? (
            items.map((word) => {
              const wordProgress = progress[word.id];
              const isMastered = wordProgress?.status === 'mastered';
              const isPending = wordProgress?.status === 'pending';
              const status: 'mastered' | 'pending' | 'new' = isMastered 
                ? 'mastered' 
                : isPending 
                  ? 'pending' 
                  : 'new';
              
              const findIndex = (arr: Word[], target: Word) => {
                return arr.findIndex(w => w.id === target.id);
              };
              
              let index: number;
              if (source === 'mastered') {
                index = findIndex(masteredWords, word);
              } else if (source === 'pending') {
                index = findIndex(combinedPending, word);
              } else {
                index = findIndex(allWords, word);
              }

              return (
                <WordItem
                  key={word.id}
                  word={word}
                  index={index >= 0 ? index : 0}
                  status={status}
                  reviewCount={wordProgress?.reviewCount || 0}
                />
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Sparkles size={28} className="text-primary-500/40 mb-3" />
              <p className="text-primary-400/60 text-sm">{emptyText}</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto animate-fade-in-up space-y-6 md:space-y-8">
      {errorBookWords.length > 0 && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-danger-500/[0.08] via-primary-900/40 to-primary-900/40 border border-danger-500/20 backdrop-blur-sm p-6 md:p-8">
          <div className="absolute top-0 right-0 w-64 h-64 bg-danger-500/[0.06] rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-danger-500/20 to-danger-600/10 border border-danger-500/30">
                  <AlertOctagon size={22} className="text-danger-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">易错本</h2>
                  <p className="text-primary-300/70 text-sm">自动收录拼写/听写错误的单词，点击练习针对性强化</p>
                </div>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-danger-500/15 border border-danger-500/30">
                <XCircle size={16} className="text-danger-400" />
                <span className="text-sm font-bold text-danger-300">{errorBookWords.length} 个</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1 custom-scrollbar">
              {errorBookWords.slice(0, 9).map((word) => (
                <ErrorWordItem key={word.wordId} word={word} />
              ))}
            </div>

            {errorBookWords.length > 9 && (
              <div className="mt-4 text-center">
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-primary-400/70 bg-primary-800/30 border border-primary-700/30">
                  还有 {errorBookWords.length - 9} 个易错词
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-900/40 via-primary-800/20 to-primary-900/40 border border-primary-800/30 backdrop-blur-sm p-6 md:p-8">
        <div className="absolute top-0 left-1/2 w-64 h-64 bg-accent-500/5 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/2"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <BookOpen size={22} className="text-accent-400" />
            <div>
              <h2 className="text-xl font-bold text-white">词汇分类列表</h2>
              <p className="text-primary-300/70 text-sm">点击任意单词快速跳转学习</p>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6 md:gap-8">
            {renderSection(
              '已掌握词汇',
              <Trophy size={18} className="text-success-400" />,
              'bg-success-500/10 border-success-500/30',
              masteredWords,
              'mastered',
              '还没有掌握的单词，继续加油！'
            )}
            
            <div className="lg:w-px lg:h-auto h-px bg-gradient-to-r from-transparent via-primary-700/50 to-transparent"></div>
            
            {renderSection(
              '待练习词汇',
              <Clock size={18} className="text-danger-400" />,
              'bg-danger-500/10 border-danger-500/30',
              combinedPending,
              'pending',
              '太棒了！所有单词都已掌握 🎉'
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
