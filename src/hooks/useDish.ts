import { useCallback, useEffect, useState } from 'react';
import {
  subscribeToDish,
  subscribeToDishAvoidWith,
  subscribeToDishHealthAspects,
  subscribeToDishIngredients,
} from '../services/dishesService';
import type {
  Dish,
  DishAvoidWith,
  DishHealthAspect,
  DishIngredient,
} from '../types';

export interface UseDishResult {
  dish: Dish | null;
  ingredients: DishIngredient[];
  healthAspects: DishHealthAspect[];
  avoidWith: DishAvoidWith[];
  loading: boolean;
  error: Error | null;
  isFallback: boolean;
  retry: () => void;
}

export function useDish(dishId: string | undefined): UseDishResult {
  const [dish, setDish] = useState<Dish | null>(null);
  const [ingredients, setIngredients] = useState<DishIngredient[]>([]);
  const [healthAspects, setHealthAspects] = useState<DishHealthAspect[]>([]);
  const [avoidWith, setAvoidWith] = useState<DishAvoidWith[]>([]);
  const [isFallback, setIsFallback] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const [loadedParts, setLoadedParts] = useState({
    dish: false,
    ingredients: false,
    healthAspects: false,
    avoidWith: false,
  });
  const [retryToken, setRetryToken] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setLoadedParts({
      dish: false,
      ingredients: false,
      healthAspects: false,
      avoidWith: false,
    });
    setRetryToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!dishId) {
      setDish(null);
      setIngredients([]);
      setHealthAspects([]);
      setAvoidWith([]);
      setError(null);
      setLoadedParts({
        dish: true,
        ingredients: true,
        healthAspects: true,
        avoidWith: true,
      });
      return;
    }

    setDish(null);
    setIngredients([]);
    setHealthAspects([]);
    setAvoidWith([]);
    setError(null);
    setLoadedParts({
      dish: false,
      ingredients: false,
      healthAspects: false,
      avoidWith: false,
    });

    const handleError = (err: Error) => {
      setError(err);
      setLoadedParts({
        dish: true,
        ingredients: true,
        healthAspects: true,
        avoidWith: true,
      });
    };

    const unsubDish = subscribeToDish(
      dishId,
      (res) => {
        setDish(res.dish);
        setIsFallback(res.isFallback);
        setLoadedParts((prev) => ({ ...prev, dish: true }));
      },
      handleError
    );

    const unsubIng = subscribeToDishIngredients(
      dishId,
      (items) => {
        setIngredients(items);
        setLoadedParts((prev) => ({ ...prev, ingredients: true }));
      },
      handleError
    );

    const unsubAspects = subscribeToDishHealthAspects(
      dishId,
      (items) => {
        setHealthAspects(items);
        setLoadedParts((prev) => ({ ...prev, healthAspects: true }));
      },
      handleError
    );

    const unsubAvoid = subscribeToDishAvoidWith(
      dishId,
      (items) => {
        setAvoidWith(items);
        setLoadedParts((prev) => ({ ...prev, avoidWith: true }));
      },
      handleError
    );

    return () => {
      unsubDish();
      unsubIng();
      unsubAspects();
      unsubAvoid();
    };
  }, [dishId, retryToken]);

  const loading = !(
    loadedParts.dish &&
    loadedParts.ingredients &&
    loadedParts.healthAspects &&
    loadedParts.avoidWith
  );

  return {
    dish,
    ingredients,
    healthAspects,
    avoidWith,
    loading,
    error,
    isFallback,
    retry,
  };
}
