import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { Plus } from '@phosphor-icons/react';
import { buildMemberColorMap, memberColorVars } from '../lib/memberColors';
import {
  EASE_IN_FAST,
  EASE_OUT_EXPO,
} from '../lib/motion';
import { getExactSplitDelta, getExpenseTotal } from '../lib/settlement';
import { formatVnd } from '../lib/vietqr';
import type { Expense, ExpenseTag, Member, SplitMode } from '../types/split';
import { AnimatedModal } from './AnimatedModal';
import { SelectField } from './SelectField';
import { VndInput } from './VndInput';

interface ExpenseListProps {
  members: Member[];
  expenses: Expense[];
  isPro: boolean;
  openComposerSignal?: number;
  onAddExpense: (expense: Omit<Expense, 'id'>) => void;
  onUpdateExpense: (id: string, expense: Omit<Expense, 'id'>) => void;
  onRemoveExpense: (id: string) => void;
  onOpenPro: () => void;
}

const TAG_OPTIONS: Array<{ value: ExpenseTag; label: string }> = [
  { value: 'food', label: 'Ăn uống' },
  { value: 'drinks', label: 'Bia / Nước' },
  { value: 'stay', label: 'Phòng / Trọ' },
  { value: 'sport', label: 'Thể thao' },
  { value: 'transport', label: 'Di chuyển' },
  { value: 'other', label: 'Khác' },
];

const WEIGHT_CHOICES = [0, 0.5, 1, 1.5, 2];

