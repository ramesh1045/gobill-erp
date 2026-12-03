const pool = require('../config/db');


// =====================================================
// FLAT PERCENTAGE
// =====================================================

async function calculateFlatPercentage(
  dealerId,
  saleId,
  amount,
  rule
) {

  const gross =
    amount * (Number(rule.percentage) / 100);

  const tds =
    gross * (Number(rule.tds_percentage) / 100);

  const net =
    gross - tds;

  const result = await pool.query(
    `
    INSERT INTO dealer_commissions
    (
      dealer_id,
      sale_id,
      commission_rule_id,
      commission_type,
      base_amount,
      gross_commission,
      tds_percentage,
      tds_amount,
      net_commission,
      status
    )
    VALUES
    (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10
    )
    RETURNING *
    `,
    [
      dealerId,
      saleId,
      rule.id,
      'FLAT_PERCENTAGE',
      amount,
      gross,
      rule.tds_percentage,
      tds,
      net,
      'Pending'
    ]
  );

  return result.rows[0];
}


// =====================================================
// SLAB PERCENTAGE
// =====================================================

async function calculateSlabPercentage(
  dealerId,
  saleId,
  amount,
  rule
) {

  const gross =
    amount * (Number(rule.percentage) / 100);

  const tds =
    gross * (Number(rule.tds_percentage) / 100);

  const net =
    gross - tds;

  const result = await pool.query(
    `
    INSERT INTO dealer_commissions
    (
      dealer_id,
      sale_id,
      commission_rule_id,
      commission_type,
      base_amount,
      gross_commission,
      tds_percentage,
      tds_amount,
      net_commission,
      status
    )
    VALUES
    (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10
    )
    RETURNING *
    `,
    [
      dealerId,
      saleId,
      rule.id,
      'SLAB_PERCENTAGE',
      amount,
      gross,
      rule.tds_percentage,
      tds,
      net,
      'Pending'
    ]
  );

  return result.rows[0];
}


// =====================================================
// TARGET BASED
// =====================================================

async function calculateTargetBonus(
  dealerId,
  amount,
  targetRule
) {

  const target =
    Number(targetRule.target_amount);

  const bonus =
    amount >= target
      ? Number(targetRule.target_bonus)
      : 0;

  const tds =
    bonus *
    (Number(targetRule.tds_percentage) / 100);

  const net =
    bonus - tds;

  const result = await pool.query(
    `
    INSERT INTO dealer_commissions
    (
      dealer_id,
      commission_rule_id,
      commission_type,
      base_amount,
      gross_commission,
      tds_percentage,
      tds_amount,
      net_commission,
      status
    )
    VALUES
    (
      $1,$2,$3,$4,$5,$6,$7,$8,$9
    )
    RETURNING *
    `,
    [
      dealerId,
      targetRule.id,
      'TARGET_BASED',
      amount,
      bonus,
      targetRule.tds_percentage,
      tds,
      net,
      'Pending'
    ]
  );

  return result.rows[0];
}


// =====================================================
// MAIN DEALER COMMISSION ENGINE
// =====================================================

async function calculateDealerCommission(
  dealerId,
  saleId,
  amount,
  type = 'FLAT_PERCENTAGE'
) {

  const numericAmount = Number(amount);

  if (
    !dealerId ||
    !numericAmount ||
    numericAmount <= 0
  ) {
    throw new Error(
      'dealerId and valid amount are required'
    );
  }


  // -----------------------------------------------
  // FLAT %
  // -----------------------------------------------

  if (type === 'FLAT_PERCENTAGE') {

    const result = await pool.query(
      `
      SELECT *
      FROM commission_rules

      WHERE rule_type = 'FLAT_PERCENTAGE'
      AND status = 'Active'

      ORDER BY id DESC
      LIMIT 1
      `
    );

    if (result.rows.length === 0) {
      throw new Error(
        'Flat percentage commission rule not found'
      );
    }

    return calculateFlatPercentage(
      dealerId,
      saleId,
      numericAmount,
      result.rows[0]
    );
  }


  // -----------------------------------------------
  // SLAB %
  // -----------------------------------------------

  if (type === 'SLAB_PERCENTAGE') {

    const result = await pool.query(
      `
      SELECT *
      FROM commission_rules

      WHERE rule_type = 'SLAB_PERCENTAGE'
      AND status = 'Active'
      AND min_amount <= $1
      AND (
        max_amount IS NULL
        OR max_amount >= $1
      )

      ORDER BY min_amount DESC
      LIMIT 1
      `,
      [numericAmount]
    );

    if (result.rows.length === 0) {
      throw new Error(
        'Slab commission rule not found'
      );
    }

    return calculateSlabPercentage(
      dealerId,
      saleId,
      numericAmount,
      result.rows[0]
    );
  }


  // -----------------------------------------------
  // TARGET BASED
  // -----------------------------------------------

  if (type === 'TARGET_BASED') {

    const result = await pool.query(
      `
      SELECT *
      FROM commission_rules

      WHERE rule_type = 'TARGET_BASED'
      AND status = 'Active'

      ORDER BY id DESC
      LIMIT 1
      `
    );

    if (result.rows.length === 0) {
      throw new Error(
        'Target commission rule not found'
      );
    }

    return calculateTargetBonus(
      dealerId,
      numericAmount,
      result.rows[0]
    );
  }


  throw new Error(
    'Invalid dealer commission type'
  );
}


// =====================================================
// MULTI LEVEL SPLIT
// =====================================================

async function calculateMultiLevel(
  dealerId,
  saleId,
  amount
) {

  const rules = await pool.query(
    `
    SELECT *
    FROM commission_split_rules

    WHERE status = 'Active'

    ORDER BY level
    `
  );

  const commissions = [];

  for (const rule of rules.rows) {

    const gross =
      Number(amount) *
      (Number(rule.split_percentage) / 100);

    const result = await pool.query(
      `
      INSERT INTO dealer_commissions
      (
        dealer_id,
        sale_id,
        commission_type,
        level,
        base_amount,
        gross_commission,
        net_commission,
        status
      )
      VALUES
      (
        $1,$2,$3,$4,$5,$6,$7,$8
      )
      RETURNING *
      `,
      [
        dealerId,
        saleId,
        'MULTI_LEVEL_SPLIT',
        rule.level,
        amount,
        gross,
        gross,
        'Pending'
      ]
    );

    commissions.push(
      result.rows[0]
    );
  }

  return commissions;
}


module.exports = {
  calculateDealerCommission,
  calculateMultiLevel
};