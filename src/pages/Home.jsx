import { Fragment, useMemo, useState } from 'react'
import { PostCard, Composer } from '../components/feed.jsx'
import { GuestIntro, DemoAccounts, ProfileCard, TodayPanel, NearbyCard, OffersRail, OffersCarousel, SuggestedDoctors, QuickActions, FooterLinks, AdStatsCard } from '../components/rails.jsx'
import { Tabs } from '../components/ui.jsx'
import { useData } from '../lib/store.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useLang } from '../lib/i18n.jsx'
import { useDocumentTitle } from '../lib/hooks.js'

function orderFeed(posts, campaigns) {
  const live = new Set(campaigns.filter((c) => c.status === 'active').map((c) => c.id))
  const sorted = [...posts].sort((a, b) => b.at.localeCompare(a.at))
  const ads = sorted.filter((p) => p.sponsored && live.has(p.sponsored))
  const organic = sorted.filter((p) => !(p.sponsored && live.has(p.sponsored)))
  const out = []
  let a = 0
  organic.forEach((p, i) => {
    out.push(p)
    if ((i === 1 || (i > 1 && (i - 1) % 4 === 0)) && a < ads.length) out.push(ads[a++])
  })
  while (a < ads.length) out.push(ads[a++])
  return out
}

export default function Home() {
  const { L } = useLang()
  const { db } = useData()
  const { user } = useAuth()
  const [tab, setTab] = useState('all')
  const [hidden, setHidden] = useState([])
  useDocumentTitle(L('Home', 'হোম'))

  const posts = useMemo(() => {
    let list = orderFeed(db.posts, db.campaigns).filter((p) => !hidden.includes(p.id))
    if (tab === 'doctors') list = list.filter((p) => p.author.kind === 'doctor')
    if (tab === 'facilities') list = list.filter((p) => p.author.kind === 'facility')
    if (tab === 'offers') list = list.filter((p) => p.offerId)
    return list
  }, [db.posts, db.campaigns, hidden, tab])

  const modules = {
    1: <div className="lg:hidden"><OffersCarousel /></div>,
    3: <div className="lg:hidden"><NearbyCard /></div>,
    5: <SuggestedDoctors layout="carousel" />,
  }

  return (
    <div className="mx-auto max-w-[1200px] px-0 pt-4 sm:px-4 lg:px-6 lg:pt-6">
      <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)_310px]">
        <aside className="hidden lg:block">
          <div className="sticky top-[88px] space-y-4">
            {user ? <ProfileCard /> : <><GuestIntro /><DemoAccounts /></>}
            {user?.role === 'patient' && <TodayPanel />}
          </div>
        </aside>

        <section className="min-w-0 space-y-3 sm:space-y-4">
          <div className="space-y-3 px-3 sm:px-0 lg:hidden">
            {!user && <GuestIntro />}
            <div className="card py-4"><QuickActions /></div>
            {user?.role === 'patient' && <TodayPanel />}
            {!user && <DemoAccounts />}
          </div>
          <div className="px-3 sm:px-0"><Composer /></div>
          <div className="card px-1 sm:mx-0">
            <Tabs
              size="sm"
              value={tab}
              onChange={setTab}
              className="border-0"
              items={[
                { value: 'all', label: L('For you', 'আপনার জন্য') },
                { value: 'doctors', label: L('Doctors', 'ডাক্তার') },
                { value: 'facilities', label: L('Hospitals & labs', 'হাসপাতাল ও ল্যাব') },
                { value: 'offers', label: L('Offers', 'অফার') },
              ]}
            />
          </div>
          <div className="space-y-3 sm:space-y-4">
            {posts.map((p, i) => (
              <Fragment key={p.id}>
                <PostCard post={p} onHide={(id) => setHidden((h) => [...h, id])} />
                {tab === 'all' && modules[i]}
              </Fragment>
            ))}
            {posts.length === 0 && <p className="card p-8 text-center text-[14px] text-ink-500">{L('Nothing here yet.', 'এখানে এখনো কিছু নেই।')}</p>}
          </div>
        </section>

        <aside className="hidden lg:block">
          <div className="sticky top-[88px] space-y-4">
            <NearbyCard />
            <AdStatsCard />
            <OffersRail />
            <SuggestedDoctors />
            <FooterLinks />
          </div>
        </aside>
      </div>
    </div>
  )
}
