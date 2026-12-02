'use client';

import type { SvgIconProps } from '@mui/material/SvgIcon';
import CloseOutlined from '@mui/icons-material/CloseOutlined';
import PhoneOutlined from '@mui/icons-material/PhoneOutlined';
import MailOutlineOutlined from '@mui/icons-material/MailOutlineOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlined from '@mui/icons-material/VisibilityOffOutlined';
import RefreshOutlined from '@mui/icons-material/RefreshOutlined';
import KeyboardArrowDownOutlined from '@mui/icons-material/KeyboardArrowDownOutlined';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import ArrowForwardOutlined from '@mui/icons-material/ArrowForwardOutlined';
import BusinessOutlined from '@mui/icons-material/BusinessOutlined';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import CheckOutlined from '@mui/icons-material/CheckOutlined';
import ExploreOutlined from '@mui/icons-material/ExploreOutlined';
import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import CampaignOutlined from '@mui/icons-material/CampaignOutlined';
import ChatBubbleOutlineOutlined from '@mui/icons-material/ChatBubbleOutlineOutlined';
import VerifiedUserOutlined from '@mui/icons-material/VerifiedUserOutlined';
import TrendingUpOutlined from '@mui/icons-material/TrendingUpOutlined';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';
import CurrencyRupeeOutlined from '@mui/icons-material/CurrencyRupeeOutlined';
import { cn } from '@/lib/utils';

// Import individual icons, not the library barrel. Add only icons used by MGT.
const icons = {
  'arrow-right': ArrowForwardOutlined,
  'business': BusinessOutlined,
  'calendar': CalendarMonthOutlined,
  'check': CheckOutlined,
  'explore': ExploreOutlined,
  'dashboard': DashboardOutlined,
  'campaign': CampaignOutlined,
  'chat': ChatBubbleOutlineOutlined,
  'verified-user': VerifiedUserOutlined,
  'trending-up': TrendingUpOutlined,
  'groups': GroupsOutlined,
  'rupee': CurrencyRupeeOutlined,

  close: CloseOutlined,
  phone: PhoneOutlined,
  email: MailOutlineOutlined,
  visibility: VisibilityOutlined,
  'visibility-off': VisibilityOffOutlined,
  refresh: RefreshOutlined,
  'chevron-down': KeyboardArrowDownOutlined,
  'check-circle': CheckCircleOutlined,
} as const;

export type MgtIconName = keyof typeof icons;
export type MgtIconSize = 12 | 14 | 16 | 17 | 18 | 20 | 24;
export type MgtIconProps = Omit<SvgIconProps, 'children' | 'color' | 'htmlColor' | 'fontSize' | 'sx' | 'classes' | 'component' | 'inheritViewBox' | 'viewBox' | 'width' | 'height'> & {
  name: MgtIconName;
  size?: MgtIconSize;
  titleAccess?: string;
};

export function MgtIcon({ name, size = 20, className, style, titleAccess, ...props }: MgtIconProps) {
  const Icon = icons[name];
  return <Icon {...props} data-mgt-icon={name} className={cn('mgt-icon', className)}
    color="inherit" fontSize="inherit" titleAccess={titleAccess}
    aria-hidden={titleAccess ? undefined : true} focusable="false"
    // Explicit dimensions prevent legacy button SVG utilities changing the size.
    style={{ ...style, width: size, height: size }} />;
}
