import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Result } from "../api";

/**
 * Like `useCityAction`, but the error stays on the page beside the button
 * instead of a short message that would cover it on a phone.
 */
export function useSave<Input>(action: (input: Input) => Promise<Result>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: ({ message, detail }) =>
      toast.success(message, { description: detail }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["city"] }),
  });
}
