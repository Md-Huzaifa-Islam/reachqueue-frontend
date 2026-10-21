'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Ban, Flame, ListPlus, Search, Trash2, Upload, Users } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { ContactDialog } from '@/components/contacts/contact-dialog';
import { ImportWizard } from '@/components/contacts/import-wizard';
import { PageHeader } from '@/components/shell/app-shell';
import { ContactBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api, errorMessage } from '@/lib/api';
import { num, personName, relative } from '@/lib/format';
import { useContacts, useLists, useMe, useSuppression } from '@/lib/queries';

function ContactsTable() {
  const lists = useLists();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [listId, setListId] = useState('');
  const [hot, setHot] = useState(false);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const contacts = useContacts({ q, status, listId, hot, page });
  const reset = () => setPage(1);
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" aria-hidden />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              reset();
            }}
            placeholder="Search name, email, company…"
            className="pl-8"
            aria-label="Search contacts"
          />
        </div>
        <NativeSelect
          aria-label="List"
          className="w-auto"
          value={listId}
          onChange={(e) => {
            setListId(e.target.value);
            reset();
          }}
        >
          <option value="">All lists</option>
          {lists.data?.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Status"
          className="w-auto"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            reset();
          }}
        >
          <option value="">Any status</option>
          <option value="ACTIVE">Active</option>
          <option value="BOUNCED">Bounced</option>
          <option value="UNSUBSCRIBED">Unsubscribed</option>
          <option value="BLOCKED">Blocked</option>
        </NativeSelect>
        <Button
          variant={hot ? 'default' : 'outline'}
          onClick={() => {
            setHot(!hot);
            reset();
          }}
          aria-pressed={hot}
        >
          <Flame /> Hot leads
        </Button>
      </div>
      <Card>
        <Table>
          <THead>
            <TR>
              <TH>Contact</TH>
              <TH>Company</TH>
              <TH>Lists</TH>
              <TH>Status</TH>
              <TH className="text-right">Campaigns</TH>
              <TH>Added</TH>
            </TR>
          </THead>
          <TBody>
            {contacts.data?.items.map((c) => (
              <TR
                key={c.id}
                className="cursor-pointer hover:bg-muted/40"
                onClick={() => setOpen(c.id)}
              >
                <TD>
                  <div className="flex items-center gap-1.5 font-medium">
                    {personName(c) === c.email ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      personName(c)
                    )}
                    {c.hotAt && <Flame className="size-3.5 text-warning" aria-label="Hot lead" />}
                  </div>
                  <div className="text-xs text-muted-foreground">{c.email}</div>
                </TD>
                <TD>
                  {c.company ?? '—'}
                  {c.title && <div className="text-xs text-muted-foreground">{c.title}</div>}
                </TD>
                <TD className="text-xs text-muted-foreground">
                  {c.lists.map((l) => l.name).join(', ')}
                </TD>
                <TD>
                  <ContactBadge status={c.status} />
                </TD>
                <TD className="text-right tabular-nums">{c.enrollments}</TD>
                <TD className="whitespace-nowrap text-muted-foreground">{relative(c.createdAt)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
        {contacts.data && (
          <Pagination
            page={page}
            pageSize={contacts.data.pageSize}
            total={contacts.data.total}
            onPage={setPage}
          />
        )}
      </Card>
      <ContactDialog id={open} onClose={() => setOpen(null)} />
    </>
  );
}

function ListsPanel() {
  const qc = useQueryClient();
  const lists = useLists();
  const [name, setName] = useState('');
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/lists', { method: 'POST', body: { name } });
      setName('');
      await qc.invalidateQueries({ queryKey: ['lists'] });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const remove = async (id: string) => {
    try {
      await api(`/lists/${id}`, { method: 'DELETE' });
      await qc.invalidateQueries({ queryKey: ['lists'] });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  return (
    <div className="max-w-2xl space-y-3">
      <form onSubmit={create} className="flex gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New list name"
          aria-label="New list name"
          required
        />
        <Button type="submit">
          <ListPlus /> Create list
        </Button>
      </form>
      <Card>
        <Table>
          <THead>
            <TR>
              <TH>List</TH>
              <TH className="text-right">Contacts</TH>
              <TH>Created</TH>
              <TH />
            </TR>
          </THead>
          <TBody>
            {lists.data?.map((l) => (
              <TR key={l.id}>
                <TD className="font-medium">{l.name}</TD>
                <TD className="text-right tabular-nums">{num(l.members)}</TD>
                <TD className="text-muted-foreground">{relative(l.createdAt)}</TD>
                <TD className="text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(l.id)}
                    aria-label={`Delete list ${l.name}`}
                    title="Delete list (contacts stay)"
                  >
                    <Trash2 />
                  </Button>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}

function SuppressionPanel() {
  const qc = useQueryClient();
  const me = useMe();
  const [q, setQ] = useState('');
  const [reason, setReason] = useState('');
  const [page, setPage] = useState(1);
  const [email, setEmail] = useState('');
  const list = useSuppression({ q, reason, page });
  const block = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/suppression', { method: 'POST', body: { email } });
      setEmail('');
      await qc.invalidateQueries({ queryKey: ['suppression'] });
      toast.success(`${email} blocked in every campaign`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const lift = async (address: string) => {
    try {
      await api(`/suppression/${encodeURIComponent(address)}`, { method: 'DELETE' });
      await qc.invalidateQueries({ queryKey: ['suppression'] });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  return (
    <div className="space-y-3">
      <form onSubmit={block} className="flex max-w-xl gap-2">
        <Input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@company.com"
          aria-label="Email to block"
        />
        <Button type="submit" variant="outline">
          <Ban /> Block address
        </Button>
      </form>
      <div className="flex gap-2">
        <Input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Search…"
          className="max-w-xs"
          aria-label="Search suppression list"
        />
        <NativeSelect
          aria-label="Reason"
          className="w-auto"
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All reasons</option>
          <option value="UNSUBSCRIBED">Unsubscribed</option>
          <option value="BOUNCED">Bounced</option>
          <option value="BLOCKED">Blocked</option>
        </NativeSelect>
      </div>
      <Card>
        <Table>
          <THead>
            <TR>
              <TH>Email</TH>
              <TH>Reason</TH>
              <TH>Note</TH>
              <TH>Since</TH>
              <TH />
            </TR>
          </THead>
          <TBody>
            {list.data?.items.map((s) => (
              <TR key={s.email}>
                <TD className="font-medium">{s.email}</TD>
                <TD className="text-xs">{s.reason.toLowerCase()}</TD>
                <TD
                  className="max-w-md truncate text-xs text-muted-foreground"
                  title={s.note ?? ''}
                >
                  {s.note}
                </TD>
                <TD className="whitespace-nowrap text-muted-foreground">{relative(s.createdAt)}</TD>
                <TD className="text-right">
                  {me.data?.role === 'ADMIN' && (
                    <Button variant="ghost" size="sm" onClick={() => lift(s.email)}>
                      Remove
                    </Button>
                  )}
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
        {list.data && (
          <Pagination
            page={page}
            pageSize={list.data.pageSize}
            total={list.data.total}
            onPage={setPage}
          />
        )}
      </Card>
    </div>
  );
}

export default function ContactsPage() {
  return (
    <>
      <PageHeader
        title="Contacts"
        description="Everyone you can reach, the lists you enroll, and who must never be emailed."
      />
      <Tabs defaultValue="contacts">
        <TabsList>
          <TabsTrigger value="contacts">
            <Users /> Contacts
          </TabsTrigger>
          <TabsTrigger value="lists">
            <ListPlus /> Lists
          </TabsTrigger>
          <TabsTrigger value="import">
            <Upload /> Import CSV
          </TabsTrigger>
          <TabsTrigger value="suppression">
            <Ban /> Suppression
          </TabsTrigger>
        </TabsList>
        <TabsContent value="contacts">
          <ContactsTable />
        </TabsContent>
        <TabsContent value="lists">
          <ListsPanel />
        </TabsContent>
        <TabsContent value="import">
          <ImportWizard />
        </TabsContent>
        <TabsContent value="suppression">
          <SuppressionPanel />
        </TabsContent>
      </Tabs>
    </>
  );
}
