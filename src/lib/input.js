// Limpia lo que se escribe: nombres y ciudades sin números ni símbolos; campos numéricos solo con dígitos.
export const onlyLetters = (v) => String(v).replace(/[^\p{L}\p{M}\s'.-]/gu, '').replace(/\s{2,}/g, ' ')
export const onlyDigits = (v, max) => String(v).replace(/\D/g, '').slice(0, max || 99)
