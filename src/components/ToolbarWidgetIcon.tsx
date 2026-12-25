import {
  Video,
  Mic,
  Puzzle,
  Search,
  Camera,
  Disc,
  Columns2,
  Contrast,
  Sun,
  StickyNote,
  Timer,
  Languages,
  Download,
  Bookmark,
  History,
  ZoomIn,
  VolumeX,
  Link2,
  Home,
  Maximize2,
  PanelLeftClose,
  Eraser,
  KeyRound,
  Shield,
  Gauge,
  Unlock,
  Wand2,
  FastForward,
  Zap,
  FolderDown,
  WifiOff,
  Volume2,
  Sparkles,
  BookOpen,
  Aperture,
  History as ReplayIcon,
  EyeOff,
  ArchiveRestore,
  PictureInPicture2,
  FlipHorizontal2,
} from 'lucide-react';
import type { ToolbarWidgetId } from '../types/browser';

export function getToolbarWidgetIcon(id: ToolbarWidgetId) {
  switch (id) {
    case 'camera':
      return Video;
    case 'mic':
      return Mic;
    case 'extensions':
      return Puzzle;
    case 'find':
      return Search;
    case 'screenshot':
      return Camera;
    case 'screen-record':
      return Disc;
    case 'split-view':
      return Columns2;
    case 'force-dark':
      return Contrast;
    case 'theme':
      return Sun;
    case 'scratchpad':
      return StickyNote;
    case 'timer':
      return Timer;
    case 'translate':
      return Languages;
    case 'downloads':
      return Download;
    case 'bookmarks':
      return Bookmark;
    case 'history':
      return History;
    case 'zoom':
      return ZoomIn;
    case 'mute-tab':
      return VolumeX;
    case 'copy-url':
      return Link2;
    case 'home':
      return Home;
    case 'fullscreen':
      return Maximize2;
    case 'zen-mode':
      return PanelLeftClose;
    case 'clear-cache':
      return Eraser;
    case 'passwords':
      return KeyRound;
    case 'privacy-shield':
      return Shield;
    case 'data-saver':
      return Gauge;
    case 'unlock-copy':
      return Unlock;
    case 'element-zapper':
      return Wand2;
    case 'video-booster':
      return FastForward;
    case 'timer-boost':
      return Zap;
    case 'asset-grabber':
      return FolderDown;
    case 'network-stutter':
      return WifiOff;
    case 'volume-boost':
      return Volume2;
    case 'voice-clarity':
      return Sparkles;
    case 'clean-reader':
      return BookOpen;
    case 'slide-snapper':
      return Aperture;
    case 'class-replay':
      return ReplayIcon;
    case 'boss-mode':
      return EyeOff;
    case 'sessions':
      return ArchiveRestore;
    case 'always-on-top':
      return PictureInPicture2;
    case 'time-mirror':
      return FlipHorizontal2;
  }
}
