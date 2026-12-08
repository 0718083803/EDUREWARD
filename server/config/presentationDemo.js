/**
 * Presentation-only demo policy.
 *
 * Demo mode is deliberately opt-in and must never activate in a production
 * process. The switcher only ever issues sessions for the seeded demo records
 * below, so ordinary accounts cannot inherit its permissions.
 */
export const PRESENTATION_DEMO_ADMIN_ID = 'adm_demo';
export const PRESENTATION_DEMO_LEARNER_ID = 'lrn_nyasha';
export const PRESENTATION_DEMO_SPONSOR_ID = 'spn_zimconnect_demo';

export function isPresentationDemoEnabled() {
  return process.env.EDUREWARD_PRESENTATION_DEMO === '1' && process.env.NODE_ENV !== 'production';
}

export function isDesignatedDemoAdmin(admin) {
  return Boolean(admin && admin.id === PRESENTATION_DEMO_ADMIN_ID);
}