export function ExpenseList({
  members,
  expenses,
  isPro,
  openComposerSignal = 0,
  onAddExpense,
  onUpdateExpense,
  onRemoveExpense,
  onOpenPro,
}: ExpenseListProps) {
  const lastSignalRef = useRef(openComposerSignal);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [paidById, setPaidById] = useState(members[0]?.id ?? '');
  const [tag, setTag] = useState<ExpenseTag>('food');
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [participantIds, setParticipantIds] = useState<string[]>(() =>
    members.map((m) => m.id),
  );
  const [weights, setWeights] = useState<Record<string, number>>(() =>
    Object.fromEntries(members.map((m) => [m.id, 1])),
  );
  const [exactShares, setExactShares] = useState<Record<string, number>>({});
  const [showProTax, setShowProTax] = useState(false);
  const [vatPercent, setVatPercent] = useState('');
  const [servicePercent, setServicePercent] = useState('');
  const [tipAmount, setTipAmount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const colorMap = useMemo(() => buildMemberColorMap(members), [members]);

  useEffect(() => {
    const validIds = new Set(members.map((m) => m.id));
    if (!validIds.has(paidById)) {
      setPaidById(members[0]?.id ?? '');
    }
    setParticipantIds((prev) => {
      const filtered = prev.filter((id) => validIds.has(id));
      return filtered.length > 0 ? filtered : members.map((m) => m.id);
    });
    setWeights((prev) => {
      const next: Record<string, number> = {};
      for (const m of members) {
        next[m.id] = prev[m.id] ?? 1;
      }
      return next;
    });
  }, [members, paidById]);

  const parsedAmount = Number(amountInput.replace(/[^\d]/g, '')) || 0;

  const resetForm = (closeComposer = true) => {
    setEditingId(null);
    setTitle('');
    setAmountInput('');
    setPaidById(members[0]?.id ?? '');
    setTag('food');
    setSplitMode('equal');
    setParticipantIds(members.map((m) => m.id));
    setWeights(Object.fromEntries(members.map((m) => [m.id, 1])));
    setExactShares({});
    setVatPercent('');
    setServicePercent('');
    setTipAmount('');
    setFormError(null);
    if (closeComposer) {
      setComposerOpen(false);
    }
  };

  const startEdit = (expense: Expense) => {
    setComposerOpen(true);
    setEditingId(expense.id);
    setTitle(expense.title);
    setAmountInput(String(expense.amount));
    setPaidById(expense.paidById);
    setTag(expense.tag ?? 'food');
    setSplitMode(expense.splitMode);
    setParticipantIds(expense.participantIds);
    setWeights(
      expense.weights ?? Object.fromEntries(members.map((m) => [m.id, 1])),
    );
    setExactShares(expense.exactShares ?? {});
    setVatPercent(expense.vatPercent ? String(expense.vatPercent) : '');
    setServicePercent(expense.servicePercent ? String(expense.servicePercent) : '');
    setTipAmount(expense.tipAmount ? String(expense.tipAmount) : '');
    setShowProTax(
      Boolean(expense.vatPercent || expense.servicePercent || expense.tipAmount),
    );
    setFormError(null);
  };

  const handleToggleParticipant = (id: string) => {
    setParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (members.length === 0) {
      setFormError('Hãy thêm ít nhất 1 thành viên trước khi thêm khoản chi.');
      return;
    }
    if (!title.trim()) {
      setFormError('Vui lòng nhập tên khoản chi (vd: Lẩu thái, Tiền sân).');
      return;
    }
    if (parsedAmount <= 0) {
      setFormError('Số tiền phải lớn hơn 0đ.');
      return;
    }
    if (splitMode === 'equal' && participantIds.length === 0) {
      setFormError('Chọn ít nhất 1 người tham gia chia khoản này.');
      return;
    }
    if (splitMode === 'weight') {
      const totalW = Object.values(weights).reduce((s, w) => s + (Number(w) || 0), 0);
      if (totalW <= 0) {
        setFormError('Tổng hệ số chia phải lớn hơn 0.');
        return;
      }
    }

    const payload: Omit<Expense, 'id'> = {
      title: title.trim(),
      amount: parsedAmount,
      paidById: paidById || members[0].id,
      splitMode,
      participantIds:
        splitMode === 'equal'
          ? participantIds
          : splitMode === 'weight'
            ? Object.entries(weights)
                .filter(([, w]) => w > 0)
                .map(([id]) => id)
            : Object.entries(exactShares)
                .filter(([, val]) => val > 0)
                .map(([id]) => id),
      ...(splitMode === 'weight' ? { weights } : {}),
      ...(splitMode === 'exact' ? { exactShares } : {}),
      tag,
      ...(isPro && Number(vatPercent) > 0 ? { vatPercent: Number(vatPercent) } : {}),
      ...(isPro && Number(servicePercent) > 0
        ? { servicePercent: Number(servicePercent) }
        : {}),
      ...(isPro && Number(tipAmount.replace(/[^\d]/g, '')) > 0
        ? { tipAmount: Number(tipAmount.replace(/[^\d]/g, '')) }
        : {}),
    };

    if (editingId) {
      onUpdateExpense(editingId, payload);
    } else {
      onAddExpense(payload);
    }
    resetForm(true);
  };

  useEffect(() => {
    if (openComposerSignal > lastSignalRef.current) {
      lastSignalRef.current = openComposerSignal;
      if (members.length >= 2) {
        resetForm(false);
        setComposerOpen(true);
        const timer = window.setTimeout(() => {
          document.getElementById('expense-amount')?.focus();
        }, 80);
        return () => window.clearTimeout(timer);
      }
    }
  }, [openComposerSignal, members.length]);

  const exactDraftDelta =
    splitMode === 'exact'
      ? parsedAmount -
        Object.values(exactShares).reduce((s, v) => s + (Number(v) || 0), 0)
      : 0;

  return (
    <section id="expense-section" className="workspace-panel" aria-labelledby="expenses-heading">
      <div className="block-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span className="step-num" aria-hidden="true">2</span>
          <h2 id="expenses-heading" className="block-title">
            Khoản chi ({expenses.length})
          </h2>
        </div>

        <motion.button
          type="button"
          className="btn btn-outline btn-sm"
          whileTap={{ scale: 0.96 }}
          disabled={members.length < 2}
          onClick={() => {
            if (composerOpen && !editingId) {
              setComposerOpen(false);
            } else {
              resetForm(false);
              setComposerOpen(true);
            }
          }}
        >
          {composerOpen && !editingId ? (
            'Đóng'
          ) : (
            <>
              <Plus size={14} weight="bold" aria-hidden="true" />
              Thêm khoản chi
            </>
          )}
        </motion.button>
      </div>

      <AnimatedModal
        open={composerOpen}
        onClose={() => resetForm(true)}
        ariaLabelledBy="expense-modal-title"
        className="modal-card expense-modal-card"
      >
        <form onSubmit={handleSubmit} className="expense-form">
          <div className="modal-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 id="expense-modal-title" className="section-heading" style={{ fontSize: '20px' }}>
                {editingId ? 'Chỉnh sửa khoản chi' : 'Khoản chi mới'}
              </h2>
              <p className="section-subheading">
                Nhập hóa đơn để ChiaQR tự động chia và cập nhật mã VietQR.
              </p>
            </div>
            <button
              type="button"
              className="link-btn"
              aria-label="Đóng"
              onClick={() => resetForm(true)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="field-group">
            <label htmlFor="expense-amount" className="field-label">
              Số tiền{parsedAmount > 0 ? `: ${formatVnd(parsedAmount)}` : ' (VND)'}
            </label>
            <VndInput
              id="expense-amount"
              value={amountInput}
              onChange={setAmountInput}
              placeholder="500.000"
              showQuickAdd
              size="lg"
            />
          </div>

          <div className="expense-form-row">
            <div className="field-group">
              <label htmlFor="expense-title" className="field-label">
                Tên khoản chi
              </label>
              <input
                id="expense-title"
                type="text"
                className="text-input"
                placeholder="Lẩu thái, Tiền sân..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label htmlFor="expense-payer" className="field-label">
                Người đã trả tiền
              </label>
              <SelectField
                id="expense-payer"
                value={paidById}
                options={members.map((m) => ({
                  value: m.id,
                  label: m.name,
                  avatarStyle: memberColorVars(colorMap.get(m.id)),
                }))}
                onChange={setPaidById}
                placeholder="Chọn người trả..."
                showAvatar
              />
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Danh mục</span>
            <div className="chip-row" style={{ gap: '8px' }}>
              {TAG_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  className={`chip-toggle ${tag === t.value ? 'is-selected' : ''}`}
                  onClick={() => setTag(t.value)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="expense-form-divider" />

          <div className="field-group">
            <span className="field-label">Cách chia</span>
            <div className="segmented" role="group" aria-label="Chọn cách chia">
              <button
                type="button"
                className={`segmented-btn ${splitMode === 'equal' ? 'is-active' : ''}`}
                onClick={() => setSplitMode('equal')}
              >
                {splitMode === 'equal' && (
                  <span className="sliding-pill segmented-pill" aria-hidden="true" />
                )}
                Chia đều
              </button>
              <button
                type="button"
                className={`segmented-btn ${splitMode === 'weight' ? 'is-active' : ''}`}
                onClick={() => setSplitMode('weight')}
              >
                {splitMode === 'weight' && (
                  <span className="sliding-pill segmented-pill" aria-hidden="true" />
                )}
                Hệ số (1x / 0.5x)
              </button>
              <button
                type="button"
                className={`segmented-btn ${splitMode === 'exact' ? 'is-active' : ''}`}
                onClick={() => setSplitMode('exact')}
              >
                {splitMode === 'exact' && (
                  <span className="sliding-pill segmented-pill" aria-hidden="true" />
                )}
                Số tiền cụ thể
              </button>
            </div>
          </div>

          {splitMode === 'equal' && (
            <div className="field-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <span className="field-label">
                  Người tham gia ({participantIds.length}/{members.length})
                </span>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() =>
                    setParticipantIds(
                      participantIds.length === members.length
                        ? []
                        : members.map((m) => m.id),
                    )
                  }
                >
                  {participantIds.length === members.length ? 'Bỏ chọn hết' : 'Chọn tất cả'}
                </button>
              </div>
              <div className="chip-row">
                {members.map((m) => {
                  const selected = participantIds.includes(m.id);
                  const cStyle = memberColorVars(colorMap.get(m.id));
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={selected}
                      className={`chip-toggle ${selected ? 'is-selected' : ''}`}
                      onClick={() => handleToggleParticipant(m.id)}
                    >
                      <span className="mc-dot" style={cStyle} aria-hidden="true" />
                      <span className={selected ? undefined : 'mc-name'} style={selected ? undefined : cStyle}>
                        {m.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {splitMode === 'weight' && (
            <div className="field-group">
              <span className="field-label">Hệ số từng người (0x = không tham gia)</span>
              <div>
                {members.map((m) => {
                  const currentW = weights[m.id] ?? 1;
                  return (
                    <div
                      key={m.id}
                      className="flat-row"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span
                        className="mc-name"
                        style={{ ...memberColorVars(colorMap.get(m.id)), fontWeight: 700, fontSize: '14px' }}
                      >
                        {m.name}
                      </span>
                      <div className="chip-row">
                        {WEIGHT_CHOICES.map((w) => (
                          <button
                            key={w}
                            type="button"
                            className={`chip-toggle ${currentW === w ? 'is-selected' : ''}`}
                            onClick={() => setWeights((prev) => ({ ...prev, [m.id]: w }))}
                          >
                            {w}x
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {splitMode === 'exact' && (
            <div className="field-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <span className="field-label">Phần tiền của từng người</span>
                {parsedAmount > 0 && exactDraftDelta !== 0 && (
                  <span className="status-pill status-warning amount-num">
                    Còn lệch {formatVnd(exactDraftDelta)}
                  </span>
                )}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: '12px',
                }}
              >
                {members.map((m) => (
                  <div key={m.id} className="field-group">
                    <label
                      htmlFor={`exact-${m.id}`}
                      className="field-label mc-name"
                      style={memberColorVars(colorMap.get(m.id))}
                    >
                      {m.name}
                    </label>
                    <input
                      id={`exact-${m.id}`}
                      type="text"
                      inputMode="numeric"
                      className="text-input amount-num"
                      placeholder="0"
                      value={exactShares[m.id] ? String(exactShares[m.id]) : ''}
                      onChange={(e) => {
                        const val = Number(e.target.value.replace(/[^\d]/g, '')) || 0;
                        setExactShares((prev) => ({ ...prev, [m.id]: val }));
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <button
              type="button"
              className="link-btn"
              style={{ paddingLeft: 0 }}
              aria-expanded={showProTax}
              onClick={() => {
                if (!isPro) {
                  onOpenPro();
                  return;
                }
                setShowProTax((prev) => !prev);
              }}
            >
              {isPro ? '+ VAT / Phí phục vụ / Tip' : 'VAT / Phí phục vụ / Tip (Pro)'}
            </button>

            {isPro && showProTax && (
              <div
                style={{
                  marginTop: '10px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                  gap: '10px',
                }}
              >
                <div className="field-group">
                  <label htmlFor="vat-input" className="field-label">
                    VAT (%)
                  </label>
                  <input
                    id="vat-input"
                    type="number"
                    min={0}
                    max={30}
                    className="text-input amount-num"
                    placeholder="8"
                    value={vatPercent}
                    onChange={(e) => setVatPercent(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="svc-input" className="field-label">
                    Phí phục vụ (%)
                  </label>
                  <input
                    id="svc-input"
                    type="number"
                    min={0}
                    max={30}
                    className="text-input amount-num"
                    placeholder="5"
                    value={servicePercent}
                    onChange={(e) => setServicePercent(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="tip-input" className="field-label">
                    Tiền Tip (VND)
                  </label>
                  <input
                    id="tip-input"
                    type="text"
                    inputMode="numeric"
                    className="text-input amount-num"
                    placeholder="50000"
                    value={tipAmount}
                    onChange={(e) => setTipAmount(e.target.value.replace(/[^\d]/g, ''))}
                  />
                </div>
              </div>
            )}
          </div>

          {formError && (
            <div className="status-pill status-negative" role="alert">
              {formError}
            </div>
          )}

          <div className="expense-form-footer">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => resetForm(true)}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              {editingId ? 'Lưu chỉnh sửa' : 'Lưu khoản chi'}
            </button>
          </div>
        </form>
      </AnimatedModal>

      {expenses.length === 0 ? (
        <div className="workspace-empty-box">
          <p style={{ margin: 0, fontWeight: 600 }}>Chưa có khoản chi nào.</p>
          <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, color: 'var(--text-secondary)', maxWidth: '38ch' }}>
            {members.length < 2
              ? 'Thêm ít nhất 2 thành viên ở Bước 1 trước khi nhập khoản chi.'
              : 'Bấm "+ Thêm khoản chi" để nhập hóa đơn đầu tiên.'}
          </p>
          {members.length >= 2 && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginTop: '6px' }}
              onClick={() => {
                resetForm(false);
                setComposerOpen(true);
              }}
            >
              <Plus size={14} weight="bold" aria-hidden="true" />
              Thêm khoản chi
            </button>
          )}
        </div>
      ) : (
        <div>
          <AnimatePresence initial={false}>
            {expenses.map((expense) => {
              const payerName =
                members.find((m) => m.id === expense.paidById)?.name ?? 'Không rõ';
              const payerStyle = memberColorVars(colorMap.get(expense.paidById));
              const total = getExpenseTotal(expense);
              const delta = getExactSplitDelta(expense);
              const participantNames = expense.participantIds
                .map((id) => members.find((m) => m.id === id)?.name)
                .filter(Boolean)
                .join(', ');

              return (
                <motion.div
                  key={expense.id}
                  layout="position"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.22, ease: EASE_OUT_EXPO },
                  }}
                  exit={{
                    opacity: 0,
                    y: -6,
                    transition: { duration: 0.16, ease: EASE_IN_FAST },
                  }}
                  className="flat-row"
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      gap: '12px',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: '16px' }}>{expense.title}</div>
                      <div
                        style={{
                          marginTop: '3px',
                          fontSize: '13px',
                          color: 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span className="mc-dot" style={payerStyle} aria-hidden="true" />
                        <strong className="mc-name" style={payerStyle}>
                          {payerName}
                        </strong>
                        <span>
                          trả ·{' '}
                          {expense.splitMode === 'equal' &&
                            (expense.participantIds.length === members.length
                              ? `Chia đều ${members.length} người`
                              : participantNames)}
                          {expense.splitMode === 'weight' && 'Chia theo hệ số'}
                          {expense.splitMode === 'exact' && 'Số tiền cụ thể'}
                        </span>
                      </div>
                      {delta !== 0 && (
                        <div
                          className="status-pill status-warning amount-num"
                          style={{ marginTop: '6px' }}
                        >
                          Lệch {formatVnd(delta)}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        flexShrink: 0,
                      }}
                    >
                      <span
                        className="amount-num"
                        style={{ fontWeight: 800, fontSize: '16px', marginRight: '4px' }}
                      >
                        {formatVnd(total)}
                      </span>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => startEdit(expense)}
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        className="link-btn link-btn-danger"
                        aria-label={`Xóa khoản ${expense.title}`}
                        onClick={() => onRemoveExpense(expense.id)}
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
