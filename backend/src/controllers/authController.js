const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const auditLogsController =
  require('./auditLogsController');

const {
  createUser,
  findUserByEmail,
  findUserForLogin,
  findUserById,
  findPasswordHashById,
  updatePassword,
  updateOwnProfile,
  isAccountActive
} = require('../models/userModel');

const { portalIds } = require('../middlewares/portalScope');

// Same rule as registration: upper, lower, digit, special, 8+ chars.
const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

const toClientUser = (user) => ({
  id: user.id,
  full_name: user.full_name,
  email: user.email,
  role: user.role,
  user_name: user.user_name ?? null,
  login_id: user.login_id ?? null,
  mobile: user.mobile ?? null,
  profile_photo_url: user.profile_photo_url ?? null,
});


// ======================================================
// REGISTER
// ======================================================

const register = async (req, res) => {

  try {

    const {
      full_name,
      email,
      password
    } = req.body;


    // ==================================================
    // BASIC VALIDATION
    // ==================================================

    if (!full_name || !email || !password) {

      return res.status(400).json({

        success: false,

        message:
          'Full name, email and password are required'

      });

    }


    // ==================================================
    // CHECK EXISTING USER
    // ==================================================

    const existingUser =
      await findUserByEmail(email);

    if (existingUser) {

      return res.status(400).json({

        success: false,

        message:
          'Email already exists'

      });

    }


    // ==================================================
    // PASSWORD HASH
    // ==================================================

    const hashedPassword =
      await bcrypt.hash(password, 12);


    // ==================================================
    // SECURITY:
    // PUBLIC REGISTER ALWAYS CREATES USER ROLE
    // ==================================================

    const user =
      await createUser(
        full_name,
        email,
        hashedPassword,
        'User'
      );


    // ==================================================
    // AUDIT LOG
    // ==================================================

    await auditLogsController.createAuditLog({

      user_id:
        user.id,

      user_name:
        user.full_name,

      action_type:
        'REGISTER',

      module_name:
        'Authentication',

      record_id:
        user.id,

      description:
        'New user registered successfully',

      new_data: {

        id:
          user.id,

        full_name:
          user.full_name,

        email:
          user.email,

        role:
          'User'

      },

      ip_address:
        req.ip,

      user_agent:
        req.get('user-agent')

    });


    // ==================================================
    // SAFE RESPONSE
    // ==================================================

    return res.status(201).json({

      success: true,

      message:
        'Registered. You can sign in after an administrator approves your account.',

      user: {

        id:
          user.id,

        full_name:
          user.full_name,

        email:
          user.email,

        role:
          'User',

        created_at:
          user.created_at

      }

    });


  } catch (error) {

    console.error(
      'Register error:',
      error
    );

    return res.status(500).json({

      success: false,

      message:
        'Server error'

    });

  }

};



// ======================================================
// LOGIN
// ======================================================

