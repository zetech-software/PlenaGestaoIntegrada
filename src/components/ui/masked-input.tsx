import { useRef, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { maskInput, maskedCaret, type InputMask } from "@/services/input-masks";

type MaskedInputProps = Omit<ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  value: string;
  mask: InputMask;
  onValueChange: (value: string) => void;
};

export function MaskedInput({ value, mask, onValueChange, ...props }: MaskedInputProps) {
  const revision = useRef(0);
  function update(input: HTMLInputElement, raw: string, count: number) {
    const formatted = maskInput(raw, mask);
    const currentRevision = ++revision.current;
    const caret = maskedCaret(formatted, count);
    input.value = formatted;
    input.setSelectionRange(caret, caret);
    onValueChange(formatted);
    requestAnimationFrame(() => {
      if (document.activeElement !== input || revision.current !== currentRevision) return;
      input.setSelectionRange(caret, caret);
    });
  }

  return (
    <Input
      {...props}
      type="text"
      inputMode={mask === "phone" ? "tel" : "numeric"}
      value={maskInput(value, mask)}
      onChange={(event) => {
        const input = event.currentTarget;
        const count = input.value
          .slice(0, input.selectionStart ?? input.value.length)
          .replace(/\D/g, "").length;
        update(input, input.value, count);
      }}
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        if (event.defaultPrevented || (event.key !== "Backspace" && event.key !== "Delete")) return;
        const input = event.currentTarget;
        const start = input.selectionStart;
        if (start === null || start !== input.selectionEnd) return;
        const backward = event.key === "Backspace";
        let index = backward ? start - 1 : start;
        if (index < 0 || index >= input.value.length || /\d/.test(input.value[index] ?? "")) return;
        while (index >= 0 && index < input.value.length && !/\d/.test(input.value[index] ?? "")) {
          index += backward ? -1 : 1;
        }
        if (index < 0 || index >= input.value.length) return;
        event.preventDefault();
        const raw = input.value.slice(0, index) + input.value.slice(index + 1);
        const count = input.value.slice(0, backward ? index : start).replace(/\D/g, "").length;
        update(input, raw, count);
      }}
    />
  );
}
