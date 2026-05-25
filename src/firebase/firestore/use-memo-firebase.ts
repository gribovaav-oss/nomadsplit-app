'use client';

import { useMemo, DependencyList } from 'react';

/**
 * Хук для стабилизации ссылок на запросы и документы Firebase.
 * Предотвращает бесконечные циклы в useEffect при использовании Firebase SDK объектов.
 */
export function useMemoFirebase<T>(factory: () => T, deps: DependencyList): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(factory, deps);
}
