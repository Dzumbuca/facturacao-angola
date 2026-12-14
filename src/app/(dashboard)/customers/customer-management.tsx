'use client';

import { useState, type FormEvent } from 'react';
const SearchIcon = (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>);
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type Customer = { id: string; name: string; customerType?: 'INDIVIDUAL' | 'COMPANY' | null; phone?: string | null; representativeName?: string | null; nif: string | null; email: string | null; address: string | null; outstanding?: number };

export function CustomerManagement({ initialCustomers }: { initialCustomers: Customer[] }) {
  const [customers, setCustomers] = useState(initialCustomers);
  const [editing, setEditing] = useState<Customer | null>(null);
  // null = classificação legada ainda não definida (não converter silenciosamente ao editar).
  const [customerType, setCustomerType] = useState<'INDIVIDUAL' | 'COMPANY' | null>('INDIVIDUAL');
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const visible = customers.filter((c) => !query.trim() || [c.name, c.nif ?? '', c.email ?? '', c.phone ?? '', c.address ?? ''].join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  function openCreate() {
    setEditing(null);
    setCustomerType('INDIVIDUAL');
    setError('');
    setNotice('');
    setIsOpen(true);
  }

  function openEdit(customer: Customer) {
    setEditing(customer);
    // FASE 173 F2: preserva null legado; só muda se o utilizador clicar explicitamente num tipo.
    setCustomerType(customer.customerType ?? null);
    setError('');
    setNotice('');
    setIsOpen(true);
  }

  async function handleDelete(customer: Customer) {
    if (!window.confirm(`Apagar o cliente "${customer.name}"? Esta acção não pode ser revertida.`)) return;
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/customers/${customer.id}`, { method: 'DELETE', credentials: 'include' });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error ?? 'Não foi possível apagar o cliente.');
        return;
      }
      setCustomers((current) => current.filter((entry) => entry.id !== customer.id));
      setNotice('Cliente apagado.');
    } catch {
      setError('Não foi possível comunicar com o servidor. Tente novamente.');
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError('');
    setIsSaving(true);

    const form = new FormData(formElement);
    const payload = {
      name: String(form.get('name') ?? '').trim(),
      customerType,
      phone: String(form.get('phone') ?? '').trim() || null,
      representativeName: customerType === 'COMPANY' ? String(form.get('representativeName') ?? '').trim() || null : null,
      nif: String(form.get('nif') ?? '').trim() || null,
      email: String(form.get('email') ?? '').trim() || null,
      address: String(form.get('address') ?? '').trim() || null,
    };

    try {
      const editingCustomer = editing;
      const response = await fetch(editingCustomer ? `/api/customers/${editingCustomer.id}` : '/api/customers', {
        method: editingCustomer ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setError(data?.error ?? 'Não foi possível guardar o cliente. Tente novamente.');
        return;
      }

      setCustomers((current) => editingCustomer
        ? current.map((entry) => (entry.id === editingCustomer.id ? data : entry))
        : [...current, data]);
      setNotice(editingCustomer ? 'Cliente actualizado com sucesso.' : 'Cliente criado com sucesso.');
      setIsOpen(false);
      setEditing(null);
      formElement.reset();
    } catch {
      setError('Não foi possível comunicar com o servidor. Verifique a ligação e tente novamente.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div><p className="text-sm text-[#708195]">Directório da empresa</p><h2 className="mt-1 text-2xl font-bold tracking-tight">Clientes</h2></div>
        <Button type="button" onClick={openCreate}>Novo Cliente</Button>
      </div>

      {notice && <p role="status" className="rounded-lg border border-[#cbe8dc] bg-[#eff9f4] px-4 py-3 text-sm font-medium text-[#267256]">{notice}</p>}
      {error && !isOpen && <p role="alert" className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-[#a83939]">{error}</p>}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><CardTitle>Listagem de clientes</CardTitle><p className="mt-1 text-xs text-[var(--text-muted)]">{customers.length} {customers.length === 1 ? 'cliente' : 'clientes'} registado{customers.length === 1 ? '' : 's'}</p></div>
            <label className="relative block w-full sm:w-72">
              <span className="sr-only">Pesquisar clientes</span>
              <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">{SearchIcon}</span>
              <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Pesquisar por nome, NIF, email..." autoComplete="off" className="app-input h-11 pl-10" aria-label="Pesquisar clientes" />
            </label>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-0">
            {visible.length === 0 ? (
              <div className="rounded-[16px] border border-dashed border-[var(--line)] bg-[var(--surface-raised)] px-5 py-12 text-center"><p className="font-semibold text-[var(--text)]">{query ? 'Nenhum cliente corresponde à pesquisa.' : 'Nenhum cliente cadastrado.'}</p><p className="mt-1 text-sm text-[var(--text-muted)]">{query ? 'Experimenta outra palavra.' : 'Use “Novo Cliente” para registar o primeiro cliente.'}</p></div>
            ) : (
              visible.map((customer) => (
                <div key={customer.id} className="flex flex-col justify-between gap-3 border-b border-[var(--line)] py-4 last:border-0 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-start gap-3">
                    <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--surface-raised)] text-xs font-extrabold uppercase text-[var(--text-muted)]">{customer.name.split(/\s+/).slice(0, 2).map(p => p[0] ?? '').join('').toUpperCase()}</span>
                    <div className="min-w-0">
                      <span className="font-semibold text-[var(--text)]">{customer.name}</span>
                      {customer.customerType === 'COMPANY' && <span className="ml-2 inline-flex items-center rounded-full bg-[var(--surface-raised)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--text-muted)] ring-1 ring-[var(--line)]">Empresa</span>}
                      <span className="ml-3 text-sm text-[var(--text-muted)]">NIF:</span>{' '}
                      {customer.nif ? <span className="text-sm font-medium text-[var(--text)]">{customer.nif}</span> : <span className="inline-flex items-center gap-1 rounded-full border border-[#f6d37a] bg-[#fdf6e9] px-2 py-0.5 text-[10px] font-bold uppercase text-[#8a5a10]">Sem NIF</span>}
                      {customer.email && <span className="ml-3 hidden text-sm text-[var(--text-muted)] xl:inline">{customer.email}</span>}
                      {(customer.outstanding ?? 0) > 0 && (
                        <span className="ml-3 inline-flex items-center rounded-full bg-[#fef2e2] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[.10em] text-[#8a5a10]" title="Saldo em dívida (facturas não pagas)">
                          Em dívida · {new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA', maximumFractionDigits: 0 }).format(customer.outstanding!)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => openEdit(customer)} className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--blue)] transition hover:border-[var(--blue)] hover:text-[var(--blue)]">Editar</button>
                    <button type="button" onClick={() => handleDelete(customer)} className="rounded-lg border border-[#f0d3d3] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--danger)] transition hover:bg-[#fdf2f2]">Apagar</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {isOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#102b46]/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) setIsOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="customer-form-title" className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-[var(--surface)] shadow-2xl sm:max-w-xl sm:rounded-2xl">
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--line)] px-5 py-4 sm:px-6">
            <div><p className="text-[10px] font-semibold uppercase tracking-[.14em] text-[var(--blue)]">Directório da empresa</p><h3 id="customer-form-title" className="mt-1 text-lg font-extrabold text-[var(--text)]">{editing ? 'Editar cliente' : 'Novo cliente'}</h3></div>
            <button type="button" aria-label="Fechar" disabled={isSaving} onClick={() => setIsOpen(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-lg text-[var(--text-muted)] transition hover:bg-[var(--surface-raised)] hover:text-[var(--text)] disabled:opacity-50">×</button>
          </div>
          <form id="customer-form" className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6" onSubmit={handleSubmit} key={editing?.id ?? 'novo'}>
            <fieldset>
              <legend className="mb-2 text-[10px] font-bold uppercase tracking-[.14em] text-[var(--text-muted)]">Que tipo de cliente pretende cadastrar?</legend>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tipo de cliente">
                <button type="button" aria-pressed={customerType === 'INDIVIDUAL'} onClick={() => setCustomerType('INDIVIDUAL')} className={`rounded-[12px] border px-3 py-2.5 text-left text-sm font-semibold transition ${customerType === 'INDIVIDUAL' ? 'border-[var(--blue)] bg-[var(--surface-raised)] text-[var(--text)] ring-1 ring-[var(--blue)]' : 'border-[var(--line)] text-[var(--text-muted)] hover:border-[var(--blue)]'}`}>Particular<span className="block text-xs font-normal">Pessoa Singular</span></button>
                <button type="button" aria-pressed={customerType === 'COMPANY'} onClick={() => setCustomerType('COMPANY')} className={`rounded-[12px] border px-3 py-2.5 text-left text-sm font-semibold transition ${customerType === 'COMPANY' ? 'border-[var(--blue)] bg-[var(--surface-raised)] text-[var(--text)] ring-1 ring-[var(--blue)]' : 'border-[var(--line)] text-[var(--text-muted)] hover:border-[var(--blue)]'}`}>Empresa<span className="block text-xs font-normal">Pessoa Colectiva</span></button>
              </div>
            </fieldset>
            {/* Secção 1 — Dados fiscais */}
            <fieldset>
              <legend className="mb-2 text-[10px] font-bold uppercase tracking-[.14em] text-[var(--text-muted)]">Dados fiscais</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2"><label htmlFor="customer-name" className="app-label">{customerType === 'COMPANY' ? 'Denominação social' : 'Nome completo'} <span className="text-[var(--danger)]">*</span></label><input id="customer-name" name="name" className="ds-input" autoComplete={customerType === 'COMPANY' ? 'organization' : 'name'} maxLength={160} required autoFocus defaultValue={editing?.name ?? ''} placeholder={customerType === 'COMPANY' ? 'Ex.: Kiala Comércio Lda' : 'Ex.: Teresa Quiar'} /></div>
                {customerType === 'COMPANY' && <div className="sm:col-span-2"><label htmlFor="customer-representative" className="app-label">Nome do representante <span className="font-normal text-[var(--text-muted)]">(opcional)</span></label><input id="customer-representative" name="representativeName" className="ds-input" autoComplete="name" maxLength={160} defaultValue={editing?.representativeName ?? ''} placeholder="Ex.: Ana Representante" /></div>}
                <div className="sm:col-span-2"><label htmlFor="customer-nif" className="app-label">NIF <span className="font-normal text-[var(--text-muted)]">(opcional)</span></label><input id="customer-nif" name="nif" className="ds-input" inputMode="numeric" defaultValue={editing?.nif ?? ''} placeholder="Ex.: 004123456LA032" /></div>
              </div>
            </fieldset>
            {/* Secção 2 — Contacto */}
            <fieldset>
              <legend className="mb-2 text-[10px] font-bold uppercase tracking-[.14em] text-[var(--text-muted)]">Contacto</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label htmlFor="customer-email" className="app-label">Email</label><input id="customer-email" name="email" type="email" className="ds-input" autoComplete="email" placeholder="cliente@empresa.ao" defaultValue={editing?.email ?? ''} /></div>
                <div><label htmlFor="customer-phone" className="app-label">Telefone</label><input id="customer-phone" name="phone" type="tel" className="ds-input" autoComplete="tel" maxLength={32} placeholder="Ex.: 923 000 000" defaultValue={editing?.phone ?? ''} /></div>
              </div>
            </fieldset>
            {/* Secção 3 — Localização */}
            <fieldset>
              <legend className="mb-2 text-[10px] font-bold uppercase tracking-[.14em] text-[var(--text-muted)]">Localização</legend>
              <div><label htmlFor="customer-address" className="app-label">Morada</label><textarea id="customer-address" name="address" rows={2} className="ds-input" autoComplete="street-address" placeholder="Rua, bairro, cidade" defaultValue={editing?.address ?? ''} /></div>
            </fieldset>
            {error && <p role="alert" className="rounded-[10px] border border-[color-mix(in srgb, var(--danger) 32%, var(--line))] bg-[var(--danger-bg)] px-3 py-2 text-sm font-semibold text-[var(--danger-fg)]">{error}</p>}
          </form>
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[var(--line)] bg-[var(--surface)] px-5 py-3 sm:flex-row sm:justify-end sm:px-6">
            <Button type="button" variant="secondary" onClick={() => setIsOpen(false)} disabled={isSaving}>Cancelar</Button>
            <Button type="submit" form="customer-form" disabled={isSaving}>{isSaving ? 'A guardar…' : editing ? 'Guardar alterações' : 'Guardar cliente'}</Button>
          </div>
        </section>
      </div>}
    </div>
  );
}
