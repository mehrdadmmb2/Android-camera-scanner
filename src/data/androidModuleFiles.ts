import { MODULE_CORE_FILES, type ModuleFile } from './moduleCoreFiles';
import { MODULE_UI_FILES } from './moduleUiFiles';

export type { ModuleFile } from './moduleCoreFiles';

export const ANDROID_MODULE_FILES: ModuleFile[] = [
  ...MODULE_CORE_FILES,
  ...MODULE_UI_FILES,
];

export const SAMPLE_DOCUMENTS = [
  {
    id: 'invoice',
    titleFa: 'فاکتور فروش (روی میز چوبی)',
    titleEn: 'Business Invoice (Desk)',
    imageUrl: '/src/assets/images/sample_invoice_desk_1797428646037.jpg',
    defaultQuad: [
      { x: 0.068, y: 0.228 },
      { x: 0.725, y: 0.105 },
      { x: 0.965, y: 0.745 },
      { x: 0.281, y: 0.891 },
    ] as const,
  },
  {
    id: 'contract',
    titleFa: 'قرارداد حقوقی (سند چاپی)',
    titleEn: 'Legal Contract (Slate Table)',
    imageUrl: '/src/assets/images/sample_contract_table_1797428648569.jpg',
    defaultQuad: [
      { x: 0.101, y: 0.118 },
      { x: 0.916, y: 0.116 },
      { x: 0.918, y: 0.903 },
      { x: 0.105, y: 0.901 },
    ] as const,
  },
  {
    id: 'spec',
    titleFa: 'برگه مشخصات فنی (زاویه‌دار)',
    titleEn: 'Technical Spec Sheet (Angled)',
    imageUrl: '/src/assets/images/sample_receipt_slate_1797428644138.jpg',
    defaultQuad: [
      { x: 0.088, y: 0.281 },
      { x: 0.642, y: 0.123 },
      { x: 0.948, y: 0.692 },
      { x: 0.342, y: 0.858 },
    ] as const,
  },
];
