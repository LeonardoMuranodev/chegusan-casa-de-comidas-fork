export interface BranchSchedule {
  id: string;
  branchId: string;
  dayOfWeek: number;
  openingTime: string;
  closingTime: string;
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
  createdAt: string;
  updatedAt: string;
  schedules?: BranchSchedule[];
}

export interface BranchesQuery {
  page?: number;
  limit?: number;
  isActive?: boolean;
  search?: string;
  deleted?: boolean;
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
  schedules: { dayOfWeek: number; openingTime: string; closingTime: string }[];
}
