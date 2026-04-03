
import { CityVisit } from '../types';

interface RouteNode {
  cityId: string;
  keywords: string[]; // For soft matching if IDs change
  isHub: boolean;
  connectedTo: string[]; // Adjacency list (City IDs)
  region: 'Thailand' | 'UAE' | 'Vietnam' | 'Other';
}

// Hardcoded Knowledge Graph for Demo
// In production, this would come from a geospatial DB
const ROUTE_GRAPH: RouteNode[] = [
  // UAE
  { cityId: 'd1', keywords: ['Dubai'], isHub: true, connectedTo: ['d4'], region: 'UAE' }, // Dubai -> Abu Dhabi
  { cityId: 'd4', keywords: ['Abu Dhabi'], isHub: false, connectedTo: ['d1'], region: 'UAE' },

  // Thailand
  { cityId: 'd3', keywords: ['Bangkok'], isHub: true, connectedTo: ['d5', 'd2', 'd6'], region: 'Thailand' }, // BKK connects to Pattaya, Phuket, Krabi
  { cityId: 'd5', keywords: ['Pattaya'], isHub: false, connectedTo: ['d3'], region: 'Thailand' }, // Pattaya -> BKK
  { cityId: 'd2', keywords: ['Phuket'], isHub: true, connectedTo: ['d6', 'd3'], region: 'Thailand' }, // Phuket -> Krabi, BKK
  { cityId: 'd6', keywords: ['Krabi'], isHub: false, connectedTo: ['d2', 'd3'], region: 'Thailand' }, // Krabi -> Phuket, BKK

  // Vietnam
  { cityId: 'd7', keywords: ['Ha Noi'], isHub: true, connectedTo: ['d8', 'd9', 'd10'], region: 'Vietnam' },
  { cityId: 'd8', keywords: ['Ha Long'], isHub: false, connectedTo: ['d7'], region: 'Vietnam' },
  { cityId: 'd9', keywords: ['Da Nang'], isHub: true, connectedTo: ['d7', 'd10'], region: 'Vietnam' },
  { cityId: 'd10', keywords: ['Ho Chi Minh', 'Saigon'], isHub: true, connectedTo: ['d9'], region: 'Vietnam' },
];

export const citySequenceAI = {
  
  optimizeRoute(currentVisits: CityVisit[]): { sorted: CityVisit[], reasoning: string[], score: number, isDifferent: boolean } {
    if (currentVisits.length <= 1) {
      return { sorted: currentVisits, reasoning: [], score: 100, isDifferent: false };
    }

    const originalVisitIds = currentVisits.map(v => v.id);
    let score = 0;
    const reasoning: string[] = [];
    const sortedVisits: CityVisit[] = [];
    
    // 1. Identify Region & Hubs
    const activeNodes = currentVisits.map(v => 
      ROUTE_GRAPH.find(n => n.cityId === v.cityId || n.keywords.some(k => v.cityName.includes(k)))
    ).filter(n => n !== undefined) as RouteNode[];

    // If we don't have graph data for these cities, return as is
    if (activeNodes.length === 0) {
      return { sorted: currentVisits, reasoning: ['No route data available for optimization.'], score: 0, isDifferent: false };
    }

    // 2. Algorithm: Find the best starting point (Hub)
    // Preference: Capital/Hub > Others
    let startNode = activeNodes.find(n => n.isHub) || activeNodes[0];
    
    // Heuristic: If "Bangkok" is present, it's usually the start or end. Let's make it start for B2B standard.
    const capital = activeNodes.find(n => n.keywords.some(k => ['Bangkok', 'Dubai', 'Ha Noi'].includes(k)));
    if (capital) {
        startNode = capital;
        score += 20;
        reasoning.push(`Starting with major hub: ${capital.keywords[0]}`);
    }

    // 3. Build Route using Nearest Neighbor / Connectivity
    // Track remaining visits by their unique instance ID
    const remainingVisits = [...currentVisits];
    let currentNodeId = startNode.cityId;
    
    // Add Start (find the first visit that matches the startNode's cityId)
    const startIndex = remainingVisits.findIndex(v => v.cityId === currentNodeId);
    if(startIndex !== -1) {
        const [startVisit] = remainingVisits.splice(startIndex, 1);
        sortedVisits.push(startVisit);
    } else {
        // Fallback if startNode logic failed to find a match in currentVisits
        const [firstVisit] = remainingVisits.splice(0, 1);
        sortedVisits.push(firstVisit);
        currentNodeId = firstVisit.cityId;
    }

    while (remainingVisits.length > 0) {
        const currentNode = ROUTE_GRAPH.find(n => n.cityId === currentNodeId);
        
        // Find best next step from remaining
        let bestNextIndex: number = -1;

        // Priority 1: Direct Connection in Graph
        if (currentNode) {
            bestNextIndex = remainingVisits.findIndex(v => currentNode.connectedTo.includes(v.cityId));
            if (bestNextIndex !== -1) {
                score += 15;
                reasoning.push(`Smart Connect: ${getCityName(currentVisits, currentNodeId)} → ${remainingVisits[bestNextIndex].cityName}`);
            }
        }

        // Priority 2: If no direct connection, just pick the next available (greedy fallback)
        if (bestNextIndex === -1) {
            bestNextIndex = 0;
            score -= 5; // Penalty for disjoint jump
        }

        if (bestNextIndex !== -1) {
            const [nextVisit] = remainingVisits.splice(bestNextIndex, 1);
            sortedVisits.push(nextVisit);
            currentNodeId = nextVisit.cityId;
        } else {
            break;
        }
    }

    // 4. Check Difference
    const isDifferent = JSON.stringify(originalVisitIds) !== JSON.stringify(sortedVisits.map(v => v.id));
    
    if (!isDifferent) {
        reasoning.push("Current route is already optimal.");
        score = 100;
    }

    return { sorted: sortedVisits, reasoning, score, isDifferent };
  }
};

// Helper
function getCityName(visits: CityVisit[], id: string) {
    return visits.find(v => v.cityId === id)?.cityName || id;
}
