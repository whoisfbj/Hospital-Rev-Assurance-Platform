import { Inbox, Minus, Plus, Search, X } from "lucide-react"
import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import { Avatar, Empty, fmtDate, PageHeader, Panel, PanelHeader } from "@/components/kit"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { naira, useStore, type BillLine, type Patient } from "@/lib/store"

function RaiseBill() {
  const { patients, bills, catalog, departments, currentUser, raiseBill } = useStore()
  const [pq, setPq] = useState("")
  const [patientId, setPatientId] = useState("")
  const [lines, setLines] = useState<BillLine[]>([])
  const dept = departments.find((d) => d.id === currentUser?.departmentId)
  const items = catalog.filter((i) => i.departmentId === dept?.id)
  const patient = patients.find((p) => p.id === patientId)
  const q = pq.trim().toLowerCase()
  const matches = !patient && q.length >= 3 ? patients.filter((p) => p.uid.toLowerCase().includes(q) || p.phone.includes(q)) : []
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0)

  const owed = patient ? bills.filter((b) => b.patientId === patient.id && b.status === "pending") : []
  const owedTotal = owed.reduce((s, b) => s + b.total, 0)
  const owedDepts = [...new Set(owed.map((b) => departments.find((d) => d.id === b.departmentId)?.name))].join(", ")

  const add = (id: string) => {
    const i = items.find((x) => x.id === id); if (!i) return
    setLines((p) => p.some((l) => l.itemId === id)
      ? p.map((l) => (l.itemId === id ? { ...l, qty: l.qty + 1 } : l))
      : [...p, { itemId: i.id, name: i.name, price: i.price, qty: 1 }])
  }
  const setQty = (id: string, d: number) =>
    setLines((p) => p.flatMap((l) => (l.itemId !== id ? [l] : l.qty + d <= 0 ? [] : [{ ...l, qty: l.qty + d }])))

  const submit = () => {
    if (!patient || !dept || lines.length === 0) return toast.error("Select a patient and add at least one item")
    raiseBill({ patientId: patient.id, departmentId: dept.id, lines })
    toast.success(`${naira(total)} added to ${patient.name}'s account. Total outstanding: ${naira(owedTotal + total)}.`)
    setLines([]); setPatientId(""); setPq("")
  }

  return (
    <Panel>
      <PanelHeader title="Add charges" subtitle={dept ? `${dept.name} department. Charges go on the patient's account.` : "No department assigned"} />
      <div className="space-y-5 p-5">
        {!dept && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">No department is assigned to your account. Ask the admin to assign one.</p>}

        <div>
          <p className="mb-1.5 text-sm font-medium">Patient</p>
          {patient ? (
            <>
              <div className="flex items-center gap-3 rounded-lg border bg-accent/50 p-3">
                <Avatar name={patient.name} />
                <div className="flex-1 leading-tight"><p className="text-sm font-medium">{patient.name}</p><p className="text-xs text-muted-foreground"><span className="font-mono">{patient.uid}</span> · {patient.phone}</p></div>
                <Button size="icon" variant="ghost" onClick={() => { setPatientId(""); setPq("") }} aria-label="Change patient"><X className="size-4" /></Button>
              </div>
              {owedTotal > 0 && (
                <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                  Already owes <strong>{naira(owedTotal)}</strong> from {owedDepts}. This bill will be added to the same account.
                </p>
              )}
            </>
          ) : (
            <>
              <div className="relative"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
                <Input className="h-10 pl-9" placeholder="Patient ID or phone number" value={pq} onChange={(e) => setPq(e.target.value)} /></div>
              {q.length >= 3 && matches.length === 0 && <p className="mt-2 text-xs text-muted-foreground">No patient found. Register them under Patients first.</p>}
              {matches.map((p) => (
                <button key={p.id} onClick={() => setPatientId(p.id)} className="mt-2 flex w-full items-center gap-3 rounded-lg border p-3 text-left hover:border-primary hover:bg-accent/50">
                  <Avatar name={p.name} /><span className="text-sm"><span className="block font-medium">{p.name}</span><span className="text-xs text-muted-foreground">{p.uid} · {p.phone}</span></span>
                </button>
              ))}
            </>
          )}
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium">Add items</p>
          {items.length === 0 ? <p className="text-sm text-muted-foreground">No items registered for this department yet.</p> : (
            <div className="grid gap-2 sm:grid-cols-2">
              {items.map((i) => (
                <button key={i.id} onClick={() => add(i.id)} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-left text-sm transition hover:border-primary hover:bg-accent/50">
                  <span><span className="block font-medium">{i.name}</span><span className="text-xs text-muted-foreground tabular-nums">{naira(i.price)}</span></span>
                  <Plus className="size-4 text-primary" />
                </button>
              ))}
            </div>
          )}
        </div>

        {lines.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {lines.map((l) => (
              <li key={l.itemId} className="flex items-center gap-3 p-3 text-sm">
                <span className="flex-1 font-medium">{l.name}</span>
                <div className="flex items-center gap-1">
                  <Button size="icon" variant="outline" className="size-7" onClick={() => setQty(l.itemId, -1)} aria-label="Decrease"><Minus className="size-3" /></Button>
                  <span className="w-7 text-center tabular-nums">{l.qty}</span>
                  <Button size="icon" variant="outline" className="size-7" onClick={() => setQty(l.itemId, 1)} aria-label="Increase"><Plus className="size-3" /></Button>
                </div>
                <span className="w-24 text-right font-semibold tabular-nums">{naira(l.price * l.qty)}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-between rounded-lg bg-muted p-4">
          <div><p className="text-xs text-muted-foreground">Charges to add</p><p className="font-display text-2xl font-bold tabular-nums">{naira(total)}</p></div>
          <Button className="h-10 px-5" onClick={submit}>Add to account</Button>
        </div>
      </div>
    </Panel>
  )
}

export default function BillsPage() {
  const { bills, payments, patients, departments, currentUser, clearPatientBills } = useStore()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get("patient") ?? "")
  const [tab, setTab] = useState<"outstanding" | "paid">("outstanding")
  const [clearingId, setClearingId] = useState<string | null>(null)
  const [ref, setRef] = useState("")
  const canRaise = currentUser?.role === "service_staff"
  const canClear = currentUser?.role === "cashier"
  const needle = q.trim().toLowerCase()
  const deptName = (id: string) => departments.find((d) => d.id === id)?.name ?? "-"
  const match = (p?: Patient) => !!p && (!needle || [p.uid, p.phone, p.name].some((x) => x.toLowerCase().includes(needle)))

  const pendingOf = (patientId: string) => bills.filter((b) => b.patientId === patientId && b.status === "pending")
  const accounts = patients.map((p) => ({ patient: p, items: pendingOf(p.id) })).filter((a) => a.items.length > 0 && match(a.patient))
  const history = payments.filter((pay) => match(patients.find((p) => p.id === pay.patientId)))
  const outstandingCount = patients.filter((p) => pendingOf(p.id).length > 0).length

  const clearingPatient = patients.find((p) => p.id === clearingId)
  const clearingBills = clearingId ? pendingOf(clearingId) : []
  const clearingTotal = clearingBills.reduce((s, b) => s + b.total, 0)

  const confirm = () => {
    if (!clearingId || !ref.trim()) return toast.error("Enter the payment reference")
    const pay = clearPatientBills(clearingId, ref.trim())
    if (!pay) return toast.error("This patient has nothing outstanding")
    toast.success("All bills cleared. One receipt emailed to the patient.")
    setClearingId(null); setRef(""); nav(`/receipt/${pay.id}`)
  }

  const tabs = [
    { key: "outstanding" as const, label: "Outstanding", n: outstandingCount },
    { key: "paid" as const, label: "Paid", n: payments.length },
  ]

  return (
    <>
      <PageHeader title="Bills & payments" subtitle="Each patient has one account. Every department adds to it, and it is paid once." />
      <div className={cn("grid gap-6", canRaise && "xl:grid-cols-[440px_1fr]")}>
        {canRaise && <RaiseBill />}
        <Panel className="h-fit">
          <PanelHeader title="Patient accounts"
            action={<div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input className="h-9 w-56 pl-9" placeholder="Patient ID, phone or name" value={q} onChange={(e) => { setQ(e.target.value); setParams({}) }} /></div>} />
          <div className="flex gap-1 border-b px-5 py-2">
            {tabs.map((t) => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={cn("rounded-full px-3 py-1 text-sm font-medium", tab === t.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
                {t.label} <span className="opacity-70">{t.n}</span>
              </button>
            ))}
          </div>

          {tab === "outstanding" ? (
            accounts.length === 0 ? <Empty icon={Inbox} title="Nothing outstanding" text="Patients with unpaid bills will show up here." /> : (
              <ul className="divide-y">
                {accounts.map(({ patient, items }) => {
                  const total = items.reduce((s, b) => s + b.total, 0)
                  return (
                    <li key={patient.id} className="p-5">
                      <div className="flex flex-wrap items-center gap-3">
                        <Avatar name={patient.name} className="size-10" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{patient.name}</p>
                          <p className="text-xs text-muted-foreground"><span className="font-mono">{patient.uid}</span> · {patient.phone}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Total due</p>
                          <p className="font-display text-xl font-bold tabular-nums">{naira(total)}</p>
                        </div>
                        {canClear
                      ? <Button onClick={() => setClearingId(patient.id)}>Clear all</Button>
                      : <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">Awaiting cashier</span>}
                      </div>
                      <div className="mt-4 space-y-3 rounded-lg bg-muted/50 p-4">
                        {items.map((b) => (
                          <div key={b.id}>
                            <div className="flex justify-between text-sm font-medium"><span>{deptName(b.departmentId)}</span><span className="tabular-nums">{naira(b.total)}</span></div>
                            <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                              {b.lines.map((l) => (
                                <li key={l.itemId} className="flex justify-between"><span>{l.name} × {l.qty}</span><span className="tabular-nums">{naira(l.price * l.qty)}</span></li>
                              ))}
                            </ul>
                            <p className="mt-1 text-xs text-muted-foreground">Raised by {b.raisedBy} · {fmtDate(b.createdAt)}</p>
                          </div>
                        ))}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )
          ) : history.length === 0 ? <Empty icon={Inbox} title="No payments yet" /> : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="pl-5">Patient</TableHead><TableHead>Departments</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Paid</TableHead><TableHead className="pr-5" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((pay) => {
                  const p = patients.find((x) => x.id === pay.patientId)
                  const depts = [...new Set(pay.billIds.map((id) => deptName(bills.find((b) => b.id === id)?.departmentId ?? "")))].join(", ")
                  return (
                    <TableRow key={pay.id}>
                      <TableCell className="pl-5"><p className="font-medium">{p?.name}</p><p className="font-mono text-xs text-muted-foreground">{pay.receiptNo}</p></TableCell>
                      <TableCell className="text-sm">{depts}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{naira(pay.total)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{fmtDate(pay.paidAt)}</TableCell>
                      <TableCell className="pr-5 text-right"><Button size="sm" variant="outline" onClick={() => nav(`/receipt/${pay.id}`)}>Receipt</Button></TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </Panel>
      </div>

      <Dialog open={!!clearingId} onOpenChange={(o) => { if (!o) { setClearingId(null); setRef("") } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear all bills</DialogTitle>
            <DialogDescription>One transfer settles every department below. Confirm it has been received.</DialogDescription>
          </DialogHeader>
          <div className="rounded-lg bg-muted p-4">
            <p className="text-sm text-muted-foreground">{clearingPatient?.name}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {clearingBills.map((b) => (
                <li key={b.id} className="flex justify-between"><span>{deptName(b.departmentId)}</span><span className="tabular-nums">{naira(b.total)}</span></li>
              ))}
            </ul>
            <div className="mt-3 flex items-baseline justify-between border-t pt-3">
              <span className="text-sm font-medium">Total to collect</span>
              <span className="font-display text-3xl font-bold tabular-nums">{naira(clearingTotal)}</span>
            </div>
          </div>
          <label className="block space-y-1.5"><span className="text-sm font-medium">Transfer reference</span>
            <Input className="h-10" placeholder="e.g. TRF-88120 or session ID" value={ref} onChange={(e) => setRef(e.target.value)} /></label>
          <DialogFooter><Button className="h-10" onClick={confirm}>Confirm payment</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}