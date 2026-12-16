import { Injectable } from '@nestjs/common';
import { existsSync } from 'fs';
import { join, resolve } from 'path';
import type {
  Content,
  ContentTable,
  TDocumentDefinitions,
  TableCell,
} from 'pdfmake/interfaces';

type PdfMakeInstance = {
  setFonts: (
    fonts: Record<
      string,
      { normal: string; bold: string; italics: string; bolditalics: string }
    >,
  ) => void;
  setUrlAccessPolicy: (cb: (url: string) => boolean) => void;
  setLocalAccessPolicy: (cb: (path: string) => boolean) => void;
  createPdf: (docDefinition: TDocumentDefinitions) => {
    getBuffer: () => Promise<Buffer>;
  };
};

export interface PdfVehicleInfo {
  id: string;
  brand: string;
  model: string;
  year: number;
  mileage: number;
  vin?: string | null;
  licensePlate?: string | null;
  registrationNumber?: string | null;
}

export interface PdfOwnerInfo {
  name?: string | null;
  email: string;
}

export interface PdfExpensePart {
  article?: string | null;
  name: string;
  quantity: number;
  price: number;
}

export interface PdfWorkOrderExpense {
  id: string;
  date: Date | string;
  amount: number;
  mileage?: number | null;
  description?: string | null;
  laborCost?: number | null;
  serviceName?: string | null;
  parts?: PdfExpensePart[] | null;
  category: { name: string; slug: string };
  serviceInterval?: { name: string } | null;
}

export interface PdfPartExportItem {
  name: string;
  article?: string | null;
  quantity: number;
  location?: string | null;
}

function formatRub(value: number): string {
  return `${Math.round(value)
    .toLocaleString('ru-RU')
    .replace(/\u00a0/g, ' ')} ₽`;
}

function formatDateRu(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatKm(km: number): string {
  return `${km.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} км`;
}

function makeOrderNumber(date: Date | string, id: string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `ЗН-${y}${m}${day}-${id.slice(0, 4).toUpperCase()}`;
}

function normalizeParts(raw: unknown): PdfExpensePart[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        !!item && typeof item === 'object',
    )
    .map((item) => ({
      article:
        typeof item.article === 'string' && item.article.trim()
          ? item.article.trim()
          : null,
      name: typeof item.name === 'string' ? item.name.trim() : 'Деталь',
      quantity: Number(item.quantity) || 1,
      price: Number(item.price) || 0,
    }));
}

@Injectable()
export class PdfService {
  private readonly fontsDir: string;
  private pdfmakeInstance: PdfMakeInstance | null = null;

  constructor() {
    const candidates = [
      resolve(__dirname, '../../assets/fonts'),
      resolve(__dirname, '../../../assets/fonts'),
      resolve(process.cwd(), 'assets/fonts'),
      resolve(process.cwd(), 'apps/server/assets/fonts'),
    ];
    const found = candidates.find((dir) =>
      existsSync(join(dir, 'DejaVuSans.ttf')),
    );
    if (!found) {
      throw new Error(
        `PDF fonts directory not found. Checked: ${candidates.join(', ')}`,
      );
    }
    this.fontsDir = found;
  }

