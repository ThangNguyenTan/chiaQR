import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { findBankByBin, isEwalletBin } from '../data/banks';
import { BankPickerField } from './BankPickerField';
import { downloadTransferQrCardPng } from '../lib/export';
import { buildMemberColorMap, memberColorVars } from '../lib/memberColors';
import { DRAWER_VARIANTS } from '../lib/motion';
import { decodeQrFromImageFile } from '../lib/qrDecode';
import {
  buildVietQrPayload,
  generateVietQrDataUrl,
  parseVietQrPayload,
  sanitizeMemo,
} from '../lib/vietqr';
import type { Member, SavedSquad } from '../types/split';

interface MemberManagerProps {
  members: Member[];
  savedSquads: SavedSquad[];
  isPro: boolean;
  focusedMemberId: string | null;
  onAddMember: (name: string) => void;
  onUpdateMember: (id: string, patch: Partial<Member>) => void;
  onRemoveMember: (id: string) => void;
  onSaveCurrentSquad: (name: string) => void;
  onLoadSquad: (squad: SavedSquad) => void;
  onOpenPro: () => void;
}

export function MemberManager({
  members,
  savedSquads,
  isPro,
  focusedMemberId,
  onAddMember,
  onUpdateMember,
  onRemoveMember,
  onSaveCurrentSquad,
  onLoadSquad,
  onOpenPro,
}: MemberManagerProps) {
  const [newName, setNewName] = useState('');
  const [showAddInput, setShowAddInput] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [squadName, setSquadName] = useState('');
  const [showSaveSquad, setShowSaveSquad] = useState(false);

  const [decodingQr, setDecodingQr] = useState(false);
  const [qrDecodeError, setQrDecodeError] = useState<string | null>(null);
  const [reviewMemberId, setReviewMemberId] = useState<string | null>(null);
  const [upgradedQrUrl, setUpgradedQrUrl] = useState<string>('');

  useEffect(() => {
    if (focusedMemberId) {
      setExpandedId(focusedMemberId);
      setQrDecodeError(null);
    }
  }, [focusedMemberId]);

  useEffect(() => {
    if (expandedId && !members.some((m) => m.id === expandedId)) {
      setExpandedId(members[0]?.id ?? null);
    }
  }, [members, expandedId]);

  const colorMap = useMemo(() => buildMemberColorMap(members), [members]);

  const expandedMember = members.find((m) => m.id === expandedId) ?? null;

  useEffect(() => {
    let active = true;
    if (
      !expandedMember ||
      reviewMemberId !== expandedMember.id ||
      !expandedMember.bankBin ||
      !expandedMember.accountNumber?.trim()
    ) {
      setUpgradedQrUrl('');
      return;
    }

    try {
      const payload = buildVietQrPayload({
        bankBin: expandedMember.bankBin,
        accountNumber: expandedMember.accountNumber,
      });
      generateVietQrDataUrl(payload, 200).then((url) => {
        if (active) setUpgradedQrUrl(url);
      });
    } catch {
      if (active) setUpgradedQrUrl('');
    }

    return () => {
      active = false;
    };
  }, [
    expandedMember,
    reviewMemberId,
    expandedMember?.bankBin,
    expandedMember?.accountNumber,
  ]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddMember(trimmed);
    setNewName('');
    setShowAddInput(false);
  };

  const handleSaveSquadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = squadName.trim() || `Nhóm ${members.length} người`;
    onSaveCurrentSquad(trimmed);
    setSquadName('');
    setShowSaveSquad(false);
  };

  const handleUploadQrFile = async (
    member: Member,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDecodingQr(true);
    setQrDecodeError(null);

    try {
      const rawText = await decodeQrFromImageFile(file);
      const parsed = parseVietQrPayload(rawText);
      if (!parsed.ok) {
        setQrDecodeError(parsed.error);
        return;
      }

      onUpdateMember(member.id, {
        bankBin: parsed.data.bankBin,
        accountNumber: parsed.data.accountNumber,
        ...(parsed.data.accountName ? { accountName: parsed.data.accountName } : {}),
      });
      setReviewMemberId(member.id);
    } catch (err) {
      setQrDecodeError(
        err instanceof Error ? err.message : 'Không thể đọc ảnh QR này.',
      );
    } finally {
      setDecodingQr(false);
    }
  };

  const handleDownloadUpgradedCard = async (member: Member) => {
    if (!upgradedQrUrl || !member.bankBin || !member.accountNumber) return;
    const bank = findBankByBin(member.bankBin);
    await downloadTransferQrCardPng({
      qrDataUrl: upgradedQrUrl,
      fromName: 'ChiaQR',
      toName: member.name,
      bankCode: bank?.code ?? member.bankBin,
      accountNumber: member.accountNumber,
      accountName: member.accountName,
      filename: `ChiaQR-The-${sanitizeMemo(member.name) || 'nhan-tien'}.png`,
    });
  };

  return (
    <section id="member-section" className="workspace-panel" aria-labelledby="members-heading">
      <div className="block-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span className="step-num" aria-hidden="true">1</span>
          <h2 id="members-heading" className="block-title">
            Thành viên ({members.length})
          </h2>
        </div>

        {members.length > 0 && (
          <button
            type="button"
            className="link-btn"
            onClick={() => setShowSaveSquad((prev) => !prev)}
          >
            {showSaveSquad ? 'Đóng' : 'Lưu nhóm'}
          </button>
        )}
      </div>

      {showSaveSquad && (
        <form
          onSubmit={handleSaveSquadSubmit}
          className="inset-drawer"
          style={{ marginTop: 0, marginBottom: '14px' }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <label htmlFor="squad-name-input" className="sr-only">
              Tên nhóm để lưu
            </label>
            <input
              id="squad-name-input"
              type="text"
              className="text-input"
              style={{ flex: '1 1 200px' }}
              placeholder="Ví dụ: Hội Pickleball Thứ 5"
              value={squadName}
              onChange={(e) => setSquadName(e.target.value)}
            />
            <button type="submit" className="btn btn-solid btn-sm">
              Lưu đội
            </button>
          </div>
          {!isPro && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Bản miễn phí lưu tối đa 1 đội (6 người).{' '}
              <button
                type="button"
                onClick={onOpenPro}
                style={{
                  border: 'none',
                  background: 'none',
                  padding: 0,
                  color: 'var(--text-primary)',
                  fontWeight: 700,
                  textDecoration: 'underline',
                }}
              >
                Mở khóa Pro
              </button>
            </span>
          )}
        </form>
      )}

      {savedSquads.length > 0 && (
        <div className="chip-row" style={{ marginBottom: '12px' }}>
          {savedSquads.map((sq) => (
            <button
              key={sq.id}
              type="button"
              className="chip-toggle"
              onClick={() => onLoadSquad(sq)}
            >
              {sq.name} ({sq.members.length})
            </button>
          ))}
        </div>
      )}

      <div className="member-bar">
        {members.map((member) => {
          const hasBank = Boolean(member.bankBin && member.accountNumber?.trim());
          const isOpen = expandedId === member.id;
          const colorStyle = memberColorVars(colorMap.get(member.id));
          const initial = member.name.trim().charAt(0).toUpperCase() || '?';

          return (
            <button
              key={member.id}
              id={`member-row-${member.id}`}
              type="button"
              className={`member-chip ${isOpen ? 'is-open' : ''}`}
              aria-expanded={isOpen}
              onClick={() => {
                setExpandedId(isOpen ? null : member.id);
                setQrDecodeError(null);
              }}
            >
              <span
                className="member-chip-avatar mc-avatar"
                style={colorStyle}
                aria-hidden="true"
              >
                {initial}
              </span>
              <span
                className={isOpen ? undefined : 'mc-name'}
                style={isOpen ? undefined : colorStyle}
              >
                {member.name}
              </span>
              {hasBank && <span className="stk-dot" title="Đã gắn STK" />}
            </button>
          );
        })}

        {members.length >= 2 && (
          <button
            type="button"
            className="link-btn"
            onClick={() => setShowAddInput((prev) => !prev)}
          >
            {showAddInput ? 'Đóng' : '+ Thêm người'}
          </button>
        )}
      </div>

      <p style={{ margin: '16px 0 0', fontSize: '13px', lineHeight: 1.55, color: 'var(--text-muted)' }}>
        {members.length === 0
          ? 'Nhập tên từng người tham gia bên dưới. Sau đó chạm vào tên để gắn STK ngân hàng.'
          : 'Chạm vào tên để gắn STK hoặc tải ảnh QR ngân hàng.'}
      </p>

      <AnimatePresence initial={false}>
        {(showAddInput || members.length < 2) && (
          <motion.form
            key="add-member-drawer"
            variants={DRAWER_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            onSubmit={handleAdd}
            className="inset-drawer"
          >
            <div className="member-add-row">
              <label htmlFor="new-member-name" className="sr-only">
                Tên thành viên mới
              </label>
              <input
                id="new-member-name"
                type="text"
                className="text-input"
                placeholder="Tên thành viên (vd: An, Bình)..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-solid btn-sm"
                disabled={!newName.trim()}
              >
                Thêm
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false} mode="wait">
        {expandedMember && (
          <motion.div
            key={expandedMember.id}
            variants={DRAWER_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="inset-drawer"
            id="member-drawer"
          >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <strong style={{ fontSize: '14px' }}>
              Tài khoản nhận của {expandedMember.name}
            </strong>
            <div style={{ display: 'flex', gap: '4px' }}>
              {members.length > 1 && (
                <button
                  type="button"
                  className="link-btn link-btn-danger"
                  onClick={() => onRemoveMember(expandedMember.id)}
                >
                  Xóa thành viên
                </button>
              )}
              <button
                type="button"
                className="link-btn"
                onClick={() => setExpandedId(null)}
              >
                Đóng
              </button>
            </div>
          </div>

          {/* Upload Existing Bank QR */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
              paddingBottom: '4px',
            }}
          >
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Tự điền ngân hàng &amp; STK từ ảnh QR sẵn có
            </div>
            <label className="btn btn-outline btn-sm">
              <span>{decodingQr ? 'Đang đọc mã QR...' : 'Tải ảnh QR ngân hàng'}</span>
              <input
                id={`qr-upload-${expandedMember.id}`}
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={decodingQr}
                onChange={(e) => handleUploadQrFile(expandedMember, e)}
              />
            </label>
          </div>

          {qrDecodeError && (
            <div className="status-pill status-negative" role="alert">
              {qrDecodeError}
            </div>
          )}

          {/* Review & Upgraded ChiaQR Preview */}
          {reviewMemberId === expandedMember.id && (
            <div
              style={{
                padding: '16px',
                borderRadius: '14px',
                backgroundColor: 'var(--bg-card)',
                display: 'grid',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <span className="status-pill status-positive">Đã đọc từ ảnh QR</span>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setReviewMemberId(null)}
                >
                  Đã kiểm tra đúng
                </button>
              </div>

              <div className="transfer-qr-grid" style={{ marginTop: 0 }}>
                <div className="qr-frame" style={{ width: '112px', height: '112px' }}>
                  {upgradedQrUrl ? (
                    <img
                      src={upgradedQrUrl}
                      alt={`Thẻ VietQR mới của ${expandedMember.name}`}
                      width={96}
                      height={96}
                    />
                  ) : (
                    <span style={{ fontSize: '12px', color: '#454745' }}>Đang tạo...</span>
                  )}
                </div>

                <div style={{ display: 'grid', gap: '6px' }}>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    Kiểm tra lại ngân hàng, STK và tên chủ TK bên dưới. ChiaQR đã tạo sẵn mã
                    chuẩn mới cho bạn.
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={!upgradedQrUrl}
                      onClick={() => handleDownloadUpgradedCard(expandedMember)}
                    >
                      Tải thẻ QR mới
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="member-form-grid">
            <div className="field-group">
              <label htmlFor={`name-${expandedMember.id}`} className="field-label">
                Tên hiển thị
              </label>
              <input
                id={`name-${expandedMember.id}`}
                type="text"
                className="text-input"
                value={expandedMember.name}
                onChange={(e) =>
                  onUpdateMember(expandedMember.id, { name: e.target.value })
                }
              />
            </div>

            <BankPickerField
              id={`bank-select-${expandedMember.id}`}
              label="Ngân hàng / Ví nhận"
              value={expandedMember.bankBin ?? ''}
              onChange={(bin) =>
                onUpdateMember(expandedMember.id, {
                  bankBin: bin || undefined,
                })
              }
            />
          </div>

          <div className="member-form-grid">
            <div className="field-group">
              <label htmlFor={`stk-${expandedMember.id}`} className="field-label">
                {isEwalletBin(expandedMember.bankBin) ? 'Số tài khoản / SĐT ví' : 'Số tài khoản'}
              </label>
              <input
                id={`stk-${expandedMember.id}`}
                type="text"
                inputMode="numeric"
                className="text-input mono-code"
                placeholder={
                  isEwalletBin(expandedMember.bankBin)
                    ? '0901234567 hoặc mã QR ví'
                    : '0901234567'
                }
                value={expandedMember.accountNumber ?? ''}
                onChange={(e) =>
                  onUpdateMember(expandedMember.id, {
                    accountNumber: e.target.value.replace(/[^a-zA-Z0-9]/g, ''),
                  })
                }
              />
            </div>

            <div className="field-group">
              <label htmlFor={`acc-name-${expandedMember.id}`} className="field-label">
                Tên chủ tài khoản (tùy chọn)
              </label>
              <input
                id={`acc-name-${expandedMember.id}`}
                type="text"
                className="text-input"
                placeholder="NGUYEN VAN A"
                value={expandedMember.accountName ?? ''}
                onChange={(e) =>
                  onUpdateMember(expandedMember.id, { accountName: e.target.value })
                }
              />
            </div>
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
