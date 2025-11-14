import React, { useState, useEffect, useRef } from 'react';
import { useI18n } from '../i18n';
import ConfirmModal from '../components/Shared/ConfirmModalClean';
import { useNavigate, useLocation } from 'react-router-dom';
import { API_BASE_URL } from '../config/apiConfig';
import AuthContext from './authContext';

const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [activeRole, setActiveRole] = useState(() => {
        try { return localStorage.getItem('activeRole') || null; } catch { return null; }
    });
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();
    const location = useLocation();
    const initializedRef = useRef(false);
    const activeRoleRef = useRef(activeRole);

    // Helper to determine highest-priority role
    const getHighestRole = (rolesArray = []) => {
        const roleNames = rolesArray.map(r => (r.roleName || r.RoleName || '').toString().toLowerCase());
        if (roleNames.some(rn => rn.includes('admin'))) return 'admin';
        if (roleNames.some(rn => rn.includes('owner') || rn.includes('host'))) return 'owner';
        return null;
    };

    useEffect(() => {
        // keep a ref of activeRole for popstate handler to read the latest value
        activeRoleRef.current = activeRole;
    }, [activeRole]);

    // When the user navigates through browser history (back/forward) to a URL
    // that implies a different role, prompt them to confirm switching roles.
    // If they confirm, accept the navigation and update activeRole. If they
    // cancel, replace the location back to the current activeRole page.
    useEffect(() => {
        const onPopState = (e) => {
            try {
                // If the popstate event was caused by a programmatic navigation we marked in history.state,
                // ignore it. This is more reliable than time-based heuristics.
                try {
                    const state = e && e.state ? e.state : (typeof window !== 'undefined' ? window.history.state : null);
                    if (state && state.__programmatic) {
                        console.debug('[AuthProvider] Ignoring popstate due to programmatic history state', state);
                        return;
                    }
                } catch { /* ignore */ }
                // use the shared ignore ref so other handlers can clear it
                if (ignorePopRef.current) return;
                const path = (typeof window !== 'undefined' && window.location && window.location.pathname) ? window.location.pathname : '';
                const currentRole = activeRoleRef.current;
                // If user is not authenticated, force redirect to login to prevent Back restoring protected pages
                try {
                    const token = (() => { try { return localStorage.getItem('authToken'); } catch { return null; } })();
                    if (!token) {
                        try { window.location.replace('/login'); } catch { /* ignore */ }
                        return;
                    }
                } catch { /* ignore */ }
                const targetIsAdmin = path.startsWith('/admin');
                const targetIsOwner = path.startsWith('/owner');
                const targetRole = targetIsAdmin ? 'admin' : (targetIsOwner ? 'owner' : null);

                // debug: log popstate diagnostic info
                try {
                    const tokenPresent = (() => { try { return !!localStorage.getItem('authToken'); } catch { return null; } })();
                    console.debug('[AuthProvider] popstate detected', { path, tokenPresent, currentRole, targetRole, ignore: ignorePopRef.current });
                } catch { /* ignore debug errors */ }

                if ((targetRole && targetRole !== currentRole) || (!targetRole && (currentRole === 'admin' || currentRole === 'owner'))) {
                    // Prevent the router from switching the visible UI by restoring the current role URL
                    // immediately, then open the React modal to ask the user whether to switch.
                    const prettyTarget = targetRole ? (targetRole === 'admin' ? 'Admin' : 'Owner') : 'User';
                    try {
                        // mark to ignore further popstate events while we handle this
                        ignorePopRef.current = true;
                        try { window.__lastProgrammaticNav = Date.now(); } catch { /* ignore */ }
                        // mark this history entry as programmatic so subsequent popstate events can be ignored
                        try { window.history.replaceState({ ...(window.history.state || {}), __programmatic: Date.now() }, '', window.location.href); } catch { /* ignore */ }

                        window.__historyRoleConfirm = { targetRole, prettyTarget };
                        let restoreUrl = '/feed';
                        if (currentRole === 'admin') restoreUrl = '/admin';
                        else if (currentRole === 'owner') restoreUrl = '/owner';
                        try { window.history.replaceState({ ...(window.history.state || {}), __programmatic: Date.now() }, '', restoreUrl); } catch { /* ignore */ }

                        // notify listeners (AuthProvider) to open the modal
                        window.dispatchEvent(new Event('historyRoleConfirm'));
                    } catch (e) {
                        console.warn('failed to trigger history role confirm', e);
                        // ensure flag cleared on failure
                        ignorePopRef.current = false;
                    }
                }
            } catch (err) {
                console.warn('popstate guard failed', err);
            }
        };
        try { window.addEventListener('popstate', onPopState); } catch { /* ignore */ }
        return () => { try { window.removeEventListener('popstate', onPopState); } catch { /* ignore */ } };
    }, []);

    // Router-level guard: also watch location changes (covers cases where popstate isn't fired
    // or when other code changes location directly). If the new URL maps to a different role
    // than the current activeRole, restore the current role URL and open the confirmation modal.
    useEffect(() => {
        try {
            const path = location && location.pathname ? location.pathname : '';
            const currentRole = activeRole;
            const targetIsAdmin = path.startsWith('/admin');
            const targetIsOwner = path.startsWith('/owner');
            const targetRole = targetIsAdmin ? 'admin' : (targetIsOwner ? 'owner' : null);

            if (ignorePopRef.current) return;

            if ((targetRole && targetRole !== currentRole) || (!targetRole && (currentRole === 'admin' || currentRole === 'owner'))) {
                try {
                    ignorePopRef.current = true;
                    try { window.__lastProgrammaticNav = Date.now(); } catch { /* ignore */ }
                    try { window.history.replaceState({ ...(window.history.state || {}), __programmatic: Date.now() }, '', window.location.href); } catch { /* ignore */ }
                    const prettyTarget = targetRole ? (targetRole === 'admin' ? 'Admin' : 'Owner') : 'User';
                    window.__historyRoleConfirm = { targetRole, prettyTarget };

                    let restoreUrl = '/feed';
                    if (currentRole === 'admin') restoreUrl = '/admin';
                    else if (currentRole === 'owner') restoreUrl = '/owner';
                    try { window.history.replaceState({ ...(window.history.state || {}), __programmatic: Date.now() }, '', restoreUrl); } catch { try { navigate(restoreUrl, { replace: true }); } catch { /* ignore */ } }

                    window.dispatchEvent(new Event('historyRoleConfirm'));
                } catch (e) {
                    console.debug('location guard failed', e);
                    ignorePopRef.current = false;
                }
            }
        } catch {
            /* ignore */
        }
    }, [location, activeRole, navigate]);

    useEffect(() => {
        const normalizeUser = (u = {}) => ({
            ...u,
            fullName: u.fullName || u.FullName || u.full_name || u.Fullname || u.name || u.HoTen || '',
            username: u.username || u.Username || u.user_name || u.UserName || u.email || '',
            email: u.email || u.Email || ''
        });

        const checkAuth = async () => {
            const token = (() => { try { return localStorage.getItem('authToken'); } catch { return null; } })();
            const persistedUserRaw = (() => { try { return localStorage.getItem('userData'); } catch { return null; } })();

            try {
                if (token) {
                    // Try to refresh user profile from backend
                    try {
                        const resp = await fetch(`${API_BASE_URL}/auth/me`, {
                            headers: { Authorization: `Bearer ${token}` }
                        });

                        if (resp.ok) {
                            const data = await resp.json();
                            const freshUser = data && data.data ? data.data : data || {};

                            // Ensure roles array and include default 'user' role when missing
                            const rolesArr = Array.isArray(freshUser.roles) ? [...freshUser.roles] : [];
                            const hasUserById = rolesArr.some(r => {
                                try { return (r && ((r.RoleID === 3) || (r.roleId === 3) || (Number(r.RoleID) === 3))); } catch { return false; }
                            });
                            const hasUserByName = rolesArr.some(r => {
                                const rn = (r && (r.roleName || r.RoleName || r.name || r.Role || '')).toString().toLowerCase();
                                return rn.includes('user');
                            });
                            if (!hasUserById && !hasUserByName) {
                                rolesArr.push({ roleName: 'User', RoleID: 3, name: 'user' });
                            }
                            freshUser.roles = rolesArr;

                            const normalized = normalizeUser(freshUser);
                            setUser(normalized);
                            try { localStorage.setItem('userData', JSON.stringify(normalized)); } catch (e) { console.warn('Could not persist userData', e); }

                            // Resolve active role preference
                            const roles = Array.isArray(freshUser.roles) ? freshUser.roles : [];
                            const highest = getHighestRole(roles);
                            let chosenRole = null;
                            try {
                                const persisted = (() => { try { return localStorage.getItem('activeRole'); } catch { return null; } })();
                                const persistedNorm = persisted ? persisted.toString().toLowerCase() : null;
                                if (persistedNorm) {
                                    const hasPersisted = roles.some(r => {
                                        const rn = (r.roleName || r.RoleName || r.name || r.Role || '').toString().toLowerCase();
                                        return rn.includes(persistedNorm) || persistedNorm.includes(rn);
                                    });
                                    if (hasPersisted) chosenRole = persistedNorm;
                                }
                            } catch { /* ignore */ }
                            if (!chosenRole) chosenRole = highest;
                            if (chosenRole) {
                                try { localStorage.setItem('activeRole', chosenRole); } catch { /* ignore */ }
                                setActiveRole(chosenRole);
                            }

                            const currentPath = (typeof window !== 'undefined' && window.location && window.location.pathname) ? window.location.pathname : '';
                            if (chosenRole === 'admin' && !currentPath.startsWith('/admin')) {
                                try { ignorePopRef.current = true; try { window.__lastProgrammaticNav = Date.now(); } catch { /* ignore */ } } catch { /* ignore */ }
                                try { window.location.replace('/admin'); } catch { try { navigate('/admin', { replace: true }); } catch { /* ignore */ } }
                                setTimeout(() => { try { ignorePopRef.current = false; } catch { /* ignore */ } }, 250);
                            } else if (chosenRole === 'owner' && !currentPath.startsWith('/owner')) {
                                try { ignorePopRef.current = true; try { window.__lastProgrammaticNav = Date.now(); } catch { /* ignore */ } } catch { /* ignore */ }
                                try { window.location.replace('/owner'); } catch { try { navigate('/owner', { replace: true }); } catch { /* ignore */ } }
                                setTimeout(() => { try { ignorePopRef.current = false; } catch { /* ignore */ } }, 250);
                            } else if (!chosenRole && (currentPath === '/' || currentPath === '')) {
                                try { ignorePopRef.current = true; try { window.__lastProgrammaticNav = Date.now(); } catch { /* ignore */ } } catch { /* ignore */ }
                                try { window.location.replace('/feed'); } catch { try { navigate('/feed', { replace: true }); } catch { /* ignore */ } }
                                setTimeout(() => { try { ignorePopRef.current = false; } catch { /* ignore */ } }, 250);
                            }
                        } else {
                            if (persistedUserRaw && persistedUserRaw !== 'undefined') {
                                try {
                                    const parsed = JSON.parse(persistedUserRaw);
                                    const normalized = normalizeUser(parsed);
                                    setUser(normalized);
                                } catch (e) { console.warn('Failed parsing persisted userData', e); }
                            }
                        }
                    } catch (err) {
                        console.warn('Failed to refresh user profile', err && (err.message || err));
                        if (persistedUserRaw && persistedUserRaw !== 'undefined') {
                            try {
                                const parsed = JSON.parse(persistedUserRaw);
                                const normalized = normalizeUser(parsed);
                                setUser(normalized);
                            } catch (e) { console.warn('Failed parsing persisted userData', e); }
                        }
                    }
                } else {
                    // No token: try to use persisted user if present
                    if (persistedUserRaw && persistedUserRaw !== 'undefined') {
                        try {
                            const parsed = JSON.parse(persistedUserRaw);
                            const normalized = normalizeUser(parsed);
                            setUser(normalized);
                        } catch (e) { console.warn('Failed parsing persisted userData', e); }
                    }
                }
            } catch (error) {
                console.error('Auth check failed:', error);
                try { localStorage.removeItem('authToken'); } catch { /* ignore */ }
                try { localStorage.removeItem('userData'); } catch { /* ignore */ }
            } finally {
                setIsLoading(false);
            }
        };

        // run auth check only once on mount — do NOT rerun on every location change
        if (!initializedRef.current) {
            initializedRef.current = true;
            checkAuth();
        }
    }, [navigate]);

    useEffect(() => {
        const onAuthExpired = (e) => {
            console.warn('Auth expired event received', e && e.detail);
            localStorage.removeItem('authToken');
            localStorage.removeItem('userData');
            setUser(null);
            // navigate to login
            try { window.location.replace('/login'); } catch { try { navigate('/login'); } catch { /* ignore */ } }
        };

        window.addEventListener('auth:expired', onAuthExpired);
        // listen to active role changes from UI components
        const onActiveRoleChanged = (ev) => {
            try {
                const payload = ev && ev.detail;
                let newRole = null;
                if (payload) {
                    if (typeof payload === 'string') newRole = payload;
                    else if (typeof payload === 'object') newRole = payload.role || payload.roleName || payload.name || null;
                }
                // persist user's explicit selection where possible
                try { if (newRole) localStorage.setItem('activeRole', newRole); } catch { /* ignore */ }
                setActiveRole(newRole);
            } catch { /* ignore */ }
        };
        window.addEventListener('activeRole:changed', onActiveRoleChanged);
        return () => {
            window.removeEventListener('auth:expired', onAuthExpired);
            window.removeEventListener('activeRole:changed', onActiveRoleChanged);
        };
    }, [navigate]);

    // history-role modal state: listens to custom event dispatched from popstate handler
    const { t } = useI18n();
    const [historyConfirm, setHistoryConfirm] = useState(null);
    const ignorePopRef = useRef(false);

    useEffect(() => {
        const onRequest = () => {
            try {
                const req = window.__historyRoleConfirm || null;
                if (!req) return;
                setHistoryConfirm(req);
            } catch { /* ignore */ }
        };
        try { window.addEventListener('historyRoleConfirm', onRequest); } catch { /* ignore */ }
        return () => { try { window.removeEventListener('historyRoleConfirm', onRequest); } catch { /* ignore */ } };
    }, []);

    const acceptHistoryChange = () => {
        const req = historyConfirm || (typeof window !== 'undefined' && window.__historyRoleConfirm) || null;
        try {
            console.debug('[AuthProvider] acceptHistoryChange', { req, activeRole: activeRoleRef.current });
        } catch { /* ignore */ }
        if (req) {
            const targetRole = req.targetRole;
            if (targetRole) {
                try { localStorage.setItem('activeRole', targetRole); } catch { /* ignore */ }
                setActiveRole(targetRole);
                try { window.dispatchEvent(new CustomEvent('activeRole:changed', { detail: { role: targetRole } })); } catch { /* ignore */ }
            } else {
                try { localStorage.removeItem('activeRole'); } catch { /* ignore */ }
                setActiveRole(null);
                try { window.dispatchEvent(new CustomEvent('activeRole:changed', { detail: { role: null } })); } catch { /* ignore */ }
            }
        }
        setHistoryConfirm(null);
        try { window.__historyRoleConfirm = null; } catch { /* ignore */ }
        // navigate to the requested target using hard replace (so back won't restore previous role)
        try {
            const req2 = req;
            if (req2 && req2.targetRole === 'admin') {
                window.location.replace('/admin');
                return;
            }
            if (req2 && req2.targetRole === 'owner') {
                window.location.replace('/owner');
                return;
            }
            // fallback: user/feed
            window.location.replace('/feed');
        } catch {
            // ensure the guard is cleared if navigation fails
            ignorePopRef.current = false;
        }
    };

    const declineHistoryChange = () => {
        try { console.debug('[AuthProvider] declineHistoryChange', { activeRole: activeRoleRef.current, historyConfirm }); } catch { /* ignore */ }
        const currentRole = activeRoleRef.current;
        if (currentRole === 'admin') window.location.replace('/admin');
        else if (currentRole === 'owner') window.location.replace('/owner');
        else window.location.replace('/feed');
        setHistoryConfirm(null);
        try { window.__historyRoleConfirm = null; } catch { /* ignore */ }
        // allow popstate handling again after a small delay
        setTimeout(() => { ignorePopRef.current = false; }, 50);
    };

    const login = async (identifier, password) => {
        try {
            // New OTP request flow: ask server to validate credentials and send OTP to email
            const response = await fetch(`${API_BASE_URL}/auth/login-otp-request`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ identifier, password })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Server will return an otpSessionId which the frontend should use to verify the code
                return { success: true, otpRequired: true, otpSessionId: data.data.otpSessionId, message: data.message };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, message: 'An error occurred during login' };
        }
    };

    // Passwordless: request a login code to be sent to email (no password required)
    const sendLoginCode = async (email) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/send-login-code`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });

            const data = await response.json();
            if (response.ok && data.success) {
                // Server will give otpSessionId and in dev may return the OTP when DEV_SHOW_OTP=true
                return { success: true, otpRequired: true, otpSessionId: data.data.otpSessionId, otp: data.data.otp };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('sendLoginCode error:', error);
            return { success: false, message: 'An error occurred while requesting the login code' };
        }
    };

    // Verify OTP and finalize login
    const verifyOtp = async (otpSessionId, code) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ otpSessionId, code })
            });

            const data = await response.json();
            if (response.ok && data.success) {
                localStorage.setItem('authToken', data.data.token);
                // Ensure login user object contains the default user role as well
                const loginUser = data.data.user || {};
                const loginRoles = Array.isArray(loginUser.roles) ? [...loginUser.roles] : [];
                const hasUserById = loginRoles.some(r => {
                    try { return (r && ((r.RoleID === 3) || (r.roleId === 3) || (Number(r.RoleID) === 3))); } catch { return false; }
                });
                const hasUserByName = loginRoles.some(r => {
                    const rn = (r && (r.roleName || r.RoleName || r.name || r.Role || '')).toString().toLowerCase();
                    return rn.includes('user');
                });
                if (!hasUserById && !hasUserByName) {
                    loginRoles.push({ roleName: 'User', RoleID: 3, name: 'user' });
                }
                loginUser.roles = loginRoles;
                localStorage.setItem('userData', JSON.stringify(loginUser));
                setUser(loginUser);

                // Persist a sensible activeRole on successful login: prefer server highest role
                try {
                    const highest = getHighestRole(Array.isArray(data.data.user.roles) ? data.data.user.roles : []);
                    if (highest) {
                        try { localStorage.setItem('activeRole', highest); } catch { /* ignore */ }
                        setActiveRole(highest);
                    } else {
                        try { localStorage.removeItem('activeRole'); } catch { /* ignore */ }
                        setActiveRole(null);
                    }
                } catch {
                    // ignore role persistence errors
                }

                // Role priority: admin -> owner -> others
                try {
                    const highest = getHighestRole(Array.isArray(data.data.user.roles) ? data.data.user.roles : []);
                    // prevent our own programmatic navigation from triggering the history modal
                    try { ignorePopRef.current = true; try { window.__lastProgrammaticNav = Date.now(); } catch { /* ignore */ } } catch { /* ignore */ }
                    if (highest === 'admin') {
                        try { window.location.replace('/admin'); } catch { try { navigate('/admin', { replace: true }); } catch { /* ignore */ } }
                    } else if (highest === 'owner') {
                        try { window.location.replace('/owner'); } catch { try { navigate('/owner', { replace: true }); } catch { /* ignore */ } }
                    } else {
                        try { window.location.replace('/feed'); } catch { try { navigate('/feed', { replace: true }); } catch { /* ignore */ } }
                    }
                    // clear the guard shortly after navigation completes
                    setTimeout(() => { try { ignorePopRef.current = false; } catch { /* ignore */ } }, 250);
                } catch (navErr) {
                    console.warn('Role-based navigation failed, falling back to /feed', navErr && navErr.message);
                    try { navigate('/feed'); } catch { /* ignore */ }
                    setTimeout(() => { try { ignorePopRef.current = false; } catch { /* ignore */ } }, 250);
                }

                return { success: true, user: data.data.user };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('Verify OTP error:', error);
            return { success: false, message: 'An error occurred while verifying OTP' };
        }
    };

        // account activation via token has been removed from this app (registrations create account immediately)

    const logout = () => {
        localStorage.removeItem('authToken');
        localStorage.removeItem('userData');
        // remove persisted activeRole on logout so next login starts with server default
        try { localStorage.removeItem('activeRole'); } catch { /* ignore */ }
        setUser(null);
    // Navigate to login page using hard replace so back doesn't restore protected pages
    try { window.location.replace('/login'); } catch { /* ignore */ }
    };

    const signup = async (userData) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData)
            });

            const data = await response.json();

            if (response.ok && data.success) {
                    // Persist sensible default role for newly created accounts
                    try {
                        const defaultRole = 'user';
                        try { localStorage.setItem('activeRole', defaultRole); } catch { /* ignore */ }
                        setActiveRole(defaultRole);
                        try { window.dispatchEvent(new CustomEvent('activeRole:changed', { detail: { role: defaultRole } })); } catch { /* ignore */ }
                    } catch (e) {
                        console.warn('Failed to persist default active role for new signup', e);
                    }

                    return { success: true, message: data.message };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('Signup error:', error);
            // More helpful message for network failures (e.g., backend not running)
            if (error && (error.message === 'Failed to fetch' || error.message.includes('NetworkError') || error.message.includes('connect'))) {
                return { success: false, message: `Không thể kết nối tới API (${API_BASE_URL}). Hãy đảm bảo backend đang chạy.` };
            }
            return { success: false, message: 'An error occurred during signup' };
        }
    };

    const forgotPassword = async (email) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                return { success: true, message: data.message };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('Forgot password error:', error);
            return { success: false, message: 'An error occurred while sending the password reset email' };
        }
    };

    const value = {
        user,
        setUser,
        isLoading,
        activeRole,
        setActiveRole,
        login,
        verifyOtp,
        sendLoginCode,
        logout,
        signup,
        forgotPassword
    };

    return (
        <AuthContext.Provider value={value}>
            {children}

            {historyConfirm && (
                <ConfirmModal
                    title={t('confirm.roleChangeTitle') || 'Xác nhận đổi vai trò'}
                    message={(t('confirm.roleChangeMessage') || 'Bạn vừa điều hướng tới trang {role}. Bạn có muốn đổi vai trò không?').replace('{role}', historyConfirm.prettyTarget)}
                    cancelLabel={t('common.cancel') || 'Hủy'}
                    confirmLabel={t('common.confirm') || 'Đồng ý'}
                    onCancel={declineHistoryChange}
                    onConfirm={acceptHistoryChange}
                />
            )}
        </AuthContext.Provider>
    );
};

export default AuthProvider;