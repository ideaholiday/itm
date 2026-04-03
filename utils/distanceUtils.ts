
/**
 * Mock distance matrix for major Indian cities
 * In a real app, this would call Google Distance Matrix API
 */
const DISTANCE_MATRIX: Record<string, Record<string, number>> = {
  'Delhi': { 'Jaipur': 280, 'Agra': 230, 'Chandigarh': 250, 'Manali': 540, 'Shimla': 350 },
  'Jaipur': { 'Delhi': 280, 'Agra': 240, 'Udaipur': 400, 'Jodhpur': 350 },
  'Agra': { 'Delhi': 230, 'Jaipur': 240, 'Varanasi': 600 },
  'Mumbai': { 'Pune': 150, 'Goa': 590, 'Mahabaleshwar': 260, 'Nashik': 170 },
  'Bangalore': { 'Mysore': 150, 'Coorg': 250, 'Ooty': 270, 'Chennai': 350 },
  'Kochi': { 'Munnar': 130, 'Alleppey': 60, 'Thekkady': 160 },
};

export const getDistanceBetweenCities = (origin: string, destination: string): number => {
  const o = origin.trim();
  const d = destination.trim();
  
  if (DISTANCE_MATRIX[o]?.[d]) return DISTANCE_MATRIX[o][d];
  if (DISTANCE_MATRIX[d]?.[o]) return DISTANCE_MATRIX[d][o];
  
  // Fallback: Random distance between 100 and 500 for demo
  return Math.floor(Math.random() * 400) + 100;
};

export const calculateRouteDistance = (cities: string[]): number => {
  if (cities.length < 2) return 0;
  
  let total = 0;
  for (let i = 0; i < cities.length - 1; i++) {
    total += getDistanceBetweenCities(cities[i], cities[i+1]);
  }
  return total;
};
