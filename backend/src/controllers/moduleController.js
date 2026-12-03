const pool = require('../config/db');

exports.enableModule = async (req, res) => {

  try {

    const { module_code } = req.params;

    const result = await pool.query(
      `
      UPDATE addon_modules

      SET
        status = 'Enabled',
        enabled_at = CURRENT_TIMESTAMP,
        disabled_at = NULL,
        updated_at = CURRENT_TIMESTAMP

      WHERE module_code = $1

      RETURNING *
      `,
      [module_code]
    );

    if (result.rows.length === 0) {

      return res.status(404).json({
        message: 'Module not found'
      });

    }

    res.json({
      message: 'Module enabled successfully',
      module: result.rows[0]
    });

  } catch (err) {

    console.error(
      'Enable module error:',
      err
    );

    res.status(500).json({
      message: 'Server error',
      error: err.message
    });

  }
};

exports.disableModule = async (req, res) => {

  try {

    const { module_code } = req.params;

    const result = await pool.query(
      `
      UPDATE addon_modules

      SET
        status = 'Disabled',
        disabled_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP

      WHERE module_code = $1

      RETURNING *
      `,
      [module_code]
    );

    if (result.rows.length === 0) {

      return res.status(404).json({
        message: 'Module not found'
      });

    }

    res.json({
      message: 'Module disabled successfully',
      module: result.rows[0]
    });

  } catch (err) {

    console.error(
      'Disable module error:',
      err
    );

    res.status(500).json({
      message: 'Server error',
      error: err.message
    });

  }
};


exports.getModules = async (req, res) => {

  try {

    const result = await pool.query(
      `
      SELECT
        am.id,
        am.module_code,
        am.module_name,
        am.status,
        am.enabled_at,
        am.disabled_at,
        a.addon_name,
        a.version

      FROM addon_modules am

      INNER JOIN addons a
        ON a.id = am.addon_id

      ORDER BY am.id DESC
      `
    );

    res.json(result.rows);

  } catch (err) {

    console.error(
      'Get modules error:',
      err
    );

    res.status(500).json({
      message: 'Server error',
      error: err.message
    });

  }
};