import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Word, words as allWords } from '../data/words';

export type SortMode = 'random' | 'alphabetical';
export type ViewMode = 'study' | 'mastered' | 'pending';
export type WordStatus = 'mastered' | 'pending' | 'new';
export type LearnMode = 'study' | 'spelling' | 'dictation';

export interface ErrorBookEntry {
  wordId: number;
  correctCount: number;
  wrongCount: number;
  wrongAttempts: string[];
}

interface WordProgress {
  status: 'mastered' | 'pending';
  reviewCount: number;
  lastReviewed: number;
}

interface AppState {
  progress: Record<number, WordProgress>;
  sortMode: SortMode;
  activeFilter: string | null;
  currentView: ViewMode;
  currentIndex: number;
  isFlipped: boolean;
  learnMode: LearnMode;
  errorBook: Record<number, ErrorBookEntry>;
  spellingCurrentIndex: number;
  dictationCurrentIndex: number;

  getFilteredWords: () => Word[];
  getMasteredWords: () => Word[];
  getPendingWords: () => Word[];
  getCurrentWord: () => Word | null;
  getStats: () => { total: number; mastered: number; pending: number; progress: number };
  getErrorBookWords: () => (Word & ErrorBookEntry)[];
  getSpellingStats: () => { totalAttempts: number; correctRate: number };
  getSpellingCurrentWord: () => Word | null;
  getDictationCurrentWord: () => Word | null;

  markAsMastered: () => void;
  markAsPending: () => void;
  goToNext: () => void;
  goToPrev: () => void;
  goToIndex: (index: number) => void;
  setSortMode: (mode: SortMode) => void;
  setActiveFilter: (filter: string | null) => void;
  setCurrentView: (view: ViewMode) => void;
  setLearnMode: (mode: LearnMode) => void;
  toggleFlip: () => void;
  resetFlip: () => void;
  resetProgress: () => void;
  recordSpellingAttempt: (wordId: number, input: string) => boolean;
  spellingGoNext: () => void;
  spellingGoPrev: () => void;
  dictationGoNext: () => void;
  dictationGoPrev: () => void;
  removeFromErrorBook: (wordId: number) => void;
}

