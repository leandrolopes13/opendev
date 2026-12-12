import { useCallback, useEffect, useState } from 'react';
import type { SavedIssueEntry, SavedStage } from '../types/radar';

const STORAGE_KEY = 'opendev:saved-queue:v1';

function readStorage(): SavedIssueEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedIssueEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.issueId === 'string' &&
        typeof item.stage === 'string' &&
        typeof item.note === 'string' &&
        typeof item.savedAt === 'string'
    );
  } catch {
    return [];
  }
}

export function useSavedQueue() {
  const [entries, setEntries] = useState<SavedIssueEntry[]>(() => readStorage());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignora erro caso localStorage esteja indisponível
    }
  }, [entries]);

  const isSaved = useCallback(
    (issueId: string) => entries.some((entry) => entry.issueId === issueId),
    [entries]
  );

  const toggleSave = useCallback((issueId: string): boolean => {
    let added = false;
    setEntries((prev) => {
      const exists = prev.some((entry) => entry.issueId === issueId);
      if (exists) {
        added = false;
        return prev.filter((entry) => entry.issueId !== issueId);
      }
      added = true;
      return [
        {
          issueId,
          stage: 'salva',
          note: '',
          savedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
    return added;
  }, []);

  const updateStage = useCallback((issueId: string, stage: SavedStage) => {
    setEntries((prev) =>
      prev.map((entry) => (entry.issueId === issueId ? { ...entry, stage } : entry))
    );
  }, []);

  const updateNote = useCallback((issueId: string, note: string) => {
    setEntries((prev) =>
      prev.map((entry) => (entry.issueId === issueId ? { ...entry, note } : entry))
    );
  }, []);

  const removeSaved = useCallback((issueId: string) => {
    setEntries((prev) => prev.filter((entry) => entry.issueId !== issueId));
  }, []);

  return {
    entries,
    isSaved,
    toggleSave,
    updateStage,
    updateNote,
    removeSaved,
  };
}
