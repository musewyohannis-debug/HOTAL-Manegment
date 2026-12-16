import { useCallback, useEffect, useMemo, useState } from 'react';
import { subscribeToVisibleCategories } from '../services/dishesService';
import type { Category } from '../types';

export interface UseCategoriesResult {
  categories: Category[];
  visibleCategories: Category[];
  loading: boolean;
  error: Error | null;
  retry: () => void;
}

export function useCategories(): UseCategoriesResult {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setRetryToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToVisibleCategories(
      (list) => {
        setCategories(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [retryToken]);

  const visibleCategories = useMemo(
    () =>
      categories
        .filter((cat) => cat.visible !== false)
        .sort((a, b) => a.order - b.order),
    [categories]
  );

  return { categories, visibleCategories, loading, error, retry };
}
