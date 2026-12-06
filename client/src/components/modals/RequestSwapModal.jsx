import { Handshake } from 'lucide-react';
import { Button, Modal, Select, Textarea } from '../ui';
import './modals.css';

export default function RequestSwapModal({
  targetStudent,
  currentUser,
  swapForm,
  onFormChange,
  onClose,
  onSubmit,
}) {
  return (
    <Modal
      open={Boolean(targetStudent)}
      onClose={onClose}
      title="Request Skill Swap"
      description={
        targetStudent
          ? `Propose a reciprocal skill exchange with ${targetStudent.name} (Age: ${targetStudent.age ?? '—'}).`
          : undefined
      }
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="requestSwapForm" icon={Handshake}>Send Proposal</Button>
        </>
      }
    >
      {targetStudent && (
        <form id="requestSwapForm" onSubmit={onSubmit} className="modal-stack">
          <Select
            label="Skill You Offer to Teach"
            required
            value={swapForm.skillOffered}
            onChange={(e) => onFormChange({ ...swapForm, skillOffered: e.target.value })}
          >
            <option value="">Select a skill...</option>
            {(currentUser.skillsToTeach || []).map((s, idx) => (
              <option key={idx} value={s}>{s}</option>
            ))}
          </Select>

          <Select
            label="Skill You Want to Learn"
            required
            value={swapForm.skillWanted}
            onChange={(e) => onFormChange({ ...swapForm, skillWanted: e.target.value })}
          >
            <option value="">Select a skill...</option>
            {(targetStudent.skillsToTeach || []).map((s, idx) => (
              <option key={idx} value={s}>{s}</option>
            ))}
          </Select>

          <div className="request-mode-picker">
            <label className="request-mode-option"><input type="radio" name="exchangeMode" value="credits" checked={(swapForm.exchangeMode || 'credits') === 'credits'} onChange={() => onFormChange({ ...swapForm, exchangeMode: 'credits' })} /><span><strong>Skill Exchange</strong><small>Earn 10 credits when the teaching session is completed.</small></span></label>
            <label className="request-mode-option"><input type="radio" name="exchangeMode" value="paid" checked={swapForm.exchangeMode === 'paid'} onChange={() => onFormChange({ ...swapForm, exchangeMode: 'paid' })} /><span><strong>Paid Session</strong><small>Provider rate: {Number(targetStudent.hourlyRate || 0)} EGP/hour. Pay from your Skill Swap Wallet. 10% platform fee is included.</small></span></label>
          </div>
          <Textarea
            label="Proposal Note"
            rows={3}
            value={swapForm.note}
            onChange={(e) => onFormChange({ ...swapForm, note: e.target.value })}
          />
        </form>
      )}
    </Modal>
  );
}
