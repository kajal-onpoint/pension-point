/** @pp/ui — Pension Point design system. Import tokens with `@import "@pp/ui/styles.css"`. */
export { cn } from "./cn.js";
export {
  amountInWords,
  compareDecimal,
  formatDate,
  tryFormatDate,
  formatInr,
  type FormatInrOptions,
} from "./format.js";
export {
  brandingToCssVars,
  contrastRatio,
  DEFAULT_BRANDING,
  readableTextOn,
  relativeLuminance,
  SURFACE,
  validateBranding,
  type BrandingIssue,
  type BrandingIssueCode,
  type TenantBranding,
} from "./branding.js";

export { Button, buttonVariants, type ButtonProps } from "./components/button.js";
export {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  StatCard,
  type StatCardProps,
} from "./components/card.js";
export {
  StatusChip,
  STATUS_TONES,
  type StatusChipProps,
  type StatusTone,
} from "./components/status-chip.js";
export { Money, type MoneyProps } from "./components/money.js";
export { DateText, type DateTextProps } from "./components/date-text.js";
export {
  ErrorSummary,
  Field,
  Input,
  Label,
  NativeSelect,
  Select,
  Textarea,
  type ErrorSummaryProps,
  type FieldProps,
} from "./components/field.js";
export {
  DatePicker,
  SelectMenu,
  isoFromDate,
  toMonthValue,
  type DatePickerProps,
  type SelectMenuProps,
  type SelectOption,
} from "./components/pickables.js";
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipProvider,
  type DialogContentProps,
  type TabsTriggerProps,
  type TooltipProps,
} from "./components/overlays.js";
export {
  StageTracker,
  type Stage,
  type StageState,
  type StageTrackerProps,
} from "./components/stage-tracker.js";
export { DraftWatermark, type DraftWatermarkProps } from "./components/draft-watermark.js";
export { DataTable, type DataTableLabels, type DataTableProps } from "./components/data-table.js";
export {
  AppShell,
  PageHeader,
  type AppShellProps,
  type NavItem,
  type NavSection,
  type PageHeaderProps,
} from "./components/app-shell.js";
