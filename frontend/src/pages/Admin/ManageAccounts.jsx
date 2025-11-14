import React, { useState, useEffect } from 'react';
import { Trash2, Edit3, Plus, Search, Users, Mail, MapPin, Shield, Eye, EyeOff } from 'lucide-react';
import { authAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const Modal = ({ open, onClose, children, title }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="bg-white rounded-lg shadow-md w-full max-w-md overflow-hidden transform transition-all animate-slideUp">
        <div className="px-6 py-4 border-b border-gray-200 bg-white">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        </div>
        <div className="p-5 max-h-96 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

const InputField = ({ label, type = "text", value, onChange, placeholder, disabled = false, showPassword = false, onTogglePassword, autoComplete }) => (
  <div className="mb-4">
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    <div className="relative">
      <input
        type={type === 'password' && !showPassword ? 'password' : 'text'}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        disabled={disabled}
        className={`w-full px-3 py-2 rounded-md border border-gray-300 transition-colors ${
          disabled
            ? 'bg-gray-50 text-gray-500 cursor-not-allowed'
            : 'bg-white focus:border-blue-500 focus:ring-0'
        } outline-none`}
      />
      {type === 'password' && (
        <button
          type="button"
          onClick={onTogglePassword}
          className="absolute right-3 top-2 text-gray-400 hover:text-gray-600 transition"
        >
          {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
      )}
    </div>
  </div>
);

const SelectField = ({ label, value, onChange, options, disabled = false }) => (
  <div className="mb-4">
    <label className="block text-sm font-semibold text-gray-700 mb-2">{label}</label>
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={`w-full px-4 py-2.5 rounded-lg border-2 transition-all ${
        disabled
          ? 'bg-gray-100 border-gray-200 cursor-not-allowed text-gray-600'
          : 'bg-white border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
      } outline-none`}
    >
      <option value="">-- Select {label} --</option>
      {options.map(opt => (
        <option key={opt.id} value={opt.id}>{opt.name}</option>
      ))}
    </select>
  </div>
);

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className={`${color} rounded-xl p-4 text-white shadow-lg`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm opacity-90">{label}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
      </div>
      <Icon size={32} className="opacity-30" />
    </div>
  </div>
);

const ManageAccounts = () => {
  const [accounts, setAccounts] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const itemsPerPage = 8;

  const [form, setForm] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    role: '',
    gender: 'male',
    address: ''
  });

  const [editForm, setEditForm] = useState(null);

  useEffect(() => {
    fetchRoles();
    fetchAccounts();
  }, []);

  const fetchRoles = async () => {
    try {
      const res = await authAPI.getRoles();
      if (res?.success && Array.isArray(res.data)) {
        setRoles(res.data);
      }
    } catch (err) {
      console.error('Error loading roles:', err);
    }
  };

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const res = await authAPI.getAccounts();
      if (res?.success) {
        setAccounts(res.data || []);
      } else {
        toast.error('Cannot load account list');
      }
    } catch (err) {
      toast.error('Error loading accounts');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!form.username || !form.password || !form.fullName || !form.email) {
      return toast.error('🚨 Please fill in all required fields');
    }
    try {
      setLoading(true);
      const res = await authAPI.createAccount({
        username: form.username,
        password: form.password,
        fullName: form.fullName,
        email: form.email,
        role: form.role,
        gender: form.gender || 'male',
        address: form.address || ''
      });
      if (res?.success || res?.status === 201) {
        toast.success('✅ Account created successfully!');
        setShowAdd(false);
        setShowPassword(false);
        setForm({ username: '', fullName: '', email: '', password: '', role: '', gender: 'male', address: '' });
        await fetchRoles();
        await fetchAccounts();
      } else {
        toast.error(`❌ ${res?.message || 'Cannot create account'}`);
      }
    } catch (err) {
      toast.error(`❌ ${err?.message || 'Error creating account'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (account) => {
    const currentRole = account.Roles?.[0]?.RoleName || '';
    setEditForm({
      id: account.AccountID,
      username: account.Username || '',
      fullName: account.FullName || '',
      email: account.Email || '',
      gender: account.Gender || 'male',
      address: account.Address || '',
      role: currentRole
    });
    setShowEdit(true);
  };

  const handleUpdate = async () => {
    if (!editForm?.fullName || !editForm?.email) {
      return toast.error('🚨 Please fill in all required fields');
    }
    try {
      setLoading(true);
      const res = await authAPI.updateAccount(editForm.id, {
        fullName: editForm.fullName.trim(),
        email: editForm.email.trim(),
        gender: editForm.gender,
        address: editForm.address.trim(),
        role: editForm.role
      });
      if (res?.success) {
        toast.success('✅ Updated successfully!');
        setShowEdit(false);
        setEditForm(null);
        await fetchRoles();
        await fetchAccounts();
      } else {
        toast.error(`❌ ${res?.message || 'Cannot update'}`);
      }
    } catch (err) {
      toast.error(`❌ ${err?.message || 'Error updating'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (accountId) => {
    if (!confirm('⚠️ Are you sure you want to delete this account?')) return;
    try {
      setLoading(true);
      const res = await authAPI.deleteAccount(accountId);
      if (res?.success) {
        toast.success('✅ Deleted successfully!');
        await fetchRoles();
        await fetchAccounts();
      } else {
        toast.error(`❌ ${res?.message || 'Cannot delete'}`);
      }
    } catch (err) {
      toast.error('❌ Error deleting account');
    } finally {
      setLoading(false);
    }
  };

  const filteredAccounts = (accounts || []).filter(a => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      String(a.FullName || a.Username || '').toLowerCase().includes(q) ||
      String(a.Email || '').toLowerCase().includes(q)
    );
  });

  const totalPages = Math.ceil(filteredAccounts.length / itemsPerPage);
  const startIdx = (currentPage - 1) * itemsPerPage;
  const paginatedAccounts = filteredAccounts.slice(startIdx, startIdx + itemsPerPage);

  const roleOptions = roles.map(r => ({ id: r.RoleName, name: r.RoleName }));
  const genderOptions = [
    { id: 'male', name: '👨 Male' },
    { id: 'female', name: '👩 Female' },
    { id: 'other', name: '⚧ Other' }
  ];

  const statsData = [
    { icon: Users, label: 'Total Accounts', value: accounts.length, color: 'bg-gradient-to-br from-blue-500 to-blue-600' },
    { icon: Shield, label: 'Admins', value: accounts.filter(a => a.Roles?.[0]?.RoleName === 'Admin').length, color: 'bg-gradient-to-br from-red-500 to-red-600' },
    { icon: Mail, label: 'Email Verified', value: accounts.filter(a => a.Email).length, color: 'bg-gradient-to-br from-green-500 to-green-600' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100 p-4 md:p-8">
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.3s ease-in; }
        .animate-slideUp { animation: slideUp 0.3s ease-out; }
        .hover-lift { transition: all 0.3s; }
        .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 12px 24px rgba(0,0,0,0.1); }
      `}</style>

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 animate-slideUp">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center">
              <Users size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-gray-900">Account Management</h1>
              <p className="text-gray-500 mt-1">Manage all users in the system</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {statsData.map((stat, idx) => (
            <div key={idx} className="hover-lift">
              <StatCard {...stat} />
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="bg-white rounded-2xl shadow-lg p-5 mb-6 hover-lift">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex-1 w-full relative">
              <Search className="absolute left-4 top-3.5 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="🔍 Search by name or email..."
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition"
              />
            </div>
            <button
              onClick={() => {
                setForm({ username: '', fullName: '', email: '', password: '', role: '', gender: 'male', address: '' });
                setShowPassword(false);
                setShowAdd(true);
              }}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl hover:shadow-lg active:scale-95 transition transform font-semibold whitespace-nowrap"
            >
              <Plus size={20} /> Add Account
            </button>
          </div>
        </div>

        {/* Table Container */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover-lift">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">👤 Username</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🏷️ Full Name</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">✉️ Email</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">👥 Gender</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">📍 Address</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700">🔐 Role</th>
                  <th className="px-6 py-4 text-center text-sm font-bold text-gray-700">⚙️ Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <div className="flex items-center justify-center gap-3">
                        <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce"></div>
                        <div className="w-4 h-4 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-4 h-4 bg-blue-300 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        <span className="text-gray-600 font-medium">Loading...</span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <div className="text-gray-400">
                        <Users size={48} className="mx-auto mb-3 opacity-30" />
                        <p className="text-lg font-medium">No accounts found</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedAccounts.map((account, idx) => (
                    <tr
                      key={account.AccountID}
                      className={`border-b transition-all hover:bg-blue-50 ${
                        idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                      }`}
                    >
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900">{account.Username}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{account.FullName}</td>
                      <td className="px-6 py-4 text-sm text-gray-600 flex items-center gap-2">
                        <Mail size={16} className="text-blue-500" /> {account.Email}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {account.Gender === 'male' ? '👨 Male' : account.Gender === 'female' ? '👩 Female' : '⚧ Other'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 truncate max-w-xs flex items-center gap-2">
                        <MapPin size={16} className="text-red-500 flex-shrink-0" /> {account.Address || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span
                          className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                            account.Roles?.[0]?.RoleName === 'Admin'
                              ? 'bg-red-100 text-red-700 border border-red-300'
                              : account.Roles?.[0]?.RoleName === 'Owner'
                              ? 'bg-purple-100 text-purple-700 border border-purple-300'
                              : 'bg-green-100 text-green-700 border border-green-300'
                          }`}
                        >
                          {account.Roles?.[0]?.RoleName || 'User'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleEdit(account)}
                            className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition transform hover:scale-110"
                            title="Edit"
                          >
                            <Edit3 size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(account.AccountID)}
                            className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition transform hover:scale-110"
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-t-2 border-gray-200 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-sm text-gray-600 font-medium">
                Showing <span className="font-bold text-blue-600">{startIdx + 1}</span> to{' '}
                <span className="font-bold text-blue-600">{Math.min(startIdx + itemsPerPage, filteredAccounts.length)}</span> of{' '}
                <span className="font-bold text-blue-600">{filteredAccounts.length}</span> results
              </div>
              <div className="flex gap-2 flex-wrap justify-center">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition font-semibold"
                >
                  ← Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-2 rounded-lg transition font-semibold ${
                      currentPage === page
                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg'
                        : 'border-2 border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition font-semibold"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="➕ Add New Account">
        <div className="grid grid-cols-1 gap-3">
          <InputField
            label="Username"
            value={form.username}
            onChange={e => setForm({...form, username: e.target.value})}
            placeholder="Enter username"
            autoComplete="off"
          />
          <InputField
            label="Full Name"
            value={form.fullName}
            onChange={e => setForm({...form, fullName: e.target.value})}
            placeholder="Enter full name"
          />
        </div>
        <InputField label="Email" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="Enter email" autoComplete="email" />
        <InputField
          label="Password *"
          type="password"
          value={form.password}
          onChange={e => setForm({...form, password: e.target.value})}
          placeholder="Enter secure password"
          showPassword={showPassword}
          onTogglePassword={() => setShowPassword(!showPassword)}
        />
        <SelectField label="Role" value={form.role} onChange={e => setForm({...form, role: e.target.value})} options={roleOptions} />
        <SelectField label="Gender" value={form.gender} onChange={e => setForm({...form, gender: e.target.value})} options={genderOptions} />
          <InputField label="Address" value={form.address} onChange={e => setForm({...form, address: e.target.value})} placeholder="Enter address (optional)" />
        <div className="mt-6 flex gap-3 justify-end border-t pt-4 border-gray-200">
          <button onClick={() => setShowAdd(false)} className="px-5 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md font-medium transition">
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={loading}
            className="px-5 py-2 bg-blue-600 text-white rounded-md disabled:opacity-50 font-medium transition"
          >
            {loading ? '🔄 Creating...' : '✅ Create Account'}
          </button>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal open={showEdit} onClose={() => setShowEdit(false)} title="✏️ Edit Account">
        {editForm && (
          <>
            <InputField label="Username" value={editForm.username} disabled placeholder="Username (cannot be changed)" />
            <InputField label="Full Name *" value={editForm.fullName} onChange={e => setEditForm({...editForm, fullName: e.target.value})} placeholder="Enter full name" />
            <InputField label="Email *" type="email" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} placeholder="Enter email" />
            <SelectField label="Gender" value={editForm.gender} onChange={e => setEditForm({...editForm, gender: e.target.value})} options={genderOptions} />
            <InputField label="Address" value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})} placeholder="Enter address" />
            <SelectField label="Role" value={editForm.role} onChange={e => setEditForm({...editForm, role: e.target.value})} options={roleOptions} />
            <div className="mt-6 flex gap-3 justify-end border-t pt-4 border-gray-200">
              <button onClick={() => setShowEdit(false)} className="px-6 py-2.5 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg font-semibold transition transform hover:scale-105 active:scale-95">
                Cancel
              </button>
              <button
                onClick={handleUpdate}
                disabled={loading}
                className="px-6 py-2.5 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:shadow-lg disabled:opacity-50 font-semibold transition transform hover:scale-105 active:scale-95"
              >
                {loading ? '🔄 Saving...' : '💾 Save Changes'}
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
};

export default ManageAccounts;