// Middleware to require specific role(s)
function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.profile) {
      return res.status(403).json({ error: 'Profile required' });
    }

    const userRole = req.profile.role;
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    
    if (!roles.includes(userRole)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
}

module.exports = requireRole;
