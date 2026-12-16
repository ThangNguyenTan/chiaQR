import { useState } from 'react';
import { X } from 'lucide-react';
import { buildRoomInviteUrl, decodeContributionHash } from '../lib/shareUrl';
import type { GuestContribution, SplitSession } from '../types/split';
import { AnimatedModal } from './AnimatedModal';

interface InviteRoomModalProps {
  open: boolean;
  session: SplitSession;
  onClose: () => void;
  onOpenJoinPreview: () => void;
  onMergeContribution: (contribution: GuestContribution) => void;
  onNotify: (msg: string) => void;
}

export function InviteRoomModal({
  open,
  session,
  onClose,
  onOpenJoinPreview,
  onMergeContribution,
  onNotify,
}: InviteRoomModalProps) {
  const [replyInput, setReplyInput] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);

  const inviteUrl = buildRoomInviteUrl(session);

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      onNotify('Đã sao chép link mời vào phòng. Gửi vào nhóm Zalo nhé.');
    } catch {
      onNotify('Không thể sao chép tự động.');
    }
  };

  const handleMergeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = replyInput.trim();
    if (!raw) return;

    const hashIdx = raw.indexOf('#r=');
    const normalized = hashIdx >= 0 ? raw.slice(hashIdx) : `#r=${raw}`;
    const decoded = decodeContributionHash(normalized);

    if (decoded.error || !decoded.contribution) {
      setReplyError(
        decoded.error ?? 'Đường dẫn phản hồi không hợp lệ hoặc bị thiếu dữ liệu.',
      );
      return;
    }

    setReplyError(null);
    setReplyInput('');
    onMergeContribution(decoded.contribution);
    onClose();
  };

  return (
    <AnimatedModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="invite-modal-title"
    >
      <div className="modal-header">
          <div>
            <h2 id="invite-modal-title" className="section-heading">
              Mời bạn vào phòng: {session.title}
            </h2>
            <p className="section-subheading">
              Gửi link mời để bạn bè tự điền khoản đã ứng và STK nhận tiền, rồi gộp về phòng
              của bạn.
            </p>
          </div>
          <button
            type="button"
            className="link-btn"
            aria-label="Đóng cửa sổ"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="inset-drawer" style={{ marginTop: 0, marginBottom: '16px' }}>
          <div style={{ fontWeight: 700, fontSize: '15px' }}>
            1. Gửi link mời vào nhóm Zalo
          </div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Khi bạn bè mở link này, họ sẽ được hỏi 3 bước nhanh: tên trong nhóm, khoản đã ứng
            trước, và ảnh QR / STK ngân hàng.
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyInvite}>
              Sao chép link mời vào phòng
            </button>
            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={async () => {
                  try {
                    await navigator.share({
                      title: `Mời vào phòng ${session.title} trên ChiaQR`,
                      text: `Vào phòng "${session.title}" để điền khoản đã ứng và STK nhận tiền nhé:`,
                      url: inviteUrl,
                    });
                  } catch {
                    // User cancelled native share sheet
                  }
                }}
              >
                Chia sẻ trực tiếp
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                onClose();
                onOpenJoinPreview();
              }}
            >
              Mở thử màn hình mời
            </button>
          </div>
        </div>

        <form onSubmit={handleMergeSubmit} className="inset-drawer" style={{ marginTop: 0 }}>
          <label htmlFor="reply-link-input" style={{ fontWeight: 700, fontSize: '15px' }}>
            2. Nhận phản hồi từ bạn bè
          </label>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Dán đường dẫn bạn bè gửi lại từ Zalo vào đây để tự động cập nhật khoản chi &amp; STK
            vào phòng.
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              id="reply-link-input"
              type="text"
              className="text-input"
              style={{ flex: '1 1 220px' }}
              placeholder="Dán link phản hồi bạn bè gửi lại từ Zalo..."
              value={replyInput}
              onChange={(e) => setReplyInput(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={async () => {
                try {
                  const text = await navigator.clipboard.readText();
                  if (text.trim()) {
                    setReplyInput(text.trim());
                    setReplyError(null);
                  } else {
                    onNotify('Bộ nhớ tạm đang trống.');
                  }
                } catch {
                  onNotify('Trình duyệt không cho phép đọc clipboard, hãy dán thủ công.');
                }
              }}
            >
              Dán link
            </button>
            <button
              type="submit"
              className="btn btn-solid btn-sm"
              disabled={!replyInput.trim()}
            >
              Gộp vào phòng
            </button>
          </div>
          {replyError && (
            <div className="status-pill status-negative" role="alert">
              {replyError}
            </div>
          )}
        </form>
    </AnimatedModal>
  );
}
