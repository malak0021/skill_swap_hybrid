import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { AGE_LIMITS } from '../config/constants';
import { parseAge, parseSkillList } from '../utils/validators';

function toFormValues(user) {
  return {
    name: user?.name || '',
    email: user?.email || '',
    avatar: user?.avatar || '',
    faculty: user?.faculty || '',
    bio: user?.bio || '',
    age: user?.age !== undefined && user?.age !== null ? user.age : '',
    hourlyRate: user?.hourlyRate ?? 0,
    skillsToTeach: (user?.skillsToTeach || []).join(', '),
    skillsToLearn: (user?.skillsToLearn || []).join(', '),
  };
}

/** Profile editing form: local draft state + save. */
export function useProfileForm({ currentUser, setCurrentUser, refresh, showToast, handleUnauthorized }) {
  const [profileForm, setProfileForm] = useState(() => toFormValues(currentUser));
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);

  // Reset the draft when a different user signs in.
  useEffect(() => {
    if (currentUser) setProfileForm(toFormValues(currentUser));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaveSuccess(false);

    const ageResult = parseAge(profileForm.age);
    if (!profileForm.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email.trim())) { showToast('Please enter a valid email address.', 'error'); return; }
    if (!parseSkillList(profileForm.skillsToTeach).length || !parseSkillList(profileForm.skillsToLearn).length) { showToast('Please fill in both Skills I Can Teach and Skills I Want to Learn.', 'error'); return; }
    if (!ageResult.valid) {
      showToast(
        `Please enter a valid age as a positive whole number between ${AGE_LIMITS.min} and ${AGE_LIMITS.max}.`,
        'error'
      );
      return;
    }

    try {
      setProfileSaving(true);
      const data = await api.updateProfile(currentUser.id, {
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
        avatar: profileForm.avatar,
        faculty: profileForm.faculty.trim(),
        bio: profileForm.bio.trim(),
        age: ageResult.value,
        hourlyRate: Number(profileForm.hourlyRate) || 0,
        skillsToTeach: parseSkillList(profileForm.skillsToTeach),
        skillsToLearn: parseSkillList(profileForm.skillsToLearn),
      });

      setCurrentUser(data.user);
      setProfileSaveSuccess(true);
      setTimeout(() => setProfileSaveSuccess(false), 3500);
      showToast('Profile updated successfully.');
      refresh(currentUser.id);
    } catch (err) {
      if (!handleUnauthorized(err)) {
        showToast(err.message || 'Failed to update profile.', 'error');
      }
    } finally {
      setProfileSaving(false);
    }
  };

  return { profileForm, setProfileForm, profileSaveSuccess, profileSaving, handleSaveProfile };
}
