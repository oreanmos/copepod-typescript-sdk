// @imports
import type { QueryParams } from '../core/path.js';
// @imports
import type { UploadData } from './files.js';
// @top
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
