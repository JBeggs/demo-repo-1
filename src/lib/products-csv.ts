export const PRODUCT_CSV_HEADERS = [
  'name',
  'price',
  'description',
  'category_slug',
  'stock_quantity',
  'sku',
  'status',
] as const;

export type ProductCsvRow = {
  name: string;
  price: string;
  description: string;
  category_slug: string;
  stock_quantity: string;
  sku: string;
  status: string;
};

export type ProductCsvParseError = { message: string };

export function productCsvTemplate(): string {
  const header = PRODUCT_CSV_HEADERS.join(',');
  const example =
    'Sample Product,99.99,A short description,sample-category,10,SKU-001,active';
  return `${header}\n${example}\n`;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  result.push(current.trim());
  return result;
}

function headerIndexMap(headerLine: string): Map<string, number> | ProductCsvParseError {
  const cols = parseCsvLine(headerLine).map((c) => c.trim().toLowerCase());
  const map = new Map<string, number>();
  cols.forEach((name, i) => {
    if (name) map.set(name, i);
  });
  for (const required of PRODUCT_CSV_HEADERS) {
    if (!map.has(required)) {
      return { message: `CSV header row must include column "${required}".` };
    }
  }
  return map;
}

export function parseProductCsv(text: string): ProductCsvRow[] | ProductCsvParseError {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headerMap = headerIndexMap(lines[0]!);
  if ('message' in headerMap) return headerMap;

  const rows: ProductCsvRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]!);
    const pick = (key: (typeof PRODUCT_CSV_HEADERS)[number]) => {
      const idx = headerMap.get(key);
      return idx == null ? '' : cols[idx] || '';
    };
    rows.push({
      name: pick('name'),
      price: pick('price'),
      description: pick('description'),
      category_slug: pick('category_slug'),
      stock_quantity: pick('stock_quantity'),
      sku: pick('sku'),
      status: pick('status') || 'active',
    });
  }
  return rows;
}