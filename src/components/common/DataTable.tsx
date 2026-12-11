import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface DataTableColumn<RecordType extends object> {
  key: keyof RecordType;
  label: string;
  render?: (record: RecordType) => ReactNode;
  numeric?: boolean;
}
export interface DataTableProps<RecordType extends object> {
  title: string;
  subtitle?: string;
  columns: DataTableColumn<RecordType>[];
  data: RecordType[];
  keyExtractor: (record: RecordType) => string;
  emptyMessage?: string;
  loading?: boolean;
  searchPlaceholder?: string;
  onSearch?: (query: string) => void;
  actions?: ReactNode;
  totalLabel?: string;
  onRowClick?: (record: RecordType) => void;
  expandedContent?: (record: RecordType) => ReactNode;
}

export function DataTable<RecordType extends object>({
  title,
  subtitle,
  columns,
  data,
  keyExtractor,
  emptyMessage = "No hay datos disponibles",
  loading = false,
  searchPlaceholder = "Buscar...",
  onSearch,
  actions,
  totalLabel,
  onRowClick,
  expandedContent,
}: DataTableProps<RecordType>) {
  return (
    <section className="space-y-4">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold sm:text-3xl">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex w-full gap-2 sm:w-auto">{actions}</div> : null}
      </header>
      <Card>
        {onSearch ? (
          <CardHeader className="border-b border-border">
            <Input aria-label={searchPlaceholder} placeholder={searchPlaceholder} onChange={(event) => onSearch(event.currentTarget.value)} />
          </CardHeader>
        ) : null}
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted hover:bg-muted">
                {columns.map((column) => <TableHead key={String(column.key)} className={column.numeric ? "text-right" : undefined}>{column.label}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={columns.length} className="py-10 text-center text-muted-foreground">Cargando datos…</TableCell></TableRow>
              ) : null}
              {!loading && data.length === 0 ? (
                <TableRow><TableCell colSpan={columns.length} className="py-10 text-center text-muted-foreground">{emptyMessage}</TableCell></TableRow>
              ) : null}
              {!loading && data.map((record) => (
                <DataTableRecord key={keyExtractor(record)} record={record} columns={columns} onRowClick={onRowClick} expandedContent={expandedContent} />
              ))}
            </TableBody>
          </Table>
          {totalLabel ? <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">{totalLabel}</p> : null}
        </CardContent>
      </Card>
    </section>
  );
}

function DataTableRecord<RecordType extends object>({
  record,
  columns,
  onRowClick,
  expandedContent,
}: {
  record: RecordType;
  columns: DataTableColumn<RecordType>[];
  onRowClick?: (record: RecordType) => void;
  expandedContent?: (record: RecordType) => ReactNode;
}) {
  return (
    <>
      <TableRow onClick={onRowClick ? () => onRowClick(record) : undefined} className={onRowClick ? "cursor-pointer" : undefined}>
        {columns.map((column) => {
          const cellValue = record[column.key];
          return <TableCell key={String(column.key)} className={`${column.numeric ? "text-right tabular-nums" : ""}`}>{column.render ? column.render(record) : String(cellValue ?? "—")}</TableCell>;
        })}
      </TableRow>
      {expandedContent ? expandedContent(record) : null}
    </>
  );
}