  private getPdfMake(): PdfMakeInstance {
    if (!this.pdfmakeInstance) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const instance = require('pdfmake') as PdfMakeInstance;
      instance.setUrlAccessPolicy(() => false);
      instance.setLocalAccessPolicy((filePath: string) =>
        filePath.startsWith(this.fontsDir),
      );
      instance.setFonts({
        DejaVuSans: {
          normal: join(this.fontsDir, 'DejaVuSans.ttf'),
          bold: join(this.fontsDir, 'DejaVuSans-Bold.ttf'),
          italics: join(this.fontsDir, 'DejaVuSans.ttf'),
          bolditalics: join(this.fontsDir, 'DejaVuSans-Bold.ttf'),
        },
        DejaVuSansMono: {
          normal: join(this.fontsDir, 'DejaVuSansMono.ttf'),
          bold: join(this.fontsDir, 'DejaVuSansMono-Bold.ttf'),
          italics: join(this.fontsDir, 'DejaVuSansMono.ttf'),
          bolditalics: join(this.fontsDir, 'DejaVuSansMono-Bold.ttf'),
        },
      });
      this.pdfmakeInstance = instance;
    }
    return this.pdfmakeInstance;
  }

  private buildVehicleBlock(
    vehicle: PdfVehicleInfo,
    owner: PdfOwnerInfo,
    overrideMileage?: number | null,
  ): Content {
    const mileage = overrideMileage ?? vehicle.mileage;
    const rows: TableCell[][] = [
      [
        { text: 'Автомобиль', style: 'metaLabel' },
        {
          text: `${vehicle.brand} ${vehicle.model} (${vehicle.year} г.)`,
          style: 'metaValue',
        },
        { text: 'Пробег', style: 'metaLabel' },
        { text: formatKm(mileage), style: 'metaValueMono' },
      ],
      [
        { text: 'VIN', style: 'metaLabel' },
        { text: vehicle.vin || '—', style: 'metaValueMono' },
        { text: 'Госномер', style: 'metaLabel' },
        {
          text: vehicle.licensePlate ? vehicle.licensePlate.toUpperCase() : '—',
          style: 'metaValueMono',
        },
      ],
      [
        { text: 'СТС / ПТС', style: 'metaLabel' },
        { text: vehicle.registrationNumber || '—', style: 'metaValueMono' },
        { text: 'Владелец', style: 'metaLabel' },
        { text: owner.name || owner.email, style: 'metaValue' },
      ],
    ];

    return {
      margin: [0, 0, 0, 14],
      table: {
        widths: [74, '*', 64, 145],
        body: rows,
      },
      layout: {
        hLineWidth: (i: number, node: ContentTable) =>
          i === 0 || i === node.table.body.length ? 0.8 : 0.4,
        vLineWidth: (i: number, node: ContentTable) =>
          i === 0 ||
          i ===
            (Array.isArray(node.table.widths) ? node.table.widths.length : 0)
            ? 0.8
            : 0,
        hLineColor: () => '#CBD5E1',
        vLineColor: () => '#CBD5E1',
        fillColor: () => '#F8FAFC',
        paddingLeft: () => 8,
        paddingRight: () => 8,
        paddingTop: () => 5,
        paddingBottom: () => 5,
      },
    };
  }

  private getBaseStyles(): TDocumentDefinitions['styles'] {
    return {
      brand: { fontSize: 15, bold: true, color: '#0F172A' },
      brandSub: { fontSize: 8, color: '#64748B' },
      docTitle: {
        fontSize: 13,
        bold: true,
        color: '#0F172A',
        alignment: 'right',
      },
      docSub: { fontSize: 8.5, color: '#475569', alignment: 'right' },
      sectionTitle: {
        fontSize: 10,
        bold: true,
        color: '#0F172A',
        margin: [0, 10, 0, 6],
      },
      metaLabel: { fontSize: 8, color: '#64748B', bold: true },
      metaValue: { fontSize: 9, color: '#0F172A', bold: true },
      metaValueMono: {
        font: 'DejaVuSansMono',
        fontSize: 8.5,
        color: '#0F172A',
        bold: true,
      },
      th: { fontSize: 8, bold: true, color: '#334155', fillColor: '#F1F5F9' },
      td: { fontSize: 8.5, color: '#0F172A' },
      tdMuted: { fontSize: 8, color: '#475569' },
      tdMono: { font: 'DejaVuSansMono', fontSize: 8, color: '#0F172A' },
      totalLabel: { fontSize: 9.5, bold: true, color: '#0F172A' },
      totalAmount: {
        font: 'DejaVuSansMono',
        fontSize: 11,
        bold: true,
        color: '#0F172A',
        alignment: 'right',
      },
      footerText: { fontSize: 7.5, color: '#94A3B8' },
    };
  }

  private tableLayout() {
    return {
      hLineWidth: (i: number, node: { table: { body: unknown[] } }) =>
        i === 0 || i === 1 || i === node.table.body.length ? 0.8 : 0.4,
      vLineWidth: () => 0.4,
      hLineColor: (i: number) => (i === 0 || i === 1 ? '#94A3B8' : '#E2E8F0'),
      vLineColor: () => '#E2E8F0',
      paddingLeft: () => 6,
      paddingRight: () => 6,
      paddingTop: () => 5,
      paddingBottom: () => 5,
    };
  }

  async generateWorkOrderPdf(
    expense: PdfWorkOrderExpense,
    vehicle: PdfVehicleInfo,
    owner: PdfOwnerInfo,
    options: { hidePrices?: boolean } = {},
  ): Promise<Buffer> {
    const hidePrices = Boolean(options.hidePrices);
    const parts = normalizeParts(expense.parts);
    const partsSum = parts.reduce((sum, p) => sum + p.quantity * p.price, 0);
    const laborCost = expense.laborCost ?? 0;
    const orderNum = makeOrderNumber(expense.date, expense.id);

    const content: Content[] = [
      // Document Header
      {
        columns: [
          {
            stack: [
              { text: 'AUTONOTES', style: 'brand' },
              {
                text: 'Цифровой бортовой журнал автомобиля',
                style: 'brandSub',
                margin: [0, 2, 0, 0],
              },
            ],
          },
          {
            stack: [
              { text: `ЗАКАЗ-НАРЯД ${orderNum}`, style: 'docTitle' },
              {
                text: `от ${formatDateRu(expense.date)} • Категория: ${expense.category.name}`,
                style: 'docSub',
                margin: [0, 2, 0, 0],
              },
            ],
          },
        ],
        margin: [0, 0, 0, 10],
      },
      {
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 0,
            x2: 515,
            y2: 0,
            lineWidth: 1.5,
            lineColor: '#0F172A',
          },
        ],
        margin: [0, 0, 0, 12],
      },

      this.buildVehicleBlock(vehicle, owner, expense.mileage),
    ];

    // Service metadata strip (STO / Service interval)
    if (expense.serviceName || expense.serviceInterval) {
      const infoRows: TableCell[][] = [];
      if (expense.serviceName) {
        infoRows.push([
          { text: 'Исполнитель / СТО', style: 'metaLabel' },
          { text: expense.serviceName, style: 'metaValue' },
        ]);
      }
      if (expense.serviceInterval) {
        infoRows.push([
          { text: 'Регламент ТО', style: 'metaLabel' },
          { text: expense.serviceInterval.name, style: 'metaValue' },
        ]);
      }
      content.push({
        margin: [0, 0, 0, 12],
        table: { widths: [120, '*'], body: infoRows },
        layout: this.tableLayout(),
      });
    }

    // Section 1: Works performed
    content.push({ text: '1. ВЫПОЛНЕННЫЕ РАБОТЫ', style: 'sectionTitle' });
    const workTitle =
      expense.description?.trim() ||
      (expense.serviceInterval
        ? `Регламентное обслуживание: ${expense.serviceInterval.name}`
        : `Работы по категории «${expense.category.name}»`);

    const worksHeader: TableCell[] = hidePrices
      ? [
          { text: '№', style: 'th', alignment: 'center' },
          { text: 'Наименование работ / описание', style: 'th' },
          { text: 'Исполнитель', style: 'th' },
        ]
      : [
          { text: '№', style: 'th', alignment: 'center' },
          { text: 'Наименование работ / описание', style: 'th' },
          { text: 'Исполнитель', style: 'th' },
          { text: 'Стоимость', style: 'th', alignment: 'right' },
        ];

    const workCostText =
      laborCost > 0
        ? formatRub(laborCost)
        : parts.length === 0 && expense.amount > 0
          ? formatRub(expense.amount)
          : '0 ₽';

    const worksRow: TableCell[] = hidePrices
      ? [
          { text: '1', style: 'td', alignment: 'center' },
          { text: workTitle, style: 'td' },
          { text: expense.serviceName || '—', style: 'tdMuted' },
        ]
      : [
          { text: '1', style: 'td', alignment: 'center' },
          { text: workTitle, style: 'td' },
          { text: expense.serviceName || '—', style: 'tdMuted' },
          { text: workCostText, style: 'tdMono', alignment: 'right' },
        ];

    content.push({
      margin: [0, 0, 0, 10],
      table: {
        headerRows: 1,
        widths: hidePrices ? [24, '*', 130] : [24, '*', 115, 80],
        body: [worksHeader, worksRow],
      },
      layout: this.tableLayout(),
    });

    // Section 2: Parts and materials
    content.push({
      text: '2. ЗАПЧАСТИ И РАСХОДНЫЕ МАТЕРИАЛЫ',
      style: 'sectionTitle',
    });
    if (parts.length > 0) {
      const partsHeader: TableCell[] = hidePrices
        ? [
            { text: '№', style: 'th', alignment: 'center' },
            { text: 'Наименование', style: 'th' },
            { text: 'Артикул', style: 'th' },
            { text: 'Кол-во', style: 'th', alignment: 'center' },
          ]
        : [
            { text: '№', style: 'th', alignment: 'center' },
            { text: 'Наименование', style: 'th' },
            { text: 'Артикул', style: 'th' },
            { text: 'Кол-во', style: 'th', alignment: 'center' },
            { text: 'Цена', style: 'th', alignment: 'right' },
            { text: 'Сумма', style: 'th', alignment: 'right' },
          ];

      const partsRows: TableCell[][] = parts.map((p, idx) =>
        hidePrices
          ? [
              { text: String(idx + 1), style: 'td', alignment: 'center' },
              { text: p.name, style: 'td' },
              { text: p.article || '—', style: 'tdMono' },
              {
                text: `${p.quantity} шт.`,
                style: 'tdMono',
                alignment: 'center',
              },
            ]
          : [
              { text: String(idx + 1), style: 'td', alignment: 'center' },
              { text: p.name, style: 'td' },
              { text: p.article || '—', style: 'tdMono' },
              {
                text: `${p.quantity} шт.`,
                style: 'tdMono',
                alignment: 'center',
              },
              { text: formatRub(p.price), style: 'tdMono', alignment: 'right' },
              {
                text: formatRub(p.quantity * p.price),
                style: 'tdMono',
                alignment: 'right',
              },
            ],
      );

      content.push({
        margin: [0, 0, 0, 12],
        table: {
          headerRows: 1,
          widths: hidePrices ? [24, '*', 125, 65] : [22, '*', 105, 48, 65, 72],
          body: [partsHeader, ...partsRows],
        },
        layout: this.tableLayout(),
      });
    } else {
      content.push({
        text: 'Запчасти и расходные материалы не указаны.',
        style: 'tdMuted',
        margin: [0, 0, 0, 12],
      });
    }

    // Totals Box
    if (!hidePrices) {
      const summaryRows: TableCell[][] = [];
      if (partsSum > 0) {
        summaryRows.push([
          { text: 'Итого запчасти и материалы:', style: 'tdMuted' },
          { text: formatRub(partsSum), style: 'tdMono', alignment: 'right' },
        ]);
      }
      if (laborCost > 0) {
        summaryRows.push([
          { text: 'Итого выполненные работы:', style: 'tdMuted' },
          { text: formatRub(laborCost), style: 'tdMono', alignment: 'right' },
        ]);
      }
      summaryRows.push([
        { text: 'ВСЕГО ПО ЗАКАЗ-НАРЯДУ:', style: 'totalLabel' },
        { text: formatRub(expense.amount), style: 'totalAmount' },
      ]);

      content.push({
        margin: [220, 4, 0, 20],
        table: {
          widths: ['*', 95],
          body: summaryRows,
        },
        layout: {
          hLineWidth: (i: number, node: { table: { body: unknown[] } }) =>
            i === node.table.body.length - 1 ? 1 : 0,
          vLineWidth: () => 0,
          hLineColor: () => '#0F172A',
          fillColor: (i: number, node: { table: { body: unknown[] } }) =>
            i === node.table.body.length - 1 ? '#F1F5F9' : null,
          paddingLeft: () => 8,
          paddingRight: () => 8,
          paddingTop: () => 5,
          paddingBottom: () => 5,
        },
      });
    }

    // Signatures block
    content.push({
      margin: [0, 18, 0, 0],
      columns: [
        {
          width: '*',
          stack: [
            { text: 'Исполнитель / Мастер-приёмщик:', style: 'metaLabel' },
            {
              text: expense.serviceName || ' ',
              style: 'tdMuted',
              margin: [0, 2, 0, 16],
            },
            {
              canvas: [
                {
                  type: 'line',
                  x1: 0,
                  y1: 0,
                  x2: 210,
                  y2: 0,
                  lineWidth: 0.6,
                  lineColor: '#94A3B8',
                },
              ],
            },
            {
              text: 'подпись / расшифровка',
              style: 'footerText',
              margin: [0, 2, 0, 0],
            },
          ],
        },
        {
          width: '*',
          stack: [
            { text: 'Заказчик / Владелец автомобиля:', style: 'metaLabel' },
            {
              text: owner.name || owner.email,
              style: 'tdMuted',
              margin: [0, 2, 0, 16],
            },
            {
              canvas: [
                {
                  type: 'line',
                  x1: 0,
                  y1: 0,
                  x2: 210,
                  y2: 0,
                  lineWidth: 0.6,
                  lineColor: '#94A3B8',
                },
              ],
            },
            {
              text: 'подпись / расшифровка',
              style: 'footerText',
              margin: [0, 2, 0, 0],
            },
          ],
        },
      ],
    });

    const docDefinition: TDocumentDefinitions = {
      pageSize: 'A4',
      pageMargins: [40, 36, 40, 42],
      defaultStyle: { font: 'DejaVuSans', fontSize: 9 },
      styles: this.getBaseStyles(),
      content,
      footer: (currentPage, pageCount) => ({
        margin: [40, 8, 40, 0],
        columns: [
          {
            text: `AutoNotes • Документ сформирован ${formatDateRu(new Date())}`,
            style: 'footerText',
          },
          {
            text: `Стр. ${currentPage} из ${pageCount}`,
            style: 'footerText',
            alignment: 'right',
          },
        ],
      }),
    };

    return this.getPdfMake().createPdf(docDefinition).getBuffer();
  }

  async generateMaintenanceSummaryPdf(
    vehicle: PdfVehicleInfo,
    owner: PdfOwnerInfo,
    expenses: PdfWorkOrderExpense[],
    options: { title?: string; hidePrices?: boolean } = {},
  ): Promise<Buffer> {
    const hidePrices = Boolean(options.hidePrices);
    const sorted = [...expenses].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    const totalAmount = sorted.reduce((s, e) => s + e.amount, 0);
    const totalParts = sorted.reduce(
      (s, e) =>
        s +
        normalizeParts(e.parts).reduce((ps, p) => ps + p.quantity * p.price, 0),
      0,
    );
    const totalLabor = sorted.reduce((s, e) => s + (e.laborCost ?? 0), 0);

    const content: Content[] = [
      {
        columns: [
          {
            stack: [
              { text: 'AUTONOTES', style: 'brand' },
              {
                text: 'Сервисная книжка и заказ-наряды',
                style: 'brandSub',
                margin: [0, 2, 0, 0],
              },
            ],
          },
          {
            stack: [
              {
                text: options.title || 'СВОДНЫЙ ЗАКАЗ-НАРЯД ПО ТО',
                style: 'docTitle',
              },
              {
                text: `Дата формирования: ${formatDateRu(new Date())} • Записей: ${sorted.length}`,
                style: 'docSub',
                margin: [0, 2, 0, 0],
              },
            ],
          },
        ],
        margin: [0, 0, 0, 10],
      },
      {
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 0,
            x2: 515,
            y2: 0,
            lineWidth: 1.5,
            lineColor: '#0F172A',
          },
        ],
        margin: [0, 0, 0, 12],
      },
      this.buildVehicleBlock(vehicle, owner),
    ];

    if (!hidePrices) {
      content.push({
        margin: [0, 0, 0, 14],
        table: {
          widths: ['*', '*', '*', '*'],
          body: [
            [
              { text: 'ВИЗИТОВ ТО', style: 'metaLabel' },
              { text: 'ЗАПЧАСТИ', style: 'metaLabel' },
              { text: 'РАБОТЫ', style: 'metaLabel' },
              { text: 'ОБЩАЯ СУММА', style: 'metaLabel' },
            ],
            [
              { text: String(sorted.length), style: 'metaValueMono' },
              { text: formatRub(totalParts), style: 'metaValueMono' },
              { text: formatRub(totalLabor), style: 'metaValueMono' },
              { text: formatRub(totalAmount), style: 'metaValueMono' },
            ],
          ],
        },
        layout: this.tableLayout(),
      });
    }

    sorted.forEach((exp, index) => {
      const parts = normalizeParts(exp.parts);
      const orderNum = makeOrderNumber(exp.date, exp.id);
      const visitHeaderLeft = `${index + 1}. ${formatDateRu(exp.date)} • ${exp.category.name}${
        exp.mileage ? ` • ${formatKm(exp.mileage)}` : ''
      }`;
      const visitHeaderRight = hidePrices
        ? orderNum
        : `${orderNum} • ${formatRub(exp.amount)}`;

      const visitStack: Content[] = [
        {
          table: {
            widths: ['*', 'auto'],
            body: [
              [
                {
                  text: visitHeaderLeft,
                  style: 'metaValue',
                  fillColor: '#F1F5F9',
                },
                {
                  text: visitHeaderRight,
                  style: 'metaValueMono',
                  alignment: 'right',
                  fillColor: '#F1F5F9',
                },
              ],
            ],
          },
          layout: {
            hLineWidth: () => 0.6,
            vLineWidth: () => 0.6,
            hLineColor: () => '#CBD5E1',
            vLineColor: () => '#CBD5E1',
            paddingLeft: () => 7,
            paddingRight: () => 7,
            paddingTop: () => 4,
            paddingBottom: () => 4,
          },
        },
      ];

      const subInfo: string[] = [];
      if (exp.serviceInterval)
        subInfo.push(`Регламент: ${exp.serviceInterval.name}`);
      if (exp.serviceName)
        subInfo.push(`СТО / Исполнитель: ${exp.serviceName}`);
      if (!hidePrices && exp.laborCost && exp.laborCost > 0) {
        subInfo.push(`Стоимость работ: ${formatRub(exp.laborCost)}`);
      }
      if (subInfo.length > 0) {
        visitStack.push({
          text: subInfo.join('  |  '),
          style: 'tdMuted',
          margin: [2, 4, 2, 2],
        });
      }
      if (exp.description) {
        visitStack.push({
          text: exp.description,
          style: 'td',
          margin: [2, 2, 2, 4],
        });
      }

      if (parts.length > 0) {
        const header: TableCell[] = hidePrices
          ? [
              { text: 'Запчасть / материал', style: 'th' },
              { text: 'Артикул', style: 'th' },
              { text: 'Кол-во', style: 'th', alignment: 'center' },
            ]
          : [
              { text: 'Запчасть / материал', style: 'th' },
              { text: 'Артикул', style: 'th' },
              { text: 'Кол-во', style: 'th', alignment: 'center' },
              { text: 'Цена', style: 'th', alignment: 'right' },
              { text: 'Сумма', style: 'th', alignment: 'right' },
            ];

        const body: TableCell[][] = parts.map((p) =>
          hidePrices
            ? [
                { text: p.name, style: 'td' },
                { text: p.article || '—', style: 'tdMono' },
                {
                  text: `${p.quantity} шт.`,
                  style: 'tdMono',
                  alignment: 'center',
                },
              ]
            : [
                { text: p.name, style: 'td' },
                { text: p.article || '—', style: 'tdMono' },
                {
                  text: `${p.quantity} шт.`,
                  style: 'tdMono',
                  alignment: 'center',
                },
                {
                  text: formatRub(p.price),
                  style: 'tdMono',
                  alignment: 'right',
                },
                {
                  text: formatRub(p.quantity * p.price),
                  style: 'tdMono',
                  alignment: 'right',
                },
              ],
        );

        visitStack.push({
          margin: [0, 3, 0, 0],
          table: {
            headerRows: 1,
            widths: hidePrices ? ['*', 120, 60] : ['*', 100, 48, 64, 70],
            body: [header, ...body],
          },
          layout: this.tableLayout(),
        });
      }

      content.push({
        unbreakable: parts.length <= 8,
        margin: [0, 0, 0, 12],
        stack: visitStack,
      });
    });

    const docDefinition: TDocumentDefinitions = {
      pageSize: 'A4',
      pageMargins: [40, 36, 40, 42],
      defaultStyle: { font: 'DejaVuSans', fontSize: 9 },
      styles: this.getBaseStyles(),
      content,
      footer: (currentPage, pageCount) => ({
        margin: [40, 8, 40, 0],
        columns: [
          {
            text: `AutoNotes • Сервисная история ${vehicle.brand} ${vehicle.model}`,
            style: 'footerText',
          },
          {
            text: `Стр. ${currentPage} из ${pageCount}`,
            style: 'footerText',
            alignment: 'right',
          },
        ],
      }),
    };

    return this.getPdfMake().createPdf(docDefinition).getBuffer();
  }

  async generatePartsListPdf(
    vehicle: PdfVehicleInfo,
    owner: PdfOwnerInfo,
    items: PdfPartExportItem[],
    options: { includeLocation?: boolean } = {},
  ): Promise<Buffer> {
    const includeLocation = Boolean(options.includeLocation);
    const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

    const header: TableCell[] = includeLocation
      ? [
          { text: '№', style: 'th', alignment: 'center' },
          { text: 'Наименование запчасти', style: 'th' },
          { text: 'Артикул', style: 'th' },
          { text: 'Кол-во', style: 'th', alignment: 'center' },
          { text: 'Место хранения', style: 'th' },
        ]
      : [
          { text: '№', style: 'th', alignment: 'center' },
          { text: 'Наименование запчасти', style: 'th' },
          { text: 'Артикул', style: 'th' },
          { text: 'Кол-во', style: 'th', alignment: 'center' },
        ];

    const rows: TableCell[][] = items.map((item, idx) =>
      includeLocation
        ? [
            { text: String(idx + 1), style: 'td', alignment: 'center' },
            { text: item.name, style: 'td' },
            { text: item.article || '—', style: 'tdMono' },
            {
              text: `${item.quantity} шт.`,
              style: 'tdMono',
              alignment: 'center',
            },
            { text: item.location || '—', style: 'tdMuted' },
          ]
        : [
            { text: String(idx + 1), style: 'td', alignment: 'center' },
            { text: item.name, style: 'td' },
            { text: item.article || '—', style: 'tdMono' },
            {
              text: `${item.quantity} шт.`,
              style: 'tdMono',
              alignment: 'center',
            },
          ],
    );

    const content: Content[] = [
      {
        columns: [
          {
            stack: [
              { text: 'AUTONOTES', style: 'brand' },
              {
                text: 'Лист комплектации запчастей',
                style: 'brandSub',
                margin: [0, 2, 0, 0],
              },
            ],
          },
          {
            stack: [
              { text: 'СПИСОК ЗАПЧАСТЕЙ', style: 'docTitle' },
              {
                text: `Дата: ${formatDateRu(new Date())} • Позиций: ${items.length} (${totalQuantity} шт.)`,
                style: 'docSub',
                margin: [0, 2, 0, 0],
              },
            ],
          },
        ],
        margin: [0, 0, 0, 10],
      },
      {
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 0,
            x2: 515,
            y2: 0,
            lineWidth: 1.5,
            lineColor: '#0F172A',
          },
        ],
        margin: [0, 0, 0, 12],
      },
      this.buildVehicleBlock(vehicle, owner),
      {
        margin: [0, 0, 0, 14],
        table: {
          headerRows: 1,
          widths: includeLocation
            ? [24, '*', 115, 56, 100]
            : [26, '*', 140, 70],
          body: [header, ...rows],
        },
        layout: this.tableLayout(),
      },
      {
        text: `Итого: ${items.length} поз. • Общее количество: ${totalQuantity} шт.`,
        style: 'metaValue',
        alignment: 'right',
        margin: [0, 0, 0, 18],
      },
    ];

    const docDefinition: TDocumentDefinitions = {
      pageSize: 'A4',
      pageMargins: [40, 36, 40, 42],
      defaultStyle: { font: 'DejaVuSans', fontSize: 9 },
      styles: this.getBaseStyles(),
      content,
      footer: (currentPage, pageCount) => ({
        margin: [40, 8, 40, 0],
        columns: [
          {
            text: `AutoNotes • Список запчастей (без цен) • ${vehicle.brand} ${vehicle.model}`,
            style: 'footerText',
          },
          {
            text: `Стр. ${currentPage} из ${pageCount}`,
            style: 'footerText',
            alignment: 'right',
          },
        ],
      }),
    };

    return this.getPdfMake().createPdf(docDefinition).getBuffer();
  }
}