const login = async (req, res) => {

  try {

    // `identifier` may be an email or a login ID; `email` is kept for older clients.
    const email =
      String(req.body.identifier ?? req.body.email ?? '').trim();

    const { password } = req.body;


    // ==================================================
    // BASIC VALIDATION
    // ==================================================

    if (!email || !password) {

      return res.status(400).json({

        success: false,

        message:
          'Email and password are required'

      });

    }


    // ==================================================
    // FIND USER
    // ==================================================

    const user =
      await findUserForLogin(email);


    // ==================================================
    // USER NOT FOUND
    // ==================================================

    if (!user) {

      await auditLogsController.createAuditLog({

        user_id:
          null,

        user_name:
          email,

        action_type:
          'LOGIN_FAILED',

        module_name:
          'Authentication',

        record_id:
          null,

        description:
          'Failed login attempt - user not found',

        ip_address:
          req.ip,

        user_agent:
          req.get('user-agent')

      });


      return res.status(401).json({

        success: false,

        message:
          'Invalid credentials'

      });

    }


    // ==================================================
    // CHECK PASSWORD
    // ==================================================

    const isMatch =
      await bcrypt.compare(
        password,
        user.password
      );


    // ==================================================
    // WRONG PASSWORD
    // ==================================================

    if (!isMatch) {

      await auditLogsController.createAuditLog({

        user_id:
          user.id,

        user_name:
          user.full_name,

        action_type:
          'LOGIN_FAILED',

        module_name:
          'Authentication',

        record_id:
          user.id,

        description:
          'Failed login attempt - incorrect password',

        ip_address:
          req.ip,

        user_agent:
          req.get('user-agent')

      });


      return res.status(401).json({

        success: false,

        message:
          'Invalid credentials'

      });

    }


    // ==================================================
    // ACCOUNT NOT ACTIVATED / DISABLED
    // ==================================================

    if (!isAccountActive(user)) {

      await auditLogsController.createAuditLog({
        user_id: user.id,
        user_name: user.full_name,
        action_type: 'LOGIN_FAILED',
        module_name: 'Authentication',
        record_id: user.id,
        description: 'Failed login attempt - account inactive',
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      return res.status(403).json({
        success: false,
        message: 'Your account is not active yet. Please contact the administrator.'
      });

    }


    // ==================================================
    // JWT SECRET CHECK
    // ==================================================

    if (!process.env.JWT_SECRET) {

      console.error(
        'JWT_SECRET is missing in .env'
      );

      return res.status(500).json({

        success: false,

        message:
          'Authentication configuration error'

      });

    }


    // ==================================================
    // CREATE JWT TOKEN
    // ==================================================

    const token =
      jwt.sign(

        {
          id:
            user.id,

          email:
            user.email,

          role:
            user.role

        },

        process.env.JWT_SECRET,

        {
          expiresIn:
            process.env.JWT_EXPIRES_IN || '1d'
        }

      );


    // ==================================================
    // AUDIT SUCCESSFUL LOGIN
    // ==================================================

    await auditLogsController.createAuditLog({

      user_id:
        user.id,

      user_name:
        user.full_name,

      action_type:
        'LOGIN',

      module_name:
        'Authentication',

      record_id:
        user.id,

      description:
        'User logged in successfully',

      ip_address:
        req.ip,

      user_agent:
        req.get('user-agent')

    });


    // ==================================================
    // SAFE LOGIN RESPONSE
    // ==================================================

    return res.json({

      success: true,

      message:
        'Login successful',

      token,

      user: { ...toClientUser(user), ...(await portalIds(user)) }

    });

  } catch (error) {

    console.error(
      'Login error:',
      error
    );

    return res.status(500).json({

      success: false,

      message:
        'Server error'

    });

  }

};



// ======================================================
// GET CURRENT USER
// ======================================================

// Reads the user from the database (not just the token) so a role change or a
// deactivation takes effect on the next page load.
const getCurrentUser = async (req, res) => {
  try {
    const user = await findUserById(req.user.id);

    if (!user || !isAccountActive(user)) {
      return res.status(401).json({ success: false, message: 'Account not found or inactive' });
    }

    // e.g. { dealer_id: 3 } for a Dealer: the id their portal URLs use.
    const portal = await portalIds(user);

    return res.json({
      success: true,
      message: 'Current user fetched successfully',
      user: { ...toClientUser(user), ...portal }
    });
  } catch (error) {
    console.error('Get current user error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};


// ======================================================
// UPDATE OWN PROFILE
// ======================================================

const updateCurrentUser = async (req, res) => {
  try {
    const { full_name, user_name, mobile, profile_photo_url } = req.body;
    const user = await updateOwnProfile(req.user.id, { full_name, user_name, mobile, profile_photo_url });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Account not found' });
    }

    await auditLogsController.createAuditLog({
      user_id: user.id,
      user_name: user.full_name,
      action_type: 'UPDATE',
      module_name: 'Authentication',
      record_id: user.id,
      description: 'User updated own profile',
      ip_address: req.ip,
      user_agent: req.get('user-agent')
    });

    return res.json({ success: true, message: 'Profile updated', user: toClientUser(user) });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};


// ======================================================
// CHANGE PASSWORD
// ======================================================

const changePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({ success: false, message: 'Current and new password are required' });
    }

    if (!STRONG_PASSWORD.test(new_password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain uppercase, lowercase, number, special character and be at least 8 characters'
      });
    }

    const hash = await findPasswordHashById(req.user.id);

    if (!hash || !(await bcrypt.compare(current_password, hash))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    await updatePassword(req.user.id, await bcrypt.hash(new_password, 12));

    await auditLogsController.createAuditLog({
      user_id: req.user.id,
      user_name: req.user.email,
      action_type: 'PASSWORD_CHANGE',
      module_name: 'Authentication',
      record_id: req.user.id,
      description: 'User changed own password',
      ip_address: req.ip,
      user_agent: req.get('user-agent')
    });

    return res.json({ success: true, message: 'Password changed' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};



// ======================================================
// EXPORT
// ======================================================

module.exports = {

  register,

  login,

  getCurrentUser,

  updateCurrentUser,

  changePassword

};