// @append
/** A report with empty details and no optional fields. */
export function contentReport(subjectRef: string, category: ReportCategory, reporterIpHash: string): ContentReportRequest {
  return { subject_ref: subjectRef, category, details: '', reporter_ip_hash: reporterIpHash };
}
