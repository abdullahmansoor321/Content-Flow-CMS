const User = require('../models/User');

// GET /users/me - fetch own profile
async function getMe(req, res) {
  try {
    if (!req.profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    res.json(req.profile);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// POST /users - create profile (with first-user-admin logic)
async function createUser(req, res) {
  try {
    const { uid, email, fullName, dateOfBirth, phone, address, department } = req.body;
    if (!uid || !email) return res.status(400).json({ error: 'uid and email required' });

    const existing = await User.findOne({ uid });
    if (existing) return res.status(409).json({ error: 'Profile already exists' });

    // Check if this is the first user
    const userCount = await User.countDocuments();
    const role = userCount === 0 ? 'admin' : 'user';
    const isSuper = userCount === 0; // first user becomes super-admin

    const user = new User({ 
      uid, 
      email, 
      fullName, 
      dateOfBirth, 
      phone, 
      address, 
      role, 
      isSuper,
      department 
    });
    await user.save();
    res.status(201).json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// PUT /users/:uid - update own profile (or admin can update any)
async function updateUser(req, res) {
  try {
    const targetUid = req.params.uid;
    const isAdmin = req.profile && req.profile.role === 'admin';
    const isOwnProfile = req.user.uid === targetUid;

    if (!isOwnProfile && !isAdmin) {
      return res.status(403).json({ error: 'Can only update own profile unless admin' });
    }

    const updates = { ...req.body };
    // Prevent role changes through this endpoint
    delete updates.role;
    delete updates.uid;

    const user = await User.findOneAndUpdate({ uid: targetUid }, updates, { new: true });
    if (!user) return res.status(404).json({ error: 'Profile not found' });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// GET /users/list - admin only, list all users
async function listUsers(req, res) {
  try {
    const users = await User.find().select('-_id uid email fullName role isSuper createdAt').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// PUT /users/promote/:uid - admin only, promote user to admin
async function promoteUser(req, res) {
  try {
    const targetUid = req.params.uid;
    const user = await User.findOneAndUpdate(
      { uid: targetUid }, 
      { role: 'admin' }, 
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User promoted to admin', user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// PUT /users/demote/:uid - admin only, demote admin to user
async function demoteUser(req, res) {
  try {
    const targetUid = req.params.uid;
    
    // Prevent self-demotion
    if (req.user.uid === targetUid) {
      return res.status(400).json({ error: 'Cannot demote yourself' });
    }

    const target = await User.findOne({ uid: targetUid });
    if (!target) return res.status(404).json({ error: 'User not found' });

    // Prevent demoting the super-admin
    if (target.isSuper) {
      return res.status(403).json({ error: 'Cannot demote the super-admin' });
    }

    const user = await User.findOneAndUpdate(
      { uid: targetUid }, 
      { role: 'user' }, 
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User demoted to user', user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = {
  getMe,
  createUser,
  updateUser,
  listUsers,
  promoteUser,
  demoteUser,
};
