import { BrowserRouter, Routes, Route, Navigate } from 'react-router'
import { LangProvider } from './lib/i18n.jsx'
import { DataProvider } from './lib/store.jsx'
import { AuthProvider } from './lib/auth.jsx'
import { ToastProvider } from './lib/toast.jsx'
import AppShell from './components/AppShell.jsx'
import AuthSheet from './components/AuthSheet.jsx'
import Home from './pages/Home.jsx'
import NotFound, { LoginRoute } from './pages/NotFound.jsx'
import Records from './pages/Records.jsx'
import AddRecord from './pages/AddRecord.jsx'
import Share from './pages/Share.jsx'
import Health from './pages/Health.jsx'
import DoctorDesk, { OpenRecordPage } from './pages/DoctorDesk.jsx'
import Chart from './pages/Chart.jsx'
import Prescribe from './pages/Prescribe.jsx'
import LabDesk, { LabPricesPage, UploadReportPage } from './pages/Lab.jsx'
import { NotificationsPage, RegisterPage, MePage, EmergencyPage, AboutPage } from './pages/Account.jsx'
import { EmergencyAccessPage, PrescriptionPage, PrescriptionsPage, ReferralsPage, VerifyPage } from './pages/Care.jsx'
import { AdminLogPage, AdminPage, AdminReviewsPage, AssistantPage, AssistantRegisterPage } from './pages/Staff.jsx'
import { AdminNoticesPage, NoticesPage } from './pages/Notices.jsx'
import { FindPage, DoctorProfilePage, FacilityProfilePage } from './pages/Directory.jsx'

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
                  <Route path="prescriptions" element={<PrescriptionsPage />} />
                  <Route path="prescriptions/:id" element={<PrescriptionPage />} />
                  <Route path="emergency-access" element={<EmergencyAccessPage />} />
                  <Route path="referrals" element={<ReferralsPage />} />
                  <Route path="verify" element={<VerifyPage />} />
                  <Route path="assistant" element={<AssistantPage />} />
                  <Route path="assistant/register" element={<AssistantRegisterPage />} />
                  <Route path="admin" element={<AdminPage />} />
                  <Route path="admin/reviews" element={<AdminReviewsPage />} />
                  <Route path="admin/log" element={<AdminLogPage />} />
                  <Route path="notices" element={<NoticesPage />} />
                  <Route path="admin/notices" element={<AdminNoticesPage />} />
                  <Route path="lab" element={<LabDesk />} />
                  <Route path="lab/upload" element={<UploadReportPage />} />
                  <Route path="lab/prices" element={<LabPricesPage />} />
                  <Route path="find" element={<FindPage />} />
                  <Route path="doctor/:id" element={<DoctorProfilePage />} />
                  <Route path="facility/:id" element={<FacilityProfilePage />} />
                  <Route path="map" element={<Navigate to="/find?tab=facilities&view=map" replace />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="register" element={<RegisterPage />} />
                  <Route path="me" element={<MePage />} />
                  <Route path="emergency" element={<EmergencyPage />} />
                  <Route path="about" element={<AboutPage />} />
                  <Route path="login" element={<LoginRoute />} />
                  <Route path="*" element={<NotFound />} />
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
