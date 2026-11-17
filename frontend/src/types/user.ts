export interface Role {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  roleId: string;
  branchId: string | null;
  isActive: boolean;
  address: string | null;
  street?: string | null;
  number?: string | null;
  city?: string | null;
  postalCode?: string | null;
  apartment?: string | null;
  instructions?: string | null;
  birth_date: string | null;
  bio: string | null;
  avatar_url: string | null;
  createdAt: string;
  updatedAt: string;
  role: Role;
  branch?: { id: string; name: string } | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  pagination: Pagination;
}

export interface AdminUsersQuery {
  page?: number;
  limit?: number;
  roleId?: string;
  branchId?: string;
  isActive?: boolean;
  search?: string;
}
