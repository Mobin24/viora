import { useState } from 'react'
import { Megaphone, Plus, Trash2 } from 'lucide-react'
import Gate from '../components/Gate.jsx'
import { NoticeCard } from '../components/notices.jsx'
import { Button, EmptyState, Field, Modal, PageHeader } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useData } from '../lib/store.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useToast } from '../lib/toast.jsx'
import { useDocumentTitle, useNow } from '../lib/hooks.js'
import { addNotice, removeNotice } from '../lib/actions.js'
import { snapshotWithDb } from '../lib/ai.js'
import { NOTICE_AUDIENCES, NOTICE_IMAGES, noticeImage, noticesFor } from '../lib/notices.js'
import { cn, isoDate } from '../lib/utils.js'

// ---------------------------------------------------------------------------
// /notices: open to everyone; a logged-in patient sees their own ones first
// ---------------------------------------------------------------------------
export function NoticesPage() {
  const { db } = useData()
  const { user } = useAuth()
  const i = useLang()
  const { L } = i
  const now = useNow(60000)
  useDocumentTitle(L('Health notices', 'স্বাস্থ্য বার্তা'))
  const me = user?.role === 'patient' ? { snap: snapshotWithDb(db, user.patient.id, now), members: user.members } : null
  const list = noticesFor(db, me, i, now)
  const mine = list.filter((x) => x.reason)
  const rest = list.filter((x) => !x.reason)
  const grid = 'mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2 lg:grid-cols-3'
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-6 lg:px-6 lg:pt-8">
      <PageHeader back title={L('Health notices', 'স্বাস্থ্য বার্তা')} subtitle={L('Vaccine days, health camps and warnings. These are examples, not real government notices.', 'টিকা, স্বাস্থ্য ক্যাম্প ও সতর্কতা। এগুলো নমুনা, আসল সরকারি বার্তা নয়।')} />
      {mine.length > 0 && (
        <section className="mt-7">
          <h2 className="text-[18px]">{L('For you', 'আপনার জন্য')}</h2>
          <p className="text-[13.5px] text-ink-500">{L('Picked from your own record. Nobody else sees this.', 'আপনার নিজের রেকর্ড দেখে বাছা। আর কেউ এটা দেখে না।')}</p>
          <div className={grid}>{mine.map((x) => <NoticeCard key={x.id} notice={x} />)}</div>
        </section>
      )}
      {rest.length > 0 && (
        <section className="mt-9">
          {mine.length > 0 && <h2 className="text-[18px]">{L('For everyone', 'সবার জন্য')}</h2>}
          <div className={grid}>{rest.map((x) => <NoticeCard key={x.id} notice={x} />)}</div>
        </section>
      )}
      {!list.length && <div className="card mt-6"><EmptyState icon={Megaphone} title={L('No notices now', 'এখন কোনো বার্তা নেই')} /></div>}
    </div>
  )
}

// ---------------------------------------------------------------------------
// /admin/notices: only an admin can post
// ---------------------------------------------------------------------------
export function AdminNoticesPage() {
  return <Gate role="admin"><AdminNotices /></Gate>
}

function AdminNotices() {
  const { db, update } = useData()
  const { L, t } = useLang()
  const { toast, confirm } = useToast()
  const [adding, setAdding] = useState(false)
  useDocumentTitle(L('Notices', 'বার্তা'))
  const remove = async (x) => {
    if (!(await confirm({ title: L('Remove this notice?', 'বার্তাটি সরাবেন?'), body: t(x.title), confirmLabel: L('Remove', 'সরান') }))) return
    update((d) => removeNotice(d, x.id))
    toast(L('Notice removed', 'বার্তা সরানো হয়েছে'))
  }
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-6 lg:px-6 lg:pt-8">
      <PageHeader title={L('Health notices', 'স্বাস্থ্য বার্তা')} subtitle={L('You choose who a notice is for. You never see which patients matched.', 'বার্তা কাদের জন্য তা আপনি বাছবেন। কোন রোগীর সাথে মিলল তা দেখবেন না।')} actions={<Button icon={Plus} onClick={() => setAdding(true)}>{L('New notice', 'নতুন বার্তা')}</Button>} />
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2 lg:grid-cols-3">
        {db.notices.map((x) => (
          <NoticeCard key={x.id} notice={x}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13.5px]">{L('For', 'যাদের জন্য')}: <b className="font-semibold text-ink-900">{t(NOTICE_AUDIENCES[x.audience])}</b></p>
              <Button size="sm" variant="danger-soft" icon={Trash2} onClick={() => remove(x)}>{L('Remove', 'সরান')}</Button>
            </div>
          </NoticeCard>
        ))}
      </div>
      {!db.notices.length && <div className="card mt-6"><EmptyState icon={Megaphone} title={L('No notices now', 'এখন কোনো বার্তা নেই')} /></div>}
      {adding && <NewNotice onClose={() => setAdding(false)} />}
    </div>
  )
}

function NewNotice({ onClose }) {
  const { db, update } = useData()
  const { L, t, n } = useLang()
  const { toast } = useToast()
  const now = useNow(60000)
  const [f, setF] = useState({ title: '', body: '', image: NOTICE_IMAGES[0], audience: 'all', facilityId: '', date: '' })
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const ok = f.title.trim().length > 4 && f.body.trim().length > 9 && (!f.date || f.date >= isoDate(now))
  const save = () => {
    update((d, at) => addNotice(d, at, f))
    toast(L('Notice posted', 'বার্তা দেওয়া হয়েছে'))
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={L('New health notice', 'নতুন স্বাস্থ্য বার্তা')} footer={<Button block size="lg" icon={Megaphone} disabled={!ok} onClick={save}>{L('Post notice', 'বার্তা দিন')}</Button>}>
      <div className="space-y-5 px-1 pb-2">
        <div role="radiogroup" aria-label={L('Picture', 'ছবি')}>
          <p className="label mb-2">{L('Picture', 'ছবি')}</p>
          <div className="grid grid-cols-3 gap-3">
            {NOTICE_IMAGES.map((k, x) => (
              <button key={k} type="button" role="radio" aria-checked={f.image === k} aria-label={L(`Picture ${x + 1}`, `ছবি ${n(x + 1)}`)} onClick={() => set({ image: k })} className={cn('overflow-hidden rounded-2xl p-1.5', f.image === k ? 'shadow-inset outline-2 outline-brand-500' : 'shadow-card')}>
                <img src={noticeImage(k)} alt="" className="aspect-[3/2] w-full rounded-xl object-cover" />
              </button>
            ))}
          </div>
        </div>
        <Field label={L('Title', 'শিরোনাম')}><input className="field" maxLength={70} value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label={L('Message', 'বার্তা')}><textarea className="field field-area" rows={3} maxLength={220} value={f.body} onChange={(e) => set({ body: e.target.value })} /></Field>
        <Field label={L('Who is it for?', 'কাদের জন্য?')}><select className="field" value={f.audience} onChange={(e) => set({ audience: e.target.value })}>{Object.entries(NOTICE_AUDIENCES).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}</select></Field>
        <Field label={L('Place', 'জায়গা')} optional><select className="field" value={f.facilityId} onChange={(e) => set({ facilityId: e.target.value })}><option value="">{L('No place', 'জায়গা নেই')}</option>{db.facilities.map((x) => <option key={x.id} value={x.id}>{t(x.name)}</option>)}</select></Field>
        <Field label={L('Date', 'তারিখ')} optional><input type="date" className="field" min={isoDate(now)} value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}
