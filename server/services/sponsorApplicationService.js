import { AppError, nowIso, sha256, uid } from '../utils.js';

const INTERESTS = [
  'MATHEMATICS',
  'COMBINED_SCIENCE',
  'GEOGRAPHY',
  'SCHOOLS',
  'DATA_REWARDS',
  'FULL_CAMPAIGN',
];

const STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'];

export function createSponsorApplicationService(db) {
  const referenceFor = () =>
    `APP-${Date.now().toString(36).toUpperCase()}-${uid('r').replace('r_', '').slice(0, 5).toUpperCase()}`;

  const publicApplication = (row) => ({
    id: row.id,
    reference: row.reference,
    organisationName: row.organisation_name,
    organisationType: row.organisation_type,
    industry: row.industry,
    contactName: row.contact_name,
    officialEmail: row.official_email,
    phone: row.phone,
    website: row.website,
    interests: JSON.parse(row.interests_json || '[]'),
    fundingCapacityCents: row.funding_capacity_cents,
    message: row.message,
    status: row.status,
    reviewNote: row.review_note,
    reviewedAt: row.reviewed_at,
    sponsorId: row.sponsor_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });

  const audit = ({ adminId, action, targetType, targetId, details = null }) => {
    db.prepare(
      `INSERT INTO admin_audit_log (id, actor_id, action, target_type, target_id, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(uid('audit'), adminId, action, targetType, targetId, details, nowIso());
  };

  const submit = (input = {}) => {
    const organisationName = String(input.organisationName || '').trim();
    const organisationType = String(input.organisationType || '').trim();
    const industry = String(input.industry || '').trim();
    const contactName = String(input.contactName || '').trim();
    const email = String(input.officialEmail || '').trim().toLowerCase();
    const phone = String(input.phone || '').trim();
    const website = String(input.website || '').trim();
    const message = String(input.message || '').trim();
    const interests = Array.isArray(input.interests) ? input.interests : [];
    if (organisationName.length < 2 || organisationName.length > 140) {
      throw new AppError(400, 'INVALID_ORGANISATION', 'Enter the organisation name (2–140 characters).');
    }
    if (!organisationType) throw new AppError(400, 'INVALID_ORGANISATION_TYPE', 'Choose an organisation type.');
    if (contactName.length < 2) throw new AppError(400, 'INVALID_CONTACT', 'Enter the contact person’s name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new AppError(400, 'INVALID_EMAIL', 'Enter a valid official email address.');
    }
    if (phone.replace(/\D/g, '').length < 9) {
      throw new AppError(400, 'INVALID_PHONE', 'Enter a valid phone number.');
    }
    if (interests.length === 0 || interests.some((item) => !INTERESTS.includes(item))) {
      throw new AppError(400, 'INVALID_INTERESTS', 'Select at least one valid sponsorship interest.');
    }
    const capacity = input.fundingCapacityCents === null || input.fundingCapacityCents === undefined || input.fundingCapacityCents === ''
      ? null
      : Number(input.fundingCapacityCents);
    if (capacity !== null && (!Number.isInteger(capacity) || capacity < 0)) {
      throw new AppError(400, 'INVALID_CAPACITY', 'Funding capacity must be a positive amount or left blank.');
    }
    const reference = referenceFor();
    const id = uid('app');
    const now = nowIso();
    db.prepare(
      `INSERT INTO sponsor_applications
        (id, reference, organisation_name, organisation_type, industry, contact_name, official_email,
         phone, website, interests_json, funding_capacity_cents, message, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SUBMITTED', ?, ?)`,
    ).run(
      id,
      reference,
      organisationName,
      organisationType,
      industry || null,
      contactName,
      email,
      phone,
      website || null,
      JSON.stringify([...new Set(interests)]),
      capacity,
      message || null,
      now,
      now,
    );
    return { application: publicApplication(db.prepare('SELECT * FROM sponsor_applications WHERE id = ?').get(id)) };
  };

  const statusLookup = ({ reference, email }) => {
    const row = db
      .prepare('SELECT * FROM sponsor_applications WHERE reference = ? AND lower(official_email) = ?')
      .get(String(reference || '').trim().toUpperCase(), String(email || '').trim().toLowerCase());
    if (!row) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'No application matches that reference and email.');
    return {
      application: publicApplication(row),
      note:
        row.status === 'APPROVED'
          ? 'Approved. The administrator will provide the sponsor access code separately in this prototype.'
          : 'Application status is shown above. No organisation is verified until the administrator approves it.',
    };
  };

  const list = (status = null) => {
    const rows = status
      ? db.prepare('SELECT * FROM sponsor_applications WHERE status = ? ORDER BY created_at DESC').all(status)
      : db.prepare('SELECT * FROM sponsor_applications ORDER BY created_at DESC').all();
    return rows.map(publicApplication);
  };

  const get = (id) => {
    const row = db.prepare('SELECT * FROM sponsor_applications WHERE id = ?').get(id);
    if (!row) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Sponsor application not found.');
    return row;
  };

  const review = ({ id, status, note = null, adminId }) => {
    if (!STATUSES.includes(status)) {
      throw new AppError(400, 'INVALID_APPLICATION_STATUS', 'Invalid application status.');
    }
    const row = get(id);
    if (row.status === 'APPROVED' && status !== 'APPROVED') {
      throw new AppError(409, 'ALREADY_APPROVED', 'An approved application cannot be moved back.');
    }
    if (status === 'APPROVED') {
      if (row.sponsor_id) {
        const existing = db.prepare('SELECT * FROM sponsors WHERE id = ?').get(row.sponsor_id);
        return {
          application: publicApplication(db.prepare('SELECT * FROM sponsor_applications WHERE id = ?').get(id)),
          sponsor: existing,
          accessCode: null,
          note: 'This application is already linked to an approved sponsor.',
        };
      }
      const accessCode = `spn_${uid('code').replace('code_', '').slice(0, 12)}`;
      const sponsorId = `spn_app_${uid('s').replace('s_', '').slice(0, 10)}`;
      const now = nowIso();
      db.prepare(
        `INSERT INTO sponsors
          (id, name, contact_email, is_demo, created_at, organization_type, industry, contact_person,
           phone, website, access_code_hash, status, application_id, approved_at)
         VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, 'APPROVED', ?, ?)`,
      ).run(
        sponsorId,
        row.organisation_name,
        row.official_email,
        now,
        row.organisation_type,
        row.industry,
        row.contact_name,
        row.phone,
        row.website,
        sha256(accessCode),
        row.id,
        now,
      );
      db.prepare(
        `UPDATE sponsor_applications
         SET status = 'APPROVED', review_note = ?, reviewed_by = ?, reviewed_at = ?, sponsor_id = ?, updated_at = ?
         WHERE id = ?`,
      ).run(note, adminId, now, sponsorId, now, id);
      audit({ adminId, action: 'SPONSOR_APPLICATION_APPROVED', targetType: 'sponsor_application', targetId: id, details: JSON.stringify({ sponsorId }) });
      return {
        application: publicApplication(get(id)),
        sponsor: db.prepare('SELECT * FROM sponsors WHERE id = ?').get(sponsorId),
        accessCode,
        note: 'Sponsor approved. Store the access code securely; it is shown only in this response.',
      };
    }

    const now = nowIso();
    db.prepare(
      'UPDATE sponsor_applications SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ? WHERE id = ?',
    ).run(status, note, adminId, now, now, id);
    audit({
      adminId,
      action: `SPONSOR_APPLICATION_${status}`,
      targetType: 'sponsor_application',
      targetId: id,
      details: note ? String(note).slice(0, 500) : null,
    });
    return { application: publicApplication(get(id)), sponsor: null, accessCode: null };
  };

  return {
    submit,
    statusLookup,
    list,
    get,
    review,
    audit,
    INTERESTS,
    STATUSES,
  };
}
