// @imports
import { pageOf } from '../core/list.js';
import type { QueryParams } from '../core/path.js';
// @imports
import type { UploadData } from './files.js';
// @top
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
// @method listAppTicketsFiltered
  async listAppTicketsFiltered(orgId: string, appId: string, query: TicketListQuery): Promise<ListResult<Ticket>> {
    return this.c.json({ method: 'GET', path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets`, query: ticketQuery(query) });
  }
// @method uploadAttachment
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
// @method downloadAttachment
  async downloadAttachment(orgId: string, appId: string, ticketId: string, attachmentId: string): Promise<Uint8Array> {
    return this.c.bytes({
      method: 'GET',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/tickets/${seg('ticket_id', ticketId)}/attachments/${seg('attachment_id', attachmentId)}`,
    });
  }
// @method listTicketsFiltered
  async listTicketsFiltered(query: TicketListQuery): Promise<ListResult<Ticket>> {
    return this.c.json({ method: 'GET', path: 'api/platform/tickets', query: ticketQuery(query) });
  }
// @method listSupportTickets
  async listSupportTickets(orgId: string): Promise<ListResult<Ticket>> {
    const page = pageOf<Ticket>(await this.c.get(supportPath(orgId)));
    return { ...page, items: page.items.map(supportTicket) };
  }
// @method createSupportTicket
  async createSupportTicket(orgId: string, body: object): Promise<Ticket> {
    return supportTicket(await this.c.post<Ticket>(supportPath(orgId), body));
  }
// @method getSupportTicket
  async getSupportTicket(orgId: string, ticketId: string): Promise<Ticket> {
    return (await this.getSupportTicketWithComments(orgId, ticketId)).ticket;
  }
// @method getSupportTicketWithComments
  async getSupportTicketWithComments(orgId: string, ticketId: string): Promise<SupportTicketDetail> {
    const raw = await this.c.get<SupportTicketDetail>(supportPath(orgId, ticketId));
    return { ticket: supportTicket(raw.ticket), comments: (raw.comments ?? []).map(supportComment) };
  }
// @method updateSupportTicket
  async updateSupportTicket(orgId: string, ticketId: string, body: object): Promise<Ticket> {
    return supportTicket(await this.c.patch<Ticket>(supportPath(orgId, ticketId), body));
  }
// @method addSupportComment
  /** Add a comment to a support ticket; the body is `{ body }`. */
  async addSupportComment(orgId: string, ticketId: string, body: object): Promise<TicketComment> {
    return supportComment(await this.c.post<TicketComment>(`${supportPath(orgId, ticketId)}/comment`, body));
  }
