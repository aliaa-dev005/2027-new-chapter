import type {AgendaEvent} from '../types';

const ICS_DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsDateTime(dateISO: string, timeHHMM: string): string {
  const [y, m, d] = dateISO.split('-').map((n) => n.padStart(2, '0'));
  const [hh = '09', mm = '00'] = (timeHHMM || '09:00').split(':');
  return `${y}${m}${d}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}00`;
}

function addOneHour(dateISO: string, timeHHMM: string): {date: string; time: string} {
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh = 9, mm = 0] = (timeHHMM || '09:00').split(':').map(Number);
  const dt = new Date(y, m - 1, d, hh, mm);
  dt.setHours(dt.getHours() + 1);
  return {
    date: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`,
    time: `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`,
  };
}

export function downloadEventAsIcs(ev: AgendaEvent, fallbackDateISO?: string): void {
  const dateISO = ev.date || fallbackDateISO || new Date().toISOString().slice(0, 10);
  const startStr = formatIcsDateTime(dateISO, ev.time);
  const end = addOneHour(dateISO, ev.time);
  const endStr = formatIcsDateTime(end.date, end.time);
  const stampStr = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//2027 A New Chapter//Schedule Export//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${ev.id}@chapter2027.app`,
    `DTSTAMP:${stampStr}`,
    `DTSTART:${startStr}`,
    `DTEND:${endStr}`,
    `SUMMARY:${escapeIcsText(ev.title)}`,
    `DESCRIPTION:${escapeIcsText(`Added from 2027: A New Chapter (${ev.category})`)}`,
  ];

  if (ev.isRecurring && Array.isArray(ev.daysOfWeek) && ev.daysOfWeek.length > 0) {
    const byDay = ev.daysOfWeek
      .filter((d) => d >= 0 && d <= 6)
      .map((d) => ICS_DAY_CODES[d])
      .join(',');
    if (byDay) {
      lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${byDay}`);
    }
  }

  lines.push(
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(ev.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  );

  const blob = new Blob([lines.join('\r\n')], {type: 'text/calendar;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeName = ev.title.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 40) || 'event';
  link.download = `${safeName}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
