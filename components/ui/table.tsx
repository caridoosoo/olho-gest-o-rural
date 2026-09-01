import React from 'react';
import { Inbox } from 'lucide-react';

export const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className = '', ...props }, ref) => (
    <div className="relative w-full overflow-auto rounded-xl border border-[var(--color-creme-400)]/80 bg-[var(--surface-card)] dark:border-[var(--color-verde-750)] dark:bg-[var(--surface-card)]">
      <table
        ref={ref}
        className={`w-full caption-bottom text-sm text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)] ${className}`}
        {...props}
      />
    </div>
  )
);
Table.displayName = 'Table';

export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className = '', ...props }, ref) => (
  <thead
    ref={ref}
    className={`bg-[var(--surface-secondary)]/50 border-b border-[var(--color-creme-400)]/60 text-xs font-semibold uppercase tracking-wider text-[var(--color-cinza-700)] dark:bg-[var(--color-verde-950)]/40 dark:border-[var(--color-verde-850)] dark:text-[var(--color-creme-200)] ${className}`}
    {...props}
  />
));
TableHeader.displayName = 'TableHeader';

export const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className = '', ...props }, ref) => (
  <tbody
    ref={ref}
    className={`divide-y divide-[var(--color-creme-300)]/60 dark:divide-[var(--color-verde-850)]/60 ${className}`}
    {...props}
  />
));
TableBody.displayName = 'TableBody';

export const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className = '', ...props }, ref) => (
  <tfoot
    ref={ref}
    className={`border-t border-[var(--color-creme-400)]/80 bg-[var(--surface-secondary)]/30 font-medium text-[var(--color-cinza-900)] dark:border-[var(--color-verde-850)] dark:text-[var(--color-creme-50)] ${className}`}
    {...props}
  />
));
TableFooter.displayName = 'TableFooter';

export const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className = '', ...props }, ref) => (
  <tr
    ref={ref}
    className={`transition-colors hover:bg-[var(--color-creme-200)]/50 dark:hover:bg-[var(--color-verde-900)]/40 ${className}`}
    {...props}
  />
));
TableRow.displayName = 'TableRow';

export const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className = '', ...props }, ref) => (
  <th
    ref={ref}
    scope="col"
    className={`h-10 px-4 text-left align-middle font-semibold text-xs text-[var(--color-cinza-700)] dark:text-[var(--color-creme-200)] ${className}`}
    {...props}
  />
));
TableHead.displayName = 'TableHead';

export const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className = '', ...props }, ref) => (
  <td ref={ref} className={`p-4 align-middle text-sm ${className}`} {...props} />
));
TableCell.displayName = 'TableCell';

export const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className = '', ...props }, ref) => (
  <caption
    ref={ref}
    className={`mt-4 text-xs text-[var(--color-cinza-500)] dark:text-[var(--color-creme-400)] ${className}`}
    {...props}
  />
));
TableCaption.displayName = 'TableCaption';

export interface TableEmptyProps {
  colSpan: number;
  message?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const TableEmpty: React.FC<TableEmptyProps> = ({
  colSpan,
  message = 'Nenhum registro encontrado.',
  icon = <Inbox className="w-8 h-8 text-[var(--color-cinza-400)] mb-2" />,
  action,
}) => (
  <tr>
    <td colSpan={colSpan} className="p-8 text-center">
      <div className="flex flex-col items-center justify-center">
        {icon}
        <p className="text-sm font-medium text-[var(--color-cinza-600)] dark:text-[var(--color-creme-300)]">
          {message}
        </p>
        {action && <div className="mt-3">{action}</div>}
      </div>
    </td>
  </tr>
);
