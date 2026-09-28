export interface Category {
  id: string;
  name: string;
  imageUrl: string | null;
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
}

export interface CategoryPayload {
  name: string;
  imageUrl?: string | null;
  isActive?: boolean;
}
