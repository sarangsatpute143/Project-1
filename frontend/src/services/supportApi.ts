import { DEMO_MODE, patch, post, request, toQueryString, type ApiError } from "./apiClient";

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
}

/**
 * Persists a customer contact message via POST /api/support/contact.
 */
export async function submitContactMessage(
  payload: ContactPayload,
): Promise<{ message: string }> {
  try {
    return await post<{ message: string }>("/support/contact", payload);
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    return { message: "Thank you! Your message has been received." };
  }
}

/**
 * Subscribes an email address to newsletter updates via POST /api/support/newsletter.
 */
export async function subscribeNewsletter(
  email: string,
): Promise<{ subscribed?: boolean; message: string }> {
  try {
    return await post("/support/newsletter", { email });
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    return { subscribed: true, message: "Thank you for subscribing!" };
  }
}

/**
 * Fetches paginated customer support inquiries for staff/admin review.
 */
export async function getAdminSupportMessages(
  params: Record<string, unknown> = {},
) {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Number(params.limit) || 10);
  const query = toQueryString({ ...params, page, limit });
  const data = await request<{
    messages?: unknown[];
    total?: number;
    page?: number;
    pages?: number;
    limit?: number;
  }>(`/support/admin/messages${query}`);

  const messages = Array.isArray(data.messages) ? data.messages : [];
  return {
    messages,
    total: data.total ?? messages.length,
    page: data.page ?? page,
    pages: data.pages ?? (Math.ceil((data.total ?? messages.length) / limit) || 1),
    limit: data.limit ?? limit,
  };
}

/**
 * Marks a customer support inquiry as "open" or "resolved".
 */
export async function updateSupportMessageStatus(
  id: string,
  status: "open" | "resolved",
) {
  return patch<{ message?: string; inquiry?: unknown }>(
    `/support/admin/messages/${encodeURIComponent(id)}`,
    { status },
  );
}

/**
 * Fetches paginated active newsletter subscribers for admin/support teams.
 */
export async function getNewsletterSubscribers(
  params: Record<string, unknown> = {},
) {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Number(params.limit) || 20);
  const query = toQueryString({ ...params, page, limit });
  const data = await request<{
    subscribers?: unknown[];
    total?: number;
    page?: number;
    pages?: number;
    limit?: number;
  }>(`/support/admin/subscribers${query}`);

  const subscribers = Array.isArray(data.subscribers) ? data.subscribers : [];
  return {
    subscribers,
    total: data.total ?? subscribers.length,
    page: data.page ?? page,
    pages:
      data.pages ?? (Math.ceil((data.total ?? subscribers.length) / limit) || 1),
    limit: data.limit ?? limit,
  };
}
