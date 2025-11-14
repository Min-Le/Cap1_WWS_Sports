const AccountDAL = require('../../DAL/Auth/accountDAL');
const Account = require('../../models/Auth/Account');
const bcrypt = require('bcrypt');
const {
  sendSuccess,
  sendCreated,
  sendError,
  sendValidationError,
  sendNotFound
} = require('../../utils/responseHelper');

const SALT_ROUNDS = 12;

class AccountController {
  static async listAccounts(req, res) {
    try {
      const accounts = await AccountDAL.getAll();
      return sendSuccess(res, accounts.map(a => a.toFrontendFormat()));
    } catch (error) {
      console.error('AccountController.listAccounts error:', error);
      return sendError(res, 'Lỗi khi lấy danh sách tài khoản', 500, { error });
    }
  }

  static async createAccount(req, res) {
    try {
      console.log('📝 createAccount called with body:', JSON.stringify(req.body, null, 2));
      const { username, password, fullName, email, gender, address, role } = req.body;
      
      if (!username || !password || !fullName || !email) {
        console.log('❌ Missing required fields');
        return sendValidationError(res, 'Vui lòng điền đầy đủ thông tin (username, password, fullName, email)');
      }

      // check uniqueness
      console.log('🔍 Checking username uniqueness:', username);
      const usernameExists = await AccountDAL.usernameExists(username);
      if (usernameExists) {
        console.log('❌ Username already exists:', username);
        return sendValidationError(res, 'Tên đăng nhập đã tồn tại');
      }
      
      console.log('🔍 Checking email uniqueness:', email);
      const emailExists = await AccountDAL.emailExists(email);
      if (emailExists) {
        console.log('❌ Email already exists:', email);
        return sendValidationError(res, 'Email đã tồn tại');
      }

      console.log('🔐 Hashing password...');
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

      console.log('💾 Creating account in DB...');
      const newAccount = await AccountDAL.create({
        Username: username,
        PasswordHash: passwordHash,
        FullName: fullName,
        Email: email,
        Gender: gender || null,
        Address: address || null,
        Status: 'Active'
      });
      console.log('✅ Account created with ID:', newAccount.AccountID);

      // Assign role if provided
      if (role) {
        console.log('🔄 Assigning role:', role);
        try {
          const AccountRoleDAL = require('../../DAL/Auth/AccountRoleDAL');
          const RoleDAL = require('../../DAL/Auth/RoleDAL');
          
          // Get role ID by name
          console.log('🔍 Looking up role by name:', role);
          const roleRecord = await RoleDAL.getRoleByName(role);
          if (!roleRecord) {
            console.log('❌ Role not found:', role);
            return sendValidationError(res, `Role '${role}' không tồn tại`);
          }
          console.log('✅ Role found with ID:', roleRecord.RoleID);
          
          // Assign role to new account
          console.log('➕ Assigning role to account...');
          await AccountRoleDAL.assignRole(newAccount.AccountID, roleRecord.RoleID);
          console.log('✅ Role assigned successfully');
          
          // Reload account with roles
          console.log('🔄 Reloading account with roles...');
          const accountWithRoles = await AccountDAL.getById(newAccount.AccountID);
          console.log('✅ Account reloaded, roles:', accountWithRoles.Roles);
          return sendCreated(res, { account: accountWithRoles.toFrontendFormat() }, 'Tạo tài khoản thành công');
        } catch (roleError) {
          console.error('❌ Error assigning role during account creation:', roleError.message || roleError);
          console.error('Stack:', roleError.stack);
          return sendError(res, 'Lỗi khi gán role cho tài khoản', 500, { error: roleError.message || String(roleError) });
        }
      }

      console.log('✅ Account created without role');
      return sendCreated(res, { account: newAccount.toFrontendFormat() }, 'Tạo tài khoản thành công');
    } catch (error) {
      console.error('❌ AccountController.createAccount error:', error.message || error);
      console.error('Stack:', error.stack);
      return sendError(res, 'Lỗi khi tạo tài khoản', 500, { error: error.message || String(error) });
    }
  }

