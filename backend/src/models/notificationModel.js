const pool = require("../config/db");

// ======================================================
// FILTER VALUES - EXACTLY FROM PAGE
// ======================================================

const MODULES = [
  "Sales",
  "Purchase",
  "Inventory",
  "Accounts",
  "Warranty",
  "Service",
  "Production",
  "Retailer",
  "Vendor",
  "System Alerts"
];

const CHANNELS = [
  "In-App",
  "Email",
  "SMS",
  "WhatsApp",
  "Push"
];

const READ_FILTERS = [
  "All",
  "Unread",
  "Read"
];

const STATUSES = [
  "Queued",
  "Sent",
  "Delivered",
  "Read",
  "Failed"
];

// ======================================================
// FILTER OPTIONS
// ======================================================

const getFilterOptionsModel = () => {
  return {
    modules: MODULES,
    channels: CHANNELS,
    read_filters: READ_FILTERS,
    statuses: STATUSES
  };
};

// ======================================================
// NOTIFICATIONS
// ======================================================

const getNotifications = async ({
  search,
  module,
  channel,
  read_status
}) => {

  let query = `
    SELECT
      id,
      module,
      channel,
      type,
      recipient,
      title,
      message,
      status,
      read_status,
      sent_at,
      delivered_at,
      created_at
    FROM notifications
    WHERE 1 = 1
  `;

  const values = [];
  let index = 1;

  if (search) {
    query += `
      AND (
        title ILIKE $${index}
        OR message ILIKE $${index}
        OR recipient ILIKE $${index}
      )
    `;

    values.push(`%${search}%`);
    index++;
  }

  if (module && module !== "All modules") {
    query += ` AND module = $${index}`;
    values.push(module);
    index++;
  }

  if (channel && channel !== "All channels") {
    query += ` AND channel = $${index}`;
    values.push(channel);
    index++;
  }

  if (read_status && read_status !== "All") {
    query += ` AND read_status = $${index}`;
    values.push(read_status);
    index++;
  }

  query += ` ORDER BY created_at DESC`;

  const result = await pool.query(query, values);

  return result.rows;
};

// ======================================================
// STATISTICS
// ======================================================

const getStatisticsModel = async () => {

  const result = await pool.query(`
    SELECT
      COUNT(*) AS total,

      COUNT(*) FILTER (
        WHERE read_status = 'Unread'
      ) AS unread,

      COUNT(*) FILTER (
        WHERE read_status = 'Read'
      ) AS read,

      0 AS scheduled,

      COUNT(*) FILTER (
        WHERE status = 'Delivered'
      ) AS delivered,

      COUNT(*) FILTER (
        WHERE status = 'Failed'
      ) AS failed

    FROM notifications
  `);

  return result.rows[0];
};

// ======================================================
// GET NOTIFICATION BY ID
// ======================================================

const getNotificationByIdModel = async (id) => {

  const result = await pool.query(
    `
    SELECT
      id,
      module,
      channel,
      type,
      recipient,
      title,
      message,
      status,
      read_status,
      sent_at,
      delivered_at,
      created_at
    FROM notifications
    WHERE id = $1
    `,
    [id]
  );

  return result.rows[0];
};

// ======================================================
// CREATE NOTIFICATION
// ======================================================

const createNotificationModel = async ({
  module,
  channel,
  type,
  recipient,
  title,
  message
}) => {

  const result = await pool.query(
    `
    INSERT INTO notifications
    (
      module,
      channel,
      type,
      recipient,
      title,
      message,
      status,
      read_status,
      sent_at
    )
    VALUES
    (
      $1,
      $2,
      $3,
      $4,
      $5,
      $6,
      'Sent',
      'Unread',
      CURRENT_TIMESTAMP
    )
    RETURNING *
    `,
    [
      module,
      channel,
      type,
      recipient,
      title,
      message
    ]
  );

  return result.rows[0];
};

// ======================================================
// MARK ALL READ
// ======================================================

const markAllReadModel = async () => {

  const result = await pool.query(`
    UPDATE notifications
    SET
      read_status = 'Read',
      status = CASE
        WHEN status = 'Delivered' THEN 'Read'
        ELSE status
      END
    WHERE read_status = 'Unread'
    RETURNING *
  `);

  return result.rows;
};

// ======================================================
// MARK ONE READ
// ======================================================

const markReadModel = async (id) => {

  const result = await pool.query(
    `
    UPDATE notifications
    SET
      read_status = 'Read',
      status = CASE
        WHEN status = 'Delivered' THEN 'Read'
        ELSE status
      END
    WHERE id = $1
    RETURNING *
    `,
    [id]
  );

  return result.rows[0];
};

// ======================================================
// DELETE NOTIFICATION
// ======================================================

const deleteNotificationModel = async (id) => {

  const result = await pool.query(
    `
    DELETE FROM notifications
    WHERE id = $1
    RETURNING id
    `,
    [id]
  );

  return result.rows[0];
};

// ======================================================
// TEMPLATES
// ======================================================

const getTemplatesModel = async (search) => {

  let query = `
    SELECT
      id,
      name,
      module,
      channel,
      subject,
      body,
      created_at,
      updated_at
    FROM notification_templates
    WHERE 1 = 1
  `;

  const values = [];

  if (search) {
    query += `
      AND (
        name ILIKE $1
        OR subject ILIKE $1
        OR body ILIKE $1
      )
    `;

    values.push(`%${search}%`);
  }

  query += ` ORDER BY created_at DESC`;

  const result = await pool.query(query, values);

  return result.rows;
};

