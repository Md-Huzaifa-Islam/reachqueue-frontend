'use client';

import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileUp, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, NativeSelect } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { apiForm, errorMessage } from '@/lib/api';
import { num, relative } from '@/lib/format';
import { useImport, useImports, useLists } from '@/lib/queries';
import type { ImportPreview, Mapping } from '@/lib/types';

const FIELDS: { key: Exclude<keyof Mapping, 'vars'>; label: string; required?: boolean }[] = [
  { key: 'email', label: 'Email', required: true },
  { key: 'firstName', label: 'First name' },
  { key: 'lastName', label: 'Last name' },
  { key: 'company', label: 'Company' },
  { key: 'title', label: 'Job title' },
];

const varName = (h: string) => {
  const s = h
    .replace(/[^\w]+(\w)?/g, (_m, c: string | undefined) => (c ? c.toUpperCase() : ''))
    .replace(/^[^a-zA-Z_]+/, '');
  return s.charAt(0).toLowerCase() + s.slice(1);
};

function Progress({ id }: { id: string }) {
  const job = useImport(id);
  const j = job.data;
  if (!j) return null;
  const done = j.status === 'COMPLETED';
  return (
    <Card data-testid="import-result">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {done ? (
            <CheckCircle2 className="size-5 text-success" />
          ) : j.status === 'FAILED' ? null : (
            <Loader2 className="size-5 animate-spin" />
          )}
          {done
            ? 'Import complete'
            : j.status === 'FAILED'
              ? 'Import failed'
              : 'Importing in the background…'}
        </CardTitle>
        <CardDescription>
          {j.filename} → {j.list.name}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-4">
          <span>
            <b className="tabular-nums">{num(j.imported)}</b> new
          </span>
          <span>
            <b className="tabular-nums">{num(j.updated)}</b> updated (already in contacts)
          </span>
          <span>
            <b className="tabular-nums">{num(j.skipped)}</b> skipped
          </span>
          <span className="text-muted-foreground">of {num(j.totalRows)} rows</span>
        </div>
        {j.error && <p className="text-destructive">{j.error}</p>}
        {j.errorRows && j.errorRows.length > 0 && (
          <div className="max-h-64 overflow-y-auto rounded-md border">
            <Table>
              <THead>
                <TR>
                  <TH>Row</TH>
                  <TH>Email</TH>
                  <TH>Problem</TH>
                </TR>
              </THead>
              <TBody>
                {j.errorRows.map((e) => (
                  <TR key={e.row}>
                    <TD className="tabular-nums">{e.row}</TD>
                    <TD>{e.email || <span className="text-muted-foreground">(empty)</span>}</TD>
                    <TD className="text-destructive">{e.error}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ImportWizard() {
  const qc = useQueryClient();
  const lists = useLists();
  const history = useImports();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [mapping, setMapping] = useState<Mapping | null>(null);
  const [listId, setListId] = useState('');
  const [listName, setListName] = useState('');
  const [busy, setBusy] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);

  const choose = async (f: File | null) => {
    setFile(f);
    setPreview(null);
    setJobId(null);
    if (!f) return;
    const form = new FormData();
    form.append('file', f);
    try {
      const p = await apiForm<ImportPreview>('/imports/preview', form);
      setPreview(p);
      setMapping(p.mapping);
      setListName(f.name.replace(/\.csv$/i, ''));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const start = async () => {
    if (!file || !mapping) return;
    setBusy(true);
    const form = new FormData();
    if (listId) form.append('listId', listId);
    else form.append('listName', listName);
    form.append('mapping', JSON.stringify(mapping));
    form.append('file', file);
    try {
      const r = await apiForm<{ id: string }>('/imports', form);
      setJobId(r.id);
      setPreview(null);
      setFile(null);
      void qc.invalidateQueries({ queryKey: ['lists'] });
      void qc.invalidateQueries({ queryKey: ['imports'] });
      setTimeout(() => {
        void qc.invalidateQueries({ queryKey: ['lists'] });
        void qc.invalidateQueries({ queryKey: ['contacts'] });
      }, 4000);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const used = new Set(mapping ? FIELDS.map((f) => mapping[f.key]).filter(Boolean) : []);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Import a CSV</CardTitle>
          <CardDescription>
            Map columns to contact fields; any other column can become a template variable like{' '}
            {'{{city}}'}. Emails are checked for syntax and MX records, and deduplicated.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-sm text-muted-foreground hover:bg-accent/40">
            <FileUp className="size-6" />
            <span>{file ? file.name : 'Choose a .csv file (max 10 MB)'}</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              aria-label="CSV file"
              onChange={(e) => void choose(e.target.files?.[0] ?? null)}
            />
          </label>
          {preview && mapping && (
            <>
              <p className="text-sm">
                <b>{num(preview.totalRows)}</b> rows, {preview.headers.length} columns.
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {FIELDS.map((f) => (
                  <div key={f.key} className="space-y-1.5">
                    <Label htmlFor={`map-${f.key}`}>
                      {f.label}
                      {f.required && ' *'}
                    </Label>
                    <NativeSelect
                      id={`map-${f.key}`}
                      value={mapping[f.key] ?? ''}
                      onChange={(e) => {
                        const v = e.target.value;
                        const next = { ...mapping, vars: { ...mapping.vars } };
                        if (v) next[f.key] = v;
                        else delete next[f.key];
                        for (const [k, col] of Object.entries(next.vars))
                          if (col === v) delete next.vars[k];
                        setMapping(next);
                      }}
                    >
                      {!f.required && <option value="">—</option>}
                      {preview.headers.map((h) => (
                        <option key={h}>{h}</option>
                      ))}
                    </NativeSelect>
                  </div>
                ))}
              </div>
              <fieldset className="space-y-1.5">
                <legend className="text-sm font-medium">Custom variables</legend>
                <div className="flex flex-wrap gap-2">
                  {preview.headers
                    .filter((h) => !used.has(h))
                    .map((h) => {
                      const name = varName(h);
                      const on = mapping.vars[name] === h;
                      return (
                        <label
                          key={h}
                          className="flex items-center gap-1.5 rounded-md border px-2 py-1 text-sm"
                        >
                          <Checkbox
                            checked={on}
                            onChange={(e) => {
                              const vars = { ...mapping.vars };
                              if (e.target.checked) vars[name] = h;
                              else delete vars[name];
                              setMapping({ ...mapping, vars });
                            }}
                          />
                          {h} <code className="text-xs text-muted-foreground">{`{{${name}}}`}</code>
                        </label>
                      );
                    })}
                </div>
              </fieldset>
              <div className="overflow-x-auto rounded-md border">
                <Table>
                  <THead>
                    <TR>
                      {preview.headers.map((h) => (
                        <TH key={h}>{h}</TH>
                      ))}
                    </TR>
                  </THead>
                  <TBody>
                    {preview.sample.map((r, i) => (
                      <TR key={i}>
                        {preview.headers.map((h) => (
                          <TD key={h} className="whitespace-nowrap text-xs">
                            {r[h]}
                          </TD>
                        ))}
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="imp-list">Add to list</Label>
                  <NativeSelect
                    id="imp-list"
                    value={listId}
                    onChange={(e) => setListId(e.target.value)}
                    className="w-64"
                  >
                    <option value="">New list…</option>
                    {lists.data?.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                {!listId && (
                  <div className="space-y-1.5">
                    <Label htmlFor="imp-name">New list name</Label>
                    <Input
                      id="imp-name"
                      value={listName}
                      onChange={(e) => setListName(e.target.value)}
                      className="w-64"
                    />
                  </div>
                )}
                <Button onClick={start} loading={busy} disabled={!listId && !listName.trim()}>
                  Import {num(preview.totalRows)} rows
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
      {jobId && <Progress id={jobId} />}
      {history.data && history.data.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent imports</CardTitle>
          </CardHeader>
          <Table>
            <THead>
              <TR>
                <TH>File</TH>
                <TH>List</TH>
                <TH>Status</TH>
                <TH className="text-right">New</TH>
                <TH className="text-right">Updated</TH>
                <TH className="text-right">Skipped</TH>
                <TH>When</TH>
              </TR>
            </THead>
            <TBody>
              {history.data.map((h) => (
                <TR
                  key={h.id}
                  className="cursor-pointer hover:bg-muted/40"
                  onClick={() => setJobId(h.id)}
                >
                  <TD>{h.filename}</TD>
                  <TD>{h.list.name}</TD>
                  <TD className="text-xs">{h.status.toLowerCase()}</TD>
                  <TD className="text-right tabular-nums">{num(h.imported)}</TD>
                  <TD className="text-right tabular-nums">{num(h.updated)}</TD>
                  <TD className="text-right tabular-nums">{num(h.skipped)}</TD>
                  <TD className="text-muted-foreground">{relative(h.createdAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
