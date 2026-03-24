import { Navigate, Route, Routes } from "react-router-dom";
import DealDetailPage from "../pages/DealDetailPage";
import FieldSettingsPage from "../pages/FieldSettingsPage";
import CRMSubsystem from "./CRMSubsystem";
import CalendarPage from "./pages/CalendarPage";
import ChatPage from "./pages/ChatPage";
import LeadsPage from "./pages/LeadsPage";
import PipelinePage from "./pages/PipelinePage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";

const CRMRouter = () => (
  <Routes>
    <Route element={<CRMSubsystem />}>
      <Route index element={<Navigate to="/crm/pipeline" replace />} />
      <Route path="pipeline" element={<PipelinePage />} />
      <Route path="leads" element={<LeadsPage />} />
      <Route path="chat" element={<ChatPage />} />
      <Route path="chat/:threadId" element={<ChatPage />} />
      <Route path="calendar" element={<CalendarPage />} />
      <Route path="reports" element={<ReportsPage />} />
      <Route path="settings" element={<SettingsPage />} />
      <Route path="settings/fields" element={<FieldSettingsPage />} />
      <Route path="deals/:id" element={<DealDetailPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/crm/pipeline" replace />} />
  </Routes>
);

export default CRMRouter;
