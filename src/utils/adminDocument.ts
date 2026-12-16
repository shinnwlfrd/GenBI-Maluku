import { CmsDocument, normalizeCmsDocument } from './adminManagement';

export function normalizeAdminDocument(input: Partial<CmsDocument>): CmsDocument {
  return normalizeCmsDocument({
    posts: [], programs: [], divisions: [], orgUnits: [], events: [], galleryAlbums: [], members: [],
    partners: [], auditLogs: [], stats: [], subscribers: [],
    masterData: { newsCategories: [], eventCategories: [], regionalTeams: [] },
    leadership: { activePeriod: '', archives: [] },
    scholarship: {
      id: 'unavailable', batchTitle: '', period: '', startsAt: '', endsAt: '', status: 'Archived',
      quotaInfo: '', officialPortalUrl: '', linkVerificationSource: '', announcementSummary: '',
      eligibleCampuses: [], requirements: [], requiredDocuments: [], stages: [], faqs: [],
    },
    ...input,
  });
}
