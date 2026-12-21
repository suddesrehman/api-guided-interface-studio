import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { errMsg } from "@/lib/api";

interface Options<R> {
  /** Query key prefixes to refresh after the change. */
  invalidate?: string[];
  success?: string;
  onDone?: (result: R) => void;
}

/** A write to the API with a toast for the outcome and a refresh of the lists it touches. */
export function useAction<V, R = unknown>(fn: (v: V) => Promise<R>, opts: Options<R> = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (result) => {
      if (opts.success) toast.success(opts.success);
      for (const key of opts.invalidate ?? []) void qc.invalidateQueries({ queryKey: [key] });
      opts.onDone?.(result);
    },
    onError: (e) => toast.error(errMsg(e)),
  });
}
