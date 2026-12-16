import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { buildMemberColorMap, memberColorVars } from '../lib/memberColors';
import {
  SPRING_POP,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
  STEP_SLIDE_VARIANTS,
} from '../lib/motion';
import { findBankByBin, isEwalletBin } from '../data/banks';
import { BankPickerField } from './BankPickerField';
import { decodeQrFromImageFile } from '../lib/qrDecode';
import { getExpenseTotal } from '../lib/settlement';
import { buildContributionUrl } from '../lib/shareUrl';
import { formatVnd, parseVietQrPayload } from '../lib/vietqr';
import type { Expense, GuestContribution, Member, SplitSession } from '../types/split';
import { VndInput } from './VndInput';

interface RoomJoinWizardProps {
  session: SplitSession | null;
  linkError: string | null;
  isPreview?: boolean;
  onExitPreview?: () => void;
  onApplyDirect?: (contribution: GuestContribution) => void;
  onCreateNew: () => void;
  onNotify: (msg: string) => void;
}

export function RoomJoinWizard({
  session,
  linkError,
  isPreview,
  onExitPreview,
  onApplyDirect,
  onCreateNew,
  onNotify,
}: RoomJoinWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [direction, setDirection] = useState<number>(1);
  const goStep = (next: 1 | 2 | 3 | 4) => {
    setDirection(next >= step ? 1 : -1);
    setStep(next);
  };
  const [identityMode, setIdentityMode] = useState<'existing' | 'new'>('existing');
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    () => session?.members[0]?.id ?? '',
  );
  const [newName, setNewName] = useState('');

  const [hasPaid, setHasPaid] = useState<boolean>(false);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [addedExpenses, setAddedExpenses] = useState<Expense[]>([]);
  const [expError, setExpError] = useState<string | null>(null);

  const [bankBin, setBankBin] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [decodingQr, setDecodingQr] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  const paidByMember = useMemo(() => {
    const map = new Map<string, number>();
    if (!session) return map;
    for (const exp of session.expenses) {
      map.set(exp.paidById, (map.get(exp.paidById) ?? 0) + getExpenseTotal(exp));
    }
    return map;
  }, [session]);

  const colorMap = useMemo(
    () => buildMemberColorMap(session?.members ?? []),
    [session?.members],
  );

  const totalRoomSpend = useMemo(() => {
    if (!session) return 0;
    return session.expenses.reduce((sum, e) => sum + getExpenseTotal(e), 0);
  }, [session]);

  if (linkError || !session) {
    return (
      <main className="container" style={{ paddingBlock: '48px', maxWidth: '620px' }}>
        <div className="signature-card" style={{ textAlign: 'center' }}>
          <h1 className="section-heading">Liên kết mời vào phòng không hợp lệ</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            {linkError ?? 'Không tìm thấy dữ liệu phòng từ liên kết này.'}
          </p>
          <button type="button" className="btn btn-primary" onClick={onCreateNew}>
            Tạo phòng chia tiền mới
          </button>
        </div>
      </main>
    );
  }

  const existingMember = session.members.find((m) => m.id === selectedMemberId);
  const resolvedName =
    identityMode === 'new'
      ? newName.trim()
      : existingMember?.name ?? session.members[0]?.name ?? 'Bạn';

  const resolvedMemberId =
    identityMode === 'new'
      ? `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      : existingMember?.id ?? session.members[0]?.id ?? `m-${Date.now()}`;

  const handleSelectExisting = (m: Member) => {
    setIdentityMode('existing');
    setSelectedMemberId(m.id);
    setBankBin(m.bankBin ?? '');
    setAccountNumber(m.accountNumber ?? '');
    setAccountName(m.accountName ?? '');
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount.replace(/[^\d]/g, '')) || 0;
    if (!expTitle.trim()) {
      setExpError('Vui lòng nhập tên khoản bạn đã trả.');
      return;
    }
    if (amt <= 0) {
      setExpError('Số tiền phải lớn hơn 0đ.');
      return;
    }
    setExpError(null);
    const participantIds = session.members.map((m) => m.id);
    if (identityMode === 'new') {
      participantIds.push(resolvedMemberId);
    }
    setAddedExpenses((prev) => [
      ...prev,
      {
        id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: expTitle.trim(),
        amount: amt,
        paidById: resolvedMemberId,
        splitMode: 'equal',
        participantIds,
        tag: 'other',
      },
    ]);
    setExpTitle('');
    setExpAmount('');
  };

  const handleUploadQr = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDecodingQr(true);
    setQrError(null);
    try {
      const raw = await decodeQrFromImageFile(file);
      const parsed = parseVietQrPayload(raw);
      if (!parsed.ok) {
        setQrError(parsed.error);
        return;
      }
      setBankBin(parsed.data.bankBin);
      setAccountNumber(parsed.data.accountNumber);
      if (parsed.data.accountName) {
        setAccountName(parsed.data.accountName);
      }
      onNotify('Đã tự điền thông tin ngân hàng từ ảnh QR.');
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Không đọc được ảnh QR.');
    } finally {
      setDecodingQr(false);
    }
  };

  const buildContribution = (): GuestContribution => ({
    sessionId: session.id,
    roomTitle: session.title,
    isNewMember: identityMode === 'new',
    member: {
      id: resolvedMemberId,
      name: resolvedName || 'Thành viên mới',
      ...(bankBin ? { bankBin } : {}),
      ...(accountNumber.trim() ? { accountNumber: accountNumber.trim() } : {}),
      ...(accountName.trim() ? { accountName: accountName.trim() } : {}),
    },
    addedExpenses: hasPaid ? addedExpenses : [],
  });

  const handleCopyReply = async () => {
    const contribution = buildContribution();
    const url = buildContributionUrl(contribution);
    try {
      await navigator.clipboard.writeText(url);
      onNotify('Đã sao chép link cập nhật. Gửi link này lại cho chủ phòng nhé.');
    } catch {
      onNotify('Không thể sao chép tự động.');
    }
  };

  const selectedBankInfo = findBankByBin(bankBin);
  const progressWidth = step === 1 ? 33 : step === 2 ? 66 : 100;

  return (
    <main className="container" style={{ paddingBlock: '20px 56px', maxWidth: '640px' }}>
      {isPreview && onExitPreview && (
        <div style={{ marginBottom: '12px' }}>
          <button type="button" className="link-btn" onClick={onExitPreview}>
            &lt;- Quay lại phòng của bạn
          </button>
        </div>
      )}

      <div className="signature-card">
        <div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
            THAM GIA PHÒNG CHIA TIỀN
          </div>
          <h1 className="section-heading" style={{ fontSize: '26px', marginTop: '4px' }}>
            {session.title}
          </h1>
        </div>

        <div className="wizard-room-banner">
          <span>
            <strong>{session.members.length}</strong> thành viên
          </span>
          <span>
            <strong>{session.expenses.length}</strong> khoản chi
          </span>
          <span>
            Tổng hiện tại:{' '}
            <strong className="amount-num">{formatVnd(totalRoomSpend)}</strong>
          </span>
        </div>

        <div className="wizard-progress">
          <div className="wizard-progress-labels">
            <span className={step === 1 ? 'is-active' : 'is-done'}>1. Danh tính</span>
            <span className={step === 2 ? 'is-active' : step > 2 ? 'is-done' : ''}>
              2. Chi tiêu
            </span>
            <span className={step >= 3 ? 'is-active' : ''}>3. Nhận tiền</span>
          </div>
          <div className="wizard-progress-track">
            <div className="wizard-progress-fill" style={{ width: `${progressWidth}%` }} />
          </div>
        </div>

        {/* Step 1: Engaging "Who Are You?" */}
        <AnimatePresence mode="wait" custom={direction}>
          {/* Step 1: Identity Picker */}
          {step === 1 && (
            <motion.div
              key="step-1"
              custom={direction}
              variants={STEP_SLIDE_VARIANTS}
              initial="enter"
              animate="center"
              exit="exit"
              style={{ display: 'grid', gap: '16px' }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900 }}>
                  Chào bạn, bạn là ai trong nhóm?
                </h2>
                <p className="section-subheading">
                  Chạm vào thẻ tên của bạn để đồng bộ đúng phần chi tiêu và tài khoản nhận.
                </p>
              </div>

              <motion.div
                className="identity-grid"
                variants={STAGGER_CONTAINER}
                initial="initial"
                animate="animate"
                role="group"
                aria-label="Chọn tên thành viên"
              >
                {session.members.map((m) => {
                  const isSelected =
                    identityMode === 'existing' && selectedMemberId === m.id;
                  const cStyle = memberColorVars(colorMap.get(m.id));
                  const paidAmt = paidByMember.get(m.id) ?? 0;
                  const hasBank = Boolean(m.bankBin && m.accountNumber?.trim());

                  let metaLabel = 'Chưa gắn STK';
                  if (paidAmt > 0) {
                    metaLabel = `Đã ứng ${formatVnd(paidAmt)}`;
                  } else if (hasBank) {
                    metaLabel = 'Đã gắn STK';
                  }

                  return (
                    <motion.button
                      key={m.id}
                      type="button"
                      variants={STAGGER_ITEM}
                      whileTap={{ scale: 0.97 }}
                      className={`identity-card ${isSelected ? 'is-selected' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectExisting(m)}
                    >
                      {isSelected && (
                        <motion.span
                          className="identity-check"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={SPRING_POP}
                          aria-hidden="true"
                        >
                          <Check size={13} strokeWidth={3} />
                        </motion.span>
                      )}

                      <span
                        className="identity-avatar mc-avatar"
                        style={cStyle}
                        aria-hidden="true"
                      >
                        {m.name.slice(0, 1).toUpperCase()}
                      </span>

                      <div>
                        <div className="identity-name mc-name" style={cStyle}>
                          {m.name}
                        </div>
                        <div className="identity-meta amount-num">{metaLabel}</div>
                      </div>
                    </motion.button>
                  );
                })}
              </motion.div>

            <button
              type="button"
              className={`identity-card-new ${identityMode === 'new' ? 'is-selected' : ''}`}
              aria-pressed={identityMode === 'new'}
              onClick={() => setIdentityMode('new')}
            >
              + Mình chưa có tên trong danh sách
            </button>

            {identityMode === 'new' && (
              <div className="inset-drawer" style={{ marginTop: 0 }}>
                <label htmlFor="join-new-name" className="field-label">
                  Nhập tên của bạn để thêm vào phòng
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span
                    className="identity-avatar"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-on-primary)',
                    }}
                    aria-hidden="true"
                  >
                    {(newName.trim().slice(0, 1) || '?').toUpperCase()}
                  </span>
                  <input
                    id="join-new-name"
                    type="text"
                    className="text-input"
                    placeholder="Ví dụ: Khoa, Trang..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                  />
                </div>
              </div>
            )}

            {(identityMode === 'existing' || newName.trim()) && (
              <div className="wizard-greeting">
                Chào {resolvedName}. Bước tiếp theo chỉ mất 15 giây để ghi nhận khoản bạn đã
                ứng (nếu có) và STK nhận tiền.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={identityMode === 'new' && !newName.trim()}
                onClick={() => goStep(2)}
              >
                Tiếp tục với tên {resolvedName || '...'}
              </button>
            </div>
          </motion.div>
        )}

        {/* Step 2: Expenses Paid */}
        {step === 2 && (
          <motion.div
            key="step-2"
            custom={direction}
            variants={STEP_SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            style={{ display: 'grid', gap: '14px' }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900 }}>
                {resolvedName} có ứng tiền khoản nào không?
              </h2>
              <p className="section-subheading">
                Nếu bạn có trả trước tiền ăn, nước, hoặc đặt xe thì thêm vào để chia lại.
              </p>
            </div>

            <div className="segmented" role="group" aria-label="Bạn có ứng tiền không">
              <button
                type="button"
                className={`segmented-btn ${!hasPaid ? 'is-active' : ''}`}
                onClick={() => setHasPaid(false)}
              >
                Không, mình không ứng trước
              </button>
              <button
                type="button"
                className={`segmented-btn ${hasPaid ? 'is-active' : ''}`}
                onClick={() => setHasPaid(true)}
              >
                Có, mình có trả trước
              </button>
            </div>

            {hasPaid && (
              <div className="inset-drawer" style={{ marginTop: 0 }}>
                <form onSubmit={handleAddExpense} style={{ display: 'grid', gap: '10px' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    <div className="field-group">
                      <label htmlFor="join-exp-title" className="field-label">
                        Tên khoản bạn trả
                      </label>
                      <input
                        id="join-exp-title"
                        type="text"
                        className="text-input"
                        placeholder="Ví dụ: Tăng 2 Karaoke"
                        value={expTitle}
                        onChange={(e) => setExpTitle(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label htmlFor="join-exp-amt" className="field-label">
                        Số tiền (VND)
                      </label>
                      <VndInput
                        id="join-exp-amt"
                        value={expAmount}
                        onChange={setExpAmount}
                        placeholder="600.000"
                        showQuickAdd
                      />
                    </div>
                  </div>
                  {expError && (
                    <div className="status-pill status-negative" role="alert">
                      {expError}
                    </div>
                  )}
                  <div>
                    <button type="submit" className="btn btn-solid btn-sm">
                      + Thêm khoản này
                    </button>
                  </div>
                </form>

                {addedExpenses.length > 0 && (
                  <div>
                    {addedExpenses.map((exp) => (
                      <div
                        key={exp.id}
                        className="flat-row"
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <span style={{ fontWeight: 600 }}>{exp.title}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span className="amount-num" style={{ fontWeight: 800 }}>
                            {formatVnd(exp.amount)}
                          </span>
                          <button
                            type="button"
                            className="link-btn link-btn-danger"
                            aria-label={`Xóa ${exp.title}`}
                            onClick={() =>
                              setAddedExpenses((prev) =>
                                prev.filter((item) => item.id !== exp.id),
                              )
                            }
                          >
                            <X size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <button type="button" className="btn btn-outline" onClick={() => goStep(1)}>
                Quay lại
              </button>
              <button type="button" className="btn btn-primary" onClick={() => goStep(3)}>
                Tiếp tục
              </button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Bank Details */}
        {step === 3 && (
          <motion.div
            key="step-3"
            custom={direction}
            variants={STEP_SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            style={{ display: 'grid', gap: '14px' }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900 }}>
                Tài khoản nhận tiền (tùy chọn)
              </h2>
              <p className="section-subheading">
                Nếu bạn có ứng tiền trước, hãy tải ảnh QR ngân hàng hoặc nhập STK để mọi người
                quét trả lại cho bạn.
              </p>
            </div>

            <div className="inset-drawer" style={{ marginTop: 0 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Tự điền nhanh từ ảnh QR có sẵn
                </span>
                <label className="btn btn-outline btn-sm">
                  <span>{decodingQr ? 'Đang đọc QR...' : 'Tải ảnh QR ngân hàng'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={decodingQr}
                    onChange={handleUploadQr}
                  />
                </label>
              </div>

              {qrError && (
                <div className="status-pill status-negative" role="alert">
                  {qrError}
                </div>
              )}

              <BankPickerField
                id="join-bank-select"
                label="Ngân hàng / Ví nhận"
                value={bankBin}
                onChange={setBankBin}
              />

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: '10px',
                }}
              >
                <div className="field-group">
                  <label htmlFor="join-stk" className="field-label">
                    {isEwalletBin(bankBin) ? 'Số tài khoản / SĐT ví' : 'Số tài khoản'}
                  </label>
                  <input
                    id="join-stk"
                    type="text"
                    inputMode="numeric"
                    className="text-input mono-code"
                    placeholder={
                      isEwalletBin(bankBin)
                        ? '0901234567 hoặc mã QR ví'
                        : '0901234567'
                    }
                    value={accountNumber}
                    onChange={(e) =>
                      setAccountNumber(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))
                    }
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="join-acc-name" className="field-label">
                    Tên chủ tài khoản
                  </label>
                  <input
                    id="join-acc-name"
                    type="text"
                    className="text-input"
                    placeholder="NGUYEN VAN A"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <button type="button" className="btn btn-outline" onClick={() => setStep(2)}>
                Quay lại
              </button>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setBankBin('');
                    setAccountNumber('');
                    setAccountName('');
                    goStep(4);
                  }}
                >
                  Bỏ qua bước này
                </button>
                <button type="button" className="btn btn-primary" onClick={() => goStep(4)}>
                  Hoàn tất
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 4: Summary & Reply Link */}
        {step === 4 && (
          <motion.div
            key="step-4"
            custom={direction}
            variants={STEP_SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            style={{ display: 'grid', gap: '16px' }}
          >
            <div>
              <span className="status-pill status-positive">Đã sẵn sàng gửi chủ phòng</span>
              <h2 style={{ margin: '10px 0 0', fontSize: '20px', fontWeight: 900 }}>
                Thông tin của {resolvedName}
              </h2>
            </div>

            <div className="inset-drawer" style={{ marginTop: 0 }}>
              <div>
                <strong>Thành viên:</strong> {resolvedName}{' '}
                {identityMode === 'new' ? '(người mới)' : '(đã có trong nhóm)'}
              </div>
              <div>
                <strong>Khoản đã ứng:</strong>{' '}
                {hasPaid && addedExpenses.length > 0
                  ? `${addedExpenses.length} khoản (${formatVnd(
                      addedExpenses.reduce((s, e) => s + e.amount, 0),
                    )})`
                  : 'Không có'}
              </div>
              <div>
                <strong>Tài khoản nhận:</strong>{' '}
                {bankBin && accountNumber
                  ? `${selectedBankInfo?.code ?? bankBin} · ${accountNumber}`
                  : 'Chưa gắn STK'}
              </div>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              <button type="button" className="btn btn-primary" onClick={handleCopyReply}>
                Sao chép link gửi lại chủ phòng
              </button>

              {onApplyDirect && (
                <button
                  type="button"
                  className="btn btn-solid"
                  onClick={() => onApplyDirect(buildContribution())}
                >
                  Gộp ngay vào phòng này
                </button>
              )}

              <button type="button" className="link-btn" onClick={() => goStep(1)}>
                Chỉnh sửa lại từ đầu
              </button>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </main>
  );
}
