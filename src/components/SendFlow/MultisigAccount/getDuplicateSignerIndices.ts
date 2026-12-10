import { type FormValues } from "./FormValues";

export const getDuplicateSignerIndices = (signers: FormValues["signers"]): Set<number> => {
  const indicesByValue = new Map<string, number[]>();

  signers.forEach(({ val }, index) => {
    if (!val) {
      return;
    }

    const indices = indicesByValue.get(val) ?? [];
    indices.push(index);
    indicesByValue.set(val, indices);
  });

  return new Set([...indicesByValue.values()].filter(indices => indices.length > 1).flat());
};
