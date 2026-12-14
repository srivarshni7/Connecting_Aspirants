/**
 * Client-side validation helpers.
 * Backend always performs its own independent validation.
 */

export function isRequired(value) {
  if (value === undefined || value === null) return false
  if (typeof value === 'string') return value.trim().length > 0
  return true
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function isPhone(value) {
  // Accepts Indian formats and international
  return /^[+]?[\d\s\-().]{7,20}$/.test(value)
}

export function minLength(value, min) {
  return typeof value === 'string' && value.trim().length >= min
}

export function maxLength(value, max) {
  return typeof value === 'string' && value.trim().length <= max
}

export function isPositiveNumber(value) {
  return !isNaN(value) && Number(value) > 0
}

export function isNonNegativeNumber(value) {
  return !isNaN(value) && Number(value) >= 0
}

export function isFutureDate(dateStr) {
  if (!dateStr) return false
  return new Date(dateStr) > new Date()
}

/**
 * Validate a form values object against a rules object.
 * Rules: { fieldName: [ { fn, message } ] }
 * Returns { isValid, errors: { fieldName: "first error message" } }
 */
export function validate(values, rules) {
  const errors = {}
  for (const [field, fieldRules] of Object.entries(rules)) {
    for (const rule of fieldRules) {
      if (!rule.fn(values[field], values)) {
        errors[field] = rule.message
        break
      }
    }
  }
  return { isValid: Object.keys(errors).length === 0, errors }
}
