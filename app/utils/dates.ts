import { getLocalTimeZone, today, type DateDuration } from '@internationalized/date'

export function isoDateFromToday(duration: DateDuration = {}): string {
  return today(getLocalTimeZone()).add(duration).toString()
}
