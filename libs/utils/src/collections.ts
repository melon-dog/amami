export const noop = () => { };

export const identity = <T>(value: T) => value;

export const compact = <T>(values: Array<T | null | undefined | false | 0 | "">) =>
  values.filter(Boolean) as T[];

export const fromPairs = (pairs: any[][]): Record<string, any> => Object.fromEntries(pairs);

export const capitalize = (value: string) =>
  value.length === 0 ? value : value[0].toUpperCase() + value.slice(1).toLowerCase();

export const get = (
  object: any,
  path: string | Array<string | number>,
  defaultValue?: any
): any => {
  const parts = Array.isArray(path) ? path : path.split(".");
  let current = object;

  for (const part of parts) {
    if (current === null || current === undefined) {
      return defaultValue;
    }

    current = current[part];
  }

  return current === undefined ? defaultValue : current;
};

export const range = (start: number, end?: number, step = 1) => {
  const actualStart = end === undefined ? 0 : start;
  const actualEnd = end === undefined ? start : end;
  const result: number[] = [];

  if (step === 0) {
    return result;
  }

  for (let value = actualStart; step > 0 ? value < actualEnd : value > actualEnd; value += step) {
    result.push(value);
  }

  return result;
};

export const repeat = (value: string, count: number) => value.repeat(Math.max(0, count));

const iterateeValue = <T>(value: T, iteratee: ((value: T) => any) | string) =>
  typeof iteratee === "function" ? iteratee(value) : (value as any)[iteratee];

export const maxBy = <T>(values: T[], iteratee: ((value: T) => any) | string) => {
  let result: T | undefined;

  for (const value of values) {
    if (
      result === undefined ||
      (iterateeValue(value, iteratee) as any) > (iterateeValue(result, iteratee) as any)
    ) {
      result = value;
    }
  }

  return result;
};

export const sortBy = <T>(values: T[], iteratee: ((value: T) => any) | string) =>
  [...values].sort((left, right) => {
    const a = iterateeValue(left, iteratee);
    const b = iterateeValue(right, iteratee);

    if (a === b) {
      return 0;
    }

    return (a as any) > (b as any) ? 1 : -1;
  });

export const orderBy = <T>(
  values: T[],
  iteratees: Array<((value: T) => any) | string>,
  orders: Array<"asc" | "desc">
) =>
  [...values].sort((left, right) => {
    for (let index = 0; index < iteratees.length; index += 1) {
      const a = iterateeValue(left, iteratees[index]);
      const b = iterateeValue(right, iteratees[index]);

      if (a === b) {
        continue;
      }

      const result = (a as any) > (b as any) ? 1 : -1;

      return orders[index] === "desc" ? -result : result;
    }

    return 0;
  });

export const groupBy = <T, K extends PropertyKey>(values: T[], iteratee: (value: T) => K) => {
  const result: Record<string, T[]> = {};

  for (const value of values) {
    const key = String(iteratee(value));
    if (!(key in result)) {
      result[key] = [];
    }
    result[key].push(value);
  }

  return result as Record<K, T[]>;
};

export const omit = <T extends object, K extends PropertyKey>(value: T, keys: K | K[]) => {
  const omitted = new Set(Array.isArray(keys) ? keys : [keys]);
  return Object.fromEntries(
    Object.entries(value).filter(([key]) => !omitted.has(key as K))
  ) as Omit<T, K>;
};

export const pick = <T extends object, K extends keyof T>(value: T, keys: K[]) => {
  const result = {} as Pick<T, K>;

  for (const key of keys) {
    if (key in value) {
      result[key] = value[key];
    }
  }

  return result;
};

export const pickBy = <T extends object>(
  value: T,
  predicate: (value: any, key: string) => boolean
) =>
  Object.fromEntries(
    Object.entries(value).filter(([key, entry]) => predicate(entry, key))
  ) as Partial<T>;

export const differenceBy = <T>(values: T[], other: T[], iteratee: (value: T) => unknown) => {
  const excluded = new Set(other.map(iteratee));
  return values.filter(value => !excluded.has(iteratee(value)));
};

export const sumBy = <T>(values: T[], iteratee: (value: T) => number) =>
  values.reduce((sum, value) => sum + iteratee(value), 0);

export const uniq = <T>(values: T[]) => [...new Set(values)];

export const without = <T>(values: T[], ...excluded: T[]) =>
  values.filter(value => !excluded.includes(value));

export const findIndex = <T>(values: T[], predicate: (value: T) => boolean) =>
  values.findIndex(predicate);

export const remove = <T>(values: T[], predicate: (value: T) => boolean) => {
  const removed: T[] = [];

  for (let index = values.length - 1; index >= 0; index -= 1) {
    if (predicate(values[index])) {
      removed.unshift(values[index]);
      values.splice(index, 1);
    }
  }

  return removed;
};

export const shuffle = <T>(values: T[]) => {
  const result = [...values];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }

  return result;
};

export const zipWith = <A, B, R>(left: A[], right: B[], iteratee: (a: A, b: B) => R) =>
  left.map((value, index) => iteratee(value, right[index]));

export const cloneDeep = <T>(value: T): T => structuredClone(value);

const UNSAFE_OBJECT_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const isUnsafeObjectKey = (key: string | number) => UNSAFE_OBJECT_KEYS.has(String(key));

export const merge = <T extends object>(target: T, ...sources: Array<Partial<T>>): T => {
  for (const source of sources) {
    for (const [key, value] of Object.entries(source)) {
      // Recursing into or assigning these keys can reach Object.prototype.
      if (isUnsafeObjectKey(key)) {
        continue;
      }

      const current = (target as Record<string, unknown>)[key];

      if (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        current !== null &&
        typeof current === "object" &&
        !Array.isArray(current)
      ) {
        merge(current as object, value as object);
      } else {
        (target as Record<string, unknown>)[key] = value;
      }
    }
  }

  return target;
};

export const setWith = (
  object: any,
  path: Array<string | number>,
  value: unknown,
  customizer: (value: unknown) => unknown = Object
) => {
  let current = object;

  for (let index = 0; index < path.length; index += 1) {
    const key = path[index];

    // Writing through these keys can reach Object.prototype.
    if (isUnsafeObjectKey(key)) {
      return object;
    }

    if (index === path.length - 1) {
      current[key] = value;
    } else {
      current[key] = current[key] ?? customizer(undefined);
      current = current[key];
    }
  }

  return object;
};

export const isEqual = (left: unknown, right: unknown): boolean => {
  if (Object.is(left, right)) {
    return true;
  }

  if (left === null || right === null || typeof left !== "object" || typeof right !== "object") {
    return false;
  }

  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
      return false;
    }

    return left.every((value, index) => isEqual(value, right[index]));
  }

  const leftEntries = Object.entries(left as Record<string, unknown>);
  const rightEntries = Object.entries(right as Record<string, unknown>);

  if (leftEntries.length !== rightEntries.length) {
    return false;
  }

  return leftEntries.every(([key, value]) =>
    isEqual(value, (right as Record<string, unknown>)[key])
  );
};

export const max = (values: number[]) => (values.length === 0 ? undefined : Math.max(...values));

export const every = <T>(values: T[], predicate: (value: T) => boolean) => values.every(predicate);