// ======================================================
// CREATE TEMPLATE
// ======================================================

const createTemplateModel = async ({
  name,
  module,
  channel,
  subject,
  body
}) => {

  const result = await pool.query(
    `
    INSERT INTO notification_templates
    (
      name,
      module,
      channel,
      subject,
      body
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
    `,
    [
      name,
      module,
      channel,
      subject,
      body
    ]
  );

  return result.rows[0];
};

// ======================================================
// UPDATE TEMPLATE
// ======================================================

const updateTemplateModel = async (
  id,
  {
    name,
    module,
    channel,
    subject,
    body
  }
) => {

  const result = await pool.query(
    `
    UPDATE notification_templates
    SET
      name = $1,
      module = $2,
      channel = $3,
      subject = $4,
      body = $5,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $6
    RETURNING *
    `,
    [
      name,
      module,
      channel,
      subject,
      body,
      id
    ]
  );

  return result.rows[0];
};

// ======================================================
// DELETE TEMPLATE
// ======================================================

const deleteTemplateModel = async (id) => {

  const result = await pool.query(
    `
    DELETE FROM notification_templates
    WHERE id = $1
    RETURNING id
    `,
    [id]
  );

  return result.rows[0];
};

// ======================================================
// ANNOUNCEMENTS
// ======================================================

const getAnnouncementsModel = async () => {

  const result = await pool.query(`
    SELECT
      id,
      title,
      body,
      audience,
      status,
      publish_at,
      expire_at,
      created_at,
      updated_at
    FROM notification_announcements
    ORDER BY created_at DESC
  `);

  return result.rows;
};

// ======================================================
// CREATE ANNOUNCEMENT
// ======================================================

const createAnnouncementModel = async ({
  title,
  body,
  audience,
  status,
  publish_at,
  expire_at
}) => {

  const result = await pool.query(
    `
    INSERT INTO notification_announcements
    (
      title,
      body,
      audience,
      status,
      publish_at,
      expire_at
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
    `,
    [
      title,
      body,
      audience,
      status,
      publish_at || null,
      expire_at || null
    ]
  );

  return result.rows[0];
};

// ======================================================
// DELETE ANNOUNCEMENT
// ======================================================

const deleteAnnouncementModel = async (id) => {

  const result = await pool.query(
    `
    DELETE FROM notification_announcements
    WHERE id = $1
    RETURNING id
    `,
    [id]
  );

  return result.rows[0];
};

// ======================================================
// SCHEDULES
// ======================================================

const getSchedulesModel = async () => {

  const result = await pool.query(`
    SELECT
      s.id,
      s.name,
      s.template_id,
      t.name AS template,
      s.channel,
      s.recipients,
      s.repeat,
      s.run_at,
      s.active,
      s.created_at,
      s.updated_at
    FROM notification_schedules s
    LEFT JOIN notification_templates t
      ON t.id = s.template_id
    ORDER BY s.run_at DESC
  `);

  return result.rows;
};

// ======================================================
// CREATE SCHEDULE
// ======================================================

const createScheduleModel = async ({
  name,
  template_id,
  channel,
  recipients,
  repeat,
  run_at,
  active
}) => {

  const result = await pool.query(
    `
    INSERT INTO notification_schedules
    (
      name,
      template_id,
      channel,
      recipients,
      repeat,
      run_at,
      active
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
    `,
    [
      name,
      template_id,
      channel,
      recipients,
      repeat,
      run_at,
      active
    ]
  );

  return result.rows[0];
};

// ======================================================
// HISTORY
// ======================================================

const getHistoryModel = async ({
  search,
  module,
  channel,
  status,
  from,
  to
}) => {

  let query = `
    SELECT
      recipient,
      module,
      channel,
      type,
      title,
      status,
      sent_at,
      delivered_at,
      read_status
    FROM notifications
    WHERE 1 = 1
  `;

  const values = [];
  let index = 1;

  if (search) {

    query += `
      AND (
        recipient ILIKE $${index}
        OR title ILIKE $${index}
        OR message ILIKE $${index}
      )
    `;

    values.push(`%${search}%`);
    index++;
  }

  if (module && module !== "All modules") {
    query += ` AND module = $${index}`;
    values.push(module);
    index++;
  }

  if (channel && channel !== "All channels") {
    query += ` AND channel = $${index}`;
    values.push(channel);
    index++;
  }

  if (status && status !== "All statuses") {
    query += ` AND status = $${index}`;
    values.push(status);
    index++;
  }

  if (from) {
    query += ` AND created_at::date >= $${index}`;
    values.push(from);
    index++;
  }

  if (to) {
    query += ` AND created_at::date <= $${index}`;
    values.push(to);
    index++;
  }

  query += ` ORDER BY sent_at DESC NULLS LAST`;

  const result = await pool.query(query, values);

  return result.rows;
};

// ======================================================

module.exports = {
  getFilterOptionsModel,
  getNotifications,
  getStatisticsModel,
  getNotificationByIdModel,
  createNotificationModel,
  markAllReadModel,
  markReadModel,
  deleteNotificationModel,

  getTemplatesModel,
  createTemplateModel,
  updateTemplateModel,
  deleteTemplateModel,

  getAnnouncementsModel,
  createAnnouncementModel,
  deleteAnnouncementModel,

  getSchedulesModel,
  createScheduleModel,

  getHistoryModel
};