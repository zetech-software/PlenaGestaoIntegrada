import { isValidCpf } from "./tenant-service";

/** Só os números do CPF, como fica guardado. */
export function cpfDigits(input: string) {
  return input.replace(/\D/g, "");
}
export function formatCpf(input: string) {
  const d = cpfDigits(input);
  if (d.length !== 11) return input.trim();
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}
/** CPF do responsável é opcional: em branco passa; preenchido, precisa ser válido. Retorna a mensagem de erro ou null. */
export function validateGuardianCpf(input: string): string | null {
  const d = cpfDigits(input);
  if (d.length === 0)
    return input.trim() ? "CPF inválido. Confira os números ou deixe em branco." : null;
  if (!isValidCpf(d)) return "CPF inválido. Confira os números ou deixe em branco.";
  return null;
}
