import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ParticipantView from './ParticipantView';
import AdminPage from './pages/AdminPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/*" element={<ParticipantView />} />
      </Routes>
    </BrowserRouter>
  );
}
