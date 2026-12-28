export type InputMask = "cpf" | "cnpj" | "phone";

export function maskInput(value: string, mask: InputMask): string {
  const digits = value.replace(/\D/g, "").slice(0, mask === "cnpj" ? 14 : 11);
  const pattern =
    mask === "cpf"
      ? "###.###.###-##"
      : mask === "cnpj"
        ? "##.###.###/####-##"
        : digits.length > 10
          ? "(##) #####-####"
          : "(##) ####-####";
  let index = 0;
  let result = "";
  for (const character of pattern) {
    if (index >= digits.length) break;
    if (character === "#") {
      result += digits[index] ?? "";
      index += 1;
    } else result += character;
  }
  return result;
}

export function maskedCaret(value: string, digitCount: number): number {
  if (digitCount <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < value.length; i += 1) {
    if (/\d/.test(value[i] ?? "")) seen += 1;
    if (seen === digitCount) return i + 1;
  }
  return value.length;
}
