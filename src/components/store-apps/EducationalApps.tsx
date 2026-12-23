import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  Volume2,
  Plus,
  Trash2,
  Check,
  X,
  RefreshCw,
} from 'lucide-react';
import { useI18n } from '../../i18n';

// ============================================================================
// 1. COMPLETE INTERACTIVE PERIODIC TABLE (All 118 Elements)
// ============================================================================
interface ChemicalElement {
  z: number;
  sym: string;
  en: string;
  fa: string;
  mass: number;
  cat: 'alkali' | 'alkaline' | 'transition' | 'post' | 'metalloid' | 'nonmetal' | 'halogen' | 'noble' | 'lanthanide' | 'actinide';
  group: number;
  period: number;
  phase: 'جامد' | 'مایع' | 'گاز';
  shells: string;
}

const RAW_ELEMENTS: [number, string, string, string, number, ChemicalElement['cat'], number, number, ChemicalElement['phase'], string][] = [
  [1,'H','Hydrogen','هیدروژن',1.008,'nonmetal',1,1,'گاز','1'],
  [2,'He','Helium','هلیم',4.0026,'noble',18,1,'گاز','2'],
  [3,'Li','Lithium','لیتیم',6.94,'alkali',1,2,'جامد','2, 1'],
  [4,'Be','Beryllium','بریلیم',9.0122,'alkaline',2,2,'جامد','2, 2'],
  [5,'B','Boron','بور',10.81,'metalloid',13,2,'جامد','2, 3'],
  [6,'C','Carbon','کربن',12.011,'nonmetal',14,2,'جامد','2, 4'],
  [7,'N','Nitrogen','نیتروژن',14.007,'nonmetal',15,2,'گاز','2, 5'],
  [8,'O','Oxygen','اکسیژن',15.999,'nonmetal',16,2,'گاز','2, 6'],
  [9,'F','Fluorine','فلوئور',18.998,'halogen',17,2,'گاز','2, 7'],
  [10,'Ne','Neon','نئون',20.18,'noble',18,2,'گاز','2, 8'],
  [11,'Na','Sodium','سدیم',22.99,'alkali',1,3,'جامد','2, 8, 1'],
  [12,'Mg','Magnesium','منیزیم',24.305,'alkaline',2,3,'جامد','2, 8, 2'],
  [13,'Al','Aluminium','آلومینیم',26.982,'post',13,3,'جامد','2, 8, 3'],
  [14,'Si','Silicon','سیلیسیم',28.085,'metalloid',14,3,'جامد','2, 8, 4'],
  [15,'P','Phosphorus','فسفر',30.974,'nonmetal',15,3,'جامد','2, 8, 5'],
  [16,'S','Sulfur','گوگرد',32.06,'nonmetal',16,3,'جامد','2, 8, 6'],
  [17,'Cl','Chlorine','کلر',35.45,'halogen',17,3,'گاز','2, 8, 7'],
  [18,'Ar','Argon','آرگون',39.948,'noble',18,3,'گاز','2, 8, 8'],
  [19,'K','Potassium','پتاسیم',39.098,'alkali',1,4,'جامد','2, 8, 8, 1'],
  [20,'Ca','Calcium','کلسیم',40.078,'alkaline',2,4,'جامد','2, 8, 8, 2'],
  [21,'Sc','Scandium','اسکاندیم',44.956,'transition',3,4,'جامد','2, 8, 9, 2'],
  [22,'Ti','Titanium','تیتانیم',47.867,'transition',4,4,'جامد','2, 8, 10, 2'],
  [23,'V','Vanadium','وانادیم',50.942,'transition',5,4,'جامد','2, 8, 11, 2'],
  [24,'Cr','Chromium','کروم',51.996,'transition',6,4,'جامد','2, 8, 13, 1'],
  [25,'Mn','Manganese','منگنز',54.938,'transition',7,4,'جامد','2, 8, 13, 2'],
  [26,'Fe','Iron','آهن',55.845,'transition',8,4,'جامد','2, 8, 14, 2'],
  [27,'Co','Cobalt','کبالت',58.933,'transition',9,4,'جامد','2, 8, 15, 2'],
  [28,'Ni','Nickel','نیکل',58.693,'transition',10,4,'جامد','2, 8, 16, 2'],
  [29,'Cu','Copper','مس',63.546,'transition',11,4,'جامد','2, 8, 18, 1'],
  [30,'Zn','Zinc','روی',65.38,'transition',12,4,'جامد','2, 8, 18, 2'],
  [31,'Ga','Gallium','گالیم',69.723,'post',13,4,'جامد','2, 8, 18, 3'],
  [32,'Ge','Germanium','ژرمانیم',72.63,'metalloid',14,4,'جامد','2, 8, 18, 4'],
  [33,'As','Arsenic','آرسنیک',74.922,'metalloid',15,4,'جامد','2, 8, 18, 5'],
  [34,'Se','Selenium','سلنیم',78.971,'nonmetal',16,4,'جامد','2, 8, 18, 6'],
  [35,'Br','Bromine','برم',79.904,'halogen',17,4,'مایع','2, 8, 18, 7'],
  [36,'Kr','Krypton','کریپتون',83.798,'noble',18,4,'گاز','2, 8, 18, 8'],
  [37,'Rb','Rubidium','روبیدیم',85.468,'alkali',1,5,'جامد','2, 8, 18, 8, 1'],
  [38,'Sr','Strontium','استرانسیم',87.62,'alkaline',2,5,'جامد','2, 8, 18, 8, 2'],
  [39,'Y','Yttrium','ایتریم',88.906,'transition',3,5,'جامد','2, 8, 18, 9, 2'],
  [40,'Zr','Zirconium','زیرکونیم',91.224,'transition',4,5,'جامد','2, 8, 18, 10, 2'],
  [41,'Nb','Niobium','نیوبیم',92.906,'transition',5,5,'جامد','2, 8, 18, 12, 1'],
  [42,'Mo','Molybdenum','مولیبدن',95.95,'transition',6,5,'جامد','2, 8, 18, 13, 1'],
  [43,'Tc','Technetium','تکنسیم',98,'transition',7,5,'جامد','2, 8, 18, 13, 2'],
  [44,'Ru','Ruthenium','روتنیم',101.07,'transition',8,5,'جامد','2, 8, 18, 15, 1'],
  [45,'Rh','Rhodium','رودیم',102.91,'transition',9,5,'جامد','2, 8, 18, 16, 1'],
  [46,'Pd','Palladium','پالادیم',106.42,'transition',10,5,'جامد','2, 8, 18, 18'],
  [47,'Ag','Silver','نقره',107.87,'transition',11,5,'جامد','2, 8, 18, 18, 1'],
  [48,'Cd','Cadmium','کادمیم',112.41,'transition',12,5,'جامد','2, 8, 18, 18, 2'],
  [49,'In','Indium','ایندیم',114.82,'post',13,5,'جامد','2, 8, 18, 18, 3'],
  [50,'Sn','Tin','قلع',118.71,'post',14,5,'جامد','2, 8, 18, 18, 4'],
  [51,'Sb','Antimony','آنتیموان',121.76,'metalloid',15,5,'جامد','2, 8, 18, 18, 5'],
  [52,'Te','Tellurium','تلوریم',127.6,'metalloid',16,5,'جامد','2, 8, 18, 18, 6'],
  [53,'I','Iodine','ید',126.9,'halogen',17,5,'جامد','2, 8, 18, 18, 7'],
  [54,'Xe','Xenon','زنون',131.29,'noble',18,5,'گاز','2, 8, 18, 18, 8'],
  [55,'Cs','Cesium','سزیم',132.91,'alkali',1,6,'جامد','2, 8, 18, 18, 8, 1'],
  [56,'Ba','Barium','باریم',137.33,'alkaline',2,6,'جامد','2, 8, 18, 18, 8, 2'],
  [57,'La','Lanthanum','لانتان',138.91,'lanthanide',3,9,'جامد','2, 8, 18, 18, 9, 2'],
  [58,'Ce','Cerium','سریم',140.12,'lanthanide',4,9,'جامد','2, 8, 18, 19, 9, 2'],
  [59,'Pr','Praseodymium','پراسئودیمیم',140.91,'lanthanide',5,9,'جامد','2, 8, 18, 21, 8, 2'],
  [60,'Nd','Neodymium','نئودیمیم',144.24,'lanthanide',6,9,'جامد','2, 8, 18, 22, 8, 2'],
  [61,'Pm','Promethium','پرومتیم',145,'lanthanide',7,9,'جامد','2, 8, 18, 23, 8, 2'],
  [62,'Sm','Samarium','ساماریم',150.36,'lanthanide',8,9,'جامد','2, 8, 18, 24, 8, 2'],
  [63,'Eu','Europium','یوروپیم',151.96,'lanthanide',9,9,'جامد','2, 8, 18, 25, 8, 2'],
  [64,'Gd','Gadolinium','گادولینیم',157.25,'lanthanide',10,9,'جامد','2, 8, 18, 25, 9, 2'],
  [65,'Tb','Terbium','تربیم',158.93,'lanthanide',11,9,'جامد','2, 8, 18, 27, 8, 2'],
  [66,'Dy','Dysprosium','دیسپروزیم',162.5,'lanthanide',12,9,'جامد','2, 8, 18, 28, 8, 2'],
  [67,'Ho','Holmium','هولمیم',164.93,'lanthanide',13,9,'جامد','2, 8, 18, 29, 8, 2'],
  [68,'Er','Erbium','اربیم',167.26,'lanthanide',14,9,'جامد','2, 8, 18, 30, 8, 2'],
  [69,'Tm','Thulium','تولیم',168.93,'lanthanide',15,9,'جامد','2, 8, 18, 31, 8, 2'],
  [70,'Yb','Ytterbium','ایتربیم',173.05,'lanthanide',16,9,'جامد','2, 8, 18, 32, 8, 2'],
  [71,'Lu','Lutetium','لوتتیم',174.97,'lanthanide',17,9,'جامد','2, 8, 18, 32, 9, 2'],
  [72,'Hf','Hafnium','هافنیم',178.49,'transition',4,6,'جامد','2, 8, 18, 32, 10, 2'],
  [73,'Ta','Tantalum','تانتالم',180.95,'transition',5,6,'جامد','2, 8, 18, 32, 11, 2'],
  [74,'W','Tungsten','تنگستن',183.84,'transition',6,6,'جامد','2, 8, 18, 32, 12, 2'],
  [75,'Re','Rhenium','رنیم',186.21,'transition',7,6,'جامد','2, 8, 18, 32, 13, 2'],
  [76,'Os','Osmium','اسمیم',190.23,'transition',8,6,'جامد','2, 8, 18, 32, 14, 2'],
  [77,'Ir','Iridium','ایریدیم',192.22,'transition',9,6,'جامد','2, 8, 18, 32, 15, 2'],
  [78,'Pt','Platinum','پلاتین',195.08,'transition',10,6,'جامد','2, 8, 18, 32, 17, 1'],
  [79,'Au','Gold','طلا',196.97,'transition',11,6,'جامد','2, 8, 18, 32, 18, 1'],
  [80,'Hg','Mercury','جیوه',200.59,'transition',12,6,'مایع','2, 8, 18, 32, 18, 2'],
  [81,'Tl','Thallium','تالیم',204.38,'post',13,6,'جامد','2, 8, 18, 32, 18, 3'],
  [82,'Pb','Lead','سرب',207.2,'post',14,6,'جامد','2, 8, 18, 32, 18, 4'],
  [83,'Bi','Bismuth','بیسموت',208.98,'post',15,6,'جامد','2, 8, 18, 32, 18, 5'],
  [84,'Po','Polonium','پولونیم',209,'metalloid',16,6,'جامد','2, 8, 18, 32, 18, 6'],
  [85,'At','Astatine','استاتین',210,'halogen',17,6,'جامد','2, 8, 18, 32, 18, 7'],
  [86,'Rn','Radon','رادون',222,'noble',18,6,'گاز','2, 8, 18, 32, 18, 8'],
  [87,'Fr','Francium','فرانسیم',223,'alkali',1,7,'جامد','2, 8, 18, 32, 18, 8, 1'],
  [88,'Ra','Radium','رادیم',226,'alkaline',2,7,'جامد','2, 8, 18, 32, 18, 8, 2'],
  [89,'Ac','Actinium','اکتینیم',227,'actinide',3,10,'جامد','2, 8, 18, 32, 18, 9, 2'],
  [90,'Th','Thorium','توریم',232.04,'actinide',4,10,'جامد','2, 8, 18, 32, 18, 10, 2'],
  [91,'Pa','Protactinium','پروتاکتینیم',231.04,'actinide',5,10,'جامد','2, 8, 18, 32, 20, 9, 2'],
  [92,'U','Uranium','اورانیم',238.03,'actinide',6,10,'جامد','2, 8, 18, 32, 21, 9, 2'],
  [93,'Np','Neptunium','نپتونیم',237,'actinide',7,10,'جامد','2, 8, 18, 32, 22, 9, 2'],
  [94,'Pu','Plutonium','پلوتونیم',244,'actinide',8,10,'جامد','2, 8, 18, 32, 24, 8, 2'],
  [95,'Am','Americium','امریسیم',243,'actinide',9,10,'جامد','2, 8, 18, 32, 25, 8, 2'],
  [96,'Cm','Curium','کوریم',247,'actinide',10,10,'جامد','2, 8, 18, 32, 25, 9, 2'],
  [97,'Bk','Berkelium','برکلیم',247,'actinide',11,10,'جامد','2, 8, 18, 32, 27, 8, 2'],
  [98,'Cf','Californium','کالیفرنیم',251,'actinide',12,10,'جامد','2, 8, 18, 32, 28, 8, 2'],
  [99,'Es','Einsteinium','اینشتینیم',252,'actinide',13,10,'جامد','2, 8, 18, 32, 29, 8, 2'],
  [100,'Fm','Fermium','فرمیم',257,'actinide',14,10,'جامد','2, 8, 18, 32, 30, 8, 2'],
  [101,'Md','Mendelevium','مندلیفیم',258,'actinide',15,10,'جامد','2, 8, 18, 32, 31, 8, 2'],
  [102,'No','Nobelium','نوبلیم',259,'actinide',16,10,'جامد','2, 8, 18, 32, 32, 8, 2'],
  [103,'Lr','Lawrencium','لارنسیم',266,'actinide',17,10,'جامد','2, 8, 18, 32, 32, 8, 3'],
  [104,'Rf','Rutherfordium','رادرفوردیم',267,'transition',4,7,'جامد','2, 8, 18, 32, 32, 10, 2'],
  [105,'Db','Dubnium','دوبنیم',268,'transition',5,7,'جامد','2, 8, 18, 32, 32, 11, 2'],
  [106,'Sg','Seaborgium','سیبورگیم',269,'transition',6,7,'جامد','2, 8, 18, 32, 32, 12, 2'],
  [107,'Bh','Bohrium','بوریم',270,'transition',7,7,'جامد','2, 8, 18, 32, 32, 13, 2'],
  [108,'Hs','Hassium','هاسیم',277,'transition',8,7,'جامد','2, 8, 18, 32, 32, 14, 2'],
  [109,'Mt','Meitnerium','مایتنریم',278,'transition',9,7,'جامد','2, 8, 18, 32, 32, 15, 2'],
  [110,'Ds','Darmstadtium','دارمشتاتیم',281,'transition',10,7,'جامد','2, 8, 18, 32, 32, 17, 1'],
  [111,'Rg','Roentgenium','رونتگنیم',282,'transition',11,7,'جامد','2, 8, 18, 32, 32, 18, 1'],
  [112,'Cn','Copernicium','کوپرنیسیم',285,'transition',12,7,'جامد','2, 8, 18, 32, 32, 18, 2'],
  [113,'Nh','Nihonium','نیهونیم',286,'post',13,7,'جامد','2, 8, 18, 32, 32, 18, 3'],
  [114,'Fl','Flerovium','فلروویم',289,'post',14,7,'جامد','2, 8, 18, 32, 32, 18, 4'],
  [115,'Mc','Moscovium','مسکوویم',290,'post',15,7,'جامد','2, 8, 18, 32, 32, 18, 5'],
  [116,'Lv','Livermorium','لیورموریم',293,'post',16,7,'جامد','2, 8, 18, 32, 32, 18, 6'],
  [117,'Ts','Tennessine','تنسین',294,'halogen',17,7,'جامد','2, 8, 18, 32, 32, 18, 7'],
  [118,'Og','Oganesson','اوگانسون',294,'noble',18,7,'گاز','2, 8, 18, 32, 32, 18, 8'],
];

