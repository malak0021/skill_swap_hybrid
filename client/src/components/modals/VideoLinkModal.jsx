import { Link2 } from 'lucide-react';
import { Button, Input, Modal } from '../ui';
import './modals.css';

export default function VideoLinkModal({
  open,
  videoLink,
  onChange,
  onCancel,
  onAttach,
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      size="sm"
      title="Share Educational Video Link"
      description="Enter a link to a tutorial or lecture (YouTube, Vimeo, Google Drive, etc.)."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button type="button" icon={Link2} onClick={onAttach}>Attach Link</Button>
        </>
      }
    >
      <Input
        label="Video URL"
        type="url"
        placeholder="https://www.youtube.com/watch?v=..."
        value={videoLink}
        onChange={(e) => onChange(e.target.value)}
      />
    </Modal>
  );
}
