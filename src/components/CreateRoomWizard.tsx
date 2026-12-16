import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { buildMemberColorMap, memberColorVars } from '../lib/memberColors';
import { SPRING_CRISP, STEP_SLIDE_VARIANTS } from '../lib/motion';
import { findBankByBin, isEwalletBin } from '../data/banks';
import { BankPickerField } from './BankPickerField';
import { SelectField } from './SelectField';
import { decodeQrFromImageFile } from '../lib/qrDecode';
import { formatVnd, parseVietQrPayload } from '../lib/vietqr';
import type {
  Expense,
  Member,
  RoundingStep,
  SavedSquad,
  SplitSession,
} from '../types/split';
import { VndInput } from './VndInput';

interface CreateRoomWizardProps {
  savedSquads: SavedSquad[];
  initialTitle?: string;
  defaultHostProfile?: {
    displayName?: string;
    bankBin?: string;
    accountNumber?: string;
    accountName?: string;
  } | null;
  onCancel: () => void;
  onSkipToWorkspace?: () => void;
  onComplete: (
    session: SplitSession,
    options: { openInviteModal?: boolean },
  ) => void;
  onNotify: (msg: string) => void;
}

const OCCASIONS: Array<{ label: string; title: string; rounding: RoundingStep }> = [
  { label: 'Đi nhậu / Ăn tối', title: 'Kèo Nhậu Cuối Tuần', rounding: 1000 },
  { label: 'Du lịch nhóm', title: 'Chuyến Đi Nhóm', rounding: 5000 },
  { label: 'Pickleball / Cầu lông', title: 'Kèo Thể Thao', rounding: 1000 },
  { label: 'Tiền nhà trọ', title: 'Tiền Nhà Tháng Này', rounding: 1000 },
  { label: 'Ăn trưa văn phòng', title: 'Ăn Trưa Team', rounding: 1000 },
];

