import { demoApartments } from './data';
import type { Apartment, Preferences, RefreshDomain } from './types';

const storageKey = 'nycmetrostay.frontend.apartments';
const preferencesStorageKey = 'nycmetrostay.frontend.preferences';

export type DataSource = 'api' | 'demo';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function hasWindow(): boolean {
  return typeof window !== 'undefined';
}

function hasStorage(): boolean {
  return hasWindow() && typeof window.localStorage?.getItem === 'function' && typeof window.localStorage?.setItem === 'function';
}

export function loadFallbackApartments(): Apartment[] {
  if (!hasStorage()) {
    return clone(demoApartments);
  }

  const saved = window.localStorage.getItem(storageKey);
  if (!saved) {
    return clone(demoApartments);
  }

  try {
    return JSON.parse(saved) as Apartment[];
  } catch {
    return clone(demoApartments);
  }
}

export function persistFallbackApartments(apartments: Apartment[]): void {
  if (!hasStorage()) {
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(apartments));
}

export async function loadApartments(): Promise<{ apartments: Apartment[]; source: DataSource }> {
  try {
    const response = await fetch('/api/apartments');
    if (!response.ok) {
      throw new Error('Failed to load apartments');
    }

    const payload = (await response.json()) as { data: Apartment[] };
    persistFallbackApartments(payload.data);
    return { apartments: payload.data, source: 'api' };
  } catch {
    const apartments = loadFallbackApartments();
    persistFallbackApartments(apartments);
    return { apartments, source: 'demo' };
  }
}

export async function saveApartment(apartment: Apartment, isNew: boolean): Promise<{ apartment: Apartment; source: DataSource }> {
  try {
    const response = await fetch(isNew ? '/api/apartments' : `/api/apartments/${apartment.id}`, {
      method: isNew ? 'POST' : 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(apartment),
    });

    if (!response.ok) {
      throw new Error('Failed to save apartment');
    }

    const payload = (await response.json()) as { data: Apartment };
    return { apartment: payload.data, source: 'api' };
  } catch {
    const apartments = loadFallbackApartments();
    const next = isNew ? [...apartments, apartment] : apartments.map((item) => (item.id === apartment.id ? apartment : item));
    persistFallbackApartments(next);
    return { apartment, source: 'demo' };
  }
}

export async function refreshApartments(apartmentIds: number[], domains: RefreshDomain[]): Promise<{ apartments: Apartment[]; source: DataSource }> {
  try {
    const response = await fetch(apartmentIds.length === 1 ? `/api/apartments/${apartmentIds[0]}/refresh` : '/api/apartments/refresh', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(
        apartmentIds.length === 1
          ? { domains }
          : {
              apartmentIds,
              domains,
            },
      ),
    });

    if (!response.ok) {
      throw new Error('Failed to refresh apartments');
    }

    const payload = (await response.json()) as { data: Apartment[] | Apartment };
    if (Array.isArray(payload.data)) {
      return { apartments: payload.data, source: 'api' };
    }

    return { apartments: [payload.data], source: 'api' };
  } catch {
    const now = new Date().toISOString();
    const apartments = loadFallbackApartments().map((apartment) => {
      if (!apartmentIds.includes(apartment.id)) {
        return apartment;
      }

      return {
        ...apartment,
        vendorRefreshedAt: domains.includes('vendor') ? now : apartment.vendorRefreshedAt,
        geocodedAt: domains.includes('geocode') ? now : apartment.geocodedAt,
        commuteRefreshedAt: domains.includes('commute') ? now : apartment.commuteRefreshedAt,
        subwayRefreshedAt: domains.includes('subway') ? now : apartment.subwayRefreshedAt,
        poiScoringRefreshedAt: domains.includes('poi') ? now : apartment.poiScoringRefreshedAt,
        poiDisplayRefreshedAt: domains.includes('poi') ? now : apartment.poiDisplayRefreshedAt,
        poiRefreshedAt: domains.includes('poi') ? now : apartment.poiRefreshedAt,
      };
    });

    persistFallbackApartments(apartments);
    return { apartments, source: 'demo' };
  }
}

export const defaultPreferences: Preferences = {
  budgetMin: 2500,
  budgetMax: 4000,
  squareFeetMin: 600,
  squareFeetIdeal: 1000,
  bedroomsMin: 2,
  bedroomsMax: 3,
  bathroomsMin: 1.5,
  bathroomsMax: 2,
  elevatorImportance: 'must_have',
  laundryImportance: 'nice_to_have',
  laundryInUnitPreferred: true,
  doormanImportance: 'dont_care',
  liveInSuperImportance: 'dont_care',
  dishwasherImportance: 'nice_to_have',
  poiRadiusMiles: 1,
  commuteDestination: '',
  commuteArriveByHour: 9,
  commuteArriveByMinute: 0,
};

export function loadFallbackPreferences(): Preferences {
  if (!hasStorage()) {
    return clone(defaultPreferences);
  }
  const saved = window.localStorage.getItem(preferencesStorageKey);
  if (!saved) {
    return clone(defaultPreferences);
  }
  try {
    return { ...defaultPreferences, ...(JSON.parse(saved) as Preferences) };
  } catch {
    return clone(defaultPreferences);
  }
}

export function persistFallbackPreferences(preferences: Preferences): void {
  if (!hasStorage()) {
    return;
  }
  window.localStorage.setItem(preferencesStorageKey, JSON.stringify(preferences));
}

export async function loadPreferences(): Promise<{ preferences: Preferences; source: DataSource }> {
  try {
    const response = await fetch('/api/preferences');
    if (!response.ok) {
      throw new Error('Failed to load preferences');
    }
    const payload = (await response.json()) as { data: Preferences };
    persistFallbackPreferences(payload.data);
    return { preferences: payload.data, source: 'api' };
  } catch {
    const preferences = loadFallbackPreferences();
    persistFallbackPreferences(preferences);
    return { preferences, source: 'demo' };
  }
}

export async function savePreferences(preferences: Preferences): Promise<{ preferences: Preferences; source: DataSource }> {
  try {
    const response = await fetch('/api/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(preferences),
    });
    if (!response.ok) {
      throw new Error('Failed to save preferences');
    }
    const payload = (await response.json()) as { data: Preferences };
    persistFallbackPreferences(payload.data);
    return { preferences: payload.data, source: 'api' };
  } catch {
    persistFallbackPreferences(preferences);
    return { preferences, source: 'demo' };
  }
}
