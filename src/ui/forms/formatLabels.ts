import type { ValueFormat } from '../../model/schema'

export const FORMAT_LABELS: Record<ValueFormat, string> = {
  plain: 'Plain (12,400)',
  thousands: 'Thousands (12.4K)',
  millions: 'Millions (1.2M)',
  percent: 'Percent (8.4%)',
}
