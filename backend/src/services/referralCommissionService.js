const pool = require('../config/db');


// =====================================================
// REFERRAL COMMISSION ENGINE
// =====================================================

async function calculateReferralCommission(
  referrerId,
  customerId,
  addonId,
  eventType,
  amount = 0
) {

  let ruleType;


  // -----------------------------------------------
  // EVENT → RULE
  // -----------------------------------------------

  if (eventType === 'REFERRAL') {

    ruleType = 'FLAT_FEE';

  } else if (eventType === 'RECURRING') {

    ruleType = 'RECURRING_PERCENTAGE';

  } else if (eventType === 'ACTIVATION') {

    ruleType = 'ACTIVATION_BASED';

  } else if (eventType === 'RENEWAL') {

    ruleType = 'RENEWAL_BASED';

  } else {

    throw new Error(
      'Invalid referral event type'
    );

  }


  // -----------------------------------------------
  // GET RULE
  // -----------------------------------------------

  const ruleResult = await pool.query(
    `
    SELECT *
    FROM referral_commission_rules

    WHERE rule_type = $1
    AND status = 'Active'

    ORDER BY id DESC
    LIMIT 1
    `,
    [ruleType]
  );


  if (ruleResult.rows.length === 0) {

    throw new Error(
      'Referral commission rule not found'
    );

  }


  const rule =
    ruleResult.rows[0];


  let commission = 0;


  // -----------------------------------------------
  // FLAT FEE
  // -----------------------------------------------

  if (ruleType === 'FLAT_FEE') {

    commission =
      Number(rule.flat_amount);

  }


  // -----------------------------------------------
  // RECURRING %
  // -----------------------------------------------

  else if (
    ruleType === 'RECURRING_PERCENTAGE'
  ) {

    commission =
      Number(amount) *
      (Number(rule.percentage) / 100);

  }


  // -----------------------------------------------
  // ACTIVATION
  // -----------------------------------------------

  else if (
    ruleType === 'ACTIVATION_BASED'
  ) {

    commission =
      Number(rule.flat_amount);

  }


  // -----------------------------------------------
  // RENEWAL
  // -----------------------------------------------

  else if (
    ruleType === 'RENEWAL_BASED'
  ) {

    commission =
      Number(amount) *
      (Number(rule.percentage) / 100);

  }


  // -----------------------------------------------
  // SAVE
  // -----------------------------------------------

  const result = await pool.query(
    `
    INSERT INTO referral_commissions
    (
      referrer_id,
      customer_id,
      addon_id,
      rule_id,
      event_type,
      base_amount,
      gross_commission,
      status
    )
    VALUES
    (
      $1,$2,$3,$4,$5,$6,$7,$8
    )
    RETURNING *
    `,
    [
      referrerId,
      customerId,
      addonId,
      rule.id,
      eventType,
      amount,
      commission,
      'Pending'
    ]
  );


  return result.rows[0];
}


module.exports = {
  calculateReferralCommission
};