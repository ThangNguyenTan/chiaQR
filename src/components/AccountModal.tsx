import { useEffect, useState } from 'react';
import { CloudCheck, SignOut } from '@phosphor-icons/react';
import { X } from 'lucide-react';
import { isEwalletBin } from '../data/banks';
import type { UserProfile } from '../lib/cloudDb';
import { AnimatedModal } from './AnimatedModal';
import { BankPickerField } from './BankPickerField';

interface AccountModalProps {
  open: boolean;
  email: string;
  profile: UserProfile | null;
  onClose: () => void;
  onSaveProfile: (patch: Partial<Omit<UserProfile, 'id'>>) => Promise<UserProfile | null>;
  onSignOut: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AccountModal({
  open,
  email,
  profile,
  onClose,
  onSaveProfile,
  onSignOut,
  onNotify,
}: AccountModalProps) {
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [bankBin, setBankBin] = useState(profile?.bankBin ?? '');
  const [accountNumber, setAccountNumber] = useState(profile?.accountNumber ?? '');
  const [accountName, setAccountName] = useState(profile?.accountName ?? '');
  const [saving, setSaving] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [profile?.avatarUrl]);

  useEffect(() => {
    if (!open || !profile) return;
    setDisplayName(profile.displayName ?? '');
    setBankBin(profile.bankBin ?? '');
    setAccountNumber(profile.accountNumber ?? '');
    setAccountName(profile.accountName ?? '');
  }, [open, profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSaveProfile({
      displayName: displayName.trim() || email.split('@')[0] || 'Bạn',
      bankBin: bankBin || undefined,
      accountNumber: accountNumber.trim() || undefined,
      accountName: accountName.trim() || undefined,
    });
    setSaving(false);
    onNotify('Đã lưu hồ sơ ngân hàng lên PostgreSQL.');
    onClose();
  };

  const initial = (displayName || email || 'U').trim().charAt(0).toUpperCase();

  return (
    <AnimatedModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="account-modal-title"
      className="modal-card"
    >
      <div className="modal-header">
        <div>
          <h2 id="account-modal-title" className="section-heading" style={{ fontSize: '20px' }}>
            Tài khoản của bạn
          </h2>
          <p className="section-subheading">
            Thông tin mặc định để tự điền nhanh khi bạn tạo phòng mới.
          </p>
        </div>
        <button type="button" className="link-btn" aria-label="Đóng" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="account-header-card">
        {profile?.avatarUrl && !avatarFailed ? (
          <img
            src={profile.avatarUrl}
            alt={displayName || email}
            referrerPolicy="no-referrer"
            className="nav-account-avatar"
            style={{ width: '44px', height: '44px' }}
            onError={() => setAvatarFailed(true)}
          />
        ) : (
          <span
            className="nav-account-avatar"
            style={{ width: '44px', height: '44px', fontSize: '16px' }}
            aria-hidden="true"
          >
            {initial}
          </span>
        )}

        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: '15px' }}>
            {profile?.displayName || email.split('@')[0]}
          </div>
          <div
            style={{
              fontSize: '13px',
              color: 'var(--text-muted)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {email}
          </div>
        </div>

        <span className="status-pill status-positive">
          <CloudCheck size={14} weight="bold" aria-hidden="true" />
          PostgreSQL
        </span>
      </div>

      <form onSubmit={handleSave} style={{ display: 'grid', gap: '14px', marginTop: '18px' }}>
        <div className="field-group">
          <label htmlFor="acc-profile-name" className="field-label">
            Tên hiển thị mặc định
          </label>
          <input
            id="acc-profile-name"
            type="text"
            className="text-input"
            placeholder="Ví dụ: Thắng"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>

        <BankPickerField
          id="acc-profile-bank"
          label="Ngân hàng / Ví nhận mặc định"
          value={bankBin}
          onChange={setBankBin}
        />

        <div className="member-form-grid">
          <div className="field-group">
            <label htmlFor="acc-profile-stk" className="field-label">
              {isEwalletBin(bankBin) ? 'Số tài khoản / SĐT ví' : 'Số tài khoản'}
            </label>
            <input
              id="acc-profile-stk"
              type="text"
              inputMode="numeric"
              className="text-input mono-code"
              placeholder={
                isEwalletBin(bankBin) ? '0901234567 hoặc mã QR ví' : '0901234567'
              }
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))}
            />
          </div>

          <div className="field-group">
            <label htmlFor="acc-profile-holder" className="field-label">
              Tên chủ tài khoản
            </label>
            <input
              id="acc-profile-holder"
              type="text"
              className="text-input"
              placeholder="NGUYEN VAN A"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
            />
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            marginTop: '6px',
          }}
        >
          <button
            type="button"
            className="link-btn link-btn-danger"
            onClick={async () => {
              await onSignOut();
              onNotify('Đã đăng xuất.');
              onClose();
            }}
          >
            <SignOut size={16} aria-hidden="true" />
            Đăng xuất
          </button>

          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
          </button>
        </div>
      </form>
    </AnimatedModal>
  );
}
