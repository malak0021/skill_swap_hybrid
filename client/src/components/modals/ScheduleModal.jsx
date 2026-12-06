import { useMemo } from 'react';
import { Calendar, ExternalLink } from 'lucide-react';
import { Button, Input, Modal, Select } from '../ui';
import { MEET_HELPER_URL, validateMeetingUrl } from '../../utils/meetingUrl';
import { getTimeZoneOptions, isValidTimeZone } from '../../utils/timezones';
import './modals.css';

export default function ScheduleModal({
  swap,
  scheduleForm,
  onFormChange,
  onClose,
  onSubmit,
}) {
  // Instant feedback while typing; the server re-validates on save.
  const meetingError = useMemo(() => {
    const link = scheduleForm.meetingLink;
    if (!link || !link.trim()) return '';
    const result = validateMeetingUrl(link);
    return result.valid ? '' : result.reason;
  }, [scheduleForm.meetingLink]);

  const timeZoneOptions = useMemo(
    () => getTimeZoneOptions(scheduleForm.sessionTimeZone),
    [scheduleForm.sessionTimeZone]
  );
  const timeZoneError = isValidTimeZone(scheduleForm.sessionTimeZone) ? '' : 'Please choose a time zone.';

  return (
    <Modal
      open={Boolean(swap)}
      onClose={onClose}
      title="Schedule Session"
      description={swap ? `Agree on a meeting time and real meeting link with ${swap.partner?.name}.` : undefined}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="scheduleForm" icon={Calendar} disabled={Boolean(meetingError) || Boolean(timeZoneError)}>Save Schedule</Button>
        </>
      }
    >
      {swap && (
        <form id="scheduleForm" onSubmit={onSubmit} className="modal-stack">
          <Input
            label="Date"
            type="date"
            required
            value={scheduleForm.sessionDate}
            onChange={(e) => onFormChange({ ...scheduleForm, sessionDate: e.target.value })}
          />

          <Input
            label="Time"
            type="time"
            required
            value={scheduleForm.sessionTime}
            onChange={(e) => onFormChange({ ...scheduleForm, sessionTime: e.target.value })}
          />

          <Select
            label="Time Zone"
            required
            error={timeZoneError}
            hint="The date and time above are in this time zone. Your partner will also see the time converted to their own zone."
            value={scheduleForm.sessionTimeZone || ''}
            onChange={(e) => onFormChange({ ...scheduleForm, sessionTimeZone: e.target.value })}
          >
            {timeZoneOptions.map((tz) => (
              <option key={tz.value} value={tz.value}>{tz.label}</option>
            ))}
          </Select>

          <Select
            label="Meeting Duration (Agenda Exact Target)"
            value={scheduleForm.sessionDuration}
            onChange={(e) => onFormChange({ ...scheduleForm, sessionDuration: Number(e.target.value) })}
          >
            <option value={30}>30 Minutes</option>
            <option value={45}>45 Minutes</option>
            <option value={60}>60 Minutes (Standard)</option>
            <option value={90}>90 Minutes</option>
          </Select>

          <div className="modal-meet-helper">
            <div className="modal-meet-top">
              <span className="modal-meet-title">Create Real Google Meet Room</span>
              <a
                href={MEET_HELPER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-meet-btn"
              >
                <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
                <span>Open meet.google.com/new</span>
              </a>
            </div>
            <p className="modal-meet-note">
              Google Calendar OAuth is not configured on this server. Open Google Meet above, copy the generated room URL, and paste it below.
            </p>
          </div>

          <Input
            label="Meeting URL"
            type="text"
            inputMode="url"
            autoComplete="off"
            error={meetingError}
            hint="Paste the room link you created, e.g. https://meet.google.com/abc-defg-hij"
            placeholder="https://meet.google.com/abc-defg-hij"
            value={scheduleForm.meetingLink}
            onChange={(e) => onFormChange({ ...scheduleForm, meetingLink: e.target.value })}
          />
        </form>
      )}
    </Modal>
  );
}