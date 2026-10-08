import { api } from "./api";

export interface Address {
  id: string;
  userId: string;
  street: string;
  number: string;
  city: string;
  postalCode: string;
  apartment?: string;
  instructions?: string;
  latitude?: number | null;
  longitude?: number | null;
  isMain: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAddressInput {
  street: string;
  number: string;
  city: string;
  postalCode: string;
  apartment?: string;
  instructions?: string;
  latitude?: number | null;
  longitude?: number | null;
}

export const getAddresses = async (userId?: string): Promise<Address[]> => {
  const endpoint = userId ? `/admin/users/${userId}/addresses` : "/addresses";
  const { data } = await api.get(endpoint);
  return data;
};

export const createAddress = async (address: CreateAddressInput, userId?: string): Promise<Address> => {
  const endpoint = userId ? `/admin/users/${userId}/addresses` : "/addresses";
  const { data } = await api.post(endpoint, address);
  return data;
};

export const updateAddress = async (id: string, address: CreateAddressInput): Promise<Address> => {
  const { data } = await api.put(`/addresses/${id}`, address);
  return data;
};

export const deleteAddress = async (id: string, userId?: string): Promise<void> => {
  const endpoint = userId ? `/admin/users/${userId}/addresses/${id}` : `/addresses/${id}`;
  await api.delete(endpoint);
};

export const setMainAddress = async (id: string, userId?: string): Promise<Address> => {
  const endpoint = userId ? `/admin/users/${userId}/addresses/${id}/main` : `/addresses/${id}/main`;
  const { data } = await api.patch(endpoint);
  return data;
};
