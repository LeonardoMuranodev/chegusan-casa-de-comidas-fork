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
}

export const getAddresses = async (): Promise<Address[]> => {
  const { data } = await api.get("/addresses");
  return data;
};

export const createAddress = async (address: CreateAddressInput): Promise<Address> => {
  const { data } = await api.post("/addresses", address);
  return data;
};

export const updateAddress = async (id: string, address: CreateAddressInput): Promise<Address> => {
  const { data } = await api.put(`/addresses/${id}`, address);
  return data;
};

export const deleteAddress = async (id: string): Promise<void> => {
  await api.delete(`/addresses/${id}`);
};

export const setMainAddress = async (id: string): Promise<Address> => {
  const { data } = await api.patch(`/addresses/${id}/main`);
  return data;
};
