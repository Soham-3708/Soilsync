import type { ListingStatus } from '../types';

interface StatusBadgeProps {
  status: ListingStatus;
  context?: 'owner' | 'admin';
  className?: string;
}

const OWNER_LABELS: Record<ListingStatus, string> = {
  approved: 'Live',
  pending: 'In review',
  rejected: 'Needs changes',
};

const ADMIN_LABELS: Record<ListingStatus, string> = {
  approved: 'Approved',
  pending: 'Pending',
  rejected: 'Rejected',
};

const STYLES: Record<ListingStatus, { wrap: string; dot: string }> = {
  approved: {
    wrap: 'border-[#cbdccf] bg-[#eaf1eb] text-[#3f6b4f]',
    dot: 'bg-[#4f8061]',
  },
  pending: {
    wrap: 'border-[#e5d8bd] bg-[#f6f0e3] text-[#866a35]',
    dot: 'bg-[#b08b48]',
  },
  rejected: {
    wrap: 'border-[#e9cbc3] bg-[#f8eae6] text-[#a34a3a]',
    dot: 'bg-[#b65b4a]',
  },
};

export default function StatusBadge({ status, context = 'owner', className = '' }: StatusBadgeProps) {
  const label = context === 'admin' ? ADMIN_LABELS[status] : OWNER_LABELS[status];
  const style = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-[5px] text-[10px] font-bold uppercase leading-none tracking-[0.09em] ${style.wrap} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}
