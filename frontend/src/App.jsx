import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Ticker from './components/Ticker';
import IPOList from './components/IPOList';
import IPODetail from './components/IPODetail';

function App() {
  return (
    <div className="min-h-screen bg-[#0F172A] grid-bg">
      <Navbar />
      <Ticker />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12">
        <Routes>
          <Route path="/" element={<IPOList />} />
          <Route path="/ipo/:slug" element={<IPODetail />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
