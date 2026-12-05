import './App.css';
import { Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import LandingPage from './pages/landing';
import Authentication from './pages/authentication';
import { AuthProvider } from './contexts/AuthContext';
import VideoMeetComponent from './pages/VideoMeet';
import HomeComponent from './pages/home';
import History from './pages/history';
import ProfileComponent from './pages/profileComponent';
import LayerPeelingPage from './pages/LayerPeelingpage';
import PathologyComparePage from './pages/PathologyComparePage';
import SuperAdminPanel from './pages/SuperAdminPanel';

function App() {
  return (
    <div className="App">
      <Router>
        <AuthProvider>
          <Routes>
            {/* ১. ওয়েবসাইট খুললেই প্রথমে ল্যান্ডিং পেজ শো করবে */}
            <Route path='/' element={<LandingPage />} />

            {/* ২. লগইন ও রেজিস্ট্রেশন পেজ */}
            <Route path='/auth' element={<Authentication />} />

            {/* ৩. ব্যবহারকারীর হোম ড্যাশবোর্ড */}
            <Route path='/home' element={<HomeComponent />} />

            {/* ৪. মিটিং হিস্ট্রি, ডায়ালগ ও PDF ডাউনলোড পেজ */}
            <Route path='/history' element={<History />} />

            {/* ৫. ইউজারের প্রোফাইল পেজ */}
            <Route path='/profile' element={<ProfileComponent />} />

            {/* ৬. Layer Peeling / Exploded View পেজ */}
            <Route path='/layer-peeling' element={<LayerPeelingPage />} />

            {/* ৭. Pathology vs. Normal Comparison পেজ */}
            <Route path='/pathology-comparison' element={<PathologyComparePage />} />

            {/* ৮. Super Admin মাস্টার কন্ট্রোল প্যানেল */}
            <Route path='/admin' element={<SuperAdminPanel />} />

            {/* ৯. ভিডিও মিটিং রুম (ডায়নামিক রুম কোডের রাউট সবার নিচে রাখা ভালো) */}
            <Route path='/:url' element={<VideoMeetComponent />} />
          </Routes>
        </AuthProvider>
      </Router>
    </div>
  );
}

export default App;