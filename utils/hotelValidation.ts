/**
 * TBO Hotel Guest Validation & Sanitization Utility
 * 
 * Ensures guest data matches TBO requirements:
 * 1. Pure ASCII names (alphabets only)
 * 2. Proper Title/Gender mapping
 * 3. Age validation for Children
 */

export interface HotelValidationError {
  field: string;
  message: string;
  value: any;
  severity: 'error' | 'warning';
}

export interface HotelGuest {
  title: string;
  firstName: string;
  lastName: string;
  age: number;
  type: 'Adult' | 'Child';
  phone?: string;
  email?: string;
}

export const normalizeHotelDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const clean = dateStr.trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(clean)) return clean;
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const [y, m, d] = clean.split('-');
    return `${d}-${m}-${y}`;
  }
  return clean;
};

export const parseHotelDate = (d: string): Date | null => {
  if (!d) return null;
  if (/^\d{2}-\d{2}-\d{4}$/.test(d)) {
    const [day, month, year] = d.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  const date = new Date(d);
  return isNaN(date.getTime()) ? null : date;
};

export const calculateAge = (dob: string): number => {
  const birthDate = parseHotelDate(normalizeHotelDate(dob));
  if (!birthDate) return 30; // Default to Adult
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
};

export const validateHotelGuest = (
  guest: any,
  roomIndex: number = 0,
  guestIndex: number = 0
): HotelValidationError[] => {
  const errors: HotelValidationError[] = [];
  const prefix = `rooms[${roomIndex}].guests[${guestIndex}]`;

  // ========== TITLE ==========
  const validTitles = ['Mr', 'Mrs', 'Ms', 'Miss', 'Mstr'];
  let title = (guest.title || '').trim().replace(/\./g, '');
  if (!title) {
    errors.push({ field: `${prefix}.title`, message: 'Title is required', value: title, severity: 'error' });
  } else if (!validTitles.map(t => t.toLowerCase()).includes(title.toLowerCase())) {
    errors.push({ field: `${prefix}.title`, message: `Invalid title: ${title}. Use: ${validTitles.join(', ')}`, value: title, severity: 'error' });
  }

  // ========== NAMES ==========
  const nameRegex = /^[a-zA-Z\s]+$/;
  if (!guest.firstName?.trim()) {
    errors.push({ field: `${prefix}.firstName`, message: 'First name is required', value: guest.firstName, severity: 'error' });
  } else if (!nameRegex.test(guest.firstName.trim())) {
    errors.push({ field: `${prefix}.firstName`, message: 'Names must contain only alphabets', value: guest.firstName, severity: 'error' });
  }

  if (!guest.lastName?.trim()) {
    errors.push({ field: `${prefix}.lastName`, message: 'Last name is required', value: guest.lastName, severity: 'error' });
  } else if (!nameRegex.test(guest.lastName.trim())) {
    errors.push({ field: `${prefix}.lastName`, message: 'Names must contain only alphabets', value: guest.lastName, severity: 'error' });
  }

  // ========== AGE & TYPE ==========
  const type = (guest.type || 'Adult').toString();
  const age = parseInt(guest.age || 30);

  if (type === 'Child' && (age < 2 || age >= 12)) {
    errors.push({ field: `${prefix}.age`, message: `Child must be between 2 and 11 years old`, value: age, severity: 'error' });
  } else if (type === 'Adult' && age < 12) {
    errors.push({ field: `${prefix}.age`, message: `Adult must be at least 12 years old`, value: age, severity: 'error' });
  }

  return errors;
};

export const sanitizeHotelGuest = (guest: any): HotelGuest => {
  const cleanStr = (s: string) => (s || '').trim().replace(/[^a-zA-Z\s]/g, '').replace(/\s+/g, ' ').trim();
  const validTitles = ['Mr', 'Mrs', 'Ms', 'Miss', 'Mstr'];
  const cleanTitle = (s: string) => {
    const raw = (s || 'Mr').trim().replace(/\./g, '');
    return validTitles.find(t => t.toLowerCase() === raw.toLowerCase()) || 'Mr';
  };

  return {
    title: cleanTitle(guest.title),
    firstName: cleanStr(guest.firstName),
    lastName: cleanStr(guest.lastName),
    age: parseInt(guest.age || 30),
    type: (guest.type || 'Adult') as 'Adult' | 'Child',
    phone: (guest.phone || '').replace(/[^0-9]/g, ''),
    email: (guest.email || '').trim().toLowerCase()
  };
};

export const getHotelErrorSummary = (errors: HotelValidationError[]): string => {
  const critical = errors.filter(e => e.severity === 'error');
  if (critical.length === 0) return '';
  return `Hotel Guest Validation Errors:\n` + critical.map(e => `• ${e.message}`).join('\n');
};
