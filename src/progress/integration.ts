import { useEffect } from 'react';
import { useStore } from '../store';
import { engine } from '../audio/engine';
import { changedMusic, hasMusic, ListeningSession } from './activity';
import { recordProgress, refreshProgress, useProgress } from './store';

const localDay = () => {
  const date = new Date();
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
};

/** Connect rewards to real studio activity, after initial demo/autosave loading. */
export function useMusicProgress(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    refreshProgress();
    const listening = new ListeningSession();
    const unsubscribe = useStore.subscribe((state, previous) => {
      if (!state.audioReady || state.project === previous.project) return;
      if (useProgress.getState().view.quests.find((quest) => quest.id === 'create')?.complete) return;
      if (changedMusic(previous.project, state.project)) recordProgress('create');
    });
    const tick = () => {
      refreshProgress();
      const state = useStore.getState();
      const eligible = document.visibilityState === 'visible' && state.audioReady && state.isPlaying && hasMusic(state.project, true, engine.position);
      if (listening.tick(localDay(), performance.now(), eligible)) recordProgress('practice');
    };
    const timer = window.setInterval(tick, 1000);
    const onStorage = () => refreshProgress();
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    window.addEventListener('storage', onStorage);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
      window.removeEventListener('storage', onStorage);
    };
  }, [enabled]);
}
