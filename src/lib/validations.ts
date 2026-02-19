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

// Formata CPF: 000.000.000-00
export const formatCPF = (value = "") => {
  const digits = onlyDigits(value);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
};

// Formata celular: 00 00000-0000
export const formatPhone = (value = "") => {
  const digits = onlyDigits(value);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
  return `${digits.slice(0, 2)} ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
};

// Formata data: DD/MM/YYYY
export const formatDate = (value = "") => {
  const digits = onlyDigits(value);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
};

// Valida data no formato DD/MM/YYYY
export const isValidDate = (value = "") => {
  const digits = onlyDigits(value);
  if (digits.length !== 8) return false;
  const day = parseInt(digits.slice(0, 2));
  const month = parseInt(digits.slice(2, 4));
  const year = parseInt(digits.slice(4, 8));
  
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  if (year < 1900 || year > new Date().getFullYear()) return false;
  
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && 
         date.getMonth() === month - 1 && 
         date.getDate() === day;
};

// Converte string DD/MM/YYYY para Date
export const parseDate = (value = "") => {
  const digits = onlyDigits(value);
  if (digits.length !== 8) return null;
  const day = parseInt(digits.slice(0, 2));
  const month = parseInt(digits.slice(2, 4));
  const year = parseInt(digits.slice(4, 8));
  return new Date(year, month - 1, day);
};

// E-mail: validação adicional (além de type="email")
export const isValidEmail = (v = "") =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(v);

// Celular: apenas números, 10–11 dígitos  
export const sanitizeDigits = onlyDigits; // Alias for consistency
export const isValidCell = (v = "") => {
  const d = onlyDigits(v);
  return d.length >= 10 && d.length <= 11;
};

// Formata CEP: 00000-000
export const formatCEP = (value = "") => {
  const digits = onlyDigits(value);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
};

// Upload de arquivo
const ACCEPTED_TYPES = [".csv", ".xls", ".xlsx"];
export const isAllowedFileType = (file: File) => 
  ACCEPTED_TYPES.some(ext => file.name.toLowerCase().endsWith(ext));

export const getFileTypeError = () => 
  "Formato não suportado. Use .xls, .xlsx ou .csv.";