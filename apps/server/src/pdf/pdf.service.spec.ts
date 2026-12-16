const capturedDocs: unknown[] = [];

jest.mock('pdfmake', () => ({
  setUrlAccessPolicy: jest.fn(),
  setLocalAccessPolicy: jest.fn(),
  setFonts: jest.fn(),
  createPdf: jest.fn((doc: unknown) => {
    capturedDocs.push(doc);
    return {
      getBuffer: jest.fn().mockResolvedValue(Buffer.from('%PDF-1.3 mock')),
    };
  }),
}));

import { PdfService } from './pdf.service';

describe('PdfService', () => {
  let service: PdfService;

  beforeEach(() => {
    capturedDocs.length = 0;
    service = new PdfService();
  });

  const vehicle = {
    id: '11111111-1111-1111-1111-111111111111',
    brand: 'BMW',
    model: '320d G20',
    year: 2020,
    mileage: 112500,
    vin: 'WBA5V51090FH12345',
    licensePlate: 'А123ВС 777',
    registrationNumber: '99 01 123456',
  };

  const owner = {
    name: 'Алексей Иванов',
    email: 'alex@example.com',
  };

  it('builds single work order PDF with serviceName, parts and totals', async () => {
    const buffer = await service.generateWorkOrderPdf(
      {
        id: '22222222-2222-2222-2222-222222222222',
        date: '2026-12-10',
        amount: 18500,
        mileage: 112500,
        description: 'Плановое ТО: замена масла ДВС и фильтров',
        laborCost: 4500,
        serviceName: 'Автосервис BMW-Мастер',
        category: { name: 'ТО', slug: 'maintenance' },
        serviceInterval: { name: 'Замена масла ДВС' },
        parts: [
          {
            name: 'Масляный фильтр',
            article: 'OX 813/1D',
            quantity: 1,
            price: 1500,
          },
          {
            name: 'Масло 5W-30 LL-04',
            article: '83212465849',
            quantity: 5,
            price: 2500,
          },
        ],
      },
      vehicle,
      owner,
    );

    expect(buffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    const serialized = JSON.stringify(capturedDocs[0]);
    expect(serialized).toContain('ЗАКАЗ-НАРЯД ЗН-20261210-2222');
    expect(serialized).toContain('Автосервис BMW-Мастер');
    expect(serialized).toContain('OX 813/1D');
    expect(serialized).toContain('18 500 ₽');
  });

  it('hides prices in single work order when hidePrices is true', async () => {
    await service.generateWorkOrderPdf(
      {
        id: '22222222-2222-2222-2222-222222222222',
        date: '2026-12-10',
        amount: 18500,
        laborCost: 4500,
        category: { name: 'ТО', slug: 'maintenance' },
        parts: [
          {
            name: 'Масляный фильтр',
            article: 'OX 813/1D',
            quantity: 1,
            price: 1500,
          },
        ],
      },
      vehicle,
      owner,
      { hidePrices: true },
    );

    const serialized = JSON.stringify(capturedDocs[0]);
    expect(serialized).not.toContain('18 500 ₽');
    expect(serialized).not.toContain('1 500 ₽');
    expect(serialized).toContain('OX 813/1D');
  });

  it('builds summary maintenance PDF for multiple visits', async () => {
    const buffer = await service.generateMaintenanceSummaryPdf(vehicle, owner, [
      {
        id: '22222222-2222-2222-2222-222222222222',
        date: '2026-12-10',
        amount: 18500,
        mileage: 112500,
        description: 'Замена масла',
        laborCost: 4500,
        serviceName: 'СТО Центр',
        category: { name: 'ТО', slug: 'maintenance' },
        parts: [{ name: 'Фильтр', article: 'OX813', quantity: 1, price: 1500 }],
      },
    ]);

    expect(buffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    const serialized = JSON.stringify(capturedDocs[0]);
    expect(serialized).toContain('СВОДНЫЙ ЗАКАЗ-НАРЯД ПО ТО');
    expect(serialized).toContain('СТО Центр');
  });

  it('builds parts list PDF strictly without prices', async () => {
    const buffer = await service.generatePartsListPdf(
      vehicle,
      owner,
      [
        {
          name: 'Масляный фильтр',
          article: 'OX 813/1D',
          quantity: 1,
          location: 'Гараж, полка 2',
        },
        { name: 'Свечи зажигания', article: 'NGK 1578', quantity: 4 },
      ],
      { includeLocation: false },
    );

    expect(buffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    const serialized = JSON.stringify(capturedDocs[0]);
    expect(serialized).toContain('СПИСОК ЗАПЧАСТЕЙ');
    expect(serialized).toContain('OX 813/1D');
    expect(serialized).toContain('NGK 1578');
    expect(serialized).not.toContain('Цена');
    expect(serialized).not.toContain('₽');
    expect(serialized).not.toContain('Пробег');
    expect(serialized).not.toContain('СТС');
    expect(serialized).not.toContain('Владелец');
    expect(serialized).not.toContain('Лист комплектации');
    expect(serialized).not.toContain('Гараж, полка 2');
    const doc = capturedDocs[0] as {
      footer: (p: number, c: number) => unknown;
    };
    const footerStr = JSON.stringify(doc.footer(1, 1));
    expect(footerStr).toContain('data:image/png;base64,');
    expect(footerStr).toContain('AutoNotes');
    expect(footerStr).not.toContain('без цен');
  });
});
