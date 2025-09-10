// Sanitize digits helper
export const onlyDigits = (v = "") => v.replace(/\D/g, "");

// CPF: valida pelos dígitos verificadores
export function isValidCPF(value = "") {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false; // todos iguais
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(cpf[i]) * (10 - i);
  let d1 = (sum * 10) % 11; if (d1 === 10) d1 = 0;
  if (d1 !== parseInt(cpf[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(cpf[i]) * (11 - i);
  let d2 = (sum * 10) % 11; if (d2 === 10) d2 = 0;
  return d2 === parseInt(cpf[10]);
}

// E-mail: validação adicional (além de type="email")
export const isValidEmail = (v = "") =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(v);

// Celular: apenas números, 10–11 dígitos  
export const sanitizeDigits = onlyDigits; // Alias for consistency
export const isValidCell = (v = "") => {
  const d = onlyDigits(v);
  return d.length >= 10 && d.length <= 11;
};

// Upload de arquivo
const ACCEPTED_TYPES = [".csv", ".xls", ".xlsx"];
export const isAllowedFileType = (file: File) => 
  ACCEPTED_TYPES.some(ext => file.name.toLowerCase().endsWith(ext));

export const getFileTypeError = () => 
  "Formato não suportado. Use .xls, .xlsx ou .csv.";