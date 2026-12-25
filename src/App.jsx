import { Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Attendance from './pages/Attendance.jsx';
import Grading from './pages/Grading.jsx';
import QuarterGrades from './pages/QuarterGrades.jsx';
import Classes from './pages/Classes.jsx';
import Students from './pages/Students.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="davomat" element={<Attendance />} />
        <Route path="baholash" element={<Grading />} />
        <Route path="chorak-baholari" element={<QuarterGrades />} />
        <Route path="sinflar" element={<Classes />} />
        <Route path="oquvchilar" element={<Students />} />
        <Route path="profil" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
