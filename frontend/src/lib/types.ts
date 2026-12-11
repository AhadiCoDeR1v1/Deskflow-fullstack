export type Role = 'admin' | 'agent' | 'customer';
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  tenant: Tenant | null;
}

export interface UserRef {
  _id: string;
  name: string;
  email?: string;
  role?: Role;
}

export interface Ticket {
  _id: string;
  ticketNumber: number;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  assigneeId: UserRef | string | null;
  createdById: UserRef | string;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  _id: string;
  ticketId: string;
  authorId: UserRef | string;
  body: string;
  createdAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface Paginated<T> {
  data: T[];
  pagination: Pagination;
}

export interface TicketStats {
  counts: Record<TicketStatus, number>;
  total: number;
}

export interface TenantUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface Plan {
  id: string;
  name: string;
  priceMonthly: number;
  currency: string;
  description: string;
  features: string[];
  highlighted: boolean;
}

/** The backend's single error envelope: { error: { code, message, details? }, meta }. */
export interface ApiErrorBody {
  code: string;
  message: string;
  details?: { path: string; message: string }[];
}

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string; code?: string; fieldErrors?: Record<string, string> };