export const ELEMENTS_LIST: ChemicalElement[] = RAW_ELEMENTS.map(
  ([z, sym, en, fa, mass, cat, group, period, phase, shells]) => ({
    z,
    sym,
    en,
    fa,
    mass,
    cat,
    group,
    period,
    phase,
    shells,
  })
);

const ELEMENT_BY_SYM: Record<string, ChemicalElement> = Object.fromEntries(
  ELEMENTS_LIST.map((e) => [e.sym, e])
);

const CAT_META: Record<ChemicalElement['cat'], { label: string; enLabel: string; cls: string }> = {
  alkali: { label: 'فلز قلیایی', enLabel: 'Alkali Metal', cls: 'bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200' },
  alkaline: { label: 'فلز قلیایی خاکی', enLabel: 'Alkaline Earth', cls: 'bg-orange-100 dark:bg-orange-950/60 border-orange-300 dark:border-orange-800 text-orange-900 dark:text-orange-200' },
  transition: { label: 'فلز واسطه', enLabel: 'Transition Metal', cls: 'bg-amber-50 dark:bg-amber-950/45 border-amber-300/80 dark:border-amber-800/80 text-amber-900 dark:text-amber-200' },
  post: { label: 'فلز پس‌واسطه', enLabel: 'Post-Transition', cls: 'bg-emerald-100 dark:bg-emerald-950/55 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200' },
  metalloid: { label: 'شبه‌فلز', enLabel: 'Metalloid', cls: 'bg-teal-100 dark:bg-teal-950/55 border-teal-300 dark:border-teal-800 text-teal-900 dark:text-teal-200' },
  nonmetal: { label: 'نافلز', enLabel: 'Nonmetal', cls: 'bg-sky-100 dark:bg-sky-950/55 border-sky-300 dark:border-sky-800 text-sky-900 dark:text-sky-200' },
  halogen: { label: 'هالوژن', enLabel: 'Halogen', cls: 'bg-cyan-100 dark:bg-cyan-950/55 border-cyan-300 dark:border-cyan-800 text-cyan-900 dark:text-cyan-200' },
  noble: { label: 'گاز نجیب', enLabel: 'Noble Gas', cls: 'bg-indigo-100 dark:bg-indigo-950/55 border-indigo-300 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200' },
  lanthanide: { label: 'لانتانید', enLabel: 'Lanthanide', cls: 'bg-slate-200 dark:bg-slate-800 border-slate-400/70 dark:border-slate-600 text-slate-900 dark:text-slate-100' },
  actinide: { label: 'اکتینید', enLabel: 'Actinide', cls: 'bg-stone-200 dark:bg-stone-800 border-stone-400/70 dark:border-stone-600 text-stone-900 dark:text-stone-100' },
};

const PHASE_EN: Record<ChemicalElement['phase'], string> = {
  'جامد': 'Solid',
  'مایع': 'Liquid',
  'گاز': 'Gas',
};

