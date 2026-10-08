export interface Category {
  id: string;
  name: string;
  imageUrl: string;
  isActive: boolean;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoriesQuery {
  page?: number;
  limit?: number;
  isActive?: boolean;
  search?: string;
  deleted?: boolean;
}

export interface CategoryPayload {
  name: string;
  imageUrl: string;
  isActive?: boolean;
}
