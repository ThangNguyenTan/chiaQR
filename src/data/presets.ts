import type { SplitSession } from '../types/split';

export interface PresetDefinition {
  id: 'nhau' | 'dalat' | 'pickleball' | 'nhatro';
  label: string;
  shortLabel: string;
  description: string;
  create: () => SplitSession;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createEmptySession(
  title = '',
  roundingStep: 1 | 1000 | 5000 = 1000,
): SplitSession {
  return {
    id: `session-${Date.now()}`,
    title,
    date: todayIso(),
    roundingStep,
    members: [],
    expenses: [],
    paidTransferIds: [],
  };
}

export const VN_PRESETS: PresetDefinition[] = [
  {
    id: 'nhau',
    label: 'Đi Nhậu / Ăn Trưa',
    shortLabel: 'Đi Nhậu',
    description: 'Tách riêng tiền bia và đồ ăn cho người không uống.',
    create: () => ({
      id: 'preset-nhau',
      title: 'Kèo Nhậu Cuối Tuần',
      date: todayIso(),
      roundingStep: 1000,
      members: [
        {
          id: 'm-hung',
          name: 'Hùng',
          bankBin: '970422',
          accountNumber: '0901234567',
          accountName: 'NGUYEN VAN HUNG',
        },
        {
          id: 'm-minh',
          name: 'Minh',
          bankBin: '970436',
          accountNumber: '1012345678',
          accountName: 'TRAN QUANG MINH',
        },
        { id: 'm-tuan', name: 'Tuấn' },
        { id: 'm-lan', name: 'Lan' },
        { id: 'm-vy', name: 'Vy' },
      ],
      expenses: [
        {
          id: 'e-food',
          title: 'Mồi nhậu + Lẩu thái',
          amount: 1450000,
          paidById: 'm-hung',
          splitMode: 'equal',
          participantIds: ['m-hung', 'm-minh', 'm-tuan', 'm-lan', 'm-vy'],
          tag: 'food',
        },
        {
          id: 'e-beer',
          title: 'Bia Tiger (3 người uống)',
          amount: 540000,
          paidById: 'm-minh',
          splitMode: 'equal',
          participantIds: ['m-hung', 'm-minh', 'm-tuan'],
          tag: 'drinks',
        },
        {
          id: 'e-soft',
          title: 'Nước ngọt + Trà đá',
          amount: 90000,
          paidById: 'm-hung',
          splitMode: 'equal',
          participantIds: ['m-lan', 'm-vy'],
          tag: 'drinks',
        },
      ],
      paidTransferIds: [],
    }),
  },
  {
    id: 'dalat',
    label: 'Du Lịch Đà Lạt 3N2Đ',
    shortLabel: 'Du Lịch 3N2Đ',
    description: 'Nhiều người ứng trước: homestay, xe khách, ăn uống.',
    create: () => ({
      id: 'preset-dalat',
      title: 'Đà Lạt 3N2Đ',
      date: todayIso(),
      roundingStep: 5000,
      members: [
        {
          id: 'm-linh',
          name: 'Linh',
          bankBin: '970407',
          accountNumber: '19034567890',
          accountName: 'PHAM KHANH LINH',
        },
        {
          id: 'm-khoa',
          name: 'Khoa',
          bankBin: '970422',
          accountNumber: '0987654321',
          accountName: 'LE ANH KHOA',
        },
        {
          id: 'm-nam',
          name: 'Nam',
          bankBin: '970415',
          accountNumber: '108001234567',
          accountName: 'DO HOANG NAM',
        },
        { id: 'm-thao', name: 'Thảo' },
        { id: 'm-duc', name: 'Đức' },
        { id: 'm-mai', name: 'Mai' },
      ],
      expenses: [
        {
          id: 'e-stay',
          title: 'Homestay 2 đêm',
          amount: 3600000,
          paidById: 'm-linh',
          splitMode: 'equal',
          participantIds: ['m-linh', 'm-khoa', 'm-nam', 'm-thao', 'm-duc', 'm-mai'],
          tag: 'stay',
        },
        {
          id: 'e-bus',
          title: 'Xe Limousine khứ hồi',
          amount: 2400000,
          paidById: 'm-khoa',
          splitMode: 'equal',
          participantIds: ['m-linh', 'm-khoa', 'm-nam', 'm-thao', 'm-duc', 'm-mai'],
          tag: 'transport',
        },
        {
          id: 'e-grill',
          title: 'BBQ tối + Lẩu gà lá é',
          amount: 1680000,
          paidById: 'm-nam',
          splitMode: 'weight',
          participantIds: ['m-linh', 'm-khoa', 'm-nam', 'm-thao', 'm-duc', 'm-mai'],
          weights: {
            'm-linh': 1,
            'm-khoa': 1,
            'm-nam': 1,
            'm-thao': 1,
            'm-duc': 1,
            'm-mai': 0.5,
          },
          tag: 'food',
        },
      ],
      paidTransferIds: [],
    }),
  },
  {
    id: 'pickleball',
    label: 'Sân Pickleball / Cầu Lông',
    shortLabel: 'Pickleball',
    description: 'Tiền sân, ống cầu / bóng, nước uống cho người tới trễ.',
    create: () => ({
      id: 'preset-pickleball',
      title: 'Kèo Pickleball Thứ 5',
      date: todayIso(),
      roundingStep: 1000,
      members: [
        {
          id: 'm-quang',
          name: 'Quang',
          bankBin: '970422',
          accountNumber: '0912345678',
          accountName: 'VU NHAT QUANG',
        },
        { id: 'm-huy', name: 'Huy' },
        { id: 'm-trang', name: 'Trang' },
        { id: 'm-son', name: 'Sơn' },
        { id: 'm-an', name: 'An' },
        { id: 'm-binh', name: 'Bình (tới trễ)' },
      ],
      expenses: [
        {
          id: 'e-court',
          title: 'Thuê sân 2 tiếng',
          amount: 440000,
          paidById: 'm-quang',
          splitMode: 'weight',
          participantIds: ['m-quang', 'm-huy', 'm-trang', 'm-son', 'm-an', 'm-binh'],
          weights: {
            'm-quang': 1,
            'm-huy': 1,
            'm-trang': 1,
            'm-son': 1,
            'm-an': 1,
            'm-binh': 0.5,
          },
          tag: 'sport',
        },
        {
          id: 'e-water',
          title: 'Nước suối + Revive',
          amount: 120000,
          paidById: 'm-huy',
          splitMode: 'equal',
          participantIds: ['m-quang', 'm-huy', 'm-trang', 'm-son', 'm-an', 'm-binh'],
          tag: 'drinks',
        },
      ],
      paidTransferIds: [],
    }),
  },
  {
    id: 'nhatro',
    label: 'Ở Ghép / Tiền Nhà Trọ',
    shortLabel: 'Tiền Nhà Trọ',
    description: 'Tiền phòng, điện nước, internet và đồ dùng chung.',
    create: () => ({
      id: 'preset-nhatro',
      title: 'Tiền Nhà Tháng Này',
      date: todayIso(),
      roundingStep: 1000,
      members: [
        {
          id: 'm-dat',
          name: 'Đạt',
          bankBin: '970416',
          accountNumber: '16888999',
          accountName: 'NGUYEN THANH DAT',
        },
        { id: 'm-phuc', name: 'Phúc' },
        { id: 'm-kiet', name: 'Kiệt' },
      ],
      expenses: [
        {
          id: 'e-rent',
          title: 'Tiền thuê phòng + Điện nước',
          amount: 6900000,
          paidById: 'm-dat',
          splitMode: 'equal',
          participantIds: ['m-dat', 'm-phuc', 'm-kiet'],
          tag: 'stay',
        },
        {
          id: 'e-net',
          title: 'Internet + Nước uống bình',
          amount: 330000,
          paidById: 'm-phuc',
          splitMode: 'equal',
          participantIds: ['m-dat', 'm-phuc', 'm-kiet'],
          tag: 'other',
        },
      ],
      paidTransferIds: [],
    }),
  },
];
