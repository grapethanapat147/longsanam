import Link from 'next/link';
import { CalendarDays, MapPin, Users } from 'lucide-react';
import { Card, Chip, Progress } from '@/components/ui/primitives';
import { SessionStatusChip } from '@/components/status';
import { formatDate, formatThb, formatTimeRange } from '@/lib/format';
import { relativeDayWord } from '@/lib/domain/discover-time';
import { t } from '@/i18n';
import type { SessionCard as SessionCardData, SessionCounts } from '@/lib/queries';

export function SessionCardLink({
  session,
  counts,
  index = 0,
}: {
  session: SessionCardData;
  counts?: SessionCounts;
  /** Position in its grid, for the staggered entrance. */
  index?: number;
}) {
  const paid = counts?.paid ?? 0;
  const pending = counts?.pending ?? 0;
  const slotsLeft = counts?.slotsLeft ?? 0;
  const isFull = slotsLeft === 0;
  const startsAt = relativeDayWord(session.starts_at, new Date()) ?? formatDate(session.starts_at);

  return (
    <Card
      className="rise lift group hover:shadow-lift"
      style={{ '--i': index } as React.CSSProperties}
    >
      <Link href={`/s/${session.public_code}`} className="focus-ring block rounded-card px-5 py-4">
        {/* เวลามาก่อนชื่อนัด — คนเปิดหน้านี้เพราะ "ว่างช่วงนี้" (LSN-0052) */}
        {/* wrap ไม่ใช่ truncate: เวลาคือข้อมูลหลัก ตัดทิ้งไม่ได้ และ nowrap ดันการ์ดล้นจอ 375px */}
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
          <p className="flex items-center gap-1.5 font-display text-base font-semibold text-ink-900">
            <CalendarDays aria-hidden className="size-4 shrink-0 text-brand-600" />
            <span>
              {startsAt} · {formatTimeRange(session.starts_at, session.ends_at)}
            </span>
          </p>
          <SessionStatusChip status={session.status} />
        </div>

        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-ink-500">
          <span aria-hidden>{session.sports?.emoji ?? '🏅'}</span>
          {session.sports?.name_th ?? 'กีฬา'}
        </p>
        {/* Two lines before truncating: Thai runs long. */}
        <h3 className="mt-0.5 line-clamp-2 text-[0.9375rem] font-medium leading-snug text-ink-700 group-hover:text-brand-700">
          {session.title}
        </h3>

        <p className="mt-1.5 flex items-center gap-2 text-sm text-ink-600">
          <span className="sr-only">สถานที่</span>
          <MapPin aria-hidden className="size-4 shrink-0 text-ink-400" />
          <span className="truncate">
            {session.area_text}
            {session.district ? ` · ${session.district}` : ''}
          </span>
        </p>

        <div className="mt-4">
          <Progress
            value={paid}
            max={session.target_players}
            label={`${t.session.paidCount} ${paid} คน${pending > 0 ? ` · รอชำระ ${pending}` : ''}`}
          />
        </div>

        <div className="mt-3.5 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
          {/* "ขาดอีกกี่คน" คือคำถามเดียวที่คนเปิดการ์ดมาหา จึงเป็นตัวเลขใหญ่ที่สุด */}
          {isFull ? (
            <Chip tone="warning" dot>
              {t.session.full}
            </Chip>
          ) : (
            <p className="flex items-baseline gap-1 text-sm font-medium text-ink-600">
              <Users aria-hidden className="size-4 self-center text-brand-600" />
              {t.session.slotsLeft}
              <span className="font-display text-2xl font-bold tabular-nums text-brand-700">
                {slotsLeft}
              </span>
              คน
            </p>
          )}
          <div className="flex items-center gap-2">
            {counts && counts.waitlisted > 0 ? (
              <Chip tone="info">
                {t.session.waitlist} {counts.waitlisted}
              </Chip>
            ) : null}
            <span className="font-display text-base font-semibold tabular-nums text-ink-900">
              {session.budget_per_person_thb === 0 ? (
                'ฟรี'
              ) : (
                <>
                  {formatThb(session.budget_per_person_thb)}
                  <span className="ml-1 text-xs font-medium text-ink-500">
                    {t.common.perPerson}
                  </span>
                </>
              )}
            </span>
          </div>
        </div>
      </Link>
    </Card>
  );
}
