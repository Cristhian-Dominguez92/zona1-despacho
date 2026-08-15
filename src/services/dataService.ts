import { SHEET_CSV_URL } from '../config';
import { SEED_DATA } from '../data/seedAsuncion';
import { AreaBarrio, Ciudad } from '../types';

export interface AreaBarrioResult {
  data: AreaBarrio[];
  fromCache: boolean;
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

export function parseCsv(text: string): AreaBarrio[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const rows: AreaBarrio[] = [];

  for (let i = 1; i < lines.length; i++) {
    const [ciudad, area, nombreArea, barrio] = parseCsvLine(lines[i]);
    if (!ciudad || !area || !barrio) continue;
    rows.push({
      ciudad: ciudad as Ciudad,
      area: Number(area),
      nombreArea: nombreArea ?? '',
      barrio,
    });
  }

  return rows;
}

export async function fetchAreaBarrios(): Promise<AreaBarrioResult> {
  if (!SHEET_CSV_URL) {
    return { data: SEED_DATA, fromCache: true };
  }

  try {
    const response = await fetch(SHEET_CSV_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const text = await response.text();
    const data = parseCsv(text);

    if (data.length === 0) throw new Error('CSV vacío');

    return { data, fromCache: false };
  } catch {
    return { data: SEED_DATA, fromCache: true };
  }
}
