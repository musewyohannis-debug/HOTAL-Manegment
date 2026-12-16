import { useCallback, useEffect, useState } from 'react';
import { subscribeToDishes } from '../services/dishesService';
import type { Dish } from '../types';

export interface UseDishesResult {
  dishes: Dish[];
  loading: boolean;
  error: Error | null;
  isFallback: boolean;
  retry: () => void;
}

export function useDishes(): UseDishesResult {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [isFallback, setIsFallback] = useState<boolean>(false);
  const [retryToken, setRetryToken] = useState<number>(0);

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setRetryToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToDishes(
      (result) => {
        setDishes(result.dishes);
        setIsFallback(result.isFallback);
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

  return { dishes, loading, error, isFallback, retry };
}
