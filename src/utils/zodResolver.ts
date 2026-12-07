import { type FieldValues, type Resolver } from "react-hook-form";
import { type ZodType } from "zod";

/**
 * Minimal Zod resolver for flat forms. It avoids pulling an extra dependency
 * for the only form in the app that validates with a Zod schema.
 */
export const zodResolver =
  <T extends FieldValues>(schema: ZodType<T>): Resolver<T> =>
    (values) => {
      const result = schema.safeParse(values);

      if (result.success) {
        return { values: result.data, errors: {} };
      }

      const errors: Record<string, { type: string; message: string }> = {};

      for (const issue of result.error.issues) {
        const path = issue.path.join(".");

        if (path === "" || Object.hasOwn(errors, path)) {
          continue;
        }

        errors[path] = { type: issue.code, message: issue.message };
      }

      return { values: {} as T, errors: errors as any };
    };
