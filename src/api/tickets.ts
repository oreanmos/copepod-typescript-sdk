// Generated from copepod-rust-sdk src/api/tickets.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/tickets.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import type { JsonValue } from '../core/json.js';
import { pageOf } from '../core/list.js';
import { seg, validateSegment } from '../core/path.js';
import type { QueryParams } from '../core/path.js';
import type { UploadData } from './files.js';
import type { ItemsResponse, ListResult, SupportTicketDetail, Ticket, TicketAttachment, TicketComment, TicketListQuery, TicketStats } from '../models/index.js';

// Support tickets name people `created_by`, `assigned_to` and `author_id`, and a comment's text `body`; the Rust SDK's names are filled in.
function supportTicket(raw: Ticket & { created_by?: string; assigned_to?: string | null }): Ticket {
  return { ...raw, user_id: raw.user_id ?? raw.created_by, assigned_to_id: raw.assigned_to_id ?? raw.assigned_to };
}
function supportComment(raw: TicketComment & { author_id?: string; body?: string }): TicketComment {
  return { ...raw, user_id: raw.user_id ?? raw.author_id, content: raw.content ?? raw.body };
}
function supportPath(orgId: string, ticketId?: string): string {
  const all = `api/platform/orgs/${seg('org_id', orgId)}/support/tickets`;
  return ticketId === undefined ? all : `${all}/${seg('ticket_id', ticketId)}`;
}
function ticketQuery(q: TicketListQuery): QueryParams {
  return [
    ['page', q.page],
    ['per_page', q.per_page],
    ['app_id', q.app_id],
    ['org_id', q.org_id],
    ['user_id', q.user_id],
    ['status', q.status],
    ['priority', q.priority],
    ['category', q.category],
    ['search', q.search],
    ['assigned_to_id', q.assigned_to_id],
    ['start_date', q.start_date],
    ['end_date', q.end_date],
  ];
}

