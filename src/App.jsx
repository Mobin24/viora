import { BrowserRouter, Routes, Route } from 'react-router'
import { LangProvider } from './lib/i18n.jsx'
import { DataProvider } from './lib/store.jsx'
import { AuthProvider } from './lib/auth.jsx'
import { ToastProvider } from './lib/toast.jsx'
import AppShell from './components/AppShell.jsx'
import AuthSheet from './components/AuthSheet.jsx'
import Home from './pages/Home.jsx'
import Placeholder from './pages/Placeholder.jsx'
import Records from './pages/Records.jsx'
import AddRecord from './pages/AddRecord.jsx'
import Share from './pages/Share.jsx'
import Health from './pages/Health.jsx'
import DoctorDesk, { OpenRecordPage } from './pages/DoctorDesk.jsx'
import Chart from './pages/Chart.jsx'
import Prescribe from './pages/Prescribe.jsx'

export default function App() {
  return (
    <LangProvider>
      <DataProvider>
        <BrowserRouter>
          <AuthProvider>
            <ToastProvider>
              <Routes>
                <Route element={<AppShell />}>
                  <Route index element={<Home />} />
                  <Route path="records" element={<Records />} />
                  <Route path="records/new" element={<AddRecord />} />
                  <Route path="records/:id" element={<Records />} />
                  <Route path="share" element={<Share />} />
                  <Route path="health" element={<Health />} />
                  <Route path="doctor" element={<DoctorDesk />} />
                  <Route path="open" element={<OpenRecordPage />} />
                  <Route path="chart/:pid" element={<Chart />} />
                  <Route path="chart/:pid/r/:rid" element={<Chart />} />
                  <Route path="chart/:pid/prescribe" element={<Prescribe />} />
                  <Route path="chart/:pid/prescribe/:rid" element={<Prescribe />} />
                  <Route path="*" element={<Placeholder />} />
                </Route>
              </Routes>
              <AuthSheet />
            </ToastProvider>
          </AuthProvider>
        </BrowserRouter>
      </DataProvider>
    </LangProvider>
  )
}
