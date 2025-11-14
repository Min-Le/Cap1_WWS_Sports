/**
 * Authentication Middleware - Xử lý xác thực JWT và phân quyền
 */
const jwt = require('jsonwebtoken');
const AccountDAL = require('../DAL/Auth/accountDAL');

const AccountRoleModel = require('../models/Auth/AccountRole');

const JWT_SECRET = process.env.JWT_SECRET || 'mysecretkey';

// Simple in-memory cache for user data (5 minutes TTL)
const userCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Middleware xác thực JWT token
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    console.log('🔍 [authenticateToken] Authorization header:', authHeader ? 'present' : 'missing');

    if (!token) {
      console.log('❌ [authenticateToken] No token found');
      return res.status(401).json({
        success: false,
        message: 'Access token không được cung cấp'
      });
    }

    // Verify token
    console.log('🔍 [authenticateToken] Verifying token...');
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('✅ [authenticateToken] Token verified, AccountID:', decoded.AccountID);
    
    // Check cache first
    const cacheKey = `user_${decoded.AccountID}`;
    const cached = userCache.get(cacheKey);
    
    let user;
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      console.log('✅ [authenticateToken] User found in cache');
      user = cached.data;
    } else {
      // Get user info from database using AccountDAL
      console.log('🔍 [authenticateToken] Fetching user from DB...');
      user = await AccountDAL.getById(decoded.AccountID);
      
      if (user) {
        console.log('✅ [authenticateToken] User loaded from DB:', { AccountID: user.AccountID, Username: user.Username, Status: user.Status });
        // Cache user data
        userCache.set(cacheKey, {
          data: user,
          timestamp: Date.now()
        });
      } else {
        console.log('❌ [authenticateToken] User not found in DB for AccountID:', decoded.AccountID);
      }
    }
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Người dùng không tồn tại'
      });
    }

    // Check if user is active
    const status = user.Status || (typeof user.isActive === 'function' ? (user.isActive() ? 'Active' : 'Inactive') : 'Active');
    
    console.log('🔍 [authenticateToken] User status:', status);
    if (status !== 'Active') {
      return res.status(401).json({
        success: false,
        message: 'Tài khoản đã bị khóa'
      });
    }

    // Attach user info to request
    // Normalize roles array if provided by AccountDAL (may be array of objects with RoleName)
    const rolesArr = Array.isArray(user.Roles) ? user.Roles : [];
    const roleNames = rolesArr.map(r => (r.RoleName || r.roleName || '').toString().toLowerCase());

    req.user = {
      userId: user.AccountID,      // Sử dụng userId để đồng nhất
      AccountID: user.AccountID,   // Giữ lại AccountID cho backward compatibility
      Username: user.Username,
      Email: user.Email,
      FullName: user.FullName,
      Status: status,
      Roles: rolesArr,
      _roleNamesLower: roleNames,
      isAdmin: roleNames.includes('admin')
    };

    console.log('✅ [authenticateToken] req.user set:', { AccountID: req.user.AccountID, Username: req.user.Username, isAdmin: req.user.isAdmin, Roles: roleNames });

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      console.log('❌ [authenticateToken] Token expired');
      return res.status(401).json({
        success: false,
        message: 'Token đã hết hạn'
      });
    } else if (error.name === 'JsonWebTokenError') {
      console.log('❌ [authenticateToken] Invalid JWT:', error.message);
      return res.status(401).json({
        success: false,
        message: 'Token không hợp lệ'
      });
    }

    console.error('❌ [authenticateToken] Unexpected error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi xác thực'
    });
  }
};

/**
 * Middleware optional auth (không bắt buộc đăng nhập)
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await AccountModel.findById(decoded.AccountID);
    
    if (user && user.Status === 'Active') {
      req.user = {
        AccountID: user.AccountID,
        Username: user.Username,
        Email: user.Email,
        FullName: user.FullName,
        Status: user.Status
      };
    } else {
      req.user = null;
    }

    next();
  } catch (error) {
    // Ignore errors for optional auth
    req.user = null;
    next();
  }
};

/**
 * Middleware kiểm tra quyền admin
 */
const requireAdmin = async (req, res, next) => {
  try {
    // If authenticateToken already resolved roles, check quickly
    if (req.user && req.user.isAdmin) return next();

    // Fallback to DB check (case-insensitive)
    const hasAdminRole = await AccountRoleModel.hasRoleByName(req.user.AccountID, 'Admin');
    if (!hasAdminRole) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền truy cập'
      });
    }

    next();
  } catch (error) {
    console.error('Admin check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi kiểm tra quyền'
    });
  }
};

/**
 * Middleware kiểm tra quyền tùy chỉnh
 */
const requireRole = (roles) => {
  return async (req, res, next) => {
    try {
      // Convert single role to array for consistent handling
      const roleArray = Array.isArray(roles) ? roles : [roles];
      // First, try to check roles from req.user if available (populated by authenticateToken)
      if (req.user && Array.isArray(req.user.Roles) && req.user.Roles.length > 0) {
        const lowerRequired = roleArray.map(r => r.toString().toLowerCase());
        const userRoleNames = (req.user._roleNamesLower || []).slice();

        // flexible matching: exact or substring match (e.g., 'owner' matches 'court owner')
        const matched = lowerRequired.some(reqRole => userRoleNames.some(ur => ur === reqRole || ur.includes(reqRole) || reqRole.includes(ur)));
        if (matched) return next();
      }

      // Fallback: fetch roles from DB and perform flexible matching (case-insensitive, substring)
      let hasRequiredRole = false;
      try {
        const dbRoles = await AccountRoleModel.getAccountRoles(req.user.AccountID);
        const dbRoleNames = (dbRoles || []).map(r => (r.RoleName || r.roleName || '').toString().toLowerCase());
        const lowerRequired = roleArray.map(r => r.toString().toLowerCase());

        const matched = lowerRequired.some(reqRole => dbRoleNames.some(dr => dr === reqRole || dr.includes(reqRole) || reqRole.includes(dr)));
        if (matched) hasRequiredRole = true;
      } catch (dbErr) {
        // If DB fetch fails for some reason, fall back to the original exact-match check
        for (const roleName of roleArray) {
          const hasRole = await AccountRoleModel.hasRoleByName(req.user.AccountID, roleName);
          if (hasRole) {
            hasRequiredRole = true;
            break;
          }
        }
      }

      if (!hasRequiredRole) {
        return res.status(403).json({
          success: false,
          message: `Bạn cần có một trong các quyền sau để truy cập: ${roleArray.join(', ')}`
        });
      }

      next();
    } catch (error) {
      console.error(`Role check error (${roles}):`, error);
      return res.status(500).json({
        success: false,
        message: 'Lỗi server khi kiểm tra quyền'
      });
    }
  };
};

module.exports = {
  authenticateToken,
  optionalAuth,
  requireAdmin,
  requireRole
};