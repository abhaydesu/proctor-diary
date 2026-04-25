import User from '../models/User.js';
import jwt from 'jsonwebtoken';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'secret', {
    expiresIn: '30d',
  });
};

const buildUserResponse = (user, token) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  usn: user.usn,
  dob: user.dob,
  currentSemester: user.currentSemester,
  parents: user.parents,
  address: user.address,
  contacts: user.contacts,
  imageBase64: user.imageBase64,
  proctorAssignments: user.proctorAssignments,
  token,
});

export const registerUser = async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    usn,
    dob,
    currentSemester,
    parents,
    address,
    contacts,
    imageBase64,
  } = req.body;

  const emailLower = email.toLowerCase();

  try {
    const userExists = await User.findOne({ email: emailLower });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Check USN uniqueness for students
    if (role === 'student' && usn) {
      const usnExists = await User.findOne({ usn });
      if (usnExists) {
        return res.status(400).json({ message: 'USN already registered' });
      }
    }

    const userObj = {
      name,
      email: emailLower,
      password,
      role: role || 'student',
    };

    if (role === 'student') {
      if (usn) userObj.usn = usn.toUpperCase();
      if (dob) userObj.dob = dob;
      if (currentSemester) userObj.currentSemester = currentSemester;
      if (parents) userObj.parents = parents;
      if (address) userObj.address = address;
      if (contacts) userObj.contacts = contacts;
      if (imageBase64) userObj.imageBase64 = imageBase64;
      userObj.proctorAssignments = [];
    }

    const user = await User.create(userObj);

    if (user) {
      const populatedUser = await User.findById(user._id).populate('proctorAssignments.proctorId', 'name email');
      res.status(201).json(buildUserResponse(populatedUser, generateToken(user._id)));
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const authUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email: email.toLowerCase() }).populate('proctorAssignments.proctorId', 'name email');

    if (user && (await user.matchPassword(password))) {
      res.json(buildUserResponse(user, generateToken(user._id)));
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
