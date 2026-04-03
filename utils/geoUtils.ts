
export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 
  'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
];

export const MAJOR_INDIAN_CITIES = [
  'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Ahmedabad', 'Chennai', 'Kolkata', 'Surat', 'Pune', 'Jaipur',
  'Lucknow', 'Kanpur', 'Nagpur', 'Indore', 'Thane', 'Bhopal', 'Visakhapatnam', 'Pimpri-Chinchwad', 'Patna', 'Vadodara',
  'Ghaziabad', 'Ludhiana', 'Agra', 'Nashik', 'Faridabad', 'Meerut', 'Rajkot', 'Kalyan-Dombivli', 'Vasai-Virar', 'Varanasi',
  'Srinagar', 'Aurangabad', 'Dhanbad', 'Amritsar', 'Navi Mumbai', 'Allahabad', 'Ranchi', 'Howrah', 'Jabalpur', 'Gwalior',
  'Vijayawada', 'Jodhpur', 'Madurai', 'Raipur', 'Kota', 'Guwahati', 'Chandigarh', 'Solapur', 'Hubli-Dharwad', 'Bareilly',
  'Moradabad', 'Mysore', 'Gurgaon', 'Aligarh', 'Jalandhar', 'Tiruchirappalli', 'Bhubaneswar', 'Salem', 'Mira-Bhayandar', 'Warangal',
  'Guntur', 'Bhiwandi', 'Saharanpur', 'Gorakhpur', 'Bikaner', 'Amravati', 'Noida', 'Jamshedpur', 'Bhilai', 'Cuttack',
  'Firozabad', 'Kochi', 'Nellore', 'Bhavnagar', 'Dehradun', 'Durgapur', 'Asansol', 'Rourkela', 'Nanded', 'Kolhapur',
  'Ajmer', 'Akola', 'Gulbarga', 'Jamnagar', 'Ujjain', 'Loni', 'Siliguri', 'Jhansi', 'Ulhasnagar', 'Nellore',
  'Jammu', 'Sangli-Miraj & Kupwad', 'Belgaum', 'Mangalore', 'Ambattur', 'Tirunelveli', 'Malegaon', 'Gaya', 'Jalgaon', 'Udaipur',
  'Maheshtala', 'Davanagere', 'Kozhikode', 'Akola', 'Kurnool', 'Rajpur Sonarpur', 'Rajahmundry', 'Bokaro', 'South Dumdum', 'Bellary',
  'Patiala', 'Gopalpur', 'Agartala', 'Bhagalpur', 'Muzaffarnagar', 'Bhatpara', 'Panihati', 'Latur', 'Dhule', 'Rohtak',
  'Korba', 'Bhilwara', 'Brahmapur', 'Muzaffarpur', 'Ahmednagar', 'Mathura', 'Kollam', 'Avadi', 'Kadapa', 'Kamarhati',
  'Sambalpur', 'Bilaspur', 'Shahjahanpur', 'Satara', 'Bijapur', 'Rampur', 'Shimoga', 'Chandrapur', 'Junagadh', 'Thrissur',
  'Alwar', 'Bardhaman', 'Kulti', 'Kakinada', 'Nizamabad', 'Parbhani', 'Tumkur', 'Khammam', 'Uzhavarkarai', 'Bihar Sharif',
  'Panvel', 'Darbhanga', 'Bally', 'Aizawl', 'Dewas', 'Ichalkaranji', 'Karnal', 'Bathinda', 'Jalna', 'Eluru',
  'Barasat', 'Kirari Suleman Nagar', 'Purnia', 'Satna', 'Mau', 'Sonipat', 'Farrukhabad', 'Sagar', 'Rourkela', 'Durg',
  'Imphal', 'Ratlam', 'Hapur', 'Arrah', 'Anantapur', 'Karimnagar', 'Etawah', 'Ambernath', 'Bharatpur', 'Begusarai',
  'New Delhi', 'Gandhinagar', 'Shimla', 'Gangtok', 'Itanagar', 'Kohima', 'Shillong', 'Imphal', 'Agartala', 'Port Blair',
  'Kavaratti', 'Silvassa', 'Daman', 'Panaji', 'Haridwar', 'Rishikesh', 'Mussoorie', 'Nainital', 'Jim Corbett', 'Manali',
  'Kasol', 'Dharamshala', 'Dalhousie', 'Spiti', 'Leh', 'Gulmarg', 'Pahalgam', 'Sonamarg'
];

/**
 * Robust check to determine if a destination is domestic (India)
 */
export const isDomestic = (country: string = '', city: string = ''): boolean => {
  const c = country.trim().toLowerCase();
  const ct = city.trim().toLowerCase();
  
  if (!c && !ct) return false;

  // 1. Direct match or contains "india" as a whole word
  const indiaRegex = /\bindia\b/i;
  if (indiaRegex.test(c) || indiaRegex.test(ct)) return true;
  
  // 2. Check if the country or city matches any Indian state/UT
  const isStateMatch = INDIAN_STATES.some(state => {
    const s = state.toLowerCase();
    return c === s || c.startsWith(s + ',') || c.endsWith(', ' + s) || c.includes(', ' + s + ',') ||
           ct === s || ct.startsWith(s + ',') || ct.endsWith(', ' + s) || ct.includes(', ' + s + ',');
  });
  
  if (isStateMatch) return true;

  // 3. Check major Indian cities list
  const isCityMatch = MAJOR_INDIAN_CITIES.some(city => {
    const s = city.toLowerCase();
    return ct === s || ct.startsWith(s + ',') || ct.endsWith(', ' + s) || ct.includes(', ' + s + ',');
  });

  if (isCityMatch) return true;

  // 4. Special cases for common misspellings or variations
  const commonPatterns = ['bharat', 'hindustan', 'delhi ncr'];
  if (commonPatterns.some(p => c.includes(p) || ct.includes(p))) return true;

  return false;
};
