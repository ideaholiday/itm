/**
 * Cleans and sanitizes HTML descriptions returned by TBO Hotel API.
 * Removes messy tags, redundant formatting, and prepares text for React rendering.
 */
export const cleanHotelHtml = (html: string): string => {
    if (!html) return '';

    return html
        .replace(/&nbsp;/g, ' ')
        .replace(/<b>general:<\/b>/gi, '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<p>/gi, '')
        .replace(/<\/p>/gi, '\n')
        .replace(/<ul>/gi, '')
        .replace(/<\/ul>/gi, '')
        .replace(/<li>/gi, '• ')
        .replace(/<\/li>/gi, '\n')
        .replace(/\n\s*\n/g, '\n\n') // Normalize multiple newlines
        .trim();
};

/**
 * Splits facilities string or array into a clean array of items.
 */
export const formatAmenities = (amenities: any): string[] => {
    if (!amenities) return [];
    
    // If it's already an array of items
    if (Array.isArray(amenities)) {
        if (typeof amenities[0] === 'string') return amenities;
        if (amenities[0]?.items) return amenities[0].items;
    }

    // If it's a string from API
    if (typeof amenities === 'string') {
        return amenities
            .split(/[;|,]/)
            .map(item => item.trim())
            .filter(item => item.length > 0 && item.toLowerCase() !== 'general');
    }

    return [];
};
