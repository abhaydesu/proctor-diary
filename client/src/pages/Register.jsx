import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

/* ── helpers ──────────────────────────────────────────────────────────── */
const STEPS = ['Identity', 'Family & Contact', 'Photo & Review'];

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload  = () => resolve(reader.result);
    reader.onerror = reject;
  });

/* ── component ────────────────────────────────────────────────────────── */
const Register = () => {
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Role selector (student vs proctor)
  const [role, setRole] = useState('student');

  // ── Step 1 — Identity ────────────────────────────────────────────────
  const [name, setName]           = useState('');
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [usn, setUsn]             = useState('');
  const [dob, setDob]             = useState('');
  const [semester, setSemester]   = useState(1);

  // ── Step 2 — Family & Contact ────────────────────────────────────────
  const [motherName, setMotherName]         = useState('');
  const [motherOcc, setMotherOcc]           = useState('');
  const [fatherName, setFatherName]         = useState('');
  const [fatherOcc, setFatherOcc]           = useState('');
  const [permAddr, setPermAddr]             = useState('');
  const [localAddr, setLocalAddr]           = useState('');
  const [studentPhone, setStudentPhone]     = useState('');
  const [parentPhone, setParentPhone]       = useState('');
  const [parentEmail, setParentEmail]       = useState('');
  const [guardianPhone, setGuardianPhone]   = useState('');
  const [guardianEmail, setGuardianEmail]   = useState('');

  // ── Step 3 — Photo ───────────────────────────────────────────────────
  const [imageFile, setImageFile]   = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  /* ── handlers ───────────────────────────────────────────────────────── */
  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    const preview = URL.createObjectURL(file);
    setImagePreview(preview);
  };

  const nextStep = (e) => {
    e.preventDefault();
    setError('');
    setStep(s => s + 1);
  };

  const prevStep = () => setStep(s => s - 1);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let imageBase64 = '';
      if (imageFile) {
        imageBase64 = await fileToBase64(imageFile);
      }

      const payload = { name, email, password, role };

      if (role === 'student') {
        payload.usn             = usn.toUpperCase();
        payload.dob             = dob;
        payload.currentSemester = parseInt(semester, 10);
        payload.parents = {
          mother: { name: motherName, occupation: motherOcc },
          father: { name: fatherName, occupation: fatherOcc },
        };
        payload.address = { permanent: permAddr, local: localAddr };
        payload.contacts = {
          student:  { phone: studentPhone,  email },
          parent:   { phone: parentPhone,   email: parentEmail },
          guardian: { phone: guardianPhone, email: guardianEmail },
        };
        payload.imageBase64 = imageBase64;
      }

      await register(payload);
      navigate('/');
    } catch (err) {
      setError(err?.response?.data?.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  /* ── render helpers ──────────────────────────────────────────────────── */
  const StepIndicator = () => (
    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2.5rem', alignItems: 'center' }}>
      {STEPS.map((label, i) => (
        <React.Fragment key={i}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              background: i < step ? 'var(--primary-color)' : i === step ? '#000' : 'var(--surface-alt)',
              color: i <= step ? '#fff' : 'var(--text-muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.8rem', fontWeight: 700,
              border: i === step ? '2px solid #000' : '1px solid var(--border-color)',
              transition: 'all 0.3s ease',
            }}>
              {i < step ? '✓' : i + 1}
            </div>
            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: i === step ? '#000' : 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
              {label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div style={{ flex: 1, height: 2, background: i < step ? 'var(--primary-color)' : 'var(--border-color)', marginBottom: '1.2rem', transition: 'background 0.3s ease' }} />
          )}
        </React.Fragment>
      ))}
    </div>
  );

  /* ── step 0: identity ─────────────────────────────────────────────── */
  const renderStep0 = () => (
    <form onSubmit={nextStep}>
      <div className="form-group">
        <label htmlFor="reg-role">I am registering as</label>
        <select id="reg-role" value={role} onChange={e => { setRole(e.target.value); }}>
          <option value="student">Student</option>
          <option value="proctor">Proctor / Faculty</option>
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="reg-name">Full Name</label>
        <input id="reg-name" type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="As per official records" autoComplete="name" />
      </div>

      <div className="form-group">
        <label htmlFor="reg-email">Email Address</label>
        <input id="reg-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Institutional email" autoComplete="email" />
      </div>

      <div className="form-group">
        <label htmlFor="reg-password">Password</label>
        <input id="reg-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Min. 8 characters" autoComplete="new-password" />
      </div>

      {role === 'student' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label htmlFor="reg-usn">USN</label>
              <input id="reg-usn" type="text" value={usn} onChange={e => setUsn(e.target.value)} required placeholder="e.g. 1VT22CS001" style={{ textTransform: 'uppercase' }} />
            </div>
            <div className="form-group">
              <label htmlFor="reg-sem">Current Semester</label>
              <select id="reg-sem" value={semester} onChange={e => setSemester(e.target.value)}>
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-dob">Date of Birth</label>
            <input id="reg-dob" type="date" value={dob} onChange={e => setDob(e.target.value)} required max={new Date().toISOString().split('T')[0]} />
          </div>
        </>
      )}

      {role === 'proctor' && (
        <div style={{ background: 'var(--surface-alt)', border: '1px solid var(--border-color)', borderRadius: 8, padding: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          ℹ️ Your account will be visible to the super-admin who will assign students to you.
        </div>
      )}

      <button type="submit" className="btn-primary">
        {role === 'proctor' ? 'Complete Registration →' : 'Next: Family Details →'}
      </button>
    </form>
  );

  /* ── step 1: family & contact ─────────────────────────────────────── */
  const renderStep1 = () => (
    <form onSubmit={nextStep}>
      <p className="label-text" style={{ marginBottom: '1.5rem', color: 'var(--text-muted)' }}>Parent Information</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="form-group">
          <label htmlFor="reg-mname">Mother's Name</label>
          <input id="reg-mname" type="text" value={motherName} onChange={e => setMotherName(e.target.value)} required placeholder="Full name" />
        </div>
        <div className="form-group">
          <label htmlFor="reg-mocc">Mother's Occupation</label>
          <input id="reg-mocc" type="text" value={motherOcc} onChange={e => setMotherOcc(e.target.value)} required placeholder="e.g. Teacher" />
        </div>
        <div className="form-group">
          <label htmlFor="reg-fname">Father's Name</label>
          <input id="reg-fname" type="text" value={fatherName} onChange={e => setFatherName(e.target.value)} required placeholder="Full name" />
        </div>
        <div className="form-group">
          <label htmlFor="reg-focc">Father's Occupation</label>
          <input id="reg-focc" type="text" value={fatherOcc} onChange={e => setFatherOcc(e.target.value)} required placeholder="e.g. Engineer" />
        </div>
      </div>

      <p className="label-text" style={{ margin: '1rem 0 1.5rem', color: 'var(--text-muted)' }}>Address</p>

      <div className="form-group">
        <label htmlFor="reg-paddr">Permanent Address</label>
        <textarea id="reg-paddr" value={permAddr} onChange={e => setPermAddr(e.target.value)} required placeholder="Full permanent address with PIN code" style={{ minHeight: 72 }} />
      </div>
      <div className="form-group">
        <label htmlFor="reg-laddr">Local / Hostel Address</label>
        <textarea id="reg-laddr" value={localAddr} onChange={e => setLocalAddr(e.target.value)} required placeholder="Current residential address near campus" style={{ minHeight: 72 }} />
      </div>

      <p className="label-text" style={{ margin: '1rem 0 1.5rem', color: 'var(--text-muted)' }}>Contact Numbers & Emails</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="form-group">
          <label htmlFor="reg-sphone">Student Phone</label>
          <input id="reg-sphone" type="tel" value={studentPhone} onChange={e => setStudentPhone(e.target.value)} required placeholder="+91 XXXXX XXXXX" />
        </div>
        <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ width: '100%' }}>
            <label>Student Email</label>
            <input type="text" value={email} disabled style={{ background: 'var(--surface-alt)', color: 'var(--text-muted)' }} />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="reg-pphone">Parent Phone</label>
          <input id="reg-pphone" type="tel" value={parentPhone} onChange={e => setParentPhone(e.target.value)} required placeholder="+91 XXXXX XXXXX" />
        </div>
        <div className="form-group">
          <label htmlFor="reg-pemail">Parent Email</label>
          <input id="reg-pemail" type="email" value={parentEmail} onChange={e => setParentEmail(e.target.value)} placeholder="parent@gmail.com" />
        </div>
        <div className="form-group">
          <label htmlFor="reg-gphone">Guardian Phone</label>
          <input id="reg-gphone" type="tel" value={guardianPhone} onChange={e => setGuardianPhone(e.target.value)} placeholder="+91 XXXXX XXXXX" />
        </div>
        <div className="form-group">
          <label htmlFor="reg-gemail">Guardian Email</label>
          <input id="reg-gemail" type="email" value={guardianEmail} onChange={e => setGuardianEmail(e.target.value)} placeholder="guardian@gmail.com" />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
        <button type="button" onClick={prevStep} className="btn-secondary" style={{ flex: 1 }}>← Back</button>
        <button type="submit" className="btn-primary" style={{ flex: 2 }}>Next: Photo & Review →</button>
      </div>
    </form>
  );

  /* ── step 2: photo & review ─────────────────────────────────────────── */
  const renderStep2 = () => (
    <form onSubmit={handleSubmit}>
      {/* Photo upload */}
      <div className="form-group" style={{ marginBottom: '2rem' }}>
        <label>Profile Photo</label>
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          border: '2px dashed var(--border-color)', borderRadius: 12,
          padding: '1.5rem', gap: '1rem', cursor: 'pointer',
          background: 'var(--surface-alt)',
          transition: 'border-color 0.2s ease',
        }}
          onClick={() => document.getElementById('reg-image').click()}
        >
          {imagePreview ? (
            <img src={imagePreview} alt="Preview" style={{ width: 100, height: 100, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary-color)' }} />
          ) : (
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
              📷
            </div>
          )}
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            {imageFile ? imageFile.name : 'Click to upload photo (JPG, PNG)'}
          </span>
        </div>
        <input id="reg-image" type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
      </div>

      {/* Summary */}
      <div style={{ background: 'var(--surface-alt)', border: '1px solid var(--border-color)', borderRadius: 10, padding: '1.25rem', marginBottom: '2rem', fontSize: '0.875rem' }}>
        <p className="label-text" style={{ marginBottom: '0.75rem' }}>Registration Summary</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem 1.5rem', color: 'var(--text-muted)', lineHeight: 1.8 }}>
          <span><strong style={{ color: '#000' }}>Name:</strong> {name}</span>
          <span><strong style={{ color: '#000' }}>USN:</strong> {usn?.toUpperCase()}</span>
          <span><strong style={{ color: '#000' }}>Email:</strong> {email}</span>
          <span><strong style={{ color: '#000' }}>Semester:</strong> {semester}</span>
          <span><strong style={{ color: '#000' }}>DOB:</strong> {dob}</span>
          <span><strong style={{ color: '#000' }}>Mother:</strong> {motherName}</span>
          <span><strong style={{ color: '#000' }}>Father:</strong> {fatherName}</span>
          <span><strong style={{ color: '#000' }}>Student Phone:</strong> {studentPhone}</span>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#b91c1c', padding: '0.875rem', borderRadius: 6, border: '1px solid #fecaca', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: '1rem' }}>
        <button type="button" onClick={prevStep} className="btn-secondary" style={{ flex: 1 }}>← Back</button>
        <button type="submit" className="btn-primary" style={{ flex: 2 }} disabled={loading}>
          {loading ? 'Registering…' : 'Complete Registration ✓'}
        </button>
      </div>
    </form>
  );

  /* ── proctor fast-register ────────────────────────────────────────── */
  const handleProctorSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({ name, email, password, role: 'proctor' });
      navigate('/');
    } catch (err) {
      setError(err?.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  /* ── layout ───────────────────────────────────────────────────────── */
  return (
    <div className="auth-wrapper" style={{ alignItems: 'flex-start', paddingTop: '3rem', paddingBottom: '3rem' }}>
      <div className="auth-content" style={{ maxWidth: role === 'student' && step > 0 ? 680 : 420 }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <img src="/logo.png" alt="DSI Logo" className="auth-logo" />
          <h2 style={{ fontSize: '1.6rem', marginBottom: '0.2rem' }}>Create Account</h2>
          <p className="label-text" style={{ color: 'var(--text-muted)' }}>
            {role === 'proctor' ? 'Faculty registration' : `Step ${step + 1} of ${STEPS.length} — ${STEPS[step]}`}
          </p>
        </div>

        {role === 'student' && <StepIndicator />}

        {error && step < 2 && (
          <div style={{ background: '#fef2f2', color: '#b91c1c', padding: '0.875rem', borderRadius: 6, border: '1px solid #fecaca', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        {/* Proctor: single-step form */}
        {role === 'proctor' ? (
          <form onSubmit={handleProctorSubmit}>
            <div className="form-group">
              <label htmlFor="reg-role2">I am registering as</label>
              <select id="reg-role2" value={role} onChange={e => setRole(e.target.value)}>
                <option value="student">Student</option>
                <option value="proctor">Proctor / Faculty</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="reg-name2">Full Name</label>
              <input id="reg-name2" type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="As per official records" />
            </div>
            <div className="form-group">
              <label htmlFor="reg-email2">Email Address</label>
              <input id="reg-email2" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Institutional email" />
            </div>
            <div className="form-group">
              <label htmlFor="reg-pass2">Password</label>
              <input id="reg-pass2" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Min. 8 characters" />
            </div>
            <div style={{ background: 'var(--surface-alt)', border: '1px solid var(--border-color)', borderRadius: 8, padding: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              ℹ️ After registration you'll appear in the super-admin panel for student assignments.
            </div>
            {error && (
              <div style={{ background: '#fef2f2', color: '#b91c1c', padding: '0.875rem', borderRadius: 6, border: '1px solid #fecaca', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
                {error}
              </div>
            )}
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Registering…' : 'Complete Registration'}
            </button>
          </form>
        ) : (
          <>
            {step === 0 && renderStep0()}
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
          </>
        )}

        <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Already registered? <Link to="/login" className="black-link">Sign In</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
