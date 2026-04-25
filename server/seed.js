/**
 * Seed script — generates:
 *   1 super_admin
 *   5 proctors
 *   20 students (with full profiles + random semester assignments)
 *
 * Usage:  node seed.js
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from './models/User.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/proctor-diary';

// ─── Mock Data ───────────────────────────────────────────────────────────────

const proctorData = [
  { name: 'Dr. Ramesh Kulkarni',   email: 'ramesh.k@vtu.edu.in' },
  { name: 'Prof. Sunitha Naidu',   email: 'sunitha.n@vtu.edu.in' },
  { name: 'Dr. Arvind Sharma',     email: 'arvind.s@vtu.edu.in' },
  { name: 'Prof. Meena Iyer',      email: 'meena.i@vtu.edu.in' },
  { name: 'Dr. Kiran Shetty',      email: 'kiran.sh@vtu.edu.in' },
];

const studentTemplates = [
  { name: 'Aarav Mehta',         usn: '1VT22CS001', sem: 3, motherName: 'Priya Mehta',       fatherName: 'Rajesh Mehta',       mo: 'Teacher',       fo: 'Engineer',    city: 'Bengaluru' },
  { name: 'Sneha Patil',         usn: '1VT22CS002', sem: 4, motherName: 'Kavitha Patil',     fatherName: 'Suresh Patil',       mo: 'Homemaker',     fo: 'Farmer',      city: 'Hubli' },
  { name: 'Rohan Nair',          usn: '1VT22CS003', sem: 5, motherName: 'Lekha Nair',        fatherName: 'Mohan Nair',         mo: 'Nurse',         fo: 'Accountant',  city: 'Mysuru' },
  { name: 'Priya Desai',         usn: '1VT22CS004', sem: 3, motherName: 'Asha Desai',        fatherName: 'Vijay Desai',        mo: 'Doctor',        fo: 'Businessman', city: 'Mangaluru' },
  { name: 'Karthik Reddy',       usn: '1VT22CS005', sem: 4, motherName: 'Sujatha Reddy',    fatherName: 'Nagaraju Reddy',     mo: 'Homemaker',     fo: 'Police',      city: 'Kalaburagi' },
  { name: 'Anjali Singh',        usn: '1VT22CS006', sem: 6, motherName: 'Sunita Singh',      fatherName: 'Ramesh Singh',       mo: 'Teacher',       fo: 'Government',  city: 'Bengaluru' },
  { name: 'Mohammed Farhan',     usn: '1VT22CS007', sem: 3, motherName: 'Zainab Farhan',     fatherName: 'Imran Farhan',       mo: 'Homemaker',     fo: 'Merchant',    city: 'Belagavi' },
  { name: 'Deepika Verma',       usn: '1VT22CS008', sem: 5, motherName: 'Rekha Verma',       fatherName: 'Sunil Verma',        mo: 'LIC Agent',     fo: 'Engineer',    city: 'Shivamogga' },
  { name: 'Aditya Kumar',        usn: '1VT22CS009', sem: 4, motherName: 'Mala Kumar',        fatherName: 'Ashok Kumar',        mo: 'Homemaker',     fo: 'Lawyer',      city: 'Mysuru' },
  { name: 'Pooja Hegde',         usn: '1VT22CS010', sem: 6, motherName: 'Usha Hegde',        fatherName: 'Dinesh Hegde',       mo: 'Teacher',       fo: 'Retired',     city: 'Dharwad' },
  { name: 'Siddharth Joshi',     usn: '1VT22CS011', sem: 3, motherName: 'Anita Joshi',       fatherName: 'Prakash Joshi',      mo: 'Homemaker',     fo: 'Shop Owner',  city: 'Vijayapura' },
  { name: 'Nithya Krishnan',     usn: '1VT22CS012', sem: 4, motherName: 'Vani Krishnan',     fatherName: 'Suresh Krishnan',    mo: 'Homemaker',     fo: 'Engineer',    city: 'Bengaluru' },
  { name: 'Vivek Gowda',         usn: '1VT22CS013', sem: 5, motherName: 'Shakuntala Gowda', fatherName: 'Lokesh Gowda',       mo: 'Farmer',        fo: 'Farmer',      city: 'Hassan' },
  { name: 'Lakshmi Bhat',        usn: '1VT22CS014', sem: 3, motherName: 'Kamala Bhat',       fatherName: 'Raghu Bhat',         mo: 'Homemaker',     fo: 'Accountant',  city: 'Udupi' },
  { name: 'Rahul Mishra',        usn: '1VT22CS015', sem: 4, motherName: 'Savita Mishra',     fatherName: 'Anil Mishra',        mo: 'Homemaker',     fo: 'Railway',     city: 'Bengaluru' },
  { name: 'Kavya Srinivas',      usn: '1VT22CS016', sem: 6, motherName: 'Hema Srinivas',     fatherName: 'Gopal Srinivas',     mo: 'Teacher',       fo: 'Government',  city: 'Tumkur' },
  { name: 'Harshith Nagaraj',    usn: '1VT22CS017', sem: 3, motherName: 'Sumathi Nagaraj',  fatherName: 'Ravi Nagaraj',       mo: 'Homemaker',     fo: 'Electrician', city: 'Ramanagara' },
  { name: 'Tanvi Kulkarni',      usn: '1VT22CS018', sem: 5, motherName: 'Smita Kulkarni',   fatherName: 'Santosh Kulkarni',   mo: 'Nurse',         fo: 'Engineer',    city: 'Belagavi' },
  { name: 'Bhavya Patel',        usn: '1VT22CS019', sem: 4, motherName: 'Hansa Patel',       fatherName: 'Bharat Patel',       mo: 'Homemaker',     fo: 'Merchant',    city: 'Bengaluru' },
  { name: 'Sanjay Rao',          usn: '1VT22CS020', sem: 7, motherName: 'Rohini Rao',        fatherName: 'Venkatesh Rao',      mo: 'Bank Manager',  fo: 'Professor',   city: 'Bengaluru' },
];

const randomPhone = () => `+91 ${Math.floor(6000000000 + Math.random() * 3999999999)}`;
const randomDob = (minAge = 18, maxAge = 24) => {
  const now = new Date();
  const age = Math.floor(Math.random() * (maxAge - minAge + 1) + minAge);
  return new Date(now.getFullYear() - age, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1);
};

// ─── Seed Function ────────────────────────────────────────────────────────────

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅  Connected to MongoDB');

  // Wipe existing data
  await User.deleteMany({});
  console.log('🗑   Cleared User collection');

  const defaultPassword = 'Password@123';
  const adminPassword   = 'Admin@123';

  // ── 1. Super Admin ──────────────────────────────────────────────────
  await User.create({
    name: 'Super Admin',
    email: 'admin@proctordiary.com',
    password: adminPassword,
    role: 'super_admin',
  });
  console.log('👤  Super admin created → admin@proctordiary.com / Admin@123');

  // ── 2. Proctors ─────────────────────────────────────────────────────
  const proctorList = [];
  for (const p of proctorData) {
    const proctor = await User.create({
      ...p,
      password: defaultPassword,
      role: 'proctor',
    });
    proctorList.push(proctor);
  }
  console.log(`👤  ${proctorList.length} proctors created (password: Password@123)`);

  // ── 3. Students ─────────────────────────────────────────────────────
  const studentList = [];
  for (const t of studentTemplates) {
    const sem = t.sem;
    // Assign current semester proctor randomly (and also previous semesters)
    const assignments = [];
    for (let s = 1; s <= sem; s++) {
      const proctor = proctorList[Math.floor(Math.random() * proctorList.length)];
      assignments.push({ semester: s, proctorId: proctor._id });
    }

    await User.create({
      name: t.name,
      email: `${t.usn.toLowerCase()}@student.vtu.edu.in`,
      password: defaultPassword,
      role: 'student',
      usn: t.usn,
      dob: randomDob(),
      currentSemester: sem,
      parents: {
        mother: { name: t.motherName, occupation: t.mo },
        father: { name: t.fatherName, occupation: t.fo },
      },
      address: {
        permanent: `${Math.floor(Math.random() * 999) + 1}, MG Road, ${t.city}, Karnataka`,
        local:     `PG No. ${Math.floor(Math.random() * 50) + 1}, Near College, Bengaluru - 560001`,
      },
      contacts: {
        student:  { phone: randomPhone(), email: `${t.usn.toLowerCase()}@student.vtu.edu.in` },
        parent:   { phone: randomPhone(), email: `parent.${t.usn.toLowerCase()}@gmail.com` },
        guardian: { phone: randomPhone(), email: `guardian.${t.usn.toLowerCase()}@gmail.com` },
      },
      proctorAssignments: assignments,
    });
  }

  console.log(`🎓  ${studentTemplates.length} students created (password: Password@123)`);

  console.log('\n✅  Seeding complete!');
  console.log('─────────────────────────────────────────');
  console.log('Admin login:   admin@proctordiary.com / Admin@123');
  console.log('Proctor login: ramesh.k@vtu.edu.in / Password@123');
  console.log('Student login: 1vt22cs001@student.vtu.edu.in / Password@123');
  console.log('─────────────────────────────────────────\n');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
