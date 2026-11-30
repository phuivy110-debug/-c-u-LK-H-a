import { ExternalAccountClient } from 'google-auth-library';
import { getVercelOidcToken } from '@vercel/oidc';

export type Ga4DailyReport = {
  activeUsers: number;
  sessions: number;
  screenPageViews: number;
  eventCount: number;
  totalRevenue: number;
};

function env(name: string): string {
  return String(process.env[name] || '').trim();
}

function getAuthClient() {
  const projectNumber = env('GCP_PROJECT_NUMBER');
  const poolId = env('GCP_WORKLOAD_IDENTITY_POOL_ID');
  const providerId = env('GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID');
  const serviceAccount = env('GCP_SERVICE_ACCOUNT_EMAIL');
  if (!projectNumber || !poolId || !providerId || !serviceAccount) return null;

  return ExternalAccountClient.fromJSON({
    type: 'external_account',
    audience: `//iam.googleapis.com/projects/${projectNumber}/locations/global/workloadIdentityPools/${poolId}/providers/${providerId}`,
    subject_token_type: 'urn:ietf:params:oauth:token-type:jwt',
    // The default cloud-platform scope is not sufficient for the Analytics
    // Data API. Request the read-only Analytics scope when impersonating the
    // service account.
    scopes: ['https://www.googleapis.com/auth/analytics.readonly'],
    token_url: 'https://sts.googleapis.com/v1/token',
    service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${serviceAccount}:generateAccessToken`,
    subject_token_supplier: {
      // Cron invocations do not always have a request-scoped OIDC token. Pin
      // the token lookup to this project/team so the helper can refresh/read
      // the Vercel OIDC token from the function environment reliably.
      getSubjectToken: async () => getVercelOidcToken({
        project: env('VERCEL_PROJECT_ID') || 'prj_9621IlFC3wb5UctrtAE58tZAKjum',
        team: env('VERCEL_TEAM_SLUG') || 'phuivy110-5354s-projects',
        expirationBufferMs: 5 * 60 * 1000,
      }),
    },
  });
}

export async function getGa4DailyReport(dateKey: string): Promise<Ga4DailyReport | null> {
  const propertyId = env('GA4_PROPERTY_ID');
  const authClient = getAuthClient();
  if (!propertyId) throw new Error('GA4_PROPERTY_ID chưa được cấu hình trên Production.');
  if (!authClient) throw new Error('Thiếu biến môi trường WIF cho GA4 trên Production.');

  const response = await authClient.request<{
    rows?: Array<{ metricValues?: Array<{ value?: string }> }>;
  }>({
    url: `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`,
    method: 'POST',
    data: {
      dateRanges: [{ startDate: dateKey, endDate: dateKey }],
      metrics: [
        { name: 'activeUsers' },
        { name: 'sessions' },
        { name: 'screenPageViews' },
        { name: 'eventCount' },
        { name: 'totalRevenue' },
      ],
    },
  });

  const values = response.data.rows?.[0]?.metricValues?.map((item) => Number(item.value || 0)) || [];
  return {
    activeUsers: values[0] || 0,
    sessions: values[1] || 0,
    screenPageViews: values[2] || 0,
    eventCount: values[3] || 0,
    totalRevenue: values[4] || 0,
  };
}

