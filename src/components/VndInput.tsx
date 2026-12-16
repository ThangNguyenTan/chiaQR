import { X } from 'lucide-react';

interface VndInputProps {
  id?: string;
  value: string;
  onChange: (digits: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  showQuickAdd?: boolean;
  size?: 'md' | 'lg';
}

function formatDigitsWithDots(digits: string): string {
  const clean = digits.replace(/[^\d]/g, '');
  if (!clean) return '';
  return Number(clean).toLocaleString('vi-VN');
}

export function VndInput({
  id,
  value,
  onChange,
  placeholder = '500.000',
  ariaLabel,
  showQuickAdd = false,
  size = 'md',
}: VndInputProps) {
  const digits = value.replace(/[^\d]/g, '');
  const numeric = digits ? Number(digits) : 0;
  const canAppendTripleZero = digits.length > 0 && numeric > 0 && numeric < 100_000_000;
  const isLg = size === 'lg';

  return (
    <div>
      <div className="vnd-input-wrap">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          aria-label={ariaLabel}
          className={`text-input amount-num vnd-input-field ${isLg ? 'vnd-input-lg' : ''}`}
          placeholder={placeholder}
          value={formatDigitsWithDots(digits)}
          onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
        />
        <div className="vnd-input-actions">
          {canAppendTripleZero && (
            <button
              type="button"
              className="vnd-quick-k"
              title="Nhân 1.000đ"
              onClick={() => onChange(`${digits}000`)}
            >
              000
            </button>
          )}
          {digits.length > 0 && (
            <button
              type="button"
              className="vnd-clear-btn"
              aria-label="Xóa số tiền"
              onClick={() => onChange('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {showQuickAdd && (
        <div
          className="chip-row"
          style={{ marginTop: isLg ? '10px' : '6px', gap: isLg ? '8px' : undefined }}
        >
          {[50000, 100000, 200000, 500000].map((val) => (
            <button
              key={val}
              type="button"
              className="chip-toggle"
              style={
                isLg
                  ? { minHeight: '36px', padding: '6px 14px', fontSize: '13px' }
                  : { minHeight: '34px', padding: '4px 10px', fontSize: '12px' }
              }
              onClick={() => onChange(String(numeric + val))}
            >
              +{val / 1000}k
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
