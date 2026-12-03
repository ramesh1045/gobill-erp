const pool = require('../config/db');

// Create Staff
const createStaff = async (req, res) => {
  try {
    const { full_name, email, phone, department, designation, salary, joining_date } = req.body;

    const countResult = await pool.query('SELECT COUNT(*) FROM staff');
    const count = parseInt(countResult.rows[0].count) + 1;
    const staff_code = `STF-2026-${String(count).padStart(4, '0')}`;

    const result = await pool.query(
      `INSERT INTO staff
      (staff_code, full_name, email, phone, department, designation, salary, joining_date)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [staff_code, full_name, email, phone, department, designation, salary, joining_date]
    );

    res.status(201).json({ message: 'Staff created successfully', staff: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get All Staff
const getAllStaff = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM staff ORDER BY id DESC');
    res.json({ message: 'Staff fetched successfully', staff: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get Staff By ID
const getStaffById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM staff WHERE id=$1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Staff not found' });
    }

    res.json({ message: 'Staff fetched successfully', staff: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update Staff
const updateStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, phone, department, designation, salary, joining_date } = req.body;

    const result = await pool.query(
      `UPDATE staff
       SET full_name=$1,email=$2,phone=$3,department=$4,designation=$5,salary=$6,joining_date=$7
       WHERE id=$8 RETURNING *`,
      [full_name, email, phone, department, designation, salary, joining_date, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Staff not found' });
    }

    res.json({ message: 'Staff updated successfully', staff: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete Staff
const deleteStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM staff WHERE id=$1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Staff not found' });
    }

    res.json({ message: 'Staff deleted successfully', staff: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Activate / Deactivate
const toggleStaffStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'UPDATE staff SET is_active = NOT is_active WHERE id=$1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Staff not found' });
    }

    res.json({
      message: result.rows[0].is_active ? 'Staff activated successfully' : 'Staff deactivated successfully',
      staff: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Mark Attendance
const markAttendance = async (req, res) => {
  try {
    const { staff_id, attendance_date, status } = req.body;

    const result = await pool.query(
      `INSERT INTO attendance(staff_id, attendance_date, status)
       VALUES ($1,$2,$3) RETURNING *`,
      [staff_id, attendance_date, status]
    );

    res.status(201).json({ message: 'Attendance marked successfully', attendance: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get Attendance
const getAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM attendance WHERE staff_id=$1 ORDER BY attendance_date DESC',
      [id]
    );

    res.json({ message: 'Attendance fetched successfully', attendance: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update Performance
const updatePerformance = async (req, res) => {
  try {
    const { id } = req.params;
    const { performance_rating } = req.body;

    const result = await pool.query(
      `UPDATE staff SET performance_rating=$1 WHERE id=$2 RETURNING *`,
      [performance_rating, id]
    );

    res.json({ message: 'Performance updated successfully', staff: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  createStaff,
  getAllStaff,
  getStaffById,
  updateStaff,
  deleteStaff,
  toggleStaffStatus,
  markAttendance,
  getAttendance,
  updatePerformance
};