  static async updateAccount(req, res) {
    try {
      const id = parseInt(req.params.id, 10);
      if (!id) return sendValidationError(res, 'ID tài khoản không hợp lệ');

      const body = req.body || {};
      const payload = body.account || body;

      const get = (k) => {
        if (typeof payload[k] !== 'undefined') return payload[k];
        const alt = k.charAt(0).toUpperCase() + k.slice(1);
        if (typeof payload[alt] !== 'undefined') return payload[alt];
        return undefined;
      };

      let fullName = get('fullName');
      let email = get('email');
      let gender = get('gender');
      let address = get('address');
      let status = get('status');
      let role = get('role');

      const normalize = v => (typeof v === 'string' && v.trim() === '' ? undefined : v);
      fullName = normalize(fullName);
      email = normalize(email);
      gender = normalize(gender);
      address = normalize(address);
      status = normalize(status);
      role = normalize(role);

      const existing = await AccountDAL.getById(id);
      if (!existing) return sendNotFound(res, 'Không tìm thấy tài khoản');

      if (email && String(email).toLowerCase() !== String(existing.Email || '').toLowerCase()) {
        const emailExists = await AccountDAL.emailExists(email, id);
        if (emailExists) return sendValidationError(res, 'Email đã tồn tại');
      }

      const updatePayload = {};
      if (typeof fullName !== 'undefined') updatePayload.FullName = String(fullName);
      if (typeof email !== 'undefined') updatePayload.Email = String(email);
      if (typeof gender !== 'undefined') updatePayload.Gender = String(gender);
      if (typeof address !== 'undefined') updatePayload.Address = String(address);
      if (typeof status !== 'undefined') updatePayload.Status = String(status);

      // Handle role assignment if provided
      if (typeof role !== 'undefined') {
        const AccountRoleDAL = require('../../DAL/Auth/AccountRoleDAL');
        const RoleDAL = require('../../DAL/Auth/RoleDAL');
        
        // Get role ID by name
        const roleRecord = await RoleDAL.getRoleByName(role);
        if (!roleRecord) return sendValidationError(res, `Role '${role}' không tồn tại`);
        
        // Get existing roles
        const existingRoles = await AccountRoleDAL.getAccountRoles(id);
        
        // Remove all existing roles
        for (const existingRole of existingRoles) {
          await AccountRoleDAL.removeRole(id, existingRole.RoleID);
        }
        
        // Assign new role
        await AccountRoleDAL.assignRole(id, roleRecord.RoleID);
      }

      if (Object.keys(updatePayload).length === 0 && typeof role === 'undefined') {
        return sendValidationError(res, 'Không có trường nào để cập nhật');
      }

      // Only update account fields if there are any
      if (Object.keys(updatePayload).length > 0) {
        await AccountDAL.update(id, updatePayload);
      }

      const updated = await AccountDAL.getById(id);
      return sendSuccess(res, updated ? updated.toFrontendFormat() : null, 'Cập nhật tài khoản thành công');
    } catch (error) {
      console.error('AccountController.updateAccount error:', error);
      return sendError(res, 'Lỗi khi cập nhật tài khoản', 500, { error });
    }
  }

  static async deleteAccount(req, res) {
    try {
      const id = parseInt(req.params.id, 10);
      if (!id) return sendValidationError(res, 'ID tài khoản không hợp lệ');

      const existing = await AccountDAL.getById(id);
      if (!existing) return sendNotFound(res, 'Không tìm thấy tài khoản');

      await AccountDAL.delete(id);
      return sendSuccess(res, null, 'Xóa tài khoản thành công');
    } catch (error) {
      console.error('AccountController.deleteAccount error:', error);
      return sendError(res, 'Lỗi khi xóa tài khoản', 500, { error });
    }
  }
}

module.exports = AccountController;
