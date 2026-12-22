import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { db, ensureDatabaseSeeded } from '../database/db';
import { DEFAULT_SETTINGS } from '../database/seedData';

export function useAppData() {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensureDatabaseSeeded()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        if (active) setInitError(err instanceof Error ? err.message : 'Failed to initialize local database.');
      });
    return () => {
      active = false;
    };
  }, []);

  const settings = useLiveQuery(() => db.settings.get('default'), []) ?? DEFAULT_SETTINGS;
  const routineTemplates = useLiveQuery(() => db.routineTemplates.toArray(), []) ?? [];
  const routineActivities = useLiveQuery(() => db.routineActivities.toArray(), []) ?? [];
  const subjects =
    useLiveQuery(() => db.subjects.orderBy('displayOrder').toArray(), []) ?? [];
  const chapters =
    useLiveQuery(() => db.chapters.orderBy('displayOrder').toArray(), []) ?? [];
  const plannedSessions = useLiveQuery(() => db.plannedSessions.toArray(), []) ?? [];
  const weeklyTemplates = useLiveQuery(() => db.weeklyTemplates.toArray(), []) ?? [];
  const focusRecords = useLiveQuery(() => db.focusRecords.toArray(), []) ?? [];

  return {
    ready,
    initError,
    settings,
    routineTemplates,
    routineActivities,
    subjects,
    chapters,
    plannedSessions,
    weeklyTemplates,
    focusRecords,
  };
}
