import { useState, type ReactNode } from 'react';
import {
  IconAccessibility,
  IconContrast,
  IconImage,
  IconSpeaker,
  IconFocus,
  IconLandmark,
  IconLink,
  IconHeading,
  IconEye,
  IconPalette,
  IconText,
  IconSparkles,
  IconBrand,
  IconChevronRight,
  IconLock,
  IconMotion,
  IconDownload,
} from './components/Icons.tsx';
import PageHeader from './components/PageHeader.tsx';
import CheckerPage from './pages/CheckerPage.tsx';
import ContrastPage from './pages/ContrastPage.tsx';
import AltTextPage from './pages/AltTextPage.tsx';
import ScreenReaderPage from './pages/ScreenReaderPage.tsx';
import FocusOrderPage from './pages/FocusOrderPage.tsx';
import LandmarksPage from './pages/LandmarksPage.tsx';
import LinksPage from './pages/LinksPage.tsx';
import HeadingsPage from './pages/HeadingsPage.tsx';
import ImparedVisionPage from './pages/ImpairedVisionPage.tsx';
import ColorBlindnessPage from './pages/ColorBlindnessPage.tsx';
import DyslexiaPage from './pages/DyslexiaPage.tsx';
import ReducedMotionPage from './pages/ReducedMotionPage.tsx';
import AIFixPage from './pages/AIFixPage.tsx';
import BrandAnalysisPage from './pages/BrandAnalysisPage.tsx';
import ExportPage from './pages/ExportPage.tsx';
import owlLogo from '../assets/owl-logo.png';

type PageId =
  | 'menu'
  | 'checker'
  | 'contrast'
  | 'alt-text'
  | 'screen-reader'
  | 'focus-order'
  | 'landmarks'
  | 'links'
  | 'headings'
  | 'impaired-vision'
  | 'color-blindness'
  | 'dyslexia'
  | 'reduced-motion'
  | 'ai-fix'
  | 'brand-analysis'
  | 'export';

interface MenuItem {
  id: PageId;
  label: string;
  icon: ReactNode;
  pro?: boolean;
}

const MENU_ITEMS: MenuItem[] = [
  { id: 'checker', label: 'Accessibility checker', icon: <IconAccessibility className="w-5 h-5" /> },
  { id: 'contrast', label: 'Color contrast', icon: <IconContrast className="w-5 h-5" /> },
  { id: 'alt-text', label: 'Alt text', icon: <IconImage className="w-5 h-5" /> },
  { id: 'screen-reader', label: 'Screen reader', icon: <IconSpeaker className="w-5 h-5" /> },
  { id: 'focus-order', label: 'Focus order', icon: <IconFocus className="w-5 h-5" /> },
  { id: 'landmarks', label: 'Landmarks', icon: <IconLandmark className="w-5 h-5" /> },
  { id: 'links', label: 'Links', icon: <IconLink className="w-5 h-5" /> },
  { id: 'headings', label: 'Headings', icon: <IconHeading className="w-5 h-5" /> },
  { id: 'impaired-vision', label: 'Impaired vision', icon: <IconEye className="w-5 h-5" /> },
  { id: 'color-blindness', label: 'Color blindness', icon: <IconPalette className="w-5 h-5" /> },
  { id: 'dyslexia', label: 'Dyslexia', icon: <IconText className="w-5 h-5" /> },
  { id: 'reduced-motion', label: 'Reduced motion', icon: <IconMotion className="w-5 h-5" /> },
  { id: 'ai-fix', label: 'AI fix suggestions', icon: <IconSparkles className="w-5 h-5" />, pro: true },
  { id: 'brand-analysis', label: 'Brand analysis', icon: <IconBrand className="w-5 h-5" />, pro: true },
  { id: 'export', label: 'Export report', icon: <IconDownload className="w-5 h-5" /> },
];

const PAGE_TITLES: Record<Exclude<PageId, 'menu'>, string> = {
  checker: 'Accessibility checker',
  contrast: 'Color contrast',
  'alt-text': 'Alt text',
  'screen-reader': 'Screen reader',
  'focus-order': 'Focus order',
  landmarks: 'Landmarks',
  links: 'Links',
  headings: 'Headings',
  'impaired-vision': 'Impaired vision',
  'color-blindness': 'Color blindness',
  dyslexia: 'Dyslexia',
  'reduced-motion': 'Reduced motion',
  'ai-fix': 'AI fix suggestions',
  'brand-analysis': 'Brand analysis',
  export: 'Export report',
};

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('menu');

  function goBack() {
    setActivePage('menu');
  }

  // Render tool page
  if (activePage !== 'menu') {
    return (
      <div className="min-h-screen bg-white text-gray-900">
        <PageHeader title={PAGE_TITLES[activePage]} onBack={goBack} />
        <div className="p-5">
          {activePage === 'checker' && <CheckerPage />}
          {activePage === 'contrast' && <ContrastPage />}
          {activePage === 'alt-text' && <AltTextPage />}
          {activePage === 'screen-reader' && <ScreenReaderPage />}
          {activePage === 'focus-order' && <FocusOrderPage />}
          {activePage === 'landmarks' && <LandmarksPage />}
          {activePage === 'links' && <LinksPage />}
          {activePage === 'headings' && <HeadingsPage />}
          {activePage === 'impaired-vision' && <ImparedVisionPage />}
          {activePage === 'color-blindness' && <ColorBlindnessPage />}
          {activePage === 'dyslexia' && <DyslexiaPage />}
          {activePage === 'reduced-motion' && <ReducedMotionPage />}
          {activePage === 'ai-fix' && <AIFixPage />}
          {activePage === 'brand-analysis' && <BrandAnalysisPage />}
          {activePage === 'export' && <ExportPage />}
        </div>
      </div>
    );
  }

  // Main menu
  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* Header */}
      <header className="px-5 pt-5 pb-4 flex items-center gap-3">
        <img src={owlLogo} alt="A11yOwl" className="w-8 h-8" />
        <div>
          <h1 className="text-base font-bold text-gray-900 leading-tight">A11yOwl</h1>
          <p className="text-[11px] text-gray-500">Accessibility tools</p>
        </div>
      </header>

      {/* Menu List */}
      <nav className="pb-6">
        {MENU_ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => setActivePage(item.id)}
            className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 transition-colors text-left group"
          >
            <span className="text-[#c93a30] shrink-0">{item.icon}</span>
            <span className="flex-1 text-sm font-medium text-gray-800 group-hover:text-gray-900">
              {item.label}
            </span>
            {item.pro && (
              <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                <IconLock className="w-3 h-3" />
                PRO
              </span>
            )}
            <IconChevronRight className="w-4 h-4 text-gray-300 group-hover:text-gray-400 shrink-0" />
          </button>
        ))}
      </nav>
    </div>
  );
}