export class TicketsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Create a ticket in an app.
   */
  async createTicket(orgId: string, appId: string, body: object): Promise<Ticket> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets`;
    return this.c.post(path, body);
  }

  /**
   * List tickets in an app.
   */
  async listAppTickets(orgId: string, appId: string): Promise<ListResult<Ticket>> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets`;
    return pageOf(await this.c.get(path));
  }

  /**
   * List tickets in an app with filters.
   */
  async listAppTicketsFiltered(orgId: string, appId: string, query: TicketListQuery): Promise<ListResult<Ticket>> {
    return this.c.json({ method: 'GET', path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets`, query: ticketQuery(query) });
  }

  /**
   * Get a specific ticket in an app.
   */
  async getAppTicket(orgId: string, appId: string, ticketId: string): Promise<Ticket> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets/${seg('ticket_id', ticketId)}`;
    return this.c.get(path);
  }

  /**
   * Close a ticket in an app.
   */
  async closeTicket(orgId: string, appId: string, ticketId: string): Promise<Ticket> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets/${seg('ticket_id', ticketId)}/close`;
    return this.c.post(path, {  });
  }

  /**
   * Reopen a ticket in an app.
   */
  async reopenTicket(orgId: string, appId: string, ticketId: string): Promise<Ticket> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets/${seg('ticket_id', ticketId)}/reopen`;
    return this.c.post(path, {  });
  }

  /**
   * Add a comment to a ticket.
   */
  async addComment(orgId: string, appId: string, ticketId: string, body: object): Promise<TicketComment> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets/${seg('ticket_id', ticketId)}/comments`;
    return this.c.post(path, body);
  }

  /**
   * List comments on a ticket.
   */
  async listComments(orgId: string, appId: string, ticketId: string): Promise<ItemsResponse<TicketComment>> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets/${seg('ticket_id', ticketId)}/comments`;
    return this.c.get(path);
  }

  /**
   * Upload an attachment to a ticket.
   */
  async uploadAttachment(orgId: string, appId: string, ticketId: string, data: UploadData, filename: string, contentType: string): Promise<TicketAttachment> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets/${seg('ticket_id', ticketId)}/attachments`;
    // eslint-disable-next-line no-control-regex
    if (/["\\\u0000-\u001f\u007f]/.test(filename)) {
      throw CopepodError.invalidArgument('filename must not contain quotes, backslashes or control characters');
    }
    return this.c.json({
      method: 'POST',
      path,
      body: data as BodyInit,
      contentType,
      headers: { 'Content-Disposition': `attachment; filename="${filename}"` },
      auth: 'bearer',
    });
  }

  /**
   * Download a ticket attachment.
   */
  async downloadAttachment(orgId: string, appId: string, ticketId: string, attachmentId: string): Promise<Uint8Array> {
    return this.c.bytes({
      method: 'GET',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets/${seg('ticket_id', ticketId)}/attachments/${seg('attachment_id', attachmentId)}`,
    });
  }

  /**
   * List all tickets (admin).
   */
  async listTickets(): Promise<ListResult<Ticket>> {
    return pageOf(await this.c.get('api/platform/tickets'));
  }

  /**
   * List all tickets (admin) with filters.
   */
  async listTicketsFiltered(query: TicketListQuery): Promise<ListResult<Ticket>> {
    return this.c.json({ method: 'GET', path: 'api/platform/tickets', query: ticketQuery(query) });
  }

  /**
   * Get a ticket (admin).
   */
  async getTicket(ticketId: string): Promise<Ticket> {
    return this.c.get(`api/platform/tickets/${seg('ticket_id', ticketId)}`);
  }

  /**
   * Update a ticket (admin).
   */
  async updateTicket(ticketId: string, body: object): Promise<Ticket> {
    return this.c.patch(`api/platform/tickets/${seg('ticket_id', ticketId)}`, body);
  }

  /**
   * Get ticket statistics (admin).
   */
  async getTicketStats(): Promise<TicketStats> {
    return this.c.get('api/platform/tickets/stats');
  }

  /**
   * List comments on a ticket (admin).
   */
  async listTicketCommentsAdmin(ticketId: string): Promise<ItemsResponse<TicketComment>> {
    return this.c.get(`api/platform/tickets/${seg('ticket_id', ticketId)}/comments`);
  }

  /**
   * Add a comment to a ticket (admin).
   */
  async addTicketCommentAdmin(ticketId: string, body: object): Promise<TicketComment> {
    return this.c.post(`api/platform/tickets/${seg('ticket_id', ticketId)}/comments`, body);
  }

  /**
   * List support tickets for an organization.
   */
  async listSupportTickets(orgId: string): Promise<ListResult<Ticket>> {
    const page = pageOf<Ticket>(await this.c.get(supportPath(orgId)));
    return { ...page, items: page.items.map(supportTicket) };
  }

  /**
   * Create a support ticket for an organization.
   */
  async createSupportTicket(orgId: string, body: object): Promise<Ticket> {
    return supportTicket(await this.c.post<Ticket>(supportPath(orgId), body));
  }

  /**
   * Get a support ticket by ID. `Self::get_support_ticket_with_comments` keeps the comments.
   */
  async getSupportTicket(orgId: string, ticketId: string): Promise<Ticket> {
    return (await this.getSupportTicketWithComments(orgId, ticketId)).ticket;
  }

  /**
   * Get a support ticket and its comments.
   */
  async getSupportTicketWithComments(orgId: string, ticketId: string): Promise<SupportTicketDetail> {
    const raw = await this.c.get<SupportTicketDetail>(supportPath(orgId, ticketId));
    return { ticket: supportTicket(raw.ticket), comments: (raw.comments ?? []).map(supportComment) };
  }

  /**
   * Update a support ticket.
   */
  async updateSupportTicket(orgId: string, ticketId: string, body: object): Promise<Ticket> {
    return supportTicket(await this.c.patch<Ticket>(supportPath(orgId, ticketId), body));
  }

  /**
   * Add a comment to a support ticket.
   */
  /** Add a comment to a support ticket; the body is `{ body }`. */
  async addSupportComment(orgId: string, ticketId: string, body: object): Promise<TicketComment> {
    return supportComment(await this.c.post<TicketComment>(`${supportPath(orgId, ticketId)}/comment`, body));
  }

  /**
   * Assign a support ticket to a user.
   */
  async assignSupportTicket(orgId: string, ticketId: string, userId: string): Promise<JsonValue> {
    validateSegment('user_id', userId);
    const body = { user_id: userId };
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/support/tickets/${seg('ticket_id', ticketId)}/assign`, body);
  }

  /**
   * Close a support ticket.
   */
  async closeSupportTicket(orgId: string, ticketId: string): Promise<JsonValue> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/support/tickets/${seg('ticket_id', ticketId)}/close`, {  });
  }
}
