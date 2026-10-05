import { reverseGeocode as reverseGeocodeUtil, searchAddress as searchAddressUtil } from '../utils/geocode';

export const searchAddress = (query: string, limit = 5) => searchAddressUtil(query, limit);

export const reverseGeocode = (latitude: number, longitude: number) => reverseGeocodeUtil(latitude, longitude);