const shuffleArray = <T>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      progress: {},
      sortMode: 'alphabetical',
      activeFilter: null,
      currentView: 'study',
      currentIndex: 0,
      isFlipped: false,
      learnMode: 'study',
      errorBook: {},
      spellingCurrentIndex: 0,
      dictationCurrentIndex: 0,

      getFilteredWords: () => {
        const { sortMode, activeFilter } = get();
        let result = [...allWords];
        
        if (activeFilter) {
          result = result.filter(word => word.tags.includes(activeFilter));
        }
        
        if (sortMode === 'alphabetical') {
          result.sort((a, b) => a.word.localeCompare(b.word));
        } else {
          result = shuffleArray(result);
        }
        
        return result;
      },

      getMasteredWords: () => {
        const { progress, getFilteredWords } = get();
        return getFilteredWords().filter(word => progress[word.id]?.status === 'mastered');
      },

      getPendingWords: () => {
        const { progress, getFilteredWords } = get();
        return getFilteredWords().filter(word => {
          const p = progress[word.id];
          return !p || p.status === 'pending';
        });
      },

      getCurrentWord: () => {
        const { currentView, currentIndex, getFilteredWords, getMasteredWords, getPendingWords } = get();
        let list: Word[];
        
        switch (currentView) {
          case 'mastered':
            list = getMasteredWords();
            break;
          case 'pending':
            list = getPendingWords();
            break;
          default:
            list = getFilteredWords();
        }
        
        if (list.length === 0) return null;
        const safeIndex = Math.min(currentIndex, list.length - 1);
        return list[safeIndex] || null;
      },

      getStats: () => {
        const { getFilteredWords, progress } = get();
        const filtered = getFilteredWords();
        const total = filtered.length;
        let mastered = 0;
        let pending = 0;
        
        filtered.forEach(word => {
          const p = progress[word.id];
          if (p?.status === 'mastered') {
            mastered++;
          } else {
            pending++;
          }
        });
        
        const progressPercent = total > 0 ? Math.round((mastered / total) * 100) : 0;
        
        return { total, mastered, pending, progress: progressPercent };
      },

      getErrorBookWords: () => {
        const { errorBook, getFilteredWords } = get();
        const filtered = getFilteredWords();
        const result: (Word & ErrorBookEntry)[] = [];
        filtered.forEach(word => {
          const entry = errorBook[word.id];
          if (entry) {
            result.push({ ...word, ...entry });
          }
        });
        result.sort((a, b) => b.wrongCount - a.wrongCount);
        return result;
      },

      getSpellingStats: () => {
        const { errorBook } = get();
        let totalCorrect = 0;
        let totalWrong = 0;
        Object.values(errorBook).forEach(entry => {
          totalCorrect += entry.correctCount;
          totalWrong += entry.wrongCount;
        });
        const total = totalCorrect + totalWrong;
        return {
          totalAttempts: total,
          correctRate: total > 0 ? Math.round((totalCorrect / total) * 100) : 0,
        };
      },

      getSpellingCurrentWord: () => {
        const { spellingCurrentIndex, getFilteredWords } = get();
        const list = getFilteredWords();
        if (list.length === 0) return null;
        const safeIndex = Math.min(spellingCurrentIndex, list.length - 1);
        return list[safeIndex] || null;
      },

      getDictationCurrentWord: () => {
        const { dictationCurrentIndex, getFilteredWords } = get();
        const list = getFilteredWords();
        if (list.length === 0) return null;
        const safeIndex = Math.min(dictationCurrentIndex, list.length - 1);
        return list[safeIndex] || null;
      },

      markAsMastered: () => {
        const { getCurrentWord, progress } = get();
        const word = getCurrentWord();
        if (!word) return;
        
        const existing = progress[word.id];
        set({
          progress: {
            ...progress,
            [word.id]: {
              status: 'mastered',
              reviewCount: (existing?.reviewCount || 0) + 1,
              lastReviewed: Date.now(),
            },
          },
          isFlipped: false,
        });
        
        setTimeout(() => get().goToNext(), 300);
      },

      markAsPending: () => {
        const { getCurrentWord, progress } = get();
        const word = getCurrentWord();
        if (!word) return;
        
        const existing = progress[word.id];
        set({
          progress: {
            ...progress,
            [word.id]: {
              status: 'pending',
              reviewCount: (existing?.reviewCount || 0) + 1,
              lastReviewed: Date.now(),
            },
          },
          isFlipped: false,
        });
        
        setTimeout(() => get().goToNext(), 300);
      },

      goToNext: () => {
        const { currentView, currentIndex, getFilteredWords, getMasteredWords, getPendingWords } = get();
        let list: Word[];
        
        switch (currentView) {
          case 'mastered':
            list = getMasteredWords();
            break;
          case 'pending':
            list = getPendingWords();
            break;
          default:
            list = getFilteredWords();
        }
        
        if (list.length === 0) return;
        const nextIndex = (currentIndex + 1) % list.length;
        set({ currentIndex: nextIndex, isFlipped: false });
      },

      goToPrev: () => {
        const { currentView, currentIndex, getFilteredWords, getMasteredWords, getPendingWords } = get();
        let list: Word[];
        
        switch (currentView) {
          case 'mastered':
            list = getMasteredWords();
            break;
          case 'pending':
            list = getPendingWords();
            break;
          default:
            list = getFilteredWords();
        }
        
        if (list.length === 0) return;
        const prevIndex = (currentIndex - 1 + list.length) % list.length;
        set({ currentIndex: prevIndex, isFlipped: false });
      },

      goToIndex: (index: number) => {
        set({ currentIndex: index, isFlipped: false });
      },

      setSortMode: (mode: SortMode) => {
        set({ sortMode: mode, currentIndex: 0, spellingCurrentIndex: 0, dictationCurrentIndex: 0, isFlipped: false });
      },

      setActiveFilter: (filter: string | null) => {
        set({ activeFilter: filter, currentIndex: 0, spellingCurrentIndex: 0, dictationCurrentIndex: 0, isFlipped: false });
      },

      setCurrentView: (view: ViewMode) => {
        set({ currentView: view, currentIndex: 0, isFlipped: false });
      },

      setLearnMode: (mode: LearnMode) => {
        set({ learnMode: mode, isFlipped: false });
      },

      toggleFlip: () => {
        set(state => ({ isFlipped: !state.isFlipped }));
      },

      resetFlip: () => {
        set({ isFlipped: false });
      },

      recordSpellingAttempt: (wordId: number, input: string) => {
        const { errorBook } = get();
        const word = allWords.find(w => w.id === wordId);
        if (!word) return false;

        const isCorrect = input.trim().toLowerCase() === word.word.toLowerCase();
        const existing = errorBook[wordId];

        if (isCorrect) {
          set({
            errorBook: {
              ...errorBook,
              [wordId]: {
                wordId,
                correctCount: (existing?.correctCount || 0) + 1,
                wrongCount: existing?.wrongCount || 0,
                wrongAttempts: existing?.wrongAttempts || [],
              },
            },
          });
        } else {
          set({
            errorBook: {
              ...errorBook,
              [wordId]: {
                wordId,
                correctCount: existing?.correctCount || 0,
                wrongCount: (existing?.wrongCount || 0) + 1,
                wrongAttempts: [...(existing?.wrongAttempts || []).slice(-4), input.trim()],
              },
            },
          });
        }
        return isCorrect;
      },

      spellingGoNext: () => {
        const { spellingCurrentIndex, getFilteredWords } = get();
        const list = getFilteredWords();
        if (list.length === 0) return;
        set({ spellingCurrentIndex: (spellingCurrentIndex + 1) % list.length });
      },

      spellingGoPrev: () => {
        const { spellingCurrentIndex, getFilteredWords } = get();
        const list = getFilteredWords();
        if (list.length === 0) return;
        set({ spellingCurrentIndex: (spellingCurrentIndex - 1 + list.length) % list.length });
      },

      dictationGoNext: () => {
        const { dictationCurrentIndex, getFilteredWords } = get();
        const list = getFilteredWords();
        if (list.length === 0) return;
        set({ dictationCurrentIndex: (dictationCurrentIndex + 1) % list.length });
      },

      dictationGoPrev: () => {
        const { dictationCurrentIndex, getFilteredWords } = get();
        const list = getFilteredWords();
        if (list.length === 0) return;
        set({ dictationCurrentIndex: (dictationCurrentIndex - 1 + list.length) % list.length });
      },

      removeFromErrorBook: (wordId: number) => {
        const { errorBook } = get();
        const newBook = { ...errorBook };
        delete newBook[wordId];
        set({ errorBook: newBook });
      },

      resetProgress: () => {
        set({ progress: {}, currentIndex: 0, isFlipped: false, spellingCurrentIndex: 0, dictationCurrentIndex: 0 });
      },
    }),
    {
      name: 'vocab-flashcards-storage',
      partialize: (state) => ({
        progress: state.progress,
        sortMode: state.sortMode,
        activeFilter: state.activeFilter,
        currentIndex: state.currentIndex,
        learnMode: state.learnMode,
        errorBook: state.errorBook,
        spellingCurrentIndex: state.spellingCurrentIndex,
        dictationCurrentIndex: state.dictationCurrentIndex,
      }),
    }
  )
);
