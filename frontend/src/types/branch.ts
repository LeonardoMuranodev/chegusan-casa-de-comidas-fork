export interface BranchSchedule {
  id: string;
  branchId: string;
  dayOfWeek: number;
  openingTime: string;
  closingTime: string;
}

export interface BranchRegionalAdmin {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  isActive: boolean;
}

export interface Branch {
  id: string;
  name: string;
  street: string;
  number: string;
  city: string;
  postalCode: string;
  phone: string;
  imageUrl: string;
  latitude: number | null;
  longitude: number | null;
  isActive: boolean;
  regionalAdminId: string | null;
  regionalAdmin?: BranchRegionalAdmin | null;
  createdAt: string;
  updatedAt: string;
  schedules?: BranchSchedule[];
}

export interface BranchesQuery {
  page?: number;
  limit?: number;
  isActive?: boolean;
  withoutRegionalAdmin?: boolean;
  search?: string;
}

export interface BranchPayload {
  name: string;
  street: string;
  number: string;
  city: string;
  postalCode?: string;
  phone: string;
  imageUrl: string;
  isActive?: boolean;
  regionalAdminId?: string | null;
  schedules: { dayOfWeek: number; openingTime: string; closingTime: string }[];
}
