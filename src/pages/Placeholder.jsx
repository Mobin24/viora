import { Hammer } from 'lucide-react'
import { EmptyState, Button } from '../components/ui.jsx'
import { useLang } from '../lib/i18n.jsx'

// Temporary screen for routes still being built.
export default function Placeholder() {
  const { L } = useLang()
  return (
    <div className="mx-auto max-w-lg px-4 pt-10">
      <div className="card">
        <EmptyState icon={Hammer} title={L('This screen is coming next', 'এই পেজটি তৈরি হচ্ছে')} body={L('It will appear here automatically in a few minutes.', 'কয়েক মিনিটের মধ্যে এখানে নিজে থেকেই দেখা যাবে।')} action={<Button to="/">{L('Back to home', 'হোমে ফিরুন')}</Button>} />
      </div>
    </div>
  )
}
