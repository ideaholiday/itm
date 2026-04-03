/**
 * TBO Passenger Validation & Sanitization Utility (v3 - Architectural Overhaul)
 * 
 * Major Improvements:
 * 1. Added AddressLine1, City, ZipCode (Mandatory for LCCs)
 * 2. Strict Title/Gender consistency
 * 3. Pure ASCII name cleaning (no punctuation)
 */

export interface PassengerValidationError {
  field: string;
  message: string;
  value: any;
  severity: 'error' | 'warning';
}

export interface Passenger {
  title: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  dateOfBirth: string; // DD-MM-YYYY
  gender: string; // M, F
  nationality: string; // 2-letter ISO
  addressLine1: string;
  city: string;
  countryCode: string;
  zipCode: string;
  contactNo: string;
  email: string;
  passportNumber?: string;
  passportExpiry?: string;
  idType: string;
  idNumber: string;
  id?: string;
}

export const normalizeDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const clean = dateStr.trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(clean)) return clean;
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const [y, m, d] = clean.split('-');
    return `${d}-${m}-${y}`;
  }
  return clean;
};

// Robust date parser for DD-MM-YYYY and YYYY-MM-DD
export const parseDate = (d: string): Date | null => {
  if (!d) return null;
  if (/^\d{2}-\d{2}-\d{4}$/.test(d)) {
    const [day, month, year] = d.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  const date = new Date(d);
  return isNaN(date.getTime()) ? null : date;
};

export const validatePassenger = (
  passenger: any,
  index: number = 0
): PassengerValidationError[] => {
  const errors: PassengerValidationError[] = [];
  const prefix = `passengers[${index}]`;

  // ========== TITLE & GENDER ==========
  const validTitles = ['Mr', 'Mrs', 'Ms', 'Miss', 'Dr', 'Prof', 'Mstr'];
  // Case-insensitive dot-removal normalization
  let rawTitle = (passenger.title || '').trim().replace(/\./g, '');
  const title = validTitles.find(t => t.toLowerCase() === rawTitle.toLowerCase()) || rawTitle;
  const gender = passenger.gender || '';

  if (!title) {
    errors.push({ field: `${prefix}.title`, message: 'Title is required', value: rawTitle, severity: 'error' });
  } else if (!validTitles.map(t => t.toLowerCase()).includes(title.toLowerCase())) {
    errors.push({ field: `${prefix}.title`, message: `Invalid title: ${title}. Use: ${validTitles.join(', ')}`, value: title, severity: 'error' });
  }

  // Consistency Check
  const isMaleTitle = ['Mr', 'Mstr'].map(t => t.toLowerCase()).includes(title.toLowerCase());
  const isFemaleTitle = ['Mrs', 'Ms', 'Miss'].map(t => t.toLowerCase()).includes(title.toLowerCase());
  
  if (isMaleTitle && (gender === 'F' || gender === '2')) {
    errors.push({ field: `${prefix}.gender`, message: `Title (${title}) does not match Gender (Female)`, value: gender, severity: 'error' });
  }
  if (isFemaleTitle && (gender === 'M' || gender === '1')) {
    errors.push({ field: `${prefix}.gender`, message: `Title (${title}) does not match Gender (Male)`, value: gender, severity: 'error' });
  }

  // ========== NAMES ==========
  const nameRegex = /^[a-zA-Z\s]+$/;
  if (!passenger.firstName?.trim()) {
    errors.push({ field: `${prefix}.firstName`, message: 'First name is required', value: passenger.firstName, severity: 'error' });
  } else if (!nameRegex.test(passenger.firstName.trim())) {
    errors.push({ field: `${prefix}.firstName`, message: 'Names must contain only alphabets (no symbols or punctuation)', value: passenger.firstName, severity: 'error' });
  }

  if (!passenger.lastName?.trim()) {
    errors.push({ field: `${prefix}.lastName`, message: 'Last name is required', value: passenger.lastName, severity: 'error' });
  } else if (!nameRegex.test(passenger.lastName.trim())) {
    errors.push({ field: `${prefix}.lastName`, message: 'Names must contain only alphabets (no symbols or punctuation)', value: passenger.lastName, severity: 'error' });
  }

  // ========== DATE OF BIRTH & AGE ==========
  const dobStr = normalizeDate(passenger.dateOfBirth || passenger.dob);
  if (!dobStr || !/^\d{2}-\d{2}-\d{4}$/.test(dobStr)) {
    errors.push({ field: `${prefix}.dateOfBirth`, message: 'Valid DOB (DD-MM-YYYY) is required', value: dobStr, severity: 'error' });
  } else {
    // Basic Age Check
    const birthDate = parseDate(dobStr);
    if (birthDate) {
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
      
      const type = (passenger.type || passenger.PaxType || 'Adult').toLowerCase();
      if (type === 'child' && (age < 2 || age >= 12)) {
        errors.push({ field: `${prefix}.dateOfBirth`, message: `Child PaxType requires age 2-11 (Age is ${age})`, value: age, severity: 'error' });
      } else if (type === 'infant' && age >= 2) {
        errors.push({ field: `${prefix}.dateOfBirth`, message: `Infant PaxType requires age < 2 (Age is ${age})`, value: age, severity: 'error' });
      } else if (type === 'adult' && age < 12) {
        errors.push({ field: `${prefix}.dateOfBirth`, message: `Adult PaxType requires age 12+ (Age is ${age})`, value: age, severity: 'error' });
      }
    }
  }

  return errors;
};

export const validateAllPassengers = (passengers: any[]): PassengerValidationError[] => {
  if (!passengers || !Array.isArray(passengers) || passengers.length === 0) {
    return [{ field: 'passengers', message: 'At least one passenger is required', value: null, severity: 'error' }];
  }
  const allErrors: PassengerValidationError[] = [];
  passengers.forEach((p, idx) => allErrors.push(...validatePassenger(p, idx)));
  return allErrors;
};

export const sanitizePassenger = (passenger: any): Passenger => {
  const cleanStr = (s: string) => (s || '').trim().replace(/[^a-zA-Z\s]/g, '').replace(/\s+/g, ' ').trim();
  const validTitles = ['Mr', 'Mrs', 'Ms', 'Miss', 'Dr', 'Prof', 'Mstr'];
  const cleanTitle = (s: string) => {
    const raw = (s || 'Mr').trim().replace(/\./g, '');
    return validTitles.find(t => t.toLowerCase() === raw.toLowerCase()) || raw;
  };
  
  const title = cleanTitle(passenger.title);
  const firstName = cleanStr(passenger.firstName);
  const lastName = cleanStr(passenger.lastName);
  const dob = normalizeDate(passenger.dateOfBirth || passenger.dob);
  const gender = (passenger.gender === '1' || passenger.gender === 'M' || ['mr', 'mstr'].includes(title.toLowerCase())) ? 'M' : 'F';

  return {
    title,
    firstName,
    lastName,
    dateOfBirth: dob,
    gender,
    nationality: (passenger.nationality || 'IN').toUpperCase().substring(0, 2),
    addressLine1: (passenger.addressLine1 || 'Sector 15').trim(),
    city: (passenger.city || 'Noida').trim(),
    countryCode: (passenger.countryCode || passenger.nationality || 'IN').toUpperCase().substring(0, 2),
    zipCode: (passenger.zipCode || '201301').trim(),
    contactNo: (passenger.phone || passenger.contactNo || '919999999999').replace(/[^0-9]/g, ''),
    email: (passenger.email || 'info@ideaholiday.com').trim().toLowerCase(),
    passportNumber: (passenger.passportNumber || passenger.passportNo || '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
    idType: (passenger.idType || 'PP').toUpperCase(),
    idNumber: (passenger.idNumber || passenger.passportNo || 'NA').toUpperCase().replace(/[^A-Z0-9]/g, ''),
    id: passenger.id || `P${Date.now()}${Math.floor(Math.random() * 1000)}`
  };
};

export const getErrorSummary = (errors: PassengerValidationError[]): string => {
  const critical = errors.filter(e => e.severity === 'error');
  if (critical.length === 0) return '';
  return `TBO Validation Errors:\n` + critical.map(e => `• ${e.message}`).join('\n');
};
