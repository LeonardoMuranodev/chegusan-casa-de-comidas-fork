import { api } from './api';

export interface LoginCredentials {
    email: string;
    password: string;
}

export const login = async (credentials: LoginCredentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
};

export const register = async (userData: any) => {
    const payload = {
        first_name: userData.name,
        last_name: userData.lastName,
        phone: userData.phone,
        email: userData.email,
        password: userData.password
    };
    const response = await api.post('/auth/register', payload);
    return response.data;
};
