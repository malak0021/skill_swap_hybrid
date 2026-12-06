import { useRef } from 'react';
import { AlertCircle, CheckCircle2, Save, Camera, UserRound } from 'lucide-react';
import { Button, Card, Input, Textarea } from '../ui';
import './profile.css';

export default function ProfileView({ currentUser, profileForm, onFormChange, onSaveProfile, profileSaveSuccess, saving }) {
  const fileRef = useRef(null);
  const missingAge = currentUser.age === null || currentUser.age === undefined || currentUser.age === '';
  const handleAvatar = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { window.alert('Please choose an image file.'); return; }
    if (file.size > 2 * 1024 * 1024) { window.alert('Profile image must be 2 MB or smaller.'); return; }
    const reader = new FileReader();
    reader.onload = () => onFormChange({ ...profileForm, avatar: String(reader.result || '') });
    reader.readAsDataURL(file);
  };

  return (
    <Card padding="lg" className="prof-card">
      <div className="prof-head">
        <div><h2 className="prof-title">My Profile</h2><p className="prof-subtitle">Manage your account, profile photo, and skills.</p></div>
        <Button type="submit" form="profileForm" loading={saving} icon={Save}>{saving ? 'Saving...' : 'Save Profile'}</Button>
      </div>
      {missingAge && <div className="prof-alert-info" role="status"><AlertCircle size={16} /><span>Please add your age (16–100) to complete your student profile.</span></div>}
      {profileSaveSuccess && <div className="prof-alert-success" role="status"><CheckCircle2 size={16} /><span>Profile saved successfully.</span></div>}
      <form id="profileForm" onSubmit={onSaveProfile} className="prof-form">
        <div className="prof-avatar-editor">
          <div className="prof-avatar-preview">{profileForm.avatar ? <img src={profileForm.avatar} alt="Profile preview" /> : <UserRound size={34} />}</div>
          <div><strong>Profile photo</strong><p>Choose a clear image (JPG, PNG or WEBP, up to 2 MB).</p><input ref={fileRef} type="file" accept="image/*" onChange={handleAvatar} hidden /><Button type="button" variant="secondary" size="sm" icon={Camera} onClick={() => fileRef.current?.click()}>Upload photo</Button>{profileForm.avatar && <Button type="button" variant="ghost" size="sm" onClick={() => onFormChange({ ...profileForm, avatar: '' })}>Remove</Button>}</div>
        </div>
        <Input label="Email Address" type="email" required value={profileForm.email} placeholder="name@example.com" onChange={(e) => onFormChange({ ...profileForm, email: e.target.value })} hint="Your updated email will be used the next time you sign in." />
        <div className="prof-row">
          <Input label="Full Name" type="text" required value={profileForm.name} onChange={(e) => onFormChange({ ...profileForm, name: e.target.value })} />
          <Input label="Age (Years)" type="number" min="16" max="100" step="1" placeholder="e.g. 21" value={profileForm.age} onChange={(e) => onFormChange({ ...profileForm, age: e.target.value })} />
        </div>
        <Input label="Session Price (EGP per hour)" type="number" min="0" max="100000" step="10" placeholder="e.g. 150" hint="Set 0 if you offer free paid-mode sessions; Credits exchange is also available." value={profileForm.hourlyRate ?? 0} onChange={(e) => onFormChange({ ...profileForm, hourlyRate: e.target.value })} />
        <Input label="Faculty & University Department" type="text" placeholder="e.g. Faculty of Engineering / Computer Science" value={profileForm.faculty} onChange={(e) => onFormChange({ ...profileForm, faculty: e.target.value })} />
        <Textarea label="Short Bio" rows={3} placeholder="Tell your peers what you are passionate about..." value={profileForm.bio} onChange={(e) => onFormChange({ ...profileForm, bio: e.target.value })} />
        <div className="prof-skill-panel is-teach"><Input label="Skills I Can Teach (Comma-separated)" type="text" required placeholder="e.g. Photoshop, UI Design, Python Basics" value={profileForm.skillsToTeach} onChange={(e) => onFormChange({ ...profileForm, skillsToTeach: e.target.value })} hint="Required — add at least one skill." /></div>
        <div className="prof-skill-panel is-learn"><Input label="Skills I Want to Learn (Comma-separated)" type="text" required placeholder="e.g. Excel & Data Analysis, Spanish, React" value={profileForm.skillsToLearn} onChange={(e) => onFormChange({ ...profileForm, skillsToLearn: e.target.value })} hint="Required — add at least one skill." /></div>
      </form>
    </Card>
  );
}