export function CreateRoomWizard({
  savedSquads,
  initialTitle,
  defaultHostProfile,
  onCancel,
  onSkipToWorkspace,
  onComplete,
  onNotify,
}: CreateRoomWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [direction, setDirection] = useState<number>(1);
  const goStep = (next: 1 | 2 | 3 | 4) => {
    setDirection(next >= step ? 1 : -1);
    setStep(next);
  };

  // Step 1: Room info
  const [title, setTitle] = useState(() => initialTitle?.trim() || 'Kèo Đi Chơi Mới');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [roundingStep, setRoundingStep] = useState<RoundingStep>(1000);

  useEffect(() => {
    if (initialTitle?.trim()) {
      setTitle(initialTitle.trim());
    }
  }, [initialTitle]);

  // Step 2: Host info
  const [hostId] = useState(() => `m-host-${Date.now()}`);
  const [hostName, setHostName] = useState(() => defaultHostProfile?.displayName ?? '');
  const [hostBankBin, setHostBankBin] = useState(() => defaultHostProfile?.bankBin ?? '');
  const [hostAccountNumber, setHostAccountNumber] = useState(
    () => defaultHostProfile?.accountNumber ?? '',
  );
  const [hostAccountName, setHostAccountName] = useState(
    () => defaultHostProfile?.accountName ?? '',
  );
  const [decodingQr, setDecodingQr] = useState(false);
  const [qrSuccess, setQrSuccess] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  // Step 3: Members
  const [friends, setFriends] = useState<Member[]>([]);
  const [friendInput, setFriendInput] = useState('');

  // Step 4: Initial expenses
  const [hasInitialExpense, setHasInitialExpense] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expPaidById, setExpPaidById] = useState(hostId);
  const [initialExpenses, setInitialExpenses] = useState<Expense[]>([]);
  const [expError, setExpError] = useState<string | null>(null);

  const hostMember: Member = {
    id: hostId,
    name: hostName.trim() || 'Chủ phòng',
    ...(hostBankBin ? { bankBin: hostBankBin } : {}),
    ...(hostAccountNumber.trim() ? { accountNumber: hostAccountNumber.trim() } : {}),
    ...(hostAccountName.trim() ? { accountName: hostAccountName.trim() } : {}),
  };

  const allMembers: Member[] = useMemo(
    () => [hostMember, ...friends],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hostId, hostName, hostBankBin, hostAccountNumber, hostAccountName, friends],
  );
  const colorMap = useMemo(() => buildMemberColorMap(allMembers), [allMembers]);

  const handleUploadHostQr = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDecodingQr(true);
    setQrError(null);
    setQrSuccess(false);
    try {
      const raw = await decodeQrFromImageFile(file);
      const parsed = parseVietQrPayload(raw);
      if (!parsed.ok) {
        setQrError(parsed.error);
        return;
      }
      setHostBankBin(parsed.data.bankBin);
      setHostAccountNumber(parsed.data.accountNumber);
      if (parsed.data.accountName) {
        setHostAccountName(parsed.data.accountName);
      }
      setQrSuccess(true);
      onNotify('Đã đọc thông tin ngân hàng từ ảnh QR.');
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Không đọc được ảnh QR.');
    } finally {
      setDecodingQr(false);
    }
  };

  const handleAddFriends = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = friendInput
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (parts.length === 0) return;

    const existingNames = new Set(allMembers.map((m) => m.name.toLowerCase()));
    const toAdd: Member[] = [];
    for (const part of parts) {
      if (existingNames.has(part.toLowerCase())) continue;
      existingNames.add(part.toLowerCase());
      toAdd.push({
        id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: part,
      });
    }
    if (toAdd.length > 0) {
      setFriends((prev) => [...prev, ...toAdd]);
    }
    setFriendInput('');
  };

  const handleLoadSquad = (squad: SavedSquad) => {
    const hostLower = (hostName.trim() || 'Chủ phòng').toLowerCase();
    const imported = squad.members
      .filter((m) => m.name.trim().toLowerCase() !== hostLower)
      .map((m) => ({ ...m }));
    setFriends(imported);
    onNotify(`Đã nạp ${imported.length} thành viên từ đội "${squad.name}".`);
  };

  const handleAddInitialExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount.replace(/[^\d]/g, '')) || 0;
    if (!expTitle.trim()) {
      setExpError('Nhập tên khoản chi trước nhé.');
      return;
    }
    if (amt <= 0) {
      setExpError('Số tiền phải lớn hơn 0đ.');
      return;
    }
    setExpError(null);
    setInitialExpenses((prev) => [
      ...prev,
      {
        id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: expTitle.trim(),
        amount: amt,
        paidById: expPaidById || hostId,
        splitMode: 'equal',
        participantIds: allMembers.map((m) => m.id),
        tag: 'other',
      },
    ]);
    setExpTitle('');
    setExpAmount('');
  };

  const buildNewSession = (): SplitSession => ({
    id: `room-${Date.now()}`,
    title: title.trim() || 'Phòng chia tiền mới',
    date,
    roundingStep,
    hubMemberId: hostId,
    members: allMembers,
    expenses: hasInitialExpense ? initialExpenses : [],
    paidTransferIds: [],
  });

  const hostBank = findBankByBin(hostBankBin);
  const progressWidth = step === 1 ? 25 : step === 2 ? 50 : step === 3 ? 75 : 100;

  return (
    <main className="container" style={{ paddingBlock: '20px 56px', maxWidth: '660px' }}>
      <div
        style={{
          marginBottom: '12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        <button type="button" className="link-btn" onClick={onCancel}>
          &lt;- Quay lại
        </button>
        {onSkipToWorkspace && (
          <button type="button" className="link-btn" onClick={onSkipToWorkspace}>
            Vào bảng tính trực tiếp
          </button>
        )}
      </div>

      <div className="signature-card">
        <div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
            THIẾT LẬP PHÒNG MỚI
          </div>
          <h1 className="section-heading" style={{ fontSize: '26px', marginTop: '4px' }}>
            Tạo phòng chia tiền
          </h1>
        </div>

        <div className="wizard-progress">
          <div className="wizard-progress-labels">
            <span className={step === 1 ? 'is-active' : 'is-done'}>1. Phòng</span>
            <span className={step === 2 ? 'is-active' : step > 2 ? 'is-done' : ''}>
              2. Chủ phòng
            </span>
            <span className={step === 3 ? 'is-active' : step > 3 ? 'is-done' : ''}>
              3. Thành viên
            </span>
            <span className={step === 4 ? 'is-active' : ''}>4. Khoản chi</span>
          </div>
          <div className="wizard-progress-track">
            <div className="wizard-progress-fill" style={{ width: `${progressWidth}%` }} />
          </div>
        </div>

        <AnimatePresence mode="wait" custom={direction}>
        {/* Step 1: Room Info */}
        {step === 1 && (
          <motion.div
            key="create-1"
            custom={direction}
            variants={STEP_SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            style={{ display: 'grid', gap: '16px' }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 900 }}>
                1. Buổi hôm nay là dịp gì?
              </h2>
              <p className="section-subheading">
                Chọn nhanh gợi ý hoặc đặt tên theo ý bạn.
              </p>
            </div>

            <div className="chip-row">
              {OCCASIONS.map((occ) => (
                <button
                  key={occ.label}
                  type="button"
                  className={`chip-toggle ${title === occ.title ? 'is-selected' : ''}`}
                  onClick={() => {
                    setTitle(occ.title);
                    setRoundingStep(occ.rounding);
                  }}
                >
                  {occ.label}
                </button>
              ))}
            </div>

            <div className="session-meta-grid">
              <div className="field-group">
                <label htmlFor="create-room-title" className="field-label">
                  Tên phòng / Chuyến đi
                </label>
                <input
                  id="create-room-title"
                  type="text"
                  className="text-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label htmlFor="create-room-date" className="field-label">
                  Ngày
                </label>
                <input
                  id="create-room-date"
                  type="date"
                  className="text-input amount-num"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <span className="field-label">Làm tròn tiền chuyển</span>
              <div className="segmented" role="group" aria-label="Bước làm tròn">
                {([1, 1000, 5000] as RoundingStep[]).map((val) => (
                  <button
                    key={val}
                    type="button"
                    className={`segmented-btn ${roundingStep === val ? 'is-active' : ''}`}
                    onClick={() => setRoundingStep(val)}
                  >
                    {roundingStep === val && (
                      <motion.span
                        layoutId="create-rounding-pill"
                        className="sliding-pill segmented-pill"
                        transition={SPRING_CRISP}
                        aria-hidden="true"
                      />
                    )}
                    {val === 1 ? 'Chính xác' : `${val.toLocaleString('vi-VN')}đ`}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={!title.trim()}
              onClick={() => goStep(2)}
            >
              Tiếp tục
            </button>
          </motion.div>
        )}

        {/* Step 2: Host Info */}
        {step === 2 && (
          <motion.div
            key="create-2"
            custom={direction}
            variants={STEP_SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            style={{ display: 'grid', gap: '14px' }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 900 }}>
                2. Thông tin chủ phòng (Bạn)
              </h2>
              <p className="section-subheading">
                Bạn sẽ là đầu mối nhận tiền chung để bạn bè chỉ cần quét đúng 1 mã QR.
              </p>
            </div>

            <div className="field-group">
              <label htmlFor="create-host-name" className="field-label">
                Tên của bạn
              </label>
              <input
                id="create-host-name"
                type="text"
                className="text-input"
                placeholder="Ví dụ: Khánh, Minh..."
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
              />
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
                  Tải ảnh QR ngân hàng của bạn để tự điền (tùy chọn)
                </span>
                <label className="btn btn-outline btn-sm">
                  <span>{decodingQr ? 'Đang đọc QR...' : 'Tải ảnh QR ngân hàng'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={decodingQr}
                    onChange={handleUploadHostQr}
                  />
                </label>
              </div>

              {qrSuccess && (
                <div className="status-pill status-positive">
                  Đã đọc từ ảnh QR, vui lòng kiểm tra lại bên dưới
                </div>
              )}

              {qrError && (
                <div className="status-pill status-negative" role="alert">
                  {qrError}
                </div>
              )}

              <BankPickerField
                id="create-host-bank"
                label="Ngân hàng / Ví nhận"
                value={hostBankBin}
                onChange={setHostBankBin}
              />

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: '10px',
                }}
              >
                <div className="field-group">
                  <label htmlFor="create-host-stk" className="field-label">
                    {isEwalletBin(hostBankBin) ? 'Số tài khoản / SĐT ví' : 'Số tài khoản'}
                  </label>
                  <input
                    id="create-host-stk"
                    type="text"
                    inputMode="numeric"
                    className="text-input mono-code"
                    placeholder={
                      isEwalletBin(hostBankBin)
                        ? '0901234567 hoặc mã QR ví'
                        : '0901234567'
                    }
                    value={hostAccountNumber}
                    onChange={(e) =>
                      setHostAccountNumber(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))
                    }
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="create-host-acc-name" className="field-label">
                    Tên chủ tài khoản
                  </label>
                  <input
                    id="create-host-acc-name"
                    type="text"
                    className="text-input"
                    placeholder="NGUYEN VAN A"
                    value={hostAccountName}
                    onChange={(e) => setHostAccountName(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>
                Quay lại
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!hostName.trim()}
                onClick={() => goStep(3)}
              >
                Tiếp tục
              </button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Members */}
        {step === 3 && (
          <motion.div
            key="create-3"
            custom={direction}
            variants={STEP_SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            style={{ display: 'grid', gap: '14px' }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 900 }}>
                3. Ai tham gia buổi này?
              </h2>
              <p className="section-subheading">
                Nhập từng tên hoặc nhiều tên cách nhau bằng dấu phẩy (vd: An, Bảo, Chi).
              </p>
            </div>

            {savedSquads.length > 0 && (
              <div className="chip-row">
                {savedSquads.map((sq) => (
                  <button
                    key={sq.id}
                    type="button"
                    className="chip-toggle"
                    onClick={() => handleLoadSquad(sq)}
                  >
                    Nạp đội: {sq.name} ({sq.members.length})
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddFriends}
              style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
            >
              <label htmlFor="create-friends-input" className="sr-only">
                Nhập tên bạn bè
              </label>
              <input
                id="create-friends-input"
                type="text"
                className="text-input"
                style={{ flex: '1 1 210px' }}
                placeholder="An, Bảo, Chi..."
                value={friendInput}
                onChange={(e) => setFriendInput(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-solid btn-sm"
                disabled={!friendInput.trim()}
              >
                + Thêm
              </button>
            </form>

            <div className="identity-grid">
              {allMembers.map((m, idx) => {
                const isHost = idx === 0;
                return (
                  <div
                    key={m.id}
                    className="identity-card"
                    style={{ minHeight: '78px', cursor: 'default' }}
                  >
                    {!isHost && (
                      <button
                        type="button"
                        aria-label={`Xóa ${m.name}`}
                        onClick={() =>
                          setFriends((prev) => prev.filter((item) => item.id !== m.id))
                        }
                        style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--text-muted)',
                          padding: '4px',
                        }}
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    )}
                    <div
                      className="identity-name mc-name"
                      style={memberColorVars(colorMap.get(m.id))}
                    >
                      {m.name}
                    </div>
                    <div className="identity-meta">
                      {isHost ? 'Chủ phòng' : 'Thành viên'}
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <button type="button" className="btn btn-outline" onClick={() => goStep(2)}>
                Quay lại
              </button>
              <button type="button" className="btn btn-primary" onClick={() => goStep(4)}>
                {friends.length === 0 ? 'Bỏ qua, để bạn tự vào sau' : 'Tiếp tục'}
              </button>
            </div>
          </motion.div>
        )}

        {/* Step 4: Initial Expense & Finish */}
        {step === 4 && (
          <motion.div
            key="create-4"
            custom={direction}
            variants={STEP_SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            style={{ display: 'grid', gap: '16px' }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 900 }}>
                4. Khoản chi đầu tiên (tùy chọn)
              </h2>
              <p className="section-subheading">
                Nhập nhanh hóa đơn đầu tiên hoặc tạo phòng ngay để gửi link mời bạn bè tự điền.
              </p>
            </div>

            <div className="segmented" role="group" aria-label="Có khoản chi đầu tiên không">
              <button
                type="button"
                className={`segmented-btn ${!hasInitialExpense ? 'is-active' : ''}`}
                onClick={() => setHasInitialExpense(false)}
              >
                Chưa có, tạo phòng trước
              </button>
              <button
                type="button"
                className={`segmented-btn ${hasInitialExpense ? 'is-active' : ''}`}
                onClick={() => setHasInitialExpense(true)}
              >
                Có, nhập khoản chi ngay
              </button>
            </div>

            {hasInitialExpense && (
              <div className="inset-drawer" style={{ marginTop: 0 }}>
                <form
                  onSubmit={handleAddInitialExpense}
                  style={{ display: 'grid', gap: '10px' }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    <div className="field-group">
                      <label htmlFor="create-exp-title" className="field-label">
                        Tên khoản chi
                      </label>
                      <input
                        id="create-exp-title"
                        type="text"
                        className="text-input"
                        placeholder="Ví dụ: Đặt bàn, Tiền sân"
                        value={expTitle}
                        onChange={(e) => setExpTitle(e.target.value)}
                      />
                    </div>
                    <div className="field-group">
                      <label htmlFor="create-exp-amt" className="field-label">
                        Số tiền (VND)
                      </label>
                      <VndInput
                        id="create-exp-amt"
                        value={expAmount}
                        onChange={setExpAmount}
                        placeholder="1.200.000"
                        showQuickAdd
                      />
                    </div>
                  </div>

                  <div className="field-group">
                    <label htmlFor="create-exp-payer" className="field-label">
                      Người đã trả
                    </label>
                    <SelectField
                      id="create-exp-payer"
                      value={expPaidById}
                      options={allMembers.map((m) => ({
                        value: m.id,
                        label: m.name,
                        avatarStyle: memberColorVars(colorMap.get(m.id)),
                      }))}
                      onChange={setExpPaidById}
                      placeholder="Chọn người trả..."
                      showAvatar
                    />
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

                {initialExpenses.length > 0 && (
                  <div>
                    {initialExpenses.map((exp) => (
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
                        <div>
                          <div style={{ fontWeight: 700 }}>{exp.title}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            {allMembers.find((m) => m.id === exp.paidById)?.name} trả · Chia đều
                          </div>
                        </div>
                        <span className="amount-num" style={{ fontWeight: 800 }}>
                          {formatVnd(exp.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="inset-drawer" style={{ marginTop: 0 }}>
              <div>
                <strong>Phòng:</strong> {title} ({date})
              </div>
              <div>
                <strong>Thành viên:</strong> {allMembers.length} người (Chủ phòng:{' '}
                {hostMember.name})
              </div>
              <div>
                <strong>Tài khoản nhận của chủ phòng:</strong>{' '}
                {hostBankBin && hostAccountNumber
                  ? `${hostBank?.code ?? hostBankBin} · ${hostAccountNumber}`
                  : 'Chưa gắn (có thể thêm sau)'}
              </div>
              <div>
                <strong>Khoản chi ban đầu:</strong>{' '}
                {hasInitialExpense && initialExpenses.length > 0
                  ? `${initialExpenses.length} khoản (${formatVnd(
                      initialExpenses.reduce((s, e) => s + e.amount, 0),
                    )})`
                  : 'Chưa có'}
              </div>
            </div>

            <div style={{ display: 'grid', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onComplete(buildNewSession(), { openInviteModal: false })}
              >
                Tạo phòng &amp; Mở ngay
              </button>
              <button
                type="button"
                className="btn btn-solid"
                onClick={() => onComplete(buildNewSession(), { openInviteModal: true })}
              >
                Tạo phòng &amp; Lấy link mời bạn bè
              </button>
              <button type="button" className="link-btn" onClick={() => goStep(3)}>
                Quay lại bước 3
              </button>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </main>
  );
}
