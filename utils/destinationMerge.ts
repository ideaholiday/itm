import { Destination } from '../types';

export type MergedDestination = Destination & {
  sourceIds: string[];
  duplicateCount: number;
};

export type DestinationOption = {
  id: string;
  label: string;
  country: string;
  sourceIds: string[];
};

const normalizeText = (value?: string) =>
  (value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const hasValidCoordinates = (destination: Partial<Destination>) =>
  Number.isFinite(destination.latitude) &&
  Number.isFinite(destination.longitude) &&
  Math.abs(destination.latitude || 0) > 0 &&
  Math.abs(destination.longitude || 0) > 0;

const getDestinationScore = (destination: Partial<Destination>) => {
  let score = 0;

  if (hasValidCoordinates(destination)) score += 100;
  if (destination.imageUrl) score += 20;
  if (destination.description) score += 10;
  if (destination.isActive) score += 5;
  if (destination.tourism_type && destination.tourism_type !== 'other') score += 4;
  if (destination.currency) score += 2;
  if (destination.timezone) score += 2;

  return score;
};

const getDestinationMergeKey = (destination: Partial<Destination>) => {
  const name = normalizeText(destination.name);
  const country = normalizeText(destination.country);
  const category = normalizeText(destination.category);

  if (!name || !country) {
    return `id:${destination.id || Math.random().toString(36).slice(2, 8)}`;
  }

  return `${category}|${country}|${name}`;
};

export const mergeDestinations = (destinations: Destination[]): MergedDestination[] => {
  const grouped = new Map<string, Destination[]>();

  destinations.forEach((destination) => {
    const key = getDestinationMergeKey(destination);
    const group = grouped.get(key) || [];
    group.push(destination);
    grouped.set(key, group);
  });

  return Array.from(grouped.values())
    .map((group) => {
      const rankedGroup = [...group].sort((a, b) => getDestinationScore(b) - getDestinationScore(a));
      const canonical = rankedGroup[0];
      const preferredCoordinates = rankedGroup.find(hasValidCoordinates);
      const preferredImage = rankedGroup.find((destination) => Boolean(destination.imageUrl));
      const preferredDescription = rankedGroup
        .filter((destination) => Boolean(destination.description))
        .sort((a, b) => (b.description?.length || 0) - (a.description?.length || 0))[0];
      const preferredTourismType = rankedGroup.find(
        (destination) => destination.tourism_type && destination.tourism_type !== 'other'
      );

      return {
        ...canonical,
        latitude: preferredCoordinates?.latitude ?? canonical.latitude ?? 0,
        longitude: preferredCoordinates?.longitude ?? canonical.longitude ?? 0,
        imageUrl: preferredImage?.imageUrl || canonical.imageUrl || '',
        description: preferredDescription?.description || canonical.description || '',
        tourism_type: preferredTourismType?.tourism_type || canonical.tourism_type || 'other',
        isActive: group.some((destination) => destination.isActive),
        sourceIds: group.map((destination) => destination.id).filter(Boolean),
        duplicateCount: group.length,
      };
    })
    .sort((a, b) => {
      const countryCompare = (a.country || '').localeCompare(b.country || '');
      if (countryCompare !== 0) return countryCompare;
      return (a.name || '').localeCompare(b.name || '');
    });
};

export const buildDestinationOptions = (destinations: Destination[]): DestinationOption[] => {
  const merged = mergeDestinations(destinations).filter((destination) => Boolean(destination.id && destination.name));
  const byName = new Map<string, MergedDestination[]>();

  merged.forEach((destination) => {
    const key = normalizeText(destination.name);
    const group = byName.get(key) || [];
    group.push(destination);
    byName.set(key, group);
  });

  const preliminaryOptions = Array.from(byName.values())
    .flatMap((group) => {
      if (group.length === 1) {
        const destination = group[0];
        return [{
          id: destination.id,
          label: destination.name,
          country: destination.country || '',
          sourceIds: destination.sourceIds,
        }];
      }

      const countries = new Set(group.map((destination) => normalizeText(destination.country)).filter(Boolean));

      if (countries.size <= 1) {
        const primary = group[0];
        return [{
          id: primary.id,
          label: primary.name,
          country: primary.country || '',
          sourceIds: group.flatMap((destination) => destination.sourceIds),
        }];
      }

      return group.map((destination) => ({
        id: destination.id,
        label: `${destination.name}, ${destination.country}`.trim(),
        country: destination.country || '',
        sourceIds: destination.sourceIds,
      }));
    })
    .sort((a, b) => a.label.localeCompare(b.label));

  const dedupedOptions = new Map<string, DestinationOption>();

  preliminaryOptions.forEach((option) => {
    const key = normalizeText(option.label);
    const existing = dedupedOptions.get(key);

    if (!existing) {
      dedupedOptions.set(key, {
        ...option,
        sourceIds: [...new Set(option.sourceIds.filter(Boolean))],
      });
      return;
    }

    dedupedOptions.set(key, {
      ...existing,
      country: existing.country || option.country,
      sourceIds: [...new Set([...existing.sourceIds, ...option.sourceIds].filter(Boolean))],
    });
  });

  return Array.from(dedupedOptions.values()).sort((a, b) => a.label.localeCompare(b.label));
};