export function PeriodicTableApp() {
  const { isEn, dir } = useI18n();
  const [selected, setSelected] = useState<ChemicalElement>(ELEMENTS_LIST[5]); // Carbon
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');

  const query = search.trim().toLowerCase();
  const isHighlighted = (el: ChemicalElement) => {
    if (catFilter !== 'all' && el.cat !== catFilter) return false;
    if (!query) return true;
    return (
      el.fa.includes(query) ||
      el.en.toLowerCase().includes(query) ||
      el.sym.toLowerCase() === query ||
      String(el.z) === query
    );
  };

  return (
    <div dir={dir} className="space-y-4">
      {/* Top Search & Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className={`pointer-events-none absolute ${isEn ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400`} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isEn ? 'Search name, symbol (Fe), or atomic number (26)...' : 'جستجوی نام فارسی، انگلیسی، نماد (Fe) یا عدد اتمی (26)...'}
            className={`w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] ${isEn ? 'pl-9 pr-3' : 'pr-9 pl-3'} py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none`}
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">{isEn ? 'All groups (118 elements)' : 'همه گروه‌ها (۱۱۸ عنصر)'}</option>
          {Object.entries(CAT_META).map(([k, v]) => (
            <option key={k} value={k}>
              {isEn ? v.enLabel : v.label}
            </option>
          ))}
        </select>
      </div>

      {/* Selected Element Inspector */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C] p-4">
        <div className="md:col-span-3 flex items-center gap-3">
          <div
            className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border ${CAT_META[selected.cat].cls}`}
          >
            <span className="text-[11px] font-mono-code opacity-80">{selected.z}</span>
            <span className="text-2xl font-bold font-mono-code leading-tight">{selected.sym}</span>
            <span className="text-[10px] font-mono-code">{selected.mass}</span>
          </div>
          <div>
            <div className="text-base font-bold text-slate-900 dark:text-slate-100">{isEn ? selected.en : selected.fa}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-code">{isEn ? selected.fa : selected.en}</div>
            <div className="mt-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
              {isEn ? CAT_META[selected.cat].enLabel : CAT_META[selected.cat].label}
            </div>
          </div>
        </div>
        <div className="md:col-span-9 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#181B22] p-2.5">
            <div className="text-[10.5px] text-slate-400">{isEn ? 'Atomic # / Period' : 'عدد اتمی / دوره'}</div>
            <div className="mt-0.5 font-mono-code font-semibold text-slate-900 dark:text-slate-100">
              Z = {selected.z} · {isEn ? 'Period' : 'دوره'} {selected.period <= 7 ? selected.period : selected.period === 9 ? 6 : 7}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#181B22] p-2.5">
            <div className="text-[10.5px] text-slate-400">{isEn ? 'Molar mass (g/mol)' : 'جرم مولی (g/mol)'}</div>
            <div className="mt-0.5 font-mono-code font-semibold text-slate-900 dark:text-slate-100">
              {selected.mass}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#181B22] p-2.5">
            <div className="text-[10.5px] text-slate-400">{isEn ? 'State at room temp' : 'حالت در دمای اتاق'}</div>
            <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
              {isEn ? PHASE_EN[selected.phase] : selected.phase}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#181B22] p-2.5">
            <div className="text-[10.5px] text-slate-400">{isEn ? 'Electron shells' : 'لایه‌های الکترونی'}</div>
            <div className="mt-0.5 font-mono-code font-semibold text-slate-900 dark:text-slate-100" dir="ltr">
              {selected.shells}
            </div>
          </div>
        </div>
      </div>

      {/* 18-Column Authentic Periodic Grid */}
      <div className="overflow-x-auto pb-2" dir="ltr">
        <div
          className="grid gap-1 min-w-[820px]"
          style={{ gridTemplateColumns: 'repeat(18, minmax(40px, 1fr))' }}
        >
          {ELEMENTS_LIST.map((el) => {
            const match = isHighlighted(el);
            const active = selected.z === el.z;
            return (
              <button
                key={el.z}
                type="button"
                onClick={() => setSelected(el)}
                style={{ gridColumn: el.group, gridRow: el.period }}
                title={`${el.en} (${el.fa}) - ${el.mass}`}
                className={`flex flex-col items-center justify-center rounded-lg border py-1 px-0.5 transition-all duration-150 ${
                  CAT_META[el.cat].cls
                } ${active ? 'ring-2 ring-indigo-600 scale-110 z-10 shadow-md' : 'hover:scale-105'} ${
                  match ? 'opacity-100' : 'opacity-20'
                }`}
              >
                <span className="text-[8.5px] font-mono-code leading-none opacity-75">{el.z}</span>
                <span className="text-xs font-bold font-mono-code leading-tight">{el.sym}</span>
                <span className="text-[7.5px] truncate max-w-full leading-none">{isEn ? el.en : el.fa}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. SCIENTIFIC CALCULATOR
// ============================================================================
function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function safeEvalMath(expr: string, deg: boolean, xVal?: number): number {
  const toRad = (v: number) => (deg ? (v * Math.PI) / 180 : v);
  const src = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi');

  if (src.length > 300 || !src.trim()) return NaN;

  type Token =
    | { type: 'num'; value: number }
    | { type: 'ident'; value: string }
    | { type: 'op'; value: string }
    | { type: 'lparen' }
    | { type: 'rparen' }
    | { type: 'comma' };

  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i += 1;
      continue;
    }
    if (ch === '*' && src[i + 1] === '*') {
      tokens.push({ type: 'op', value: '^' });
      i += 2;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      const start = i;
      while (i < src.length && /[0-9.]/.test(src[i])) i += 1;
      if (i < src.length && (src[i] === 'e' || src[i] === 'E')) {
        const next = src[i + 1];
        if (next === '+' || next === '-' || (next && /[0-9]/.test(next))) {
          i += 1;
          if (src[i] === '+' || src[i] === '-') i += 1;
          while (i < src.length && /[0-9]/.test(src[i])) i += 1;
        }
      }
      const raw = src.slice(start, i);
      const num = Number(raw);
      if (!Number.isFinite(num)) return NaN;
      tokens.push({ type: 'num', value: num });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      const start = i;
      while (i < src.length && /[a-zA-Z0-9]/.test(src[i])) i += 1;
      tokens.push({ type: 'ident', value: src.slice(start, i).toLowerCase() });
      continue;
    }
    return NaN;
  }

  let pos = 0;
  let depth = 0;
  const MAX_DEPTH = 64;

  const funcs: Record<string, (...args: number[]) => number> = {
    sin: (v) => Math.sin(toRad(v)),
    cos: (v) => Math.cos(toRad(v)),
    tan: (v) => Math.tan(toRad(v)),
    asin: (v) => (deg ? (Math.asin(v) * 180) / Math.PI : Math.asin(v)),
    acos: (v) => (deg ? (Math.acos(v) * 180) / Math.PI : Math.acos(v)),
    atan: (v) => (deg ? (Math.atan(v) * 180) / Math.PI : Math.atan(v)),
    sqrt: Math.sqrt,
    abs: Math.abs,
    log: Math.log10,
    ln: Math.log,
    exp: Math.exp,
    pow: (a, b) => Math.pow(a, b),
    fact: factorial,
  };

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseAddSub = (): number => {
    let left = parseMulDiv();
    while (pos < tokens.length) {
      const t = peek();
      if (t.type === 'op' && (t.value === '+' || t.value === '-')) {
        consume();
        const right = parseMulDiv();
        left = t.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  };

  const parseMulDiv = (): number => {
    let left = parseUnary();
    while (pos < tokens.length) {
      const t = peek();
      if (t.type === 'op' && (t.value === '*' || t.value === '/')) {
        consume();
        const right = parseUnary();
        left = t.value === '*' ? left * right : left / right;
      } else {
        break;
      }
    }
    return left;
  };

  const parseUnary = (): number => {
    if (++depth > MAX_DEPTH) return NaN;
    try {
      const t = peek();
      if (t && t.type === 'op' && (t.value === '+' || t.value === '-')) {
        consume();
        const v = parseUnary();
        return t.value === '-' ? -v : v;
      }
      return parsePower();
    } finally {
      depth -= 1;
    }
  };

  const parsePower = (): number => {
    const base = parsePrimary();
    if (pos < tokens.length) {
      const t = peek();
      if (t.type === 'op' && t.value === '^') {
        consume();
        const exp = parseUnary();
        return Math.pow(base, exp);
      }
    }
    return base;
  };

  const parsePrimary = (): number => {
    const t = consume();
    if (!t) return NaN;
    if (t.type === 'num') return t.value;
    if (t.type === 'lparen') {
      const val = parseAddSub();
      const close = consume();
      if (!close || close.type !== 'rparen') return NaN;
      return val;
    }
    if (t.type === 'ident') {
      if (t.value === 'pi') return Math.PI;
      if (t.value === 'e') return Math.E;
      if (t.value === 'x') return xVal ?? 0;
      const fn = Object.prototype.hasOwnProperty.call(funcs, t.value) ? funcs[t.value] : undefined;
      if (!fn) return NaN;
      const open = consume();
      if (!open || open.type !== 'lparen') return NaN;
      const args: number[] = [];
      if (peek()?.type !== 'rparen') {
        args.push(parseAddSub());
        while (peek()?.type === 'comma') {
          consume();
          args.push(parseAddSub());
        }
      }
      const close = consume();
      if (!close || close.type !== 'rparen') return NaN;
      if (t.value === 'pow' && args.length !== 2) return NaN;
      if (t.value !== 'pow' && args.length !== 1) return NaN;
      return fn(...args);
    }
    return NaN;
  };

  try {
    const out = parseAddSub();
    if (pos !== tokens.length) return NaN;
    return typeof out === 'number' && Number.isFinite(out) ? out : NaN;
  } catch {
    return NaN;
  }
}

export function ScientificCalculatorApp() {
  const { isEn, dir } = useI18n();
  const [expr, setExpr] = useState('sin(30) + sqrt(144)');
  const [result, setResult] = useState<string>('12.5');
  const [deg, setDeg] = useState(true);
  const [history, setHistory] = useState<{ expr: string; res: string }[]>([]);

  const evaluate = (input = expr) => {
    const val = safeEvalMath(input, deg);
    const formatted = Number.isNaN(val) ? (isEn ? 'Invalid expression' : 'عبارت نامعتبر') : String(Number(val.toPrecision(10)));
    setResult(formatted);
    if (!Number.isNaN(val)) {
      setHistory((prev) => [{ expr: input, res: formatted }, ...prev].slice(0, 8));
    }
  };

  const append = (tok: string) => setExpr((prev) => prev + tok);

  const buttons = [
    ['sin(', 'cos(', 'tan(', 'sqrt(', '(', ')'],
    ['log(', 'ln(', 'fact(', '^', 'π', 'e'],
    ['7', '8', '9', '/', 'abs(', 'C'],
    ['4', '5', '6', '*', '1/', '⌫'],
    ['1', '2', '3', '-', '0', '.'],
  ];

  return (
    <div dir={dir} className="grid grid-cols-1 md:grid-cols-12 gap-4">
      <div className="md:col-span-8 space-y-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#12151C] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setDeg(true)}
                className={`px-2.5 py-1 rounded-md font-medium ${deg ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white' : 'text-slate-500'}`}
              >
                {isEn ? 'DEG' : 'درجه (DEG)'}
              </button>
              <button
                type="button"
                onClick={() => setDeg(false)}
                className={`px-2.5 py-1 rounded-md font-medium ${!deg ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white' : 'text-slate-500'}`}
              >
                {isEn ? 'RAD' : 'رادیان (RAD)'}
              </button>
            </div>
            <span className="text-[11px] text-slate-400">{isEn ? 'Press Enter to calculate' : 'برای محاسبه Enter بزنید'}</span>
          </div>
          <input
            type="text"
            dir="ltr"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && evaluate()}
            className="w-full bg-transparent text-left font-mono-code text-base text-slate-700 dark:text-slate-200 focus:outline-none"
          />
          <div dir="ltr" className="text-left font-mono-code text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            = {result}
          </div>
        </div>

        <div className="grid grid-cols-6 gap-1.5" dir="ltr">
          {buttons.flat().map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                if (b === 'C') {
                  setExpr('');
                  setResult('0');
                } else if (b === '⌫') {
                  setExpr((p) => p.slice(0, -1));
                } else {
                  append(b);
                }
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] py-2.5 text-xs font-mono-code font-medium text-slate-800 dark:text-slate-100 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:border-indigo-300 transition-colors"
            >
              {b}
            </button>
          ))}
          <button
            type="button"
            onClick={() => append('+')}
            className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] py-2.5 text-sm font-mono-code font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => evaluate()}
            className="col-span-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            {isEn ? 'Calculate (=)' : 'محاسبه (=)'}
          </button>
        </div>
      </div>

      <div className="md:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C] p-3.5 space-y-2">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">{isEn ? 'History' : 'تاریخچه محاسبات'}</div>
        {history.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">{isEn ? 'No calculations yet.' : 'هنوز محاسبه‌ای ثبت نشده است.'}</p>
        ) : (
          <div className="space-y-1.5">
            {history.map((h, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setExpr(h.expr);
                  setResult(h.res);
                }}
                dir="ltr"
                className="w-full rounded-lg border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-[#181B22] p-2 text-left hover:border-indigo-400 transition-colors"
              >
                <div className="truncate font-mono-code text-[11px] text-slate-500">{h.expr}</div>
                <div className="font-mono-code text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  = {h.res}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 3. MATH FUNCTION GRAPH PLOTTER
// ============================================================================
export function GraphPlotterApp() {
  const { isEn, dir } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fn1, setFn1] = useState('sin(x) * 2');
  const [fn2, setFn2] = useState('0.25 * x^2 - 2');
  const [scale, setScale] = useState(35);
  const [hoverCoord, setHoverCoord] = useState<{ x: number; y1: number; y2: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    ctx.fillStyle = '#0F131B';
    ctx.fillRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 1;
    for (let x = cx % scale; x < w; x += scale) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = cy % scale; y < h; y += scale) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(226,232,240,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    const plotCurve = (formula: string, color: string) => {
      if (!formula.trim()) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      let started = false;
      for (let px = 0; px < w; px += 1.5) {
        const x = (px - cx) / scale;
        const y = safeEvalMath(formula, false, x);
        if (Number.isNaN(y) || Math.abs(y) > 1000) {
          started = false;
          continue;
        }
        const py = cy - y * scale;
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    };

    plotCurve(fn1, '#38BDF8');
    plotCurve(fn2, '#F59E0B');
  }, [fn1, fn2, scale]);

  return (
    <div dir={dir} className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-2">
          <span className="text-xs font-mono-code font-bold text-sky-500">f(x) =</span>
          <input
            type="text"
            dir="ltr"
            value={fn1}
            onChange={(e) => setFn1(e.target.value)}
            className="flex-1 bg-transparent font-mono-code text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
          />
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-2">
          <span className="text-xs font-mono-code font-bold text-amber-500">g(x) =</span>
          <input
            type="text"
            dir="ltr"
            value={fn2}
            onChange={(e) => setFn2(e.target.value)}
            className="flex-1 bg-transparent font-mono-code text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: isEn ? 'Sine / Cosine' : 'سینوسی', f1: 'sin(x) * 2', f2: 'cos(x) * 2' },
            { label: isEn ? 'Parabola & Line' : 'سهمی و خط', f1: '0.5 * x^2 - 2', f2: 'x + 1' },
            { label: isEn ? 'Absolute' : 'قدر مطلق', f1: 'abs(x) - 2', f2: 'sqrt(abs(x))' },
            { label: isEn ? 'Exponential' : 'نمایی', f1: 'exp(x * 0.4)', f2: 'ln(abs(x) + 0.1)' },
          ].map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setFn1(p.f1);
                setFn2(p.f2);
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500">{isEn ? `Scale: ${scale}px` : `مقیاس: ${scale}px`}</span>
          <input
            type="range"
            min={15}
            max={80}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="w-24 accent-indigo-600"
          />
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={760}
        height={340}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - rect.left) / rect.width) * 760;
          const x = (px - 380) / scale;
          setHoverCoord({
            x,
            y1: safeEvalMath(fn1, false, x),
            y2: safeEvalMath(fn2, false, x),
          });
        }}
        onMouseLeave={() => setHoverCoord(null)}
        className="w-full rounded-2xl border border-slate-800 cursor-crosshair"
      />

      <div className="flex flex-wrap items-center justify-between text-xs font-mono-code text-slate-500 dark:text-slate-400" dir="ltr">
        <span>
          {hoverCoord
            ? `x = ${hoverCoord.x.toFixed(2)} | f(x) = ${Number.isNaN(hoverCoord.y1) ? '—' : hoverCoord.y1.toFixed(2)} | g(x) = ${Number.isNaN(hoverCoord.y2) ? '—' : hoverCoord.y2.toFixed(2)}`
            : 'Move mouse over graph to trace coordinates'}
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// 4. QUADRATIC & LINEAR SYSTEM SOLVER
// ============================================================================
export function EquationSolverApp() {
  const { isEn, dir } = useI18n();
  const [a, setA] = useState(1);
  const [b, setB] = useState(-5);
  const [c, setC] = useState(6);

  const [a1, setA1] = useState(2);
  const [b1, setB1] = useState(1);
  const [c1, setC1] = useState(7);
  const [a2, setA2] = useState(1);
  const [b2, setB2] = useState(-1);
  const [c2, setC2] = useState(2);

  const delta = b * b - 4 * a * c;
  const det = a1 * b2 - a2 * b1;

  return (
    <div dir={dir} className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-[#12151C]">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {isEn ? 'Quadratic Equation (ax² + bx + c = 0)' : 'حل معادله درجه دوم (ax² + bx + c = 0)'}
        </h3>
        <div className="grid grid-cols-3 gap-2" dir="ltr">
          {[
            { l: 'a', v: a, set: setA },
            { l: 'b', v: b, set: setB },
            { l: 'c', v: c, set: setC },
          ].map((item) => (
            <label key={item.l} className="space-y-1 text-xs">
              <span className="font-mono-code text-slate-500">{item.l} =</span>
              <input
                type="number"
                value={item.v}
                onChange={(e) => item.set(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1.5 font-mono-code text-sm"
              />
            </label>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-3 space-y-2 text-xs">
          {a === 0 ? (
            <p className="text-amber-600 dark:text-amber-400">
              {isEn
                ? `Coefficient a cannot be zero (linear equation: x = ${b !== 0 ? (-c / b).toFixed(3) : 'undefined'}).`
                : `ضریب a نمی‌تواند صفر باشد (معادله خطی می‌شود: x = ${b !== 0 ? (-c / b).toFixed(3) : 'نامعین'}).`}
            </p>
          ) : (
            <>
              <div className="font-mono-code" dir="ltr">
                Δ = b² - 4ac = ({b})² - 4({a})({c}) = <strong>{delta.toFixed(3)}</strong>
              </div>
              {delta > 0 && (
                <div className="text-emerald-700 dark:text-emerald-300 space-y-1 font-mono-code" dir="ltr">
                  <div>x₁ = {((-b + Math.sqrt(delta)) / (2 * a)).toFixed(4)}</div>
                  <div>x₂ = {((-b - Math.sqrt(delta)) / (2 * a)).toFixed(4)}</div>
                </div>
              )}
              {delta === 0 && (
                <div className="text-indigo-600 dark:text-indigo-400 font-mono-code" dir="ltr">
                  x₁ = x₂ = {(-b / (2 * a)).toFixed(4)} {isEn ? '(double root)' : '(ریشه مضاعف)'}
                </div>
              )}
              {delta < 0 && (
                <div className="text-rose-600 dark:text-rose-400 font-mono-code" dir="ltr">
                  {isEn ? 'No real roots · Complex roots:' : 'ریشه حقیقی ندارد · ریشه‌های مختلط:'}{' '}
                  {(-b / (2 * a)).toFixed(3)} ± {(Math.sqrt(-delta) / Math.abs(2 * a)).toFixed(3)}i
                </div>
              )}
              <div className="pt-1 border-t border-slate-100 dark:border-slate-800 text-slate-500 font-mono-code" dir="ltr">
                {isEn ? 'Vertex:' : 'Vertex (راس سهمی):'} ({(-b / (2 * a)).toFixed(2)}, {(c - (b * b) / (4 * a)).toFixed(2)})
              </div>
            </>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-[#12151C]">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {isEn ? '2×2 Linear System Solver' : 'حل دستگاه دو معادله و دو مجهول'}
        </h3>
        <div className="space-y-2 text-xs font-mono-code" dir="ltr">
          <div className="flex items-center gap-1.5">
            <input type="number" value={a1} onChange={(e) => setA1(Number(e.target.value))} className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1" />
            <span>x +</span>
            <input type="number" value={b1} onChange={(e) => setB1(Number(e.target.value))} className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1" />
            <span>y =</span>
            <input type="number" value={c1} onChange={(e) => setC1(Number(e.target.value))} className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1" />
          </div>
          <div className="flex items-center gap-1.5">
            <input type="number" value={a2} onChange={(e) => setA2(Number(e.target.value))} className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1" />
            <span>x +</span>
            <input type="number" value={b2} onChange={(e) => setB2(Number(e.target.value))} className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1" />
            <span>y =</span>
            <input type="number" value={c2} onChange={(e) => setC2(Number(e.target.value))} className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-3 text-xs space-y-1.5">
          <div className="font-mono-code" dir="ltr">D = {det.toFixed(3)}</div>
          {det === 0 ? (
            <div className="text-amber-600 dark:text-amber-400">
              {isEn
                ? 'Determinant is zero; the system has no unique solution.'
                : 'دترمینان صفر است؛ دستگاه یا جواب ندارد یا بی‌نهایت جواب دارد.'}
            </div>
          ) : (
            <div className="font-mono-code text-emerald-700 dark:text-emerald-300 space-y-1" dir="ltr">
              <div>x = {((c1 * b2 - c2 * b1) / det).toFixed(4)}</div>
              <div>y = {((a1 * c2 - a2 * c1) / det).toFixed(4)}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. PHYSICS & MATH FORMULA SHEET + INTERACTIVE CALCULATOR
// ============================================================================
const FORMULAS = [
  { cat: 'فیزیک', enCat: 'Physics', title: 'قانون دوم نیوتن', enTitle: "Newton's Second Law", expr: 'F = m × a', note: 'نیرو = جرم (kg) × شتاب (m/s²)', enNote: 'Force = mass (kg) × acceleration (m/s²)' },
  { cat: 'فیزیک', enCat: 'Physics', title: 'انرژی جنبشی', enTitle: 'Kinetic Energy', expr: 'Ek = ½ m v²', note: 'بر حسب ژول (J)', enNote: 'Measured in Joules (J)' },
  { cat: 'فیزیک', enCat: 'Physics', title: 'معادله مکان-زمان', enTitle: 'Position-Time Equation', expr: 'x = ½ a t² + v₀ t + x₀', note: 'حرکت با شتاب ثابت', enNote: 'Constant-acceleration kinematics' },
  { cat: 'فیزیک', enCat: 'Physics', title: 'قانون اهم', enTitle: "Ohm's Law", expr: 'V = I × R', note: 'اختلاف پتانسیل = جریان × مقاومت', enNote: 'Voltage = Current × Resistance' },
  { cat: 'فیزیک', enCat: 'Physics', title: 'توان الکتریکی', enTitle: 'Electrical Power', expr: 'P = V × I = R I²', note: 'بر حسب وات (W)', enNote: 'Measured in Watts (W)' },
  { cat: 'فیزیک', enCat: 'Physics', title: 'قانون گاز کامل', enTitle: 'Ideal Gas Law', expr: 'P V = n R T', note: 'R = 8.314 J/(mol·K)', enNote: 'R = 8.314 J/(mol·K)' },
  { cat: 'فیزیک', enCat: 'Physics', title: 'قانون گرانش نیوتن', enTitle: 'Universal Gravitation', expr: 'F = G (m₁ m₂) / r²', note: 'G = 6.674 × 10⁻¹¹', enNote: 'G = 6.674 × 10⁻¹¹' },
  { cat: 'ریاضی', enCat: 'Math', title: 'اتحاد مربع دوجمله‌ای', enTitle: 'Binomial Square', expr: '(a ± b)² = a² ± 2ab + b²', note: 'اتحاد پایه جبر', enNote: 'Fundamental algebraic identity' },
  { cat: 'ریاضی', enCat: 'Math', title: 'قضیه فیثاغورس', enTitle: 'Pythagorean Theorem', expr: 'c² = a² + b²', note: 'در مثلث قائم‌الزاویه', enNote: 'For right-angled triangles' },
  { cat: 'ریاضی', enCat: 'Math', title: 'رابطه اصلی مثلثات', enTitle: 'Pythagorean Trig Identity', expr: 'sin²θ + cos²θ = 1', note: 'برای هر زاویه θ', enNote: 'Holds for any angle θ' },
  { cat: 'ریاضی', enCat: 'Math', title: 'مشتق توان', enTitle: 'Power Rule (Derivative)', expr: 'd/dx (xⁿ) = n xⁿ⁻¹', note: 'قاعده پایه مشتق‌گیری', enNote: 'Core differentiation rule' },
  { cat: 'ریاضی', enCat: 'Math', title: 'مساحت دایره و کره', enTitle: 'Circle Area & Sphere Volume', expr: 'A = π r²  |  V = 4/3 π r³', note: 'هندسه مسطحه و فضایی', enNote: 'Plane and solid geometry' },
];

export function PhysicsFormulasApp() {
  const { isEn, dir } = useI18n();
  const [search, setSearch] = useState('');
  const [mass, setMass] = useState(10);
  const [velocity, setVelocity] = useState(5);
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(4);

  const q = search.trim().toLowerCase();
  const filtered = FORMULAS.filter(
    (f) =>
      !q ||
      f.title.includes(q) ||
      f.enTitle.toLowerCase().includes(q) ||
      f.cat.includes(q) ||
      f.enCat.toLowerCase().includes(q) ||
      f.expr.toLowerCase().includes(q)
  );

  return (
    <div dir={dir} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C] p-3 space-y-2">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{isEn ? 'Quick Kinetic Energy (Ek = ½mv²)' : 'محاسبه سریع انرژی جنبشی (Ek = ½mv²)'}</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label>
              <span className="text-slate-500">{isEn ? 'Mass (kg)' : 'جرم (kg)'}</span>
              <input type="number" value={mass} onChange={(e) => setMass(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1 font-mono-code" />
            </label>
            <label>
              <span className="text-slate-500">{isEn ? 'Velocity (m/s)' : 'سرعت (m/s)'}</span>
              <input type="number" value={velocity} onChange={(e) => setVelocity(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1 font-mono-code" />
            </label>
          </div>
          <div className="font-mono-code text-sm font-bold text-indigo-600 dark:text-indigo-400">
            Ek = {(0.5 * mass * velocity * velocity).toFixed(2)} {isEn ? 'J' : 'ژول'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12151C] p-3 space-y-2">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{isEn ? "Ohm's Law Calculator (I = V / R)" : 'محاسبه قانون اهم (I = V / R)'}</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label>
              <span className="text-slate-500">{isEn ? 'Voltage (V)' : 'ولتاژ (V)'}</span>
              <input type="number" value={voltage} onChange={(e) => setVoltage(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1 font-mono-code" />
            </label>
            <label>
              <span className="text-slate-500">{isEn ? 'Resistance (Ω)' : 'مقاومت (Ω)'}</span>
              <input type="number" value={resistance} onChange={(e) => setResistance(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2 py-1 font-mono-code" />
            </label>
          </div>
          <div className="font-mono-code text-sm font-bold text-emerald-600 dark:text-emerald-400">
            I = {resistance !== 0 ? (voltage / resistance).toFixed(3) : '∞'} A · {isEn ? 'Power =' : 'توان ='}{' '}
            {resistance !== 0 ? ((voltage * voltage) / resistance).toFixed(2) : '∞'} W
          </div>
        </div>
      </div>

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={isEn ? 'Search formulas (e.g. Newton, Ohm, trig)...' : 'جستجو در فرمول‌ها (مثلاً نیوتن، اهم، مثلثات)...'}
        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-3 py-2 text-xs"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {filtered.map((f, idx) => (
          <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900 dark:text-slate-100">{isEn ? f.enTitle : f.title}</span>
              <span className="text-[11px] text-slate-400">{isEn ? f.enCat : f.cat}</span>
            </div>
            <div dir="ltr" className="my-1.5 font-mono-code text-sm font-bold text-indigo-600 dark:text-indigo-400 text-left">
              {f.expr}
            </div>
            <div className="text-[11px] text-slate-500">{isEn ? f.enNote : f.note}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 6. CHEMISTRY MOLAR MASS & pH LAB
// ============================================================================
function parseChemicalFormula(formula: string): Record<string, number> | null {
  const stack: Record<string, number>[] = [{}];
  let i = 0;
  const s = formula.replace(/\s+/g, '');
  if (!s) return null;
  while (i < s.length) {
    if (s[i] === '(' || s[i] === '[') {
      stack.push({});
      i++;
    } else if (s[i] === ')' || s[i] === ']') {
      i++;
      let numStr = '';
      while (i < s.length && /\d/.test(s[i])) numStr += s[i++];
      const mult = numStr ? parseInt(numStr, 10) : 1;
      const top = stack.pop();
      if (!top || stack.length === 0) return null;
      const prev = stack[stack.length - 1];
      for (const [k, v] of Object.entries(top)) prev[k] = (prev[k] || 0) + v * mult;
    } else if (/[A-Z]/.test(s[i])) {
      let sym = s[i++];
      while (i < s.length && /[a-z]/.test(s[i])) sym += s[i++];
      if (!ELEMENT_BY_SYM[sym]) return null;
      let numStr = '';
      while (i < s.length && /\d/.test(s[i])) numStr += s[i++];
      const count = numStr ? parseInt(numStr, 10) : 1;
      const cur = stack[stack.length - 1];
      cur[sym] = (cur[sym] || 0) + count;
    } else {
      return null;
    }
  }
  return stack.length === 1 ? stack[0] : null;
}

export function ChemistryLabApp() {
  const { isEn, dir } = useI18n();
  const [formula, setFormula] = useState('H2SO4');
  const [ph, setPh] = useState(7);

  const parsed = useMemo(() => parseChemicalFormula(formula), [formula]);
  const totalMass = useMemo(() => {
    if (!parsed) return 0;
    return Object.entries(parsed).reduce(
      (sum, [sym, count]) => sum + (ELEMENT_BY_SYM[sym]?.mass || 0) * count,
      0
    );
  }, [parsed]);

  return (
    <div dir={dir} className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-[#12151C]">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{isEn ? 'Molar Mass Calculator' : 'محاسبه‌گر جرم مولی ترکیب'}</h3>
        <input
          type="text"
          dir="ltr"
          value={formula}
          onChange={(e) => setFormula(e.target.value)}
          placeholder={isEn ? 'e.g. H2O, C6H12O6, Ca(OH)2' : 'مثال: H2O, C6H12O6, Ca(OH)2'}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-3 py-2 font-mono-code text-sm"
        />
        <div className="flex flex-wrap gap-1.5" dir="ltr">
          {['H2O', 'H2SO4', 'C6H12O6', 'Ca(OH)2', 'NaCl', 'CO2'].map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setFormula(ex)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-mono-code hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
            >
              {ex}
            </button>
          ))}
        </div>

        {!parsed ? (
          <p className="text-xs text-rose-500">{isEn ? 'Invalid chemical formula (element symbols are case-sensitive, e.g. NaCl).' : 'فرمول شیمیایی نامعتبر است (حروف بزرگ و کوچک نمادها مهم است، مثل NaCl).'}</p>
        ) : (
          <div className="space-y-2">
            <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/40 p-3 font-mono-code text-base font-bold text-indigo-700 dark:text-indigo-300">
              {isEn ? 'Molar mass:' : 'جرم مولی:'} {totalMass.toFixed(3)} g/mol
            </div>
            <div className="space-y-1 text-xs">
              {Object.entries(parsed).map(([sym, count]) => {
                const el = ELEMENT_BY_SYM[sym];
                const part = el.mass * count;
                const pct = totalMass > 0 ? (part / totalMass) * 100 : 0;
                return (
                  <div key={sym} className="flex items-center justify-between rounded-lg bg-white dark:bg-[#181B22] px-3 py-1.5 border border-slate-200/70 dark:border-slate-800">
                    <span>
                      {isEn ? el.en : el.fa} (<span className="font-mono-code">{sym}</span> × {count})
                    </span>
                    <span className="font-mono-code text-slate-600 dark:text-slate-300">
                      {part.toFixed(2)}g · {pct.toFixed(1)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4 bg-slate-50/50 dark:bg-[#12151C]">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{isEn ? 'Interactive pH Scale' : 'مقیاس تعاملی pH و اسیدیته'}</h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span>{isEn ? 'pH value:' : 'مقدار pH:'} <strong className="font-mono-code">{ph.toFixed(1)}</strong></span>
            <span className={ph < 6.8 ? 'text-rose-600 font-semibold' : ph > 7.2 ? 'text-sky-600 font-semibold' : 'text-emerald-600 font-semibold'}>
              {ph < 6.8 ? (isEn ? 'Acidic' : 'اسیدی') : ph > 7.2 ? (isEn ? 'Basic (Alkaline)' : 'بازی (قلیایی)') : (isEn ? 'Neutral' : 'خنثی')}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={14}
            step={0.1}
            value={ph}
            onChange={(e) => setPh(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
          <div className="h-3 w-full rounded-full bg-gradient-to-l from-rose-500 via-emerald-500 to-indigo-600" />
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs font-mono-code" dir="ltr">
          <div className="rounded-xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 p-3">
            <div className="text-[10px] text-slate-400">pOH</div>
            <div className="text-base font-bold">{(14 - ph).toFixed(1)}</div>
          </div>
          <div className="rounded-xl bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-800 p-3">
            <div className="text-[10px] text-slate-400">[H⁺] (mol/L)</div>
            <div className="text-sm font-bold">{Math.pow(10, -ph).toExponential(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. UNIT CONVERTER
// ============================================================================
const UNIT_GROUPS: Record<string, { label: string; enLabel: string; units: { id: string; name: string; enName: string; factor?: number }[] }> = {
  length: {
    label: 'طول',
    enLabel: 'Length',
    units: [
      { id: 'm', name: 'متر (m)', enName: 'Meter (m)', factor: 1 },
      { id: 'km', name: 'کیلومتر (km)', enName: 'Kilometer (km)', factor: 1000 },
      { id: 'cm', name: 'سانتی‌متر (cm)', enName: 'Centimeter (cm)', factor: 0.01 },
      { id: 'mm', name: 'میلی‌متر (mm)', enName: 'Millimeter (mm)', factor: 0.001 },
      { id: 'inch', name: 'اینچ (in)', enName: 'Inch (in)', factor: 0.0254 },
      { id: 'ft', name: 'فوت (ft)', enName: 'Foot (ft)', factor: 0.3048 },
      { id: 'mile', name: 'مایل (mi)', enName: 'Mile (mi)', factor: 1609.344 },
    ],
  },
  mass: {
    label: 'جرم',
    enLabel: 'Mass',
    units: [
      { id: 'kg', name: 'کیلوگرم (kg)', enName: 'Kilogram (kg)', factor: 1 },
      { id: 'g', name: 'گرم (g)', enName: 'Gram (g)', factor: 0.001 },
      { id: 'mg', name: 'میلی‌گرم (mg)', enName: 'Milligram (mg)', factor: 0.000001 },
      { id: 'lb', name: 'پوند (lb)', enName: 'Pound (lb)', factor: 0.453592 },
      { id: 'oz', name: 'اونس (oz)', enName: 'Ounce (oz)', factor: 0.0283495 },
    ],
  },
  speed: {
    label: 'سرعت',
    enLabel: 'Speed',
    units: [
      { id: 'ms', name: 'متر بر ثانیه (m/s)', enName: 'Meters/sec (m/s)', factor: 1 },
      { id: 'kmh', name: 'کیلومتر بر ساعت (km/h)', enName: 'Kilometers/hr (km/h)', factor: 1 / 3.6 },
      { id: 'mph', name: 'مایل بر ساعت (mph)', enName: 'Miles/hr (mph)', factor: 0.44704 },
      { id: 'knot', name: 'گره دریایی (kt)', enName: 'Knot (kt)', factor: 0.514444 },
    ],
  },
  energy: {
    label: 'انرژی',
    enLabel: 'Energy',
    units: [
      { id: 'j', name: 'ژول (J)', enName: 'Joule (J)', factor: 1 },
      { id: 'kj', name: 'کیلوژول (kJ)', enName: 'Kilojoule (kJ)', factor: 1000 },
      { id: 'cal', name: 'کالری (cal)', enName: 'Calorie (cal)', factor: 4.184 },
      { id: 'kwh', name: 'کیلووات‌ساعت (kWh)', enName: 'Kilowatt-hour (kWh)', factor: 3600000 },
    ],
  },
  temp: {
    label: 'دما',
    enLabel: 'Temperature',
    units: [
      { id: 'c', name: 'سلسیوس (°C)', enName: 'Celsius (°C)' },
      { id: 'f', name: 'فارنهایت (°F)', enName: 'Fahrenheit (°F)' },
      { id: 'k', name: 'کلوین (K)', enName: 'Kelvin (K)' },
    ],
  },
};

export function UnitConverterApp() {
  const { isEn, dir } = useI18n();
  const [group, setGroup] = useState<string>('length');
  const [value, setValue] = useState<number>(100);
  const [from, setFrom] = useState<string>('cm');
  const [to, setTo] = useState<string>('m');

  const curGroup = UNIT_GROUPS[group];

  const converted = useMemo(() => {
    if (group === 'temp') {
      const cVal = from === 'c' ? value : from === 'f' ? ((value - 32) * 5) / 9 : value - 273.15;
      return to === 'c' ? cVal : to === 'f' ? (cVal * 9) / 5 + 32 : cVal + 273.15;
    }
    const fObj = curGroup.units.find((u) => u.id === from) || curGroup.units[0];
    const tObj = curGroup.units.find((u) => u.id === to) || curGroup.units[1] || curGroup.units[0];
    return (value * (fObj.factor || 1)) / (tObj.factor || 1);
  }, [group, value, from, to, curGroup]);

  return (
    <div dir={dir} className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(UNIT_GROUPS).map(([id, g]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setGroup(id);
              setFrom(g.units[0].id);
              setTo(g.units[1]?.id || g.units[0].id);
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
              group === id
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {isEn ? g.enLabel : g.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <label className="space-y-1 text-xs">
          <span className="text-slate-500">{isEn ? 'Value' : 'مقدار ورودی'}</span>
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-3 py-2 font-mono-code text-sm"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-500">{isEn ? 'From unit' : 'از واحد'}</span>
          <select
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-3 py-2 text-xs"
          >
            {curGroup.units.map((u) => (
              <option key={u.id} value={u.id}>{isEn ? u.enName : u.name}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-500">{isEn ? 'To unit' : 'به واحد'}</span>
          <select
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-3 py-2 text-xs"
          >
            {curGroup.units.map((u) => (
              <option key={u.id} value={u.id}>{isEn ? u.enName : u.name}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-5 text-center">
        <div className="text-xs text-slate-500">{isEn ? 'Result' : 'نتیجه تبدیل'}</div>
        <div className="mt-1 font-mono-code text-2xl font-bold text-indigo-700 dark:text-indigo-300">
          {Number(converted.toPrecision(8))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. LEITNER FLASHCARD BOX
// ============================================================================
interface FlashCard {
  id: string;
  front: string;
  back: string;
  box: number;
}

const DEFAULT_CARDS: FlashCard[] = [
  { id: 'c1', front: 'میتوکندری چه نقشی در سلول دارد؟', back: 'تولید انرژی (ATP) از طریق تنفس سلولی', box: 1 },
  { id: 'c2', front: 'Ubiquitous (انگلیسی)', back: 'همه‌جا حاضر، بسیار رایج', box: 1 },
  { id: 'c3', front: 'فرمول شتاب متوسط چیست؟', back: 'a = Δv / Δt (تغییر سرعت تقسیم بر زمان)', box: 2 },
  { id: 'c4', front: 'آرایه «ایهام» به چه معناست؟', back: 'آوردن واژه‌ای با حداقل دو معنی (یک معنی نزدیک و یک معنی دور) در شعر', box: 1 },
];

const DEFAULT_CARDS_EN: FlashCard[] = [
  { id: 'c1', front: 'What is the role of mitochondria in a cell?', back: 'Generating cellular energy (ATP) via cellular respiration.', box: 1 },
  { id: 'c2', front: 'Ubiquitous', back: 'Present, appearing, or found everywhere.', box: 1 },
  { id: 'c3', front: 'What is the average acceleration formula?', back: 'a = Δv / Δt (change in velocity divided by time).', box: 2 },
  { id: 'c4', front: 'What is "Iham" (pun/amphibology) in Persian poetry?', back: 'Using a word with at least two valid meanings (one immediate, one hidden).', box: 1 },
];

export function LeitnerBoxApp() {
  const { isEn, dir } = useI18n();
  const [cards, setCards] = useState<FlashCard[]>(() => {
    try {
      const saved = localStorage.getItem('sepanj.leitner.v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return isEn ? DEFAULT_CARDS_EN : DEFAULT_CARDS;
  });
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('sepanj.leitner.v1', JSON.stringify(cards));
    } catch {}
  }, [cards]);

  const current = cards[idx % Math.max(1, cards.length)];

  const handleGrade = (knew: boolean) => {
    if (!current) return;
    setCards((prev) =>
      prev.map((c) =>
        c.id === current.id ? { ...c, box: knew ? Math.min(5, c.box + 1) : 1 } : c
      )
    );
    setFlipped(false);
    setIdx((i) => (i + 1) % cards.length);
  };

  return (
    <div dir={dir} className="space-y-4">
      <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
        {[1, 2, 3, 4, 5].map((b) => (
          <div key={b} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#12151C] py-2">
            <div className="text-[10px] text-slate-400">{isEn ? `Box ${b}` : `خانه ${b}`}</div>
            <div className="font-mono-code font-bold text-slate-900 dark:text-slate-100">
              {cards.filter((c) => c.box === b).length}
            </div>
          </div>
        ))}
      </div>

      {current ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="w-full min-h-[150px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] p-6 text-center shadow-xs hover:border-indigo-400 transition-all"
          >
            <div className="text-[11px] text-indigo-500 mb-2">
              {isEn
                ? `Box ${current.box} of 5 · ${flipped ? 'Answer (click to flip back)' : 'Question (click to reveal answer)'}`
                : `خانه ${current.box} از ۵ · ${flipped ? 'پاسخ (برای برگشت کلیک کنید)' : 'سوال (برای دیدن پاسخ کلیک کنید)'}`}
            </div>
            <div className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
              {flipped ? current.back : current.front}
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleGrade(true)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2.5 text-xs font-medium text-white"
            >
              <Check className="h-4 w-4" />
              <span>{isEn ? 'Know it (next box)' : 'بلدم (انتقال به خانه بعدی)'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleGrade(false)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 py-2.5 text-xs font-medium text-white"
            >
              <X className="h-4 w-4" />
              <span>{isEn ? 'Review again (box 1)' : 'نیاز به مرور (بازگشت به خانه ۱)'}</span>
            </button>
          </div>
        </div>
      ) : (
        <p className="text-center text-xs text-slate-400 py-6">{isEn ? 'No flashcards yet.' : 'کارتی وجود ندارد.'}</p>
      )}

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/50 dark:bg-[#12151C]">
        <div className="text-xs font-semibold">{isEn ? 'Add New Flashcard' : 'افزودن فلش‌کارت جدید'}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={front}
            onChange={(e) => setFront(e.target.value)}
            placeholder={isEn ? 'Front (question or term)' : 'روی کارت (سوال یا لغت)'}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={back}
            onChange={(e) => setBack(e.target.value)}
            placeholder={isEn ? 'Back (answer or definition)' : 'پشت کارت (پاسخ یا معنی)'}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1.5 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            if (!front.trim() || !back.trim()) return;
            setCards((prev) => [{ id: `fc-${Date.now()}`, front: front.trim(), back: back.trim(), box: 1 }, ...prev]);
            setFront('');
            setBack('');
            setIdx(0);
            setFlipped(false);
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-xs font-medium text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{isEn ? 'Add Card' : 'افزودن کارت'}</span>
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 9. GPA CALCULATOR & STUDY PLANNER
// ============================================================================
export function GpaPlannerApp() {
  const { isEn, dir } = useI18n();
  const [courses, setCourses] = useState([
    { id: '1', name: isEn ? 'Mathematics' : 'ریاضی', units: 4, score: 18.5 },
    { id: '2', name: isEn ? 'Physics' : 'فیزیک', units: 3, score: 17.25 },
    { id: '3', name: isEn ? 'Chemistry' : 'شیمی', units: 3, score: 19 },
    { id: '4', name: isEn ? 'Persian Literature' : 'ادبیات فارسی', units: 2, score: 18 },
  ]);
  const [newName, setNewName] = useState('');
  const [newUnits, setNewUnits] = useState(3);
  const [newScore, setNewScore] = useState(18);

  const totalUnits = courses.reduce((s, c) => s + c.units, 0);
  const weightedSum = courses.reduce((s, c) => s + c.units * c.score, 0);
  const gpa = totalUnits > 0 ? weightedSum / totalUnits : 0;

  return (
    <div dir={dir} className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-900/60 p-4">
        <div>
          <div className="text-xs text-slate-500">{isEn ? 'Weighted GPA' : 'معدل کل وزنی'}</div>
          <div className="font-mono-code text-2xl font-bold text-indigo-700 dark:text-indigo-300">
            {gpa.toFixed(2)} <span className="text-xs font-normal">{isEn ? 'of 20' : 'از ۲۰'}</span>
          </div>
        </div>
        <div className="text-end text-xs text-slate-600 dark:text-slate-300 font-mono-code">
          {isEn ? 'Total Credits:' : 'مجموع واحد/ضریب:'} <strong>{totalUnits}</strong>
        </div>
      </div>

      <div className="space-y-1.5">
        {courses.map((c) => (
          <div key={c.id} className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] px-3 py-2 text-xs">
            <span className="flex-1 font-medium">{c.name}</span>
            <span className="font-mono-code text-slate-500">{isEn ? `wt ${c.units}` : `ضریب ${c.units}`}</span>
            <input
              type="number"
              min={0}
              max={20}
              step={0.25}
              value={c.score}
              onChange={(e) =>
                setCourses((prev) =>
                  prev.map((x) => (x.id === c.id ? { ...x, score: Number(e.target.value) } : x))
                )
              }
              className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-2 py-1 font-mono-code text-center"
            />
            <button
              type="button"
              onClick={() => setCourses((prev) => prev.filter((x) => x.id !== c.id))}
              className="p-1 text-slate-400 hover:text-rose-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={isEn ? 'Course name...' : 'نام درس...'}
          className="col-span-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-2.5 py-2 text-xs"
        />
        <input
          type="number"
          min={1}
          max={10}
          value={newUnits}
          onChange={(e) => setNewUnits(Number(e.target.value))}
          placeholder={isEn ? 'Wt' : 'ضریب'}
          className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-2 py-2 text-xs font-mono-code"
        />
        <input
          type="number"
          min={0}
          max={20}
          step={0.25}
          value={newScore}
          onChange={(e) => setNewScore(Number(e.target.value))}
          placeholder={isEn ? 'Score' : 'نمره'}
          className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12151C] px-2 py-2 text-xs font-mono-code"
        />
        <button
          type="button"
          onClick={() => {
            if (!newName.trim()) return;
            setCourses((prev) => [...prev, { id: `cr-${Date.now()}`, name: newName.trim(), units: newUnits, score: newScore }]);
            setNewName('');
          }}
          className="col-span-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-medium text-white"
        >
          {isEn ? 'Add Course' : 'افزودن درس'}
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 10. PERSIAN LITERARY DEVICES
// ============================================================================
const LITERARY_DEVICES = [
  { name: 'تشبیه', enName: 'Simile (Tashbih)', def: 'مانند کردن چیزی به چیز دیگر در یک ویژگی مشترک', enDef: 'Comparing one thing to another using a shared quality.', example: 'دل چون آینه روشن است.' },
  { name: 'استعاره', enName: 'Metaphor (Esteareh)', def: 'تشبیهی که یکی از طرفین آن (مشبه یا مشبه‌به) حذف شده باشد', enDef: 'An implied comparison where one side of the simile is omitted.', example: 'نرگس مست تو (استعاره از چشم)' },
  { name: 'کنایه', enName: 'Idiom / Metonymy (Kenayeh)', def: 'سخنی با دو معنی نزدیک و دور که مقصود شاعر معنی دور است', enDef: 'An expression with a literal and a figurative meaning where the figurative one is intended.', example: 'دست از پا درازتر برگشت (ناامید شدن)' },
  { name: 'تضاد (طباق)', enName: 'Antithesis (Tazad)', def: 'آوردن دو واژه با معنی مخالف در یک بیت یا عبارت', enDef: 'Placing two words with opposite meanings in the same verse or phrase.', example: 'در ناامیدی بسی امید است / پایان شب سیه سپید است' },
  { name: 'جناس', enName: 'Pun / Paronomasia (Jenas)', def: 'همسانی یا شباهت لفظی دو واژه با معانی متفاوت', enDef: 'Two words that look or sound alike but carry different meanings.', example: 'خرامان بشد سوی آب روان / چنان چون شده باز یابد روان' },
  { name: 'مراعات‌نظیر', enName: 'Harmony of Imagery (Moraat)', def: 'آوردن واژه‌هایی که از یک خانواده و متناسب هستند', enDef: 'Grouping words that belong to the same thematic family.', example: 'ابر و باد و مه و خورشید و فلک در کارند' },
  { name: 'ایهام', enName: 'Amphibology (Iham)', def: 'آوردن واژه‌ای که دست‌کم دو معنی درست در بیت دارد', enDef: 'Using a word with at least two valid readings in the same line.', example: 'بگفتا آشنایان را در این بحر / نصیبی نیست جز گرداب حیرت (آشنا: دوست / شناگر)' },
  { name: 'تشخیص (جان‌بخشی)', enName: 'Personification (Tashkhis)', def: 'نسبت دادن صفات انسانی به اشیا و پدیده‌های غیرانسان', enDef: 'Attributing human qualities to objects or natural phenomena.', example: 'کوه با صبر و شکوه به ما لبخند زد.' },
];

export function PersianLitApp() {
  const { isEn, dir } = useI18n();
  const [quizIdx, setQuizIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const current = LITERARY_DEVICES[quizIdx % LITERARY_DEVICES.length];

  const options = useMemo(() => {
    const others = LITERARY_DEVICES.filter((d) => d.name !== current.name).slice(0, 3);
    return [current, ...others].sort((a, b) => a.name.localeCompare(b.name));
  }, [current]);

  return (
    <div dir={dir} className="space-y-4">
      <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/25 p-4 space-y-3">
        <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
          {isEn ? 'Quick Literary Device Quiz' : 'آزمون سریع تشخیص آرایه ادبی'}
        </div>
        <div dir="rtl" className="font-poetry text-base text-slate-900 dark:text-slate-100 text-center">«{current.example}»</div>
        <div className="grid grid-cols-2 gap-2">
          {options.map((opt) => (
            <button
              key={opt.name}
              type="button"
              onClick={() => setPicked(opt.name)}
              className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                picked === opt.name
                  ? opt.name === current.name
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22]'
              }`}
            >
              {isEn ? opt.enName : opt.name}
            </button>
          ))}
        </div>
        {picked && (
          <div className="flex items-center justify-between text-xs pt-1">
            <span>
              {picked === current.name
                ? isEn ? 'Correct!' : 'آفرین! پاسخ کاملاً درست است.'
                : isEn ? `Correct answer: ${current.enName}` : `پاسخ صحیح: ${current.name}`}
            </span>
            <button
              type="button"
              onClick={() => {
                setPicked(null);
                setQuizIdx((i) => i + 1);
              }}
              className="rounded-lg bg-indigo-600 px-3 py-1 text-white"
            >
              {isEn ? 'Next Question' : 'سوال بعدی'}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {LITERARY_DEVICES.map((d) => (
          <div key={d.name} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-3 space-y-1">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{isEn ? d.enName : d.name}</div>
            <div className="text-[11px] text-slate-500">{isEn ? d.enDef : d.def}</div>
            <div dir="rtl" className="text-[11px] text-indigo-600 dark:text-indigo-400 font-poetry">
              {isEn ? 'Example: ' : 'مثال: '}
              {d.example}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 11. BIOLOGY CELL & PUNNETT SQUARE GENETICS LAB
// ============================================================================
const ORGANELLES = [
  { name: 'هسته (Nucleus)', enName: 'Nucleus', role: 'مرکز فرماندهی سلول و محل نگهداری DNA و اطلاعات ژنتیکی.', enRole: 'Command center storing DNA and genetic information.' },
  { name: 'میتوکندری', enName: 'Mitochondria', role: 'نیروگاه سلول؛ تبدیل گلوکز به انرژی زیستی (ATP) در تنفس هوازی.', enRole: 'Powerhouse converting glucose into ATP via aerobic respiration.' },
  { name: 'ریبوزوم', enName: 'Ribosome', role: 'کارخانه پروتئین‌سازی با خواندن رمزهای mRNA.', enRole: 'Synthesizes proteins by translating mRNA codons.' },
  { name: 'کلروپلاست (گیاهی)', enName: 'Chloroplast (Plant)', role: 'انجام فتوسنتز و تبدیل نور خورشید، آب و CO₂ به قند و اکسیژن.', enRole: 'Performs photosynthesis turning light, water, and CO₂ into sugar and oxygen.' },
  { name: 'دستگاه گلژی', enName: 'Golgi Apparatus', role: 'بسته‌بندی، نشانی‌گذاری و ارسال پروتئین‌ها و لیپیدها.', enRole: 'Modifies, sorts, and packages proteins and lipids for transport.' },
  { name: 'غشای پلاسمایی', enName: 'Plasma Membrane', role: 'تنظیم هوشمند ورود و خروج مواد (نفوذپذیری انتخابی).', enRole: 'Selectively regulates what enters and leaves the cell.' },
];

export function BiologyLabApp() {
  const { isEn, dir } = useI18n();
  const [p1, setP1] = useState<'AA' | 'Aa' | 'aa'>('Aa');
  const [p2, setP2] = useState<'AA' | 'Aa' | 'aa'>('Aa');

  const g1 = [p1[0], p1[1]];
  const g2 = [p2[0], p2[1]];
  const norm = (x: string, y: string) => (x === 'A' || y === 'A' ? (x === y ? 'AA' : 'Aa') : 'aa');
  const cells = [
    norm(g1[0], g2[0]),
    norm(g1[0], g2[1]),
    norm(g1[1], g2[0]),
    norm(g1[1], g2[1]),
  ];
  const dominantPct = (cells.filter((c) => c.includes('A')).length / 4) * 100;

  return (
    <div dir={dir} className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-[#12151C]">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{isEn ? 'Genetics Simulator (Punnett Square)' : 'شبیه‌ساز ژنتیک (مربع پانت)'}</h3>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label>
            <span className="text-slate-500">{isEn ? 'Parent 1 genotype' : 'ژنوتیپ والد ۱'}</span>
            <select value={p1} onChange={(e) => setP1(e.target.value as 'AA' | 'Aa' | 'aa')} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1.5 font-mono-code">
              <option value="AA">{isEn ? 'AA (Homozygous dominant)' : 'AA (خالص غالب)'}</option>
              <option value="Aa">{isEn ? 'Aa (Heterozygous)' : 'Aa (ناخالص)'}</option>
              <option value="aa">{isEn ? 'aa (Homozygous recessive)' : 'aa (خالص مغلوب)'}</option>
            </select>
          </label>
          <label>
            <span className="text-slate-500">{isEn ? 'Parent 2 genotype' : 'ژنوتیپ والد ۲'}</span>
            <select value={p2} onChange={(e) => setP2(e.target.value as 'AA' | 'Aa' | 'aa')} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-2.5 py-1.5 font-mono-code">
              <option value="AA">{isEn ? 'AA (Homozygous dominant)' : 'AA (خالص غالب)'}</option>
              <option value="Aa">{isEn ? 'Aa (Heterozygous)' : 'Aa (ناخالص)'}</option>
              <option value="aa">{isEn ? 'aa (Homozygous recessive)' : 'aa (خالص مغلوب)'}</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-center font-mono-code text-sm" dir="ltr">
          <div className="p-2 text-xs text-slate-400">×</div>
          <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 font-bold text-indigo-700 dark:text-indigo-300">{g2[0]}</div>
          <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 font-bold text-indigo-700 dark:text-indigo-300">{g2[1]}</div>
          <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 font-bold text-indigo-700 dark:text-indigo-300">{g1[0]}</div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] font-bold">{cells[0]}</div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] font-bold">{cells[1]}</div>
          <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 font-bold text-indigo-700 dark:text-indigo-300">{g1[1]}</div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] font-bold">{cells[2]}</div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] font-bold">{cells[3]}</div>
        </div>
        <div className="text-xs text-slate-600 dark:text-slate-300">
          {isEn
            ? <>Dominant phenotype: <strong>{dominantPct}%</strong> · Recessive phenotype: <strong>{100 - dominantPct}%</strong></>
            : <>فنوتیپ غالب: <strong>{dominantPct}%</strong> · فنوتیپ مغلوب: <strong>{100 - dominantPct}%</strong></>}
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{isEn ? 'Key Cell Organelles' : 'اندامک‌های کلیدی سلول'}</div>
        {ORGANELLES.map((o) => (
          <div key={o.name} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] p-2.5">
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{isEn ? o.enName : o.name}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{isEn ? o.enRole : o.role}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 12. BASE CONVERTER & LOGIC GATES
// ============================================================================
export function BaseLogicApp() {
  const { isEn, dir } = useI18n();
  const [dec, setDec] = useState(42);
  const [bitA, setBitA] = useState(1);
  const [bitB, setBitB] = useState(0);

  const safeDec = Number.isFinite(dec) && dec >= 0 ? Math.floor(dec) : 0;

  return (
    <div dir={dir} className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-[#12151C]">
        <h3 className="text-sm font-semibold">{isEn ? 'Live Number Base Converter' : 'تبدیل زنده مبناهای عددی'}</h3>
        <label className="block text-xs space-y-1">
          <span className="text-slate-500">{isEn ? 'Decimal (Base 10)' : 'عدد در مبنای ۱۰ (ده‌دهی)'}</span>
          <input
            type="number"
            min={0}
            value={safeDec}
            onChange={(e) => setDec(Math.max(0, parseInt(e.target.value || '0', 10)))}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-3 py-2 font-mono-code text-sm"
          />
        </label>
        <div className="space-y-2 font-mono-code text-xs" dir="ltr">
          <div className="flex justify-between rounded-lg bg-white dark:bg-[#181B22] p-2.5 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-400">BIN (2)</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">{safeDec.toString(2)}</span>
          </div>
          <div className="flex justify-between rounded-lg bg-white dark:bg-[#181B22] p-2.5 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-400">OCT (8)</span>
            <span className="font-bold">{safeDec.toString(8)}</span>
          </div>
          <div className="flex justify-between rounded-lg bg-white dark:bg-[#181B22] p-2.5 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-400">HEX (16)</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">0x{safeDec.toString(16).toUpperCase()}</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-[#12151C]">
        <h3 className="text-sm font-semibold">{isEn ? 'Logic Gates Lab' : 'آزمایشگاه گیت‌های منطقی'}</h3>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setBitA((v) => (v ? 0 : 1))}
            className={`flex-1 rounded-xl py-2.5 font-mono-code text-sm font-bold ${
              bitA ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700'
            }`}
          >
            {isEn ? `Input A = ${bitA}` : `ورودی A = ${bitA}`}
          </button>
          <button
            type="button"
            onClick={() => setBitB((v) => (v ? 0 : 1))}
            className={`flex-1 rounded-xl py-2.5 font-mono-code text-sm font-bold ${
              bitB ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-[#181B22] border border-slate-200 dark:border-slate-700'
            }`}
          >
            {isEn ? `Input B = ${bitB}` : `ورودی B = ${bitB}`}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 font-mono-code text-xs" dir="ltr">
          {[
            { name: 'A AND B', val: bitA & bitB },
            { name: 'A OR B', val: bitA | bitB },
            { name: 'A XOR B', val: bitA ^ bitB },
            { name: 'A NAND B', val: (bitA & bitB) ? 0 : 1 },
            { name: 'A NOR B', val: (bitA | bitB) ? 0 : 1 },
            { name: 'NOT A', val: bitA ? 0 : 1 },
          ].map((g) => (
            <div key={g.name} className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181B22] px-3 py-2">
              <span>{g.name}</span>
              <span className={`font-bold ${g.val ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                {g.val}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 13. SPEED MENTAL MATH TRAINER
// ============================================================================
function makeMathQuestion(level: 'easy' | 'medium' | 'hard') {
  const max = level === 'easy' ? 12 : level === 'medium' ? 30 : 99;
  const ops = level === 'easy' ? ['+', '-', '×'] : ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const a = Math.floor(Math.random() * (op === '×' ? Math.min(max, 15) : max)) + 2;
  const b = Math.floor(Math.random() * (op === '×' ? 12 : max)) + 2;
  const answer = op === '+' ? a + b : op === '-' ? a - b : a * b;
  return { text: `${a} ${op} ${b}`, answer };
}

export function MentalMathApp() {
  const { isEn, dir } = useI18n();
  const [level, setLevel] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [q, setQ] = useState(() => makeMathQuestion('easy'));
  const [input, setInput] = useState('');
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'ok' | 'wrong'>('idle');

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(input) === q.answer) {
      setScore((s) => s + 10);
      setStreak((s) => s + 1);
      setFeedback('ok');
    } else {
      setStreak(0);
      setFeedback('wrong');
    }
    setInput('');
    setQ(makeMathQuestion(level));
  };

  return (
    <div dir={dir} className="max-w-md mx-auto space-y-4 text-center">
      <div className="flex items-center justify-center gap-1.5">
        {(['easy', 'medium', 'hard'] as const).map((lv) => (
          <button
            key={lv}
            type="button"
            onClick={() => {
              setLevel(lv);
              setQ(makeMathQuestion(lv));
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              level === lv ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {lv === 'easy'
              ? isEn ? 'Easy' : 'آسان'
              : lv === 'medium'
                ? isEn ? 'Medium' : 'متوسط'
                : isEn ? 'Hard' : 'سخت'}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#12151C] p-6 space-y-3">
        <div className="flex justify-between text-xs text-slate-500 font-mono-code">
          <span>{isEn ? `Score: ${score}` : `امتیاز: ${score}`}</span>
          <span>{isEn ? `Streak: ${streak}` : `زنجیره درست: ${streak}`}</span>
        </div>
        <div dir="ltr" className="text-4xl font-bold font-mono-code text-slate-900 dark:text-slate-100 py-2">
          {q.text} = ?
        </div>
        <form onSubmit={check} className="flex gap-2">
          <input
            type="number"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isEn ? 'Answer...' : 'پاسخ...'}
            autoFocus
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] px-3 py-2.5 text-center font-mono-code text-base"
          />
          <button type="submit" className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 text-xs font-semibold text-white">
            {isEn ? 'Check' : 'ثبت'}
          </button>
        </form>
        {feedback !== 'idle' && (
          <div className={`text-xs font-medium ${feedback === 'ok' ? 'text-emerald-600' : 'text-rose-500'}`}>
            {feedback === 'ok'
              ? isEn ? 'Great! Correct answer.' : 'عالی! پاسخ درست بود.'
              : isEn ? 'Incorrect, try again!' : 'اشتباه بود، دوباره تلاش کن!'}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 14. ENGLISH VOCABULARY TRAINER & PRONUNCIATION
// ============================================================================
const VOCAB_BANK = [
  { word: 'Resilient', fa: 'تاب‌آور، مقاوم', example: 'She is resilient in difficult times.' },
  { word: 'Hypothesis', fa: 'فرضیه علمی', example: 'We tested the hypothesis in the lab.' },
  { word: 'Inevitable', fa: 'اجتناب‌ناپذیر، حتمی', example: 'Change is inevitable in technology.' },
  { word: 'Meticulous', fa: 'بسیار دقیق و موشکاف', example: 'He kept meticulous study notes.' },
  { word: 'Catalyst', fa: 'کاتالیزور، عامل شتاب‌دهنده', example: 'Curiosity is a catalyst for learning.' },
  { word: 'Ambiguous', fa: 'مبهم، دوپهلو', example: 'The wording of the question was ambiguous.' },
  { word: 'Pragmatic', fa: 'عمل‌گرا و واقع‌بین', example: 'A pragmatic plan saves time.' },
  { word: 'Eloquent', fa: 'فصیح و شیوا', example: 'She gave an eloquent presentation.' },
  { word: 'Velocity', fa: 'سرعت برداری', example: 'Calculate the velocity of the object.' },
  { word: 'Synthesis', fa: 'ترکیب و سنتز', example: 'Photosynthesis converts sunlight into energy.' },
  { word: 'Equilibrium', fa: 'تعادل', example: 'The chemical reaction reached equilibrium.' },
  { word: 'Coherent', fa: 'منسجم و پیوسته', example: 'Write a coherent paragraph.' },
];

export function EnglishVocabApp() {
  const { isEn, dir } = useI18n();
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const cur = VOCAB_BANK[idx % VOCAB_BANK.length];
  const choices = useMemo(() => {
    const wrongs = VOCAB_BANK.filter((v) => v.word !== cur.word)
      .slice((idx * 3) % (VOCAB_BANK.length - 3), ((idx * 3) % (VOCAB_BANK.length - 3)) + 3)
      .map((v) => v.fa);
    return [cur.fa, ...wrongs].sort();
  }, [cur, idx]);

  const speak = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      window.speechSynthesis.speak(u);
    }
  };

  return (
    <div dir={dir} className="max-w-lg mx-auto space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{isEn ? `Word ${(idx % VOCAB_BANK.length) + 1} of ${VOCAB_BANK.length}` : `کلمه ${(idx % VOCAB_BANK.length) + 1} از ${VOCAB_BANK.length}`}</span>
        <span className="font-mono-code">{isEn ? `Score: ${score}` : `امتیاز: ${score}`}</span>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#12151C] p-5 text-center space-y-2">
        <div className="flex items-center justify-center gap-2">
          <span className="text-2xl font-bold font-mono-code text-slate-900 dark:text-slate-100">{cur.word}</span>
          <button
            type="button"
            onClick={() => speak(cur.word)}
            aria-label={isEn ? 'Pronounce word' : 'تلفظ صوتی'}
            className="rounded-lg bg-indigo-100 dark:bg-indigo-950/50 p-2 text-indigo-600 dark:text-indigo-300 hover:scale-105 transition-transform"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>
        <p dir="ltr" className="text-xs text-slate-500 italic">{cur.example}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {choices.map((ch) => (
          <button
            key={ch}
            type="button"
            dir="rtl"
            disabled={picked !== null}
            onClick={() => {
              setPicked(ch);
              if (ch === cur.fa) setScore((s) => s + 1);
            }}
            className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
              picked === null
                ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181B22] hover:border-indigo-400'
                : ch === cur.fa
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : picked === ch
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-800 opacity-50'
            }`}
          >
            {ch}
          </button>
        ))}
      </div>

      {picked && (
        <button
          type="button"
          onClick={() => {
            setPicked(null);
            setIdx((i) => i + 1);
          }}
          className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-semibold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{isEn ? 'Next Word' : 'لغت بعدی'}</span>
        </button>
      )}
    </div>
  );
}
